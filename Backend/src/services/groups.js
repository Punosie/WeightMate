import { createHash, randomBytes } from 'node:crypto';
import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { db, parseDoc, refs, writeAll } from '../firestore.js';
import { ApiError, conflict, forbidden, notFound } from '../errors.js';
import { eventDoc, groupDoc, inviteDoc, userDoc } from '../schemas/db.js';
import { addDays } from './progress.js';

const MAX_MEMBERS = 20;
const MAX_GROUPS = 10;
const MAX_INVITES = 30;
const LINK_DAYS = 7;
const EMAIL_DAYS = 30;
const DAY = 864e5;
const ALREADY_EXISTS = 6;

const hash = (text) => createHash('sha256').update(text).digest('hex');

/** Gmail ignores dots and anything after a plus, so invites should too. */
export const emailKey = (email) => {
    const [local, domain] = email.trim().toLowerCase().split('@');
    if (domain !== 'gmail.com' && domain !== 'googlemail.com') return `${local}@${domain}`;
    return `${local.split('+')[0].replaceAll('.', '')}@gmail.com`;
};

const groupsOf = (uid) => refs.groups().where('memberUids', 'array-contains', uid);

/** People outside a group get the same answer as for a group that does not exist. */
const memberGroup = (snapshot, uid) => {
    const group = parseDoc(groupDoc, snapshot);
    if (!group?.members[uid]) throw notFound('This group');
    return group;
};

const ownedGroup = (snapshot, uid) => {
    const group = memberGroup(snapshot, uid);
    if (group.ownerUid !== uid) throw forbidden('Only the group owner can do this');
    return group;
};

const loadUsers = async (uids) => {
    const snapshots = await db.getAll(...uids.map(refs.user));
    return new Map(snapshots.filter((s) => s.exists).map((s) => [s.id, userDoc.parse(s.data())]));
};

/** The only place member data leaves the API. Each level adds to the one before it. */
const memberView = (uid, group, user, viewerUid) => {
    const { share, joinedAt } = group.members[uid];
    const today = new Date().toISOString().slice(0, 10);
    const { summary } = user;
    return {
        uid,
        name: user.name,
        avatar: user.avatar,
        isOwner: group.ownerUid === uid,
        isYou: viewerUid === uid,
        share,
        joinedAt: joinedAt.toISOString(),
        latestDate: summary.latestDate,
        week: summary.recentDates.filter((d) => d > addDays(today, -7)),
        ...(share !== 'checkins' && { progress: summary.progress, goalType: user.goal.type }),
        ...(share === 'weight' && { trendKg: summary.trendKg, targetKg: user.goal.targetKg }),
    };
};

const goalView = (group, users) => {
    if (!group.goal) return null;
    const { type, startDate, endDate } = group.goal;
    if (type === 'checkins') {
        const parts = group.memberUids.map((uid) => ({
            uid, value: (users.get(uid)?.summary.recentDates ?? []).filter((d) => d >= startDate && d <= endDate).length,
        }));
        return { ...group.goal, current: parts.reduce((sum, p) => sum + p.value, 0), parts };
    }
    const sharing = group.memberUids.filter((uid) => group.members[uid].share !== 'checkins' && users.has(uid));
    const total = sharing.reduce((sum, uid) => sum + users.get(uid).summary.progress, 0);
    return { ...group.goal, current: sharing.length ? Math.round(total / sharing.length) : 0, counted: sharing.length };
};

const groupView = (id, group, users, viewerUid) => ({
    id,
    name: group.name,
    kind: group.kind,
    isOwner: group.ownerUid === viewerUid,
    share: group.members[viewerUid].share,
    createdAt: group.createdAt.toISOString(),
    members: group.memberUids.filter((uid) => users.has(uid)).map((uid) => memberView(uid, group, users.get(uid), viewerUid)),
    goal: goalView(group, users),
});

const newEvent = (type, uid, value) => eventDoc.parse({ type, uid, ...(value && { value }), cheers: {}, at: new Date() });

