import { mapIds, coins } from "./game.ts";

// Seal ownership comes from the campaign record, independent of a layout revision.
export const sets = [
  ["Questionable Hygiene", "Soap bubble pennant"],
  ["Vanity Fair", "Gilded mirror"],
  ["Galley Rejects", "Cherry red galley door"],
  ["Office Supplies", "Certified flag"],
  ["Lost at Sea", "Moonlit nameplate"],
  ["The Misplaced Mail", "Express delivery pennant"],
  ["Parcel Patrol", "Winged seal"],
  ["The Night Shift", "Sunburst badge"],
  ["Last Call", "Twilight pennant"],
  ["Homeward Bound", "North Star"],
] as const;

type Entry = {
  set: number;
  name: string;
  stamp: string;
  use: string;
  note: string;
  rarity: "Common" | "Rare" | "Legendary";
  art?: { number: number; alt: string };
};

function find(
  set: number,
  name: string,
  stamp: string,
  use: string,
  note: string,
  rarity: Entry["rarity"] = "Common",
  art?: Entry["art"],
): Entry {
  return { set, name, stamp, use, note, rarity, art };
}

const catalogue: Record<string, Entry> = {
  level_0001: find(
    0,
    "Dripping sock",
    "WORTHLESS",
    "The sock plugs the leak. Clack’s ledger stays dry.",
    "He still won’t touch it.",
    "Common",
    {
      number: 1,
      alt: "Skelly grimaces at the striped sock. Clack pinches his nose.",
    },
  ),
  level_0002: find(
    0,
    "Golden toilet plunger",
    "NOT DEDUCTIBLE",
    "Skelly fits the plunger to the stern. Now we can steer!",
    "I call it the royal rudder.",
    "Rare",
    {
      number: 2,
      alt: "Skelly pumps her fist as a golden plunger rises from the chest.",
    },
  ),
  level_0003: find(
    1,
    "Portrait of Skelly",
    "PERSONAL EXPENSE",
    "It hangs over Clack’s desk on the raft.",
    "Now I supervise him.",
    "Rare",
    {
      number: 3,
      alt: "Skelly winks at her framed likeness. Clack covers his eyes.",
    },
  ),
  level_0004: find(
    2,
    "Enormous wooden spoon",
    "TOO BIG FOR SOUP",
    "Skelly rows the raft with it.",
    "One scoop gets us halfway to shore.",
  ),
  level_0005: find(
    3,
    "Giant wooden ruler",
    "OUT OF SCALE",
    "Skelly stands it upright as a mast.",
    "Clack measured it twice. With itself.",
  ),
  level_0006: find(
    4,
    "Polka-dot underwear",
    "LOST PROPERTY",
    "Skelly hoists it as the raft’s first sail.",
    "Clack insists we sail downwind.",
  ),
  level_0007: find(
    0,
    "Giant toothbrush",
    "NOT MY SIZE",
    "It scrubs the underside of the hull as we sail.",
    "Clack says we have to floss between the planks.",
  ),
  level_0008: find(
    1,
    "Cracked mirror",
    "HALF PRICE",
    "A flash of sunlight signals the shore.",
    "Someone blinked back.",
  ),
  level_0009: find(
    2,
    "Tin saucepan",
    "DENTED",
    "It rings the dinner bell.",
    "Once for soup. Twice for rescue.",
  ),
  level_0010: find(
    4,
    "Firefly lantern",
    "NO BATTERIES",
    "It lights the new fishing boat at dusk.",
    "The crew sleeps in shifts.",
    "Rare",
  ),
  level_0011: find(
    3,
    "Bottomless inkwell",
    "SPILL RISK",
    "Skelly paints a grinning skull on the sail.",
    "Clack wanted a pie chart.",
  ),
  level_0012: find(
    0,
    "Barnacle soap",
    "TOO ROUGH",
    "It scrubs the hull clean, apart from one little barnacle.",
    "I saved one. His name is Bert.",
  ),
  level_0013: find(
    1,
    "Feather boa",
    "SHEDDING",
    "It flies from the mast to show which way the wind blows.",
    "Clack can tell by the feathers in his soup.",
  ),
  level_0014: find(
    2,
    "Pickle barrel",
    "SOUR ASSET",
    "Our spare rope stays dry inside.",
    "It smells like lunch.",
  ),
  level_0015: find(
    4,
    "One-legged compass",
    "UNBALANCED",
    "It points to the nearest bakery.",
    "North can wait.",
    "Rare",
  ),
  level_0016: find(
    3,
    "Enormous iron paperweight",
    "HEAVY LIABILITY",
    "Skelly hangs it from a chain. We have an anchor!",
    "It holds the whole boat down. Imagine what it does to paper.",
  ),
  level_0017: find(
    0,
    "Squeaky sponge",
    "TOO LOUD",
    "It warns us when a leak returns.",
    "Heard it three islands away.",
    "Rare",
  ),
  level_0018: find(
    1,
    "Pearl comb",
    "NO HAIR",
    "It untangles the fishing nets.",
    "The fish look lovely.",
  ),
  level_0019: find(
    2,
    "Whistling kettle",
    "STEAM DAMAGE",
    "It calls the crew through fog.",
    "And six very hungry gulls.",
    "Rare",
  ),
  level_0020: find(
    3,
    "Giant paperclip",
    "OVERSIZED",
    "Skelly bends it into a grappling hook for boarding.",
    "Clack filed it under attachments.",
  ),
  level_0021: find(
    4,
    "Tangled spy rope",
    "KNOT COVERED",
    "The pickle barrel becomes our crow’s nest. We climb the knots to reach it.",
    "I can see lunch from here.",
  ),
  level_0022: find(
    1,
    "Ornate silver belt buckle",
    "BELT MISSING",
    "It frames the window of the captain’s cabin.",
    "Clack calls it a waist of money.",
    "Rare",
  ),
  level_0023: find(
    2,
    "Giant golden biscuit",
    "INEDIBLE",
    "Skelly mounts it at the helm to steer the plunger rudder.",
    "See that missing bite? That’s how I know which way is up.",
    "Rare",
  ),
  level_0024: find(
    3,
    "Transfer form",
    "PENDING",
    "Clack lays his ticket back to the office on his desk and makes the first fold.",
    "He left the destination blank.",
    "Rare",
  ),
  level_0025: find(
    4,
    "Paper ship",
    "APPROVED",
    "Clack folds his transfer form into a ship and stays aboard. It sits above his desk.",
    "I saved him the best desk.",
    "Legendary",
    {
      number: 25,
      alt: "Captain Skelly smiles as Clack shows her the paper ship he folded from his transfer form.",
    },
  ),
  level_0026: find(
    5,
    "Sack of bills",
    "OVERDUE",
    "Clack empties the sack and lines the broken mailbox with it.",
    "One bill was for opening the sack.",
  ),
  level_0027: find(
    5,
    "Bent nail",
    "REUSABLE",
    "Skelly straightens the nail and pins the mailbox to the rail.",
    "Only bent it twice more.",
  ),
  level_0028: find(
    5,
    "Brass hinge",
    "SQUEAKY",
    "The hinge goes on the mailbox. Now we just need a door.",
    "I can hear the post coming.",
    "Rare",
  ),
  level_0029: find(
    5,
    "Jam tin lid",
    "FIRST CLASS",
    "The lid fits the hinge. The mail stays dry and smells of strawberries.",
    "Clack licked the wrong side.",
  ),
  level_0030: find(
    5,
    "Red mailbox",
    "IN SERVICE",
    "Skelly raises the little flag on the repaired mailbox. Clack posts all five bills back to the Guild.",
    "Return to sender!",
    "Legendary",
  ),
  level_0031: find(
    6,
    "Squeaky pulley",
    "LOUD",
    "Skelly bolts the pulley to the rail. Clack oils it with salad dressing.",
    "Now it squeaks in tune!",
  ),
  level_0032: find(
    6,
    "Endless rope",
    "UNTANGLED",
    "Skelly threads the rope through the pulley. Clack measures it twice.",
    "Still going…",
    "Rare",
  ),
  level_0033: find(
    6,
    "Brass cargo hook",
    "POINTY",
    "Skelly ties the hook to the rope and fishes Clack’s hat out of the surf.",
    "First catch!",
  ),
  level_0034: find(
    6,
    "Mystery parcel",
    "HEAVY",
    "Skelly hooks a parcel on the dock. It takes both claws to lift it an inch.",
    "Is there a boat in there?",
    "Rare",
  ),
  level_0035: find(
    6,
    "Parcel crane",
    "UP AND AWAY",
    "Skelly rigs the boom and swings the parcel aboard. Inside is a tiny model of their new crane.",
    "It came with its own spare!",
    "Legendary",
  ),
  level_0036: find(
    7,
    "Thick bottle bottom",
    "MAGNIFIED",
    "Skelly fits the glass into a signal lamp to focus the beam.",
    "Clack’s tiny print is HUGE!",
  ),
  level_0037: find(
    7,
    "Frayed shoelace",
    "UNTIED",
    "Skelly threads the lace through the lamp as a wick.",
    "One boot will have to walk slowly.",
  ),
  level_0038: find(
    7,
    "Sardine oil",
    "PUNGENT",
    "Clack fills the lamp. Three hungry gulls sign up for the night shift.",
    "We have a crew!",
  ),
  level_0039: find(
    7,
    "Soup ladle",
    "POLISHED",
    "Skelly mounts the shiny bowl behind the wick to reflect light out to sea.",
    "Soup will have to wait.",
    "Rare",
  ),
  level_0040: find(
    7,
    "Mail beacon",
    "ON AIR",
    "Skelly lights the beacon. The mail boats follow its beam and the gulls follow their noses.",
    "First delivery at dusk!",
    "Legendary",
  ),
  level_0041: find(
    8,
    "Bent coat hanger",
    "STRAIGHTENED",
    "Skelly bends the hanger into a bracket for the mail bell.",
    "It was straight for a whole minute.",
  ),
  level_0042: find(
    8,
    "Cracked teacup",
    "RESONANT",
    "Clack hangs the cup upside down on the bracket.",
    "Tea time is officially over.",
  ),
  level_0043: find(
    8,
    "Stray marble",
    "ROUND",
    "Skelly ties the marble inside the cup as a clapper.",
    "Found my last marble!",
  ),
  level_0044: find(
    8,
    "Curtain tassel",
    "PULL HERE",
    "Skelly threads the tassel through the bracket so Clack can reach it.",
    "He says the deck is too low.",
    "Rare",
  ),
  level_0045: find(
    8,
    "Dusk bell",
    "LAST CALL",
    "Clack rings the bell for the last mail boat. Every gull in the harbor turns up for tea.",
    "Who sent the invitations?",
    "Legendary",
  ),
  level_0046: find(
    9,
    "Tin lid",
    "SEAWORTHY",
    "Skelly bolts the lid to the rail as a compass base.",
    "Still smells like sardines.",
  ),
  level_0047: find(
    9,
    "Fridge magnet",
    "ATTRACTIVE",
    "Clack strokes a needle with the magnet to make it point north.",
    "The fridge misses me.",
  ),
  level_0048: find(
    9,
    "Bottle cork",
    "AFLOAT",
    "Skelly floats the needle on a slice of cork in the lid.",
    "No swimming lessons needed.",
  ),
  level_0049: find(
    9,
    "Jam jar",
    "WEATHERPROOF",
    "Clack fits the glass over the needle to keep the spray out.",
    "And the jam in.",
    "Rare",
  ),
  level_0050: find(
    9,
    "Homeward compass",
    "DELIVERED",
    "The compass guides the last mail boat home. The missing letter was addressed to Clack.",
    "A bill for five stamps!",
    "Legendary",
  ),
};

