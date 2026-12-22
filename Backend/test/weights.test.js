import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { auth, call, daysAgo, person, profile, refs, signIn, start } from './helpers.js';

let api;
before(async () => { api = await start(); });
after(() => api.stop());

test('registration: adults only, safe goals, once per person', async () => {
    const { token } = await signIn();
    const post = (over) => call(api.url, 'POST', '/api/v1/me', { token, body: profile(over) });
    assert.deepEqual((await call(api.url, 'GET', '/api/v1/me', { token })).body, { user: null, invites: [] });
    assert.ok((await post({ birthYear: new Date().getFullYear() - 10 })).body.error.fields.birthYear);
    assert.match((await post({ goal: { type: 'lose', targetKg: 45 } })).body.error.fields['goal.targetKg'], /lowest target is 49\.8 kg/);
    const made = await post();
    assert.equal(made.status, 201);
    assert.equal(made.body.user.summary.count, 1);
    assert.equal((await post({ name: 'Again' })).status, 409);
});

test('check-ins: save, correct, delete, and across years', async () => {
    const me = await person(api.url, { today: daysAgo(1) });
    const saved = await me.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 71.456, note: ' Morning ' });
    assert.deepEqual(saved.body.entry, { date: daysAgo(0), kg: 71.46, note: 'Morning' });
    await me.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 71 });
    await me.api('PUT', '/me/weights/2020-12-31', { kg: 80 });
    const { entries } = (await me.api('GET', '/me/weights')).body;
    assert.deepEqual(entries, [{ date: '2020-12-31', kg: 80 }, { date: daysAgo(1), kg: 72 }, { date: daysAgo(0), kg: 71 }]);
    assert.equal((await me.api('DELETE', '/me/weights/2020-12-31')).body.user.summary.count, 2);
    assert.equal((await me.api('DELETE', '/me/weights/2020-12-31')).status, 404);
    assert.ok(!(await refs.years(me.uid).doc('2020').get()).exists);
});

test('two saves at the same moment are both kept', async () => {
    const me = await person(api.url);
    const days = [1, 2, 3, 4, 5].map(daysAgo);
    const results = await Promise.all(days.map((d) => me.api('PUT', `/me/weights/${d}`, { kg: 72 })));
    assert.deepEqual(results.map((r) => r.status), [200, 200, 200, 200, 200]);
    assert.equal((await me.api('GET', '/me')).body.user.summary.count, 6);
});

test('milestones are reported once, and a new goal starts again', async () => {
    const me = await person(api.url, { today: daysAgo(60) });
    assert.equal((await me.api('PUT', `/me/weights/${daysAgo(20)}`, { kg: 66 })).body.reached, 50);
    assert.equal((await me.api('PUT', `/me/weights/${daysAgo(19)}`, { kg: 66 })).body.reached, null);
    const { user } = (await me.api('PATCH', '/me', { goal: { type: 'maintain', targetKg: 66, today: daysAgo(0) } })).body;
    assert.equal(user.goal.type, 'maintain');
    assert.equal(user.goal.startDate, daysAgo(0));
});

test('import adds missing days and never overwrites', async () => {
    const me = await person(api.url);
    const entries = [{ date: daysAgo(0), kg: 99 }, { date: '2021-05-01', kg: 78 }, { date: '2022-05-01', kg: 76 }, { date: '2022-05-01', kg: 75 }];
    const res = (await me.api('POST', '/me/weights/import', { entries })).body;
    assert.deepEqual([res.added, res.skipped, res.user.summary.count, res.user.summary.latestKg], [2, 2, 3, 72]);
    const big = Array.from({ length: 2000 }, (_, i) => ({ date: new Date(Date.UTC(2015, 0, 1 + i)).toISOString().slice(0, 10), kg: 70, note: 'Imported from another app' }));
    assert.equal((await me.api('POST', '/me/weights/import', { entries: big })).body.added, 2000);
});

test('one person never sees or changes another', async () => {
    const [a, b] = [await person(api.url, { name: 'A' }), await person(api.url, { name: 'B' })];
    await b.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 60 });
    assert.equal((await a.api('GET', '/me')).body.user.name, 'A');
    assert.equal((await a.api('GET', '/me/weights')).body.entries[0].kg, 72);
    assert.equal((await a.api('GET', '/me/export')).body.profile.name, 'A');
});

test('deleting an account removes every trace', async () => {
    const [owner, friend] = [await person(api.url), await person(api.url)];
    const group = (await owner.api('POST', '/groups', { name: 'G', kind: 'family' })).body;
    const solo = (await owner.api('POST', '/groups', { name: 'Solo', kind: 'family' })).body;
    const { code } = (await owner.api('POST', `/groups/${group.id}/invites`, { type: 'link' })).body;
    await friend.api('POST', `/invites/${code}/join`, { share: 'progress' });
    await friend.api('PUT', `/me/weights/${daysAgo(0)}`, { kg: 71 });
    const event = (await owner.api('GET', `/groups/${group.id}`)).body.events.find((e) => e.type === 'checkin' && e.uid === friend.uid);
    await owner.api('PUT', `/groups/${group.id}/events/${event.id}/cheer`, { cheer: 'heart' });

    assert.equal((await owner.api('DELETE', '/me')).status, 204);
    assert.ok(!(await refs.user(owner.uid).get()).exists);
    assert.ok((await refs.years(owner.uid).get()).empty);
    assert.ok(!(await refs.group(solo.id).get()).exists);
    assert.ok((await refs.invites().where('createdBy', '==', owner.uid).get()).empty);
    await assert.rejects(auth.getUser(owner.uid), { code: 'auth/user-not-found' });
    const left = (await friend.api('GET', `/groups/${group.id}`)).body;
    assert.ok(left.isOwner);
    assert.equal(left.members.length, 1);
    assert.ok(!JSON.stringify((await refs.events(group.id).get()).docs.map((d) => d.data())).includes(owner.uid));
});
