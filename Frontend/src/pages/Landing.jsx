import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import Chart from "../components/Chart.jsx";
import { MemberRow, SHARE_OPTIONS } from "../components/groupParts.jsx";
import { PublicFooter, PublicHeader, useReturning } from "../components/Public.jsx";
import SignInButton from "../components/SignIn.jsx";
import { Avatar, Button, Choice, Mate, Meter } from "../components/ui.jsx";
import { wake } from "../lib/api.js";
import { addDays, today } from "../lib/dates.js";
import { sampleEntries } from "../lib/demo.js";
import { MATES } from "../lib/mates.js";
import { FAQ } from "../lib/seo.js";
import { trend } from "../lib/trend.js";
import { formatChange } from "../lib/units.js";

// Fixed days, so the built HTML and the browser draw the same picture
const LAST = "2026-12-20";
const SAMPLE = sampleEntries({ from: 78.2, to: 72.4, days: 84, now: LAST, wobble: 1.7 });
const WEIGHTS = [[850, 150, 900, 300], [300, 900, 200, 850], [900, 250, 700, 150], [200, 800, 350, 900], [700, 150, 900, 250]];

/** The line about wobbling wobbles once and settles. The line about mates never moves. */
function Headline() {
  return (
    <h1 className="text-[clamp(2.75rem,10.6vw,9rem)] leading-[1.04]">
      <span className="sr-only">Weight wobbles. Mates don't.</span>
      <span aria-hidden className="wobble block">
        {["Weight", "wobbles."].map((word, w) => <span key={word} style={{ animation: "none" }} className="wobble block! whitespace-nowrap">{[...word].map((letter, i) => { const [a, b, c, hold] = WEIGHTS[(i + w * 2) % 5]; return <span key={i} style={{ "--a": a, "--b": b, "--c": c, "--w": w ? hold : 850, "--i": i + w * 6 }}>{letter}</span>; })}</span>)}
      </span>
      <span aria-hidden className="block">Mates don't.</span>
    </h1>
  );
}

function TrendDemo() {
  const [offset, setOffset] = useState(1.8);
  const entries = useMemo(() => [...SAMPLE, { date: addDays(LAST, 1), kg: Math.round((SAMPLE.at(-1).kg + offset) * 10) / 10 }], [offset]);
  const line = trend(entries);
  const moved = line.at(-1) - line.at(-2);
  return (
    <div className="rounded-4xl bg-card p-5 sm:p-8">
      <Chart entries={entries} height={300} label="Sample weights" />
      <label className="mt-6 block"><span className="flex flex-wrap items-baseline justify-between gap-2 font-semibold"><span>Tomorrow the scale says</span><output className="figures text-3xl">{formatChange(offset, "kg")}</output></span>
        <input type="range" min="-3" max="3" step="0.1" value={offset} onChange={(e) => setOffset(Number(e.target.value))} aria-valuetext={formatChange(offset, "kg")} className="mt-3 h-8 w-full accent-trend" /></label>
      <p className="mt-2 text-lg" aria-live="polite">Your trend moves by <b>{formatChange(moved, "kg")}</b>.</p>
    </div>
  );
}

const ASHA = { uid: "asha", name: "Asha", avatar: { kind: "mate", mate: "owl", color: "plum" }, isOwner: false, isYou: false, week: [1, 2, 3, 4], goalType: "lose" };

function PrivacyDemo() {
  const [share, setShare] = useState("progress");
  const member = { ...ASHA, latestDate: today(), ...(share !== "checkins" && { progress: 62 }), ...(share === "weight" && { trendKg: 77, targetKg: 74 }) };
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2">
      <Choice column hideLabel label="What Asha shares" options={SHARE_OPTIONS} value={share} onChange={setShare} />
      <figure className="rounded-4xl bg-card p-5 sm:p-8"><figcaption className="text-muted">What Asha's family sees</figcaption><div className="min-h-32" aria-live="polite"><MemberRow member={member} /></div></figure>
    </div>
  );
}

const FAMILY = [["fox", "butter", 24], ["owl", "plum", 21], ["lion", "coral", 17], ["penguin", "sky", 11]];

function Start({ size = "lg" }) {
  const navigate = useNavigate();
  return useReturning() ? <Button size={size} to="/app" className="bg-night! text-paper!">Open the app</Button> : <SignInButton size={size} className="bg-night! text-paper!" onDone={() => navigate("/app")} />;
}

