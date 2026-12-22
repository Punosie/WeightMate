import { useId } from "react";
import { COLORS, MATES } from "../lib/mates.js";
import { Avatar } from "./ui.jsx";

const ring = "relative rounded-full p-1 has-checked:outline-4 has-checked:outline-ink has-focus-visible:outline-4 has-focus-visible:outline-dashed has-focus-visible:outline-ink";
const title = (s) => s[0].toUpperCase() + s.slice(1);

/** Initials or one of ten characters, on one of six colours. */
export default function AvatarPicker({ value, name, onChange }) {
  const id = useId();
  const options = [{ kind: "initials", color: value.color }, ...MATES.map((mate) => ({ kind: "mate", mate, color: value.color }))];
  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="mb-3 font-semibold">Your picture</legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(4.2rem,1fr))] justify-items-center gap-2">
          {options.map((o) => (
            <label key={o.mate ?? "initials"} className={ring}>
              <input type="radio" name={`${id}-mate`} className="absolute inset-0 cursor-pointer opacity-0" aria-label={o.mate ? title(o.mate) : "Your initials"} checked={value.kind === o.kind && value.mate === o.mate} onChange={() => onChange(o)} />
              <Avatar avatar={o} name={name} className="size-15" />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(COLORS).map(([color, hex]) => (
            <label key={color} className={ring}>
              <input type="radio" name={`${id}-color`} className="absolute inset-0 cursor-pointer opacity-0" aria-label={title(color)} checked={value.color === color} onChange={() => onChange({ ...value, color })} />
              <span className="block size-9 rounded-full" style={{ background: hex }} />
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
