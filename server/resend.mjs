/** Keep player-provided fields strictly text, including inside HTML attributes. */
function escape(value) {
  return value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}

/** Render a stable payload for retries. Local previews omit inaccessible admin links. */
export function message({ name, email, time, provider, link }, development) {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    dateStyle: "medium",
    timeStyle: "long",
  }).format(new Date(time));
  const fields = [
    ["Player", name],
    ["Email", email],
    ["Signed in with", provider === "google" ? "Google" : "Apple"],
    ["First sign-in", date],
  ];
  const subject =
    (development ? "[DEV] " : "") +
    "Skully Bones · New player joined — " +
    name;
  const text = [
    "Skully Bones Treasure Adventure",
    "A new captain has joined the adventure!",
    ...fields.map(([label, value]) => label + " · " + value),
    link,
  ]
    .filter(Boolean)
    .join("\n");
  const html = `<div style="max-width:520px;margin:auto;background:#fff7de;color:#123c4b;font:16px Arial,sans-serif;padding:24px;border-top:8px solid #007581">
 <strong>Skully Bones Treasure Adventure</strong>
 <h2>A new captain has joined the adventure!</h2>
 <table style="text-align:left;border-spacing:0 12px">${fields.map(([label, value]) => '<tr><th style="padding-right:18px">' + label + "</th><td>" + escape(value) + "</td></tr>").join("")}</table>
 ${link ? '<p><a style="background:#00495c;color:white;padding:12px" href="' + escape(link) + '">View player activity</a></p>' : ""}</div>`;
  return {
    from: "Skully Bones <alerts@notify.skullybonesgame.com>",
    to: ["vincent@vault21inc.com"],
    subject,
    text,
    html,
  };
}

/** Require an acceptance receipt before acknowledging the queue. Never log provider bodies. */
export function resend(key, development, send = fetch) {
  if (!/^re_[A-Za-z0-9_-]+$/.test(key))
    throw Error("Expected a Resend sending key");
  return async (event) => {
    const response = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "Idempotency-Key": (development ? "dev/" : "prod/") + event.key,
      },
      body: JSON.stringify(message(event, development)),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    if (!response.ok)
      throw Object.assign(Error("Resend failed"), { status: response.status });
    const { id } = await response.json();
    if (typeof id !== "string" || !id)
      throw Error("Missing acceptance receipt");
    return id;
  };
}
