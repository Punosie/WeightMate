// The 10 characters and the logo as plain SVG strings, so the app, the recap image
// and the image scripts all draw exactly the same thing. Every mate smiles with the logo's "w".

const INK = "#2B3010";
const eyes = (y = 52, gap = 15, fill = INK) => `<circle cx="${50 - gap}" cy="${y}" r="4.6" fill="${fill}"/><circle cx="${50 + gap}" cy="${y}" r="4.6" fill="${fill}"/>`;
const mouth = (y = 65, stroke = INK) => `<path d="M41 ${y}a4.5 4.5 0 0 0 9 0a4.5 4.5 0 0 0 9 0" fill="none" stroke="${stroke}" stroke-width="3.4" stroke-linecap="round"/>`;
const nose = (y = 60, fill = INK) => `<ellipse cx="50" cy="${y}" rx="5" ry="3.8" fill="${fill}"/>`;
const pair = (draw) => draw(1) + `<g transform="translate(100 0) scale(-1 1)">${draw(-1)}</g>`;
const cheeks = (fill, y = 63) => `<circle cx="26" cy="${y}" r="5" fill="${fill}"/><circle cx="74" cy="${y}" r="5" fill="${fill}"/>`;

const ART = {
  bear: pair(() => '<circle cx="25" cy="30" r="13" fill="#8A4F2B"/><circle cx="25" cy="30" r="6.5" fill="#D99A6C"/>')
    + '<ellipse cx="50" cy="56" rx="34" ry="32" fill="#8A4F2B"/><ellipse cx="50" cy="67" rx="17" ry="13.5" fill="#E8B78E"/>' + eyes(50, 16) + nose(61) + mouth(67),
  cat: pair(() => '<path d="M18 50L20 17Q21 13 25 16L46 32Z" fill="#59606E"/><path d="M25 36L26 24L36 32Z" fill="#F2A6A0"/>')
    + '<ellipse cx="50" cy="57" rx="35" ry="30" fill="#59606E"/><ellipse cx="50" cy="69" rx="15" ry="11" fill="#E9ECF0"/>' + eyes(54, 17, "#FFD84D") + nose(62, "#F2A6A0") + mouth(67)
    + '<path d="M12 60h13M13 69l12-3M88 60H75M87 69l-12-3" stroke="#E9ECF0" stroke-width="2.4" stroke-linecap="round"/>',
  frog: pair(() => '<circle cx="30" cy="31" r="14" fill="#6FA035"/><circle cx="30" cy="30" r="8.5" fill="#fff"/><circle cx="31.5" cy="31" r="4.8" fill="#2B3010"/>')
    + '<ellipse cx="50" cy="61" rx="37" ry="27" fill="#6FA035"/><ellipse cx="50" cy="73" rx="24" ry="13" fill="#CFE39A"/>' + cheeks("#F28C6E", 62) + mouth(63) + '<circle cx="46" cy="54" r="1.7" fill="#2B3010"/><circle cx="54" cy="54" r="1.7" fill="#2B3010"/>',
  fox: pair(() => '<path d="M15 48L16 15Q17 11 21 14L45 34Z" fill="#E85D26"/><path d="M22 34L22 22L33 31Z" fill="#2B3010"/>')
    + '<path d="M50 26C74 26 87 42 85 56C82 74 64 88 50 88C36 88 18 74 15 56C13 42 26 26 50 26Z" fill="#E85D26"/><path d="M15 57C27 54 42 60 50 74C58 60 73 54 85 57C82 74 64 88 50 88C36 88 18 74 15 57Z" fill="#FFF3E4"/>' + eyes(53, 18) + nose(68) + mouth(74),
  owl: pair(() => '<path d="M20 44L17 16Q17 12 21 14L44 28Z" fill="#6E4F98"/>')
    + '<ellipse cx="50" cy="56" rx="34" ry="33" fill="#6E4F98"/><circle cx="36" cy="50" r="15" fill="#F3E6FF"/><circle cx="64" cy="50" r="15" fill="#F3E6FF"/>' + eyes(50, 13) + '<path d="M44.5 58h11L50 67Z" fill="#FFB02E" stroke="#FFB02E" stroke-width="2.5" stroke-linejoin="round"/>' + mouth(74, "#F3E6FF"),
  penguin: '<ellipse cx="50" cy="54" rx="36" ry="37" fill="#26365A"/><path d="M50 40C56 30 79 32 77 54C76 74 63 86 50 86C37 86 24 74 23 54C21 32 44 30 50 40Z" fill="#fff"/>' + cheeks("#FFC2AE", 65).replace('cx="26"', 'cx="32"').replace('cx="74"', 'cx="68"') + eyes(54, 13) + '<path d="M43 60h14L50 67Z" fill="#FF9A1F" stroke="#FF9A1F" stroke-width="3" stroke-linejoin="round"/>' + mouth(74),
  bunny: pair(() => '<ellipse cx="34" cy="25" rx="9.5" ry="22" fill="#fff" transform="rotate(-8 34 25)"/><ellipse cx="34" cy="26" rx="4.6" ry="15" fill="#FFB5B0" transform="rotate(-8 34 26)"/>')
    + '<ellipse cx="50" cy="62" rx="33" ry="28" fill="#fff"/>' + cheeks("#FFC9C3", 68) + eyes(58, 15) + nose(65, "#F0817A") + mouth(70),
  koala: pair(() => '<circle cx="19" cy="40" r="17" fill="#8593A3"/><circle cx="19" cy="41" r="9.5" fill="#E6D3DA"/>')
    + '<ellipse cx="50" cy="56" rx="32" ry="31" fill="#8593A3"/>' + eyes(52, 18) + '<ellipse cx="50" cy="59" rx="7.5" ry="11" fill="#2F3742"/>' + mouth(75),
  lion: '<g fill="#B9541D">' + Array.from({ length: 12 }, (_, i) => `<circle cx="${(50 + 33 * Math.cos((i * Math.PI) / 6)).toFixed(1)}" cy="${(53 + 32 * Math.sin((i * Math.PI) / 6)).toFixed(1)}" r="12"/>`).join("") + "</g>"
    + pair(() => '<circle cx="29" cy="32" r="8" fill="#F5B53C"/>') + '<ellipse cx="50" cy="55" rx="29" ry="28" fill="#F5B53C"/><ellipse cx="50" cy="67" rx="15" ry="11" fill="#FFE9BE"/>' + eyes(51, 14) + nose(61, "#7A3413") + mouth(66),
  panda: pair(() => '<circle cx="23" cy="30" r="13.5" fill="#23262B"/>')
    + '<ellipse cx="50" cy="57" rx="36" ry="32" fill="#fff"/>' + pair(() => '<ellipse cx="33" cy="53" rx="9.5" ry="12" fill="#23262B" transform="rotate(24 33 53)"/>') + eyes(52, 16, "#fff") + nose(63, "#23262B") + mouth(69, "#23262B"),
};

