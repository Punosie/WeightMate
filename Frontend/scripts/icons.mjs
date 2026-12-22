// Makes every icon from the one logo in src/lib/mates.js. Run with `npm run icons`.
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import { logoSvg } from "../src/lib/mates.js";

const out = (name) => new URL(`../public/${name}`, import.meta.url);
const png = (size, options) => sharp(Buffer.from(logoSvg({ size, ...options }))).resize(size, size).png().toBuffer();
/** Android may crop maskable icons to a circle, so the logo keeps to the middle. */
const maskable = async () => sharp({ create: { width: 512, height: 512, channels: 4, background: "#FFD84D" } }).composite([{ input: await png(380, { radius: 0 }) }]).png().toBuffer();

const small = await png(32);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4); header.writeUInt8(32, 6); header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12); header.writeUInt32LE(small.length, 14); header.writeUInt32LE(22, 18);

await Promise.all([
  writeFile(out("icon.svg"), logoSvg()),
  writeFile(out("favicon.ico"), Buffer.concat([header, small])),
  writeFile(out("apple-touch-icon.png"), await png(180, { radius: 0 })),
  writeFile(out("icon-192.png"), await png(192)),
  writeFile(out("icon-512.png"), await png(512)),
  writeFile(out("icon-maskable.png"), await maskable()),
]);
