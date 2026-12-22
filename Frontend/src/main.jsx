import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import "./index.css";
import AppRoutes from "./routes.jsx";

const root = document.getElementById("root");
const tree = <StrictMode><BrowserRouter><AppRoutes /></BrowserRouter></StrictMode>;
// Public pages arrive as finished HTML; app pages start empty
if (root.dataset.page === location.pathname) hydrateRoot(root, tree);
else { root.replaceChildren(); createRoot(root).render(tree); }

// After a deploy, an open tab may ask for a file that is gone. One reload fetches the new version.
window.addEventListener("vite:preloadError", (event) => {
  if (sessionStorage.getItem("wm.reloaded")) return;
  event.preventDefault();
  sessionStorage.setItem("wm.reloaded", "1");
  location.reload();
});
