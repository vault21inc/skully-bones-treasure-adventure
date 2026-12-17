// Keep the relief bold enough to read in a phone-sized cell.
const skully = `
  <g transform="rotate(-12 32 32)" stroke="#874000" stroke-width="2.5" fill="#ffdf58" stroke-linejoin="round">
    <path d="M18 36C11 19 23 15 32 15S52 24 46 37L42 40V46Q32 52 22 46V40Z"/>
    <path d="M17 28Q12 16 32 14Q44 14 47 26Q31 20 17 28Z" fill="#ffa712"/>
    <circle cx="26" cy="20" r="1.8" fill="#fff6ab" stroke="none"/>
    <circle cx="36" cy="18" r="1.6" fill="#fff6ab" stroke="none"/>
    <path d="M17 26L12 21L18 20L21 14L22 22Z"/>
    <path d="M22 42Q32 45 42 42M27 43V48M32 44V49M37 43V48" stroke-width="1.5"/>
    <path d="M21 45Q32 53 43 45Q39 56 26 52Z" stroke-width="1.5"/>
    <g fill="#763400" stroke="none">
      <ellipse cx="25" cy="33" rx="6" ry="6.5"/>
      <circle cx="39" cy="32" r="4.5"/>
      <path d="M32 36L28 41H36Z"/>
    </g>
    <circle cx="27" cy="31" r="2.5" stroke="none" fill="#fff9c2"/>
    <circle cx="40" cy="31" r="1.7" stroke="none" fill="#fff9c2"/>
  </g>`;
const clack = `
  <g stroke="#813900" stroke-linecap="round" stroke-width="3" fill="#ffdf58">
    <path d="M24 35L17 29M40 35L47 29M23 39L17 43M41 39L47 43M26 43L24 48M38 43L40 48"/>
    <path d="M18 21L19 27L24 24Q25 35 16 32Q9 28 18 21ZM46 21L45 27L40 24Q39 35 48 32Q55 28 46 21Z" stroke-linejoin="round" stroke-width="2"/>
    <ellipse cx="32" cy="37" rx="12" ry="8"/>
    <path d="M27 30V23M37 30V23M28 39Q32 36 36 39"/>
    <path d="M23 21Q32 10 41 21L43 24H21Z" fill="#ffb717" stroke-width="2"/>
    <path d="M23 24A4 4 0 0 0 31 24ZM33 24A4 4 0 0 0 41 24Z" fill="#773500" stroke-width="2"/>
  </g>`;

// Each row has exactly one token, so a full map always has four of each.
export function coin(i: number) {
  const portrait = (i >> 3) % 2 === 0 ? "Skully" : "Clack";
  return `<svg aria-hidden="true" data-portrait="${portrait}" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="gold-${i}" x2=".35" y2="1">
        <stop stop-color="#fff9a7"/><stop offset=".4" stop-color="#ffce16"/>
        <stop offset=".75" stop-color="#ff9512"/><stop offset="1" stop-color="#fff064"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="34" r="28.5" fill="#c86b06" stroke="#693307" stroke-width="3"/>
    <circle cx="32" cy="30.5" r="28" fill="url(#gold-${i})" stroke="#713303" stroke-width="3"/>
    <circle cx="32" cy="31" r="22.5" fill="none" stroke="#a15401" stroke-width="2.8"/>
    <circle cx="32" cy="32" r="21" fill="none" stroke="#ffef80" stroke-width="1.7"/>
    ${portrait === "Skully" ? skully : clack}
    <path fill="#fff" d="M14 4L16 12L24 14L16 16L14 24L12 16L4 14L12 12Z"/>
  </svg>`;
}
