import { finds, relicFile } from "./collection.ts";
// Fit two banks of progress checks around the painted chest’s center badge.
const chest = document.getElementById("chest")!;
chest.innerHTML =
  '<div class="coffer"><div class="lid"></div><div class="base"></div></div>';
const hinges = [15, 22.7, 30.5, 38.2, 62.2, 70, 77.7, 85.4];
let locks: HTMLElement[] = [];
function buildLocks(total: number) {
  locks.forEach((lock) => lock.remove());
  locks = (
    total === 12
      ? [6, 12.5, 19, 25.5, 32, 38.5, 61.5, 68, 74.5, 81, 87.5, 94]
      : total === 10
        ? [7.3, ...hinges, 93.1]
        : hinges
  ).map((left) => {
    const lock = document.createElement("i");
    if (total === 12) lock.style.width = "5.6%";
    lock.style.left = left + "%";
    chest.querySelector(".base")!.append(lock);
    return lock;
  });
}

// The board is authoritative on restart, replay and reload.
export function updateChest(count: number, found: boolean, total: number) {
  if (locks.length !== total) buildLocks(total);
  else if (chest.dataset.count === String(count)) return;
  chest.dataset.count = String(count);
  chest.setAttribute(
    "aria-label",
    `Treasure chest, ${count} of ${total} unlocked`,
  );
  chest.classList.toggle("glowing", count >= total / 2);
  locks.forEach((lock, i) => {
    lock.hidden = i >= count;
    lock.classList.toggle("flip", found && i === count - 1);
  });
}

export function windfall() {
  return '<div class="windfall" role="img" aria-label="Skelly polishes her gold tooth and bows while Clack hugs the gold until the tax bill arrives."><div class="bow"></div><div class="tax"></div></div>';
}

export function reveal(
  level: number,
  celebrate: boolean,
  perfect: boolean,
  seal = "",
) {
  const audit = celebrate && perfect ? windfall() : "";
  const opening = celebrate
    ? `<div class="opening" aria-hidden="true">${chest.innerHTML}</div>`
    : "";
  const art = finds[level].art;
  const illustration = art
    ? `<img src="/find${art.number}.webp" alt="${art.alt}">`
    : `<img src="${relicFile(level + 1)}" alt="${finds[level].name}" class="discovery">`;
  return `<div class="reveal">${illustration}${opening}${audit}${seal}</div>`;
}
