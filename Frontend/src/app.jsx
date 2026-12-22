import { useState } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Navigate, Route, Routes, useNavigate, useParams } from "react-router";
import { SHARE_OPTIONS } from "./components/groupParts.jsx";
import Shell from "./components/Shell.jsx";
import SignInButton from "./components/SignIn.jsx";
import { Button, Choice, Empty, Failure, Loading, Logo, Mate } from "./components/ui.jsx";
import { previewInvite } from "./lib/api.js";
import { AppContext, useChange, useMe } from "./lib/data.jsx";
import { createDemoApi } from "./lib/demo.js";
import { useTitle } from "./lib/head.js";
import { SessionProvider, useSession } from "./lib/session.jsx";
import Group from "./pages/Group.jsx";
import Groups from "./pages/Groups.jsx";
import Progress from "./pages/Progress.jsx";
import Recap from "./pages/Recap.jsx";
import Setup from "./pages/Setup.jsx";
import Today from "./pages/Today.jsx";
import You from "./pages/You.jsx";

const newClient = () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: (count, error) => count < 2 && (error.status === 0 || error.status >= 502), refetchOnWindowFocus: true } } });

const pages = (
  <Route element={<Shell />}>
    <Route index element={<Today />} />
    <Route path="progress" element={<Progress />} />
    <Route path="groups" element={<Groups />} />
    <Route path="groups/:id" element={<Group />} />
    <Route path="recap" element={<Recap />} />
    <Route path="you" element={<You />} />
    <Route path="*" element={<Navigate to="." replace />} />
  </Route>
);

function Welcome({ title, text, children }) {
  return (
    <main className="on-colour grid min-h-dvh place-content-center justify-items-center gap-5 bg-butter px-6 py-12 text-center">
      <a href="/" aria-label="WeightMate home"><Logo tile={false} className="size-14" /></a>
      <h1 className="max-w-2xl text-[clamp(2.4rem,8vw,4.5rem)]">{title}</h1>
      <p className="max-w-md text-lg">{text}</p>
      {children}
    </main>
  );
}

const Waking = () => <Loading text="Getting your data. The first visit of the day can take up to a minute." />;

/** Knows who is signed in and has a profile before showing `children`. */
function Gate({ children }) {
  const { person } = useSession();
  const me = useMe();
  if (me.isError) return <main className="page py-10"><Failure error={me.error} retry={me.refetch} /></main>;
  if (!me.data) return <Waking />;
  return me.data.user ? children : <Setup person={person} />;
}

function WithPerson({ children, signedOut }) {
  const { person, api } = useSession();
  if (person === undefined) return <Loading />;
  if (person === null) return signedOut;
  return <AppContext value={{ api, base: "/app", uid: person.uid, demo: false }}><Gate>{children}</Gate></AppContext>;
}

export function RealApp() {
  const [client] = useState(newClient);
  return (
    <QueryClientProvider client={client}><SessionProvider>
      <WithPerson signedOut={<Welcome title="Good to see you" text="Sign in to check in, see your trend and catch up with your mates."><SignInButton size="lg" /></Welcome>}><Routes>{pages}</Routes></WithPerson>
    </SessionProvider></QueryClientProvider>
  );
}

export function DemoApp() {
  const [client] = useState(newClient);
  const [value] = useState(() => ({ api: createDemoApi(), base: "/demo", uid: "demo", demo: true }));
  return <QueryClientProvider client={client}><AppContext value={value}><Routes>{pages}</Routes></AppContext></QueryClientProvider>;
}

function Accept({ code, invite }) {
  const navigate = useNavigate();
  const [share, setShare] = useState("progress");
  const join = useChange("joinByCode", { refresh: ["groups"], done: (g) => navigate(`/app/groups/${g.id}`, { replace: true }) });
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <Mate mate="owl" className="pop size-24" />
      <h1 className="mt-4 text-4xl sm:text-5xl">Join {invite.groupName}</h1>
      <p className="mt-3 mb-7 text-muted">{invite.memberCount} {invite.memberCount === 1 ? "person is" : "people are"} in this group.</p>
      <Choice column label="What should this group see of you?" options={SHARE_OPTIONS} value={share} onChange={setShare} />
      <p className="mt-3 text-sm text-muted">You can change this at any time in the group's settings.</p>
      <div className="mt-6 flex gap-3"><Button look="plain" to="/app">Not now</Button><Button className="flex-1" busy={join.isPending} onClick={() => join.mutate({ code, share })}>Join group</Button></div>
    </main>
  );
}

function JoinPage() {
  useTitle("You're invited");
  const { code } = useParams();
  const invite = useQuery({ queryKey: ["invite", code], queryFn: () => previewInvite(code) });
  if (invite.isError) {
    if (invite.error.status === 0 || invite.error.status >= 429) return <main className="page py-10"><Failure error={invite.error} retry={invite.refetch} /></main>;
    return <main className="page py-10"><Empty mate="koala" title="This invite no longer works" text="Links last 7 days. Ask for a new one, or start your own group."><Button to="/">Go to WeightMate</Button></Empty></main>;
  }
  if (!invite.data) return <Loading text="Opening your invite. This can take up to a minute." />;
  const { invitedBy, groupName } = invite.data;
  return <WithPerson signedOut={<Welcome title={`${invitedBy ?? "A friend"} saved you a spot`} text={`Join ${groupName} on WeightMate. You decide what they can see, and your weight stays private unless you share it.`}><SignInButton size="lg" /></Welcome>}><Accept code={code} invite={invite.data} /></WithPerson>;
}

export function JoinApp() {
  const [client] = useState(newClient);
  return <QueryClientProvider client={client}><SessionProvider><JoinPage /></SessionProvider></QueryClientProvider>;
}
