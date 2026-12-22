import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { CalendarCheck, Flag, Settings, Trophy, UserPlus, Users } from "lucide-react";
import { CHEERS, MemberRow, SHARE_OPTIONS } from "../components/groupParts.jsx";
import InviteDialog from "../components/InviteDialog.jsx";
import { Avatar, Button, Choice, Confirm, Dialog, Empty, Failure, Field, IconButton, inputStyle, Loading, Meter } from "../components/ui.jsx";
import { useApp, useChange, useGroup, useMe } from "../lib/data.jsx";
import { addDays, daysBetween, relativeDay, shortDate, today } from "../lib/dates.js";
import { toast } from "../lib/toast.js";
import { groupGoal, problems } from "../schemas/requests.js";

function GoalDialog({ group, onClose }) {
  const now = today();
  const people = group.members.length;
  const [type, setType] = useState(group.goal?.type ?? "checkins");
  const [target, setTarget] = useState(group.goal?.target ?? people * 12);
  const [days, setDays] = useState(30);
  const [errors, setErrors] = useState(null);
  const set = useChange("setGoal", { refresh: ["groups", "group"], done: (_, { goal }) => { toast(goal ? "Goal set" : "Goal removed"); onClose(); } });
  const submit = (e) => {
    e.preventDefault();
    const goal = { type, target: Number(target), startDate: now, endDate: addDays(now, days) };
    const found = problems(groupGoal, goal);
    setErrors(found);
    if (!found) set.mutate({ id: group.id, goal });
  };
  return (
    <Dialog title="Shared goal" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-6">
        <Choice column label="What do you want to do together?" value={type} onChange={(t) => { setType(t); setTarget(t === "checkins" ? people * 12 : 50); }} options={[
          { value: "checkins", label: "Check in together", text: "Everyone's check-ins count towards one number. Works for every sharing level." },
          { value: "progress", label: "Move forward together", text: "The average progress of everyone who shares it reaches a percentage." },
        ]} />
        <Field label={type === "checkins" ? "Check-ins together" : "Average progress in %"} error={errors?.target} hint={type === "checkins" ? `That is about ${Math.max(1, Math.round((target / people / days) * 7))} a week each.` : undefined}>{(p) => <input {...p} type="number" inputMode="numeric" min="1" value={target} onChange={(e) => setTarget(e.target.value)} className={inputStyle} />}</Field>
        <Choice label="For how long?" value={days} onChange={setDays} options={[{ value: 14, label: "2 weeks" }, { value: 30, label: "30 days" }, { value: 60, label: "60 days" }, { value: 90, label: "90 days" }]} />
        <div className="flex flex-wrap gap-3"><Button type="submit" className="flex-1" busy={set.isPending}>Set goal</Button>{group.goal && <Button look="plain" onClick={() => set.mutate({ id: group.id, goal: null })}>Remove goal</Button>}</div>
      </form>
    </Dialog>
  );
}

