import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import AppRoutes from "./routes.jsx";

export { FAQ, pageMeta, PATHS, SITE } from "./lib/seo.js";
export const render = (path) => renderToString(<StaticRouter location={path}><AppRoutes /></StaticRouter>);