export function relicFile(key: number | string) {
  return (
    "/finds/" +
    key +
    (/^set[5-9]$/.test(String(key)) || Number(key) > 25 ? ".svg" : ".webp")
  );
}

export const finds = mapIds.map((id) => {
  if (!Object.hasOwn(catalogue, id))
    throw new Error("Missing treasure for " + id);
  return catalogue[id];
});

export const hulls = [
  { seals: 0, name: "Shipwreck" },
  { seals: 1, name: "Patched wreck" },
  { seals: 3, name: "Makeshift raft" },
  { seals: 5, name: "Sailing raft" },
  { seals: 10, name: "Fishing boat" },
  { seals: 15, name: "Coastal cutter" },
  { seals: 20, name: "Small pirate ship" },
  { seals: 25, name: "Captain’s sloop" },
] as const;

/** Hulls and set rewards follow the campaign record independently of Guild
 * rank. Restoring an older guest or improving a replay needs no extra credit. */
export function collection(best: number[]) {
  const owned = finds.map((_, i) => best[i] > 0);
  const seals = owned.filter(Boolean).length;
  const stage = hulls.reduce<number>(
    (current, hull, i) => (seals >= hull.seals ? i : current),
    0,
  );
  const counts = sets.map(
    (_, set) => finds.filter((f, i) => f.set === set && owned[i]).length,
  );
  const { name: hull, seals: base } = hulls[stage];
  // Some repairs change the silhouette between major upgrades.
  const drawing =
    [6, 11, 21].find((n) => n > base && n <= seals && owned[n - 1]) ?? base;
  return {
    owned,
    seals,
    stage,
    hull,
    drawing,
    counts,
    next: stage + 1 < hulls.length ? hulls[stage + 1] : undefined,
    completed: counts.map((count) => count === 5),
    earned: best.reduce((n, s) => n + coins[s], 0),
  };
}

export type Fleet = ReturnType<typeof collection>;

/** A repair can change jobs. Keep the Museum's original discovery intact. */
export function repairText(fleet: Fleet, i: number) {
  if (i === 0)
    return [
      finds[0].use,
      finds[0].use,
      "The sock plugs the leak. Twine holds it tight.",
      "Wooden strips hold the sock flat against the raft.",
      "An iron frame keeps every stitch in place.",
      "A bronze ring frames the stripes beside Bert.",
      "The sock stays dry behind sealed glass.",
      "Clack · “That sock has a better view than I do.”",
    ][fleet.stage];
  if (i === 5 && fleet.seals >= 10)
    return "The first sail lives on as a polka-dot patch.";
  if (i === 13 && fleet.owned[20])
    return "Our pickle barrel is the crow’s nest. Climb the knotted rope for a look!";
  if (i === 23 && fleet.owned[24])
    return "Clack folded the form into a paper ship. He’s staying!";
  return finds[i].use;
}
