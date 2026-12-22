import { useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router";
import { wasSignedIn } from "../lib/session.jsx";
import SignInButton from "./SignIn.jsx";
import { Button, Logo } from "./ui.jsx";

const never = () => () => {};
/** False in the built HTML, then the real answer once the page runs in the browser. */
export const useReturning = () => useSyncExternalStore(never, wasSignedIn, () => false);

export function PublicHeader({ signIn = true }) {
  const returning = useReturning();
  const navigate = useNavigate();
  return (
    <header className="page flex h-20 items-center justify-between gap-3">
      <Link to="/" aria-label="WeightMate home" className="flex items-center gap-2"><Logo tile={false} className="size-10" /><span className="display text-xl max-xs:sr-only">WeightMate</span></Link>
      <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3"><Button look="quiet" to={signIn ? "/demo" : "/"} size="sm" className="text-base!">{signIn ? "Demo" : "About WeightMate"}</Button>{signIn && (returning ? <Button to="/app" size="sm" className="text-base!">Open app</Button> : <SignInButton logo={false} size="sm" className="text-base!" onDone={() => navigate("/app")}>Sign in</SignInButton>)}</nav>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="on-night bg-night">
      <div className="page flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-10">
        <p className="flex items-center gap-3"><Logo className="size-9" /><span>WeightMate is not medical advice.</span></p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline [&_a]:underline-offset-4"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><a href="https://github.com/Punosie/WeightMate">Source code</a></nav>
      </div>
    </footer>
  );
}
