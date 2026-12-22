import { useState } from "react";
import { fromFeet, toFeet } from "../lib/units.js";
import { inputStyle } from "./ui.jsx";

const number = (text) => { const n = Number.parseFloat(text); return Number.isFinite(n) ? n : null; };

export default function HeightInput({ cm, unit, onChange, ...field }) {
  const [text, setText] = useState(cm === null ? "" : String(Math.round(cm)));
  const [feet, setFeet] = useState(() => { const f = cm === null ? null : toFeet(cm); return { ft: f ? String(f.ft) : "", in: f ? String(f.in) : "" }; });
  if (unit === "kg") return <div className="relative"><input {...field} inputMode="numeric" autoComplete="off" value={text} onChange={(e) => { setText(e.target.value); onChange(number(e.target.value)); }} className={inputStyle} /><span aria-hidden className="absolute top-3 right-4 text-muted">cm</span></div>;
  const change = (next) => { setFeet(next); const ft = number(next.ft); onChange(ft === null ? null : Math.round(fromFeet(ft, number(next.in) ?? 0) * 10) / 10); };
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="relative"><input {...field} aria-label="Height, feet" inputMode="numeric" value={feet.ft} onChange={(e) => change({ ...feet, ft: e.target.value })} className={inputStyle} /><span aria-hidden className="absolute top-3 right-4 text-muted">ft</span></div>
      <div className="relative"><input aria-label="Height, inches" inputMode="numeric" value={feet.in} onChange={(e) => change({ ...feet, in: e.target.value })} className={inputStyle} /><span aria-hidden className="absolute top-3 right-4 text-muted">in</span></div>
    </div>
  );
}