export const listGroups = async (uid) => {
    const snapshots = (await groupsOf(uid).get()).docs;
    const groups = snapshots.map((s) => [s.id, groupDoc.parse(s.data())]);
    const uids = [...new Set(groups.flatMap(([, g]) => g.memberUids))];
    const users = uids.length ? await loadUsers(uids) : new Map();
    return { groups: groups.map(([id, g]) => groupView(id, g, users, uid)).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)) };
};

export const getGroup = async (uid, groupId) => {
    const group = memberGroup(await refs.group(groupId).get(), uid);
    const [users, eventSnaps] = await Promise.all([
        loadUsers(group.memberUids),
        refs.events(groupId).orderBy('at', 'desc').limit(40).get(),
    ]);
    const events = eventSnaps.docs.map((s) => ({ id: s.id, ...eventDoc.parse(s.data()) }))
        // Lowering what you share also hides what was posted before
        .filter((e) => users.has(e.uid) && group.members[e.uid] && (e.type !== 'milestone' || group.members[e.uid].share !== 'checkins'))
        .map(({ at, cheers, ...e }) => ({
            ...e,
            at: at.toISOString(),
            cheers: Object.values(cheers).reduce((all, c) => ({ ...all, [c]: (all[c] ?? 0) + 1 }), {}),
            yourCheer: cheers[uid] ?? null,
        }));
    return { ...groupView(groupId, group, users, uid), events };
};

const checkGroupLimit = async (uid, tx) => {
    const { size } = await tx.get(groupsOf(uid));
    if (size >= MAX_GROUPS) throw conflict('too_many_groups', `You can be in up to ${MAX_GROUPS} groups`);
};

export const createGroup = async (uid, { name, kind, share }) => {
    const ref = refs.groups().doc();
    const now = new Date();
    await db.runTransaction(async (tx) => {
        await checkGroupLimit(uid, tx);
        tx.create(ref, groupDoc.parse({
            name, kind, ownerUid: uid, memberUids: [uid], members: { [uid]: { share, joinedAt: now } }, goal: null, createdAt: now,
        }));
    });
    return getGroup(uid, ref.id);
};

const change = async (groupId, update) => {
    await db.runTransaction(async (tx) => {
        const next = update(await tx.get(refs.group(groupId)), tx);
        if (next) tx.set(refs.group(groupId), groupDoc.parse(next));
    });
};

export const updateGroup = async (uid, groupId, fields) => {
    await change(groupId, (s) => ({ ...ownedGroup(s, uid), ...fields }));
    return getGroup(uid, groupId);
};

export const setGoal = async (uid, groupId, goal) => {
    await change(groupId, (s, tx) => {
        const group = ownedGroup(s, uid);
        if (goal) tx.set(refs.events(groupId).doc(), newEvent('goal', uid));
        return { ...group, goal };
    });
    return getGroup(uid, groupId);
};

export const setShare = async (uid, groupId, { share }) => {
    await change(groupId, (s) => {
        const group = memberGroup(s, uid);
        return { ...group, members: { ...group.members, [uid]: { ...group.members[uid], share } } };
    });
    return getGroup(uid, groupId);
};

export const transferGroup = async (uid, groupId, { ownerUid }) => {
    await change(groupId, (s) => {
        const group = ownedGroup(s, uid);
        if (!group.members[ownerUid]) throw notFound('This member');
        return { ...group, ownerUid };
    });
    return getGroup(uid, groupId);
};

const without = (group, uid) => {
    const { [uid]: _, ...members } = group.members;
    return { ...group, members, memberUids: group.memberUids.filter((m) => m !== uid) };
};

const forgetMember = async (groupId, uid) => {
    const events = await refs.events(groupId).get();
    const own = events.docs.filter((d) => d.data().uid === uid);
    const cheered = events.docs.filter((d) => d.data().uid !== uid && d.data().cheers?.[uid]);
    await writeAll(own, (batch, d) => batch.delete(d.ref));
    await writeAll(cheered, (batch, d) => batch.update(d.ref, new FieldPath('cheers', uid), FieldValue.delete()));
};

