import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import config from '../config.js';

const app = initializeApp({
    projectId: config.FIREBASE_PROJECT_ID,
    ...(config.FIREBASE_SERVICE_ACCOUNT && { credential: cert(config.FIREBASE_SERVICE_ACCOUNT) }),
});

export const auth = getAuth(app);
export const db = getFirestore(app);

const col = (name) => db.collection(name);

export const refs = {
    user: (uid) => col('users').doc(uid),
    years: (uid) => col('users').doc(uid).collection('weights'),
    group: (id) => col('groups').doc(id),
    groups: () => col('groups'),
    events: (groupId) => col('groups').doc(groupId).collection('events'),
    invite: (id) => col('invites').doc(id),
    invites: () => col('invites'),
};

/** Reads a snapshot through its document schema, so unexpected data fails loudly here. */
export const parseDoc = (schema, snapshot) => (snapshot.exists ? schema.parse(snapshot.data()) : null);

/** Runs writes in batches below Firestore's limit of 500 per commit. */
export const writeAll = async (items, write) => {
    for (let i = 0; i < items.length; i += 400) {
        const batch = db.batch();
        items.slice(i, i + 400).forEach((item) => write(batch, item));
        await batch.commit();
    }
};
