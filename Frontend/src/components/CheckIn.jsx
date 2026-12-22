import { useState } from "react";
import { Check, Pencil } from "lucide-react";
import { useChange } from "../lib/data.jsx";
import { fullDate, relativeDay, today } from "../lib/dates.js";
import { toast } from "../lib/toast.js";
import { formatWeight, weightParts } from "../lib/units.js";
import { problems, saveWeight } from "../schemas/requests.js";
import { Button, Dialog, Field, inputStyle } from "./ui.jsx";
import WeightInput from "./WeightInput.jsx";

const MILESTONE = { 25: "A quarter of the way there", 50: "Halfway to your goal", 75: "Three quarters done", 100: "You reached your goal" };

const useSave = (done) => useChange("saveWeight", {
  refresh: ["weights", "groups", "group"],
  done: (data) => { toast(data.reached ? `${MILESTONE[data.reached]}!` : "Check-in saved"); done?.(); },
});

/** The one thing to do each day, so it gets the only field of colour on the page. */
export function CheckInCard({ user, entries }) {
  const now = today();
  const entry = entries.find((e) => e.date === now);
  const [editing, setEditing] = useState(false);
  const [kg, setKg] = useState(entry?.kg ?? user.summary.latestKg);
  const [note, setNote] = useState(entry?.note ?? "");
  const [errors, setErrors] = useState(null);
  const save = useSave(() => setEditing(false));

  const submit = (event) => {
    event.preventDefault();
    const body = { kg, ...(note.trim() && { note: note.trim() }) };
    const found = problems(saveWeight, body);
    setErrors(found);
    if (!found) save.mutate({ date: now, ...body });
  };

  if (entry && !editing) {
    const { value, unit } = weightParts(entry.kg, user.unit);
    return (
      <section aria-label="Today's check-in" className="on-colour flex flex-col justify-between gap-6 rounded-3xl bg-butter p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl"><Check aria-hidden strokeWidth={3} className="size-6" />Checked in today</h2>
          <Button look="outline" size="sm" icon={Pencil} onClick={() => { setKg(entry.kg); setNote(entry.note ?? ""); setEditing(true); }}>Change</Button>
        </div>
        <p className="figures text-[clamp(3.4rem,15vw,5.5rem)] leading-none">{value} <span className="text-2xl tracking-normal">{unit}</span></p>
        <p>{entry.note || "That's all for today. See you tomorrow, or whenever suits you."}</p>
      </section>
    );
  }
  return (
    <form onSubmit={submit} aria-label="Today's check-in" className="on-colour flex flex-col justify-between gap-6 rounded-3xl bg-butter p-6 sm:p-8">
      <h2 className="text-xl">What does the scale say today?</h2>
      <div>
        <WeightInput key={user.unit} big kg={kg} unit={user.unit} onChange={setKg} aria-label={`Weight in ${user.unit === "st" ? "stones" : user.unit}`} aria-invalid={Boolean(errors?.kg) || undefined} />
        {errors?.kg && <p role="alert" className="mt-2 text-center font-semibold">{errors.kg}</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        <input aria-label="Note (optional)" placeholder="Add a note (optional)" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-12 min-w-0 flex-[1_1_12rem] rounded-full border-2 border-night/25 bg-transparent px-5 placeholder:text-night/70 focus:border-night focus:outline-none" />
        <Button type="submit" busy={save.isPending} className="flex-[1_0_auto] bg-night! text-paper!">Save check-in</Button>
      </div>
    </form>
  );
}

/** Adds a past day, or corrects one. */
export function EntryDialog({ user, entry, taken, onClose }) {
  const [date, setDate] = useState(entry?.date ?? today());
  const [kg, setKg] = useState(entry?.kg ?? user.summary.latestKg);
  const [note, setNote] = useState(entry?.note ?? "");
  const [errors, setErrors] = useState(null);
  const save = useSave(onClose);
  const submit = (event) => {
    event.preventDefault();
    const body = { kg, ...(note.trim() && { note: note.trim() }) };
    const found = { ...problems(saveWeight, body), ...((!date || date > today()) && { date: "Choose today or an earlier day" }) };
    setErrors(found);
    if (!Object.keys(found).length) save.mutate({ date, ...body });
  };
  return (
    <Dialog title={entry ? relativeDay(entry.date) : "Add a check-in"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        {!entry && <Field label="Day" error={errors?.date} hint={taken.has(date) ? `This replaces ${formatWeight(taken.get(date), user.unit)} on ${fullDate(date)}.` : undefined}>{(p) => <input {...p} type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} className={inputStyle} />}</Field>}
        <Field label="Weight" error={errors?.kg}>{(p) => <WeightInput {...p} kg={kg} unit={user.unit} onChange={setKg} />}</Field>
        <Field label="Note (optional)" error={errors?.note}>{(p) => <input {...p} maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} className={inputStyle} />}</Field>
        <Button type="submit" busy={save.isPending}>Save check-in</Button>
      </form>
    </Dialog>
  );
}
