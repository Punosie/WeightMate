// Pure maths behind the summary each check-in updates. The frontend has the same
// trend in src/lib/trend.js; shared/contract-cases.json keeps both in step.
import { invalid } from '../errors.js';

const DAY = 864e5;
const SMOOTHING_DAYS = 10;

export const addDays = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

/** Moves towards each new weight, more after a longer gap, so one odd day barely shows. */
export const trend = (entries) => {
    let value = null;
    let last;
    return entries.map(({ date, kg }) => {
        value = value === null ? kg : value + (kg - value) * (1 - Math.exp(-daysBetween(last, date) / SMOOTHING_DAYS));
        last = date;
        return value;
    });
};

const round = (n, places = 2) => Number(n.toFixed(places));

export const progressOf = (goal, entries, trendKg) => {
    if (trendKg === null) return 0;
    if (goal.type === 'maintain') {
        // Share of the last 30 days' check-ins that stayed within 2% of the target
        const from = addDays(entries.at(-1).date, -30);
        const recent = entries.filter((e) => e.date > from);
        const steady = recent.filter((e) => Math.abs(e.kg - goal.targetKg) <= goal.targetKg * 0.02);
        return Math.round((steady.length / recent.length) * 100);
    }
    const done = (goal.startKg - trendKg) / (goal.startKg - goal.targetKg);
    return Math.round(Math.min(1, Math.max(0, done)) * 100);
};

/** `entries` must be sorted by date. */
export const summarise = (entries, goal) => {
    const latest = entries.at(-1);
    const trendKg = latest ? round(trend(entries).at(-1)) : null;
    const from = latest && addDays(latest.date, -100);
    const sinceGoal = entries.filter((e) => e.date >= goal.startDate);
    return {
        count: entries.length,
        firstDate: entries[0]?.date ?? null,
        latestDate: latest?.date ?? null,
        latestKg: latest?.kg ?? null,
        trendKg,
        progress: sinceGoal.length ? progressOf(goal, sinceGoal, trendKg) : 0,
        recentDates: entries.filter((e) => e.date > from).map((e) => e.date),
    };
};

export const milestoneOf = (goal, progress) => (goal.type === 'maintain' ? 0 : [100, 75, 50, 25].find((m) => progress >= m) ?? 0);

/** Refuses goals that point the wrong way or into the underweight range (BMI below 18.5). */
export const checkGoal = ({ type, targetKg }, currentKg, heightCm) => {
    const lowest = Math.ceil(18.5 * (heightCm / 100) ** 2 * 10) / 10;
    const fail = (message) => { throw invalid('Please check the highlighted fields', { 'goal.targetKg': message }); };
    if (targetKg < lowest) fail(`For your height, the lowest target is ${lowest} kg. Talk to a doctor about anything lower.`);
    if (type === 'lose' && targetKg >= currentKg) fail('To lose weight, choose a target below your current weight');
    if (type === 'gain' && targetKg <= currentKg) fail('To gain weight, choose a target above your current weight');
};

/** People ahead of UTC may already be on tomorrow's date. */
export const checkDay = (date) => {
    if (date > addDays(new Date().toISOString().slice(0, 10), 1)) throw invalid('Please check the highlighted fields', { date: 'This date is in the future' });
    if (date < '1950-01-01') throw invalid('Please check the highlighted fields', { date: 'This date is too long ago' });
};
