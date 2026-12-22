import { useState } from "react";
import { Image, Pencil, Plus, Trash2 } from "lucide-react";
import Chart from "../components/Chart.jsx";
import { EntryDialog } from "../components/CheckIn.jsx";
import { Button, Choice, Empty, Failure, IconButton, Loading, PageHeader } from "../components/ui.jsx";
import { useApp, useChange, useMe, useWeights } from "../lib/data.jsx";
import { addDays, fullDate, monthName } from "../lib/dates.js";
import { toast } from "../lib/toast.js";
import { trend } from "../lib/trend.js";
import { formatChange, formatWeight } from "../lib/units.js";

const RANGES = [{ value: 30, label: "30 days" }, { value: 90, label: "90 days" }, { value: 365, label: "1 year" }, { value: 0, label: "All" }];

export default function Progress() {
  const [me, weights] = [useMe(), useWeights()];
  const { base } = useApp();
  const [range, setRange] = useState(90);
  const [editing, setEditing] = useState(null);
  const [months, setMonths] = useState(2);
  const undo = useChange("saveWeight", { refresh: ["weights"] });
  const remove = useChange("deleteWeight", { refresh: ["weights", "groups"] });

  if (me.isError || weights.isError) return <Failure error={me.error ?? weights.error} retry={() => { me.refetch(); weights.refetch(); }} />;
  if (!me.data?.user || !weights.data) return <Loading />;
  const { user } = me.data;
  const { entries } = weights.data;
  const actions = <><Button look="plain" icon={Image} to={`${base}/recap`}>Monthly recap</Button><Button icon={Plus} onClick={() => setEditing({})}>Add a day</Button></>;
  const dialog = editing && <EntryDialog user={user} entry={editing.date ? editing : undefined} taken={new Map(entries.map((e) => [e.date, e.kg]))} onClose={() => setEditing(null)} />;
  if (!entries.length) return <><PageHeader title="Progress">{actions}</PageHeader><Empty mate="penguin" title="Nothing here yet" text="Add your first check-in and your trend starts to form." />{dialog}</>;

  const line = new Map(trend(entries).map((kg, i) => [entries[i].date, kg]));
  const from = range ? addDays(entries.at(-1).date, -range) : "";
  const shown = entries.filter((e) => e.date >= from);
  const first = line.get(shown[0].date);
  const facts = [
    ["Trend change", shown.length > 1 ? formatChange(line.get(shown.at(-1).date) - first, user.unit) : "None yet"],
    ["Check-ins", shown.length],
    ["Lowest trend", formatWeight(Math.min(...shown.map((e) => line.get(e.date))), user.unit)],
    ["Highest trend", formatWeight(Math.max(...shown.map((e) => line.get(e.date))), user.unit)],
  ];
  const byMonth = [...Map.groupBy(entries.toReversed(), (e) => e.date.slice(0, 7))];
  const drop = (entry) => remove.mutate(entry.date, { onSuccess: () => toast(`Deleted ${fullDate(entry.date)}`, { action: { label: "Undo", run: () => undo.mutate(entry) } }) });

  return (
    <>
      <PageHeader title="Progress" text="The line is your trend. The dots are what the scale said.">{actions}</PageHeader>
      <Choice hideLabel label="Period" options={RANGES} value={range} onChange={setRange} className="mb-4" />
      <section aria-label="Chart" className="rounded-3xl bg-card p-4 sm:p-6"><Chart entries={shown} all={entries} unit={user.unit} target={user.goal.targetKg} height={340} /></section>
      <dl className="my-8 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">{facts.map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="figures text-2xl">{v}</dd></div>)}</dl>
      <h2 className="text-2xl">Every check-in</h2>
      {byMonth.slice(0, months).map(([month, list]) => (
        <section key={month} aria-label={monthName(`${month}-01`)} className="mt-5">
          <h3 className="mb-2 text-lg">{monthName(`${month}-01`)}</h3>
          <table className="w-full rounded-3xl bg-card">
            <thead className="sr-only"><tr><th>Day</th><th>Weight</th><th>Trend</th><th>Actions</th></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.date} className="border-b border-line last:border-0">
                  <td className="py-2 pl-5"><span className="font-medium">{fullDate(e.date).replace(/ \d{4}$/, "")}</span>{e.note && <span className="block text-sm text-muted">{e.note}</span>}</td>
                  <td className="figures py-2 text-right text-lg whitespace-nowrap">{formatWeight(e.kg, user.unit)}</td>
                  <td className="py-2 pl-4 text-right whitespace-nowrap text-muted max-xs:hidden">{formatWeight(line.get(e.date), user.unit)}</td>
                  <td className="py-1 pr-2 text-right whitespace-nowrap"><IconButton label={`Edit ${fullDate(e.date)}`} icon={Pencil} className="inline-grid" onClick={() => setEditing(e)} /><IconButton label={`Delete ${fullDate(e.date)}`} icon={Trash2} className="inline-grid" onClick={() => drop(e)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {byMonth.length > months && <Button look="plain" className="mt-6" onClick={() => setMonths(months + 6)}>Show earlier months</Button>}
      {dialog}
    </>
  );
}
