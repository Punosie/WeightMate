// Runs the real app against the Firebase emulators (`docker compose up`).
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099';
process.env.FIREBASE_PROJECT_ID = 'demo-weightmate';
process.env.LOG_LEVEL ||= 'silent';

const { createApp } = await import('../app.js');
const firestore = await import('../src/firestore.js');
export const { db, refs, auth } = firestore;

const NO_LIMITS = { IP_REQUESTS_PER_MINUTE: 1e6, USER_REQUESTS_PER_MINUTE: 1e6 };

export const start = async (limits = NO_LIMITS) => {
    const server = createApp({ auth, ping: async () => {}, limits }).listen(0);
    await new Promise((resolve) => { server.once('listening', resolve); });
    const url = `http://127.0.0.1:${server.address().port}`;
    return { url, stop: () => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }) };
};

export const call = async (url, method, path, { token, body, headers } = {}) => {
    const res = await fetch(url + path, {
        method,
        headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }), ...headers },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
};

let n = 0;
/** Signs in a Google user the way the Auth emulator allows, with a verified email. */
export const signIn = async (email = `p${process.pid}-${Date.now()}-${n++}@example.com`) => {
    const res = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=x`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            postBody: `id_token=${encodeURIComponent(JSON.stringify({ sub: email, email, email_verified: true }))}&providerId=google.com`,
            requestUri: 'http://localhost', returnSecureToken: true, returnIdpCredential: true,
        }),
    });
    const { idToken, localId } = await res.json();
    return { token: idToken, uid: localId, email };
};

export const daysAgo = (days) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);

export const profile = (over = {}) => ({
    name: 'Meera', avatar: { kind: 'mate', mate: 'fox', color: 'coral' }, birthYear: 1994, heightCm: 164, unit: 'kg',
    currentKg: 72, goal: { type: 'lose', targetKg: 62 }, today: daysAgo(0), isAdult: true, ...over,
});

/** A signed-in person with a profile and their own request helper. */
export const person = async (url, over, email) => {
    const user = await signIn(email);
    const api = (method, path, body) => call(url, method, `/api/v1${path}`, { token: user.token, body });
    const made = await api('POST', '/me', profile(over));
    if (made.status !== 201) throw new Error(JSON.stringify(made.body));
    return { ...user, api };
};
