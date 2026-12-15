/** Native clicks handle fast taps and accessible button activation. A hold consumes
 * its follow-up click, even when removing a note leaves an empty square. */
export function bindSquare(
  cell: HTMLButtonElement,
  act: (dig: boolean) => void,
) {
  let timer: number | undefined;
  let consumed = false;
  let touch = false;
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  cell.onpointerdown = (e) => {
    stop();
    touch = e.pointerType !== "mouse" && e.button === 0;
    consumed = !e.isPrimary;
    if (!touch || consumed) return;
    const { clientX: x, clientY: y } = e;
    cell.onpointermove = (move) => {
      if (
        move.pointerId === e.pointerId &&
        Math.hypot(move.clientX - x, move.clientY - y) > 10
      ) {
        consumed = true;
        stop();
      }
    };
    timer = window.setTimeout(() => {
      consumed = true;
      if (cell.isConnected && cell.getClientRects().length) act(false);
    }, 480);
  };
  cell.onpointerup = () => {
    stop();
    cell.onpointermove = null;
  };
  cell.onpointercancel = () => {
    stop();
    consumed = true;
    cell.onpointermove = null;
  };
  cell.oncontextmenu = (e) => {
    e.preventDefault();
    // Mobile browsers may send a context menu as well as the hold timer.
    if (touch) return;
    consumed = true;
    act(false);
  };
  cell.onclick = (e) => {
    if (!e.detail || !consumed) act(true);
  };
}
