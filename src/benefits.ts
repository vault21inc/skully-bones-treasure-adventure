/** Cosmetic only. The move and recovered hearts are saved before any effect runs. */
let clearTimer: number | undefined;
export function clearBenefits() {
  clearTimeout(clearTimer);
  document
    .querySelectorAll(".flyingHeart, #benefits")
    .forEach((node) => node.remove());
}
export function approveBenefits(
  cell: HTMLElement,
  heart: string,
  restored: number,
  quiet: boolean,
  delay: number,
) {
  const meter = document.getElementById("lives")!;
  const receipt = document.createElement("div");
  receipt.id = "benefits";
  receipt.setAttribute("aria-hidden", "true");
  receipt.innerHTML = "<span>HEALTH BENEFITS</span> <span>APPROVED</span>";
  receipt.style.animationDelay = delay + "ms";
  document.querySelector("#game section")!.append(receipt);
  clearTimer = window.setTimeout(clearBenefits, quiet ? 2800 : delay + 2900);
  if (quiet) return;

  const source = cell.getBoundingClientRect();
  // At full health send one celebratory heart, without implying extra lives.
  const targets = Array.from(meter.querySelectorAll(".full")).slice(
    -Math.max(1, restored),
  );
  targets.forEach((target, i) => {
    const end = target.getBoundingClientRect();
    const flying = document.createElement("span");
    flying.className = "flyingHeart";
    flying.setAttribute("aria-hidden", "true");
    flying.innerHTML = heart;
    const x = source.left + source.width / 2,
      y = source.top + source.height / 2;
    const dx = end.left + end.width / 2 - x,
      dy = end.top + end.height / 2 - y;
    Object.assign(flying.style, {
      left: x + "px",
      top: y + "px",
      width: end.width + "px",
      animationDelay: i * 140 + "ms",
    });
    flying.style.setProperty("--dx", dx + "px");
    flying.style.setProperty("--dy", dy + "px");
    flying.style.setProperty(
      "--bend",
      (dx < 0 ? 1 : -1) * (18 + i * 20) + "px",
    );
    flying.onanimationend = () => flying.remove();
    document.body.append(flying);
  });
}
