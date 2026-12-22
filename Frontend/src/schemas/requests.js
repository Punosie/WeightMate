// Checked in the browser before anything is sent, for instant feedback.
// The API checks again with its own schemas (Backend/src/schemas/http.js).
import { z } from "zod";

export const MATES = ["bear", "cat", "frog", "fox", "owl", "penguin", "bunny", "koala", "lion", "panda"];
export const COLORS = ["butter", "coral", "olive", "sky", "plum", "mint"];
export const CHEERS = ["clap", "heart", "fire", "strong"];
const SHARE = ["checkins", "progress", "weight"];
const GOALS = ["lose", "gain", "maintain"];

const isDay = (s) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; };
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-01-31").refine(isDay, "This date does not exist");
export const kg = z.number("Enter your weight").min(20, "Must be at least 20 kg").max(400, "Must be at most 400 kg");
export const note = z.string().trim().max(140, "Keep it under 140 characters");
export const name = z.string().trim().min(1, "Enter a name").max(40, "Keep it under 40 characters");
export const heightCm = z.number("Enter your height").min(100, "Must be at least 100 cm").max(250, "Must be at most 250 cm");
export const share = z.enum(SHARE);

export const avatar = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("initials"), color: z.enum(COLORS) }),
  z.strictObject({ kind: z.literal("mate"), mate: z.enum(MATES), color: z.enum(COLORS) }),
]);

export const createProfile = z.strictObject({
  name,
  avatar,
  birthYear: z.number("Enter the year you were born").int("Enter a year like 1990").min(1900, "Enter a year like 1990").max(new Date().getFullYear() - 18, "WeightMate is for people aged 18 and over"),
  heightCm,
  unit: z.enum(["kg", "lb", "st"]),
  currentKg: kg,
  goal: z.strictObject({ type: z.enum(GOALS), targetKg: kg }),
  today: day,
  isAdult: z.literal(true, "Confirm that you are 18 or older"),
});

export const saveWeight = z.strictObject({ kg, note: note.optional() });
export const createGroup = z.strictObject({ name, kind: z.enum(["family", "friends"]), share });
export const groupGoal = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("checkins"), target: z.number("Enter a number").int("Use a whole number").min(1, "Must be at least 1").max(1800, "Must be at most 1800"), startDate: day, endDate: day }),
  z.strictObject({ type: z.literal("progress"), target: z.number("Enter a number").int("Use a whole number").min(1, "Must be at least 1").max(100, "Must be at most 100"), startDate: day, endDate: day }),
]).refine((g) => g.endDate > g.startDate, { path: ["endDate"], message: "The end must be after the start" })
  .refine((g) => Date.parse(g.endDate) - Date.parse(g.startDate) <= 90 * 864e5, { path: ["endDate"], message: "Choose at most 90 days" });
export const createInvite = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("link") }),
  z.strictObject({ type: z.literal("email"), email: z.email("Enter an email address").max(254) }),
]);

/** Field name to message, or null when everything is fine. */
export const problems = (schema, value) => {
  const result = schema.safeParse(value);
  if (result.success) return null;
  const fields = {};
  for (const issue of result.error.issues) fields[issue.path.join(".") || "form"] ??= issue.message;
  return fields;
};
