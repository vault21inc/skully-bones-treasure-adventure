import "./admin.css";
import { maps } from "./game.ts";
import { heatmap, replay } from "./adminBoard.ts";
import {
  esc,
  el,
  input,
  date,
  duration,
  day,
  mapKey,
  won,
  unique,
  total,
  rate,
  group,
  report,
  type Snapshot,
  type Player,
  type Attempt,
  type Session,
} from "./adminData.ts";

const pages: Record<string, string> = {
  overview: "Overview",
  players: "Players",
  live: "Live activity",
  maps: "Maps & difficulty",
  engagement: "Engagement",
  notifications: "Notifications",
};
const nav = document.querySelector("nav")!;
const content = el("content");
const title = document.querySelector("h1")!;
const route = () => location.hash.slice(1).split("/");
const period = () => input("period").value;
const who = (p: Player) =>
  '<a href="#player/' +
  p.id +
  '">' +
  esc(p.name) +
  "</a>" +
  (p.owner ? " <small>You</small>" : "");
const badge = (s: string) =>
  '<span class="badge ' + esc(s) + '">' + esc(s) + "</span>";
const section = (heading: string, body: string) =>
  "<section><h2>" + heading + "</h2>" + body + "</section>";
function table(head: string, rows: string[][]) {
  if (!rows.length) return '<p class="empty">No matching records yet.</p>';
  return (
    '<div class="scroll"><table><thead><tr>' +
    head
      .split("|")
      .map((c) => "<th>" + c + "</th>")
      .join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function tiles(data: Record<string, string | number>) {
  return (
    '<div class="tiles">' +
    Object.entries(data)
      .map(
        ([label, value]) =>
          "<article><small>" +
          label +
          "</small><strong>" +
          esc(value) +
          "</strong></article>",
      )
      .join("") +
    "</div>"
  );
}
function bars(rows: [string, number][]) {
  const peak = Math.max(1, ...rows.map((r) => r[1]));
  return (
    '<div class="bars">' +
    rows
      .map(
        ([label, v]) =>
          "<div><span>" +
          esc(label) +
          '</span><meter min="0" max="' +
          peak +
          '" value="' +
          v +
          '"></meter><b>' +
          v +
          "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
const byDate = (a: Attempt, b: Attempt) =>
  Date.parse(a.started_at) - Date.parse(b.started_at);
const wins = (rows: Attempt[]) =>
  new Set(rows.filter(won).map((a) => a.map)).size;
const details = (a: Attempt) =>
  '<a href="#map/' + a.id + '">Map ' + esc(mapKey(a)) + "</a>";
const watch = (p: Player) => '<a href="#watch/' + p.id + '">Watch →</a>';
function attemptsTable(rows: Attempt[], people: Map<string, Player>) {
  return table(
    "Player|Map & layout|Last move|Result|Active|Hints|Misses|Undos|Review",
    rows.map((a) => [
      who(people.get(a.player_id)!),
      details(a),
      date(a.last_action),
      won(a) ? "★".repeat(Number(a.stars)) : esc(a.outcome),
      duration(a.ms),
      String(a.hints),
      String(a.misses),
      String(a.undos),
      '<a href="#replay/' + a.id + '">Replay →</a>',
    ]),
  );
}
function profile(
  p: Player,
  rows: Attempt[],
  sessions: Session[],
  people: Map<string, Player>,
  session?: string,
) {
  const selected = sessions.find((s) => s.id === session);
  const filtered = selected
    ? rows.filter((a) => selected.attempts?.includes(a.id))
    : rows;
  const first = sessions.map((s) => s.started_at).sort()[0];
  return (
    '<a href="#players">← Players</a> ' +
    badge(p.presence) +
    " " +
    (p.presence === "playing" ? watch(p) : "") +
    section(
      "Player details",
      "<p>" +
        esc(p.email || "Guest") +
        " · " +
        esc(p.provider || "Guest profile") +
        "</p><p>First sign-in " +
        date(p.first_login) +
        " · Last sign-in " +
        date(p.login) +
        "</p><p>First session " +
        date(first) +
        " · Last move " +
        date(rows[0]?.last_action) +
        "</p>",
    ) +
    tiles({
      "Active time": duration(total(rows)),
      Sessions: sessions.length,
      "Maps won": wins(rows) + " / " + maps.length,
      Attempts: rows.length,
      "Unassisted wins": rows.filter((a) => won(a) && a.assisted === false)
        .length,
      "Three stars": rows.filter((a) => a.stars === 3).length,
      Hints: rows.reduce((n, a) => n + a.hints, 0),
      Misses: rows.reduce((n, a) => n + a.misses, 0),
      Restarts: rows.filter((a) => a.outcome === "restart").length,
    }) +
    section(
      "Campaign progress",
      '<div class="progress">' +
        maps
          .map((_, i) => {
            const list = rows.filter(
              (a) => a.mode === "campaign" && a.map === i + 1,
            );
            const best = Math.max(0, ...list.map((a) => Number(a.stars)));
            const text =
              i +
              1 +
              "<br>" +
              (best
                ? "★".repeat(best) +
                  (list.some((a) => won(a) && !a.assisted) ? " ✓" : "")
                : list.some((a) => a.outcome === "playing")
                  ? "Open"
                  : list.length
                    ? "Tried"
                    : "–");
            return list.length
              ? '<a class="' +
                  (best ? "complete" : "") +
                  '" href="#replay/' +
                  list[0].id +
                  '">' +
                  text +
                  "</a>"
              : "<span>" + text + "</span>";
          })
          .join("") +
        "</div><p>✓ Unassisted win · Select a map to review its latest attempt.</p>",
    ) +
    section(
      "Sessions",
      table(
        "Start|Last action|Device|Active|Attempts|Wins",
        sessions.map((s) => [
          '<a href="#player/' +
            p.id +
            "/" +
            s.id +
            '">' +
            date(s.started_at) +
            "</a>",
          date(s.last_action),
          esc(
            [s.device, s.os, s.browser].filter(Boolean).join(" · ") ||
              "Unknown",
          ),
          duration(s.ms),
          String(s.attempts?.length ?? 0),
          String(rows.filter((a) => a.session_id === s.id && won(a)).length),
        ]),
      ),
    ) +
    section(
      selected
        ? 'Session attempts · <a href="#player/' + p.id + '">Show all</a>'
        : "All attempts",
      attemptsTable(filtered, people),
    )
  );
}
function liveTable(list: Player[], latest: (p: Player) => Attempt | undefined) {
  return table(
    "Player|Board|Latest map|Last move|Lives|Found|Hints|Active|Heartbeat",
    list.map((p) => {
      const a = latest(p);
      return [
        who(p),
        watch(p),
        a ? details(a) : "—",
        a ? esc(a.action) + " · " + date(a.last_action) : "—",
        esc(a?.lives),
        esc(a?.finds),
        esc(a?.hints),
        a ? duration(a.ms) : "—",
        date(p.heartbeat_at),
      ];
    }),
  );
}
function mapReport(rows: Attempt[], all: Attempt[]) {
  const first = new Set(
    group([...all].sort(byDate), (a) => a.player_id + mapKey(a)).map(
      ([, g]) => g[0].id,
    ),
  );
  const groups = group(rows, mapKey).sort((a, b) => a[1][0].map - b[1][0].map);
  return table(
    "Map & layout|Players|Attempts|First win rate|Wins / attempts|Players won|Mean win|Median win|Hints / try|Misses / try|Restarts|Solo wins|★ / ★★ / ★★★|No later map",
    groups.map(([, list]) => {
      const count = list.length,
        done = list.filter(won),
        initial = list.filter((a) => first.has(a.id));
      const times = done.map((a) => a.ms).sort((a, b) => a - b),
        mid = Math.floor(times.length / 2);
      const stalled = group(list, (a) => a.player_id).filter(
        ([id]) =>
          !all.some(
            (a) =>
              a.player_id === id &&
              a.mode === list[0].mode &&
              a.map > list[0].map,
          ),
      ).length;
      return [
        details(list[0]),
        String(unique(list)),
        String(count),
        rate(initial.filter(won).length, initial.length),
        rate(done.length, count),
        rate(unique(done), unique(list)),
        done.length ? duration(total(done) / done.length) : "—",
        done.length
          ? duration(
              (times[mid] + times[Math.floor((times.length - 1) / 2)]) / 2,
            )
          : "—",
        (list.reduce((s, a) => s + a.hints, 0) / count).toFixed(1),
        (list.reduce((s, a) => s + a.misses, 0) / count).toFixed(1),
        String(list.filter((a) => a.outcome === "restart").length),
        rate(done.filter((a) => a.assisted === false).length, done.length),
        [1, 2, 3]
          .map((n) => done.filter((a) => a.stars === n).length)
          .join(" / "),
        String(stalled),
      ];
    }),
  );
}
let data: Snapshot;
let controller = new AbortController();
let active = false;
const zones = Intl.DateTimeFormat().resolvedOptions().timeZone;
function periodBounds() {
  const today = new Date(),
    start = new Date();
  if (period() === "Custom") return [input("from").value, input("to").value];
  if (period() === "All time") return ["", ""];
  start.setDate(
    today.getDate() -
      (period() === "Today" ? 0 : period() === "Last 7 days" ? 6 : 29),
  );
  return [day(start), day(today)];
}
function trends(rows: Attempt[], visits: Session[], from: string, to: string) {
  const activeDays = group(visits, (s) => day(new Date(s.started_at)));
  const counts = new Map(activeDays.map(([d, r]) => [d, unique(r)]));
  const completed = new Map(
    group(rows.filter(won), (a) => day(new Date(a.last_action))).map(
      ([d, r]) => [d, r.length],
    ),
  );
  const days = [...new Set([...counts.keys(), ...completed.keys()])].sort();
  if (from && to && Date.parse(to) - Date.parse(from) <= 366 * 86400000) {
    days.length = 0;
    for (
      let d = new Date(from + "T12:00:00");
      day(d) <= to;
      d.setDate(d.getDate() + 1)
    )
      days.push(day(d));
  }
  return (
    '<div class="pair">' +
    [counts, completed]
      .map((values, i) => {
        const max = Math.max(1, ...values.values());
        return section(
          i ? "Maps completed" : "Daily players",
          '<div class="chart">' +
            days
              .map((d) => {
                const n = values.get(d) ?? 0;
                return (
                  '<div title="' +
                  d +
                  " · " +
                  n +
                  '"><b>' +
                  n +
                  '</b><i style="height:' +
                  Math.max(2, (100 * n) / max) +
                  'px"></i><small>' +
                  d.slice(5) +
                  "</small></div>"
                );
              })
              .join("") +
            "</div>",
        );
      })
      .join("") +
    "</div>"
  );
}
async function render(signal: AbortSignal) {
  const [view = "overview", id, sub] = route();
  const page = view || "overview";
  const tab =
    (
      {
        player: "players",
        watch: "live",
        replay: "players",
        map: "maps",
      } as Record<string, string>
    )[page] ?? page;
  nav.innerHTML = Object.entries(pages)
    .map(
      ([key, label], i) =>
        '<a href="#' +
        key +
        '" ' +
        (key === tab ? 'aria-current="page"' : "") +
        '><span aria-hidden="true">' +
        ["◫", "◎", "◉", "◇", "▥", "✉"][i] +
        "</span>" +
        label +
        "</a>",
    )
    .join("");
  title.textContent = pages[page] || "Details";
  el("filters").hidden = !["overview", "maps", "map", "engagement"].includes(
    page,
  );
  el("directory").hidden = page !== "players";
  el("dates").hidden = period() !== "Custom";
  const people = new Map(data.players.map((p) => [p.id, p]));
  const list = data.attempts.filter((a) => people.has(a.player_id));
  const latest = (p: Player) => list.find((a) => a.player_id === p.id);
  const sessions = data.sessions.filter((s) => people.has(s.player_id));
  const filtered = data.players.filter(
    (p) =>
      (input("self").checked || !p.owner) &&
      (input("kind").value === "Everyone" ||
        (input("kind").value === "Guests") === !p.account),
  );
  const ids = new Set(filtered.map((p) => p.id));
  const all = list.filter((a) => ids.has(a.player_id));
  const [from, to] = periodBounds();
  if (
    !el("filters").hidden &&
    period() === "Custom" &&
    (!from || !to || from > to)
  ) {
    content.textContent = "Choose a valid start and end date.";
    return;
  }
  const inside = (s: string) => {
    const d = day(new Date(s));
    return (!from || d >= from) && (!to || d <= to);
  };
  const rows = all.filter((a) => inside(a.last_action));
  const visits = sessions.filter(
    (s) => ids.has(s.player_id) && inside(s.started_at),
  );
  const live = data.players.filter((p) => p.presence === "playing");
  const note =
    "<footer>Local time · " +
    esc(zones) +
    " · Sessions grouped by start, attempts by last move. Wins require confirmed stars. Current presence is independent of the date filter.</footer>";
  const missing = () => {
    content.innerHTML =
      '<p>Record unavailable. <a href="#overview">Return to overview</a></p>';
  };
  if (page === "overview") {
    const online = live.filter((p) => ids.has(p.id));
    const events = rows
      .slice(0, 15)
      .map((a) => ({
        at: a.last_action,
        text:
          who(people.get(a.player_id)!) +
          " · " +
          (won(a) ? "Won " + a.stars + " ★" : esc(a.action)) +
          " · " +
          details(a),
      }));
    for (const p of filtered)
      if (p.first_login && inside(p.first_login))
        events.push({ at: p.first_login, text: who(p) + " · First sign-in" });
    content.innerHTML =
      tiles({
        "Playing now": online.length,
        "Active players": unique(visits),
        "New accounts": filtered.filter(
          (p) => p.first_login && inside(p.first_login),
        ).length,
        "Active time": duration(total(visits)),
      }) +
      (!visits.length &&
      !input("self").checked &&
      sessions.some(
        (s) => people.get(s.player_id)?.owner && inside(s.started_at),
      )
        ? '<div class="hint">Only your account has sessions in this period. Select <b>Include my activity</b> to see them.</div>'
        : "") +
      trends(rows, visits, from, to) +
      section("Playing now", liveTable(online, latest)) +
      section(
        "Recent activity",
        table(
          "Time|Latest move per attempt or first sign-in",
          events
            .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
            .slice(0, 12)
            .map((e) => [date(e.at), e.text]),
        ),
      ) +
      note;
  } else if (page === "players") {
    const device = el("device") as HTMLSelectElement,
      value = device.value;
    device.replaceChildren(
      ...[
        "All devices",
        ...new Set(sessions.map((s) => s.device).filter(Boolean)),
      ].map((v) => new Option(v, v)),
    );
    device.value = value;
    const directory = data.players
      .filter(
        (p) =>
          (p.name + " " + (p.email ?? ""))
            .toLowerCase()
            .includes(input("search").value.trim().toLowerCase()) &&
          (input("status").value === "Any status" ||
            p.presence === input("status").value) &&
          (device.selectedIndex <= 0 ||
            sessions.some(
              (s) => s.player_id === p.id && s.device === device.value,
            )),
      )
      .map((p) => {
        const attempts = list.filter((a) => a.player_id === p.id);
        const last = attempts[0]?.last_action;
        return {
          p,
          last,
          time: total(attempts),
          wins: wins(attempts),
          sort: [
            Date.parse(last) || 0,
            Date.parse(p.first_login || "") || 0,
            wins(attempts),
            total(attempts),
          ][(el("order") as HTMLSelectElement).selectedIndex],
        };
      })
      .sort((a, b) => b.sort - a.sort);
    content.innerHTML = section(
      directory.length + " profiles",
      table(
        "Player|Account|Status|First sign-in|Maps won|Play time|Last move",
        directory.map(({ p, last, time, wins }) => [
          who(p),
          esc(p.email ?? (p.account ? "Account" : "Guest")),
          badge(p.presence),
          date(p.first_login),
          String(wins),
          duration(time),
          date(last),
        ]),
      ),
    );
  } else if (page === "player" || page === "account") {
    const p =
      page === "player"
        ? people.get(id)
        : data.players.find((p) => p.account === id);
    if (!p) return missing();
    title.textContent = p.name;
    content.innerHTML = profile(
      p,
      list.filter((a) => a.player_id === p.id),
      sessions.filter((s) => s.player_id === p.id),
      people,
      sub,
    );
  } else if (page === "live") {
    content.innerHTML =
      section("Playing now", liveTable(live, latest)) +
      section(
        "Recently active",
        liveTable(
          data.players.filter((p) => p.presence === "recent"),
          latest,
        ),
      ) +
      "<footer>Playing within two minutes of a heartbeat · Recent within 15 minutes. Watch follows the last synced position.</footer>";
  } else if (page === "replay" || page === "watch") {
    const follow = page === "watch";
    const a = follow
      ? list.find((x) => x.player_id === id)
      : list.find((x) => x.id === id);
    if (!a) {
      content.textContent = "Waiting for the first synced move…";
      return;
    }
    const p = people.get(a.player_id)!;
    title.textContent = (follow ? "Watch · " : "Replay · ") + p.name;
    const options = list.filter((x) => x.player_id === p.id && x.map === a.map);
    content.innerHTML =
      who(p) +
      " · " +
      details(a) +
      " · " +
      badge(p.presence) +
      section(
        "Map " + a.map + " · " + esc(a.outcome),
        "<p>Last sync " +
          date(a.received) +
          " · " +
          duration(a.ms) +
          " active · " +
          a.hints +
          " hints</p>" +
          (follow
            ? "<p>Latest saved position · refreshes every 10 seconds</p>"
            : '<select id="attempt" aria-label="Switch attempt">' +
              options
                .map(
                  (x, i) =>
                    '<option value="' +
                    x.id +
                    '" ' +
                    (a === x ? "selected" : "") +
                    ">Attempt " +
                    (options.length - i) +
                    " · " +
                    date(x.started_at) +
                    " · " +
                    esc(x.outcome) +
                    "</option>",
                )
                .join("") +
              "</select>") +
          '<div id="replay">Loading moves…</div>',
      );
    if (!follow)
      el("attempt").onchange = () =>
        (location.hash = "replay/" + input("attempt").value);
    await replay(a, follow, signal);
  } else if (page === "maps") {
    content.innerHTML =
      section("Difficulty by map", mapReport(rows, all)) +
      "<p>Open a map for heatmaps and replays. First win rate uses each player’s first attempt on that layout. No later map counts players without a higher map in this mode, including unfinished runs.</p>" +
      note;
  } else if (page === "map") {
    const sample = list.find((a) => a.id === id);
    if (!sample) return missing();
    const groupRows = rows.filter((a) => mapKey(a) === mapKey(sample));
    title.textContent = "Map " + mapKey(sample);
    content.innerHTML =
      '<a href="#maps">← All maps</a>' +
      section("Performance", mapReport(groupRows, all)) +
      (groupRows.length
        ? '<section id="heat">Loading heatmap…</section>'
        : "<p>Check your period and owner filters to see attempts.</p>") +
      section("Attempts", attemptsTable(groupRows, people)) +
      note;
    if (groupRows.length) await heatmap(groupRows, signal);
  } else if (page === "engagement") {
    const returning = group(visits, (s) => s.player_id).filter(
      ([p, group]) =>
        group.length > 1 ||
        sessions.some(
          (s) => s.player_id === p && s.started_at < group[0].started_at,
        ),
    ).length;
    const campaign = rows.filter((a) => a.mode === "campaign");
    content.innerHTML =
      tiles({
        "Unique players": unique(visits),
        "Returning players": rate(returning, unique(visits)),
        "Mean session": visits.length
          ? duration(total(visits) / visits.length)
          : "—",
        "Maps per session": visits.length
          ? (
              visits.reduce(
                (n, s) =>
                  n +
                  new Set(
                    list
                      .filter((a) => s.attempts?.includes(a.id))
                      .map((a) => a.map),
                  ).size,
                0,
              ) / visits.length
            ).toFixed(1)
          : "—",
      }) +
      trends(rows, visits, from, to) +
      '<div class="pair">' +
      section(
        "Session starts by hour",
        bars(
          Array.from({ length: 24 }, (_, i) => [
            i + ":00",
            visits.filter((s) => new Date(s.started_at).getHours() === i)
              .length,
          ]),
        ),
      ) +
      section(
        "Sessions by device",
        bars(
          group(visits, (s) => s.device || "Unknown").map(([label, r]) => [
            label,
            r.length,
          ]),
        ),
      ) +
      "</div>" +
      section(
        "Campaign reach · unique players",
        bars(
          maps.map((_, i) => [
            "Map " + (i + 1),
            unique(campaign.filter((a) => a.map === i + 1)),
          ]),
        ),
      ) +
      note;
  } else if (page === "notifications") {
    content.innerHTML =
      section(
        "First sign-in alerts",
        table(
          "Player|First sign-in|Status|Attempts|Accepted|Next check|Last issue",
          data.notifications.map((n) => [
            '<a href="#account/' +
              n.account_id +
              '">' +
              esc(n.name || n.email) +
              "</a>",
            date(n.first_seen),
            badge(n.status),
            String(n.mail_attempts),
            date(n.sent_at),
            n.sent_at || n.status === "Review" ? "—" : date(n.retry_at),
            esc(n.mail_error),
          ]),
        ),
      ) +
      "<footer>Accepted means Resend acknowledged the message. Inbox delivery is tracked separately.</footer>";
  } else missing();
}
let poll = 0;
async function refresh(reload = true, background = false) {
  if (background && route()[0] === "replay") {
    const current = controller.signal;
    try {
      await report("overview", current);
      el("stamp").textContent = "Recorded replay · " + zones;
    } catch (e) {
      if (current.aborted) return;
      if ([401, 403].includes((e as { status: number }).status)) {
        location.replace("/");
        return;
      }
      el("stamp").textContent = "Unable to refresh · offline";
    }
    if (!current.aborted)
      poll = window.setTimeout(() => void refresh(true, true), 30000);
    return;
  }
  controller.abort();
  controller = new AbortController();
  const signal = controller.signal;
  clearTimeout(poll);
  active = true;
  try {
    const layer = el("layer") ? input("layer").value : null;
    const priorScroll = Array.from(
      document.querySelectorAll(".scroll,.chart,.bars"),
    ).map((e) => [e.scrollTop, e.scrollLeft]);
    if (reload || !data) {
      const next = await report<Snapshot>("snapshot", signal);
      if (signal.aborted) return;
      data = next;
      el("stamp").textContent =
        "Updated " + new Date().toLocaleTimeString() + " · " + zones;
    }
    await render(signal);
    if (!signal.aborted && reload) {
      if (layer && el("layer")) {
        input("layer").value = layer;
        el("layer").dispatchEvent(new Event("change"));
      }
      document.querySelectorAll(".scroll,.chart,.bars").forEach((e, i) => {
        if (priorScroll[i]) e.scrollTo(priorScroll[i][1], priorScroll[i][0]);
      });
    }
  } catch (error) {
    if (signal.aborted) return;
    if ([401, 403].includes((error as { status: number }).status)) {
      document.querySelector("main")!.innerHTML =
        '<h1>Administrator access required</h1><a href="/">Return to sign in</a>';
      nav.replaceChildren();
      location.replace("/");
      return;
    }
    el("stamp").textContent = "Update failed · data may be stale";
    if (!data) content.textContent = "Reports unavailable. Try refreshing.";
  } finally {
    if (!signal.aborted) {
      active = false;
      poll = window.setTimeout(
        () => {
          if (!document.hidden) void refresh(true, true);
        },
        route()[0] === "watch" ? 10000 : 30000,
      );
    }
  }
}
if (!location.hash && location.pathname !== "/admin") {
  const [, , kind, id] = location.pathname.split("/");
  window.history.replaceState(
    null,
    "",
    "/admin#" + (kind === "accounts" ? "account" : "player") + "/" + id,
  );
}
input("from").value = periodBounds()[0];
input("to").value = day(new Date());
el("refresh").onclick = () => void refresh();
el("filters").onchange = () => void refresh(false);
el("directory").onchange = (e) => {
  if (e.target !== el("search")) void refresh(false);
};
el("search").oninput = () => void refresh(false);
window.onhashchange = () => {
  window.scrollTo(0, 0);
  void refresh();
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !active) {
    clearTimeout(poll);
    void refresh(true, true);
  }
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
void refresh();
