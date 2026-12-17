import { tradingPost } from "./tradingPost.ts";
import type { Shop } from "./trade.ts";
import {
  collection,
  relicFile,
  finds,
  hulls,
  repairText,
  sets,
} from "./collection.ts";
import { inspectAt, sockDetail, vessel } from "./ship.ts";
import "./port.css";

function item(i: number) {
  return `<img alt="" class="relic" src="${relicFile(i + 1)}">`;
}

type Guest = {
  best: number[];
  shipName: string;
  decorations: number[];
  shop: Shop;
};

type Back = () => void;
type Panel = (
  title: string,
  content: string,
  actions: Record<string, Back>,
) => void;

/** Port views reuse the game's modal, keeping a paused board and its calling screen intact. */
export function port(
  guest: Guest,
  panel: Panel,
  changed: (shop?: Shop) => boolean,
) {
  const { best } = guest;
  const host = document.getElementById("panel")!;
  function show(title: string, content: string, back: Back) {
    panel(title, `<div class="port">${content}</div>`, { Back: back });
    const button = host.querySelector<HTMLButtonElement>(":scope > button")!;
    button.className = "portBack";
    button.focus({ preventScroll: true });
  }
  function museum(back: Back, selected = 0) {
    const fleet = collection(best);
    const find = finds[selected];
    const set = find.set;
    const tabs = `<button data-step="-1" aria-label="Previous collection">‹</button>
    <div aria-live="polite">${sets[set][0]}<small>${fleet.counts[set]} / 5 collected</small></div>
    <button data-step="1" aria-label="Next collection">›</button>`;
    const entries = finds
      .map((f, i) =>
        f.set !== set
          ? ""
          : `<button data-entry="${i}" aria-pressed="${selected === i}" aria-label="Map ${i + 1}, ${fleet.owned[i] ? f.name : "undiscovered"}" class="${fleet.owned[i] ? "" : "unknown"}">${item(i)}<small>${String(i + 1).padStart(2, "0")}</small></button>`,
      )
      .join("");
    const owned = fleet.owned[selected];
    const page = owned
      ? `<div class="appraised"><div class="displayItem">${item(selected)}</div><span class="appraiser" aria-hidden="true" style="background-position:${selected === 0 ? "0% 0%" : selected === 1 ? "25% 20%" : "50% 20%"}"></span></div><h3>${find.name}</h3>
   <small>Map ${String(selected + 1).padStart(2, "0")} · ${find.rarity}</small>
   <div class="stamp">Clack · ${find.stamp}</div>
   <p>${find.use}</p><p class="note">Skelly · “${find.note}”</p>
   <button id="viewShip">View on ship</button>`
      : `<div class="displayItem unknown">${item(selected)}</div><h3>Undiscovered</h3><p>Open the chest on Map ${String(selected + 1).padStart(2, "0")} to add this find.</p>`;
    const reward = sets[set][1];
    const equipped = guest.decorations.includes(set);
    const prize = fleet.completed[set]
      ? `<button id="decoration" aria-pressed="${equipped}"><img src="${relicFile("set" + set)}" alt="">${equipped ? "Remove" : "Equip"} ${reward}</button>`
      : `<small>Collect all five for the ${reward.toLowerCase()}.</small>`;
    show(
      "Treasure Museum",
      `<div class="shelves">${tabs}</div>
   <div class="bookPage"><div class="entries">${entries}</div><div aria-live="polite">${page}</div></div>
   <div class="setPrize">${prize}</div><small>${fleet.seals} / ${finds.length} finds · ${fleet.earned} coins earned</small>`,
      back,
    );
    function turn(i: number, selector: string) {
      museum(back, i);
      host
        .querySelector<HTMLButtonElement>(selector)
        ?.focus({ preventScroll: true });
    }
    for (const button of host.querySelectorAll<HTMLButtonElement>(
      "[data-step]",
    )) {
      button.onclick = () => {
        const step = Number(button.dataset.step);
        const target = (set + step + sets.length) % sets.length;
        turn(
          finds.findIndex((f) => f.set === target),
          `[data-step="${step}"]`,
        );
      };
    }
    for (const button of host.querySelectorAll<HTMLButtonElement>(
      "[data-entry]",
    )) {
      button.onclick = () => {
        const i = Number(button.dataset.entry);
        turn(i, `[data-entry="${i}"]`);
      };
    }
    const equip = host.querySelector<HTMLButtonElement>("#decoration");
    if (equip)
      equip.onclick = () => {
        guest.decorations = equipped
          ? guest.decorations.filter((i) => i !== set)
          : [...guest.decorations, set];
        changed();
        turn(selected, "#decoration");
      };
    const view = host.querySelector<HTMLButtonElement>("#viewShip");
    if (view)
      view.onclick = () => ship(() => turn(selected, "#viewShip"), selected);
  }
  function centerRails() {
    for (const node of host.querySelectorAll<HTMLElement>(
      '.fleet [aria-current], [data-repair][aria-pressed="true"]',
    )) {
      const list = node.parentElement!;
      list.scrollLeft =
        node.offsetLeft + (node.offsetWidth - list.clientWidth) / 2;
    }
  }
  window.addEventListener("resize", centerRails);
  function ship(back: Back, selected = -1) {
    const fleet = collection(best);
    const captain = !fleet.next;
    const progress = fleet.next
      ? `Next · ${fleet.next.name} · ${fleet.seals} / ${fleet.next.seals} seals`
      : `Captain · ${fleet.seals} seals`;
    const strip = hulls
      .map(
        ({ name, seals }, i) =>
          `<span class="${i > fleet.stage ? "future" : ""}" ${i === fleet.stage ? 'aria-current="step"' : ""}>
        <span class="miniHull" style="background-position:${((i % 4) * 100) / 3}% ${i < 4 ? 0 : 100}%"></span>
        <small>${seals} · ${name}</small>
       </span>`,
      )
      .join("");
    const rail = finds
      .map((find, i) =>
        fleet.owned[i]
          ? `<button data-repair="${i}" aria-label="Inspect ${find.name}" aria-pressed="${selected === i}">${item(i)}</button>`
          : "",
      )
      .join("");
    const facts =
      selected >= 0
        ? `<strong>${finds[selected].name}</strong><p>${repairText(fleet, selected)}</p>`
        : rail
          ? "Tap the ship or choose a find to inspect it."
          : "Open your first chest to patch this wreck.";
    show(
      "My Ship",
      `<div class="shipyard">${vessel(fleet, guest.decorations, selected, guest.shop.equipped)}</div>
       <div class="shipInfo">
       <h3 id="hullName"></h3><small>${progress}</small>
       <div class="fleet" tabindex="0" role="group" aria-label="Ship milestones">${strip}</div>
       ${rail ? `<div class="entries repairs" role="group" aria-label="Finds aboard">${rail}</div>` : ""}
       <div class="bookPage" aria-live="polite">${selected === 0 ? sockDetail(fleet) : ""}<div>${facts}</div></div>
       <div class="outfitActions"><button id="customize">Trading Post</button>
       ${captain ? `<button id="nameShip">${guest.shipName ? "Rename" : "Name"} your ship</button>` : ""}</div>
       </div>`,
      back,
    );
    host.querySelector("#hullName")!.textContent =
      captain && guest.shipName ? guest.shipName : fleet.hull;
    centerRails();
    function inspect(i: number) {
      if (i < 0) return;
      ship(back, i);
      host
        .querySelector<HTMLButtonElement>(`[data-repair="${i}"]`)!
        .focus({ preventScroll: true });
    }
    for (const button of host.querySelectorAll<HTMLButtonElement>(
      "[data-repair]",
    ))
      button.onclick = () => inspect(Number(button.dataset.repair));
    const model = host.querySelector<HTMLElement>(".model")!;
    model.onclick = (e) => {
      const box = model.getBoundingClientRect();
      inspect(
        inspectAt(
          fleet,
          (300 * (e.clientX - box.left)) / box.width,
          (200 * (e.clientY - box.top)) / box.height,
        ),
      );
    };
    host.querySelector<HTMLButtonElement>("#customize")!.onclick = () =>
      shop(() => {
        ship(back, selected);
        host
          .querySelector<HTMLButtonElement>("#customize")!
          .focus({ preventScroll: true });
      });
    const name = host.querySelector<HTMLButtonElement>("#nameShip");
    if (name)
      name.onclick = () => {
        const done = () => ship(back, selected);
        show(
          "Name your ship",
          `<form class="christen">
        <img src="/find25.webp" alt="" class="ceremony">
        <label for="shipName">Clack · “One last form, Captain. What’s her name?”</label>
        <input id="shipName" maxlength="22" autocomplete="off" required pattern=".*\\S.*" />
        <button>Save name</button></form>`,
          done,
        );
        const input = host.querySelector<HTMLInputElement>("#shipName")!;
        input.value = guest.shipName;
        input.focus();
        input.select();
        host.querySelector("form")!.onsubmit = (e) => {
          e.preventDefault();
          if (!input.value.trim()) return;
          guest.shipName = input.value.trim();
          changed();
          done();
        };
      };
  }
  function shop(back: Back) {
    tradingPost(guest, show, changed, back);
  }
  return { museum, ship, shop };
}
