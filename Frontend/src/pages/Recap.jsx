import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button, Empty, Failure, Field, inputStyle, Loading, PageHeader } from "../components/ui.jsx";
import { download } from "../lib/csv.js";
import { useApp, useMe, useWeights } from "../lib/data.jsx";
import { monthName } from "../lib/dates.js";
import { drawRecap, lastMonths, recapOf } from "../lib/recap.js";
import { toast } from "../lib/toast.js";

function Picture({ user, entries }) {
  const months = lastMonths(entries);
  const [month, setMonth] = useState(months[0]);
  const [withWeight, setWithWeight] = useState(false);
  const canvas = useRef(null);
  const recap = recapOf(entries, month);
  useEffect(() => { drawRecap(canvas.current, { recap: recapOf(entries, month), user, withWeight }).catch(() => toast("The picture could not be drawn. Reload and try again.", { tone: "bad" })); }, [entries, month, user, withWeight]);

  const file = async () => new File([await new Promise((resolve) => canvas.current.toBlob(resolve, "image/png"))], `weightmate-${month}.png`, { type: "image/png" });
  const save = async () => { const f = await file(); download(f.name, f, f.type); };
  const share = async () => {
    const files = [await file()];
    if (!navigator.canShare?.({ files })) { await save(); return; }
    try { await navigator.share({ files }); } catch { /* closed without sharing */ }
  };
  return (
    <div className="grid items-start gap-8 md:grid-cols-[minmax(0,26rem)_1fr]">
      <canvas ref={canvas} role="img" aria-label={`${monthName(`${month}-01`)}: ${recap.count} check-ins, ${recap.weeks} weeks in rhythm`} className="aspect-4/5 w-full rounded-3xl bg-butter" />
      <div className="grid gap-6">
        <Field label="Month">{(p) => <select {...p} value={month} onChange={(e) => setMonth(e.target.value)} className={inputStyle}>{months.map((m) => <option key={m} value={m}>{monthName(`${m}-01`)}</option>)}</select>}</Field>
        <label className="flex items-start gap-3"><input type="checkbox" checked={withWeight} onChange={(e) => setWithWeight(e.target.checked)} className="mt-1 size-5 accent-ink" /><span><b className="block">Show how much my trend changed</b><span className="text-muted">Off by default. Your actual weight is never on the picture.</span></span></label>
        <div className="flex flex-wrap gap-3"><Button icon={Share2} onClick={share}>Share picture</Button><Button look="plain" icon={Download} onClick={save}>Download</Button></div>
      </div>
    </div>
  );
}

export default function Recap() {
  const [me, weights] = [useMe(), useWeights()];
  const { base } = useApp();
  if (me.isError || weights.isError) return <Failure error={me.error ?? weights.error} retry={() => { me.refetch(); weights.refetch(); }} />;
  if (!me.data?.user || !weights.data) return <Loading />;
  return <><PageHeader title="Monthly recap" text="A picture of your month to keep or share." />{weights.data.entries.length ? <Picture user={me.data.user} entries={weights.data.entries} /> : <Empty mate="bunny" title="Your first recap is waiting" text="It fills up as you check in."><Button to={base}>Check in</Button></Empty>}</>;
}
