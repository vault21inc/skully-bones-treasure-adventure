import "./beach.css";

/** Coordinates follow the 1672 × 941 lagoon painting. Decoration stays behind play. */
export function addBeach(host: HTMLElement) {
  const layer = document.createElement("div");
  layer.className = "beach";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `
    <div class="sea">
      <svg class="swell" viewBox="0 0 820 90" fill="none" stroke="white" stroke-linecap="round">
        <path opacity=".5" stroke-width="1.6" stroke-dasharray="13 3 5 2 1 6 30 9" d="M36 24 Q94 44 156 44 T298 52 Q420 64 509 51 T666 39 Q746 28 777 13"/>
        <path stroke-width="2.2" stroke-dasharray="25 4 8 4 1 3 28 6 8 14" d="M40 44 Q106 65 180 63 Q235 59 302 72 Q359 71 401 78 Q465 68 514 70 Q595 59 650 55 Q712 55 776 27"/>
      </svg>
      <div class="current"></div><div class="current"></div>
      <div class="sparkles"></div>
      <div class="gull"><div class="wings"><svg viewBox="0 0 40 16" fill="#fffcf0" stroke="#165678" stroke-width="1.65" stroke-linejoin="round">
        <path d="M20 12 Q11 -2 1 6 Q12 5 20 15Z"/>
        <path d="M20 12 Q29 -2 39 5 Q28 5 20 15Z"/>
      </svg></div></div>
    </div>
    <div class="frond"></div><div class="frond east"></div>`;
  const water = layer.querySelector(".sparkles")!;
  // Fixed clusters keep the light on the sea and off the rocks and wreck.
  for (const [x, y] of [
    [6, 43],
    [12, 37],
    [19, 43],
    [23, 36],
    [32, 40],
    [39, 35],
    [45, 40],
    [48, 45],
    [54, 38],
    [59, 32],
    [65, 46],
    [73, 42],
    [81, 36],
    [86, 44],
    [94, 41],
  ]) {
    const glint = document.createElement("i");
    if (x >= 39 && x <= 59) glint.className = "central";
    glint.style.left = x + "%";
    glint.style.top = y + "%";
    glint.style.animationDelay = -(x % 11) + "s";
    glint.style.animationDuration = 5 + (x % 4) + "s";
    water.append(glint);
  }
  host.prepend(layer);
}

/** Sample only the puzzle's slow, looping decoration at 12 fps. CSS still
 * defines each movement and its phase. Finite feedback runs at display speed.
 * Recollect on screen changes because hidden elements lose their animations. */
export function paceAmbience(
  game: HTMLElement,
  dialog: HTMLDialogElement,
  crew: { tick(now: number): void; reset(): void },
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let timer: number | undefined;
  function sync() {
    clearInterval(timer);
    crew.reset();
    if (
      game.hidden ||
      dialog.open ||
      reduced.matches ||
      document.body.matches(".resting, .quiet, .focus")
    )
      return;

    const loops = game
      .getAnimations({ subtree: true })
      .filter((a) => a.effect?.getTiming().iterations === Infinity)
      .map((animation) => {
        animation.pause();
        return { animation, offset: Number(animation.currentTime) };
      });
    if (!loops.length) return;
    const start = performance.now();
    timer = window.setInterval(() => {
      const now = performance.now();
      crew.tick(now);
      const elapsed = now - start;
      for (const { animation, offset } of loops)
        animation.currentTime = offset + elapsed;
    }, 1000 / 12);
  }
  const observer = new MutationObserver(sync);
  observer.observe(game, { attributeFilter: ["hidden", "data-chapter"] });
  observer.observe(dialog, { attributeFilter: ["open"] });
  observer.observe(document.body, { attributeFilter: ["class"] });
  reduced.addEventListener("change", sync);
  // Crossing this breakpoint recreates the central glints in beach.css.
  matchMedia(
    "(11/10 < aspect-ratio <= 2/1) and (max-width: 3200px)",
  ).addEventListener("change", sync);
  sync();
}
