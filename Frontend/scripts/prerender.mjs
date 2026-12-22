// Runs after `vite build`. Writes the public pages as finished HTML with their own metadata,
// plus the sitemap, robots.txt and llms.txt.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

const root = new URL("../", import.meta.url);
const dist = new URL("dist/", root);
const out = new URL("node_modules/.prerender/", root);
await build({ root: fileURLToPath(root), logLevel: "warn", build: { ssr: "src/entry-server.jsx", outDir: fileURLToPath(out), emptyOutDir: true, copyPublicDir: false } });
const { FAQ, pageMeta, PATHS, render, SITE } = await import(pathToFileURL(fileURLToPath(new URL("entry-server.js", out))).href);
const template = await readFile(new URL("index.html", dist), "utf8");
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const head = (meta) => {
  const [title, description] = [escape(meta.title), escape(meta.description)];
  const url = SITE + (meta.path === "/" ? "/" : meta.path);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    meta.keywords && `<meta name="keywords" content="${escape(meta.keywords.join(", "))}" />`,
    `<meta name="robots" content="${meta.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}" />`,
    !meta.noindex && `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="WeightMate" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    !meta.noindex && `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE}${meta.image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="WeightMate: weight wobbles, mates don't" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    meta.graph.length && `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": meta.graph }).replaceAll("<", "\\u003c")}</script>`,
  ].filter(Boolean).join("\n    ");
};

const APP = ["/app", "/demo", "/join"];
for (const path of PATHS) {
  const isApp = APP.includes(path);
  const page = template
    .replace(/<!--seo-->[\s\S]*<!--\/seo-->/, () => head(pageMeta(path)))
    .replace('<div id="root">', () => (isApp ? '<div id="root">' : `<div id="root" data-page="${path}">`))
    .replace("<!--content-->", () => (isApp ? "" : render(path)));
  await mkdir(dist, { recursive: true });
  await writeFile(new URL(path === "/" ? "index.html" : `${path.slice(1)}.html`, dist), page);
}
await rm(out, { recursive: true });

const day = new Date().toISOString().slice(0, 10);
const indexed = PATHS.filter((path) => !pageMeta(path).noindex);
await writeFile(new URL("sitemap.xml", dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexed.map((p) => `  <url><loc>${SITE}${p}</loc><lastmod>${day}</lastmod></url>`).join("\n")}\n</urlset>\n`);
await writeFile(new URL("robots.txt", dist), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(new URL("llms.txt", dist), `# WeightMate

> ${pageMeta("/").description}

WeightMate is a free web app for adults. People record their weight, see a smoothed trend, and join private groups with family or friends. A group can share one goal: a number of check-ins together, or an average progress. It is not medical advice.

## Pages

${indexed.map((p) => `- [${pageMeta(p).title}](${SITE}${p}): ${pageMeta(p).description}`).join("\n")}

## Questions and answers

${FAQ.map(([q, a]) => `### ${q}\n\n${a}`).join("\n\n")}

## Source

- [GitHub repository](https://github.com/Punosie/WeightMate)
`);
console.log(`Wrote ${PATHS.length} pages`);
