import { Dumbbell, Flame, ThumbsUp, Heart } from "lucide-react";
import { relativeDay, today } from "../lib/dates.js";
import { formatWeight } from "../lib/units.js";
import { Avatar, Meter } from "./ui.jsx";

export const CHEERS = { clap: ["Well done", ThumbsUp], heart: ["Love", Heart], fire: ["On fire", Flame], strong: ["Strong", Dumbbell] };

export const SHARE_OPTIONS = [
  { value: "checkins", label: "Check-ins only", text: "They see that you checked in, and when." },
  { value: "progress", label: "Progress", text: "They also see how far along your goal you are, as a percentage. Never a weight." },
  { value: "weight", label: "Weight", text: "They also see your trend weight and your target." },
];

/** What a group sees of one person. Also used on the landing page to show the three levels. */
export function MemberRow({ member, unit = "kg", children }) {
  const { avatar, name, isYou, isOwner, progress, trendKg, targetKg, latestDate, week, goalType } = member;
  return (
    <div className="flex items-center gap-4 py-4">
      <Avatar avatar={avatar} name={name} className="size-13" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2"><b className="truncate text-lg">{isYou ? `${name} (you)` : name}</b>{isOwner && <span className="text-sm text-muted">Owner</span>}</p>
        {progress !== undefined && (
          <div className="mt-1 flex items-center gap-3"><Meter value={progress} label={`${name}'s progress`} className="max-w-60 flex-1" /><span className="figures text-lg">{progress}%</span></div>
        )}
        <p className="mt-1 text-sm text-muted">
          {trendKg != null && <span className="font-semibold text-ink">{formatWeight(trendKg, unit)}, {goalType === "maintain" ? "holding" : "heading for"} {formatWeight(targetKg, unit)}. </span>}
          {latestDate ? `Checked in ${relativeDay(latestDate, today()).toLowerCase()}, ${week.length} ${week.length === 1 ? "day" : "days"} this week` : "No check-ins yet"}
        </p>
      </div>
      {children}
    </div>
  );
}
