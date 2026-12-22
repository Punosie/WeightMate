const DAY = 864e5;

/** Days are calendar days where the person is, so "today" never comes from UTC. */
export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
export const addDays = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
/** Monday of the week a day is in. */
export const weekOf = (date) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7));

const formatter = (options) => { const f = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }); return (date) => f.format(new Date(date)); };
export const shortDate = formatter({ day: "numeric", month: "short" });
export const longDate = formatter({ weekday: "long", day: "numeric", month: "long" });
export const fullDate = formatter({ day: "numeric", month: "short", year: "numeric" });
export const monthName = formatter({ month: "long", year: "numeric" });
export const weekday = formatter({ weekday: "narrow" });

export const relativeDay = (date, now = today()) => {
  const days = daysBetween(date, now);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? `${days} days ago` : shortDate(date);
};
