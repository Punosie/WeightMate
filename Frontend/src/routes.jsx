import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import { Loading, Toaster } from "./components/ui.jsx";
import Landing from "./pages/Landing.jsx";
import { Privacy, Terms } from "./pages/Legal.jsx";
import NotFound from "./pages/NotFound.jsx";

const app = (name) => lazy(() => import("./app.jsx").then((m) => ({ default: m[name] })));
const [RealApp, DemoApp, JoinApp] = ["RealApp", "DemoApp", "JoinApp"].map(app);

export default function AppRoutes() {
  return (
    <>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/app/*" element={<RealApp />} />
          <Route path="/demo/*" element={<DemoApp />} />
          <Route path="/join/:code" element={<JoinApp />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
}