function SettingsDialog({ group, onClose }) {
  const { base } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState(group.name);
  const [confirm, setConfirm] = useState(null);
  const away = () => navigate(`${base}/groups`, { replace: true });
  const share = useChange("setShare", { refresh: ["groups"], done: () => toast("Saved. The group sees this from now on") });
  const rename = useChange("updateGroup", { refresh: ["groups"], done: () => toast("Group renamed") });
  const transfer = useChange("transfer", { refresh: ["groups"], done: () => { setConfirm(null); toast("Group handed over"); } });
  const leave = useChange("removeMember", { refresh: ["groups"], done: away });
  const destroy = useChange("deleteGroup", { refresh: ["groups"], done: away });
  const others = group.members.filter((m) => !m.isYou);

  if (confirm?.type === "leave") return <Confirm title={`Leave ${group.name}?`} text="Your check-ins and cheers disappear from the group. Your own history stays with you." action="Leave group" busy={leave.isPending} onConfirm={() => leave.mutate({ id: group.id, uid: group.members.find((m) => m.isYou).uid })} onClose={() => setConfirm(null)} />;
  if (confirm?.type === "delete") return <Confirm title={`Delete ${group.name}?`} text={`This removes the group for all ${group.members.length} people and cannot be undone. Everyone keeps their own history.`} action="Delete group" busy={destroy.isPending} onConfirm={() => destroy.mutate(group.id)} onClose={() => setConfirm(null)} />;
  if (confirm) return <Confirm title={`Hand over to ${confirm.member.name}?`} text="They can then rename the group, set goals, invite and remove people. You stay a member." action="Hand over" busy={transfer.isPending} onConfirm={() => transfer.mutate({ id: group.id, ownerUid: confirm.member.uid })} onClose={() => setConfirm(null)} />;

  return (
    <Dialog title="Group settings" onClose={onClose}>
      <div className="grid gap-7">
        <Choice column label="What this group sees of you" options={SHARE_OPTIONS} value={share.isPending ? share.variables.share : group.share} onChange={(s) => share.mutate({ id: group.id, share: s })} />
        {group.isOwner && (
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim() && name.trim() !== group.name) rename.mutate({ id: group.id, name: name.trim() }); }}>
            <Field label="Group name" className="flex-1">{(p) => <input {...p} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={inputStyle} />}</Field>
            <Button type="submit" look="plain" busy={rename.isPending}>Rename</Button>
          </form>
        )}
        {group.isOwner && others.length > 0 && (
          <section><h3 className="mb-2 text-lg">Hand the group to</h3><div className="flex flex-wrap gap-2">{others.map((m) => <Button key={m.uid} look="plain" size="sm" onClick={() => setConfirm({ type: "transfer", member: m })}>{m.name}</Button>)}</div></section>
        )}
        <div className="border-t border-line pt-5">{group.isOwner ? <Button look="danger" onClick={() => setConfirm({ type: "delete" })}>Delete group</Button> : <Button look="danger" onClick={() => setConfirm({ type: "leave" })}>Leave group</Button>}</div>
      </div>
    </Dialog>
  );
}

const TEXT = {
  checkin: () => "checked in", joined: () => "joined the group", goal: () => "set a new shared goal",
  milestone: (e) => (e.value === 100 ? "reached their goal" : e.value === 50 ? "is halfway to their goal" : `is ${e.value}% of the way there`),
};
const ICON = { checkin: CalendarCheck, joined: Users, goal: Flag, milestone: Trophy };

