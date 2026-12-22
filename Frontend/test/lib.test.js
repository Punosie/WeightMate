import { describe, expect, it } from "vitest";
import { parseCsv, reminderFile, toCsv } from "../src/lib/csv.js";
import { addDays, relativeDay, today, weekOf } from "../src/lib/dates.js";
import { recapOf } from "../src/lib/recap.js";
import { FAQ, pageMeta, PATHS } from "../src/lib/seo.js";
import { change, estimate, goalProblem, lowestTarget, rhythm, summarise, trend } from "../src/lib/trend.js";
import { formatChange, formatWeight, fromFeet, fromKg, toFeet, toKg } from "../src/lib/units.js";

const daily = (count, kg, start = "2026-01-01") => Array.from({ length: count }, (_, i) => ({ date: addDays(start, i), kg: kg(i) }));

describe("dates", () => {
  it("uses the person's own day", () => expect(today(new Date(2026, 0, 5, 0, 10))).toBe("2026-01-05"));
  it("starts weeks on Monday", () => { expect(weekOf("2026-12-20")).toBe("2026-12-14"); expect(weekOf("2026-12-21")).toBe("2026-12-21"); });
  it("names recent days", () => { expect(relativeDay("2026-01-04", "2026-01-05")).toBe("Yesterday"); expect(relativeDay("2025-12-01", "2026-01-05")).toBe("1 Dec"); });
});

describe("units", () => {
  it("converts and comes back", () => { for (const kg of [48.3, 72.5, 120]) expect(toKg(fromKg(kg, "lb"), "lb")).toBeCloseTo(kg, 6); });
  it("formats", () => {
    expect(formatWeight(72.46, "kg")).toBe("72.5 kg");
    expect(formatWeight(76.2, "st")).toBe("12 st 0 lb");
    expect(formatWeight(76.1, "st")).toBe("12 st 0 lb"); // never "11 st 14 lb"
    expect(formatChange(-0.44, "kg")).toBe("−0.4 kg");
    expect(formatChange(-0.01, "kg")).toBe("0.0 kg");
    expect(formatChange(1, "st")).toBe("+2.2 lb");
  });
  it("height", () => { expect(toFeet(182.9)).toEqual({ ft: 6, in: 0 }); expect(fromFeet(5, 10)).toBeCloseTo(177.8); });
});

describe("trend", () => {
  it("barely moves on one odd day", () => { const line = trend([...daily(30, () => 70), { date: "2026-01-31", kg: 73 }]); expect(line.at(-1)).toBeLessThan(70.3); });
  it("needs history before it talks about change", () => { expect(change(daily(10, () => 70), 30)).toBeNull(); expect(change(daily(60, (i) => 80 - i * 0.1), 30)).toBeCloseTo(-3, 0); });
  it("estimates only when moving towards the goal", () => {
    const losing = daily(60, (i) => 80 - i * 0.05);
    expect(estimate(losing, { type: "lose", targetKg: 75 }) > "2026-03-01").toBe(true);
    expect(estimate(losing, { type: "gain", targetKg: 90 })).toBeNull();
    expect(estimate(daily(60, () => 80), { type: "lose", targetKg: 75 })).toBeNull();
  });
  it("counts progress from the day the goal was set", () => {
    const s = summarise(daily(20, () => 70), { type: "lose", startKg: 80, targetKg: 60, startDate: "2026-01-10" });
    expect(s.progress).toBe(50);
    expect(summarise([], { type: "lose", startKg: 80, targetKg: 60, startDate: "2026-01-10" })).toMatchObject({ count: 0, trendKg: null, progress: 0 });
  });
  it("keeps the rhythm through missed days and the current week", () => {
    const dates = ["2026-12-01", "2026-12-03", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-12", "2026-12-14"];
    expect(rhythm(dates, "2026-12-15").run).toBe(2);
    expect(rhythm([...dates, "2026-12-15", "2026-12-16"], "2026-12-16").run).toBe(3);
    expect(rhythm(dates, "2026-12-29").run).toBe(0);
  });
  it("refuses underweight targets", () => {
    expect(lowestTarget(170)).toBe(53.5);
    expect(goalProblem({ type: "lose", targetKg: 50 }, 70, 170)).toMatch(/53.5/);
    expect(goalProblem({ type: "lose", targetKg: 75 }, 70, 170)).toMatch(/below/);
    expect(goalProblem({ type: "gain", targetKg: 75 }, 70, 170)).toBeNull();
  });
});

describe("files", () => {
  it("reads its own export", () => {
    const entries = [{ date: "2026-01-02", kg: 70.5, note: 'said "hi", left' }, { date: "2026-01-03", kg: 70.1 }];
    expect(parseCsv(toCsv(entries), "lb")).toEqual({ entries, bad: 0 });
  });
  it("defuses formulas", () => expect(toCsv([{ date: "2026-01-02", kg: 70, note: "=1+1" }])).toContain("'=1+1"));
  it("works out the date order, or asks", () => {
    expect(parseCsv("Date;Weight (lb)\n13/02/2026;154,3", "kg").entries).toEqual([{ date: "2026-02-13", kg: 69.99 }]);
    expect(parseCsv("date,weight\n03/04/2026,70", "kg")).toEqual({ ambiguous: "03/04/2026" });
    expect(parseCsv("date,weight\n03/04/2026,70", "kg", "mdy").entries[0].date).toBe("2026-03-04");
  });
  it("counts rows it cannot use", () => { expect(parseCsv("date,weight\n2026-02-30,70\n2026-02-01,7\n2026-02-02,70", "kg")).toMatchObject({ bad: 2 }); expect(parseCsv("a,b\n1,2", "kg").error).toBeTruthy(); });
  it("makes a repeating reminder", () => expect(reminderFile("07:30", false, "2026-01-05")).toMatch(/DTSTART:20260105T073000\r\n[\s\S]*BYDAY=MO,WE,FR/));
});

it("sums up a month", () => {
  const recap = recapOf(daily(45, (i) => 80 - i * 0.1), "2026-01");
  expect(recap).toMatchObject({ count: 31, weeks: 5 });
  expect(recap.change).toBeLessThan(0);
});

it("gives every public page its own metadata", () => {
  const open = PATHS.map(pageMeta).filter((m) => !m.noindex);
  expect(new Set(open.map((m) => m.title)).size).toBe(open.length);
  for (const m of open) { expect(m.title.length, m.title).toBeLessThanOrEqual(65); expect(m.description.length, m.path).toBeLessThanOrEqual(160); }
  expect(pageMeta("/").graph.find((g) => g["@type"] === "FAQPage").mainEntity).toHaveLength(FAQ.length);
  expect(pageMeta("/nope").noindex).toBe(true);
});
