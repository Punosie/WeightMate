import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { CalendarPlus, Download, LogOut, Pencil, Upload } from "lucide-react";
import AvatarPicker from "../components/AvatarPicker.jsx";
import GoalFields from "../components/GoalFields.jsx";
import HeightInput from "../components/HeightInput.jsx";
import { Avatar, Button, Choice, Dialog, Failure, Field, inputStyle, Loading, PageHeader } from "../components/ui.jsx";
import { download, parseCsv, reminderFile, toCsv } from "../lib/csv.js";
import { useApp, useChange, useMe, useWeights } from "../lib/data.jsx";
import { today } from "../lib/dates.js";
import { signOut } from "../lib/session.jsx";
import { setTheme, useTheme } from "../lib/theme.js";
import { toast } from "../lib/toast.js";
import { goalProblem } from "../lib/trend.js";
import { formatWeight, toFeet } from "../lib/units.js";
import { heightCm as heightRule, name as nameRule } from "../schemas/requests.js";

const useUpdate = (onClose) => useChange("updateProfile", { refresh: ["groups", "group"], done: () => { toast("Changes saved"); onClose?.(); } });
const problem = (rule, value) => rule.safeParse(value).error?.issues[0].message;

function ProfileDialog({ user, onClose }) {
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [error, setError] = useState();
  const update = useUpdate(onClose);
  const submit = (e) => { e.preventDefault(); const found = problem(nameRule, name); setError(found); if (!found) update.mutate({ name: name.trim(), avatar }); };
  return <Dialog title="Name and picture" onClose={onClose}><form onSubmit={submit} className="grid gap-6"><Field label="Your name" error={error}>{(p) => <input {...p} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={inputStyle} />}</Field><AvatarPicker value={avatar} name={name} onChange={setAvatar} /><Button type="submit" busy={update.isPending}>Save changes</Button></form></Dialog>;
}

function GoalDialog({ user, onClose }) {
  const [goal, setGoal] = useState({ type: user.goal.type, targetKg: user.goal.targetKg });
  const [error, setError] = useState();
  const update = useUpdate(onClose);
  const submit = (e) => {
    e.preventDefault();
    const found = goal.targetKg === null ? "Enter a target" : goalProblem(goal, user.summary.trendKg ?? user.goal.startKg, user.heightCm, (kg) => formatWeight(kg, user.unit));
    setError(found);
    if (!found) update.mutate({ goal: { ...goal, today: today() } }, { onError: (err) => err.fields && setError(Object.values(err.fields)[0]) });
  };
  return <Dialog title="Change your goal" onClose={onClose}><form onSubmit={submit} className="grid gap-6"><p className="text-muted">A new goal starts from your trend today, so progress goes back to 0%. Your history stays.</p><GoalFields goal={goal} unit={user.unit} heightCm={user.heightCm} error={error} onChange={setGoal} /><Button type="submit" busy={update.isPending}>Save goal</Button></form></Dialog>;
}

function HeightDialog({ user, onClose }) {
  const [cm, setCm] = useState(user.heightCm);
  const [error, setError] = useState();
  const update = useUpdate(onClose);
  const submit = (e) => { e.preventDefault(); const found = problem(heightRule, cm); setError(found); if (!found) update.mutate({ heightCm: cm }, { onError: (err) => err.fields && setError(Object.values(err.fields)[0]) }); };
  return <Dialog title="Your height" onClose={onClose}><form onSubmit={submit} className="grid gap-6"><Field label="Height" error={error}>{(p) => <HeightInput {...p} cm={cm} unit={user.unit} onChange={setCm} />}</Field><Button type="submit" busy={update.isPending}>Save height</Button></form></Dialog>;
}

function ReminderDialog({ onClose }) {
  const [time, setTime] = useState("07:30");
  const [everyDay, setEveryDay] = useState(false);
  return <Dialog title="Calendar reminder" onClose={onClose}><form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); download("weightmate-reminder.ics", reminderFile(time, everyDay), "text/calendar"); toast("Open the file to add it to your calendar"); onClose(); }}><Field label="Time">{(p) => <input {...p} type="time" required value={time} onChange={(e) => setTime(e.target.value)} className={inputStyle} />}</Field><Choice label="How often?" value={everyDay} onChange={setEveryDay} options={[{ value: false, label: "Mon, Wed, Fri" }, { value: true, label: "Every day" }]} /><Button type="submit" icon={CalendarPlus}>Get calendar file</Button></form></Dialog>;
}

function ImportDialog({ user, onClose }) {
  const [text, setText] = useState(null);
  const [order, setOrder] = useState();
  const picker = useRef(null);
  const send = useChange("importWeights", { refresh: ["weights", "groups"], done: (d) => { toast(`${d.added} added${d.skipped ? `, ${d.skipped} skipped because the day already had a weight` : ""}`); onClose(); } });
  const result = text === null ? null : parseCsv(text, user.unit, order);
  const tooMany = result?.entries?.length > 2000;
  return (
    <Dialog title="Import weights" onClose={onClose}>
      <div className="grid gap-5">
        <p className="text-muted">Use a CSV file from another app. The first row needs a column called Date and one called Weight. Days you already have stay as they are.</p>
        <input ref={picker} type="file" accept=".csv,text/csv" aria-label="CSV file" className="sr-only" tabIndex={-1} onChange={async (e) => { setOrder(undefined); if (e.target.files[0]) setText(await e.target.files[0].text()); }} />
        <Button look="plain" icon={Upload} onClick={() => picker.current.click()}>Choose a file</Button>
        {result?.error && <p role="alert" className="font-medium text-accent">{result.error}</p>}
        {(result?.ambiguous || order) && <Choice label={`How should ${result?.ambiguous ?? "dates"} be read?`} value={order} onChange={setOrder} options={[{ value: "dmy", label: "Day first" }, { value: "mdy", label: "Month first" }]} />}
        {result?.entries && <p>{result.entries.length} {result.entries.length === 1 ? "day" : "days"} found{result.bad > 0 && `, ${result.bad} rows could not be read`}.{tooMany && " Please split the file: 2,000 days fit in one import."}</p>}
        {result?.entries?.length > 0 && <Button disabled={tooMany} busy={send.isPending} onClick={() => send.mutate(result.entries)}>Import {result.entries.length} {result.entries.length === 1 ? "day" : "days"}</Button>}
      </div>
    </Dialog>
  );
}

