// The same trend as Backend/src/services/progress.js; shared/contract-cases.json keeps both in step.
import { addDays, daysBetween, weekOf } from "./dates.js";

const SMOOTHING_DAYS = 10;
/** Check-in days that make a week count. Missing a day, or four, breaks nothing. */
export const RHYTHM_DAYS = 3;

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

export const progressOf = (goal, entries, trendKg) => {
  if (trendKg === null) return 0;
  if (goal.type === "maintain") {
    const from = addDays(entries.at(-1).date, -30);
    const recent = entries.filter((e) => e.date > from);
    return Math.round((recent.filter((e) => Math.abs(e.kg - goal.targetKg) <= goal.targetKg * 0.02).length / recent.length) * 100);
  }
  return Math.round(Math.min(1, Math.max(0, (goal.startKg - trendKg) / (goal.startKg - goal.targetKg))) * 100);
};

export const summarise = (entries, goal) => {
  const latest = entries.at(-1);
  const trendKg = latest ? Number(trend(entries).at(-1).toFixed(2)) : null;
  const sinceGoal = entries.filter((e) => e.date >= goal.startDate);
  return {
    count: entries.length, firstDate: entries[0]?.date ?? null, latestDate: latest?.date ?? null, latestKg: latest?.kg ?? null, trendKg,
    progress: sinceGoal.length ? progressOf(goal, sinceGoal, trendKg) : 0,
    recentDates: latest ? entries.filter((e) => e.date > addDays(latest.date, -100)).map((e) => e.date) : [],
  };
};

/** Change of the trend over the last `days`, or null without enough history. */
export const change = (entries, days) => {
  if (entries.length < 2) return null;
  const line = trend(entries);
  const from = addDays(entries.at(-1).date, -days);
  const start = entries.findLastIndex((e) => e.date <= from);
  if (start < 0) return null;
  return line.at(-1) - line[start];
};

/** The month the goal is likely reached at the pace of the last four weeks. Null when unclear. */
export const estimate = (entries, goal) => {
  if (goal.type === "maintain" || entries.length < 8) return null;
  const monthly = change(entries, 28);
  if (monthly === null) return null;
  const left = goal.targetKg - trend(entries).at(-1);
  if (goal.type === "lose" ? left >= 0 : left <= 0) return null;
  const days = left / (monthly / 28);
  return days > 0 && days < 730 ? addDays(entries.at(-1).date, Math.round(days)) : null;
};

/** The last weeks, oldest first, and how many in a row had enough check-ins. The current week never breaks a run. */
export const rhythm = (dates, now, count = 8) => {
  const perWeek = Map.groupBy(new Set(dates), weekOf);
  const thisWeek = weekOf(now);
  const days = (start) => perWeek.get(start)?.length ?? 0;
  const weeks = Array.from({ length: count }, (_, i) => addDays(thisWeek, (i - count + 1) * 7)).map((start) => ({ start, days: days(start), kept: days(start) >= RHYTHM_DAYS }));
  let run = days(thisWeek) >= RHYTHM_DAYS ? 1 : 0;
  for (let start = addDays(thisWeek, -7); days(start) >= RHYTHM_DAYS; start = addDays(start, -7)) run += 1;
  return { weeks, run };
};

export const lowestTarget = (heightCm) => Math.ceil(18.5 * (heightCm / 100) ** 2 * 10) / 10;

/** Why a goal cannot be used, or null. The API applies the same rules. */
export const goalProblem = ({ type, targetKg }, currentKg, heightCm, show = (n) => `${n} kg`) => {
  const lowest = lowestTarget(heightCm);
  if (targetKg < lowest) return `For your height, the lowest target is ${show(lowest)}. Talk to a doctor about anything lower.`;
  if (type === "lose" && targetKg >= currentKg) return "To lose weight, choose a target below your current weight";
  if (type === "gain" && targetKg <= currentKg) return "To gain weight, choose a target above your current weight";
  return null;
};
