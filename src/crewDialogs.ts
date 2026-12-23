import type { api } from "./api.ts";
import type { CrewState, Membership } from "./standings.ts";
import { inviteLink, normalizeCode, validCode } from "./invitation.ts";

type Client = ReturnType<ReturnType<typeof api>["forPlayer"]>;
type Update = (result: CrewState) => void;

function sheet(title: string, contents: string, crewName?: string) {
  const dialog = document.createElement("dialog");
  dialog.className = "crewSheet";
  dialog.setAttribute("aria-labelledby", "crewTitle");
  dialog.innerHTML = `<form autocomplete="off">
    <h2 id="crewTitle">${title}</h2>${crewName ? '<div class="crewTarget" dir="auto"></div>' : ""}${contents}
    <p role="alert"></p>
    <button type="button" class="crewCancel">Cancel</button>
  </form>`;
  const form = dialog.querySelector("form")!;
  if (crewName) form.querySelector(".crewTarget")!.textContent = crewName;
  const cancel = form.querySelector<HTMLButtonElement>(".crewCancel")!;
  cancel.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  const alert = form.querySelector<HTMLElement>('[role="alert"]')!;
  function submit(
    run: (button: HTMLElement | null) => Promise<void>,
    joining = false,
  ) {
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (form.ariaBusy === "true") return;
      alert.textContent = "";
      form.ariaBusy = "true";
      dialog.oncancel = (e) => e.preventDefault();
      for (const button of form.querySelectorAll("button"))
        button.disabled = true;
      try {
        await run(event.submitter);
      } catch (error) {
        const status = (error as { status?: number }).status;
        alert.textContent =
          status === 404
            ? joining
              ? "That invitation is no longer active. Ask for a new one."
              : "You’re no longer in this crew. Reopen My Crew to refresh."
            : status === 409
              ? "Try another pirate nickname or reopen My Crew to check your membership."
              : status === 400
                ? "Start names with a letter or number. Check any invitation code."
                : status === 401 || status === 403
                  ? "Please reload and sign in again."
                  : "Couldn’t confirm the change. Check your connection and reopen My Crew.";
      } finally {
        form.ariaBusy = "false";
        dialog.oncancel = null;
        for (const button of form.querySelectorAll("button"))
          button.disabled = false;
      }
    };
  }
  return { dialog, form, cancel, submit, alert };
}

const avatars = ["Redbeard", "Biscuit", "Skelly", "Clack"];

export function pirateForm(
  client: Client,
  update: Update,
  options:
    | { action: "create" }
    | { action: "join"; invitation?: { name: string; code: string } }
    | { action: "edit"; pirate: Membership },
) {
  const { action } = options;
  const pirate = action === "edit" ? options.pirate : undefined;
  const invitation = action === "join" ? options.invitation : undefined;
  const title = {
    create: "Create a crew",
    join: invitation ? "Join this crew?" : "Join a crew",
    edit: "My pirate",
  }[action];
  const { dialog, form, submit } = sheet(
    title,
    `
    ${action === "create" ? `<label>Crew name<input required name="crewName" maxlength="20" value="Family Crew" spellcheck="false"></label>` : ""}
    ${action === "join" && !invitation ? `<label>Invitation code<input required name="code" maxlength="24" placeholder="XXXX-XXXX-XXXX" autocapitalize="characters" spellcheck="false"></label>` : ""}
    <label>Pirate nickname<input required name="nickname" placeholder="Pick a nickname" maxlength="14" spellcheck="false"></label>
    <fieldset><legend>Choose a portrait</legend>
      ${avatars
        .map(
          (name, i) => `<label>
        <input type="radio" name="avatar" value="${i}" aria-label="${name}" ${i === (pirate?.avatar ?? 2) ? "checked" : ""}>
        <span class="crewSprite" style="--sprite:${i}"></span>
      </label>`,
        )
        .join("")}
    </fieldset>
    <p>Your nickname, portrait and scores will be visible to this crew. Keep your real name private.</p>
    <button type="submit">${pirate ? "Save changes" : invitation ? "Join crew" : title}</button>
    ${
      pirate
        ? `<button type="submit" formnovalidate class="crewRefresh">Refresh standings</button>
      <button type="button" class="crewLeave">Leave crew</button>`
        : ""
    }`,
    pirate?.name ?? invitation?.name,
  );
  if (pirate) {
    form.querySelector<HTMLInputElement>('[name="nickname"]')!.value =
      pirate.nickname;
    form.querySelector<HTMLButtonElement>(".crewLeave")!.onclick = () => {
      dialog.close();
      const confirm = sheet(
        "Leave crew?",
        `<p>Your other crews and scores stay with you. Your invite link for this crew stops working. You can rejoin with another member’s active link.</p><button type="submit" class="crewLeave">Leave crew</button>`,
        pirate.name,
      );
      confirm.cancel.autofocus = true;
      confirm.submit(async () => {
        update(await client.leaveCrew(pirate.id));
        confirm.dialog.close();
      });
      confirm.dialog.showModal();
    };
  }
  submit(async (button) => {
    if (pirate && button?.classList.contains("crewRefresh")) {
      update(await client.crew(pirate.id));
      dialog.close();
      return;
    }
    const fields = new FormData(form);
    const profile = {
      nickname: String(fields.get("nickname")).trim(),
      avatar: Number(fields.get("avatar")),
    };
    const result =
      action === "create"
        ? await client.createCrew(
            String(fields.get("crewName")).trim(),
            profile,
          )
        : action === "join"
          ? await client.joinCrew(
              invitation?.code ?? normalizeCode(String(fields.get("code"))),
              profile,
            )
          : await client.editPirate(options.pirate.id, profile);
    update(result);
    dialog.close();
  }, action === "join");
  dialog.showModal();
}

