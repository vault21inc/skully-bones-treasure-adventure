import { beginSignIn, current } from "./account.ts";
import { api } from "./api.ts";
import type { CrewEntry } from "./invitation.ts";
import {
  inviteFriends,
  pirateForm,
  chooseCrew,
  openInvitation,
} from "./crewDialogs.ts";
import { personalRecord, type CampaignRecord } from "./record.ts";
import {
  metrics,
  standings,
  type CrewState,
  type Member,
  type Metric,
} from "./standings.ts";
import "./myCrew.css";

export function updateCrewShortcut() {
  const dockLabel = current?.hasCrew ? "My Crews" : "Create or join a crew";
  document.getElementById("crewLabel")!.textContent = document.querySelector(
    "#landing.intro",
  )
    ? "My Crew"
    : dockLabel;
}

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
export function showCrew(
  dialog: HTMLDialogElement,
  campaign: CampaignRecord,
  { code: inviteCode, signInMessage }: CrewEntry = {},
) {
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
      <button class="crewSwitch" aria-label="Switch crews" aria-haspopup="dialog" title="Switch, join or create a crew" hidden>
        <svg viewBox="0 0 20 14" aria-hidden="true"><path d="m3 3 7 7 7-7" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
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
  const switcher = page.querySelector<HTMLButtonElement>(".crewSwitch")!;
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
    settings.hidden = switcher.hidden = select.hidden = true;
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
    const providers = owner.appleSignIn ? "Apple or Google" : "Google";
    notice(
      inviteCode !== undefined ? "Crew invite" : "Private crew",
      signInMessage
        ? `${signInMessage} Your invitation is still here.`
        : inviteCode === ""
          ? "This link is incomplete. Ask for a new link or sign in to enter a code."
          : inviteCode
            ? `You’re invited! Sign in with ${providers} to see the crew and decide whether to join.`
            : `Sign in with ${providers} to create a crew, invite friends or join with a code.`,
      "Sign in",
      async () => {
        action.disabled = true;
        try {
          await beginSignIn(owner, { code: inviteCode });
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
  const key = "skully-selected-crew-" + owner.playerId;
  let active: string | undefined;
  try {
    const saved = localStorage.getItem(key);
    if (saved && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(saved))
      active = saved;
  } catch {
    /* Browsing can continue without a saved choice. */
  }
  // Ignore late reads after a tab change or a more recent membership change.
  let revision = 0;
  const update = ({ crew, crews }: CrewState) => {
    if (controller.signal.aborted) return;
    revision++;
    active = crew?.id;
    owner.hasCrew = !!crew;
    updateCrewShortcut();
    try {
      if (active) localStorage.setItem(key, active);
      else localStorage.removeItem(key);
    } catch {
      /* Keep the selection for this visit. */
    }
    if (!crew) {
      notice(
        "Private crew",
        "Create a crew to invite friends, or join a crew with a code.",
        "Join a crew",
        () => pirateForm(client, update, { action: "join" }),
      );
      const create = document.createElement("button");
      create.className = "crewCreate";
      create.textContent = "Create a crew";
      create.onclick = () => pirateForm(client, update, { action: "create" });
      body.querySelector(".crewNotice")!.append(create);
      return;
    }
    const { members } = crew;
    const me = members.find((m) => m.you)!;
    const pirate = crews.find((membership) => membership.id === crew.id)!;
    const local = personalRecord(campaign);
    const pending = (Object.keys(metrics) as Metric[]).some(
      (key) => local[key] > me[key],
    );
    sign.textContent = crew.name;
    sign.style.fontSize = Math.min(8.3, 84 / crew.name.length) + "cqw";
    settings.hidden = switcher.hidden = select.hidden = false;
    switcher.onclick = () =>
      chooseCrew(client, update, crews, crew.id, refresh);
    settings.onclick = () =>
      pirateForm(client, update, { action: "edit", pirate });
    action.textContent = "Invite friends";
    action.disabled = false;
    action.onclick = () => inviteFriends(client, pirate, update);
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
        hint.textContent = "Invite friends with one link!";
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
  };

  async function refresh(id = active) {
    const request = ++revision;
    if (id !== active) {
      notice("My Crew", "Clack is checking the ledger…", "Loading…", () => {});
      action.disabled = true;
    }
    try {
      const result = await client.crew(id);
      if (revision !== request || controller.signal.aborted) return;
      update(result);
      if (inviteCode !== undefined) {
        const code = inviteCode;
        inviteCode = undefined;
        void openInvitation(client, update, code, refresh);
      }
    } catch (error) {
      if (controller.signal.aborted || revision !== request) return;
      if (id && (error as { status?: number }).status === 404) {
        // A second device may have left the last crew viewed here.
        active = undefined;
        void refresh();
        return;
      }
      notice(
        "My Crew",
        "Can’t load crew scores. Check your connection or reload to sign in again.",
        "Try again",
        () => refresh(id),
      );
    }
  }
  notice("My Crew", "Clack is checking the ledger…", "Loading…", () => {});
  action.disabled = true;
  window.addEventListener("online", () => void refresh(), {
    signal: controller.signal,
  });
  void refresh();
}
