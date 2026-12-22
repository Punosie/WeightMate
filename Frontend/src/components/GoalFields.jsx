import { lowestTarget } from "../lib/trend.js";
import { formatWeight } from "../lib/units.js";
import { Choice, Field } from "./ui.jsx";
import WeightInput from "./WeightInput.jsx";

export default function GoalFields({ goal, unit, heightCm, error, onChange }) {
  return (
    <>
      <Choice label="What are you going for?" value={goal.type} onChange={(type) => onChange({ ...goal, type })} options={[{ value: "lose", label: "Lose" }, { value: "maintain", label: "Stay steady" }, { value: "gain", label: "Gain" }]} />
      <Field label="Target weight" error={error} hint={`For your height, targets start at ${formatWeight(lowestTarget(heightCm), unit)}.`}>
        {(p) => <WeightInput key={unit} {...p} kg={goal.targetKg} unit={unit} onChange={(targetKg) => onChange({ ...goal, targetKg })} />}
      </Field>
    </>
  );
}
