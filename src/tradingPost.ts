import { collection } from "./collection.ts";
import { coin } from "./coin.ts";
import { merchandise } from "./livery.ts";
import { vessel } from "./ship.ts";
import {
  balance,
  buy,
  goods,
  prices,
  toggleFitting,
  type Product,
  type Shop,
  type Slot,
} from "./trade.ts";
import "./tradingPost.css";

// Keep SVG gradient IDs clear of the board's 144 possible cells.
const purseCoin = coin(144);
const priceCoin = coin(145);

type Guest = { best: number[]; decorations: number[]; shop: Shop };
type Show = (title: string, page: string, back: () => void) => void;
const labels: Record<Slot, string> = {
  flag: "Flags",
  hull: "Hulls",
  sail: "Sails",
  figurehead: "Figureheads",
};

/** Selection and preview belong only to this visit. A confirmed purchase
 * or a free equipment change is the only way to update the campaign. */
export function tradingPost(
  guest: Guest,
  show: Show,
  commit: (shop: Shop) => boolean,
  back: () => void,
) {
  const host = document.getElementById("panel")!;
  const fleet = collection(guest.best);
  const duck = goods.find((item) => item.id === "duck")!;
  let selected: Product = duck;
  let preview = false;
  const focus = (selector: string) =>
    host
      .querySelector<HTMLButtonElement>(selector)
      ?.focus({ preventScroll: true });

  function header() {
    const coins = balance(fleet.earned, guest.shop);
    return `<span class="wallet" role="img" aria-label="${coins} coins available">${purseCoin}${coins}</span>`;
  }

  function view() {
    const { slot, id } = selected;
    const outfit = { ...guest.shop.equipped, [slot]: id };
    const sample = slot === "sail" && fleet.seals < 6;
    const model = sample ? collection(Array(6).fill(1)) : fleet;
    return `<div class="tryOn">${vessel(model, guest.decorations, -1, outfit)}
       <span>${sample ? "Sample raft · Appears after Map 06" : guest.shop.equipped[slot] === id ? "Equipped" : "Preview"}</span></div>`;
  }

  function render(target = ".portBack", message = "") {
    const shop = guest.shop;
    const { slot, id, name } = selected;
    const price = prices[slot];
    const owned = Object.hasOwn(shop.paid, id);
    const worn = shop.equipped[slot] === id;
    const need = price - balance(fleet.earned, shop);
    const early = slot === "sail" && fleet.seals < 6;
    const tabs = (Object.keys(labels) as Slot[])
      .map(
        (key) =>
          `<button data-slot="${key}" aria-pressed="${slot === key}">${labels[key]}</button>`,
      )
      .join("");
    const cards = goods
      .filter((item) => item.slot === slot)
      .map((item) => {
        const state =
          shop.equipped[slot] === item.id
            ? "✓ Equipped"
            : Object.hasOwn(shop.paid, item.id)
              ? "Owned"
              : price + " coins";
        return `<button data-item="${item.id}" aria-label="${item.name}, ${state}" aria-pressed="${id === item.id}">${merchandise(item)}<small>${state}</small></button>`;
      })
      .join("");
    const status =
      message ||
      (early
        ? "Sails appear after Map 06."
        : `Lifetime earnings · ${fleet.earned} coins`);
    const action = worn
      ? "Use original " + slot
      : owned
        ? "Equip for free"
        : need > 0
          ? `Need ${need} more ${need === 1 ? "coin" : "coins"}`
          : `Buy & equip · ${priceCoin} ${price}`;
    show(
      "Trading Post",
      `<div class="market">
      ${header()}
      ${preview ? view() : `<div class="counter">${merchandise(selected)}</div>`}
      <div class="shopControls">
        <div class="categories" role="group" aria-label="Ship fittings">${tabs}</div>
        <div class="stock" role="group" aria-label="${labels[slot]}">${cards}</div>
        <div aria-live="polite" class="product"><h3>${name}</h3><small>${status}</small></div>
        <button id="tryOn" aria-pressed="${preview}">${preview ? "Back to counter" : "Preview on ship"}</button>
        <button id="trade" ${!owned && need <= 0 ? `aria-label="Buy &amp; equip for ${price} coins"` : ""} ${!owned && need > 0 ? "disabled" : ""}>${action}</button>
      </div></div>`,
      back,
    );

    for (const tab of host.querySelectorAll<HTMLButtonElement>("[data-slot]")) {
      tab.onclick = () => {
        const key = tab.dataset.slot as Slot;
        if (key === selected.slot) return;
        const options = goods.filter((item) => item.slot === key);
        selected =
          options.find((item) => item.id === shop.equipped[key]) ??
          (key === "figurehead" ? duck : options[0]);
        render(`[data-slot="${key}"]`);
      };
    }
    for (const card of host.querySelectorAll<HTMLButtonElement>(
      "[data-item]",
    )) {
      card.onclick = () => {
        selected = goods.find((item) => item.id === card.dataset.item)!;
        render(`[data-item="${selected.id}"]`);
      };
    }
    host.querySelector<HTMLButtonElement>("#tryOn")!.onclick = () => {
      preview = !preview;
      render("#tryOn");
    };
    host.querySelector<HTMLButtonElement>("#trade")!.onclick = () => {
      if (!owned) {
        confirmPurchase();
        return;
      }
      apply(
        toggleFitting(guest.shop, selected),
        worn ? "Original " + slot + " restored" : "Equipped",
      );
    };
    focus(target);
  }

  function apply(next: Shop | undefined, notice: string) {
    if (!next) {
      render();
      return;
    }
    if (!commit(next)) {
      render("#trade", "Couldn’t save. No changes made.");
      return;
    }
    preview = next.equipped[selected.slot] === selected.id;
    render(
      `[data-item="${selected.id}"]`,
      selected.slot === "sail" && fleet.seals < 6
        ? "Ready to hoist after Map 06."
        : notice,
    );
  }

  function confirmPurchase() {
    const item = selected;
    const before = balance(fleet.earned, guest.shop);
    const cost = prices[item.slot];
    const cancel = () => {
      preview = false;
      render("#trade");
    };
    show(
      "Trading Post",
      `<div class="market confirming">
      ${header()}
      ${view()}
      <div class="shopControls">
        <div class="receipt">
          <small>Clack’s purchase order</small>
          <h3>${item.name}</h3>
          <dl><dt>Available</dt><dd>${before} coins</dd>
          <dt>Price</dt><dd>−${cost} coins</dd>
          <dt>After purchase</dt><dd>${before - cost} coins</dd></dl>
          <small>Keep forever. Switch for free.</small>
        </div>
        <button id="confirmTrade">Confirm · ${cost} coins</button>
        <button id="cancelTrade">Cancel</button>
      </div></div>`,
      cancel,
    );
    const confirm = host.querySelector<HTMLButtonElement>("#confirmTrade")!;
    confirm.onclick = () => {
      confirm.disabled = true;
      apply(buy(guest.shop, fleet.earned, item), "Purchased and equipped");
    };
    host.querySelector<HTMLButtonElement>("#cancelTrade")!.onclick = cancel;
    focus("#cancelTrade");
  }
  render();
}