type SelectCrew = (id: string) => void;

export function chooseCrew(
  client: Client,
  update: Update,
  crews: Membership[],
  active: string,
  select: SelectCrew,
) {
  const { dialog, form } = sheet(
    "My crews",
    `
    <div class="crewList"></div>
    <div class="crewOptions">
      <button type="button" class="crewJoin">Join a crew</button>
      <button type="button" class="crewStart">Create a crew</button>
    </div>`,
  );
  const list = form.querySelector(".crewList")!;
  for (const crew of crews) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "crewItem";
    item.setAttribute("aria-current", String(crew.id === active));
    item.innerHTML = `<span class="crewSprite" aria-hidden="true" style="--sprite:${crew.avatar}"></span>
      <span><strong dir="auto"></strong><small dir="auto"></small></span>
      <span aria-hidden="true">${active === crew.id ? "✓" : "›"}</span>`;
    item.querySelector("strong")!.textContent = crew.name;
    item.querySelector("small")!.textContent = crew.nickname;
    item.onclick = () => {
      dialog.close();
      select(crew.id);
    };
    list.append(item);
  }
  form.querySelector<HTMLButtonElement>(".crewJoin")!.onclick = () => {
    dialog.close();
    pirateForm(client, update, { action: "join" });
  };
  form.querySelector<HTMLButtonElement>(".crewStart")!.onclick = () => {
    dialog.close();
    pirateForm(client, update, { action: "create" });
  };
  dialog.showModal();
  list.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus();
}

// Only submitting the pirate form adds a membership.
export function openInvitation(
  client: Client,
  update: Update,
  code: string,
  select: SelectCrew,
) {
  const { dialog, form, cancel } = sheet(
    "Crew invitation",
    `
    <p role="status">Checking your invitation…</p>
    <button type="button" class="crewContinue" hidden></button>`,
  );
  const message = form.querySelector<HTMLElement>('[role="status"]')!;
  const next = form.querySelector<HTMLButtonElement>(".crewContinue")!;
  function offer(text: string, button: string, action: () => void) {
    message.textContent = text;
    next.textContent = button;
    next.hidden = false;
    next.onclick = action;
    next.focus();
  }
  function unavailable() {
    offer(
      "This link is incomplete or no longer active. Ask for a new invite or enter a code.",
      "Enter a code",
      () => {
        dialog.close();
        pirateForm(client, update, { action: "join" });
      },
    );
  }
  async function preview() {
    if (!validCode(code)) return unavailable();
    next.hidden = true;
    message.textContent = "Checking your invitation…";
    try {
      const { name, joinedId } = await client.previewInvite(code);
      if (!dialog.open) return;
      if (joinedId) {
        offer(`You’re already in ${name}.`, "View crew", () => {
          dialog.close();
          select(joinedId);
        });
      } else {
        dialog.close();
        pirateForm(client, update, {
          action: "join",
          invitation: { name, code },
        });
      }
    } catch (error) {
      if (!dialog.open) return;
      const status = (error as { status?: number }).status;
      if (status === 400 || status === 404) return unavailable();
      offer(
        "Couldn’t check your invitation. Check your connection and try again.",
        "Try again",
        preview,
      );
    }
  }
  cancel.autofocus = true;
  dialog.showModal();
  void preview();
}

