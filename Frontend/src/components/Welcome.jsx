import { useState } from "react";
import { ChartSpline, LockKeyhole, UsersRound } from "lucide-react";
import { sampleEntries } from "../lib/demo.js";
import Chart from "./Chart.jsx";
import { PublicHeader } from "./Public.jsx";
import SignInButton from "./SignIn.jsx";
import { Avatar, Button, Meter } from "./ui.jsx";

const POINTS = [
  [ChartSpline, "See your real trend", "Check in with one number. The line ignores daily ups and downs."],
  [UsersRound, "Reach a goal together", "Start a group with family or friends and count your check-ins as one."],
  [LockKeyhole, "Choose what they see", "Only your check-ins, your progress, or your weight. You decide for each group."],
];
const FAMILY = [["fox", "butter", 24], ["owl", "plum", 21], ["lion", "coral", 17], ["penguin", "sky", 11]];

/** The product at a glance, with sample numbers. */
function Preview() {
  const [entries] = useState(() => sampleEntries({ from: 78.2, to: 72.4, days: 84 }));
  return (
    <figure aria-label="A sample of the app: a weight trend and a family goal" className="mx-auto grid w-full max-w-lg gap-4">
      <div className="-rotate-2 rounded-4xl bg-card p-6 text-ink sm:p-7">
        <p className="display text-xl">Your trend</p>
        <p className="figures mt-1 text-5xl">73.0 <span className="text-xl tracking-normal">kg</span></p>
        <div className="mt-4"><Chart bare entries={entries} height={130} label="Sample trend" /></div>
        <p className="mt-3 text-muted">Going down, slowly and steadily</p>
      </div>
      <div className="on-colour rotate-1 rounded-4xl bg-olive p-6 sm:p-7">
        <p className="display text-xl">The Raos</p>
        <p className="mt-2"><span className="figures text-5xl">73</span> <span className="font-semibold">of 90 check-ins together</span></p>
        <Meter value={73} max={90} label="Sample family goal" className="mt-4 h-4" />
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">{FAMILY.map(([mate, color, n]) => <li key={mate} className="flex items-center gap-2"><Avatar avatar={{ kind: "mate", mate, color }} name={mate} className="size-9 ring-2 ring-paper" /><b>{n}</b></li>)}</ul>
      </div>
      <figcaption className="text-center text-sm">Sample data</figcaption>
    </figure>
  );
}

/** Shown to anyone who is not signed in. Many people arrive here first, so it says what WeightMate is. */
export default function Welcome({ title, text }) {
  return (
    <div className="on-colour min-h-dvh overflow-x-clip bg-butter">
      <PublicHeader signIn={false} />
      <main id="main" className="page grid items-center gap-x-16 gap-y-12 pt-6 pb-16 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[1.1fr_1fr] lg:pt-0">
        <div>
          <h1 className="text-[clamp(2.5rem,6vw,4.75rem)]">{title}</h1>
          <p className="mt-5 max-w-xl text-lg">{text}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3"><SignInButton size="lg" className="bg-night! text-paper!" /><Button look="outline" size="lg" to="/demo">Try the demo</Button></div>
          <p className="mt-3">Free, with no ads. New here? Signing in creates your account.</p>
          <ul className="mt-10 grid gap-5">
            {POINTS.map(([Icon, name, more]) => <li key={name} className="flex gap-4"><Icon aria-hidden className="mt-0.5 size-7 shrink-0" /><p><b className="block text-lg">{name}</b>{more}</p></li>)}
          </ul>
        </div>
        <Preview />
      </main>
    </div>
  );
}
