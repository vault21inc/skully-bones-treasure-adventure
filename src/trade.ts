// IDs and the actual price paid survive catalogue reordering and price changes.
export const prices = {
  flag: 60,
  hull: 140,
  sail: 250,
  figurehead: 350,
} as const;
export type Slot = keyof typeof prices;

export const goods = [
  { id: "cutlasses", name: "Scarlet Cutlasses", slot: "flag", row: 0, col: 0 },
  { id: "anchor", name: "Admiral’s Anchor", slot: "flag", row: 0, col: 1 },
  { id: "skull", name: "Jolly Green Roger", slot: "flag", row: 0, col: 2 },
  { id: "lagoon", name: "Lagoon Lacquer", slot: "hull", row: 1, col: 0 },
  { id: "amethyst", name: "Royal Amethyst", slot: "hull", row: 1, col: 1 },
  { id: "midnight", name: "Midnight Blue", slot: "hull", row: 1, col: 2 },
  { id: "sunshine", name: "Sunshine Gold", slot: "sail", row: 2, col: 0 },
  { id: "flamingo", name: "Flying Flamingo", slot: "sail", row: 2, col: 1 },
  { id: "emerald", name: "Emerald Breeze", slot: "sail", row: 2, col: 2 },
  { id: "seahorse", name: "Blue Seahorse", slot: "figurehead", row: 3, col: 0 },
  {
    id: "duck",
    name: "Golden Rubber Duck",
    slot: "figurehead",
    row: 3,
    col: 1,
  },
  { id: "octopus", name: "Violet Octopus", slot: "figurehead", row: 3, col: 2 },
] as const;

export type Product = (typeof goods)[number];
export type Outfit = Partial<Record<Slot, Product["id"]>>;
export type Shop = {
  paid: Partial<Record<Product["id"], number>>;
  equipped: Outfit;
};

// Old guests have no shop record. A saved fitting requires a receipt for
// that particular slot. Free Museum rewards live outside this ledger.
export function restoreShop(saved?: Shop): Shop {
  const shop: Shop = { paid: {}, equipped: {} };
  for (const { id, slot } of goods) {
    const amount = saved?.paid?.[id];
    if (amount === undefined || !Number.isSafeInteger(amount) || amount < 0)
      continue;
    shop.paid[id] = amount;
    if (saved?.equipped?.[slot] === id) shop.equipped[slot] = id;
  }
  return shop;
}

export function balance(earned: number, shop: Shop) {
  return (
    earned - Object.values(shop.paid).reduce((sum, price) => sum + price, 0)
  );
}

// Only the confirmation step can create a receipt. Return a new record so
// a failed save never changes the guest's purse or equipped ship.
export function buy(
  shop: Shop,
  earned: number,
  item: Product,
): Shop | undefined {
  const price = prices[item.slot];
  if (Object.hasOwn(shop.paid, item.id) || balance(earned, shop) < price)
    return;
  return {
    paid: { ...shop.paid, [item.id]: price },
    equipped: { ...shop.equipped, [item.slot]: item.id },
  };
}

/** Selecting an equipped item restores just that slot's original artwork. */
export function toggleFitting(shop: Shop, item: Product): Shop | undefined {
  if (!Object.hasOwn(shop.paid, item.id)) return;
  const equipped = { ...shop.equipped };
  if (equipped[item.slot] === item.id) delete equipped[item.slot];
  else equipped[item.slot] = item.id;
  return { paid: shop.paid, equipped };
}