const destroy = async (groupId) => {
    const invites = await refs.invites().where('groupId', '==', groupId).get();
    await writeAll(invites.docs, (batch, d) => batch.delete(d.ref));
    await db.recursiveDelete(refs.group(groupId));
};

export const removeMember = async (uid, groupId, memberUid) => {
    await change(groupId, (s) => {
        const group = memberUid === uid ? memberGroup(s, uid) : ownedGroup(s, uid);
        if (!group.members[memberUid]) throw notFound('This member');
        if (group.ownerUid === memberUid) throw conflict('owner', 'Hand the group to someone else first, or delete it');
        return without(group, memberUid);
    });
    await forgetMember(groupId, memberUid);
};

export const deleteGroup = async (uid, groupId) => {
    ownedGroup(await refs.group(groupId).get(), uid);
    await destroy(groupId);
};

/** For account deletion: hands owned groups to the longest-standing member, or deletes empty ones. */
export const removeFromAllGroups = async (uid) => {
    for (const { id } of (await groupsOf(uid).get()).docs) {
        let empty = false;
        await change(id, (s) => {
            const group = parseDoc(groupDoc, s);
            empty = false;
            if (!group?.members[uid]) return null;
            const next = without(group, uid);
            if (!next.memberUids.length) {
                empty = true;
                return null;
            }
            if (next.ownerUid === uid) {
                [next.ownerUid] = [...next.memberUids].sort((a, b) => next.members[a].joinedAt - next.members[b].joinedAt);
            }
            return next;
        });
        if (empty) await destroy(id);
        else await forgetMember(id, uid);
    }
};

/** Tells the person's groups about a check-in made for today. Never includes a weight. */
export const postEvent = async (uid, { date, reached }) => {
    const today = new Date().toISOString().slice(0, 10);
    const isRecent = date >= addDays(today, -1);
    if (!isRecent && !reached) return;
    const groups = (await groupsOf(uid).get()).docs;
    await Promise.all(groups.flatMap(({ id }) => [
        // One event per person and day. create() leaves the first one, and its cheers, untouched.
        isRecent && refs.events(id).doc(`checkin_${date}_${hash(uid).slice(0, 16)}`).create(newEvent('checkin', uid)).catch((err) => {
            if (err.code !== ALREADY_EXISTS) throw err;
        }),
        reached && refs.events(id).doc().set(newEvent('milestone', uid, reached)),
    ]));
};

export const cheer = async (uid, groupId, eventId, value) => {
    await db.runTransaction(async (tx) => {
        const [group, event] = await Promise.all([tx.get(refs.group(groupId)), tx.get(refs.events(groupId).doc(eventId))]);
        memberGroup(group, uid);
        const data = parseDoc(eventDoc, event);
        if (!data) throw notFound('This update');
        if (data.uid === uid) throw forbidden('You cannot cheer for yourself');
        tx.update(event.ref, new FieldPath('cheers', uid), value ?? FieldValue.delete());
    });
};

// ---- Invites -------------------------------------------------------------

const inviteView = (id, { type, email, expiresAt }) => ({ id, type, ...(email && { email }), expiresAt: expiresAt.toISOString() });
const isLive = (invite) => invite && invite.expiresAt > new Date();
const gone = () => new ApiError(410, 'invite_gone', 'This invite has expired or was turned off. Ask for a new one.');

const groupInvites = async (groupId) => {
    const all = (await refs.invites().where('groupId', '==', groupId).get()).docs.map((d) => ({ ref: d.ref, id: d.id, ...inviteDoc.parse(d.data()) }));
    await writeAll(all.filter((i) => !isLive(i)), (batch, i) => batch.delete(i.ref));
    return all.filter(isLive);
};

export const listInvites = async (uid, groupId) => {
    ownedGroup(await refs.group(groupId).get(), uid);
    return { invites: (await groupInvites(groupId)).map((i) => inviteView(i.id, i)) };
};

