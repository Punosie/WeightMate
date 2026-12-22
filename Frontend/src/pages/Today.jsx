import { useState } from "react";
import { Link } from "react-router";
import { Check, Mail } from "lucide-react";
import Chart from "../components/Chart.jsx";
import { CheckInCard } from "../components/CheckIn.jsx";
import { InviteCard } from "../components/InviteCard.jsx";
import { Avatar, Button, Failure, Loading, Meter, PageHeader } from "../components/ui.jsx";
import { useApp, useGroups, useMe, useWeights } from "../lib/data.jsx";
import { addDays, longDate, monthName, relativeDay, today, weekday, weekOf } from "../lib/dates.js";
import { change, estimate, RHYTHM_DAYS, rhythm } from "../lib/trend.js";
import { formatChange, formatWeight, weightParts } from "../lib/units.js";

const greeting = (hour) => (hour < 5 ? "Hello" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");

function Goal({ user, entries }) {
  const { goal, summary } = user;
  const month = estimate(entries, goal);
  const { base } = useApp();
  return (
    <section aria-labelledby="goal" className="rounded-3xl bg-card p-6">
      <div className="flex items-baseline justify-between gap-3"><h2 id="goal" className="text-xl">{goal.type === "maintain" ? `Hold ${formatWeight(goal.targetKg, user.unit)}` : `Reach ${formatWeight(goal.targetKg, user.unit)}`}</h2><span className="figures text-2xl">{summary.progress}%</span></div>
      <Meter value={summary.progress} label="Progress towards your goal" className="mt-4 h-4" tone="bg-trend" />
      <p className="mt-4 text-muted">
        {goal.type === "maintain" ? "The share of your check-ins in the last 30 days that stayed within 2% of your target."
          : summary.progress >= 100 ? <>You got there. <Link to={`${base}/you`} className="font-semibold text-ink underline underline-offset-4">Choose what comes next</Link>.</>
            : month ? `At the pace of the last four weeks, you would get there around ${monthName(month)}.` : `You started at ${formatWeight(goal.startKg, user.unit)}. Slow and steady counts.`}
      </p>
    </section>
  );
}

function Rhythm({ entries }) {
  const now = today();
  const dates = entries.map((e) => e.date);
  const { weeks, run } = rhythm(dates, now);
  const done = new Set(dates);
  const start = weekOf(now);
  const left = Math.max(0, RHYTHM_DAYS - weeks.at(-1).days);
  return (
    <section aria-labelledby="rhythm" className="rounded-3xl bg-card p-6">
      <div className="flex items-baseline justify-between gap-3"><h2 id="rhythm" className="text-xl">Weekly rhythm</h2><p className="font-semibold">{run} {run === 1 ? "week" : "weeks"} in a row</p></div>
      <ol className="mt-4 grid grid-cols-7 gap-1.5 text-center text-sm">
        {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => (
          <li key={d} aria-label={`${longDate(d)}${done.has(d) ? ", checked in" : ""}`} className={d > now ? "opacity-40" : ""}>
            <span aria-hidden className="text-muted">{weekday(d)}</span>
            <span aria-hidden className={`mt-1 grid aspect-square place-items-center rounded-full ${done.has(d) ? "bg-olive text-night" : d === now ? "border-2 border-dashed border-ink" : "bg-well"}`}>{done.has(d) && <Check strokeWidth={3} className="size-[45%]" />}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-muted">{left ? `${left} more ${left === 1 ? "day" : "days"} keeps your rhythm this week.` : "This week counts. Anything more is a bonus."}</p>
    </section>
  );
}

function GroupPeek({ groups }) {
  const { base } = useApp();
  return (
    <section aria-labelledby="mates" className="rounded-3xl bg-card p-6">
      <h2 id="mates" className="text-xl">Your mates</h2>
      {groups.length ? groups.slice(0, 2).map((g) => {
        const active = g.members.filter((m) => m.latestDate && relativeDay(m.latestDate) === "Today").length;
        return (
          <Link key={g.id} to={`${base}/groups/${g.id}`} className="-mx-3 mt-3 flex items-center gap-4 rounded-2xl p-3 hover:bg-well">
            <span className="flex -space-x-3">{g.members.slice(0, 4).map((m) => <Avatar key={m.uid} avatar={m.avatar} name={m.name} className="size-10 ring-2 ring-card" />)}</span>
            <span className="min-w-0"><b className="block truncate">{g.name}</b><span className="text-sm text-muted">{active} of {g.members.length} checked in today</span></span>
          </Link>
        );
      }) : <><p className="mt-2 text-muted">It's easier with company. Family and friends see your effort, and only see weights if you say so.</p><Button to={`${base}/groups`} look="plain" className="mt-4">Start a group</Button></>}
    </section>
  );
}

export default function Today() {
  const [now] = useState(() => new Date());
  const [me, weights, groups] = [useMe(), useWeights(), useGroups()];
  const { base } = useApp();
  if (me.isError || weights.isError) return <Failure error={me.error ?? weights.error} retry={() => { me.refetch(); weights.refetch(); }} />;
  if (!me.data?.user || !weights.data) return <Loading />;
  const { user, invites } = me.data;
  const { entries } = weights.data;
  const monthly = change(entries, 30);
  const { value, unit } = weightParts(user.summary.trendKg ?? user.goal.startKg, user.unit);
  return (
    <>
      <PageHeader title={`${greeting(now.getHours())}, ${user.name.split(" ")[0]}`} text={longDate(today(now))} />
      {invites.map((i) => <InviteCard key={i.id} invite={i} icon={Mail} />)}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <CheckInCard key={entries.at(-1)?.date} user={user} entries={entries} />
        <section aria-labelledby="trend" className="flex flex-col justify-between gap-4 rounded-3xl bg-card p-6">
          <div className="flex items-start justify-between gap-3">
            <div><h2 id="trend" className="text-xl">Your trend</h2><p className="figures mt-2 text-5xl">{value} <span className="text-xl tracking-normal">{unit}</span></p></div>
            <Button to={`${base}/progress`} look="plain" size="sm">See progress</Button>
          </div>
          {entries.length > 1 ? <Chart bare entries={entries.slice(-45)} all={entries} unit={user.unit} height={130} label="Trend over your last check-ins" /> : <p className="text-muted">After a few check-ins, a line appears here that ignores the daily ups and downs.</p>}
          <p className="text-muted">{monthly === null ? "Your change over 30 days shows once there is a month of check-ins." : `${formatChange(monthly, user.unit)} over the last 30 days`}</p>
        </section>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Goal user={user} entries={entries} />
        <Rhythm entries={entries} />
        <GroupPeek groups={groups.data?.groups ?? []} />
      </div>
    </>
  );
}
