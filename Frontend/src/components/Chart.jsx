import { useEffect, useId, useMemo, useRef, useState } from "react";
import { addDays, daysBetween, fullDate, shortDate } from "../lib/dates.js";
import { trend } from "../lib/trend.js";
import { formatWeight, fromKg, toKg } from "../lib/units.js";

const PAD = { top: 18, right: 14, bottom: 28, left: 44 };

const step = (range) => [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => range / s <= 5) ?? 200;

/** Weigh-ins as faint dots, the trend as the one line that matters, the target as a dashed rule. */
export default function Chart({ entries, all = entries, unit = "kg", target, height = 280, range, bare = false, label = "Weight over time" }) {
  const holder = useRef(null);
  const id = useId();
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver(([box]) => setWidth(Math.max(200, box.contentRect.width)));
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, []);

  const view = useMemo(() => {
    // The trend uses the full history even when only the last weeks are shown
    const line = new Map(trend(all).map((kg, i) => [all[i].date, kg]));
    const points = entries.map((e) => ({ ...e, trend: line.get(e.date) ?? e.kg }));
    const pad = bare ? { top: 10, right: 8, bottom: 8, left: 8 } : PAD;
    const end = points.at(-1).date;
    const start = range ? addDays(end, -range) : points[0].date;
    const days = Math.max(1, daysBetween(start, end));
    const values = points.flatMap((p) => [p.kg, p.trend]);
    let [low, high] = [Math.min(...values), Math.max(...values)];
    // A far-away target would flatten the line, so it is only drawn when it is near
    const showTarget = target !== undefined && target > low - (high - low) * 1.2 - 2 && target < high + (high - low) * 1.2 + 2;
    if (showTarget) [low, high] = [Math.min(low, target), Math.max(high, target)];
    const gap = step(fromKg(high, unit) - fromKg(low, unit) || 1);
    const floor = Math.floor((fromKg(low, unit) - gap * 0.2) / gap) * gap;
    const top = Math.max(floor + gap, Math.ceil((fromKg(high, unit) + gap * 0.2) / gap) * gap);
    const x = (date) => pad.left + (daysBetween(start, date) / days) * (width - pad.left - pad.right);
    const y = (kg) => pad.top + (1 - (fromKg(kg, unit) - floor) / (top - floor)) * (height - pad.top - pad.bottom);
    const ticks = Array.from({ length: Math.round((top - floor) / gap) + 1 }, (_, i) => floor + i * gap);
    const count = Math.max(2, Math.min(5, Math.floor(width / 130)));
    const dates = Array.from({ length: count }, (_, i) => addDays(start, Math.round((i * days) / (count - 1))));
    return { points, x, y, ticks, dates, showTarget, pad };
  }, [entries, all, unit, target, range, width, height, bare]);

  const { points, x, y, ticks, dates, showTarget, pad } = view;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)} ${y(p.trend).toFixed(1)}`).join("");
  const current = active === null ? null : points[Math.min(active, points.length - 1)];

  const nearest = (event) => {
    const at = event.clientX - holder.current.getBoundingClientRect().left;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(x(p.date) - at) < Math.abs(x(points[best].date) - at)) best = i; });
    setActive(best);
  };
  const onKeyDown = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[event.key];
    if (!move) return;
    event.preventDefault();
    setActive((i) => Math.max(0, Math.min(points.length - 1, (i ?? points.length - 1) + move)));
  };

  const last = points.at(-1);
  const describe = `${label}. ${points.length} check-ins from ${fullDate(points[0].date)} to ${fullDate(last.date)}. The trend went from ${formatWeight(points[0].trend, unit)} to ${formatWeight(last.trend, unit)}.`;

  return (
    <div>
      <div ref={holder} className="relative touch-pan-y select-none" style={{ height }} tabIndex={bare ? undefined : 0} role={bare ? "img" : "group"} aria-label={describe}
        {...(!bare && { onPointerMove: nearest, onPointerDown: nearest, onPointerLeave: () => setActive(null), onKeyDown, onBlur: () => setActive(null), onFocus: () => setActive(points.length - 1) })}>
        <svg width={width} height={height} aria-hidden className="absolute inset-0 overflow-visible">
          {!bare && ticks.map((t) => (
            <g key={t}><line x1={pad.left} x2={width - pad.right} y1={y(toKg(t, unit))} y2={y(toKg(t, unit))} stroke="var(--line)" /><text x={pad.left - 8} y={y(toKg(t, unit))} dy="0.35em" textAnchor="end" fontSize="12" fill="var(--muted)">{unit === "st" ? `${Math.floor(t / 14)}st ${Math.round(t % 14)}` : Number(t.toFixed(1))}</text></g>
          ))}
          {!bare && dates.map((d, i) => <text key={i} x={x(d)} y={height - 6} textAnchor={i === 0 ? "start" : i === dates.length - 1 ? "end" : "middle"} fontSize="12" fill="var(--muted)">{shortDate(d)}</text>)}
          {showTarget && <><line x1={pad.left} x2={width - pad.right} y1={y(target)} y2={y(target)} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" />{!bare && <text x={width - pad.right} y={y(target) - 7} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--ink)">Target {formatWeight(target, unit)}</text>}</>}
          <g fill="var(--muted)" opacity="0.45">{points.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r={points.length > 150 ? 1.8 : 2.8} />)}</g>
          <path id={id} d={path} fill="none" stroke="var(--trend)" strokeWidth={bare ? 4 : 3} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(last.date)} cy={y(last.trend)} r="6" fill="var(--trend)" stroke="var(--card)" strokeWidth="2.5" />
          {current && <><line x1={x(current.date)} x2={x(current.date)} y1={pad.top} y2={height - pad.bottom} stroke="var(--ink)" /><circle cx={x(current.date)} cy={y(current.kg)} r="4.5" fill="var(--card)" stroke="var(--muted)" strokeWidth="2" /><circle cx={x(current.date)} cy={y(current.trend)} r="5.5" fill="var(--trend)" stroke="var(--card)" strokeWidth="2" /></>}
        </svg>
        {current && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 w-44 rounded-xl bg-ink px-3 py-2 text-sm text-ground" style={{ left: Math.max(0, Math.min(width - 176, x(current.date) + (x(current.date) > width / 2 ? -188 : 12))) }}>
            <p className="opacity-80">{fullDate(current.date)}</p>
            <p className="flex justify-between gap-2"><span>Trend</span><b>{formatWeight(current.trend, unit)}</b></p>
            <p className="flex justify-between gap-2"><span>Scale</span><b>{formatWeight(current.kg, unit)}</b></p>
          </div>
        )}
      </div>
      {!bare && (
        <p aria-hidden className="mt-2 flex flex-wrap gap-x-5 text-sm text-muted">
          <span className="flex items-center gap-2"><span className="h-[3px] w-5 rounded-full bg-trend" />Trend</span>
          <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-muted/60" />What the scale said</span>
        </p>
      )}
    </div>
  );
}
