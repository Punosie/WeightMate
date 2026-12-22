// What Firestore documents look like. Checked on every read and before every write.
import { z } from 'zod';
import { avatar, CHEERS, day, GOALS, heightCm, kg, KINDS, name, note, SHARE, UNITS } from './common.js';

const time = z.preprocess((v) => (typeof v?.toDate === 'function' ? v.toDate() : v), z.date());

export const summaryDoc = z.object({
    count: z.number().int().min(0),
    firstDate: day.nullable(),
    latestDate: day.nullable(),
    latestKg: kg.nullable(),
    trendKg: kg.nullable(),
    progress: z.number().min(0).max(100),
    // Check-in days of the last 100 days, newest last. Group goals and rhythm use it.
    recentDates: z.array(day).max(110),
});

export const userDoc = z.object({
    name,
    avatar,
    birthYear: z.number().int(),
    heightCm,
    unit: z.enum(UNITS),
    goal: z.object({ type: z.enum(GOALS), startKg: kg, targetKg: kg, startDate: day }),
    milestone: z.number().int().min(0).max(100),
    summary: summaryDoc,
    createdAt: time,
    updatedAt: time,
});

export const yearDoc = z.object({
    entries: z.record(day, z.object({ kg, note: note.optional() })),
});

export const groupDoc = z.object({
    name,
    kind: z.enum(KINDS),
    ownerUid: z.string(),
    memberUids: z.array(z.string()).min(1).max(20),
    members: z.record(z.string(), z.object({ share: z.enum(SHARE), joinedAt: time })),
    goal: z.object({
        type: z.enum(['checkins', 'progress']), target: z.number().int(), startDate: day, endDate: day,
    }).nullable(),
    createdAt: time,
});

export const eventDoc = z.object({
    type: z.enum(['checkin', 'milestone', 'joined', 'goal']),
    uid: z.string(),
    value: z.number().optional(),
    cheers: z.record(z.string(), z.enum(CHEERS)),
    at: time,
});

export const inviteDoc = z.object({
    type: z.enum(['link', 'email']),
    groupId: z.string(),
    createdBy: z.string(),
    email: z.string().optional(),
    emailKey: z.string().optional(),
    createdAt: time,
    expiresAt: time,
});
