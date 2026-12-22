import { useState } from "react";
import { useNavigate } from "react-router";
import { useApp, useChange } from "../lib/data.jsx";
import { SHARE_OPTIONS } from "./groupParts.jsx";
import { Button, Choice, Dialog } from "./ui.jsx";

/** An invite sent to this person's Google address. */
export function InviteCard({ invite, icon: Icon }) {
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState("progress");
  const { base } = useApp();
  const navigate = useNavigate();
  const accept = useChange("acceptInvite", { refresh: ["me", "groups"], done: (g) => navigate(`${base}/groups/${g.id}`) });
  const decline = useChange("declineInvite", { refresh: ["me"] });
  return (
    <section aria-label={`Invite to ${invite.groupName}`} className="on-colour mb-4 flex flex-wrap items-center gap-4 rounded-3xl bg-olive p-5">
      {Icon && <Icon aria-hidden className="size-7" />}
      <p className="flex-1 basis-56">{invite.invitedBy ?? "Someone"} invited you to <b>{invite.groupName}</b></p>
      <Button look="quiet" busy={decline.isPending} onClick={() => decline.mutate(invite.id)}>Decline</Button>
      <Button className="bg-night! text-paper!" onClick={() => setOpen(true)}>Join group</Button>
      {open && (
        <Dialog title={`Join ${invite.groupName}`} onClose={() => setOpen(false)}>
          <Choice column label="What should this group see?" options={SHARE_OPTIONS} value={share} onChange={setShare} />
          <Button className="mt-5 w-full" busy={accept.isPending} onClick={() => accept.mutate({ id: invite.id, share })}>Join group</Button>
        </Dialog>
      )}
    </section>
  );
}
