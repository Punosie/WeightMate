import { z } from 'zod';

export const MATES = ['bear', 'cat', 'frog', 'fox', 'owl', 'penguin', 'bunny', 'koala', 'lion', 'panda'];
export const COLORS = ['butter', 'coral', 'olive', 'sky', 'plum', 'mint'];
export const UNITS = ['kg', 'lb', 'st'];
export const GOALS = ['lose', 'gain', 'maintain'];
export const SHARE = ['checkins', 'progress', 'weight'];
export const CHEERS = ['clap', 'heart', 'fire', 'strong'];
export const KINDS = ['family', 'friends'];

const isDay = (s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

/** A calendar day, YYYY-MM-DD, that really exists. */
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2027-01-31').refine(isDay, 'This date does not exist');

export const kg = z.number().min(20, 'Must be at least 20 kg').max(400, 'Must be at most 400 kg').transform((n) => Math.round(n * 100) / 100);
export const heightCm = z.number().min(100, 'Must be at least 100 cm').max(250, 'Must be at most 250 cm');
export const note = z.string().trim().max(140, 'Keep it under 140 characters');
export const name = z.string().trim().min(1, 'Enter a name').max(40, 'Keep it under 40 characters');

export const avatar = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('initials'), color: z.enum(COLORS) }),
    z.strictObject({ kind: z.literal('mate'), mate: z.enum(MATES), color: z.enum(COLORS) }),
]);
