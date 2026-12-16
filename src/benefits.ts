/** Cosmetic only. The move and recovered hearts are saved before any effect runs. */
let clearTimer: number | undefined;
export function clearBenefits() {
  clearTimeout(clearTimer);
  document.getElementById("benefits")?.remove();
}
export function approveBenefits() {
  const receipt = document.createElement("div");
  receipt.id = "benefits";
  receipt.setAttribute("aria-hidden", "true");
  receipt.innerHTML = "<span>HEALTH BENEFITS</span> <span>APPROVED</span>";
  document.querySelector("#game section")!.append(receipt);
  clearTimer = window.setTimeout(clearBenefits, 2800);
}
