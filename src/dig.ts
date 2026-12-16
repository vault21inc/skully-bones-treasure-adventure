import "./dig.css";
import { coastline } from "./islands.ts";
import type { play } from "./game.ts";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

/** Attach one-shot feedback only to a player's new move. Saved maps, undo,
 * locked squares and tutorial replays never retrigger a discovery. */
export function showMove(
  cell: HTMLElement,
  result: ReturnType<typeof play>,
  regions: number[],
  i: number,
) {
  if (reduced.matches || document.body.classList.contains("quiet")) return;
  const icon = cell.querySelector<SVGSVGElement | HTMLElement>("svg, .pencil");
  if (!icon || (result !== "found" && result !== "miss" && result !== "marked"))
    return;
  icon.classList.add("fresh-dig");
  icon.onanimationend = icon.onanimationcancel = (event) => {
    // Both arms of the beach X animate. Let the second one finish.
    if (
      event.animationName === "pencil-line" &&
      event.target === icon.firstElementChild
    )
      return;
    icon.classList.remove("fresh-dig");
    icon.onanimationend = icon.onanimationcancel = null;
  };

  if (result !== "found" || document.body.classList.contains("contrast"))
    return;
  const grid = cell.parentElement!;
  grid.querySelector(".gold-coast")?.remove();
  // Limit the temporary painted surface to the island's bounding rectangle.
  const side = Math.sqrt(regions.length);
  const squares = regions.flatMap((r, j) => (r === regions[i] ? [j] : []));
  const columns = squares.map((j) => j % side);
  const left = Math.min(...columns);
  const top = Math.floor(squares[0] / side);
  const width = Math.max(...columns) - left + 1;
  const height = Math.floor(squares[squares.length - 1] / side) - top + 1;
  const inset = grid.id === "board" ? 1 : 0;
  const unit = (100 - 2 * inset) / side;

  const shore = document.createElement("span");
  shore.className = "gold-coast";
  shore.setAttribute("aria-hidden", "true");
  shore.style.left = inset + left * unit + "%";
  shore.style.top = inset + top * unit + "%";
  shore.style.width = width * unit + "%";
  shore.style.height = height * unit + "%";
  const path = coastline(regions, regions[i]);
  const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left * 100} ${top * 100} ${width * 100} ${height * 100}" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="#ffbf00" stroke-width="15"/><path d="${path}" fill="none" stroke="#fffad4" stroke-width="6"/></svg>`;
  shore.style.backgroundImage =
    'url("data:image/svg+xml,' + encodeURIComponent(art) + '")';
  shore.onanimationend = shore.onanimationcancel = () => shore.remove();
  grid.append(shore);
}
