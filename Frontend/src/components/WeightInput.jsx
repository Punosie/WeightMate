import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { fromKg, stones, toKg } from "../lib/units.js";

const parse = (text) => { const n = Number.parseFloat(text.replace(",", ".")); return Number.isFinite(n) ? n : null; };
const box = "min-w-0 bg-transparent text-center figures focus:outline-none";

/** Shows and accepts the person's own unit, reports kilograms (or null while empty). Remount it with `key` to reset. */
export default function WeightInput({ kg, unit, onChange, big = false, ...field }) {
  const [text, setText] = useState(() => (kg === null ? "" : fromKg(kg, unit).toFixed(1)));
  const [stone, setStone] = useState(() => { const s = kg === null ? null : stones(kg); return { st: s ? String(s.st) : "", lb: s ? String(s.lb) : "" }; });
  const size = big ? "text-[clamp(3.4rem,15vw,5.5rem)] leading-none" : "text-2xl";

  const change = (value) => {
    setText(value);
    const n = parse(value);
    onChange(n === null ? null : Math.round(toKg(n, unit) * 100) / 100);
  };
  const changeStone = (next) => {
    setStone(next);
    const st = parse(next.st);
    onChange(st === null ? null : Math.round(toKg(st * 14 + (parse(next.lb) ?? 0), "lb") * 100) / 100);
  };
  const nudge = (by) => {
    if (unit === "st") {
      const total = Math.max(0, (parse(stone.st) ?? 0) * 14 + (parse(stone.lb) ?? 0) + by);
      changeStone({ st: String(Math.floor(total / 14)), lb: String(Math.round(total % 14)) });
    } else change(Math.max(0, (parse(text) ?? 0) + by * 0.1).toFixed(1));
  };
  const button = `grid shrink-0 place-items-center rounded-full bg-ink/10 hover:bg-ink/20 ${big ? "size-14" : "size-10"}`;

  return (
    <div className={`flex items-center justify-between gap-2 ${big ? "" : "min-h-14 rounded-xl border-2 border-line bg-card px-2 focus-within:border-ink"}`}>
      <button type="button" aria-label="Less" className={button} onClick={() => nudge(-1)}><Minus aria-hidden className="size-5" /></button>
      <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1.5">
        {unit === "st" ? (
          <>
            <input {...field} inputMode="numeric" autoComplete="off" aria-label="Stones" value={stone.st} onChange={(e) => changeStone({ ...stone, st: e.target.value })} className={`${box} ${size} field-sizing-content min-w-[1.2ch] max-w-[2.8ch]`} /><span className="font-semibold">st</span>
            <input inputMode="decimal" autoComplete="off" aria-label="Pounds" value={stone.lb} onChange={(e) => changeStone({ ...stone, lb: e.target.value })} className={`${box} ${size} field-sizing-content min-w-[1.2ch] max-w-[2.8ch]`} /><span className="font-semibold">lb</span>
          </>
        ) : (
          <><input {...field} inputMode="decimal" autoComplete="off" placeholder="0.0" value={text} onChange={(e) => change(e.target.value)} onFocus={(e) => e.target.select()} className={`${box} ${size} field-sizing-content max-w-[5.2ch] min-w-[1.5ch] placeholder:text-ink/25`} /><span className="font-semibold">{unit}</span></>
        )}
      </div>
      <button type="button" aria-label="More" className={button} onClick={() => nudge(1)}><Plus aria-hidden className="size-5" /></button>
    </div>
  );
}
