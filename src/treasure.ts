// Positions match the two banks of four hinges in locks.webp.
const chest = document.getElementById("chest")!;
chest.innerHTML =
  '<div class="coffer"><div class="lid"></div><div class="base"></div></div>';
const locks = [15, 22.7, 30.5, 38.2, 62.2, 70, 77.7, 85.4].map((left) => {
  const lock = document.createElement("i");
  lock.style.left = left + "%";
  chest.querySelector(".base")!.append(lock);
  return lock;
});

// The board is authoritative on restart, replay and reload.
export function updateChest(count: number, found: boolean) {
  if (chest.dataset.count === String(count)) return;
  chest.dataset.count = String(count);
  chest.setAttribute("aria-label", `Treasure chest, ${count} of 8 unlocked`);
  chest.classList.toggle("glowing", count >= 4);
  locks.forEach((lock, i) => {
    lock.hidden = i >= count;
    lock.classList.toggle("flip", found && i === count - 1);
  });
}

export const finds = [
  {
    title: "A dripping sock!",
    stamp: "WORTHLESS",
    alt: "Skelly beams as Clack pinches his nose, eyes squeezed shut.",
  },
  {
    title: "A golden toilet plunger!",
    stamp: "NOT DEDUCTIBLE",
    alt: "Skelly hoists her prize like a trophy. Clack gives her a long sideways look.",
  },
  {
    title: "A portrait of Skelly!",
    stamp: "PERSONAL EXPENSE",
    alt: "Skelly winks at her framed likeness. Clack covers his eyes with a claw.",
  },
];

export function reveal(level: number, celebrate: boolean, perfect: boolean) {
  const audit =
    celebrate && perfect
      ? '<div class="windfall" role="img" aria-label="Skelly polishes her gold tooth and bows while Clack hugs the gold until the tax bill arrives."><div class="bow"></div><div class="tax"></div></div>'
      : "";
  const opening = celebrate
    ? `<div class="opening" aria-hidden="true">${chest.innerHTML}</div>`
    : "";
  return `<div class="reveal"><img src="/find${level + 1}.webp" alt="${finds[level].alt}">${opening}${audit}</div>`;
}