export const MATES = Object.keys(ART);
export const COLORS = { butter: "#FFD84D", coral: "#FF8E70", olive: "#B9C46A", sky: "#A5D2F2", plum: "#DDB6EA", mint: "#9FDDBE" };

export const mateArt = (mate) => ART[mate];

/** A whole avatar as an SVG document: the mate, or initials, on its colour. */
export const mateSvg = (mate, color, size = 100) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><circle cx="50" cy="50" r="50" fill="${COLORS[color]}"/><g transform="translate(13 15) scale(.74)">${ART[mate]}</g></svg>`;

/** The mark: a "w" made of two cups with a dot above each. Two people side by side, or one smile. */
export const logoArt = (ink = INK, left = "#E8482A", right = INK) => `<circle cx="22" cy="17.5" r="6" fill="${left}"/><circle cx="42" cy="17.5" r="6" fill="${right}"/><path d="M12 32v5a10 10 0 0 0 20 0v-5m0 0v5a10 10 0 0 0 20 0v-5" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;

export const logoSvg = ({ size = 64, radius = 17 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" rx="${radius}" fill="#FFD84D"/>${logoArt()}</svg>`;

export const initials = (name) => {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words.at(-1) : ""].map((w) => [...w][0] ?? "").join("").toUpperCase();
};
