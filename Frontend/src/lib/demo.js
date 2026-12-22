// The whole app without a server: sample people, kept in memory until the page is reloaded.
import { addDays, today } from "./dates.js";
import { summarise } from "./trend.js";

/** Repeatable "random" numbers, so the demo and the product pictures always look the same. */
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** A believable history: a slow change with daily ups and downs and some missed days. */
export const sampleEntries = ({ from, to, days, seed = 7, wobble = 1.5, now = today(), skip = 0.22 }) => {
  const random = seeded(seed);
  const entries = [];
  for (let i = 0; i <= days; i += 1) {
    const [a, b, c] = [random(), random(), random()];
    if (i > 0 && i < days - 1 && c < skip) continue;
    const eased = from + (to - from) * (1 - (1 - i / days) ** 1.4);
    entries.push({ date: addDays(now, i - days), kg: Math.round((eased + (a + b - 1) * wobble) * 10) / 10 });
  }
  return entries;
};

const PEOPLE = [
  { uid: "asha", name: "Asha", avatar: { kind: "mate", mate: "owl", color: "plum" }, share: "progress", goal: ["lose", 82, 74], to: 76.4, days: 90, seed: 11 },
  { uid: "kabir", name: "Kabir", avatar: { kind: "mate", mate: "lion", color: "olive" }, share: "weight", goal: ["gain", 61, 67], to: 64.1, days: 75, seed: 23 },
  { uid: "dev", name: "Dev", avatar: { kind: "initials", color: "sky" }, share: "checkins", goal: ["lose", 90, 82], to: 87, days: 40, seed: 31 },
];

