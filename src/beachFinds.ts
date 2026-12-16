// Tiny inline drawings share a 64-unit canvas. No image loads during a move.
const pebble = (x: number, y: number, angle: number, fill: string) => `
<g transform="translate(${x} ${y}) rotate(${angle})">
<path d="M-7 1Q-7-6 0-6Q7-6 7 1Q6 7-1 6Q-7 6-7 1" fill="${fill}" stroke="#302331" stroke-width="2.5"/>
<path d="M-5 2Q0 5 6 0Q4 6-2 5Z" fill="#292638" opacity=".6"/>
<path d="M-4-1Q-3-4 1-4" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/></g>`;
const shell = `<g stroke-linejoin="round" stroke-linecap="round">
<path d="M-3 8Q-14 3-10-3Q-11-8-6-8Q-4-12 0-10Q4-12 6-8Q12-8 10-3Q14 3 3 8L4 10H-4Z" stroke="#522438" stroke-width="2.6" fill="#ff8869"/>
<path d="M-8-3L-2 5L-5-6M0-7V5M5-6L2 5L8-3" stroke="#fff4d2" stroke-width="2" fill="none"/>
<path d="M-3 7H3" stroke="#bc3940" stroke-width="2"/></g>`;
const arm = (angle: number) => `<g transform="rotate(${angle} 32 32)">
<g transform="translate(12 12) rotate(-43) scale(.83)">${shell}</g>
${pebble(22, 22, 42, "#75869c")}${pebble(42, 42, 34, "#575979")}
<g transform="translate(52 52) rotate(137) scale(.83)">${shell}</g></g>`;
export const beachMark = `<svg class="pencil" viewBox="0 0 64 64" aria-hidden="true">${arm(0)}${arm(90)}${pebble(32, 32, -18, "#44435d")}</svg>`;

const finds = [
  [
    "leaky boot",
    `<path fill="#934327" d="M28 9H50L45 44Q28 50 8 44Q5 29 26 29Z"/>
 <path fill="#402d37" d="M8 42H46V48H34L33 46Q15 51 8 47Z"/>
 <path fill="#ffb34a" d="M25 7H52V16H25Z"/><path fill="#fbd453" d="M25 24H47V31H25Z"/>
 <path stroke="#fff1b7" d="M13 37Q15 33 21 34M31 20V22"/>`,
  ],
  [
    "rusty can",
    `<g transform="rotate(23 30 27)"><path fill="#95acb9" d="M14 12H47V43Q30 52 14 43Z"/>
 <path fill="#f25541" d="M14 18Q30 26 47 18V37Q31 44 14 37Z"/>
 <ellipse fill="#3c4253" cx="30.5" cy="12" rx="16.5" ry="6"/>
 <path fill="#dbf7ff" d="M14 12L17 1Q30-2 38 9Z"/>
 <path fill="#ffec9b" stroke="none" d="M17 31Q26 20 37 30L43 25V36L37 32Q27 41 17 31"/></g>`,
  ],
  [
    "fish skeleton",
    `<g transform="rotate(-30 31 31)" fill="#fff6cd"><path d="M7 21L22 31L7 41Z"/><path d="M16 31H44M24 24V38M33 21V41" stroke-width="7"/><path d="M16 31H44M24 24V38M33 21V41" stroke="#fff6cd"/>
 <path d="M40 17Q55 18 59 29L51 32L58 36Q50 45 40 44Z"/><circle cx="47" cy="26" r="2.5" fill="#302131"/></g>`,
  ],
  [
    "smelly sock",
    `<path fill="#92bf39" d="M24 7H46V39Q44 49 18 50Q-1 48 9 34L23 28Z"/>
 <path fill="#fff3cc" d="M21 6H49V15H21ZM24 21H46V28H24ZM10 34Q20 36 18 50Q0 49 10 34Z"/><path fill="#453026" d="M27 37L33 34L36 39L30 42Z"/>
 <path stroke="#548410" fill="none" d="M9 26Q15 21 9 17T10 7M16 22Q20 19 16 14"/>`,
  ],
  [
    "empty bottle",
    `<g transform="rotate(32 32 28)"><path fill="#239c86" d="M24 5H37V19Q47 22 47 30V49Q34 54 16 49V30Q16 23 24 19Z"/>
 <path fill="#ffe8aa" d="M16 29H47V43H16Z"/><path fill="#61dfbd" d="M21 4H40V11H21Z"/>
 <path stroke="#fff" d="M26 21L21 25"/><path stroke="#bd3822" d="M28 33L35 39M28 39L35 33"/></g>`,
  ],
  [
    "banana peel",
    `<path fill="#ffdc35" d="M26 9H35L34 23Q49 37 56 22Q57 45 35 38Q32 51 16 49Q24 44 23 34Q10 45 5 32Q15 34 26 22Z"/>
 <path fill="#fff3a8" d="M31 24Q45 28 38 48Q35 35 27 32Z"/><path stroke="#814319" d="M26 9H35M18 48L16 49"/>`,
  ],
];
export const junk = finds.map(([name, drawing]) => ({
  name,
  svg: `<svg viewBox="0 0 64 64" aria-hidden="true" data-junk="${name}">
 <ellipse cx="31" cy="45" rx="28" ry="12" fill="#663420" stroke="#ffd777" stroke-width="4"/>
 <g stroke="#351e28" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${drawing}</g>
 <circle cx="50" cy="49" r="12" fill="#bc162e" stroke="#fff9db" stroke-width="3"/>
 <path d="M46 45L54 53M54 45L46 53" stroke="white" stroke-width="4" stroke-linecap="round"/></svg>`,
}));

// Roll once per confirmed miss. Avoid immediately repeating a find.
export function pickJunk(previous?: number) {
  const count = junk.length;
  if (previous === undefined) return Math.floor(Math.random() * count);
  return (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
}