export default function Landing() {
  useEffect(() => { wake(); }, []);
  return (
    <div className="overflow-x-clip">
      <div className="on-colour bg-butter">
        <PublicHeader />
        <main id="main">
          <section className="page pt-6 sm:pt-10">
            <Headline />
            <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1fr_1.35fr]">
              <div className="pb-4 lg:pb-14">
                <p className="max-w-md text-xl">WeightMate is the weight tracker you share with family and friends. See where you're really heading and get there together. They only see your weight if you say so.</p>
                <div className="mt-7 flex flex-wrap items-center gap-3"><Start /><Button look="outline" size="lg" to="/demo">Try the demo</Button></div>
                <p className="mt-4">Free, with no ads.</p>
              </div>
              <div aria-hidden className="flex items-end justify-center overflow-y-clip lg:justify-end">
                {["koala", "fox", "owl", "bear", "frog"].map((m, i) => <Mate key={m} mate={m} className={`rise -mx-[2.5%] -mb-3 shrink-0 ${["w-[21%]", "w-[27%]", "w-[23%]", "w-[31%]", "w-[19%]"][i]}`} style={{ "--i": i }} />)}
              </div>
            </div>
          </section>
        </main>
      </div>

      <section className="page grid items-center gap-10 py-20 lg:grid-cols-[1fr_1.4fr] lg:py-28">
        <div><h2 className="text-[clamp(2.3rem,5.5vw,4.4rem)]">One bad morning changes nothing</h2><p className="mt-5 max-w-md text-lg text-muted">Salt, sleep and water move the scale every day. WeightMate draws the line underneath. Drag the slider and see how little one day matters.</p></div>
        <TrendDemo />
      </section>

      <section className="on-colour bg-olive py-20 lg:py-28">
        <div className="page">
          <h2 className="max-w-4xl text-[clamp(2.3rem,6.5vw,5.4rem)]">Your family, one number, thirty days</h2>
          <div className="mt-12 grid items-end gap-8 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <p><span className="figures text-[clamp(4.5rem,17vw,11rem)] leading-[0.85]">73</span> <span className="text-2xl font-semibold">of 90 check-ins</span></p>
              <Meter value={73} max={90} label="Sample group goal" className="mt-6 h-7" />
              <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3">{FAMILY.map(([mate, color, n]) => <li key={mate} className="flex items-center gap-2.5"><Avatar avatar={{ kind: "mate", mate, color }} name={mate} className="size-14" /><span className="figures text-2xl">{n}</span></li>)}</ul>
            </div>
            <p className="max-w-md text-lg">Set a goal for the whole group. Every check-in counts the same, whatever anyone weighs. Send a link on WhatsApp, cheer each other on, and watch the bar fill up.</p>
          </div>
        </div>
      </section>

      <section className="page py-20 lg:py-28">
        <h2 className="mb-10 max-w-3xl text-[clamp(2.3rem,5.5vw,4.4rem)]">Close to your people, private by choice</h2>
        <PrivacyDemo />
      </section>

      <section className="on-colour bg-plum">
        <div className="page grid items-center gap-10 py-20 lg:grid-cols-[1.2fr_1fr]">
          <div><h2 className="text-[clamp(2.3rem,6vw,5rem)]">Three days make a week</h2><p className="mt-5 max-w-lg text-lg">There is no streak to lose. Check in on any three days and the week counts. At the end of the month you get a picture worth sharing, with your weight left out.</p></div>
          <img src="/og/recap.webp" alt="Sample monthly recap with the number of check-ins and a trend line" width="540" height="675" loading="lazy" className="w-72 rotate-3 justify-self-center rounded-3xl sm:w-80" />
        </div>
      </section>

      <section className="page py-20 lg:py-28">
        <h2 className="text-[clamp(2.3rem,5.5vw,4.4rem)]">Choose your mate</h2>
        <p className="mt-4 max-w-xl text-lg text-muted">Your profile has no photo. Be one of ten characters, or just your initials.</p>
        <ul className="mt-10 grid grid-cols-5 gap-3 sm:gap-6 lg:grid-cols-10">{MATES.map((mate, i) => <li key={mate}><Avatar avatar={{ kind: "mate", mate, color: ["butter", "sky", "plum", "mint", "coral", "olive"][i % 6] }} name={mate} className="w-full transition-transform hover:-rotate-12" /></li>)}</ul>
      </section>

      <section className="page grid gap-10 pb-20 lg:grid-cols-[1fr_1.6fr] lg:pb-28">
        <h2 className="text-[clamp(2.3rem,5.5vw,4.4rem)]">Good questions</h2>
        <div>{FAQ.map(([q, a]) => <details key={q} className="group border-b-2 border-line"><summary className="flex min-h-16 list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="display text-3xl transition-transform group-open:rotate-45">+</span></summary><p className="max-w-2xl pb-6 text-muted">{a}</p></details>)}</div>
      </section>

      <section className="on-colour bg-butter"><div className="page flex flex-wrap items-end justify-between gap-8 pt-20"><div className="pb-16"><h2 className="max-w-3xl text-[clamp(2.6rem,8vw,6.5rem)]">Bring your mates</h2><div className="mt-8"><Start /></div></div><Mate mate="panda" className="w-56 max-w-full" /></div></section>
      <PublicFooter />
    </div>
  );
}
