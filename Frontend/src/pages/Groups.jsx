import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Mail, Plus } from "lucide-react";
import { InviteCard } from "../components/InviteCard.jsx";
import { SHARE_OPTIONS } from "../components/groupParts.jsx";
import { Avatar, Button, Choice, Dialog, Empty, Failure, Field, inputStyle, Loading, Meter, PageHeader } from "../components/ui.jsx";
import { useApp, useChange, useGroups, useMe } from "../lib/data.jsx";
import { createGroup, problems } from "../schemas/requests.js";

function CreateDialog({ onClose }) {
  const { base } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", kind: "family", share: "progress" });
  const [errors, setErrors] = useState(null);
  const create = useChange("createGroup", { refresh: ["groups"], done: (g) => navigate(`${base}/groups/${g.id}?invite=1`) });
  const submit = (e) => { e.preventDefault(); const found = problems(createGroup, form); setErrors(found); if (!found) create.mutate(form); };
  return (
    <Dialog title="Start a group" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-6">
        <Field label="Group name" error={errors?.name}>{(p) => <input {...p} autoFocus maxLength={40} placeholder={form.kind === "family" ? "The Raos" : "Sunday runners"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputStyle} />}</Field>
        <Choice label="Who is it for?" options={[{ value: "family", label: "Family" }, { value: "friends", label: "Friends" }]} value={form.kind} onChange={(kind) => setForm({ ...form, kind })} />
        <Choice column label="What should this group see of you?" options={SHARE_OPTIONS} value={form.share} onChange={(share) => setForm({ ...form, share })} />
        <Button type="submit" busy={create.isPending}>Create group</Button>
      </form>
    </Dialog>
  );
}

export default function Groups() {
  const { base } = useApp();
  const [me, groups] = [useMe(), useGroups()];
  const [creating, setCreating] = useState(false);
  if (groups.isError) return <Failure error={groups.error} retry={groups.refetch} />;
  if (!groups.data) return <Loading />;
  const list = groups.data.groups;
  return (
    <>
      <PageHeader title="Groups" text="Everyone decides for themselves what each group can see.">{list.length > 0 && <Button icon={Plus} onClick={() => setCreating(true)}>Start a group</Button>}</PageHeader>
      {(me.data?.invites ?? []).map((i) => <InviteCard key={i.id} invite={i} icon={Mail} />)}
      {list.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((g) => (
            <li key={g.id}>
              <Link to={`${base}/groups/${g.id}`} className={`on-colour flex h-full min-h-56 flex-col justify-between gap-6 rounded-3xl p-6 transition-transform hover:-rotate-1 ${g.kind === "family" ? "bg-olive" : "bg-coral"}`}>
                <div><h2 className="text-3xl">{g.name}</h2><p className="mt-1">{g.members.length} {g.members.length === 1 ? "person" : "people"}</p></div>
                {g.goal ? <div><p className="mb-2 font-semibold">{g.goal.type === "checkins" ? `${g.goal.current} of ${g.goal.target} check-ins together` : `${g.goal.current}% average progress, aiming for ${g.goal.target}%`}</p><Meter value={g.goal.current} max={g.goal.target} label="Group goal" /></div> : <p>No shared goal yet</p>}
                <span className="flex -space-x-3">{g.members.slice(0, 7).map((m) => <Avatar key={m.uid} avatar={m.avatar} name={m.name} className="size-11 ring-2 ring-paper" />)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <Empty mate="owl" title="Bring your people" text="Start a group for your family or friends, invite them with a link, and work towards one goal together."><Button icon={Plus} onClick={() => setCreating(true)}>Start a group</Button></Empty>}
      {creating && <CreateDialog onClose={() => setCreating(false)} />}
    </>
  );
}
