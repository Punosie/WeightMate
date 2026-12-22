import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createDemoApi } from "../src/lib/demo.js";
import { trend } from "../src/lib/trend.js";
import * as requests from "../src/schemas/requests.js";
import * as responses from "../src/schemas/responses.js";

const { trend: trendCases, $comment: _, ...cases } = JSON.parse(readFileSync(new URL("../../shared/contract-cases.json", import.meta.url)));

describe("the same examples as the API", () => {
  for (const [name, { valid, invalid }] of Object.entries(cases)) {
    it(name, () => {
      for (const body of valid) expect(requests.problems(requests[name], body)).toBeNull();
      for (const body of invalid) expect(requests.problems(requests[name], body), JSON.stringify(body)).not.toBeNull();
    });
  }
  it("trend", () => { for (const c of trendCases) expect(trend(c.entries.map(([date, kg]) => ({ date, kg }))).at(-1) ?? null, JSON.stringify(c)).toEqual(c.last === null ? null : expect.closeTo(c.last, 2)); });
});

describe("the demo answers like the API", () => {
  const api = createDemoApi();
  it("reads", async () => {
    responses.me.parse(await api.me());
    responses.weights.parse(await api.weights());
    responses.groups.parse(await api.groups());
    responses.group.parse(await api.group("demo-family"));
  });
  it("changes", async () => {
    responses.saved.parse(await api.saveWeight({ date: "2026-01-02", kg: 80 }));
    responses.onlyUser.parse(await api.deleteWeight("2026-01-02"));
    responses.onlyUser.parse(await api.updateProfile({ goal: { type: "maintain", targetKg: 72, today: "2026-12-01" } }));
    responses.group.parse(await api.createGroup({ name: "Test", kind: "friends", share: "weight" }));
    responses.invite.parse(await api.createInvite({ id: "demo-family", type: "link" }));
    await api.cheer({ id: "demo-family", eventId: "e2", cheer: "clap" });
    await api.cheer({ id: "demo-family", eventId: "e2", cheer: null });
    expect((await api.group("demo-family")).events.find((e) => e.id === "e2").cheers).toEqual({ fire: 2, clap: 1 });
  });
  it("never shows a weight that is not shared", async () => {
    const { members } = await api.group("demo-family");
    for (const m of members) expect(m.trendKg === undefined).toBe(m.share !== "weight");
    expect(members.find((m) => m.share === "checkins")).not.toHaveProperty("progress");
  });
});
