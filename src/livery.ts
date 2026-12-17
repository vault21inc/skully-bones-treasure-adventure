import { goods, type Outfit, type Product } from "./trade.ts";

// Shared by the counter, the picker and the two removable ship fittings.
// The transparent atlas is three columns wide and four rows high.
export function merchandise(item: Product) {
  return `<span class="goods ${item.id}" aria-hidden="true" style="background-position:${50 * item.col}% ${(100 * item.row) / 3}%"></span>`;
}

type Mount = [x: number, y: number, size: number];
type Rig = { flag: Mount; figurehead: Mount; hull: string; sail?: string };

// Match the ship's 300 x 200 inspection coordinates. Trace the planks and
// canvas only, leaving the original rigging, plunger and sock in view.
const wreck: Rig = {
  flag: [46, 64, 65],
  figurehead: [269, 80, 63],
  hull: "M20 97L113 142L170 146L196 139L255 128L267 96H290L260 200H10ZM153 150L184 139L201 145L193 168L161 184Z",
};
const raft: Rig = {
  flag: [44, 29, 56],
  figurehead: [264, 60, 62],
  hull: "M30 97L78 112L257 84L298 70L298 148L47 155ZM199 113L224 110L225 135L198 139Z",
};
const ruler: Rig = {
  flag: [30, 29, 54],
  figurehead: [264, 79, 61],
  hull: "M20 116L70 136L174 128L263 95L300 86V170L169 170L235 95L218 95L121 176L24 177ZM210 132L240 127V158L210 159Z",
};
const fishing: Rig = {
  flag: [32, 95, 58],
  figurehead: [264, 71, 68],
  hull: "M42 129Q67 165 234 133L251 114L241 190L57 190ZM212 152L235 146L239 169L211 179Z",
  sail: "M161 27Q212 56 241 98Q195 102 166 112Q176 69 161 27ZM197 80L207 66L228 75L221 95Z",
};
const pirateHull =
  "M32 144Q158 167 248 132L239 188L44 189ZM215 157L230 148L242 162L231 177L215 174Z";
const rigs: Record<number, Rig> = {
  0: wreck,
  1: wreck,
  3: raft,
  5: ruler,
  6: {
    ...ruler,
    sail: "M110 43Q152 54 201 43L229 82Q201 102 171 93Q164 62 147 92Q128 101 99 86Z",
  },
  10: fishing,
  11: fishing,
  15: {
    flag: [27, 105, 49],
    figurehead: [264, 102, 65],
    hull: "M9 142Q72 174 238 146L248 135L230 186L21 186ZM211 158L224 146L237 158L226 174L210 172Z",
    sail: "M98 60L143 35L151 118L63 108ZM155 34L220 115L164 127Q188 89 155 34ZM174 48L224 114L260 110Z",
  },
  20: {
    flag: [39, 57, 60],
    figurehead: [232, 94, 60],
    hull: pirateHull,
    sail: "M91 43L212 39Q233 71 206 106Q157 92 103 107Q114 75 91 43Z",
  },
  21: {
    flag: [37, 68, 57],
    figurehead: [236, 105, 59],
    hull: "M32 157Q145 180 247 143L237 196L45 195ZM214 165L228 153L242 166L235 183L218 184Z",
    sail: "M88 52L206 48Q232 84 202 118Q161 103 104 118Q113 79 88 52Z",
  },
  25: {
    flag: [226, 44, 52],
    figurehead: [267, 76, 65],
    hull: "M51 135Q146 157 245 128L227 170L64 170ZM208 140L223 128L237 144L228 160L211 159Z",
    sail: "M101 32L159 42Q184 66 184 102Q142 88 110 103Q132 66 101 32Z",
  },
};

// Map brightness through a shadow, two paint tones and a highlight.
// This keeps the wood grain, ink strokes and original sail markings intact.
const dyes = {
  lagoon: ["003439", "008d8f", "29ece3"],
  amethyst: ["2d0443", "8720ba", "d576ff"],
  midnight: ["021332", "073e91", "2988e4"],
  sunshine: ["a64900", "ffa900", "ffdf35"],
  flamingo: ["870644", "f32189", "ff81cb"],
  emerald: ["004b38", "00b38e", "46f2ce"],
};

let paintId = 0;
function finish(item: Product, path: string, source: string, drawing: number) {
  if (!Object.hasOwn(dyes, item.id)) return "";
  const tones = dyes[item.id as keyof typeof dyes];
  const colors = ["08030c", ...tones, "fffbe9"];
  const id = "paint" + paintId++;
  // The pirate canvases have very dark navy cloth. Lift those midtones,
  // and deepen the pale canvas on the fishing boat and cutter.
  const exponent =
    item.slot === "hull" ? 1 : drawing >= 20 ? 0.42 : drawing === 6 ? 0.66 : 2;
  const channels = ["R", "G", "B"]
    .map((channel, i) => {
      const values = colors.map(
        (color) => parseInt(color.slice(i * 2, i * 2 + 2), 16) / 255,
      );
      return `<feFunc${channel} type="table" tableValues="${values.join(" ")}"/>`;
    })
    .join("");
  return `<svg aria-hidden="true" class="finish" viewBox="0 0 300 200" data-fitting="${item.id}">
    <defs>
      <clipPath id="${id}-area"><path clip-rule="evenodd" d="${path}"/></clipPath>
      <filter id="${id}" color-interpolation-filters="sRGB">
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer>${["R", "G", "B"].map((c) => `<feFunc${c} type="gamma" amplitude="1" exponent="${exponent}" offset="0"/>`).join("")}</feComponentTransfer>
        <feComponentTransfer>${channels}</feComponentTransfer>
      </filter>
    </defs>
    <image href="${source}" width="300" height="200" clip-path="url(#${id}-area)" filter="url(#${id})"/>
  </svg>`;
}

/** Preview and equipped art follow the same mounts, including intermediate
 * drawings. A sail only appears after Skelly hoists her first one. */
export function livery(drawing: number, source: string, outfit: Outfit) {
  const rig = rigs[drawing];
  return goods
    .map((item) => {
      if (outfit[item.slot] !== item.id) return "";
      if (item.slot === "hull" || item.slot === "sail") {
        const path = rig[item.slot];
        return path ? finish(item, path, source, drawing) : "";
      }
      const [x, y, w] = rig[item.slot];
      return `<span class="attachment fitting" data-fitting="${item.id}" style="left:${x / 3}%;top:${y / 2}%;width:${w / 3}%">${merchandise(item)}</span>`;
    })
    .join("");
}