function Feed({ group }) {
  const cheer = useChange("cheer", { refresh: ["group"] });
  const people = new Map(group.members.map((m) => [m.uid, m]));
  return (
    <ol>
      {group.events.map((e) => {
        const who = people.get(e.uid);
        const Icon = ICON[e.type];
        return who && (
          <li key={e.id} className="flex gap-4 border-b border-line py-4 last:border-0">
            <span className="relative h-fit"><Avatar avatar={who.avatar} name={who.name} className="size-11" /><Icon aria-hidden className="absolute -right-1.5 -bottom-1.5 size-6 rounded-full bg-card p-1" /></span>
            <div className="min-w-0 flex-1">
              <p><b>{who.isYou ? "You" : who.name}</b> {who.isYou ? TEXT[e.type](e).replace("their", "your").replace(/^is /, "are ") : TEXT[e.type](e)}</p>
              <p className="text-sm text-muted">{relativeDay(today(new Date(e.at)))}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(CHEERS).filter(([key]) => !who.isYou || e.cheers[key]).map(([key, [label, CheerIcon]]) => {
                  const count = e.cheers[key] ?? 0;
                  const mine = e.yourCheer === key;
                  const style = `inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${mine ? "bg-coral text-night" : "bg-well"}`;
                  return who.isYou ? <span key={key} className={style}><CheerIcon aria-hidden className="size-4" /><span className="sr-only">{label}</span>{count}</span>
                    : <button key={key} type="button" aria-pressed={mine} aria-label={`${label}${count ? `, ${count}` : ""}`} title={label} className={`${style} hover:bg-coral hover:text-night`} onClick={() => cheer.mutate({ id: group.id, eventId: e.id, cheer: mine ? null : key })}><CheerIcon aria-hidden className="size-4" />{count > 0 && count}</button>;
                })}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Goal({ group, onEdit }) {
  const { goal } = group;
  if (!goal) return <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-lg">{group.isOwner ? "Give the group something to work on together." : "No shared goal yet. The group owner can set one."}</p>{group.isOwner && <Button className="bg-night! text-paper!" icon={Flag} onClick={onEdit}>Set a shared goal</Button>}</div>;
  const left = daysBetween(today(), goal.endDate);
  const done = goal.current >= goal.target;
  const people = new Map(group.members.map((m) => [m.uid, m]));
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p><span className="figures text-[clamp(3rem,11vw,5.5rem)] leading-none">{goal.current}{goal.type === "progress" && "%"}</span> <span className="text-xl font-semibold">of {goal.target}{goal.type === "progress" ? "% average progress" : " check-ins"}</span></p>
        <p className="font-semibold">{done ? "Done, together!" : left < 0 ? `Ended ${shortDate(goal.endDate)}` : left === 0 ? "Last day" : `${left} ${left === 1 ? "day" : "days"} left`}</p>
      </div>
      <Meter value={goal.current} max={goal.target} label="Shared goal" className="mt-4 h-5" />
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {goal.parts?.map((p) => people.has(p.uid) && <span key={p.uid} className="flex items-center gap-2"><Avatar avatar={people.get(p.uid).avatar} name={people.get(p.uid).name} className="size-9 ring-2 ring-paper" /><span className="font-semibold">{p.value}</span><span className="sr-only">from {people.get(p.uid).name}</span></span>)}
        {goal.type === "progress" && <span>Averaged over the {goal.counted} {goal.counted === 1 ? "person who shares" : "people who share"} progress</span>}
        {group.isOwner && <Button look="outline" size="sm" className="ml-auto" onClick={onEdit}>Change goal</Button>}
      </div>
    </div>
  );
}

export default function Group() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const query = useGroup(id);
  const me = useMe();
  const { base } = useApp();
  const [open, setOpen] = useState(params.has("invite") ? "invite" : null);
  const [removing, setRemoving] = useState(null);
  const remove = useChange("removeMember", { refresh: ["groups", "group"], done: () => { toast(`${removing.name} was removed`); setRemoving(null); } });
  const close = () => { setOpen(null); if (params.has("invite")) setParams({}, { replace: true }); };

  if (query.isError) return query.error.status === 404 ? <Empty mate="cat" title="You're not in this group" text="It may have been deleted, or you may have been removed."><Button to={`${base}/groups`}>See your groups</Button></Empty> : <Failure error={query.error} retry={query.refetch} />;
  if (!query.data) return <Loading />;
  const group = query.data;
  return (
    <>
      <header className={`on-colour mb-6 rounded-3xl p-6 sm:p-8 ${group.kind === "family" ? "bg-olive" : "bg-coral"}`}>
        <div className="mb-8 flex items-start justify-between gap-3">
          <div><h1 className="text-[clamp(2.1rem,6vw,3.6rem)]">{group.name}</h1><p className="mt-2">{group.members.length} {group.members.length === 1 ? "person" : "people"}</p></div>
          <div className="flex gap-1">{group.isOwner && <IconButton label="Invite people" icon={UserPlus} onClick={() => setOpen("invite")} />}<IconButton label="Group settings" icon={Settings} onClick={() => setOpen("settings")} /></div>
        </div>
        <Goal group={group} onEdit={() => setOpen("goal")} />
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-labelledby="people" className="rounded-3xl bg-card px-6 py-5">
          <h2 id="people" className="text-xl">People</h2>
          <ul className="divide-y divide-line">{group.members.map((m) => <li key={m.uid}><MemberRow member={m} unit={me.data?.user?.unit}>{group.isOwner && !m.isYou && <Button look="quiet" size="sm" onClick={() => setRemoving(m)}>Remove</Button>}</MemberRow></li>)}</ul>
          {group.members.length === 1 && group.isOwner && <Button look="plain" icon={UserPlus} className="mb-2 w-full" onClick={() => setOpen("invite")}>Invite people</Button>}
        </section>
        <section aria-labelledby="feed" className="rounded-3xl bg-card px-6 py-5"><h2 id="feed" className="text-xl">What's new</h2>{group.events.length ? <Feed group={group} /> : <p className="py-6 text-muted">Check-ins and milestones show up here.</p>}</section>
      </div>
      {open === "invite" && group.isOwner && <InviteDialog group={group} onClose={close} />}
      {open === "goal" && <GoalDialog group={group} onClose={close} />}
      {open === "settings" && <SettingsDialog group={group} onClose={close} />}
      {removing && <Confirm title={`Remove ${removing.name}?`} text="They lose access to the group, and their check-ins and cheers disappear from it." action="Remove" busy={remove.isPending} onConfirm={() => remove.mutate({ id: group.id, uid: removing.uid })} onClose={() => setRemoving(null)} />}
    </>
  );
}
