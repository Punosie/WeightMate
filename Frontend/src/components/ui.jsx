import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { LoaderCircle, X } from "lucide-react";
import { COLORS, initials, logoArt, mateArt } from "../lib/mates.js";
import { dismiss, toasts } from "../lib/toast.js";

const cx = (...names) => names.filter(Boolean).join(" ");

const LOOKS = {
  primary: "bg-ink text-ground hover:opacity-88",
  plain: "bg-well text-ink hover:bg-line",
  outline: "border-2 border-ink text-ink hover:bg-ink/10",
  quiet: "text-ink underline decoration-2 underline-offset-4 hover:decoration-4 px-2!",
  danger: "bg-accent text-card hover:opacity-88",
};

/** One button for everything: pass `to` or `href` to make it a link. */
export function Button({ look = "primary", size = "md", busy = false, icon: Icon, children, className, disabled, ...props }) {
  const style = cx(
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[opacity,background-color] disabled:opacity-45",
    size === "lg" ? "min-h-14 px-7 text-lg" : size === "sm" ? "min-h-10 px-4 text-sm" : "min-h-12 px-5",
    LOOKS[look], className,
  );
  const inside = <>{busy ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : Icon && <Icon aria-hidden className="size-5 shrink-0" />}{children}</>;
  if (props.to) return <Link className={style} {...props}>{inside}</Link>;
  if (props.href) return <a className={style} {...props}>{inside}</a>;
  return <button type="button" className={style} disabled={disabled || busy} aria-busy={busy || undefined} {...props}>{inside}</button>;
}

export function IconButton({ label, icon: Icon, className, ...props }) {
  return <button type="button" aria-label={label} title={label} className={cx("grid size-11 shrink-0 place-items-center rounded-full hover:bg-ink/10", className)} {...props}><Icon aria-hidden className="size-5" /></button>;
}

export function Logo({ className = "size-9", tile = true }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      {tile && <rect width="64" height="64" rx="17" fill="#FFD84D" />}
      <g dangerouslySetInnerHTML={{ __html: logoArt(tile ? "#2B3010" : "currentColor", "#E8482A", tile ? "#2B3010" : "currentColor") }} />
    </svg>
  );
}

/** Just the character, without the coloured circle. */
export function Mate({ mate, className, style }) {
  return <svg viewBox="4 2 92 90" overflow="visible" aria-hidden className={className} style={style} dangerouslySetInnerHTML={{ __html: mateArt(mate) }} />;
}

export function Avatar({ avatar, name, className = "size-11" }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cx("shrink-0 rounded-full", className)}>
      <circle cx="50" cy="50" r="50" fill={COLORS[avatar.color]} />
      {avatar.kind === "mate"
        ? <g transform="translate(13 15) scale(.74)" dangerouslySetInnerHTML={{ __html: mateArt(avatar.mate) }} />
        : <text x="50" y="53" textAnchor="middle" dominantBaseline="middle" fontSize="40" fill="#2B3010" className="display">{initials(name || "?")}</text>}
    </svg>
  );
}

/** A labelled field. `children` receives the ids that connect the input to its label and messages. */
export function Field({ label, hint, error, children, className }) {
  const id = useId();
  const help = error || hint ? `${id}-help` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children({ id, "aria-describedby": help, "aria-invalid": Boolean(error) || undefined })}
      {(error || hint) && <p id={help} role={error ? "alert" : undefined} className={cx("mt-1.5 text-sm", error ? "font-medium text-accent" : "text-muted")}>{error || hint}</p>}
    </div>
  );
}
export const inputStyle = "w-full min-h-12 rounded-xl border-2 border-line bg-card px-4 text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none aria-invalid:border-accent";

/** A row (or column) of choices where one is picked. */
export function Choice({ label, options, value, onChange, column = false, hideLabel = false, className }) {
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className={hideLabel ? "sr-only" : "mb-1.5 font-semibold"}>{label}</legend>
      <div className={column ? "grid gap-2" : "inline-flex max-w-full flex-wrap gap-1 rounded-3xl bg-well p-1"}>
        {options.map((o) => (
          <label key={o.value} className={cx("relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
            column ? "flex items-start gap-3 rounded-2xl border-2 border-line p-4 has-checked:border-ink has-checked:bg-well" : "grid min-h-10 place-items-center rounded-full px-4 text-sm font-semibold has-checked:bg-ink has-checked:text-ground")}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className={column ? "mt-1 size-4 shrink-0 accent-ink" : "absolute inset-0 cursor-pointer opacity-0"} />
            {column ? <span><span className="block font-semibold">{o.label}</span>{o.text && <span className="block text-sm text-muted">{o.text}</span>}</span> : o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Uses the browser's own dialog: focus is kept inside, Escape closes it. */
export function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="w-[min(34rem,100vw)] max-w-none overflow-y-auto bg-card max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:rounded-t-3xl sm:max-h-[88dvh] sm:rounded-3xl">
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={id} className="pt-2 text-2xl">{title}</h2>
          <IconButton label="Close" icon={X} onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, text, action, busy, onConfirm, onClose }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text-muted">{text}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button look="plain" onClick={onClose}>Cancel</Button>
        <Button look="danger" busy={busy} onClick={onConfirm}>{action}</Button>
      </div>
    </Dialog>
  );
}

export function Meter({ value, max = 100, label, className, tone = "bg-ink" }) {
  return (
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={cx("h-3 overflow-hidden rounded-full bg-ink/15", className)}>
      <div className={cx("h-full rounded-full transition-[width] duration-500", tone)} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}

/** The header every app page shares: what this is, and the main thing to do here. */
export function PageHeader({ title, text, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-8">
      <div><h1 className="text-[clamp(2.1rem,6vw,3.4rem)]">{title}</h1>{text && <p className="mt-2 text-muted">{text}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Empty({ mate, title, text, children }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-3xl bg-well px-6 py-12 text-center">
      <Mate mate={mate} className="pop size-24" />
      <h2 className="text-2xl">{title}</h2>
      <p className="max-w-md text-muted">{text}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

export function Loading({ text = "Loading" }) {
  return <div role="status" className="grid min-h-[50dvh] place-content-center justify-items-center gap-4 text-center text-muted"><Logo className="size-14 animate-pulse" /><p>{text}</p></div>;
}

export function Failure({ error, retry }) {
  return <Empty mate="koala" title="That did not load" text={error.message}><Button onClick={retry}>Try again</Button></Empty>;
}

export function Toaster() {
  const items = useSyncExternalStore(toasts.subscribe, toasts.read, toasts.read);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 grid justify-items-center gap-2 px-4 md:bottom-8">
      {items.map((t) => (
        <div key={t.id} role={t.tone === "bad" ? "alert" : "status"} className={cx("pop pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl py-1.5 pr-1.5 pl-5 font-medium", t.tone === "bad" ? "bg-accent text-card" : "bg-ink text-ground")}>
          <span className="py-1.5">{t.message}</span>
          {t.action && <button type="button" className="min-h-10 rounded-full px-3 font-bold underline underline-offset-4" onClick={() => { dismiss(t.id); t.action.run(); }}>{t.action.label}</button>}
          <button type="button" aria-label="Dismiss" className="grid size-10 place-items-center rounded-full" onClick={() => dismiss(t.id)}><X aria-hidden className="size-4" /></button>
        </div>
      ))}
    </div>
  );
}