export const createDemoApi = () => {
  const now = today();
  let entries = sampleEntries({ from: 78.2, to: 72.1, days: 112, now }).filter((e) => e.date < now);
  entries[Math.floor(entries.length * 0.6)].note = "Back from Goa";
  let user = {
    name: "Meera Rao", avatar: { kind: "mate", mate: "fox", color: "butter" }, birthYear: 1993, heightCm: 166, unit: "kg",
    goal: { type: "lose", startKg: 78.2, targetKg: 68, startDate: entries[0].date }, createdAt: `${entries[0].date}T08:00:00Z`, updatedAt: `${now}T08:00:00Z`,
  };
  const others = PEOPLE.map(({ goal: [type, startKg, targetKg], to, days, seed, ...p }) => {
    const own = sampleEntries({ from: startKg, to, days, seed, now });
    const goal = { type, startKg, targetKg, startDate: own[0].date };
    return { ...p, goal, summary: summarise(own, goal) };
  });
  const at = (days, time) => new Date(`${addDays(now, -days)}T${time}:00Z`).toISOString();
  let groups = [{
    id: "demo-family", name: "The Raos", kind: "family", isOwner: true, share: "progress", createdAt: at(80, "09:00"), people: ["me", "asha", "kabir", "dev"],
    goal: { type: "checkins", target: 90, startDate: addDays(now, -24), endDate: addDays(now, 6) },
    events: [
      { id: "e1", type: "checkin", uid: "asha", at: at(0, "02:10"), cheers: { heart: 1 }, yourCheer: null },
      { id: "e2", type: "milestone", uid: "kabir", value: 50, at: at(1, "07:30"), cheers: { fire: 2, clap: 1 }, yourCheer: null },
      { id: "e3", type: "checkin", uid: "me", at: at(1, "02:45"), cheers: { strong: 2 }, yourCheer: null },
      { id: "e4", type: "checkin", uid: "dev", at: at(2, "03:15"), cheers: {}, yourCheer: null },
      { id: "e5", type: "goal", uid: "me", at: at(24, "10:00"), cheers: {}, yourCheer: null },
    ],
  }];
  let invites = [];

  const meView = () => ({ ...user, summary: summarise(entries, user.goal) });
  const view = (group) => {
    const members = group.people.map((id) => {
      const p = id === "me" ? { ...meView(), uid: "me", share: group.share } : others.find((o) => o.uid === id);
      return {
        uid: p.uid, name: p.name, avatar: p.avatar, share: p.share, isYou: id === "me", isOwner: id === (group.owner ?? "me"), joinedAt: group.createdAt,
        latestDate: p.summary.latestDate, week: p.summary.recentDates.filter((d) => d > addDays(now, -7)),
        ...(p.share !== "checkins" && { progress: p.summary.progress, goalType: p.goal.type }),
        ...(p.share === "weight" && { trendKg: p.summary.trendKg, targetKg: p.goal.targetKg }),
        all: p.summary.recentDates,
      };
    });
    const { goal } = group;
    let shown = null;
    if (goal?.type === "checkins") {
      const parts = members.map((m) => ({ uid: m.uid, value: m.all.filter((d) => d >= goal.startDate && d <= goal.endDate).length }));
      shown = { ...goal, parts, current: parts.reduce((sum, p) => sum + p.value, 0) };
    } else if (goal) {
      const sharing = members.filter((m) => m.progress !== undefined);
      shown = { ...goal, counted: sharing.length, current: Math.round(sharing.reduce((sum, m) => sum + m.progress, 0) / (sharing.length || 1)) };
    }
    const { people: _p, owner: _o, ...rest } = group;
    return { ...rest, isOwner: (group.owner ?? "me") === "me", goal: shown, members: members.map(({ all: _, ...m }) => m) };
  };
  const find = (id) => { const g = groups.find((x) => x.id === id); if (!g) throw Object.assign(new Error("This group was not found"), { status: 404 }); return g; };
  const edit = (id, fields) => { groups = groups.map((g) => (g.id === id ? { ...g, ...fields } : g)); return view(find(id)); };
  const event = (type, extra) => ({ id: crypto.randomUUID(), type, uid: "me", at: new Date().toISOString(), cheers: {}, yourCheer: null, ...extra });

  const api = {
    me: () => ({ user: meView(), invites: [] }),
    updateProfile: ({ goal, ...body }) => {
      const { trendKg } = meView().summary;
      user = { ...user, ...body, ...(goal && { goal: { type: goal.type, targetKg: goal.targetKg, startKg: trendKg, startDate: goal.today } }) };
      return { user: meView() };
    },
    deleteAccount: () => null,
    exportAll: () => ({ profile: meView(), weights: entries, groups: groups.map((g) => ({ name: g.name, share: g.share })) }),
    weights: () => ({ entries }),
    saveWeight: ({ date, kg, note }) => {
      const before = meView().summary.progress;
      const entry = { date, kg, ...(note && { note }) };
      entries = [...entries.filter((e) => e.date !== date), entry].sort((a, b) => (a.date < b.date ? -1 : 1));
      const after = meView().summary.progress;
      if (date === now) groups = groups.map((g) => (g.events.some((e) => e.uid === "me" && e.today) ? g : { ...g, events: [event("checkin", { today: true }), ...g.events] }));
      return { user: meView(), entry, reached: [25, 50, 75, 100].findLast((m) => before < m && after >= m) ?? null };
    },
    deleteWeight: (date) => { entries = entries.filter((e) => e.date !== date); return { user: meView() }; },
    importWeights: (incoming) => {
      const fresh = incoming.filter((e) => !entries.some((x) => x.date === e.date));
      entries = [...entries, ...fresh].sort((a, b) => (a.date < b.date ? -1 : 1));
      return { user: meView(), added: fresh.length, skipped: incoming.length - fresh.length };
    },
    groups: () => ({ groups: groups.map(view) }),
    group: (id) => view(find(id)),
    createGroup: (body) => {
      const group = { id: crypto.randomUUID(), ...body, createdAt: new Date().toISOString(), people: ["me"], goal: null, events: [event("joined")] };
      groups = [...groups, group];
      return view(group);
    },
    updateGroup: ({ id, ...body }) => edit(id, body),
    deleteGroup: (id) => { groups = groups.filter((g) => g.id !== id); return null; },
    setGoal: ({ id, goal }) => edit(id, { goal, ...(goal && { events: [event("goal"), ...find(id).events] }) }),
    setShare: ({ id, share }) => edit(id, { share }),
    transfer: ({ id, ownerUid }) => edit(id, { owner: ownerUid }),
    removeMember: ({ id, uid }) => {
      if (uid === "me") { groups = groups.filter((g) => g.id !== id); return null; }
      edit(id, { people: find(id).people.filter((p) => p !== uid), events: find(id).events.filter((e) => e.uid !== uid) });
      return null;
    },
    invites: () => ({ invites }),
    createInvite: ({ id: _, type, email }) => {
      const invite = { id: crypto.randomUUID(), type, ...(email && { email }), expiresAt: new Date(Date.now() + 7 * 864e5).toISOString() };
      invites = [...invites, invite];
      return { ...invite, ...(type === "link" && { code: "demo-link-sample" }) };
    },
    revokeInvite: ({ inviteId }) => { invites = invites.filter((i) => i.id !== inviteId); return null; },
    cheer: ({ id, eventId, cheer }) => {
      edit(id, { events: find(id).events.map((e) => {
        if (e.id !== eventId) return e;
        const cheers = { ...e.cheers };
        if (e.yourCheer && !(cheers[e.yourCheer] -= 1)) delete cheers[e.yourCheer];
        if (cheer) cheers[cheer] = (cheers[cheer] ?? 0) + 1;
        return { ...e, cheers, yourCheer: cheer };
      }) });
      return null;
    },
  };
  // Same promises as the real thing, so pages cannot tell the difference
  return Object.fromEntries(Object.entries(api).map(([name, run]) => [name, async (arg) => run(arg)]));
};
