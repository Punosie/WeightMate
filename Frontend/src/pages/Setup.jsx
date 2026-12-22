import { useEffect, useRef, useState } from "react";
import AvatarPicker from "../components/AvatarPicker.jsx";
import GoalFields from "../components/GoalFields.jsx";
import HeightInput from "../components/HeightInput.jsx";
import { Avatar, Button, Choice, Field, inputStyle, Logo } from "../components/ui.jsx";
import WeightInput from "../components/WeightInput.jsx";
import { useChange } from "../lib/data.jsx";
import { today } from "../lib/dates.js";
import { useTitle } from "../lib/head.js";
import { MATES } from "../lib/mates.js";
import { signOut } from "../lib/session.jsx";
import { goalProblem } from "../lib/trend.js";
import { formatWeight } from "../lib/units.js";
import { createProfile, problems } from "../schemas/requests.js";

const STEPS = [["name", "avatar"], ["birthYear", "heightCm", "currentKg"], ["goal", "goal.targetKg", "isAdult"]];
const TITLES = ["Who's checking in?", "Where are you starting?", "Where are you heading?"];

export default function Setup({ person }) {
  useTitle("Set up");
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(() => ({
    name: person.name.slice(0, 40), avatar: { kind: "mate", mate: MATES[person.uid.charCodeAt(0) % MATES.length], color: "butter" },
    birthYear: "", unit: "kg", heightCm: null, currentKg: null, goal: { type: "lose", targetKg: null }, isAdult: false,
  }));
  const heading = useRef(null);
  const create = useChange("createProfile", { refresh: ["weights", "groups"] });
  const set = (fields) => setForm((f) => ({ ...f, ...fields }));
  useEffect(() => { if (step) heading.current.focus(); }, [step]);

  const submit = (event) => {
    event.preventDefault();
    const body = { ...form, birthYear: form.birthYear === "" ? null : Number(form.birthYear), today: today() };
    const all = problems(createProfile, body) ?? {};
    const found = Object.fromEntries(Object.entries(all).filter(([k]) => STEPS[step].includes(k)));
    if (step === 2 && !Object.keys(found).length) {
      const problem = goalProblem(form.goal, form.currentKg, form.heightCm, (kg) => formatWeight(kg, form.unit));
      if (problem) found["goal.targetKg"] = problem;
    }
    setErrors(found);
    if (Object.keys(found).length) return;
    if (step < 2) setStep(step + 1);
    else create.mutate(body, { onError: (error) => error.fields && setErrors(error.fields) });
  };

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[minmax(18rem,2fr)_3fr]">
      <aside className="on-colour flex items-center justify-between gap-4 bg-butter p-5 md:flex-col md:items-start md:p-10">
        <Logo className="size-11" tile={false} />
        <Avatar key={JSON.stringify(form.avatar)} avatar={form.avatar} name={form.name} className="pop size-16 ring-4 ring-paper md:size-[min(16rem,80%)] md:self-center" />
        <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={signOut}>Use another account</button>
      </aside>
      <main className="mx-auto w-full max-w-xl px-5 py-8 md:self-center">
        <p className="text-muted">Step {step + 1} of 3</p>
        <h1 ref={heading} tabIndex={-1} className="mt-1 mb-7 text-4xl outline-none sm:text-5xl">{TITLES[step]}</h1>
        <form noValidate onSubmit={submit} className="grid gap-6">
          {step === 0 && <>
            <Field label="Your name" hint="Your groups see this." error={errors.name}>{(p) => <input {...p} maxLength={40} autoComplete="given-name" value={form.name} onChange={(e) => set({ name: e.target.value })} className={inputStyle} />}</Field>
            <AvatarPicker value={form.avatar} name={form.name} onChange={(avatar) => set({ avatar })} />
          </>}
          {step === 1 && <>
            <Choice label="Units" value={form.unit} onChange={(unit) => set({ unit })} options={[{ value: "kg", label: "kg, cm" }, { value: "lb", label: "lb, ft" }, { value: "st", label: "st, ft" }]} />
            <Field label="Weight today" error={errors.currentKg}>{(p) => <WeightInput key={form.unit} {...p} kg={form.currentKg} unit={form.unit} onChange={(currentKg) => set({ currentKg })} />}</Field>
            <Field label="Height" hint="Only used to keep targets in a healthy range." error={errors.heightCm}>{(p) => <HeightInput key={form.unit} {...p} cm={form.heightCm} unit={form.unit} onChange={(heightCm) => set({ heightCm })} />}</Field>
            <Field label="Year you were born" error={errors.birthYear}>{(p) => <input {...p} inputMode="numeric" maxLength={4} placeholder="1990" value={form.birthYear} onChange={(e) => set({ birthYear: e.target.value.replace(/\D/g, "") })} className={inputStyle} />}</Field>
          </>}
          {step === 2 && <>
            <GoalFields goal={form.goal} unit={form.unit} heightCm={form.heightCm} error={errors["goal.targetKg"] ?? errors.goal} onChange={(goal) => set({ goal })} />
            <div>
              <label className="flex items-start gap-3"><input type="checkbox" checked={form.isAdult} onChange={(e) => set({ isAdult: e.target.checked })} className="mt-1 size-5 shrink-0 accent-ink" /><span>I am 18 or older, and I agree to the <a href="/terms" target="_blank" className="font-semibold underline">terms</a> and <a href="/privacy" target="_blank" className="font-semibold underline">privacy policy</a>.</span></label>
              {errors.isAdult && <p role="alert" className="mt-1.5 text-sm font-medium text-accent">{errors.isAdult}</p>}
            </div>
            <p className="text-sm text-muted">WeightMate is not medical advice. If you are pregnant, unwell or recovering from an eating disorder, talk to a doctor first.</p>
          </>}
          <div className="flex gap-3">{step > 0 && <Button look="plain" onClick={() => setStep(step - 1)}>Back</Button>}<Button type="submit" busy={create.isPending} className="flex-1">{step < 2 ? "Continue" : "Start tracking"}</Button></div>
        </form>
      </main>
    </div>
  );
}
