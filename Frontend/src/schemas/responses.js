// What the API answers. A mismatch shows up here as one clear error, not as a crash deep in a page.
import { z } from "zod";
import { avatar, CHEERS, day, kg, share } from "./requests.js";

const progress = z.number().min(0).max(100);
const goalType = z.enum(["lose", "gain", "maintain"]);

export const user = z.object({
  name: z.string(), avatar, birthYear: z.number(), heightCm: z.number(), unit: z.enum(["kg", "lb", "st"]),
  goal: z.object({ type: goalType, startKg: kg, targetKg: kg, startDate: day }),
  summary: z.object({
    count: z.number(), firstDate: day.nullable(), latestDate: day.nullable(), latestKg: kg.nullable(), trendKg: kg.nullable(), progress, recentDates: z.array(day),
  }),
  createdAt: z.string(), updatedAt: z.string(),
});
const preview = z.object({ groupName: z.string(), kind: z.enum(["family", "friends"]), memberCount: z.number(), invitedBy: z.string().nullable() });
const entry = z.object({ date: day, kg, note: z.string().optional() });

export const me = z.object({ user: user.nullable(), invites: z.array(preview.extend({ id: z.string() })) });
export const onlyUser = z.object({ user });
export const weights = z.object({ entries: z.array(entry) });
export const saved = z.object({ user, entry, reached: z.number().nullable() });
export const imported = z.object({ user, added: z.number(), skipped: z.number() });
export const invitePreview = preview;
export const invite = z.object({ id: z.string(), type: z.enum(["link", "email"]), email: z.string().optional(), code: z.string().optional(), expiresAt: z.string() });
export const invites = z.object({ invites: z.array(invite) });

const member = z.object({
  uid: z.string(), name: z.string(), avatar, isOwner: z.boolean(), isYou: z.boolean(), share, joinedAt: z.string(),
  latestDate: day.nullable(), week: z.array(day), progress: progress.optional(), goalType: goalType.optional(), trendKg: kg.nullable().optional(), targetKg: kg.optional(),
});
const summary = z.object({
  id: z.string(), name: z.string(), kind: z.enum(["family", "friends"]), isOwner: z.boolean(), share, createdAt: z.string(), members: z.array(member),
  goal: z.object({
    type: z.enum(["checkins", "progress"]), target: z.number(), startDate: day, endDate: day, current: z.number(),
    parts: z.array(z.object({ uid: z.string(), value: z.number() })).optional(), counted: z.number().optional(),
  }).nullable(),
});
export const groups = z.object({ groups: z.array(summary) });
export const group = summary.extend({
  events: z.array(z.object({
    id: z.string(), type: z.enum(["checkin", "milestone", "joined", "goal"]), uid: z.string(), value: z.number().optional(), at: z.string(),
    cheers: z.partialRecord(z.enum(CHEERS), z.number()), yourCheer: z.enum(CHEERS).nullable(),
  })),
});
export const anything = z.looseObject({});
