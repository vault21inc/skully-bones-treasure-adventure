import { mapIds, maps } from "./game.ts";
import { formatSolveTime } from "./solveTime.ts";
import { personalRecord, recordText, type CampaignRecord } from "./record.ts";
import "./myRecord.css";
import { showCrew } from "./myCrew.ts";
import type { CrewEntry } from "./invitation.ts";

/** A separate modal preserves the calling screen, its scroll and its focus,
 * including when the record is opened from the Guild book during a puzzle. */
export function showRecord(campaign: CampaignRecord, openCrew?: CrewEntry) {
  const record = personalRecord(campaign);
  const dialog = document.createElement("dialog");
  dialog.className = "ledger";
  dialog.setAttribute("aria-labelledby", "ledgerTitle");
  dialog.innerHTML = `
    <div class="recordPage">
      <div class="recordHeader">
        <button class="recordBack" aria-label="Back" autofocus></button>
        <h2 id="ledgerTitle">Guild Ledger</h2>
        <span class="recordTab" aria-current="page">My Record</span>
        <button class="crewTab">My Crew</button>
        ${
          record.uniform === 4
            ? '<img class="ledgerCaptain" src="/skelly/ledger.webp" alt="">'
            : `<div class="recordPirate"><img src="/skelly/r${record.uniform}.webp" alt=""></div>`
        }
        <span class="recordName">Skelly</span>
        <span class="recordRank">${record.rank}</span>
        <span class="recordLevel" title="${record.xp} XP">Level ${record.level}</span>
      </div>
      <dl class="recordStats">
        <div class="recordEarnings">
          <dt>Lifetime coins</dt><dd>${record.earned.toLocaleString("en-US")}</dd>
        </div>
        <div class="recordMaps">
          <dt>Maps cleared
            <button class="recordTimes" aria-label="Personal best solve times" aria-haspopup="dialog">
              <svg aria-hidden="true" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <circle cx="12" cy="15" r="9"/><path d="M9 2h6m-3 0v4m7 2 2-2m-9 5v4l3 2"/>
              </svg>Best times ›
            </button>
          </dt>
          <dd>${record.cleared} / ${maps.length}</dd>
        </div>
        <div><dt>Stars</dt><dd>${record.stars}</dd></div>
        <div><dt>Perfect solves</dt><dd>${record.perfect}</dd></div>
        <div><dt>Unassisted</dt><dd>${record.unassisted}</dd></div>
      </dl>
      <div class="recordFooter">
        <span>Spending never lowers your score</span>
        <button class="recordShare" aria-haspopup="dialog">Share my record</button>
      </div>
    </div>`;
  dialog.querySelector<HTMLButtonElement>(".recordBack")!.onclick = () =>
    dialog.close();
  dialog.querySelector<HTMLButtonElement>(".crewTab")!.onclick = () =>
    showCrew(dialog, campaign);
  dialog.querySelector<HTMLButtonElement>(".recordTimes")!.onclick = () =>
    showTimes(campaign);
  dialog.querySelector<HTMLButtonElement>(".recordShare")!.onclick = () =>
    sharePreview(recordText(record));
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  if (openCrew) showCrew(dialog, campaign, openCrew);
}

/** Preserve the underlying ledger and campaign while browsing the full map list. */
function showTimes({ best, solveBests }: CampaignRecord) {
  const dialog = document.createElement("dialog");
  dialog.className = "solveBook";
  dialog.setAttribute("aria-labelledby", "solveTitle");
  const rows = maps.map(({ band }, i) => {
    const time = solveBests[mapIds[i]];
    const value = time
      ? formatSolveTime(time)
      : best[i]
        ? "No time yet"
        : "Not cleared";
    return `<tr>
      <th scope="row">Map ${String(i + 1).padStart(2, "0")}</th>
      <td>${band[0].toUpperCase() + band.slice(1)}</td>
      <td class="${time ? "timed" : ""}">${value}</td>
    </tr>`;
  });
  dialog.innerHTML = `
    <div class="solveBanner">
      <button aria-label="Back to My Record" autofocus>‹</button>
      <h2 id="solveTitle">Personal bests</h2>
    </div>
    <div class="solvePages" tabindex="0" role="region" aria-label="Map solve times">
      <p>Your fastest win on each map, with or without hints. Thinking time counts. Menus, dialogs and hidden tabs pause the clock.</p>
      <p>Replay an earlier clear to set its first time.</p>
      <table>
        <thead><tr><th>Map</th><th>Difficulty</th><th>Best time</th></tr></thead>
        <tbody>${rows.join("")}</tbody>
      </table>
    </div>`;
  dialog.querySelector("button")!.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}

/** Preview and send the same string. Opening or cancelling never shares data. */
function sharePreview(text: string) {
  const dialog = document.createElement("dialog");
  dialog.className = "recordPreview";
  dialog.setAttribute("aria-labelledby", "previewTitle");
  dialog.innerHTML = `
    <h2 id="previewTitle">Share preview</h2>
    <p></p>
    <small role="status"></small>
    <button class="sendRecord">Share</button>
    <button class="copyRecord">Copy record</button>
    <button class="cancelRecord" autofocus>Cancel</button>`;
  const preview = dialog.querySelector("p")!;
  preview.textContent = text;
  const status = dialog.querySelector("small")!;
  const send = dialog.querySelector<HTMLButtonElement>(".sendRecord")!;
  send.hidden = !navigator.share;
  send.onclick = async () => {
    try {
      await navigator.share({ text });
      dialog.close();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        status.textContent = "Sharing unavailable. Copy the record instead.";
    }
  };
  dialog.querySelector<HTMLButtonElement>(".copyRecord")!.onclick =
    async () => {
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = "Record copied!";
      } catch {
        window.getSelection()?.selectAllChildren(preview);
        status.textContent = "Select and copy the record above.";
      }
    };
  dialog.querySelector<HTMLButtonElement>(".cancelRecord")!.onclick = () =>
    dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
