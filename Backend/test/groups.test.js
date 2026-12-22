import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { call, daysAgo, person, refs, start } from './helpers.js';

let api;
before(async () => { api = await start(); });
after(() => api.stop());

const newGroup = async (owner, over) => (await owner.api('POST', '/groups', { name: 'The Raos', kind: 'family', ...over })).body;
const link = async (owner, id) => (await owner.api('POST', `/groups/${id}/invites`, { type: 'link' })).body;
const joined = async (owner, group, over, share = 'progress') => {
    const p = await person(api.url, over);
    const { code } = await link(owner, group.id);
    assert.equal((await p.api('POST', `/invites/${code}/join`, { share })).status, 200);
    return p;
};

test('each sharing level shows exactly what it promises', async () => {
    const owner = await person(api.url);
    const group = await newGroup(owner);
    const member = await joined(owner, group, { name: 'Dev', today: daysAgo(60) }, 'weight');
    await member.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 64, note: 'private note' });
    const see = async () => {
        const { body } = await owner.api('GET', `/groups/${group.id}`);
        assert.ok(!JSON.stringify(body).includes('private note'));
        return { view: body.members.find((m) => m.uid === member.uid), events: body.events };
    };
    const base = ['avatar', 'isOwner', 'isYou', 'joinedAt', 'latestDate', 'name', 'share', 'uid', 'week'];
    assert.deepEqual(Object.keys((await see()).view).sort(), [...base, 'goalType', 'progress', 'targetKg', 'trendKg'].sort());
    await member.api('PUT', `/groups/${group.id}/share`, { share: 'progress' });
    assert.deepEqual(Object.keys((await see()).view).sort(), [...base, 'goalType', 'progress'].sort());
    assert.ok((await see()).events.some((e) => e.type === 'milestone'));
    await member.api('PUT', `/groups/${group.id}/share`, { share: 'checkins' });
    const last = await see();
    assert.deepEqual(Object.keys(last.view).sort(), base);
    assert.ok(!last.events.some((e) => e.type === 'milestone'));
});

test('outsiders cannot see that a group exists, members cannot act as owner', async () => {
    const [owner, outsider] = [await person(api.url), await person(api.url)];
    const group = await newGroup(owner);
    const member = await joined(owner, group);
    const p = `/groups/${group.id}`;
    const goal = { type: 'progress', target: 50, startDate: daysAgo(0), endDate: daysAgo(-30) };
    for (const [method, path, body] of [['GET', p], ['PATCH', p, { name: 'x' }], ['DELETE', p], ['PUT', `${p}/goal`, goal], ['PUT', `${p}/share`, { share: 'weight' }], ['GET', `${p}/invites`], ['DELETE', `${p}/members/${member.uid}`]]) {
        assert.equal((await outsider.api(method, path, body)).status, 404, `outsider ${method} ${path}`);
    }
    for (const [method, path, body] of [['PATCH', p, { name: 'x' }], ['DELETE', p], ['PUT', `${p}/goal`, goal], ['PUT', `${p}/owner`, { ownerUid: member.uid }], ['POST', `${p}/invites`, { type: 'link' }], ['DELETE', `${p}/members/${owner.uid}`]]) {
        assert.equal((await member.api(method, path, body)).status, 403, `member ${method} ${path}`);
    }
});

test('links: preview, join twice, expire, turn off', async () => {
    const [owner, guest] = [await person(api.url, { name: 'Asha' }), await person(api.url)];
    const group = await newGroup(owner);
    const { code, id } = await link(owner, group.id);
    assert.deepEqual((await call(api.url, 'GET', `/api/v1/invites/${code}`)).body, { groupName: 'The Raos', kind: 'family', memberCount: 1, invitedBy: 'Asha' });
    assert.ok(!JSON.stringify((await refs.invite(id).get()).data()).includes(code));
    await guest.api('POST', `/invites/${code}/join`, { share: 'progress' });
    assert.equal((await guest.api('POST', `/invites/${code}/join`, { share: 'progress' })).body.members.length, 2);
    await refs.invite(id).update({ expiresAt: new Date(Date.now() - 1000) });
    assert.equal((await call(api.url, 'GET', `/api/v1/invites/${code}`)).status, 410);
    assert.equal((await (await person(api.url)).api('POST', `/invites/${code}/join`, { share: 'progress' })).status, 410);
    const second = await link(owner, group.id);
    assert.equal((await owner.api('GET', `/groups/${group.id}/invites`)).body.invites.length, 1);
    assert.equal((await owner.api('DELETE', `/groups/${group.id}/invites/${second.id}`)).status, 204);
    assert.equal((await call(api.url, 'GET', `/api/v1/invites/${second.code}`)).status, 410);
});