export function inviteFriends(
  client: Client,
  crew: Membership,
  update: Update,
) {
  const { dialog, form, cancel, submit, alert } = sheet(
    "Invite friends",
    `
    <section class="crewExplain">
      <p>${
        crew.inviteActive
          ? "Your link is active. Forward the original message to invite more friends."
          : "Share one link with your group. It lasts 7 days."
      }</p>
      <p>Anyone with the link or code can sign in, join and see this crew’s scores. Share only with people you trust.</p>
      ${
        crew.inviteActive
          ? `<p>Replacing or revoking your link disables the old link and code. Current members stay in the crew.</p>
           <button type="submit">Replace my link</button>
           <button type="submit" class="crewRevoke">Revoke my link</button>`
          : `<button type="submit">Make invite link</button>`
      }
    </section>
    <section class="crewReady" hidden>
      <p>Everyone in your group can use this same link or code for 7 days.</p>
      <button type="button" class="crewShare">Share invitation</button>
      <button type="button" class="crewCopyLink">Copy link</button>
      <input aria-label="Invitation link" class="crewLink" readonly hidden>
      <label>Invitation code<input readonly class="crewCode"></label>
      <button type="button" class="crewCopy">Copy code</button>
    </section>`,
    crew.name,
  );
  if (crew.inviteActive) cancel.autofocus = true;
  submit(async (button) => {
    if (button?.classList.contains("crewRevoke")) {
      update(await client.revokeInvite(crew.id));
      dialog.close();
      return;
    }
    const { code } = await client.invite(crew.id);
    crew.inviteActive = true;
    const input = form.querySelector<HTMLInputElement>(".crewCode")!;
    const link = form.querySelector<HTMLInputElement>(".crewLink")!;
    input.value = code.match(/.{4}/g)!.join("-");
    link.value = inviteLink(location.origin, input.value);
    // Enter in a read-only field must not issue a replacement invitation.
    form.onsubmit = (event) => event.preventDefault();
    form.querySelector(".crewExplain")!.remove();
    form.querySelector<HTMLElement>(".crewReady")!.hidden = false;
    cancel.textContent = "Done";
    function copyButton(selector: string, field: HTMLInputElement) {
      const button = form.querySelector<HTMLButtonElement>(selector)!;
      field.onclick = () => field.select();
      button.onclick = async () => {
        alert.textContent = "";
        try {
          await navigator.clipboard.writeText(field.value);
          button.textContent = field === link ? "Link copied!" : "Code copied!";
        } catch {
          field.hidden = false;
          field.select();
          alert.textContent = "Select and copy the highlighted text.";
        }
      };
    }
    copyButton(".crewCopyLink", link);
    copyButton(".crewCopy", input);
    const share = form.querySelector<HTMLButtonElement>(".crewShare")!;
    share.hidden = !navigator.share;
    share.onclick = async () => {
      try {
        await navigator.share({
          title: "Skully Bones Treasure Adventure",
          text: `Join ${crew.name} in Skully Bones Treasure Adventure! Open the link or enter code ${input.value} in My Crew.`,
          url: link.value,
        });
      } catch (error) {
        if ((error as Error).name !== "AbortError")
          alert.textContent = "Try copying the invitation link instead.";
      }
    };
    input.focus();
  });
  dialog.showModal();
}
