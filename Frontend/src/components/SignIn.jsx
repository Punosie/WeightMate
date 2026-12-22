import { useEffect, useState } from "react";
import { loadAuth, signIn } from "../lib/session.jsx";
import { toast } from "../lib/toast.js";
import { Button } from "./ui.jsx";

const Google = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z" /><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z" /><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z" /><path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.1 9 5.1 12 5.1z" /></svg>
);

const warm = () => { loadAuth().catch(() => {}); };

/** Firebase loads shortly after the page, so the click opens Google at once and phones do not block the window. */
export default function SignInButton({ onDone, children = "Continue with Google", logo = true, ...props }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => { const timer = setTimeout(warm, 2500); return () => clearTimeout(timer); }, []);
  const go = async () => {
    setBusy(true);
    try { if (await signIn()) onDone?.(); } catch (error) { toast(error.message, { tone: "bad" }); }
    setBusy(false);
  };
  return <Button busy={busy} onClick={go} onPointerEnter={warm} onFocus={warm} {...props}>{logo && !busy && <span className="-ml-1 grid size-7 place-items-center rounded-full bg-paper"><Google /></span>}{children}</Button>;
}
