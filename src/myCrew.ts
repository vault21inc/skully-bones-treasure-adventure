import { beginSignIn, current } from "./account.ts";
import { api } from "./api.ts";
import { invitePirate, pirateForm } from "./crewDialogs.ts";
import { personalRecord, type CampaignRecord } from "./record.ts";
import {
  metrics,
  standings,
  type CrewState,
  type Member,
  type Metric,
} from "./standings.ts";
import "./myCrew.css";

// A nickname can contain wide capitals or wrap in a different alphabet.
// Fit the actual text while preserving space for the lock and the You tag.
function fitLabel(box: HTMLElement, label = box) {
  let size = parseFloat(label.style.fontSize);
  while (
    size > 2.8 &&
    (box.scrollHeight > box.clientHeight + 1 ||
      box.scrollWidth > box.clientWidth + 1)
  ) {
    size -= 0.35;
    label.style.fontSize = size + "cqw";
  }
}

function scoreRow(member: Member & { place: number }, metric: Metric) {
  const { nickname, avatar, place, you } = member;
  const row = document.createElement("li");
  row.className = you ? "crewRow mine" : "crewRow";
  const score = member[metric].toLocaleString("en-US");
  row.setAttribute(
    "aria-label",
    `Place ${place}, ${nickname}${you ? ", you" : ""}, ${metrics[metric]} ${score}`,
  );
  row.innerHTML = `
    <span aria-hidden="true" class="${place <= 3 ? "crewSprite medal" : "crewNumber"}" style="--sprite:${place - 1}">${place <= 3 ? "" : place}</span>
    <span aria-hidden="true" class="crewSprite portrait" style="--sprite:${avatar}"></span>
    <span class="crewWho"><span dir="auto"></span>${you ? "<small>You</small>" : ""}</span>
    <span class="crewPoints">${metric === "earned" ? '<span class="crewSprite coin"></span>' : ""}${score}</span>`;
  const name = row.querySelector<HTMLElement>(".crewWho span")!;
  name.textContent = nickname;
  name.style.fontSize =
    Math.max(3.75, Math.min(6.6, 44 / nickname.length)) + "cqw";
  return row;
}

