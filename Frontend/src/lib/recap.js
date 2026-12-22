import { monthName, weekOf } from "./dates.js";
import { mateSvg } from "./mates.js";
import { RHYTHM_DAYS, trend } from "./trend.js";
import { formatChange } from "./units.js";

export const recapOf = (entries, month) => {
  const line = trend(entries);
  const inMonth = entries.map((e, i) => ({ ...e, trend: line[i] })).filter((e) => e.date.startsWith(month));
  const weeks = [...Map.groupBy(inMonth, (e) => weekOf(e.date)).values()];
  return { month, points: inMonth, count: inMonth.length, weeks: weeks.filter((w) => w.length >= RHYTHM_DAYS).length, change: inMonth.length > 1 ? inMonth.at(-1).trend - inMonth[0].trend : null };
};

const image = (svg) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`; });

/** Draws the 1080 by 1350 picture people share. It holds no weight unless `withWeight` is on. */
export const drawRecap = async (canvas, { recap, user, withWeight }) => {
  await Promise.all([document.fonts.load("850 80px Anybody"), document.fonts.load("600 40px Onest")]);
  const mate = await image(user.avatar.kind === "mate" ? mateSvg(user.avatar.mate, user.avatar.color, 400) : mateSvg("bear", user.avatar.color, 400));
  Object.assign(canvas, { width: 1080, height: 1350 });
  const c = canvas.getContext("2d");
  const ink = "#2B3010";
  const text = (s, x, y, font, align = "left") => { c.font = font; c.textAlign = align; c.fillStyle = ink; c.fillText(s, x, y); };
  const fit = (s, size, width) => { do { c.font = `850 ${size}px Anybody`; size -= 4; } while (c.measureText(s).width > width && size > 40); return c.font; };
  c.fillStyle = "#FFD84D"; c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = "#FF8E70"; c.beginPath(); c.roundRect(0, 760, 1080, 590, [90, 90, 0, 0]); c.fill();

  const [name, year] = monthName(`${recap.month}-01`).split(" ");
  text(name, 70, 215, fit(name, 170, 940));
  text(`${year}, by ${user.name.split(" ")[0]}`, 74, 285, "600 42px Onest");
  c.save(); c.translate(850, 480); c.rotate(0.12); c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, 181, 0, 7); c.fill(); c.drawImage(mate, -165, -165, 330, 330); c.restore();
  text(String(recap.count), 70, 540, "850 210px Anybody");
  text(recap.count === 1 ? "check-in" : "check-ins", 76, 610, "600 46px Onest");
  text(`${recap.weeks} ${recap.weeks === 1 ? "week" : "weeks"} in rhythm`, 76, 680, "600 46px Onest");

  if (recap.points.length > 1) {
    const values = recap.points.map((p) => p.trend);
    const [low, high] = [Math.min(...values), Math.max(...values)];
    const start = Date.parse(recap.points[0].date);
    const span = Date.parse(recap.points.at(-1).date) - start;
    c.beginPath();
    recap.points.forEach((p, i) => c[i ? "lineTo" : "moveTo"](90 + ((Date.parse(p.date) - start) / span) * 900, 860 + (1 - (p.trend - low) / (high - low || 1)) * 190));
    Object.assign(c, { strokeStyle: ink, lineWidth: 16, lineJoin: "round", lineCap: "round" }); c.stroke();
  }
  const line = withWeight && recap.change !== null ? `${formatChange(recap.change, user.unit)} on the trend` : user.goal.type === "maintain" ? "Holding steady" : `${user.summary.progress}% of the way`;
  text(line, 70, 1190, fit(line, 84, 940));
  text("weightmate.vercel.app", 74, 1270, "600 40px Onest");
};

export const lastMonths = (entries) => [...new Set(entries.map((e) => e.date.slice(0, 7)))].reverse().slice(0, 12);
