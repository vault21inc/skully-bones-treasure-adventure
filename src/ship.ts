import { livery } from "./livery.ts";
import type { Outfit } from "./trade.ts";
import { sets, relicFile, type Fleet } from "./collection.ts";

// Coordinates are on a 300 x 200 model. The nth point is Map n + 1.
// A width means this find is layered onto the hull until the next repaint.
// A point alone marks a painted detail or the location of a stored item.
type Site = [x: number, y: number, width?: number, angle?: number];
const wreck: Site[] = [
  [169, 151],
  [42, 154, 54, -12],
];
const raft: Site[] = [
  [214, 125],
  [23, 136],
  [80, 83],
  [146, 141, 106, 14],
];
const sailing: Site[] = [
  [219, 143],
  [19, 161],
  [57, 75],
  [126, 160],
  [154, 25],
  [145, 68],
  [204, 174, 45, 38],
  [44, 105, 28],
  [246, 102, 35, 42],
];
const fishing: Site[] = [
  [228, 161],
  [34, 163],
  [94, 124],
  [117, 139],
  [167, 73],
  [225, 71],
  [126, 174],
  [71, 107],
  [129, 96],
  [66, 90],
  [189, 68],
  [202, 161, 24],
  [124, 22, 60],
  [197, 123, 36],
];
const cutter: Site[] = [
  [222, 165],
  [39, 153],
  [62, 131],
  [130, 165],
  [149, 90],
  [206, 112],
  [133, 181],
  [80, 128],
  [108, 117],
  [46, 105],
  [144, 76],
  [199, 166],
  [105, 20],
  [153, 135],
  [97, 132, 26],
  [75, 163, 45],
  [181, 161, 24],
  [126, 148, 27],
  [185, 132, 34],
];
const pirate: Site[] = [
  [237, 164],
  [20, 173],
  [54, 97],
  [133, 171],
  [151, 60],
  [203, 57],
  [112, 183],
  [57, 122],
  [123, 147],
  [35, 73],
  [146, 77],
  [220, 166],
  [97, 19],
  [128, 125],
  [75, 111],
  [94, 171],
  [182, 164],
  [72, 143],
  [168, 125],
  [272, 94],
];
const lookout: Site[] = [
  [228, 171],
  [21, 178],
  [50, 106],
  [142, 178],
  [152, 54],
  [193, 73],
  [126, 182],
  [61, 126],
  [134, 129],
  [37, 75],
  [145, 82],
  [211, 170],
  [94, 31],
  [154, 13],
  [75, 109],
  [93, 177],
  [179, 170],
  [65, 147],
  [171, 131],
  [266, 114],
  [203, 92],
  [56, 118, 40],
  [125, 123, 43],
  [83, 96, 27],
];
const captain: Site[] = [
  [222, 147],
  [48, 157],
  [72, 80],
  [142, 147],
  [158, 54],
  [209, 103],
  [128, 162],
  [67, 108],
  [115, 133],
  [42, 99],
  [160, 83],
  [210, 157],
  [55, 23],
  [163, 22],
  [117, 103],
  [82, 156],
  [188, 145],
  [102, 140],
  [140, 126],
  [74, 143],
  [191, 99],
  [73, 103],
  [176, 117],
  [78, 104],
  [78, 104],
  // The five mail finds repair one box on the rail.
  [102, 110],
  [102, 110],
  [102, 110],
  [102, 110],
  [102, 110, 32],
  [212, 102],
  [212, 102],
  [212, 102],
  [212, 102],
  [212, 102, 36],
  [153, 90],
  [153, 90],
  [153, 90],
  [153, 90],
  [153, 90, 30],
  [77, 119],
  [77, 119],
  [77, 119],
  [77, 119],
  [77, 119, 24],
  [181, 112],
  [181, 112],
  [181, 112],
  [181, 112],
  [181, 112, 26],
];
const sites: Record<number, Site[]> = {
  0: [],
  1: wreck,
  3: raft,
  5: sailing,
  6: sailing,
  10: fishing,
  11: fishing,
  15: cutter,
  20: pirate,
  21: lookout,
  25: captain,
};

// The reward slots are separate from the inspection points. Only stages
// reachable with a full set need mounts.
const mounts: Record<number, Site[]> = {
  15: [[169, 28, 41]],
  20: [[188, 29, 46]],
  21: [
    [200, 33, 43],
    [75, 117, 26],
    [42, 116, 31],
    [243, 98, 36],
  ],
  25: [
    [188, 57, 38],
    [62, 78, 23],
    [49, 121, 23],
    [241, 96, 36],
    [145, 141, 62],
    [122, 40, 42],
    [194, 58, 28],
    [155, 51, 23],
    [85, 62, 30],
    [222, 62, 26],
  ],
};

function position([x, y, width, angle]: Site) {
  return `left:${x / 3}%;top:${y / 2}%;${width ? "width:" + width / 3 + "%;" : ""}${angle ? "rotate:" + angle + "deg;" : ""}`;
}

/** Keep the stage illustration, earned overlays and inspection ring on the
 * same coordinate system at dock, phone and desktop sizes. */
export function vessel(
  fleet: Fleet,
  decorations: number[],
  selected = -1,
  outfit: Outfit = {},
) {
  const points = sites[fleet.drawing];
  const layers = points
    .map((point, i) =>
      point[2] && fleet.owned[i]
        ? `<img class="attachment" style="${position(point)}" src="${relicFile(i + 1)}" alt="">`
        : "",
    )
    .join("");
  const trim = sets
    .map(([, name], i) => {
      const site = mounts[fleet.drawing]?.[i];
      return site && fleet.completed[i] && decorations.includes(i)
        ? `<img class="attachment" data-decoration="${i}" src="${relicFile("set" + i)}" alt="${name}" style="${position(site)}">`
        : "";
    })
    .join("");
  const site = points[selected];
  const marker = site
    ? `<span class="inspection" style="${position([site[0], site[1]])}" aria-hidden="true"></span>`
    : "";
  const file = String(fleet.drawing).padStart(2, "0");
  const source = `/ships/${file}.webp`;
  return `<div class="model"><img class="vessel" src="${source}" alt="${fleet.hull}">${livery(fleet.drawing, source, outfit)}${layers}${trim}${marker}</div>`;
}

/** Magnify the current repair from the ship art so even the final porthole
 * stays legible on a small screen. */
export function sockDetail(fleet: Fleet) {
  const [x, y] = sites[fleet.drawing][0];
  const file = String(fleet.drawing).padStart(2, "0");
  return `<span class="sockDetail" aria-hidden="true"><img src="/ships/${file}.webp" alt="" style="translate:-${x / 3}% -${y / 2}%"></span>`;
}

/** Touching a painted detail selects its closest find. The separate rail
 * gives every find (including shared locations) a full-size keyboard target. */
export function inspectAt(fleet: Fleet, x: number, y: number) {
  let closest = -1;
  let distance = 25;
  sites[fleet.drawing].forEach(([sx, sy], i) => {
    if (!fleet.owned[i]) return;
    const d = Math.hypot(sx - x, sy - y);
    if (d <= distance) {
      distance = d;
      closest = i;
    }
  });
  return closest;
}
