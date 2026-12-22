import { day } from "../schemas/requests.js";
import { today } from "./dates.js";
import { toKg } from "./units.js";

const cells = (line, separator) => [...line.matchAll(new RegExp(`(?:^|${separator})(?:"((?:[^"]|"")*)"|([^${separator}]*))`, "g"))].map((m) => (m[1]?.replaceAll('""', '"') ?? m[2] ?? "").trim());

/** Which order day and month are in, or null when every date could be read both ways. */
const dayFirst = (rows) => {
  for (const [a, b] of rows.map((r) => r.split(/[/.-]/).map(Number))) {
    if (a > 12 && a <= 31) return true;
    if (b > 12 && b <= 31) return false;
  }
  return null;
};

/**
 * Reads exports from other apps: any columns, as long as one is called date and one weight.
 * Returns `ambiguous` when 03/04/2026 could be March or April, so the person can choose.
 */
export const parseCsv = (text, unit, order) => {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  const separator = (lines[0] ?? "").includes(";") ? ";" : (lines[0] ?? "").includes("\t") ? "\t" : ",";
  const head = cells(lines[0] ?? "", separator).map((c) => c.toLowerCase());
  const at = { date: head.findIndex((c) => /date|time/.test(c)), weight: head.findIndex((c) => /weight|kg|lb/.test(c)), note: head.findIndex((c) => /note|comment/.test(c)) };
  if (at.date < 0 || at.weight < 0) return { error: "The first row needs a column called Date and one called Weight." };
  const rows = lines.slice(1).map((l) => cells(l, separator));
  const raw = rows.map((r) => (r[at.date] ?? "").split(/[T ]/)[0]);
  const isIso = raw.some((d) => /^\d{4}-/.test(d));
  const first = order ? order === "dmy" : dayFirst(raw);
  if (!isIso && first === null && raw.length) return { ambiguous: raw[0] };
  // The file's own unit wins over the profile's
  const fileUnit = /kg/.test(head[at.weight]) ? "kg" : /lb/.test(head[at.weight]) ? "lb" : unit === "kg" ? "kg" : "lb";
  const entries = new Map();
  let bad = 0;
  rows.forEach((row, i) => {
    let date = raw[i];
    if (!isIso) {
      const [a, b, y] = date.split(/[/.-]/);
      date = `${y?.length === 2 ? `20${y}` : y}-${(first ? b : a)?.padStart(2, "0")}-${(first ? a : b)?.padStart(2, "0")}`;
    }
    const value = Number.parseFloat((row[at.weight] ?? "").replace(",", "."));
    const kg = Math.round(toKg(value, fileUnit) * 100) / 100;
    const note = at.note < 0 ? "" : (row[at.note] ?? "").slice(0, 140);
    if (day.safeParse(date).success && date <= today() && kg >= 20 && kg <= 400) entries.set(date, { date, kg, ...(note && { note }) });
    else bad += 1;
  });
  return { entries: [...entries.values()], bad };
};

/** Quotes text and defuses spreadsheet formulas. */
const safe = (text) => { const s = /^[=+\-@\t]/.test(text) ? `'${text}` : text; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
export const toCsv = (entries) => ["Date,Weight (kg),Note", ...entries.map((e) => `${e.date},${e.kg},${safe(e.note ?? "")}`)].join("\r\n");

export const download = (name, content, type) => {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

/** A repeating reminder for any calendar app. */
export const reminderFile = (time, everyDay, start = today()) => {
  const at = `${start.replaceAll("-", "")}T${time.replace(":", "")}00`;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WeightMate//EN", "BEGIN:VEVENT", "UID:check-in@weightmate.vercel.app", `DTSTAMP:${at}Z`, `DTSTART:${at}`, "DURATION:PT5M",
    `RRULE:${everyDay ? "FREQ=DAILY" : "FREQ=WEEKLY;BYDAY=MO,WE,FR"}`, "SUMMARY:Check in on WeightMate", "URL:https://weightmate.vercel.app/app",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Check in on WeightMate", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
};
