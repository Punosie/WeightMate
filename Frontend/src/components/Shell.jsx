import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { ChartSpline, House, UsersRound } from "lucide-react";
import { useApp, useMe } from "../lib/data.jsx";
import { useTitle } from "../lib/head.js";
import { Avatar, Button, Logo } from "./ui.jsx";

const TITLES = { progress: "Progress", groups: "Groups", recap: "Monthly recap", you: "You" };

export default function Shell() {
  const { base, demo } = useApp();
  const user = useMe().data?.user;
  const { pathname } = useLocation();
  useTitle(TITLES[pathname.split("/")[2]] ?? "Today");
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]);
  const tabs = [[base, "Today", House], [`${base}/progress`, "Progress", ChartSpline], [`${base}/groups`, "Groups", UsersRound], [`${base}/you`, "You", null]];
  const face = user && <Avatar avatar={user.avatar} name={user.name} className="size-7" />;
  const items = (style) => tabs.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === base} className={style}>{Icon ? <Icon aria-hidden className="size-6" /> : face}<span>{label}</span></NavLink>);
  return (
    <>
      <div aria-hidden className="pattern" />
      <a href="#main" className="sr-only z-50 rounded-full bg-ink px-5 py-3 text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      {demo && <div className="on-colour bg-coral"><div className="page flex min-h-12 flex-wrap items-center justify-between gap-x-4 py-1"><p>Demo with sample people</p><Button look="quiet" size="sm" to="/">Get your own</Button></div></div>}
      <header className="page flex h-18 items-center justify-between">
        <NavLink to={base} end className="flex items-center gap-2.5" aria-label="WeightMate, today"><Logo /><span className="display text-xl">WeightMate</span></NavLink>
        <nav aria-label="Main" className="hidden gap-1 md:flex">{items(({ isActive }) => `flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold ${isActive ? "bg-ink text-ground" : "hover:bg-well"}`)}</nav>
      </header>
      <main id="main" className="page pt-4 pb-32 md:pt-8 md:pb-16"><Outlet /></main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden">{items(({ isActive }) => `grid min-h-16 place-content-center justify-items-center gap-0.5 text-xs font-semibold ${isActive ? "text-ink [&>svg:first-child]:rounded-full [&>svg:first-child]:outline-6 [&>svg:first-child]:outline-butter [&>svg:first-child]:bg-butter [&>svg:first-child]:text-night" : "text-muted"}`)}</nav>
    </>
  );
}
