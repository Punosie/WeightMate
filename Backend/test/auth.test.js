import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { call, daysAgo, db, person, signIn, start } from './helpers.js';

let api;
before(async () => { api = await start(); });
after(() => api.stop());

const encode = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const forge = (claims) => `${encode({ alg: 'none', typ: 'JWT' })}.${encode(claims)}.`;

const PROTECTED = [
    ['GET', '/me'], ['POST', '/me'], ['PATCH', '/me'], ['DELETE', '/me'], ['GET', '/me/export'], ['GET', '/me/weights'],
    ['PUT', '/me/weights/2027-01-01'], ['DELETE', '/me/weights/2027-01-01'], ['POST', '/me/weights/import'],
    ['GET', '/groups'], ['POST', '/groups'], ['GET', '/groups/x'], ['DELETE', '/groups/x'], ['PUT', '/groups/x/goal'],
    ['POST', '/groups/x/invites'], ['DELETE', '/groups/x/members/y'], ['POST', '/invites/abcdefghijklmnop/join'],
];

test('every data route needs a sign-in', async () => {
    for (const [method, path] of PROTECTED) {
        assert.equal((await call(api.url, method, `/api/v1${path}`)).status, 401, `${method} ${path}`);
    }
});

test('expired, foreign and malformed tokens are refused', async () => {
    const { uid } = await signIn();
    const now = Math.floor(Date.now() / 1000);
    const good = { iss: 'https://securetoken.google.com/demo-weightmate', aud: 'demo-weightmate', sub: uid, user_id: uid, auth_time: now, iat: now, exp: now + 3600 };
    assert.equal((await call(api.url, 'GET', '/api/v1/me', { token: forge(good) })).status, 200);
    const bad = {
        expired: forge({ ...good, iat: now - 7200, exp: now - 3600 }),
        project: forge({ ...good, aud: 'other', iss: 'https://securetoken.google.com/other' }),
        noUser: forge({ ...good, sub: undefined, user_id: undefined }),
        junk: 'not-a-token',
    };
    for (const [name, token] of Object.entries(bad)) {
        assert.equal((await call(api.url, 'GET', '/api/v1/me', { token })).status, 401, name);
    }
});

test('browsers cannot read or write Firestore directly', async () => {
    const { token, uid } = await person(api.url);
    const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/demo-weightmate/databases/(default)/documents`;
    for (const headers of [{}, { Authorization: `Bearer ${token}` }]) {
        assert.equal((await fetch(`${base}/users/${uid}`, { headers })).status, 403);
        const write = await fetch(`${base}/users/${uid}`, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: '{"fields":{}}' });
        assert.equal(write.status, 403);
    }
    assert.ok((await db.collection('users').doc(uid).get()).exists);
});

test('bad input is refused before it reaches the database', async () => {
    const me = await person(api.url);
    const cases = [
        ['PUT', '/me/weights/2027-02-30', { kg: 70 }], ['PUT', `/me/weights/${daysAgo(-3)}`, { kg: 70 }],
        ['PUT', `/me/weights/${daysAgo(0)}`, { kg: { $gt: 0 } }], ['PATCH', '/me', {}], ['PATCH', '/me', { summary: { progress: 100 } }],
        ['PATCH', '/me', { goal: { type: 'lose', targetKg: 45, today: daysAgo(0) } }], ['PATCH', '/me', { goal: { type: 'lose', targetKg: 90, today: daysAgo(0) } }],
        ['POST', '/groups', { name: 'x', kind: 'family', ownerUid: 'y' }], ['GET', '/groups/..%2Fusers'], ['GET', '/me?uid=someone'],
        ['POST', '/me/weights/import', { entries: [] }], ['POST', '/me', '{"broken'],
    ];
    for (const [method, path, body] of cases) {
        const res = await me.api(method, path, body);
        assert.equal(res.status, 400, `${method} ${path}`);
        assert.ok(res.body.error.message);
    }
    assert.equal((await me.api('POST', '/groups', { name: 'x'.repeat(30_000), kind: 'family' })).status, 413);
    assert.equal((await call(api.url, 'GET', '/api/v1/nothing')).status, 404);
});

test('only known websites get CORS access', async () => {
    const origin = async (o) => (await call(api.url, 'GET', '/health', { headers: { Origin: o } })).headers.get('access-control-allow-origin');
    assert.equal(await origin('http://localhost:5173'), 'http://localhost:5173');
    assert.equal(await origin('https://evil.example'), null);
});

test('requests are limited per person', async () => {
    const limited = await start({ IP_REQUESTS_PER_MINUTE: 1000, USER_REQUESTS_PER_MINUTE: 3 });
    const [a, b] = [await signIn(), await signIn()];
    const get = (token) => call(limited.url, 'GET', '/api/v1/me', { token }).then((r) => r.status);
    assert.deepEqual([await get(a.token), await get(a.token), await get(a.token), await get(a.token), await get(b.token)], [200, 200, 200, 429, 200]);
    await limited.stop();
});
