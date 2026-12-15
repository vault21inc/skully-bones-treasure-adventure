/** Lapel anchors in the existing 5 × 6 reaction sheet, measured per 200-unit frame.
 * Foreground pins and background capes follow the same stepped positions as Skelly. */
const lapels = [
  [96, 99],
  [90, 97],
  [94, 98],
  [82, 97],
  [83, 96],
  [92, 102],
  [85, 126],
  [92, 90],
  [99, 101],
  [92, 102],
  [86, 103],
  [87, 101],
  [84, 102],
  [89, 103],
  [94, 103],
  [88, 106],
  [84, 103],
  [83, 101],
  [83, 103],
  [84, 103],
  [94, 107],
  [86, 113],
  [82, 110],
  [70, 112],
  [88, 127],
  [101, 105],
  [97, 104],
  [95, 103],
  [95, 103],
  [65, 114],
];
const badge = `<g transform="scale(.78)"><circle r="12" fill="#ffb000" stroke="#452111" stroke-width="2"/>
<circle r="9.5" fill="#ffeb54" stroke="#fff68c"/>
<path fill="#743303" d="M-4 4C-12 -8 9 -12 7 0Q6 3 4 4V7H-4Z"/>
<circle cx="-3" cy="-1" r="2" fill="#ffdf2c"/><circle cx="3" cy="-1" r="1.6" fill="#ffdf2c"/></g>`;
const cape = `<path d="M 18 -8 Q-10 -13 -29 13 T-62 26 Q-57 46 -29 44 L-34 49 Q-7 57 13 31 L36 33 26 1Z" fill="url(#sea)" stroke="#06283e" stroke-width="3"/>
<path d="M-58 30 Q-51 44 -24 41 L-28 47 Q-9 50 12 27" stroke="#ffca27" stroke-width="3" fill="none"/>
<path d="M-10 1 Q-32 29 -52 29 Q-19 33 -10 1" fill="#48fbe8"/>`;
function layer(shape: string, menu = false) {
  const anchors = menu ? [[107, 119]] : lapels;
  const uses = anchors
    .map(
      ([x, y], i) =>
        `<use href="#part" x="${(i % 5) * 200 + x}" y="${Math.floor(i / 5) * 200 + y}"/>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${menu ? "250 250" : "1000 1200"}"><defs><linearGradient id="sea" x2=".2" y2="1"><stop stop-color="#08dfc8"/><stop offset="1" stop-color="#004866"/></linearGradient><g id="part">${shape}</g></defs>${uses}</svg>`;
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}
export function setUniform(rank: number) {
  const style = document.body.style;
  if (document.body.dataset.rank === String(rank)) return;
  document.body.dataset.rank = String(rank);
  style.setProperty("--pin", rank ? layer(badge) : "none");
  style.setProperty("--cape", rank >= 2 ? layer(cape) : "none");
  style.setProperty("--menu-pin", rank ? layer(badge, true) : "none");
  style.setProperty("--menu-cape", rank >= 2 ? layer(cape, true) : "none");
}
