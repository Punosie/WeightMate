const LB = 2.2046226218;

/** The number people type and read. Everything is stored in kilograms. */
export const fromKg = (kg, unit) => (unit === "kg" ? kg : kg * LB);
export const toKg = (value, unit) => (unit === "kg" ? value : value / LB);

export const stones = (kg) => {
  const total = Math.round(kg * LB);
  return { st: Math.floor(total / 14), lb: total % 14 };
};

export const weightParts = (kg, unit) => {
  if (unit !== "st") return { value: fromKg(kg, unit).toFixed(1), unit };
  const { st, lb } = stones(kg);
  return { value: `${st} st ${lb}`, unit: "lb" };
};
export const formatWeight = (kg, unit) => { const p = weightParts(kg, unit); return `${p.value} ${p.unit}`; };

/** Differences are read in pounds even by people who weigh themselves in stones. */
export const formatChange = (kg, unit) => {
  const value = fromKg(kg, unit === "st" ? "lb" : unit).toFixed(1);
  const sign = Number(value) === 0 ? "" : kg > 0 ? "+" : "−";
  return `${sign}${value.replace("-", "")} ${unit === "kg" ? "kg" : "lb"}`;
};

export const toFeet = (cm) => { const inches = Math.round(cm / 2.54); return { ft: Math.floor(inches / 12), in: inches % 12 }; };
export const fromFeet = (ft, inches) => (ft * 12 + inches) * 2.54;
