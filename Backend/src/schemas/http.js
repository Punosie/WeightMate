// What clients may send. Unknown fields are rejected.
import { z } from 'zod';
import { avatar, CHEERS, day, GOALS, heightCm, kg, KINDS, name, note, SHARE, UNITS } from './common.js';

const goalType = z.enum(GOALS);

export const createProfile = z.strictObject({
    name,
    avatar,
    birthYear: z.number().int().min(1900).max(2100),
    heightCm,
    unit: z.enum(UNITS),
    currentKg: kg,
    goal: z.strictObject({ type: goalType, targetKg: kg }),
    today: day,
    isAdult: z.literal(true, 'You must be 18 or older'),
});

export const updateProfile = z.strictObject({
    name: name.optional(),
    avatar: avatar.optional(),
    heightCm: heightCm.optional(),
    unit: z.enum(UNITS).optional(),
    goal: z.strictObject({ type: goalType, targetKg: kg, today: day }).optional(),
}).refine((body) => Object.keys(body).length > 0, 'Nothing to update');

export const dayParam = z.strictObject({ date: day });
export const saveWeight = z.strictObject({ kg, note: note.optional() });
export const importWeights = z.strictObject({
    entries: z.array(z.strictObject({ date: day, kg, note: note.optional() })).min(1).max(2000),
});

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/, 'Not a valid id');
export const groupParams = z.strictObject({ groupId: id });
export const memberParams = z.strictObject({ groupId: id, uid: id });
export const eventParams = z.strictObject({ groupId: id, eventId: id });
export const inviteParams = z.strictObject({ inviteId: z.string().regex(/^[a-f0-9]{64}$/, 'Not a valid invite') });
export const groupInviteParams = z.strictObject({ groupId: id, inviteId: inviteParams.shape.inviteId });
export const codeParams = z.strictObject({ code: z.string().regex(/^[A-Za-z0-9_-]{16}$/, 'Not a valid invite') });

export const share = z.strictObject({ share: z.enum(SHARE) });
export const createGroup = z.strictObject({ name, kind: z.enum(KINDS), share: z.enum(SHARE).default('progress') });
export const updateGroup = z.strictObject({ name: name.optional(), kind: z.enum(KINDS).optional() })
    .refine((body) => Object.keys(body).length > 0, 'Nothing to update');
export const transferGroup = z.strictObject({ ownerUid: id });

export const groupGoal = z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('checkins'), target: z.number().int().min(1).max(1800), startDate: day, endDate: day }),
    z.strictObject({ type: z.literal('progress'), target: z.number().int().min(1).max(100), startDate: day, endDate: day }),
]).refine((g) => g.endDate > g.startDate, { path: ['endDate'], message: 'The end must be after the start' })
    .refine((g) => Date.parse(g.endDate) - Date.parse(g.startDate) <= 90 * 864e5, { path: ['endDate'], message: 'Choose at most 90 days' });

export const createInvite = z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('link') }),
    z.strictObject({ type: z.literal('email'), email: z.email('Enter an email address').max(254) }),
]);
export const cheer = z.strictObject({ cheer: z.enum(CHEERS).nullable() });
export const none = z.strictObject({});
