import type { api } from "./api.ts";
import type { CrewState, Pirate } from "./standings.ts";

type Client = ReturnType<ReturnType<typeof api>["forPlayer"]>;
type Update = (result: CrewState) => void;

function sheet(title: string, contents: string) {
  const dialog = document.createElement("dialog");
  dialog.className = "crewSheet";
  dialog.setAttribute("aria-labelledby", "crewTitle");
  dialog.innerHTML = `<form autocomplete="off">
    <h2 id="crewTitle">${title}</h2>${contents}
    <p role="alert"></p>
    <button type="button" class="crewCancel">Cancel</button>
  </form>`;
  const form = dialog.querySelector("form")!;
  const cancel = form.querySelector<HTMLButtonElement>(".crewCancel")!;
  cancel.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  const alert = form.querySelector<HTMLElement>('[role="alert"]')!;
  function submit(run: (button: HTMLElement | null) => Promise<void>) {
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
            ? "That code expired or was already used. Ask for a new one."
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
  action: "create" | "join" | "edit",
  pirate?: Pirate,
) {
  const title = {
    create: "Create a crew",
    join: "Join a crew",
    edit: "My pirate",
  }[action];
  const { dialog, form, submit } = sheet(
    title,
    `
    ${action === "create" ? `<label>Crew name<input required name="crewName" maxlength="20" value="Family Crew" spellcheck="false"></label>` : ""}
    ${action === "join" ? `<label>Invitation code<input required name="code" maxlength="24" placeholder="XXXX-XXXX-XXXX" autocapitalize="characters" spellcheck="false"></label>` : ""}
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
    <p>Only your crew sees your pirate and scores. Keep your real name private.</p>
    <button type="submit">${pirate ? "Save changes" : title}</button>
    ${
      pirate
        ? `<button type="submit" formnovalidate class="crewRefresh">Refresh standings</button>
      <button type="button" class="crewLeave">Leave crew</button>`
        : ""
    }`,
  );
  if (pirate) {
    form.querySelector<HTMLInputElement>('[name="nickname"]')!.value =
      pirate.nickname;
    form.querySelector<HTMLButtonElement>(".crewLeave")!.onclick = () => {
      dialog.close();
      const confirm = sheet(
        "Leave crew?",
        `<p>Your scores stay in My Record. Your invite stops working and you’ll need a new invitation to rejoin.</p><button type="submit" class="crewLeave">Leave crew</button>`,
      );
      confirm.cancel.autofocus = true;
      confirm.submit(async () => {
        update(await client.leaveCrew());
        confirm.dialog.close();
      });
      confirm.dialog.showModal();
    };
  }
  submit(async (button) => {
    if (button?.classList.contains("crewRefresh")) {
      update(await client.crew());
      dialog.close();
      return;
    }
    const fields = new FormData(form);
    const profile = {
      nickname: String(fields.get("nickname")).trim(),
      avatar: Number(fields.get("avatar")),
    };
    const code = String(fields.get("code")).toUpperCase().replace(/[\s-]/g, "");
    const result =
      action === "create"
        ? await client.createCrew(
            String(fields.get("crewName")).trim(),
            profile,
          )
        : action === "join"
          ? await client.joinCrew(code, profile)
          : await client.editPirate(profile);
    update(result);
    dialog.close();
  });
  dialog.showModal();
}

export function invitePirate(client: Client, crewName: string) {
  const { dialog, form, cancel, submit, alert } = sheet(
    "Invite a pirate",
    `
    <p>Anyone with this code can join your crew and see its scores. Send it privately to one friend.</p>
    <p>Each code works once for 7 days. Making a new code replaces your last one.</p>
    <button type="submit">Make a code</button>
    <section hidden>
      <label>Invitation code<input readonly class="crewCode"></label>
      <button type="button" class="crewCopy">Copy code</button>
      <button type="button" class="crewShare">Share invitation</button>
    </section>`,
  );
  submit(async () => {
    const { code } = await client.invite();
    const input = form.querySelector<HTMLInputElement>(".crewCode")!;
    input.value = code.match(/.{4}/g)!.join("-");
    form.querySelector<HTMLElement>('button[type="submit"]')!.hidden = true;
    form.querySelector("section")!.hidden = false;
    cancel.textContent = "Done";
    input.onclick = () => input.select();
    input.focus();
    const copy = form.querySelector<HTMLButtonElement>(".crewCopy")!;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(input.value);
        copy.textContent = "Copied!";
      } catch {
        input.select();
        alert.textContent = "Select and copy the code above.";
      }
    };
    const share = form.querySelector<HTMLButtonElement>(".crewShare")!;
    share.hidden = !navigator.share;
    share.onclick = async () => {
      try {
        await navigator.share({
          text: `Join ${crewName} in Skully Bones Treasure Adventure! Open My Record → My Crew → Join a crew and enter ${input.value}.`,
        });
      } catch (error) {
        if ((error as Error).name !== "AbortError")
          alert.textContent = "Try copying the code instead.";
      }
    };
  });
  dialog.showModal();
}
