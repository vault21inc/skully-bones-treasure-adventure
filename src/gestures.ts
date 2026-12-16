/** Keep taps and keyboard activation native. A hold chooses one operation for
 * the entire stroke, so crossing an existing X never toggles it by accident. */
export function bindSquare(
  cell: HTMLButtonElement,
  index: number,
  act: (index: number, dig: boolean) => void,
) {
  cell.dataset.index = String(index);
  let consumed = false;
  let touch = false;

  cell.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    touch = e.pointerType !== "mouse";
    if (e.button !== 0) return;
    consumed = false;
    cell.setPointerCapture(e.pointerId);
    const grid = cell.parentElement!;
    let x = e.clientX,
      y = e.clientY;
    let mode: string | undefined;
    let spacing = 1;
    const visited = new Set([index]);
    const timer = window.setTimeout(() => {
      consumed = true;
      if (!cell.isConnected || !cell.getClientRects().length) return;
      const state = cell.dataset.state;
      if (
        !grid.classList.contains("survey") &&
        (state === "empty" || state === "mark")
      ) {
        mode = state;
        spacing = Math.max(1, cell.getBoundingClientRect().width / 3);
      }
      act(index, false);
    }, 480);

    // A second finger can rest on the board before native zoom cancels the pointer.
    const cancel = (other: PointerEvent) => {
      if (other.pointerType !== "touch" || other.pointerId === e.pointerId)
        return;
      consumed = true;
      mode = undefined;
      clearTimeout(timer);
    };
    grid.addEventListener("pointerdown", cancel, true);
    const move = (event: PointerEvent) => {
      if (event.pointerId !== e.pointerId) return;
      const dx = event.clientX - x,
        dy = event.clientY - y;
      const distance = Math.hypot(dx, dy);
      if (!mode) {
        if (distance > 10) {
          consumed = true;
          clearTimeout(timer);
        }
        return;
      }
      // Sample between sparse events so quick swipes don't leave gaps.
      const steps = Math.ceil(distance / spacing);
      for (let n = 1; n <= steps; n++) {
        const target = document
          .elementFromPoint(x + (dx * n) / steps, y + (dy * n) / steps)
          ?.closest("button");
        if (target?.parentElement !== grid || target.dataset.state !== mode)
          continue;
        const i = Number(target.dataset.index);
        if (visited.has(i)) continue;
        visited.add(i);
        act(i, false);
      }
      x = event.clientX;
      y = event.clientY;
    };
    const end = (event: PointerEvent) => {
      if (event.pointerId !== e.pointerId) return;
      if (event.type === "pointerup") move(event);
      else consumed = true;
      clearTimeout(timer);
      grid.removeEventListener("pointerdown", cancel, true);
      cell.onpointermove =
        cell.onpointerup =
        cell.onpointercancel =
        cell.onlostpointercapture =
          null;
    };
    cell.onpointermove = move;
    cell.onpointerup = cell.onpointercancel = cell.onlostpointercapture = end;
  };
  cell.oncontextmenu = (e) => {
    e.preventDefault();
    if (touch) return;
    consumed = true;
    act(index, false);
  };
  cell.onclick = (e) => {
    if (!e.detail || !consumed) act(index, true);
  };
}