function DeleteDialog({ onClose }) {
  const [typed, setTyped] = useState("");
  const { demo } = useApp();
  const remove = useChange("deleteAccount", { done: async () => { if (!demo) await signOut(); location.assign("/"); } });
  return <Dialog title="Delete your account" onClose={onClose}><form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); remove.mutate(); }}><p>This deletes your profile, every check-in and your place in all groups. Groups you own pass to the member who joined first. It cannot be undone.</p><Field label="Type delete to confirm">{(p) => <input {...p} autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} className={inputStyle} />}</Field><Button type="submit" look="danger" disabled={typed.trim().toLowerCase() !== "delete"} busy={remove.isPending}>Delete my account</Button></form></Dialog>;
}

const Row = ({ label, value, children }) => <div className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-3 last:border-0"><div><p className="font-semibold">{label}</p>{value && <p className="text-muted">{value}</p>}</div><div className="flex flex-wrap gap-2">{children}</div></div>;
const Section = ({ title, children }) => <section className="mb-4 rounded-3xl bg-card px-6 py-5"><h2 className="mb-2 text-xl">{title}</h2>{children}</section>;
const Edit = (props) => <Button look="plain" size="sm" {...props}>Change</Button>;

export default function You() {
  const [me, weights] = [useMe(), useWeights()];
  const { api, demo } = useApp();
  const theme = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(null);
  const update = useUpdate();
  if (me.isError) return <Failure error={me.error} retry={me.refetch} />;
  if (!me.data?.user) return <Loading />;
  const { user } = me.data;
  const close = () => setOpen(null);
  const feet = toFeet(user.heightCm);
  const exportAll = async () => { try { download("weightmate-data.json", JSON.stringify(await api.exportAll(), null, 2), "application/json"); } catch (e) { toast(e.message, { tone: "bad" }); } };
  const leave = async () => { if (!demo) await signOut(); navigate("/"); };
  const D = { profile: ProfileDialog, goal: GoalDialog, height: HeightDialog, reminder: ReminderDialog, import: ImportDialog, delete: DeleteDialog }[open];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="You" />
      <section className="on-colour mb-4 flex flex-wrap items-center gap-5 rounded-3xl bg-coral p-6"><Avatar avatar={user.avatar} name={user.name} className="size-24 ring-4 ring-paper" /><div className="min-w-0 flex-1 basis-40"><h2 className="text-3xl">{user.name}</h2><p>{user.summary.count} check-ins so far</p></div><Button look="outline" icon={Pencil} onClick={() => setOpen("profile")}>Edit</Button></section>
      <Section title="Goal and body">
        <Row label="Goal" value={`${{ lose: "Lose, down to", gain: "Gain, up to", maintain: "Stay steady at" }[user.goal.type]} ${formatWeight(user.goal.targetKg, user.unit)}`}><Edit aria-label="Change goal" onClick={() => setOpen("goal")} /></Row>
        <Row label="Height" value={user.unit === "kg" ? `${Math.round(user.heightCm)} cm` : `${feet.ft} ft ${feet.in} in`}><Edit aria-label="Change height" onClick={() => setOpen("height")} /></Row>
        <Row label="Units"><Choice hideLabel label="Units" value={(update.isPending && update.variables.unit) || user.unit} onChange={(unit) => update.mutate({ unit })} options={[{ value: "kg", label: "kg" }, { value: "lb", label: "lb" }, { value: "st", label: "st" }]} /></Row>
      </Section>
      <Section title="App">
        <Row label="Theme"><Choice hideLabel label="Theme" value={theme} onChange={setTheme} options={[{ value: "auto", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} /></Row>
        <Row label="Reminder" value="A repeating event for your own calendar"><Button look="plain" size="sm" icon={CalendarPlus} onClick={() => setOpen("reminder")}>Set up</Button></Row>
      </Section>
      <Section title="Your data">
        <Row label="Weights" value="Works with spreadsheets and other apps"><Button look="plain" size="sm" icon={Upload} onClick={() => setOpen("import")}>Import</Button><Button look="plain" size="sm" icon={Download} disabled={!weights.data?.entries.length} onClick={() => download("weightmate-weights.csv", toCsv(weights.data.entries), "text/csv")}>Export CSV</Button></Row>
        <Row label="Everything we store about you"><Button look="plain" size="sm" icon={Download} onClick={exportAll}>Download</Button></Row>
        <Row label="Delete account" value="Removes all of it for good"><Button look="quiet" size="sm" className="text-accent!" onClick={() => setOpen("delete")}>Delete</Button></Row>
      </Section>
      <Button look="plain" icon={LogOut} onClick={leave}>{demo ? "Leave the demo" : "Sign out"}</Button>
      {D && <D user={user} onClose={close} />}
    </div>
  );
}
