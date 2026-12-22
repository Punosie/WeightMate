import { PublicHeader } from "../components/Public.jsx";
import { Button, Mate } from "../components/ui.jsx";

export default function NotFound() {
  return <div className="on-colour min-h-dvh bg-coral"><PublicHeader /><main id="main" className="page grid justify-items-center gap-5 py-14 text-center"><Mate mate="cat" className="w-48" /><h1 className="text-[clamp(2.8rem,9vw,6rem)]">Nothing on this scale</h1><p className="text-lg">This page doesn't exist, or it has moved.</p><Button to="/" className="bg-night! text-paper!">Go to the home page</Button></main></div>;
}