// Keep the original record page and calling dialog intact while changing tabs.
export function showCrew(dialog: HTMLDialogElement, campaign: CampaignRecord) {
  const record = dialog.querySelector<HTMLElement>(".recordPage")!;
  const page = document.createElement("div");
  page.className = "recordPage crewPage";
  page.innerHTML = `
    <div class="recordHeader">
      <button class="recordBack" aria-label="Back"></button>
      <h2 id="ledgerTitle">Guild Ledger</h2>
      <button class="recordTab">My Record</button>
      <span class="crewTab" aria-current="page">My Crew</span>
      <span class="crewName" dir="auto">My Crew</span>
      <span class="crewPrivate">Private</span>
      <button class="crewSettings" aria-label="Crew settings" aria-haspopup="dialog" title="Edit pirate, refresh or leave crew" hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3">
          <circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="9" stroke-width="4" stroke-dasharray="3.5 3.57"/>
        </svg>
      </button>
    </div>
    <section class="recordStats" aria-label="My Crew">
      <label class="crewMetric"><span aria-hidden="true"></span>
        <select aria-label="Rank crew by" hidden>
          ${Object.entries(metrics)
            .map(([key, label]) => `<option value="${key}">${label}</option>`)
            .join("")}
        </select>
      </label>
      <section class="crewBody" aria-live="polite"></section>
    </section>
    <div class="recordFooter">
      <span></span>
      <button class="recordShare"></button>
    </div>`;
  record.replaceWith(page);
  const back = page.querySelector<HTMLButtonElement>(".recordBack")!;
  const tab = page.querySelector<HTMLButtonElement>(".recordTab")!;
  const settings = page.querySelector<HTMLButtonElement>(".crewSettings")!;
  const sign = page.querySelector<HTMLElement>(".crewName")!;
  const select = page.querySelector("select")!;
  const heading = page.querySelector<HTMLElement>(".crewMetric span")!;
  const body = page.querySelector<HTMLElement>(".crewBody")!;
  const note = page.querySelector<HTMLElement>(".recordFooter span")!;
  const action = page.querySelector<HTMLButtonElement>(".recordShare")!;
  tab.focus({ preventScroll: true });
  back.onclick = () => dialog.close();
  const controller = new AbortController();
  dialog.addEventListener("close", () => controller.abort(), {
    once: true,
    signal: controller.signal,
  });
  tab.onclick = () => {
    controller.abort();
    page.replaceWith(record);
    record
      .querySelector<HTMLButtonElement>(".crewTab")!
      .focus({ preventScroll: true });
  };

  function notice(
    title: string,
    message: string,
    button: string,
    click: () => void,
  ) {
    settings.hidden = select.hidden = true;
    sign.textContent = "My Crew";
    sign.style.removeProperty("font-size");
    heading.textContent = title;
    body.innerHTML = `<section class="crewNotice"><p></p></section>`;
    body.querySelector("p")!.textContent = message;
    note.textContent = "Only members see crew scores";
    action.textContent = button;
    action.disabled = false;
    action.onclick = click;
  }
  const owner = current;
  if (!owner) {
    notice(
      "Private crew",
      "Open the connected game and sign in to create a crew or join friends with a code.",
      "My Record",
      () => tab.click(),
    );
    return;
  }
  if (owner.kind === "guest") {
    notice(
      "Private crew",
      `Sign in with ${owner.appleSignIn ? "Apple or Google" : "Google"} to join your friends. Choose a pirate nickname to share your scores.`,
      "Sign in",
      async () => {
        action.disabled = true;
        try {
          await beginSignIn(owner, true);
        } catch {
          body.querySelector("p")!.textContent =
            "Can’t sign in. Check your connection and try again.";
        } finally {
          action.disabled = false;
        }
      },
    );
    return;
  }

  const client = api().forPlayer(owner);
  // Ignore late reads after a tab change or a more recent membership change.
  let revision = 0;
  function update({ crew }: CrewState) {
    if (controller.signal.aborted) return;
    revision++;
    if (!crew) {
      notice(
        "Private crew",
        "Start a private scoreboard with your friends, or join with an invitation code.",
        "Join a crew",
        () => pirateForm(client, update, "join"),
      );
      const create = document.createElement("button");
      create.className = "crewCreate";
      create.textContent = "Create a crew";
      create.onclick = () => pirateForm(client, update, "create");
      body.querySelector(".crewNotice")!.append(create);
      return;
    }
    const { members } = crew;
    const me = members.find((m) => m.you)!;
    const local = personalRecord(campaign);
    const pending = (Object.keys(metrics) as Metric[]).some(
      (key) => local[key] > me[key],
    );
    sign.textContent = crew.name;
    sign.style.fontSize = Math.min(8.3, 84 / crew.name.length) + "cqw";
    settings.hidden = select.hidden = false;
    settings.onclick = () => pirateForm(client, update, "edit", me);
    action.textContent = "Invite a pirate";
    action.disabled = false;
    action.onclick = () => invitePirate(client, crew.name);
    function rank() {
      const metric = select.value as Metric;
      heading.textContent = metrics[metric];
      note.textContent = pending
        ? "Local scores awaiting sync"
        : metric === "earned"
          ? "Spending never lowers your score"
          : "Only confirmed wins count";
      const list = document.createElement("ol");
      list.className = "crewRows";
      list.setAttribute("aria-label", metrics[metric]);
      list.tabIndex = members.length > 3 ? 0 : -1;
      for (const member of standings(members, metric))
        list.append(scoreRow(member, metric));
      body.replaceChildren(list);
      fitLabel(sign);
      for (const box of list.querySelectorAll<HTMLElement>(".crewWho"))
        fitLabel(box, box.querySelector("span")!);
      if (members.length === 1) {
        const hint = document.createElement("p");
        hint.textContent = "Invite a friend to join you here!";
        body.append(hint);
      }
      const mine = list.querySelector<HTMLElement>(".mine")!;
      if (mine.offsetTop + mine.offsetHeight > list.clientHeight) {
        const padding = list.querySelector("li")!.offsetTop;
        list.scrollTop =
          mine.offsetTop + mine.offsetHeight + padding - list.clientHeight;
      }
    }
    select.onchange = rank;
    rank();
  }

  async function refresh() {
    const request = ++revision;
    try {
      const result = await client.crew();
      if (revision === request) update(result);
    } catch {
      if (controller.signal.aborted || revision !== request) return;
      notice(
        "My Crew",
        "Can’t load crew scores. Check your connection or reload to sign in again.",
        "Try again",
        refresh,
      );
    }
  }
  notice("My Crew", "Clack is checking the ledger…", "Loading…", refresh);
  action.disabled = true;
  window.addEventListener("online", refresh, { signal: controller.signal });
  void refresh();
}
