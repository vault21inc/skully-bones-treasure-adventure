// A tile measures 100 drawing units. Trace only exposed sides, clockwise
// with land on the right, so adjacent squares share a single continuous beach.
const colors = [
  "#79e7a1",
  "#ffab74",
  "#87caff",
  "#c5a0ff",
  "#ffe365",
  "#ff8fb7",
  "#69e7e4",
  "#c5ef67",
  "#ff8370",
  "#b1b9ed",
  "#f2a7ea",
  "#57c6a2",
];
const dx = [1, 0, -1, 0],
  dy = [0, 1, 0, -1];

export function coastline(regions: number[], region: number) {
  const size = Math.sqrt(regions.length);
  const edges = new Set<number>();
  const key = (x: number, y: number, d: number) => (y * (size + 1) + x) * 4 + d;
  regions.forEach((id, i) => {
    if (id !== region) return;
    const x = i % size,
      y = Math.floor(i / size);
    if (regions[i - size] !== id) edges.add(key(x, y, 0));
    if (x === size - 1 || regions[i + 1] !== id) edges.add(key(x + 1, y, 1));
    if (regions[i + size] !== id) edges.add(key(x + 1, y + 1, 2));
    if (x === 0 || regions[i - 1] !== id) edges.add(key(x, y + 1, 3));
  });
  const used = new Set<number>();
  let path = "";
  for (const start of edges) {
    if (used.has(start)) continue;
    let edge = start;
    do {
      if (!edges.has(edge) || used.has(edge))
        throw new Error("Broken island boundary");
      used.add(edge);
      const d = edge % 4,
        vertex = Math.floor(edge / 4);
      const x = (vertex % (size + 1)) + dx[d],
        y = Math.floor(vertex / (size + 1)) + dy[d];
      // Local coordinates relative to the end of this side, rotated with it.
      const at = (along: number, inland: number) =>
        [
          x * 100 + dx[d] * along - dy[d] * inland,
          y * 100 + dy[d] * along + dx[d] * inland,
        ].join(" ");
      if (edge === start) path += "M" + at(-50, 17);
      const right = key(x, y, (d + 1) % 4),
        straight = key(x, y, d);
      if (edges.has(right)) {
        // Round off the headland inside this cell.
        path += "C" + at(-28, 15) + " " + at(-16, 26) + " " + at(-17, 50);
        edge = right;
      } else if (edges.has(straight)) {
        path += "C" + at(-12, 9) + " " + at(17, 25) + " " + at(50, 17);
        edge = straight;
      } else {
        // A cove wraps around the corner of a different island.
        path += "C" + at(11, 12) + " " + at(21, 23) + " " + at(17, -50);
        edge = key(x, y, (d + 3) % 4);
      }
    } while (edge !== start);
    path += "Z";
  }
  return path;
}

// Keep the decorative layer independent of solutions and play state.
export function islandMap(regions: number[], palette?: number[]) {
  const size = Math.sqrt(regions.length) * 100;
  // The rule card uses -1 for open water around its example island.
  const islands = [...new Set(regions)]
    .filter((id) => id >= 0)
    .map((id) => {
      const d = coastline(regions, id);
      const color = colors[palette?.[id] ?? id];
      // Put scenery at the corners of the coast and leave the dig targets clear.
      const columns = size / 100;
      const last = regions.lastIndexOf(id);
      let right = regions.indexOf(id);
      while (right % columns !== columns - 1 && regions[right + 1] === id)
        right++;
      const corner = (i: number, x: number, y: number) =>
        `translate(${(i % columns) * 100 + x} ${Math.floor(i / columns) * 100 + y})`;
      return `<defs><path id="land${id}" d="${d}"/></defs>
  <use href="#land${id}" fill="none" stroke="#baffff" stroke-width="27"/>
  <use href="#land${id}" fill="none" stroke="#004870" stroke-width="23"/>
  <use href="#land${id}" fill="none" stroke="#ffb746" stroke-width="18"/>
  <use href="#land${id}" fill="none" stroke="#fff0a4" stroke-width="14"/>
  <use href="#land${id}" fill="${color}" stroke="${color}" stroke-width="3"/>
  <use href="#land${id}" fill="url(#light)" stroke="#183b4238" stroke-width="3"/>
  <use href="#land${id}" fill="url(#terrain)"/>
  <use href="#palm" transform="${corner(right, 79, 16)}"/>
  <use href="#rocks" transform="${corner(last, 80, 80)}"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" preserveAspectRatio="none">
 <defs>
 <g id="palm" stroke-linejoin="round" stroke="#074f4f" stroke-width="1.7">
 <ellipse cx="-6" cy="16" rx="10" ry="3" fill="#295331" opacity=".25" stroke="none"/>
 <path d="M-8 16Q0 5 -2 0L2 0Q4 7 -3 16Z" fill="#df9043"/>
 <path d="M0 1Q-12 0 -15 10Q-14 -3 -5 -4Q-10 -6 -16 -3Q-11 -12 0 -7Q8 -14 15 -7Q8 -8 6 -4Q15 -5 16 4Q10 0 5 1Q12 5 8 13Q5 5 0 1Z" fill="#28a944"/>
 <path d="M-12 -4Q-7 -8 0 -4Q4 -10 11 -8M-2 0Q-4 -7 -7 -11" stroke="#b6f938" stroke-width="2" fill="none"/>
 <path d="M0 -4Q-9 -5 -9 7Q-4 1 1 1Q7 -2 11 1Q9 -6 0 -4Z" fill="#85e329"/>
 </g>
 <g id="rocks" stroke="#755f55" stroke-width="1.3">
 <path d="M-9 2L-6 -4 -1 -5 3 0 2 3 -7 4Z" fill="#b79e86"/>
 <path d="M-7 0L-5 -3 -2 -3" stroke="#fff7c4" fill="none"/>
 <ellipse cx="6" cy="-3" rx="3" ry="2.5" fill="#fff4ce"/>
 </g>
 <linearGradient id="light" x2=".16" y2="1"><stop stop-color="#fff" stop-opacity=".28"/><stop offset=".64" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#6d3400" stop-opacity=".08"/></linearGradient>
 <pattern id="water" width="100" height="100" patternUnits="userSpaceOnUse">
 <rect width="100" height="100" fill="#008fc5"/>
 <path stroke="#78ffff" stroke-width="3" fill="none" stroke-linecap="round" d="M13 3q9 3 20 0M62 97h12M3 44v6M97 68v13"/>
 </pattern>
 <pattern id="terrain" width="123" height="91" patternUnits="userSpaceOnUse">
 <path d="M16 13h4m5 4h1M81 54h3m-11 3h2M46 77h2" stroke="#623814" stroke-width="3" stroke-linecap="round" opacity=".18"/>
 <path d="M18 10h2M83 51h2M113 19h5M52 41h3" stroke="white" stroke-width="3" stroke-linecap="round" opacity=".44"/>
 <path d="M31 55q-3-7-8-8 7-1 9 4 2-8 8-9-5 6-5 13Z" fill="#175b39" opacity=".16"/>
 </pattern>
 </defs>
 <rect width="100%" height="100%" fill="url(#water)"/>${islands}</svg>`;
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}