test('Gmail invites reach only that person, once', async () => {
    const tag = `t${Date.now()}`;
    const [owner, guest, other] = [await person(api.url), await person(api.url, {}, `${tag}@gmail.com`), await person(api.url)];
    const group = await newGroup(owner);
    const { id } = (await owner.api('POST', `/groups/${group.id}/invites`, { type: 'email', email: `${tag.slice(0, 3)}.${tag.slice(3)}@Gmail.com` })).body;
    assert.equal((await guest.api('GET', '/me')).body.invites[0].groupName, 'The Raos');
    assert.deepEqual((await other.api('GET', '/me')).body.invites, []);
    assert.equal((await other.api('POST', `/me/invites/${id}/accept`, { share: 'progress' })).status, 410);
    assert.equal((await other.api('DELETE', `/me/invites/${id}`)).status, 404);
    assert.equal((await guest.api('POST', `/me/invites/${id}/accept`, { share: 'checkins' })).body.members.length, 2);
    assert.equal((await guest.api('POST', `/me/invites/${id}/accept`, { share: 'checkins' })).status, 410);
});

test('group goals count check-ins and average progress', async () => {
    const owner = await person(api.url, { today: daysAgo(60) });
    const group = await newGroup(owner);
    const friend = await joined(owner, group, { today: daysAgo(60) });
    const quiet = await joined(owner, group, {}, 'checkins');
    const range = { startDate: daysAgo(5), endDate: daysAgo(-20) };
    await owner.api('PUT', `/me/weights/${daysAgo(1)}`, { kg: 62 });
    await friend.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 72 });
    const counted = (await owner.api('PUT', `/groups/${group.id}/goal`, { type: 'checkins', target: 10, ...range })).body.goal;
    assert.equal(counted.current, 3);
    assert.equal(counted.parts.find((p) => p.uid === quiet.uid).value, 1);
    const averaged = (await owner.api('PUT', `/groups/${group.id}/goal`, { type: 'progress', target: 60, ...range })).body.goal;
    assert.deepEqual([averaged.current, averaged.counted], [50, 2]);
    assert.equal((await owner.api('DELETE', `/groups/${group.id}/goal`)).body.goal, null);
});

test('cheers survive a corrected check-in, and nobody cheers for themselves', async () => {
    const owner = await person(api.url);
    const group = await newGroup(owner);
    const friend = await joined(owner, group);
    await owner.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 71 });
    const find = async (p) => (await p.api('GET', `/groups/${group.id}`)).body.events.find((e) => e.type === 'checkin' && e.uid === owner.uid);
    const event = await find(friend);
    const path = `/groups/${group.id}/events/${event.id}/cheer`;
    assert.equal((await owner.api('PUT', path, { cheer: 'clap' })).status, 403);
    assert.equal((await friend.api('PUT', path, { cheer: 'fire' })).status, 204);
    await owner.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 70.8 });
    assert.deepEqual([(await find(friend)).cheers, (await find(friend)).yourCheer], [{ fire: 1 }, 'fire']);
    await friend.api('PUT', path, { cheer: null });
    assert.deepEqual((await find(friend)).cheers, {});
});

test('leaving, removing, handing over and deleting', async () => {
    const owner = await person(api.url);
    const group = await newGroup(owner);
    const [a, b] = [await joined(owner, group), await joined(owner, group)];
    const p = `/groups/${group.id}`;
    assert.equal((await owner.api('DELETE', `${p}/members/${owner.uid}`)).status, 409);
    assert.equal((await owner.api('DELETE', `${p}/members/${b.uid}`)).status, 204);
    assert.equal((await b.api('GET', p)).status, 404);
    assert.equal((await owner.api('PUT', `${p}/owner`, { ownerUid: a.uid })).body.isOwner, false);
    assert.equal((await owner.api('DELETE', `${p}/members/${owner.uid}`)).status, 204);
    assert.equal((await a.api('DELETE', p)).status, 204);
    assert.ok((await refs.events(group.id).get()).empty);
    assert.deepEqual((await a.api('GET', '/groups')).body.groups, []);
});

test('a group stops at 20 people, even when they join at once', async () => {
    const owner = await person(api.url);
    const group = await newGroup(owner);
    const members = Object.fromEntries(Array.from({ length: 18 }, (_, i) => [`fill${i}`, { share: 'progress', joinedAt: new Date() }]));
    const doc = (await refs.group(group.id).get()).data();
    await refs.group(group.id).set({ ...doc, memberUids: [owner.uid, ...Object.keys(members)], members: { ...doc.members, ...members } });
    const { code } = await link(owner, group.id);
    const guests = await Promise.all([1, 2, 3].map(() => person(api.url)));
    const statuses = await Promise.all(guests.map((g) => g.api('POST', `/invites/${code}/join`, { share: 'progress' }).then((r) => r.status)));
    assert.deepEqual(statuses.sort(), [200, 409, 409]);
});
