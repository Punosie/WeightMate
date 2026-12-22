import { useState } from "react";
import { Copy, Mail, Share2, Trash2 } from "lucide-react";
import { renderSVG } from "uqr";
import { useApp, useChange, useInvites } from "../lib/data.jsx";
import { shortDate } from "../lib/dates.js";
import { toast } from "../lib/toast.js";
import { createInvite, problems } from "../schemas/requests.js";
import { Button, Dialog, Field, IconButton, inputStyle } from "./ui.jsx";

export default function InviteDialog({ group, onClose }) {
  const { demo } = useApp();
  const invites = useInvites(group.id);
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState(null);
  const [link, setLink] = useState(null);
  const makeLink = useChange("createInvite", { refresh: ["invites"], done: (i) => setLink(`${location.origin}/join/${i.code}`) });
  const sendEmail = useChange("createInvite", { refresh: ["invites"], done: (i) => { setEmail(""); toast(`${i.email} will see the invite after signing in`); } });
  const revoke = useChange("revokeInvite", { refresh: ["invites"], done: () => { setLink(null); toast("Invite turned off"); } });

  const text = `Join ${group.name} on WeightMate. You choose what we can see.`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast("Link copied"); } catch { toast("Copying is blocked here. Select the link and copy it.", { tone: "bad" }); } };
  const share = async () => { try { await navigator.share({ title: "WeightMate", text, url: link }); } catch { /* closed without sharing */ } };
  const submit = (e) => { e.preventDefault(); const body = { type: "email", email: email.trim() }; const found = problems(createInvite, body); setErrors(found); if (!found) sendEmail.mutate({ id: group.id, ...body }); };

  return (
    <Dialog title="Invite people" onClose={onClose}>
      {link ? (
        <div className="grid justify-items-center gap-4 rounded-2xl bg-well p-5">
          <div role="img" aria-label="QR code with the invite link" className="w-44 overflow-hidden rounded-xl bg-white p-2" dangerouslySetInnerHTML={{ __html: renderSVG(link, { border: 1, blackColor: "#2B3010" }) }} />
          <input readOnly aria-label="Invite link" value={link} onFocus={(e) => e.target.select()} className={`${inputStyle} text-center text-sm`} />
          <div className="flex w-full flex-wrap gap-2">
            <Button icon={Copy} className="flex-1" onClick={copy}>Copy link</Button>
            {"share" in navigator ? <Button look="outline" icon={Share2} className="flex-1" onClick={share}>Share</Button> : <Button look="outline" className="flex-1" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`} target="_blank" rel="noreferrer">WhatsApp</Button>}
          </div>
          <p className="text-sm text-muted">{demo ? "This is the demo, so the link does not lead anywhere." : "Works for 7 days. Anyone with the link can join, so share it with care."}</p>
        </div>
      ) : <Button className="w-full" icon={Share2} busy={makeLink.isPending} onClick={() => makeLink.mutate({ id: group.id, type: "link" })}>Create an invite link</Button>}
      <form onSubmit={submit} className="mt-6 flex flex-wrap items-start gap-2">
        <Field label="Or invite one Google account" error={errors?.email} hint="We don't send emails. They see the invite when they sign in." className="min-w-0 flex-[1_1_14rem]">{(p) => <input {...p} type="email" autoComplete="off" placeholder="name@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} className={inputStyle} />}</Field>
        <Button type="submit" look="plain" icon={Mail} className="mt-7.5" busy={sendEmail.isPending}>Invite</Button>
      </form>
      {invites.data?.invites.length > 0 && (
        <section className="mt-6"><h3 className="text-lg">Open invites</h3>
          <ul>{invites.data.invites.map((i) => <li key={i.id} className="flex items-center justify-between gap-3 border-b border-line py-1 last:border-0"><span className="min-w-0 truncate">{i.email ?? "Invite link"} <span className="text-sm text-muted">until {shortDate(i.expiresAt.slice(0, 10))}</span></span><IconButton label={`Turn off ${i.email ?? "invite link"}`} icon={Trash2} onClick={() => revoke.mutate({ id: group.id, inviteId: i.id })} /></li>)}</ul>
        </section>
      )}
    </Dialog>
  );
}