export const createInvite = async (uid, groupId, { type, email }) => {
    const group = ownedGroup(await refs.group(groupId).get(), uid);
    if (group.memberUids.length >= MAX_MEMBERS) throw conflict('group_full', `A group can have up to ${MAX_MEMBERS} people`);
    if ((await groupInvites(groupId)).length >= MAX_INVITES) throw conflict('too_many_invites', 'Turn off an older invite first');
    const code = randomBytes(12).toString('base64url');
    const key = email && emailKey(email);
    // Only a hash is stored, so the database alone cannot be used to join a group
    const id = hash(type === 'link' ? code : `${groupId}:${key}`);
    const now = Date.now();
    const invite = inviteDoc.parse({
        type, groupId, createdBy: uid, ...(email && { email: email.trim().toLowerCase(), emailKey: key }),
        createdAt: new Date(now), expiresAt: new Date(now + (type === 'link' ? LINK_DAYS : EMAIL_DAYS) * DAY),
    });
    await refs.invite(id).set(invite);
    return { ...inviteView(id, invite), ...(type === 'link' && { code }) };
};

export const revokeInvite = async (uid, groupId, inviteId) => {
    ownedGroup(await refs.group(groupId).get(), uid);
    const invite = parseDoc(inviteDoc, await refs.invite(inviteId).get());
    if (invite?.groupId !== groupId) throw notFound('This invite');
    await refs.invite(inviteId).delete();
};

const preview = async (invite) => {
    const [groupSnap, inviterSnap] = await db.getAll(refs.group(invite.groupId), refs.user(invite.createdBy));
    const group = parseDoc(groupDoc, groupSnap);
    if (!group) return null;
    return { groupName: group.name, kind: group.kind, memberCount: group.memberUids.length, invitedBy: inviterSnap.data()?.name ?? null };
};

export const previewLink = async (code) => {
    const invite = parseDoc(inviteDoc, await refs.invite(hash(code)).get());
    const details = isLive(invite) && await preview(invite);
    if (!details) throw gone();
    return details;
};

export const invitesFor = async (email) => {
    if (!email) return [];
    const found = (await refs.invites().where('emailKey', '==', emailKey(email)).get()).docs;
    const live = found.map((d) => [d.id, inviteDoc.parse(d.data())]).filter(([, i]) => isLive(i));
    const details = await Promise.all(live.map(async ([id, invite]) => ({ id, ...(await preview(invite)) })));
    return details.filter((d) => d.groupName);
};

const join = async (uid, inviteId, share, allowed) => {
    let groupId;
    await db.runTransaction(async (tx) => {
        const invite = parseDoc(inviteDoc, await tx.get(refs.invite(inviteId)));
        if (!isLive(invite) || !allowed(invite)) throw gone();
        const groupSnap = await tx.get(refs.group(invite.groupId));
        const group = parseDoc(groupDoc, groupSnap);
        if (!group) throw gone();
        groupId = invite.groupId;
        if (!group.members[uid]) {
            if (group.memberUids.length >= MAX_MEMBERS) throw conflict('group_full', `This group already has ${MAX_MEMBERS} people`);
            await checkGroupLimit(uid, tx);
            tx.set(groupSnap.ref, groupDoc.parse({
                ...group, memberUids: [...group.memberUids, uid], members: { ...group.members, [uid]: { share, joinedAt: new Date() } },
            }));
            tx.set(refs.events(groupId).doc(), newEvent('joined', uid));
        }
        // An email invite is for one person; a link works until it expires
        if (invite.type === 'email') tx.delete(refs.invite(inviteId));
    });
    return getGroup(uid, groupId);
};

export const joinByCode = (uid, code, share) => join(uid, hash(code), share, (i) => i.type === 'link');

const isFor = (email) => (invite) => Boolean(email) && invite.type === 'email' && invite.emailKey === emailKey(email);
export const acceptInvite = ({ uid, email }, inviteId, share) => join(uid, inviteId, share, isFor(email));

export const declineInvite = async ({ email }, inviteId) => {
    const invite = parseDoc(inviteDoc, await refs.invite(inviteId).get());
    if (!invite || !isFor(email)(invite)) throw notFound('This invite');
    await refs.invite(inviteId).delete();
};
