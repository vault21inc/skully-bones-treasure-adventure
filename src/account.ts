import { api, queueKey, type Profile } from "./api.ts";
import { openActivity } from "./activity.ts";
import { synchronize } from "./guestSync.ts";
import { load, save, playtestLevel } from "./save.ts";
import { mapIds } from "./game.ts";
import { keepBest } from "./solveTime.ts";
import { crewEntry, type CrewEntry } from "./invitation.ts";

export let current: Profile | undefined;
const pending = "skully-import";
const crewReturn = "skully-crew-return";
let returnToCrew: CrewEntry | undefined;
const client = api();

export function takeCrewEntry() {
  const entry = returnToCrew;
  returnToCrew = undefined;
  return entry;
}

/** Resolve the cookie owner before opening a campaign or its offline queue. */
async function resolve() {
  try {
    return await client.me();
  } catch (error) {
    if ((error as { status?: number }).status !== 401) throw error;
    return client.register(crypto.randomUUID());
  }
}

/** Finish guest delivery before offering to transfer ownership. No local
 * attempt is copied across profiles, even if a link request fails. */
async function signIn(
  owner: Profile,
  provider: "google" | "apple",
  fromCrew?: CrewEntry,
) {
  sessionStorage.removeItem(pending);
  const db = await openActivity(owner.id);
  try {
    const count = await synchronize(db, client.forPlayer(owner));
    const guest = load(owner.id);
    if (Object.keys(guest.shop.paid).length) {
      if (
        !confirm(
          "Shop purchases are saved on this device. Continue signing in and keep your guest separate?",
        )
      )
        return false;
    } else if (count < 500 && guest.started)
      sessionStorage.setItem(pending, owner.id);
  } finally {
    db.close();
  }
  const { url } = await client.signIn(provider);
  if (fromCrew) sessionStorage.setItem(crewReturn, fromCrew.code || "1");
  else sessionStorage.removeItem(crewReturn);
  location.assign(url);
  return true;
}

/** Load awarded progress by stable map ID without replacing a device's active run. */
async function restore(owner: Profile) {
  const remote = client.forPlayer(owner);
  const guest = sessionStorage.getItem(pending);
  if (
    guest &&
    confirm(
      "Import synced guest progress into " +
        owner.displayName +
        "? This permanently links this guest to your account. Cancel to keep them separate.",
    )
  ) {
    try {
      await remote.linkGuest(guest);
    } catch {
      document.getElementById("warning")!.textContent =
        "Guest import could not be confirmed. Check your progress before playing.";
    }
  }
  sessionStorage.removeItem(pending);
  const { progress } = await remote.state();
  const data = load(queueKey(owner));
  for (const row of progress) {
    const index = mapIds.indexOf(row.map_id);
    if (index < 0) continue;
    data.best[index] = Math.max(row.best_stars, data.best[index]);
    keepBest(data.solveBests, row.map_id, row.best_solve_ms);
    if (row.unassisted && !data.solo.includes(index)) data.solo.push(index);
  }
  if (progress.length) save(data, queueKey(owner));
}

/** Offer both providers without crowding the narrow phone menu. The caller
 * resumes the guest unchanged when the dialog is dismissed. */
function chooseProvider() {
  const dialog = document.createElement("dialog");
  dialog.id = "signInOptions";
  dialog.setAttribute("aria-labelledby", "signInTitle");
  dialog.innerHTML = `
    <form method="dialog">
      <h2 id="signInTitle">Sign in</h2>
      <p>Save your voyage across devices. Use the same sign-in method each time.</p>
      <button value="google">Sign in with Google</button>
      <button value="apple"><img src="/apple-sign-in.png" width="230" height="46" alt="Sign in with Apple"></button>
      <button value="cancel">Keep playing as a guest</button>
    </form>`;
  document.body.append(dialog);
  return new Promise<"apple" | "google" | undefined>((resolve) => {
    dialog.onclose = () => {
      dialog.remove();
      const value = dialog.returnValue;
      resolve(value === "google" || value === "apple" ? value : undefined);
    };
    dialog.showModal();
  });
}

export async function beginSignIn(owner: Profile, fromCrew?: CrewEntry) {
  const provider = owner.appleSignIn ? await chooseProvider() : "google";
  return provider && signIn(owner, provider, fromCrew);
}

/** The production site and local preview share this bootstrap. Recheck stale tabs
 * before allowing them to continue with a different player's cookies. */
export async function prepare() {
  const url = new URL(location.href);
  const result = url.searchParams.get("login");
  const warning = document.getElementById("warning")!;
  try {
    returnToCrew = crewEntry(
      url,
      result ? sessionStorage.getItem(crewReturn) : null,
    );
    if (result || returnToCrew) history.replaceState(null, "", "/");
    const owner = await navigator.locks.request("skully-profile", resolve);
    current = owner;
    const account = owner.kind === "account";
    sessionStorage.removeItem(crewReturn);
    if (result !== "success") sessionStorage.removeItem(pending);
    if (account && playtestLevel === undefined) await restore(owner);
    if (result === "failed" || result === "cancelled")
      warning.textContent =
        result === "cancelled"
          ? "Sign-in cancelled."
          : "Sign-in failed. Please try again.";
    if (result === "use-google" || result === "use-apple") {
      const method = result === "use-google" ? "Google" : "Apple";
      warning.textContent =
        "Use " + method + " to return to your existing voyage.";
    }
    if (returnToCrew && result && warning.textContent)
      returnToCrew.signInMessage = warning.textContent;
    const button = document.createElement("button");
    button.id = "googleAccount";
    button.textContent = account
      ? owner.displayName + " · Sign out"
      : owner.appleSignIn
        ? "Sign in"
        : "Sign in with Google";
    button.onclick = async () => {
      button.disabled = true;
      try {
        if (account) {
          await client.logout();
          location.replace("/");
        } else {
          if (!(await beginSignIn(owner))) {
            button.disabled = false;
            button.focus();
          }
        }
      } catch {
        warning.textContent =
          "Could not change accounts. Check sync and try again.";
        button.disabled = false;
      }
    };
    document.querySelector(".stage")!.append(button);
    if (owner.admin) {
      const link = document.createElement("a");
      link.href = "/admin";
      link.textContent = "Dashboard ↗";
      const group = document.createElement("div");
      group.id = button.id;
      button.removeAttribute("id");
      button.replaceWith(group);
      group.append(button, link);
    }
    async function check() {
      try {
        if ((await client.me()).playerId !== owner.playerId) location.reload();
      } catch (e) {
        if ((e as { status?: number }).status === 401) location.reload();
      }
    }
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        button.disabled = false;
        void check();
      }
    });
    window.addEventListener("focus", check);
  } catch {
    warning.textContent = "Account service unavailable. Reload to retry.";
    throw Error("Unable to prepare profile");
  }
}
