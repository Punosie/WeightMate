import { auth, db, parseDoc, refs, writeAll } from '../firestore.js';
import { conflict, invalid, notFound } from '../errors.js';
import { userDoc, yearDoc } from '../schemas/db.js';
import { checkDay, checkGoal, milestoneOf, summarise } from './progress.js';
import { postEvent, removeFromAllGroups } from './groups.js';

const flatten = (snapshots) => snapshots
    .flatMap((s) => Object.entries(yearDoc.parse(s.data()).entries).map(([date, entry]) => ({ date, ...entry })))
    .sort((a, b) => (a.date < b.date ? -1 : 1));

const view = ({ createdAt, updatedAt, milestone: _, ...user }) => ({ ...user, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() });

export const requireProfile = async (uid) => {
    const user = parseDoc(userDoc, await refs.user(uid).get());
    if (!user) throw conflict('no_profile', 'Finish setting up your profile first');
    return user;
};

export const getUser = async (uid) => {
    const user = parseDoc(userDoc, await refs.user(uid).get());
    return user && view(user);
};

export const createUser = async (uid, { currentKg, goal, today, isAdult: _, ...profile }) => {
    checkDay(today);
    if (Number(today.slice(0, 4)) - profile.birthYear < 18) throw invalid('Please check the highlighted fields', { birthYear: 'WeightMate is for people aged 18 and over' });
    checkGoal(goal, currentKg, profile.heightCm);
    const now = new Date();
    const fullGoal = { ...goal, startKg: currentKg, startDate: today };
    const user = userDoc.parse({
        ...profile, goal: fullGoal, milestone: 0, summary: summarise([{ date: today, kg: currentKg }], fullGoal), createdAt: now, updatedAt: now,
    });
    const batch = db.batch();
    // create() fails when the profile exists, so a repeated request cannot overwrite it
    batch.create(refs.user(uid), user);
    batch.set(refs.years(uid).doc(today.slice(0, 4)), yearDoc.parse({ entries: { [today]: { kg: currentKg } } }));
    try {
        await batch.commit();
    } catch (err) {
        if (err.code === 6) throw conflict('exists', 'Your profile already exists');
        throw err;
    }
    return view(user);
};

/**
 * Loads the user and all weights, applies `change`, and stores the result with a fresh
 * summary in one transaction, so two devices saving at once cannot lose an entry.
 */
const updateInTransaction = (uid, change) => db.runTransaction(async (tx) => {
    const [userSnap, years] = await Promise.all([tx.get(refs.user(uid)), tx.get(refs.years(uid))]);
    const before = parseDoc(userDoc, userSnap);
    if (!before) throw conflict('no_profile', 'Finish setting up your profile first');
    const entries = new Map(flatten(years.docs).map((e) => [e.date, e]));
    const { user = before, touched = [], extra } = change(before, entries);
    const sorted = [...entries.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
    const summary = summarise(sorted, user.goal);
    const milestone = Math.max(user.milestone, milestoneOf(user.goal, summary.progress));
    const next = userDoc.parse({ ...user, summary, milestone, updatedAt: new Date() });
    for (const year of new Set(touched.map((date) => date.slice(0, 4)))) {
        const own = sorted.filter((e) => e.date.startsWith(year)).map(({ date, ...entry }) => [date, entry]);
        if (own.length) tx.set(refs.years(uid).doc(year), yearDoc.parse({ entries: Object.fromEntries(own) }));
        else tx.delete(refs.years(uid).doc(year));
    }
    tx.set(refs.user(uid), next);
    return { user: view(next), reached: milestone > user.milestone ? milestone : null, ...extra };
});

export const updateUser = async (uid, { goal, ...profile }) => {
    const { user } = await updateInTransaction(uid, (before, entries) => {
        const user = { ...before, ...profile };
        if (goal) {
            const { today, ...target } = goal;
            checkDay(today);
            const startKg = before.summary.trendKg ?? before.goal.startKg;
            checkGoal(target, startKg, user.heightCm);
            Object.assign(user, { goal: { ...target, startKg, startDate: today }, milestone: 0 });
        } else if (profile.heightCm) {
            checkGoal(user.goal, user.goal.startKg, user.heightCm);
        }
        return { user, entries };
    });
    return user;
};

export const listWeights = async (uid) => ({ entries: flatten((await refs.years(uid).get()).docs) });

export const saveWeight = async (uid, date, { kg, note }) => {
    checkDay(date);
    const { user, reached } = await updateInTransaction(uid, (_, entries) => {
        entries.set(date, { date, kg, ...(note && { note }) });
        return { touched: [date] };
    });
    await postEvent(uid, { date, reached });
    return { user, entry: { date, kg, ...(note && { note }) }, reached };
};

export const deleteWeight = async (uid, date) => {
    const { user } = await updateInTransaction(uid, (_, entries) => {
        if (!entries.delete(date)) throw notFound('This check-in');
        return { touched: [date] };
    });
    return { user };
};

/** Adds days that are missing. Existing check-ins always win over the file. */
export const importWeights = async (uid, incoming) => {
    incoming.forEach((e) => checkDay(e.date));
    return updateInTransaction(uid, (_, entries) => {
        const fresh = incoming.filter((e) => !entries.has(e.date));
        fresh.forEach(({ date, kg, note }) => entries.set(date, { date, kg, ...(note && { note }) }));
        const added = new Set(fresh.map((e) => e.date)).size;
        return { touched: fresh.map((e) => e.date), extra: { added, skipped: incoming.length - added } };
    }).then(({ user, added, skipped }) => ({ user, added, skipped }));
};

export const exportAll = async (uid) => {
    const [user, { entries }, groups] = await Promise.all([
        getUser(uid), listWeights(uid), refs.groups().where('memberUids', 'array-contains', uid).get(),
    ]);
    return {
        exportedAt: new Date().toISOString(),
        profile: user,
        weights: entries,
        groups: groups.docs.map((d) => ({ name: d.data().name, share: d.data().members[uid]?.share })),
    };
};

/** Removes everything stored about a person, then the sign-in itself. Safe to repeat if it stops halfway. */
export const deleteUser = async (uid) => {
    await removeFromAllGroups(uid);
    const invites = await refs.invites().where('createdBy', '==', uid).get();
    await writeAll(invites.docs, (batch, doc) => batch.delete(doc.ref));
    await db.recursiveDelete(refs.user(uid));
    await auth.deleteUser(uid).catch((err) => {
        if (err.code !== 'auth/user-not-found') throw err;
    });
};
