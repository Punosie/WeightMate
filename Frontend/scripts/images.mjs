// Takes the product pictures from the running app: social images, the sample recap and the README images.
// Needs `npm run build` and `npm run preview` first, then `npm run images`.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mateArt } from "../src/lib/mates.js";

const BASE = process.env.BASE_URL ?? "http://localhost:4173";
const og = (name) => fileURLToPath(new URL(`../public/og/${name}`, import.meta.url));
const docs = (name) => fileURLToPath(new URL(`../../docs/images/${name}`, import.meta.url));
await Promise.all([mkdir(og(""), { recursive: true }), mkdir(docs(""), { recursive: true })]);
const browser = await chromium.launch({ channel: "chrome" });
const open = async (path, { width = 1280, height = 800, colorScheme = "light", scale = 2 } = {}) => {
  const page = await (await browser.newContext({ viewport: { width, height }, colorScheme, deviceScaleFactor: scale, reducedMotion: "reduce" })).newPage();
  await page.goto(BASE + path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  // The strip that says "demo" is about this website, not the product
  await page.addStyleTag({ content: "#root > .bg-coral:first-of-type:not(:last-child) { display: none }" });
  return page;
};
const png = (page, options) => page.screenshot(options);
const uri = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;
const mate = (name, style) => `<svg viewBox="4 2 92 90" style="${style}">${mateArt(name)}</svg>`;

// The recap, straight from its canvas
const recapPage = await open("/demo/recap");
const recap = Buffer.from((await recapPage.evaluate(() => document.querySelector("canvas").toDataURL("image/png"))).split(",")[1], "base64");
await sharp(recap).resize(720).webp({ quality: 88 }).toFile(og("recap.webp"));

const phone = { width: 390, height: 780 };
const [today, group, todayDark, desktop, progress, groupWide] = await Promise.all([
  open("/demo", phone).then(png), open("/demo/groups/demo-family", phone).then(png), open("/demo", { ...phone, colorScheme: "dark" }).then(png),
  open("/demo", { width: 1200, height: 760 }).then(png), open("/demo/progress", { width: 1200, height: 760 }).then(png), open("/demo/groups/demo-family", { width: 1200, height: 760 }).then(png),
]);

/** Lays out a picture in the app's own page, so it has the same fonts. */
const compose = async (width, height, html) => {
  const page = await open("/privacy", { width, height, scale: 1 });
  await page.evaluate((content) => { document.body.innerHTML = content; }, `<style>
    body{margin:0;overflow:hidden;color:#2b3010} .art{position:relative;width:${width}px;height:${height}px;overflow:hidden}
    .art h1{font:850 var(--s)/.95 Anybody;letter-spacing:-.025em;margin:0} .art svg{position:absolute} .art p{font:500 var(--p)/1.35 Onest;margin:0}
    .phone{position:absolute;border:10px solid #2b3010;border-radius:46px;overflow:hidden;background:#2b3010} .phone img{display:block;width:100%;border-radius:36px}
    .wob span:nth-child(1){font-weight:150}.wob span:nth-child(2){font-weight:800}.wob span:nth-child(3){font-weight:350}.wob span:nth-child(4){font-weight:900}.wob span:nth-child(5){font-weight:250}.wob span:nth-child(6){font-weight:150}</style>${html}`);
  await page.evaluate(() => Promise.all([document.fonts.load("850 40px Anybody"), document.fonts.load("500 20px Onest"), ...[...document.images].map((i) => i.decode())]));
  return page.screenshot();
};
const wobble = `Weight<br><span class="wob">${[..."wobble"].map((l) => `<span>${l}</span>`).join("")}</span>s.<br>Mates don't.`;
const phoneAt = (img, left, top, width, turn) => `<div class="phone" style="left:${left}px;top:${top}px;width:${width}px;transform:rotate(${turn}deg)"><img src="${uri(img)}"></div>`;

const home = await compose(1200, 630, `<div class="art" style="background:#ffd84d;--s:104px;--p:31px"><div style="position:absolute;left:64px;top:62px"><h1>${wobble}</h1><p style="margin-top:28px;width:560px">The weight tracker you share with family and friends</p></div>${phoneAt(today, 850, 60, 290, 6)}${mate("fox", "width:170px;left:560px;bottom:-22px")}${mate("bear", "width:200px;left:705px;bottom:-26px")}</div>`);
const join = await compose(1200, 630, `<div class="art" style="background:#b9c46a;--s:112px;--p:33px"><div style="position:absolute;left:64px;top:62px"><h1>Your mates<br>saved you<br>a spot</h1><p style="margin-top:26px">Join the group on WeightMate</p></div>${["koala", "owl", "bear", "fox", "frog"].map((m, i) => mate(m, `width:${[190, 210, 270, 220, 170][i]}px;left:${[330, 500, 690, 920, 1080][i] - 20}px;bottom:-26px`)).join("")}</div>`);
await sharp(home).png({ palette: true, quality: 92 }).toFile(og("home.png"));
await sharp(join).png({ palette: true, quality: 92 }).toFile(og("join.png"));

// README
const hero = await compose(1600, 900, `<div class="art" style="background:#ffd84d;--s:118px;--p:36px"><div style="position:absolute;left:84px;top:92px"><h1>${wobble}</h1><p style="margin-top:36px;width:640px">Check in, see your real trend, and reach a goal together with family and friends.</p></div>${phoneAt(group, 1235, 150, 330, 8)}${phoneAt(today, 935, 70, 350, -4)}${mate("koala", "width:180px;left:70px;bottom:-24px")}${mate("fox", "width:220px;left:240px;bottom:-26px")}${mate("owl", "width:190px;left:450px;bottom:-24px")}${mate("bear", "width:250px;left:625px;bottom:-30px")}</div>`);
const frame = (img, colour) => compose(1200, 750, `<div class="art" style="background:${colour}"><img src="${uri(img)}" style="position:absolute;left:70px;top:70px;width:1060px;border-radius:26px"></div>`);
const share = await compose(1200, 750, `<div class="art" style="background:#ddb6ea"><img src="${uri(recap)}" style="position:absolute;left:150px;top:60px;width:504px;border-radius:34px;transform:rotate(-4deg)">${phoneAt(todayDark, 740, 60, 320, 5)}</div>`);
const save = (buffer, name) => sharp(buffer).webp({ quality: 90 }).toFile(docs(name));
await Promise.all([save(hero, "hero.webp"), frame(desktop, "#ffd84d").then((b) => save(b, "today.webp")), frame(progress, "#ff8e70").then((b) => save(b, "progress.webp")), frame(groupWide, "#b9c46a").then((b) => save(b, "group.webp")), save(share, "recap.webp"), sharp(hero).resize(1280, 640, { position: "top" }).png({ palette: true, quality: 90 }).toFile(docs("social.png"))]);
await browser.close();
