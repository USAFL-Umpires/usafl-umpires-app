/* USAFL Umpires hub: every screen, for the website and the phone app (same files, see native/).
   Live today: sign-in, the person's own profile, the Nationals 2027 sign-up and the committee's Applications.
   Everything else reads the sample data in hub-data.js. */
(function () {
  "use strict";

  // ---------- helpers ----------
  const { DATA: S, TRAINING } = window.HUB, { today, inDays, LADDER } = S, DAY = 864e5;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (d, o) => new Intl.DateTimeFormat("en-US", o).format(d);
  const dm = (d) => fmt(d, { day: "numeric", month: "short" }), full = (d) => fmt(d, { day: "numeric", month: "short", year: "numeric" }), my = (d) => fmt(d, { month: "short", year: "numeric" });
  const time = (d) => fmt(d, { hour: "numeric", minute: "2-digit" }).toLowerCase(), wday = (d) => fmt(d, { weekday: "long" });
  const ago = (n) => (n === 0 ? "Today" : n === 1 ? "Yesterday" : n + " days ago");
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : ""), plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const plus = (d, months) => { const x = new Date(d); x.setMonth(x.getMonth() + months); return x; };
  const daysTo = (d) => Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(today).setHours(0, 0, 0, 0)) / DAY);
  const daysSince = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso)) / DAY));
  const initials = (n) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${window.HUB_ICONS[n]}</svg>`;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  // Emailed links always open the website: the app signs in with the code from the same email.
  const BACK = NATIVE ? "https://usaflumpires.com/" : location.origin + location.pathname;
  // Store links go here once the apps are approved; "Get the app" stays hidden until then.
  const APP_LINKS = { ios: "", android: "" };

  // ---------- who is looking ----------
  const ROLES = { umpire: "Umpire", visitor: "Visiting Umpire", applicant: "Prospective Umpire", staff: "Committee" };
  const NAV = {
    umpire: [["home", "Home", "house"], ["games", "Games", "calendar"], ["training", "Training", "graduation-cap"], ["accreditation", "Accreditation", "award"]],
    visitor: [["home", "Home", "ticket"], ["checklist", "Checklist", "list-checks"], ["trip", "Trip", "plane"]],
    applicant: [["home", "Home", "house"], ["application", "My EOI", "file-text"], ["training", "Training", "graduation-cap"], ["steps", "First steps", "list-checks"]],
    staff: [["home", "Home", "house"], ["applications", "Nationals 2027", "plane"], ["documents", "Documents", "shield-check"], ["members", "Members", "users"]],
  };
  let role = ROLES[store.get("usafl.hub.previewRole")] ? store.get("usafl.hub.previewRole") : "umpire";
  let mode = "gate", me = null; // gate = signed out, loading, live = signed in, preview = sample data only
  const LIVE_ROLE = { applicant: "applicant", umpire: "umpire", coach: "staff", admin: "staff" };
  // view: in, join, forgot, mail (an email is on its way; `mail` says which) or new (choosing a password after a reset link)
  // Someone new only ever sees real information. News, training and first steps aren't connected yet, so they don't get those pages.
  // newcomer = has an account but hasn't sent an expression of interest yet.
  const realOnly = () => mode === "live" && me.role === "applicant", newcomer = () => realOnly() && role === "applicant";
  const navFor = () => (newcomer() ? [] : NAV[role]);
  const gate = { view: "in", email: "", mail: "", error: "", notice: "", busy: false };
  function roleTitle() {
    if (mode === "live" && role === LIVE_ROLE[me.role]) { if (me.role === "admin") return "Committee Admin"; if (me.role === "coach") return "Umpire Coach"; }
    if (role === "staff") return "Committee Admin";
    if (role !== "umpire") return ROLES[role];
    const d = S.profile.disciplines.filter((x) => x !== "coach");
    return d.length ? d.map(cap).join(" and ") + " Umpire" : "Umpire";
  }
  function useProfile(row) {
    me = row; const name = row.full_name || row.email.split("@")[0];
    S.profile = { full_name: name, preferred_name: row.preferred_name || name.split(" ")[0], email: row.email, phone: row.phone || "", city: row.city || "", state: row.state || "", home_club: row.home_club || "", disciplines: row.disciplines || [], bio: row.bio || "", avatar_path: row.avatar_path || "", photo: Hub.photoUrl(row.avatar_path) };
  }
  const parts = () => location.hash.replace(/^#\/?/, "").split("/"), route = () => parts()[0] || "home";
  const ui = { games: "upcoming", train: "all", apps: "waiting", stage: "", disc: "", find: "", docs: "waiting", mem: "all", q: "" };

  // ---------- small parts ----------
  const title = (t, side = "") => `<div class="title"><h1>${esc(t)}</h1>${side}</div>`;
  const seg = (key, opts) => `<div class="seg" role="group" aria-label="Show">${opts.map((o) => `<button data-ui="${key}=${o[0]}" aria-pressed="${o[0] === ui[key]}">${o[1]}${o[2] != null ? `<span class="n">${o[2]}</span>` : ""}</button>`).join("")}</div>`;
  // Club badge on a white disc, so every logo reads on any colour. Unknown clubs get initials.
  const club = (n) => `<span class="club">${S.CLUBS[n] ? `<img src="img/clubs/${S.CLUBS[n]}.webp" alt="" />` : esc(initials(n))}</span>`;
  const clubs = (a) => (a.home ? `<span class="clubs" aria-hidden="true">${club(a.home)}${club(a.away)}</span>` : "");
  // Dots that grow towards the corner of the orange card: the same dots the globe is drawn with.
  const grain = (() => { let c = ""; for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) { const k = 1 - Math.hypot(17 - x, 17 - y) / 17; if (k > 0.06) c += `<circle cx="${x * 18 + 9}" cy="${y * 18 + 9}" r="${(k * 7.4).toFixed(1)}"/>`; } return `<svg class="grain" viewBox="0 0 324 324" aria-hidden="true">${c}</svg>`; })();
  const line = (f, label) => `<div class="line" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(f * 100)}" aria-label="${esc(label)}"><i style="transform:scaleX(${f})"></i></div>`;
  const face = (n, cls = "soft", photo = "") => photo ? `<span class="face ${cls} pic" aria-hidden="true"><img src="${esc(photo)}" alt="" /></span>` : `<span class="face ${cls}" aria-hidden="true">${esc(initials(n))}</span>`;
  const dateBlock = (d) => `<span class="date"><b>${d.getDate()}</b><span>${fmt(d, { month: "short" })}</span></span>`;
  const checks = (list, key) => `<div class="checks">${list.map((o) => `<button class="check" role="checkbox" aria-checked="${o.done}" data-check="${key}:${(key === "visit" ? S.visitSteps : S.onboarding).indexOf(o)}"><span class="box">${icon("check")}</span><span><b>${esc(o.title)}</b>${o.body && !o.done ? `<span class="sub">${esc(o.body)}</span>` : ""}</span></button>`).join("")}</div>`;
  const game = (a) => (a.home ? `${a.home} v ${a.away}` : a.title);

  // ---------- training state (kept on this device until learning_assignments is connected) ----------
  const trained = store.get("usafl.hub.training") || {}; // id -> { at: card index, done: bool }
  const modState = (m) => { const t = trained[m.id] || {}; return { at: t.at || 0, done: t.done || (!!m.done && t.done !== false) }; };
  const modPart = (m) => { const t = modState(m); return t.done ? 1 : t.at / m.cards.length; };
  const modsFor = () => TRAINING.filter((m) => (role === "visitor" ? true : !m.visitor)).sort((a, b) => (role === "visitor" ? (b.visitor ? 1 : 0) - (a.visitor ? 1 : 0) : 0));
  const nextMod = () => { const open = modsFor().filter((m) => !modState(m).done); return open.find((m) => modState(m).at) || open.sort((a, b) => (a.assigned || 9e15) - (b.assigned || 9e15))[0]; };

  // ---------- home ----------
  const top = (label, side = "") => `<div class="k"><span>${label}</span>${side}</div>`, go45 = () => `<span class="go-dot">${icon("arrow-right", "sm")}</span>`;
  const fig = (n, small = "") => `<div class="fig"><span>${n}</span>${small ? `<small>${small}</small>` : ""}</div>`;
  const reelTile = (cls, label = "What we've been up to") => `<button class="tile dark film-tile ${cls}" data-reel><div class="push" style="width:100%"><h2>${label}</h2><i class="play">${icon("play")}</i></div></button>`;
  const art = window.HUB_ART, beside = (pic, html) => `<div class="beside"><div>${html}</div>${art(pic)}</div>`;
  const dots = (list) => { const now = list.findIndex((x) => !x); return `<div class="dots" aria-hidden="true">${list.map((x, i) => `<i class="${x ? "on" : i === now ? "now" : ""}"></i>`).join("")}</div>`; };
  // A half ring in equal parts: one part per requirement, orange where something is missing.
  function arc(list, mid) {
    const n = list.length, gap = n > 1 ? 14 : 0, span = (180 - gap * (n - 1)) / n, pt = (a) => { const r = ((180 - a) * Math.PI) / 180; return `${(100 + 90 * Math.cos(r)).toFixed(1)} ${(100 - 90 * Math.sin(r)).toFixed(1)}`; };
    return `<div class="arc"><svg viewBox="0 0 200 108" aria-hidden="true">${list.map((k, i) => { const a = i * (span + gap); return `<path class="${k}" d="M${pt(a)} A90 90 0 0 1 ${pt(a + span)}" />`; }).join("")}</svg>${mid}</div>`;
  }
  const steps = (lv) => `<div class="dots" role="img" aria-label="Level ${lv + 1} of 4">${LADDER.map((_, i) => `<i class="${i === lv ? "now" : i < lv ? "on" : ""}"></i>`).join("")}</div>`;
  const trainTile = (cls) => { const m = nextMod(); return `<a class="tile ${cls}" href="${m ? "#/training/" + m.id : "#/training"}">${top("Training", go45())}<div class="push">${m ? `${beside("whistle", `<h2>${esc(m.title)}</h2><p style="margin-top:6px">${m.assigned && role === "umpire" ? `Due ${dm(m.assigned)}` : m.min + " min"}</p>`)}${dots(m.cards.map((_, i) => i < modState(m).at))}` : "<h2>All done</h2>"}</div></a>`; };

  function homeUmpire() {
    const a = S.appointments[0], ev = S.events.find((e) => e.published), when = a ? a.starts_at : ev && ev.starts_on, n = when ? Math.max(0, daysTo(when)) : 0;
    const best = S.accreditations.slice().sort((x, y) => y.level - x.level)[0], due = S.compliance.find((c) => c.status === "missing"), ok = S.compliance.filter((c) => c.status === "approved").length;
    const months = S.byMonth, hi = Math.max(...months), busy = months.indexOf(hi), name = (i) => fmt(new Date(2026, i, 1), { month: "short" });
    const big = `<div class="big"><b>${n}</b><span>${n === 1 ? "day" : "days"}</span></div>`;
    const hero = a ? `${top("Next game")}<div class="versus">${clubs(a)}${big}</div><h1 class="push">${esc(game(a))}</h1><p class="when">${fmt(a.starts_at, { weekday: "short" })} ${dm(a.starts_at)}, ${time(a.starts_at)}<br />${cap(a.position)} Umpire, ${esc(a.venue)}</p><div class="acts"><a class="btn ink" href="#/games/${a.id}" data-ui="games=upcoming">Game details</a><a class="btn" href="${ics(a)}" download="usafl-game.ics">${icon("calendar-plus", "sm")} Calendar</a></div>`
      : ev ? `${top("Next tournament")}<h1>${esc(ev.name)}</h1><p class="when">${dm(ev.starts_on)}, ${esc(ev.location)}</p>${big}<div class="acts"><a class="btn ink" href="#/games" data-ui="games=season">See the season</a></div>`
      : `${top("Next game")}<h1>Off-season</h1><p class="when">Nothing on the calendar yet</p><div class="acts push"><a class="btn ink" href="#/training">Go to training</a></div>`;
    const soon = S.appointments.slice(1).map((g) => [g.starts_at, game(g), "upcoming", g]).concat(S.events.filter((e) => e.published && !S.appointments.some((g) => g.event === e.name) && (a || e !== ev)).map((e) => [e.starts_on, e.name, "season"])).sort((x, y) => x[0] - y[0]).slice(0, 3);
    return `<div class="bento"><section class="tile hot match s5 tall">${grain}${hero}</section>
      <a class="tile s7" href="#/games" data-ui="games=played">${top("Games this year", go45())}<div class="side-by">${fig(S.gamesThisYear)}<div class="chart" role="img" aria-label="${esc(`Busiest month ${name(busy)}, ${hi} games`)}">${months.map((v, i) => `<div class="${i === busy ? "on" : ""}" style="--b:${v ? Math.round((v / hi) * 92) + 12 : 8}px"><em>${v}</em><i></i>${name(i)[0]}</div>`).join("")}</div></div></a>
      <a class="tile sand s4 half" href="#/accreditation">${top("Requirements", go45())}${arc(S.compliance.map((c) => (c.status === "approved" ? "on" : c.status === "missing" ? "miss" : "")).sort().reverse(), fig(`${ok}/${S.compliance.length}`))}${due ? `<p style="margin-top:16px;text-align:center;font-weight:500">${esc(due.name)} due ${dm(due.due)}</p>` : ""}</a>
      <a class="tile s3 half" href="#/accreditation">${top(`${cap(best.discipline)} Umpire`, go45())}<div class="push">${beside("medal", `<h2>${esc(LADDER[best.level])}</h2>`)}${steps(best.level)}</div></a>
      ${trainTile("s5")}
      <section class="tile s4">${top("Coming up")}<div class="lines push">${soon.map((x) => `<a href="#/games" data-ui="games=${x[2]}"><span class="who">${x[3] ? clubs(x[3]) : ""}<span class="cut">${esc(x[1])}</span></span><span>${dm(x[0])}</span></a>`).join("") || `<p class="empty">Nothing else yet</p>`}</div></section>
      ${reelTile("s3")}</div>`;
  }
  const track = (list, at) => `<ol class="track">${list.map((t, i) => `<li class="${i < at ? "done" : i === at ? "now" : ""}"${i === at ? ' aria-current="step"' : ""}>${t}</li>`).join("")}</ol>`;
  const homeNewcomer = () => `<div class="bento"><section class="tile hot match s5 tall">${grain}${top("Nationals 2027")}<h1>Coming over from Australia?</h1><p class="when">${NATS.dates}<br />${NATS.place}</p><div class="push" style="position:relative;z-index:1"><div class="acts"><a class="btn ink" href="#/visit">Express interest</a></div></div></section>
      <a class="tile s7" href="mailto:liam.usafl@gmail.com?subject=Umpiring%20in%20the%20US">${top("Umpiring in the US", go45())}<div class="push">${beside("whistle", "<h2>Email us to get started</h2>")}</div></a>
      <section class="tile sand s4">${top("Nationals 2027")}<div class="push">${beside("calendar", fig(daysTo(NATS.starts), "days"))}</div></section>${reelTile("s3 fill", "See what last year was like")}</div>`;
  function homeApplicant() {
    if (newcomer()) return homeNewcomer();
    const A = S.application, gone = A.status === "withdrawn", next = S.onboarding.find((o) => !o.done), n = S.onboarding.filter((o) => o.done).length;
    return `<div class="bento"><section class="tile hot match s5 tall">${grain}${top("Your expression of interest")}<h1>${gone ? "Withdrawn" : A.status === "approved" ? "You're in" : "With the committee"}</h1>${gone ? "" : `<p class="when">Sent ${ago(A.submitted_days).toLowerCase()}</p>`}<div class="push" style="position:relative;z-index:1">${gone ? "" : track(["Sent", "In review", "Decision"], ["submitted", "under_review", "approved"].indexOf(A.status))}<div class="acts"><a class="btn ink" href="#/application">${gone ? "Send it again" : "See your answers"}</a></div></div></section>
      <a class="tile s7" href="#/steps">${top("First steps", go45())}<div class="push">${beside("list", `<h2>${next ? esc(next.title) : "All done"}</h2>`)}${dots(S.onboarding.map((o) => o.done))}<p class="num" style="margin-top:12px">${n} of ${S.onboarding.length}</p></div></a>
      ${trainTile("sand s4")}${reelTile("s3 fill")}</div>`;
  }
  function homeVisitor() {
    const st = S.visitStatus, next = S.visitSteps.find((s) => !s.done), p = PORTS[S.visit.state];
    return `<div class="bento"><div class="tile pass s5">${ticket(S.profile.full_name, S.visit, readiness())}</div>
      <a class="tile globe-tile s7 tall" href="#/trip">${`<canvas id="trip-globe" data-r="0.44" data-cy="0.54" aria-hidden="true"></canvas>`}${top("Your trip", go45())}${p ? `<div class="odo"><b>${Math.round(tripGlobeKm(p)).toLocaleString("en-US")} km</b><span>from ${p.name}</span></div>` : ""}</a>
      <a class="tile clay s5" href="#/checklist">${top("Next", go45())}<div class="push">${beside(next ? next.art || "list" : "plane", `<h2>${next ? esc(next.title) : "You're ready to go"}</h2>`)}</div></a>
      <section class="tile sand s4 half">${top("Nationals 2027")}<div class="push">${beside("calendar", fig(daysTo(NATS.starts), "days"))}</div></section>
      ${st === "declined" || st === "withdrawn" ? `<section class="tile s5 half">${top("Your spot")}<div class="push">${beside("flags", `<h2>${st === "declined" ? "Not this time" : "Withdrawn"}</h2>`)}</div></section>` : `<button class="tile s5 half" data-coming aria-haspopup="dialog">${top("Are you coming?", `<span class="chip">Change</span>`)}<div class="push" style="width:100%">${beside("flags", `<h2>${S.visitStage == null ? "Let us know" : STAGES[S.visitStage][0]}</h2>`)}${dots(STAGES.map((_, i) => S.visitStage != null && (i < S.visitStage || S.visitStage === 3)))}</div></button>`}
      ${reelTile("s3 fill", "See what last year was like")}</div>
      ${S.visitMessage ? `<div class="said" style="background:var(--bg);margin-top:12px"><b>From the committee</b>${esc(S.visitMessage)}</div>` : ""}`;
  }
  function homeStaff() {
    const d = S.docsWaiting, n = d.length, all = TRAINING.filter((m) => m.stats[0]), sum = (k) => all.reduce((t, m) => t + m.stats[k], 0), look = S.members.filter((m) => memIssues(m).length), R = S.roster;
    const nat = S.applications.filter((a) => a.track), latest = nat.slice().sort((a, b) => a.days - b.days).slice(0, 3), worst = Math.max(...d.map((x) => x.days), 0);
    return `<div class="bento"><section class="tile hot match s5 tall">${grain}${top("Committee")}<h1>${n ? "Waiting on you" : "All caught up"}</h1>${n ? `<p class="when">${plural(n, "document")} to check</p>` : ""}<div class="big"><b>${n}</b></div><div class="acts">${n ? `<a class="btn ink" href="#/documents">Check documents</a>` : ""}</div></section>
      <section class="tile s7">${top("Nationals 2027", `<a href="#/applications" aria-label="All Nationals 2027 EOIs">${go45()}</a>`)}<div class="lines push">${latest.map((a) => `<a href="#/applications/${a.id}"><span class="who">${face(a.name)}${esc(a.name)}</span><span>${stageName(a)}</span></a>`).join("") || `<p class="empty">No EOIs yet</p>`}</div></section>
      <a class="tile sand s4 half" href="#/training">${top("Training", go45())}${arc(all.map((m) => (m.stats[2] ? "miss" : "on")).sort().reverse(), fig(`${Math.round((sum(1) / sum(0)) * 100)}%`))}<p style="margin-top:16px;text-align:center;font-weight:500">${sum(2)} overdue</p></a>
      <a class="tile s3 half" href="#/documents">${top("Documents", go45())}<div class="push">${beside("papers", `${fig(d.length)}<p style="margin-top:10px">${d.length ? `Oldest ${ago(worst).toLowerCase()}` : "All checked"}</p>`)}</div></a>
      <section class="tile s7">${top("Umpires", `<a href="#/members" aria-label="All members">${go45()}</a>`)}<div class="push">${fig(R.field + R.boundary + R.goal)}<div class="split-bar">${["field", "boundary", "goal"].map((k) => `<a href="#/members" data-ui="mem=${k}" style="--n:${R[k]}"><i></i><span><b>${R[k]}</b>${cap(k)}</span></a>`).join("")}</div></div></section>
      <a class="tile clay s5 fill" href="#/members" data-ui="mem=look">${top("Members who need a look", go45())}<div class="push side-by" style="justify-content:space-between">${fig(look.length)}<span class="faces">${look.slice(0, 4).map((m) => face(m.name, "")).join("")}</span></div></a></div>`;
  }

  // ---------- games ----------
  // A one-event calendar file: works with Apple, Google and Outlook.
  function ics(a) {
    const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//USAFL Umpires//Hub//EN", "BEGIN:VEVENT", `UID:${a.id}-${z(a.starts_at)}@usaflumpires.com`, "DTSTAMP:" + z(new Date()), "DTSTART:" + z(a.starts_at), "DTEND:" + z(new Date(+a.starts_at + 72e5)), `SUMMARY:${cap(a.position)} Umpire: ${game(a)}`, `LOCATION:${a.venue}\\, ${a.place.replace(/,/g, "\\,")}`, "DESCRIPTION:" + a.event, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(t);
  }
  function viewGames(id) {
    const when = (a) => `${time(a.starts_at)}, ${esc(a.venue)}`;
    const open = (a) => `<details class="gig" ${a.id === id ? "open" : ""}><summary>${clubs(a)}<span class="grow"><b>${esc(game(a))}</b><span class="sub">${when(a)}</span></span><span class="tag">${cap(a.position)}</span><span class="turn">${icon("chevron-down")}</span></summary>
        <div class="more"><dl class="facts"><div><dt>You</dt><dd>${cap(a.position)} Umpire</dd></div><div><dt>With</dt><dd>${esc(a.with.join(", "))}</dd></div><div><dt>Where</dt><dd>${esc(a.venue)}, ${esc(a.place)}</dd></div><div><dt>Event</dt><dd>${esc(a.event)}</dd></div></dl>
        <div class="acts"><a class="btn main" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.place)}">${icon("navigation", "sm")} Directions</a><a class="btn" href="${ics(a)}" download="usafl-game.ics">${icon("calendar-plus", "sm")} Calendar</a></div></div></details>`;
    const head = title("Games", seg("games", [["upcoming", "Upcoming"], ["played", "Played", S.gamesThisYear], ["season", "Season"]]));
    if (ui.games === "upcoming" && S.appointments.length) {
      const days = [...new Set(S.appointments.map((a) => a.starts_at.toDateString()))];
      return head + days.map((d, i) => { const list = S.appointments.filter((a) => a.starts_at.toDateString() === d); return `<h2 class="sect" ${i ? "" : 'style="margin-top:0"'}>${wday(list[0].starts_at)}, ${dm(list[0].starts_at)}</h2><div class="rows">${list.map(open).join("")}</div>`; }).join("");
    }
    const body = ui.games === "upcoming" ? `<div class="none">${art("footy")}<p>No games yet. They show here as soon as you're appointed.</p></div>`
      : ui.games === "played" ? S.played.map((a) => `<div>${dateBlock(a.starts_at)}${clubs(a)}<span class="grow"><b>${esc(game(a))}</b><span class="sub">${esc(a.event)}</span></span><span class="tag">${cap(a.position)}</span></div>`).join("")
      : S.events.filter((e) => e.published).map((e) => `<div>${dateBlock(e.starts_on)}<span class="grow"><b>${esc(e.name)}</b><span class="sub">${esc(e.location)}</span></span>${S.appointments.some((a) => a.event === e.name) && role === "umpire" ? `<span class="tag">You're on</span>` : ""}</div>`).join("");
    return head + `<div class="rows">${body}</div>`;
  }

  // ---------- training ----------
  const pic = (m) => `<img src="img/training/${m.img}.webp" alt="" style="object-position:${m.focus}" loading="lazy" />`;
  const modMeta = (m) => `${m.for ? cap(m.for) + " Umpires" : "Everyone"}, ${m.min} min`;
  function viewTraining(id) {
    if (id) { const m = TRAINING.find((x) => x.id === id); if (m && role !== "staff") return player(m); }
    if (role === "staff") return title("Training") + `<div class="rows">${TRAINING.filter((m) => m.stats[0]).map((m) => `<div><span class="grow"><b>${esc(m.title)}</b><span class="sub">${m.stats[1]} of ${m.stats[0]} finished</span></span>${m.stats[2] ? `<span class="tag no">${m.stats[2]} overdue</span>` : ""}<span style="width:clamp(72px,20vw,200px)">${line(m.stats[1] / m.stats[0], m.title)}</span></div>`).join("")}</div><div style="margin-top:32px"><a class="btn" href="#/members">Assign training</a></div>`;
    const all = modsFor(), lead = nextMod(), rest = all.filter((m) => m !== lead && (ui.train === "all" || m.for === ui.train || !m.for));
    const going = lead && modState(lead).at;
    return title("Training") + (lead ? `<section class="lead"><div class="pic">${pic(lead)}</div><div class="body"><p class="meta">${modMeta(lead)}</p><h2>${esc(lead.title)}</h2>${lead.assigned && role === "umpire" ? `<p class="meta">Due ${dm(lead.assigned)}</p>` : ""}${line(modPart(lead), lead.title)}<a class="btn main" href="#/training/${lead.id}">${going ? "Keep going" : "Start"}</a></div></section>` : "") +
      `<div class="title" style="margin:56px 0 20px"><h2 class="sect" style="margin:0">${lead ? "More training" : "Everything you've finished"}</h2>${seg("train", [["all", "All"], ["field", "Field"], ["boundary", "Boundary"], ["goal", "Goal"]])}</div>
      <div class="mods">${rest.map((m) => `<a class="mod" href="#/training/${m.id}"><div class="pic">${pic(m)}</div><h3>${esc(m.title)}</h3><p>${modState(m).done ? icon("check", "sm") + "Finished" : modMeta(m)}</p></a>`).join("") || `<p class="empty">Nothing else here yet.</p>`}</div>`;
  }
  let play = null; // the open module: { id, at, pick, right, done }
  function player(m) {
    if (!play || play.id !== m.id) { const t = modState(m); play = { id: m.id, at: t.done ? 0 : t.at, pick: null, right: 0, asked: 0, done: false, fresh: true }; }
    const c = m.cards[play.at], n = m.cards.length, again = nextMod();
    let body, foot;
    if (play.done) {
      body = `<div class="finish">${play.asked ? arc(Array.from({ length: play.asked }, (_, i) => (i < play.right ? "on" : "miss")), fig(`${play.right}/${play.asked}`)) : `<span class="done-mark">${icon("check")}</span>`}<h1>${play.asked && play.right === play.asked ? "All correct" : "Finished"}</h1><p class="big">${esc(m.title)}</p><div class="acts">${again ? `<a class="btn main" href="#/training/${again.id}">Next: ${esc(again.title)}</a>` : ""}<a class="btn" href="#/training">Back to training</a></div></div>`; foot = "";
    } else if (c.q) {
      const ans = play.pick != null;
      body = `<p class="q">${esc(c.q)}</p><div class="opts">${c.o.map((o, i) => `<button class="choice ${ans ? (i === c.a ? "right" : i === play.pick ? "wrong" : "off") : ""}" data-answer="${i}" ${ans ? "disabled" : ""}><span class="grow">${esc(o)}</span><span class="tick">${icon(ans && i === play.pick && i !== c.a ? "x" : "check")}</span></button>`).join("")}</div><div class="why" role="status">${ans ? `<b>${play.pick === c.a ? "Correct" : "Not this time"}</b>${esc(c.why)}` : ""}</div>`;
      foot = `${play.at ? `<button class="btn" data-play="back">Back</button>` : ""}<button class="btn main" data-play="next" ${ans ? "" : "disabled"}>${play.at === n - 1 ? "Finish" : "Next"}</button>`;
    } else {
      body = `<h1>${esc(c.t)}</h1><p class="big">${esc(c.p)}</p>`;
      foot = `${play.at ? `<button class="btn" data-play="back">Back</button>` : ""}<button class="btn main" data-play="next">${play.at === n - 1 ? "Finish" : "Next"}</button>`;
    }
    return `<div class="player"><header><a class="icon-btn" href="#/training" aria-label="Close">${icon("x")}</a><div class="ticks" role="img" aria-label="Card ${Math.min(play.at + 1, n)} of ${n}">${m.cards.map((_, i) => `<i class="${play.done || i <= play.at ? "on" : ""}"></i>`).join("")}</div></header><div class="step ${play.fresh ? "in" : ""}">${body}</div><footer>${foot}</footer></div>`;
  }
  function playStep(act, val) {
    const m = TRAINING.find((x) => x.id === play.id); play.fresh = act !== "answer";
    if (act === "answer") { play.pick = +val; play.asked++; if (play.pick === m.cards[play.at].a) play.right++; }
    else { play.at += act === "next" ? 1 : -1; play.pick = null; }
    if (play.at >= m.cards.length) { play.at = m.cards.length - 1; play.done = true; trained[m.id] = { at: 0, done: true }; }
    else if (!modState(m).done) trained[m.id] = { at: play.at, done: false };
    store.set("usafl.hub.training", trained); render();
    if (act !== "answer") { const b = $(".player footer .main:not([disabled])") || $(".choice"); if (b) b.focus({ preventScroll: true }); scrollTo(0, 0); } else $(".player footer .main").focus({ preventScroll: true });
  }

  // ---------- accreditation ----------
  function viewAccreditation() {
    const level = (a) => `<section class="level"><div class="name">${art({ field: "whistle", boundary: "boundary", goal: "flags" }[a.discipline], "sm")}<h2>${cap(a.discipline)} Umpire</h2><p>${a.level < 0 ? "Ask your coach about an assessment" : `Valid to ${my(a.expires_on)}`}</p></div><p class="at">${a.level < 0 ? "Not started" : LADDER[a.level]}</p>
      <ol>${LADDER.map((l, i) => `<li class="${i === a.level ? "now" : i < a.level ? "on" : ""}" ${i === a.level ? 'aria-current="step"' : ""}>${i < a.level ? icon("check", "sm") : ""}<span>${l}</span></li>`).join("")}</ol></section>`;
    return title("Accreditation") + `<div class="card levels">${S.accreditations.map(level).join("")}</div>
      <h2 class="sect">Requirements</h2><ul class="rows">${S.compliance.map((c) => `<li><span class="grow"><b>${esc(c.name)}</b><span class="sub">${c.status === "approved" ? `Good until ${my(plus(c.completed, c.renew_months))}` : c.status === "pending_review" ? esc(c.file) : `Due ${dm(c.due)}`}</span></span>${c.status === "missing" ? `<label class="btn main">${icon("upload", "sm")} Upload<input type="file" class="sr" accept=".pdf,image/*" data-upload="${c.id}" /></label>` : `<span class="tag ${c.status === "approved" ? "ok" : ""}">${c.status === "approved" ? "Approved" : "With the committee"}</span>`}</li>`).join("")}</ul>
      <h2 class="sect">History</h2><ul class="rows">${S.accHistory.map((h) => `<li><span class="grow"><b>${cap(h.discipline)} Umpire, ${LADDER[h.level]}</b><span class="sub">Awarded by ${esc(h.by)}</span></span><span class="sub">${my(h.awarded_on)}</span></li>`).join("")}</ul>`;
  }

  // ---------- news ----------
  const AUDIENCE = { "": "Everyone", umpire: "Umpires", applicant: "Prospective Umpires" };
  const news = () => (realOnly() ? [] : S.announcements).filter((a) => role === "staff" || (!a.draft && (!a.audience || a.audience === (role === "visitor" ? "applicant" : role))));
  const unread = () => { const t = news().filter((a) => !a.draft)[0]; return t && store.get("usafl.hub.newsSeen") !== t.title; };
  function viewNews() {
    const t = news().filter((a) => !a.draft)[0]; if (t) store.set("usafl.hub.newsSeen", t.title);
    const list = news().slice().sort((a, b) => (b.draft ? 1 : 0) - (a.draft ? 1 : 0) || (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || a.days - b.days);
    return title("News", role === "staff" ? `<button class="btn main" data-write>${icon("pencil", "sm")} Write</button>` : "") + `<div class="feed">${list.map((a) => `<article><div class="m">${a.draft ? `<span class="tag">Draft</span>` : `<span>${ago(a.days)}</span>`}${a.pinned ? `<span class="tag">Pinned</span>` : ""}${role === "staff" ? `<span>To ${AUDIENCE[a.audience || ""]}</span>` : ""}</div><h2>${esc(a.title)}</h2><p>${esc(a.body)}</p>${a.draft ? `<div class="acts"><button class="btn" data-send="${S.announcements.indexOf(a)}">Send now</button></div>` : ""}</article>`).join("")}</div>`;
  }
  const writeSheet = () => sheet(`<h2>New post</h2><div class="form"><label class="field"><span>Title</span><input id="an-t" /></label><label class="field"><span>Message</span><textarea id="an-b" rows="5"></textarea></label><label class="field"><span>Send to</span><select id="an-a">${Object.keys(AUDIENCE).map((k) => `<option value="${k}">${AUDIENCE[k]}</option>`).join("")}</select></label></div><p class="err" id="an-e" role="alert" hidden style="margin-top:16px">Add a title and a message first</p><div class="acts"><button class="btn" data-post="draft">Save draft</button><button class="btn main" data-post="send">Send</button></div>`);

  // ---------- profile ----------
  // A photo is cropped to a square and shrunk on the device before it goes anywhere.
  let photoBusy = false;
  async function squarePhoto(file) {
    const img = await createImageBitmap(file), s = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = 512;
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.86));
    return blob && blob.type === "image/webp" ? blob : new Promise((r) => c.toBlob(r, "image/jpeg", 0.86));
  }
  async function setPhoto(file) {
    const P = S.profile, was = { photo: P.photo, avatar_path: P.avatar_path };
    if (file && !file.type.startsWith("image/")) return toast("That file isn't a photo");
    let blob = null;
    if (file) { try { blob = await squarePhoto(file); } catch (e) { return toast("Couldn't open that photo. Try a JPG or PNG."); } }
    P.photo = blob ? window.URL.createObjectURL(blob) : ""; photoBusy = mode === "live"; render();
    if (mode !== "live") return toast(blob ? "Photo added" : "Photo removed");
    try {
      const path = blob ? await Hub.uploadPhoto(blob) : null;
      await Hub.saveProfile({ avatar_path: path });
      if (was.avatar_path) Hub.removePhoto(was.avatar_path);
      P.avatar_path = path || ""; toast(blob ? "Photo saved" : "Photo removed");
    } catch (e) { Object.assign(P, was); toast("Couldn't save your photo. Try again."); }
    photoBusy = false; render();
  }
  function viewProfile() {
    const P = S.profile, f = (id, label, type = "text", x = "") => `<label class="field"><span>${label}</span><input type="${type}" id="pf-${id}" value="${esc(P[id])}" ${x} /></label>`, t = store.get("usafl.theme");
    return `<div class="me-top"><label class="me-photo" title="${P.photo ? "Change photo" : "Add a photo"}">${face(P.full_name, "", P.photo)}<span class="pen">${icon("pencil", "sm")}</span><input type="file" accept="image/*" id="pf-photo" class="sr" aria-label="${P.photo ? "Change your photo" : "Add a photo"}" ${photoBusy ? "disabled" : ""} /></label><div><h1>${esc(P.full_name)}</h1><p>${esc(roleTitle())}</p><div class="photo-acts"><label class="btn slim" for="pf-photo">${photoBusy ? "Saving photo" : P.photo ? "Change photo" : "Add a photo"}</label>${P.photo && !photoBusy ? `<button class="btn slim text" data-nophoto>Remove</button>` : ""}</div></div></div>
      <div class="me-grid"><section class="card"><div class="form">${f("full_name", "Full name", "text", 'autocomplete="name"')}${f("preferred_name", "Preferred name")}<label class="field"><span>Email</span><input type="email" value="${esc(P.email)}" readonly /></label>${f("phone", "Phone", "tel", 'autocomplete="tel"')}${f("city", "City")}${f("state", "State")}<div class="all">${f("home_club", role === "visitor" ? "League" : "Home club")}</div>
        <fieldset class="all"><legend>I umpire</legend><div class="pills">${["field", "boundary", "goal"].map((d) => `<label><input type="checkbox" data-disc="${d}" ${P.disciplines.includes(d) ? "checked" : ""} /><span>${cap(d)}</span></label>`).join("")}</div></fieldset>
        <div class="all"><button class="btn main" data-save>Save</button></div></div></section>
      <section class="card"><h2 class="sect">Settings</h2><div class="rows setting"><div><span class="grow"><b>Appearance</b></span><div class="seg" role="group" aria-label="Appearance">${[["light", "Light"], ["dark", "Dark"], ["", "Auto"]].map((o) => `<button data-theme="${o[0]}" aria-pressed="${(t || "") === o[0]}">${o[1]}</button>`).join("")}</div></div>
        ${!NATIVE && APP_LINKS.ios ? `<a href="${APP_LINKS.ios}"><span class="grow"><b>Get the iPhone app</b></span>${icon("chevron-right", "go")}</a>` : ""}${!NATIVE && APP_LINKS.android ? `<a href="${APP_LINKS.android}"><span class="grow"><b>Get the Android app</b></span>${icon("chevron-right", "go")}</a>` : ""}
        ${mode === "live" ? `<button data-password><span class="grow"><b>Change password</b></span>${icon("chevron-right", "go")}</button>` : ""}
        <button data-signout>${icon("log-out")}<span class="grow"><b>${mode === "live" ? "Sign out" : "Leave sample data"}</b></span></button></div></section></div>`;
  }

  // ---------- prospective ----------
  function viewApplication() {
    const A = S.application, gone = A.status === "withdrawn";
    return title("Expression of interest", `<span class="tag">${gone ? "Withdrawn" : "Sent " + ago(A.submitted_days).toLowerCase()}</span>`) + `<dl class="qa">${A.answers.map((q) => `<div><dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd></div>`).join("")}</dl><div class="acts" style="margin-top:24px">${gone ? `<button class="btn main" data-withdraw="under_review">Send it again</button>` : `<button class="btn" data-withdraw="withdrawn">Withdraw</button>`}</div>`;
  }
  const viewSteps = () => title("First steps", `<span class="tag num">${S.onboarding.filter((o) => o.done).length} of ${S.onboarding.length}</span>`) + checks(S.onboarding, "steps");

  // ---------- visiting from Australia ----------
  const NATS = { starts: new Date(2027, 9, 15), dates: "15–17 October 2027", place: "Warren County, Ohio", venue: "Lebanon Sports Complex" };
  // What a visiting umpire needs to know. The start page keeps it all under "More info": the part that decides whether they
  // can come, then "See the weekend" for the rest. It's all on their Trip page once they've signed up.
  const plan = (rows) => `<dl class="plan">${rows.map((r) => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join("")}</dl>`;
  const mailTo = (a) => `<a href="mailto:${a}">${a}</a>`;
  const COSTS = [["Flights", "You book and pay for your own, including your US connection"], ["Stay", "We will endeavour to get you accommodation for 4 nights in an umpires' hotel"]];
  const ORGS = [
    { name: "USAFL Umpires Association", tone: "ua", logo: "img/logo.webp", w: 765, h: 645, links: [["Website", "https://usaflua.org"], ["Instagram", "https://www.instagram.com/usaflumps/"], ["Facebook", "https://www.facebook.com/usaflumpires"]] },
    { name: "USAFL", tone: "afl", logo: "img/usafl.webp", w: 577, h: 314, links: [["Website", "https://aussierulesusa.com"], ["Instagram", "https://www.instagram.com/usafl1997/"], ["Facebook", "https://www.facebook.com/usafl"]] },
  ];
  const FOOD = ["Food", "Dinners on Thursday, Saturday and Sunday, and lunch at the ground every tournament day"];
  const WEEKEND = [["Fri 15", "Umpiring activity in teams, with all disciplines together"], ["Sat 16", "Games from 9am to 5pm, then dinner, awards and Grand Final appointments"], ["Sun 17", "Games from 9am, with the Grand Finals in the afternoon"]];
  const GAMES = [["Men", "5 senior divisions"], ["Women", "Up to 2 senior divisions"], ["Juniors", "None"]];
  const ASK = [["Email", `${mailTo("liam.usafl@gmail.com")}<br />or Steve Butler at ${mailTo("doot3875@gmail.com")}`]];
  // How sure a visitor is about coming. They set it themselves and can change it any time; the committee sees it under Nationals.
  const STAGES = [["Just following along", "Keep me posted"], ["Hoping to come", "I'd like more info before I decide"], ["Coming, not booked yet", "I've decided, I just need to book"], ["Booked in", "Flights are booked and I'm 100% coming"]];
  const stageSheet = () => sheet(`<h2>Are you coming to Nationals?</h2><p style="margin-top:8px;color:var(--ink-2);font-size:17px">You can change this any time</p><div class="opts" role="radiogroup" aria-label="Are you coming to Nationals?" style="margin-top:20px">${STAGES.map((s, i) => `<button class="choice" role="radio" aria-checked="${S.visitStage === i}" data-stage="${i}"><span class="grow">${s[0]}<small>${s[1]}</small></span><span class="tick">${icon("check")}</span></button>`).join("")}</div>`);
  function setStage(n) {
    const was = S.visitStage; closeSheet(); if (n === was) return;
    S.visitStage = n; render(); const back = $("[data-coming]"); if (back) back.focus({ preventScroll: true });
    const done = () => toast(n === 3 ? "You're booked in. See you in Ohio" : "Thanks, we've updated that");
    if (mode !== "live") return done();
    Hub.setStage(n).then(done).catch(() => { if (S.visitStage === n) { S.visitStage = was; render(); } toast("Couldn't save that. Try again."); });
  }
  // The two days that matter for transport and hotels: reaching Cincinnati and leaving it. Dates are kept as "2027-10-14".
  const dayOf = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); }, isoOf = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const dayName = (iso) => dayOf(iso).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" }).replace(",", ""), nightsIn = (a, b) => Math.round((dayOf(b) - dayOf(a)) / 864e5);
  const PLAY = ["2027-10-15", "2027-10-16", "2027-10-17"], MONTHS = [[2027, 8], [2027, 9], [2027, 10]];
  let picking = null;
  function drawCal(focus) {
    const { arrive, leave, at } = picking, [y, m] = MONTHS[at], first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
    const cells = Array.from({ length: n }, (_, i) => { const iso = isoOf(y, m, i + 1), end = iso === arrive || iso === leave, mid = arrive && leave && iso > arrive && iso < leave, play = PLAY.includes(iso);
      return `<button data-day="${iso}" ${i ? "" : `style="grid-column:${first + 1}"`} class="${end ? "end" : ""} ${mid ? "mid" : ""} ${leave && iso === arrive ? "from" : ""} ${iso === leave ? "to" : ""} ${play ? "natl" : ""}" aria-pressed="${end}" aria-label="${dayOf(iso).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" })}${iso === arrive ? ", arriving" : iso === leave ? ", leaving" : ""}${play ? ", Nationals" : ""}"><span>${i + 1}</span></button>`; }).join("");
    $("#cal").innerHTML = `<div class="ends"><div class="${!arrive || leave ? "" : "set"} ${arrive ? "" : "now"}"><span>Arrive</span><b>${arrive ? dayName(arrive) : "Pick a day"}</b></div><div class="${arrive && !leave ? "now" : ""}"><span>Leave</span><b>${leave ? dayName(leave) : arrive ? "Pick a day" : "&nbsp;"}</b></div></div>
      <div class="cal-top"><button class="icon-btn" data-month="-1" aria-label="Earlier month" ${at ? "" : "disabled"}>${icon("chevron-left")}</button><b aria-live="polite">${new Date(y, m, 1).toLocaleDateString("en-AU", { month: "long", year: "numeric" })}</b><button class="icon-btn" data-month="1" aria-label="Later month" ${at < MONTHS.length - 1 ? "" : "disabled"}>${icon("chevron-right")}</button></div>
      <div class="cal-days" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"].map((d) => `<span>${d}</span>`).join("")}</div><div class="cal-grid">${cells}</div>
      <p class="cal-key"><i></i>Nationals</p><div class="acts"><button class="btn main" data-savedates ${arrive && leave ? "" : "disabled"}>${arrive && leave ? `Save, ${plural(nightsIn(arrive, leave), "night")}` : "Save"}</button></div>`;
    const f = focus && $(focus, dlg); if (f && !f.disabled) f.focus({ preventScroll: true });
  }
  function datesSheet() {
    const d = S.visitDates || {}, at = d.arrive ? MONTHS.findIndex((x) => d.arrive.startsWith(isoOf(x[0], x[1], 1).slice(0, 7))) : 1;
    picking = { arrive: d.arrive || "", leave: d.leave || "", at: at < 0 ? 1 : at };
    sheet(`<h2>When will you be in Cincinnati?</h2><div id="cal"></div>`, "cal"); drawCal();
  }
  function pickDay(iso) {
    const p = picking; if (!p.arrive || p.leave || iso <= p.arrive) { p.arrive = iso; p.leave = ""; } else p.leave = iso;
    drawCal(`[data-day="${iso}"]`);
  }
  function saveDates() {
    const was = S.visitDates, step = S.visitSteps.find((s) => s.dates), ticked = step.done, now = { arrive: picking.arrive, leave: picking.leave };
    const put = (d, done) => { S.visitDates = d; step.done = done; if (mode === "live") keepTicks(); render(); };
    closeSheet(); put(now, true); const back = $("[data-dates]"); if (back) back.focus({ preventScroll: true });
    const ok = () => toast("Thanks, we've got your dates");
    if (mode !== "live") return ok();
    Hub.setDates(now.arrive, now.leave).then(ok).catch(() => { if (S.visitDates === now) put(was, ticked); toast("Couldn't save your dates. Try again."); });
  }
  const keepTicks = () => store.set("usafl.hub.visitDone", S.visitSteps.filter((s) => s.done).map((s) => s.title));
  const weekendSheet = () => sheet(`<h2>Nationals 2027</h2>${plan([["Where", `${NATS.venue}, ${NATS.place}, just north of Cincinnati`]].concat(WEEKEND))}<h3 class="sect">Football</h3>${plan(GAMES)}<h3 class="sect">Questions</h3>${plan(ASK)}`);
  const PORTS = {
    VIC: { code: "MEL", name: "Melbourne", state: "Victoria", at: [144.84, -37.67], side: "l", dy: 4 }, NSW: { code: "SYD", name: "Sydney", state: "New South Wales", at: [151.18, -33.95] },
    QLD: { code: "BNE", name: "Brisbane", state: "Queensland", at: [153.12, -27.38] }, SA: { code: "ADL", name: "Adelaide", state: "South Australia", at: [138.53, -34.95], side: "l", dy: -12 },
    WA: { code: "PER", name: "Perth", state: "Western Australia", at: [115.97, -31.94], side: "l" }, TAS: { code: "HBA", name: "Hobart", state: "Tasmania", at: [147.51, -42.84] },
    ACT: { code: "CBR", name: "Canberra", state: "ACT", at: [149.19, -35.31], side: "l", dy: 2 }, NT: { code: "DRW", name: "Darwin", state: "Northern Territory", at: [130.88, -12.41] },
  };
  const INLAND = [134, -25]; // where the flight starts when someone types a place we have no airport for
  const ZONE = { VIC: "Australia/Melbourne", NSW: "Australia/Sydney", QLD: "Australia/Brisbane", SA: "Australia/Adelaide", WA: "Australia/Perth", TAS: "Australia/Hobart", ACT: "Australia/Sydney", NT: "Australia/Darwin" };
  // Hours Ohio is behind home during Nationals, from the real time zones.
  const hoursBehind = (st) => { const at = new Date(Date.UTC(2027, 9, 16, 16)), h = (z) => { const p = {}; new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(at).forEach((x) => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); }; return (h(ZONE[st]) - h("America/New_York")) / 36e5; };
  const readiness = () => S.visitSteps.filter((s) => s.done).length / S.visitSteps.length;
  const BARS = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1, 1, 3]; // line, gap, line, gap
  const barcode = (() => { let x = 0, d = ""; BARS.forEach((w, i) => { if (i % 2 === 0) d += `M${x} 0h${w}v20h-${w}z`; x += w; }); return `<svg class="bars" viewBox="0 0 ${x} 20" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`; })();
  function ticket(name, a, t = 1) {
    const p = PORTS[a.state] || { code: "AUS", name: a.state && a.state !== "OTHER" ? a.state : "Australia" };
    const port = (flag, city, code) => `<div><span class="from"><img src="img/flag-${flag}.svg" width="30" height="20" alt="" /><span>${esc(city)}</span></span><b>${code}</b></div>`;
    return `<div class="ticket" style="--t:${t}"><div class="ports">${port("au", p.name, p.code)}<i>${icon("plane")}</i>${port("us", "Cincinnati", "CVG")}</div>
      <dl><div><dt>Umpire</dt><dd>${esc(name)}</dd></div><div><dt>${a.disciplines.length > 1 ? "Roles" : "Role"}</dt><dd>${esc(a.disciplines.map(cap).join(", "))}</dd></div></dl>
      <div class="stub"><span>${NATS.dates}</span>${barcode}</div></div>`;
  }
  const ELSE = "Somewhere else";
  const FLY = ["name", "home", "what", "years", "level", "been", "heard", "account"], fly = () => (newcomer() ? FLY.slice(0, -1) : FLY);
  const blankVisit = () => ({ step: -1, first: "", last: "", state: "", place: "", league: "", disciplines: [], years: "", level: "", been: "", note: "", heard: "", heardOther: "", email: "", sent: false });
  let visit = Object.assign(blankVisit(), store.get("usafl.hub.visit") || {}), visitError = "", visitBusy = false, flown = null, visitDir = true;
  const saveVisit = () => store.set("usafl.hub.visit", visit);
  const visitAnswers = (v) => ({ track: "nationals-2027", state: v.state === "OTHER" ? v.place.trim() : v.state, league: v.league, disciplines: v.disciplines, years: v.years, level: v.level, been: v.been, note: v.note, heard: v.heard === ELSE ? `${ELSE}: ${v.heardOther.trim()}` : v.heard });
  const visitName = () => [visit.first.trim(), visit.last.trim()].filter(Boolean).join(" ");

  function viewVisit() {
    const v = visit, k = v.sent ? "sent" : v.step < 0 ? "start" : fly()[v.step];
    const pickOne = (f, list, two) => `<div class="opts ${two ? "two" : ""}" role="radiogroup">${list.map((o) => (Array.isArray(o) ? o : [o, o])).map(([val, label]) => `<button class="choice" role="radio" aria-checked="${v[f] === val}" data-one="${f}" data-val="${esc(val)}"><span class="grow">${esc(label)}</span><span class="tick">${icon("check")}</span></button>`).join("")}</div>`;
    const inp = (f, label, x = "") => `<label class="field"><span>${label}</span><input data-v="${f}" value="${esc(v[f])}" ${x} /></label>`;
    const Q = {
      name: ["What's your name?", `<div class="stack">${inp("first", "First name", 'autocomplete="given-name" autofocus')}${inp("last", "Last name", 'autocomplete="family-name"')}</div>`],
      home: [`Where are you flying from, ${esc(v.first)}?`, `<div class="opts two" role="radiogroup">${Object.keys(PORTS).map((s) => `<button class="choice" role="radio" aria-checked="${v.state === s}" data-state="${s}"><span class="grow">${PORTS[s].name}</span><span class="tick">${icon("check")}</span></button>`).join("")}<button class="choice wide" role="radio" aria-checked="${v.state === "OTHER"}" data-state="OTHER"><span class="grow">Other</span><span class="tick">${icon("check")}</span></button></div>${v.state === "OTHER" ? `<div style="margin-top:20px">${inp("place", "Your city or town", 'maxlength="80" autocomplete="address-level2"')}</div>` : ""}`],
      what: ["What do you umpire?", `<div class="opts">${["field", "boundary", "goal"].map((d) => `<button class="choice" aria-pressed="${v.disciplines.includes(d)}" data-many="${d}"><span class="grow">${cap(d)}</span><span class="tick">${icon("check")}</span></button>`).join("")}</div><div style="margin-top:20px">${inp("league", "Your league")}</div>`],
      years: ["How long have you been umpiring?", pickOne("years", ["1 to 2 years", "3 to 5 years", "6 to 10 years", "More than 10 years"])],
      level: ["What's the highest level you've done?", `<p class="aside">Every level is welcome</p>` + pickOne("level", ["Juniors", "Community seniors", "State league", "Talent pathway or higher"])],
      been: ["Been to a USAFL Nationals before?", pickOne("been", [["First time", "No, first time"], ["Been before", "Yes"]])],
      heard: ["How did you hear about it?", pickOne("heard", ["A mate or another umpire", "My league or umpiring group", "Social media", "USAFL or a US club", ELSE]) + (v.heard === ELSE ? `<div style="margin-top:20px">${inp("heardOther", "Where did you find us?", 'maxlength="120"')}</div>` : "")],
      account: ["Last one. Set up your sign-in", `<div class="stack">${inp("email", "Email", 'type="email" name="email" autocomplete="username" inputmode="email" autofocus')}${pwField("fly-pw", `Password (${PW_MIN} or more characters)`, "new-password")}</div>`],
    };
    const err = visitError ? `<p class="err" role="alert">${esc(visitError)}</p>` : "";
    const body = k === "start" ? `<h1>Come and umpire Nationals in Ohio</h1><p>The USAFL's 30th anniversary Nationals, <span style="white-space:nowrap">${NATS.dates}</span></p><details class="info"><summary>More info ${icon("chevron-down", "sm")}</summary><div>${plan([["Level", "Every umpire is welcome, whatever your experience"]].concat(COSTS))}<button class="btn" data-weekend>See the weekend</button></div></details><div class="nav"><button class="btn main" data-fly="next">Express interest</button><a class="btn" href="#/home">${newcomer() ? "Not now" : "Sign in"}</a></div>`
      : k === "sent" ? `<h1>We've got your expression of interest</h1><div class="printer">${ticket(visitName(), visitAnswers(v))}</div>${v.confirm ? `<p style="margin:28px 0 0">Open the link we sent to <b style="color:var(--ink)">${esc(v.email)}</b> on any device, then sign in with your password</p>${err}<div class="nav"><button class="btn main" data-fly="signin">Sign in</button><button class="btn" data-fly="resend" ${visitBusy ? "disabled" : ""}>${visitBusy ? "Sending" : "Send it again"}</button></div>` : `<p style="margin:28px 0 0">We'll send updates to <b style="color:var(--ink)">${esc(v.email)}</b> as we get them, to keep you informed</p><div class="nav"><button class="btn main" data-fly="enter">Go to my dashboard</button></div>`}`
      : `<form id="fly-form" novalidate style="display:contents"><h1>${Q[k][0]}</h1><div>${Q[k][1]}</div>${err}<div class="nav"><button type="button" class="btn" data-fly="back" aria-label="Back">${icon("chevron-left")}</button><button class="btn main" ${visitBusy ? "disabled" : ""}>${k === fly()[fly().length - 1] ? (visitBusy ? "Submitting" : "Submit") : "Next"}</button></div></form>`;
    const f = v.sent ? 1 : Math.max(0, v.step) / fly().length;
    return `<div class="fly ${v.sent ? "sent" : ""}"><section class="panel"><div class="head"><a class="mark" href="#/home" aria-label="USAFL Umpires, home"><img src="icons/icon-192.png" alt="" /></a>${v.step >= 0 || v.sent ? line(f, "Sign-up progress") : newcomer() ? "" : `<a class="btn slim" href="#/home" style="margin-left:auto">Sign in</a>`}</div><div class="body ${visitDir ? "in" : ""}">${body}</div></section>
      <section class="sky"><canvas id="globe" data-r="0.46" aria-hidden="true"></canvas><div class="odo" id="odo" aria-hidden="true"></div></section></div>`;
  }
  // Moves the globe to match the current question. Kept alive across renders so the flight never restarts.
  let globe = null;
  function flyTo(jump) {
    const c = $("#globe"); if (!c) return;
    const phone = matchMedia("(max-width: 820px)").matches; c.dataset.r = phone ? "0.6" : "0.44"; c.dataset.cy = phone ? "0.54" : "0.5";
    const v = visit, k = v.sent ? "sent" : v.step < 0 ? "start" : fly()[v.step], p = PORTS[v.state], t = v.sent ? 1 : Math.max(0, v.step) / fly().length;
    const odo = $("#odo"), km = p ? globe.km(p.at) : 0;
    globe.ontick = (x) => { if (odo.isConnected) odo.innerHTML = p && k !== "home" ? `<b>${Math.round((km * (1 - x)) / 10) * 10 > 4 ? Math.round(km * (1 - x)).toLocaleString("en-US") : 0} km</b><span>to Cincinnati</span>` : ""; };
    if (k === "start") globe.go({ from: PORTS.VIC.at, t: 0.5, zoom: 1, at: [-160, 4], route: true }, jump);
    else if (k === "name") globe.go({ t: 0, zoom: phone ? 1.1 : 1.15, at: [146, -20] }, jump);
    else if (k === "home") globe.go({ from: p && p.at, t: 0, zoom: phone ? 1.65 : 2.5, at: [134, phone ? -25 : -27.5], picked: v.state, cities: Object.keys(PORTS).map((s) => ({ id: s, name: PORTS[s].name, lon: PORTS[s].at[0], lat: PORTS[s].at[1], side: PORTS[s].side, dy: PORTS[s].dy })) }, jump);
    else globe.go({ from: p ? p.at : INLAND, t, zoom: phone ? 1.15 : 1.2, route: true, ms: 1500 }, jump);
  }
  // What a question still needs: [message, input to focus], or null when it's answered.
  function visitGap(k) {
    const v = visit;
    if (k === "name") return v.first.trim() ? null : ["Add your first name", "first"];
    if (k === "home") return !v.state ? ["Pick where you're flying from"] : v.state === "OTHER" && !v.place.trim() ? ["Add your city or town", "place"] : null;
    if (k === "what") return !v.disciplines.length ? ["Pick at least one"] : v.league.trim() ? null : ["Add your league", "league"];
    if (k === "account") return isEmail(v.email.trim()) ? (($("#fly-pw") || { value: "" }).value.length < PW_MIN ? [`Make your password ${PW_MIN} or more characters`, "fly-pw"] : null) : ["Enter your email address", "email"];
    if (k === "heard" && v.heard === ELSE && !v.heardOther.trim()) return ["Tell us where you found us", "heardOther"];
    return v[k] ? null : ["Pick one"];
  }
  function flyNext(delta) {
    const v = visit, all = fly(), k = all[v.step], last = v.step === all.length - 1;
    if (delta > 0 && v.step >= 0) {
      // The last step rechecks every answer, so one started on an older version can't skip a question.
      const at = last ? all.findIndex(visitGap) : v.step, gap = at < 0 ? null : visitGap(all[at]);
      if (gap) { v.step = at; visitError = gap[0]; visitDir = false; saveVisit(); render(); const el = gap[1] && $(`[data-v="${gap[1]}"], #${gap[1]}`); if (el) el.focus(); return; }
      if (last) { newcomer() ? sendSignedIn() : sendVisit(); return; }
    }
    visitError = ""; visitDir = true; v.step = Math.max(-1, v.step + delta); saveVisit(); render(); scrollTo(0, 0);
    const f = $("#fly-form input[autofocus]"); if (f && !matchMedia("(max-width: 820px)").matches) f.focus({ preventScroll: true });
  }
  async function sendSignedIn() {
    const v = visit; visitBusy = true; visitError = ""; visitDir = false; render();
    try { await handIn(visitAnswers(v), visitName()); v.email = me.email; v.confirm = false; v.sent = true; visitDir = true; saveVisit(); }
    catch (e) { visitError = "Your answers didn't send. Check your connection and try again."; }
    visitBusy = false; render();
  }
  async function sendVisit() {
    const v = visit, pass = $("#fly-pw").value; v.email = v.email.trim(); visitBusy = true; visitError = ""; visitDir = false; render();
    try {
      const how = await joinOrIn(v.email, pass, { full_name: visitName(), preferred_name: v.first.trim(), visit: visitAnswers(v) });
      if (how === "in") { const row = await Hub.profile(); if (row && row.role === "applicant" && !(await Hub.application())) await handIn(visitAnswers(v), visitName()); }
      v.confirm = how === "confirm"; v.sent = true; visitDir = true; saveVisit(); offerToSave(v.email, pass, visitName());
    } catch (e) {
      if (e.code === "user_already_exists") { visitBusy = false; v.claim = true; saveVisit(); openGate("in", { email: v.email, notice: "You already have an account with this email. Sign in and your Nationals answers go with it." }); go("#/home"); return; }
      visitError = Hub.signedIn ? "Your account is ready, but your answers didn't send. Try again." : authError(e);
    }
    visitBusy = false; render();
  }
  async function resendVisit() {
    visitBusy = true; visitError = ""; visitDir = false; render();
    try { await Hub.resendConfirm(visit.email, BACK); toast("Sent again"); } catch (e) { visitError = linkError(e); }
    visitBusy = false; render();
  }
  // Puts a visiting umpire's answers in front of the committee and fills in their profile.
  async function handIn(answers, name) {
    const app = await Hub.submitApplication(answers); Hub.welcome();
    const known = !!PORTS[answers.state];
    const row = await Hub.saveProfile({ full_name: name || null, preferred_name: (name || "").split(" ")[0] || null, state: known ? answers.state : null, city: known ? null : answers.state, country: known ? "Australia" : null, home_club: answers.league || null, disciplines: answers.disciplines });
    return { app, row };
  }
  let stepsOpen = null; // which steps are unfolded; the first unfinished one starts open so it's clear they unfold
  const stepLink = (u) => u.replace("%PORT%", (PORTS[S.visit.state] || PORTS.VIC).code);
  function viewChecklist() {
    const all = S.visitSteps;
    if (!stepsOpen) { const first = all.find((s) => !s.done && s.how); stepsOpen = new Set(first ? [first.title] : []); }
    const step = (s) => { const i = all.indexOf(s), open = stepsOpen.has(s.title);
      const tick = `<button class="check" role="checkbox" aria-checked="${s.done}" aria-label="${esc(s.title)}" data-check="visit:${i}"><span class="box">${icon("check")}</span></button>`;
      if (!s.how) return `<li class="task ${s.done ? "done" : ""}"><div class="row">${tick}<span class="name"><b>${esc(s.title)}</b></span></div></li>`;
      return `<li class="task ${s.done ? "done" : ""} ${open ? "open" : ""}"><div class="row">${tick}<button class="name" data-step="${i}" aria-expanded="${open}" aria-controls="step-${i}"><span class="grow"><b>${esc(s.title)}</b><span class="sub">${esc(s.body)}</span></span><span class="how"><span>${open ? "Close" : "How to"}</span>${icon("chevron-down", "sm")}</span></button></div>
        <div class="fold" id="step-${i}" ${open ? "" : "inert"}><div><div class="inside">${s.rows ? plan(s.rows) : ""}${s.dates && S.visitDates ? plan([["Arrive", dayName(S.visitDates.arrive)], ["Leave", dayName(S.visitDates.leave)]]) : ""}<ul>${s.how.map((h) => `<li>${esc(h)}</li>`).join("")}</ul><div class="acts">${s.dates ? `<button class="btn main" data-dates>${S.visitDates ? "Change your dates" : "Choose your dates"}</button>` : ""}${s.links.map((l, n) => { const web = l[1].startsWith("http"); return `<a class="btn ${n ? "" : "main"}" href="${esc(stepLink(l[1]))}" ${web ? 'target="_blank" rel="noopener"' : ""}>${l[0]}${web ? icon("arrow-right", "sm") : ""}</a>`; }).join("")}</div></div></div></div></li>`; };
    return title("Checklist", `<span class="tag num">${all.filter((s) => s.done).length} of ${all.length}</span>`) + `<h2 class="sect" style="margin-top:0">Get ready</h2><ul class="rows todo">${all.map(step).join("")}</ul>`;
  }
  function viewTrip() {
    const a = S.visit, p = PORTS[a.state], h = p ? hoursBehind(a.state) : 0;
    return title("Nationals 2027") + `<div class="place"><canvas id="trip-globe" data-r="0.45" data-cy="0.52" aria-hidden="true"></canvas>${p ? `<div class="odo"><b>${Math.round(tripGlobeKm(p)).toLocaleString("en-US")} km</b><span>from ${p.name}</span></div>` : ""}<div class="looks"><button class="chip" data-look="from">${esc(p ? p.name : "Australia")}</button><button class="chip" data-look="to">Cincinnati</button></div></div>
      <div class="duo" style="margin-top:12px"><section class="card"><dl class="facts" style="margin:0"><div><dt>Dates</dt><dd>${NATS.dates}</dd></div><div><dt>Where</dt><dd>${NATS.venue}<br />${NATS.place}</dd></div><div><dt>Fly into</dt><dd>Cincinnati (CVG)</dd></div>${p ? `<div><dt>Time difference</dt><dd>${h} hours behind ${p.name}</dd></div>` : ""}</dl></section><section class="card"><dl class="facts" style="margin:0">${[["Flying from", p ? "" : a.state], ["Umpires", a.disciplines.map(cap).join(", ")], ["League", a.league], ["Experience", a.years], ["Highest level", a.level], ["USAFL Nationals", a.been]].filter((r) => r[1]).map((r) => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl></section></div>
      <div class="duo" style="margin-top:12px"><section class="card">${art("calendar", "sm")}<h2 class="sect">The weekend</h2>${plan(WEEKEND)}</section><section class="card">${art("suitcase", "sm")}<h2 class="sect">Flights, stay and food</h2>${plan(COSTS.concat([FOOD]))}</section><section class="card">${art("footy", "sm")}<h2 class="sect">Football</h2>${plan(GAMES)}</section><section class="card">${art("chat", "sm")}<h2 class="sect">Questions</h2>${plan(ASK)}</section></div>
      <div class="duo orgs" style="margin-top:12px">${ORGS.map((g) => `<section class="card org ${g.tone}"><img src="${g.logo}" width="${g.w}" height="${g.h}" alt="" /><h2>${g.name}</h2><div class="acts">${g.links.map((l) => `<a class="btn slim" href="${l[1]}" target="_blank" rel="noopener">${l[0]} ${icon("arrow-right", "sm")}</a>`).join("")}</div></section>`).join("")}</div>`;
  }
  const tripGlobeKm = (p) => { const r = Math.PI / 180, [a, b] = p.at, c = -84.67, d = 39.05; return Math.acos(Math.sin(b * r) * Math.sin(d * r) + Math.cos(b * r) * Math.cos(d * r) * Math.cos((a - c) * r)) * 6371; };

  // ---------- committee: applications ----------
  const STATUS = { submitted: "New", under_review: "In review", approved: "Approved", declined: "Declined", withdrawn: "Withdrawn" };
  const waiting = (a) => a.status === "submitted" || a.status === "under_review";
  const stageKey = (a) => (a.stage == null ? "none" : String(a.stage)), stageName = (a) => (a.stage == null ? "Hasn't said yet" : STAGES[a.stage][0]);
  // Everyone coming from Australia, by how sure they are. Pick a group to see just them and email them together.
  function stageBoard(list) {
    const all = S.applications.filter((a) => a.track), groups = [3, 2, 1, 0].map((i) => [String(i), STAGES[i][0]]).concat(all.some((a) => a.stage == null) ? [["none", "Hasn't said yet"]] : []), to = list.map((a) => a.email).filter(Boolean);
    return all.length ? `<section class="card stages"><div class="split">${groups.map(([k, label]) => { const n = all.filter((a) => stageKey(a) === k).length; return `<button data-ui="stage=${ui.stage === k ? "" : k}" aria-pressed="${ui.stage === k}" class="st-${k}"><b>${n}</b><span>${label}</span></button>`; }).join("")}</div>${to.length ? `<a class="btn" href="mailto:?bcc=${encodeURIComponent(to.join(","))}&subject=${encodeURIComponent("USAFL Nationals 2027")}">${icon("mail", "sm")} Email ${ui.stage ? (to.length === 1 ? "this umpire" : `these ${to.length}`) : to.length === 1 ? "them" : `all ${to.length}`}</a>` : ""}</section>` : "";
  }
  let appsLive = false, appsError = "";
  function answerPairs(a) {
    if (a.track === "nationals-2027") return [["From", a.state && PORTS[a.state] ? PORTS[a.state].state : a.state], ["League", a.league], ["Umpires", (a.disciplines || []).map(cap).join(", ")], ["Experience", a.years], ["Highest level", a.level], ["USAFL Nationals", a.been], ["Heard about us from", a.heard], ["Anything else", a.note]].filter((p) => p[1]);
    return Object.keys(a).filter((k) => k !== "track" && a[k] !== "" && a[k] != null).map((k) => [cap(k.replace(/_/g, " ")), Array.isArray(a[k]) ? a[k].join(", ") : String(a[k])]);
  }
  async function loadApplications() {
    const apps = await Hub.allApplications(), notes = await Hub.notesFor([...new Set(apps.map((a) => a.user_id))]), people = {};
    (await Hub.profilesByIds([...new Set(apps.flatMap((a) => [a.user_id, a.reviewed_by]).concat(notes.map((n) => n.author_id)).filter(Boolean))])).forEach((p) => { people[p.id] = p; });
    S.applications = apps.map((a) => {
      const p = people[a.user_id] || {}, an = a.answers || {}, disc = (an.disciplines && an.disciplines.length ? an.disciplines : p.disciplines || []).filter((d) => d !== "coach");
      return { id: a.id, user_id: a.user_id, live: true, role: p.role, photo: Hub.photoUrl(p.avatar_path), track: an.track || "", arrive: a.arrive_on, leave: a.leave_on, stage: a.travel_stage, stage_days: a.travel_stage_at ? daysSince(a.travel_stage_at) : null, name: p.full_name || p.email || "No name yet", email: p.email || "", where: [p.city, p.state, p.country && p.country !== "USA" ? p.country : ""].filter(Boolean).join(", ") || "Location not given",
        wants: disc[0] || "", wantsAll: disc.map(cap).join(", ") || "Not given", days: daysSince(a.submitted_at || a.created_at), status: a.status, club: p.home_club || "Not given", answers: answerPairs(an), decided_days: a.reviewed_at ? daysSince(a.reviewed_at) : 0, decided_by: (people[a.reviewed_by] || {}).full_name || "the committee", decision_message: a.decision_message || "",
        notes: notes.filter((n) => n.user_id === a.user_id).map((n) => ({ author: (people[n.author_id] || {}).full_name || "Committee", days: daysSince(n.created_at), body: n.body })) };
    });
    appsLive = true; appsError = "";
  }
  const refreshApplications = () => loadApplications().catch(() => { appsError = "Couldn't refresh the list. Showing what loaded last."; }).then(() => { if (route() === "applications" && !parts()[1]) render(); });
  // Every Nationals 2027 EOI. Search and the discipline filter narrow the list; email or copy anyone straight from it.
  const discsOf = (a) => (a.wantsAll || a.wants || "").toLowerCase();
  const natAll = () => S.applications.filter((a) => a.track);
  const natList = () => natAll().filter((a) => (!ui.stage || stageKey(a) === ui.stage) && (!ui.disc || discsOf(a).includes(ui.disc))).sort((a, b) => a.days - b.days);
  const natFind = (a) => !ui.find || `${a.name} ${a.email} ${a.where}`.toLowerCase().includes(ui.find.trim().toLowerCase());
  const reach = (a, big) => a.email ? (big ? `<div class="acts"><a class="btn main" href="mailto:${esc(a.email)}?subject=${encodeURIComponent("USAFL Nationals 2027")}">${icon("mail", "sm")} Email ${esc(a.name.split(" ")[0])}</a><button class="btn" data-copy="${esc(a.email)}">${icon("copy", "sm")} Copy email</button></div>`
    : `<span class="reach"><a class="icon-btn" href="mailto:${esc(a.email)}?subject=${encodeURIComponent("USAFL Nationals 2027")}" aria-label="Email ${esc(a.name)}">${icon("mail", "sm")}</a><button class="icon-btn" data-copy="${esc(a.email)}" aria-label="Copy ${esc(a.name)}'s email">${icon("copy", "sm")}</button></span>`) : "";
  function natRows() {
    const cur = currentApp(), list = natList().filter(natFind);
    return list.map((a) => `<div class="eoi"><a href="#/applications/${a.id}" ${cur && a.id === cur.id ? 'aria-current="true"' : ""}>${face(a.name, "soft", a.photo)}<span class="grow"><b>${esc(a.name)}</b><span class="sub">${esc(a.wantsAll || cap(a.wants) || "Not given")} · ${stageName(a)}</span></span></a>${reach(a)}</div>`).join("")
      || `<p class="empty">${natAll().length ? "Nobody matches that" : "No EOIs yet"}</p>`;
  }
  const currentApp = () => S.applications.find((a) => a.id === parts()[1]) || natList()[0];
  function viewApplications(id) {
    const cur = currentApp(), n = natAll().length;
    return title("Nationals 2027", `<span class="tag num">${plural(n, "EOI")}</span>`) + (appsError ? `<p class="said" role="status" style="margin:0 0 24px">${esc(appsError)}</p>` : "") + stageBoard(natList()) +
      `<div class="finder"><label class="search">${icon("search")}<span class="sr">Search EOIs</span><input type="search" id="eoi-q" placeholder="Search by name or email" value="${esc(ui.find)}" /></label>${seg("disc", [["", "All"], ["field", "Field"], ["boundary", "Boundary"], ["goal", "Goal"]])}</div>
      <div class="inbox ${id ? "picked" : ""}"><div class="rows list" id="eoi-rows">${natRows()}</div>
      ${cur ? `<article class="sheet-like"><a class="btn slim back" href="#/applications" style="margin-bottom:20px">${icon("chevron-left", "sm")} All</a><div class="person">${face(cur.name, "", cur.photo)}<div><h2>${esc(cur.name)}</h2><p>${esc(cur.where)}${cur.email ? `<br />${esc(cur.email)}` : ""}</p></div></div>${reach(cur, true)}
        <dl class="qa" style="margin-top:24px"><div><dt>Coming to Nationals</dt><dd>${stageName(cur)}${cur.stage != null && cur.stage_days != null ? `<br /><span style="color:var(--ink-2);font-weight:400">Updated ${ago(cur.stage_days).toLowerCase()}</span>` : ""}</dd></div><div><dt>In Cincinnati</dt><dd>${cur.arrive && cur.leave ? `${dayName(cur.arrive)} to ${dayName(cur.leave)}, ${plural(nightsIn(cur.arrive, cur.leave), "night")}` : "No dates yet"}</dd></div><div><dt>Wants to umpire</dt><dd>${esc(cur.wantsAll || cap(cur.wants))}</dd></div>${cur.answers.filter((q) => q[0] !== "Umpires").map((q) => `<div><dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd></div>`).join("")}<div><dt>EOI sent</dt><dd>${ago(cur.days)}</dd></div></dl>
        <h3>Committee notes</h3>${cur.notes.map((n) => `<div class="note-item"><b>${esc(n.author)}</b><span>${ago(n.days)}</span><p>${esc(n.body)}</p></div>`).join("")}<div class="stack" style="margin-top:12px"><label class="field"><span class="sr">Add a note</span><textarea id="note" rows="2" placeholder="Add a note"></textarea></label><div><button class="btn slim" data-note>Save note</button></div></div></article>` : ""}</div>`;
  }

  // ---------- committee: documents ----------
  const docSel = new Set(), memSel = new Set();
  function viewDocuments() {
    const w = S.docsWaiting, open = ui.docs === "waiting", list = open ? w : S.evidence.filter((e) => e.status !== "pending_review");
    return title("Documents", seg("docs", [["waiting", "Waiting", w.length], ["checked", "Checked"]])) + `<ul class="rows docs">${list.map((e) => { const x = plus(e.completed, e.renew_months), late = x < today; return `<li>${open ? `<input type="checkbox" data-doc="${e.id}" ${docSel.has(e.id) ? "checked" : ""} aria-label="Select ${esc(e.item)} from ${esc(e.name)}" />` : ""}<span class="grow"><b>${esc(e.name)}</b><span class="sub">${esc(e.item)}</span></span><span class="file">${icon("file-text", "sm")}${esc(e.file)}</span><span class="w-exp ${late ? "late" : "sub"}">${late ? "Expired" : "Good until"} ${my(x)}</span>${open ? `<span class="acts"><button class="btn slim" data-docact="rejected" data-id="${e.id}">Send back</button><button class="btn slim ink" data-docact="approved" data-id="${e.id}">Approve</button></span>` : `<span class="tag ${e.status === "approved" ? "ok" : ""}">${e.status === "approved" ? "Approved" : "Sent back"}</span>`}</li>`; }).join("") || `<li><p class="empty" style="padding:0">Nothing to check</p></li>`}</ul>`;
  }
  function decideDocs(ids, status) {
    const docs = S.evidence.filter((e) => ids.includes(e.id)); if (!docs.length) return;
    docs.forEach((e) => { e.status = status; e.reviewed_days = 0; }); docSel.clear(); render();
    toast(`${status === "approved" ? "Approved" : "Sent back"} ${docs.length === 1 ? docs[0].name + "'s document" : docs.length + " documents"}`, () => { docs.forEach((e) => { e.status = "pending_review"; }); render(); });
  }

  // ---------- committee: members ----------
  const REQ = ["Rules test", "Background check", "Concussion course", "SafeSport"];
  const memIssues = (m) => m.comp.split("").map((c, i) => (c === "a" ? "" : `${REQ[i]} ${c === "p" ? "waiting to be checked" : "missing"}`)).filter(Boolean).concat(m.expiring ? [`Accreditation ends ${dm(inDays(m.expiring))}`] : []);
  function memList() { const q = ui.q.trim().toLowerCase(); return S.members.filter((m) => (ui.mem === "all" || (ui.mem === "look" ? memIssues(m).length : ui.mem in m.acc)) && (!q || (m.name + " " + m.club + " " + m.where).toLowerCase().includes(q))); }
  const memMail = () => { const to = memList().map((m) => m.email).filter(Boolean); return to.length ? `<a class="btn slim" href="mailto:?bcc=${encodeURIComponent(to.join(","))}&subject=${encodeURIComponent("USAFL Umpires")}">${icon("mail", "sm")} Email ${to.length === 1 ? "1 person" : `all ${to.length}`}</a>` : ""; };
  const memRows = () => memList().map((m) => { const no = memIssues(m); return `<li><input type="checkbox" data-mem="${m.id}" ${memSel.has(m.id) ? "checked" : ""} aria-label="Select ${esc(m.name)}" /><button class="grow" data-member="${m.id}" style="display:flex;align-items:center;gap:16px;min-height:48px">${face(m.name)}<span class="grow"><b>${esc(m.name)}</b><span class="sub ${no.length ? "late" : ""}">${no.length ? esc(no[0]) : esc(m.club)}</span></span></button><span class="lv sub">${Object.keys(m.acc).map((d) => `${cap(d)}, ${LADDER[m.acc[d]]}`).join("<br />")}</span></li>`; }).join("") || `<li><p class="empty" style="padding:0">No one matches</p></li>`;
  function viewMembers() { return title("Members", `<label class="search">${icon("search")}<span class="sr">Search members</span><input type="search" id="mem-q" placeholder="Search" value="${esc(ui.q)}" /></label>`) + `<div class="finder">${seg("mem", [["all", "All"], ["field", "Field"], ["boundary", "Boundary"], ["goal", "Goal"], ["look", "Needs a look", S.members.filter((m) => memIssues(m).length).length]])}<span id="mem-mail">${memMail()}</span></div><ul class="rows mem" id="mem-rows">${memRows()}</ul>`; }
  function memberSheet(id) {
    const m = S.members.find((x) => x.id === id), no = memIssues(m);
    sheet(`<div class="person" style="margin:0">${face(m.name, "")}<div><h2 style="padding:0">${esc(m.name)}</h2><p>${esc(m.club)}</p></div></div><dl class="facts">${Object.keys(m.acc).map((d) => `<div><dt>${cap(d)} Umpire</dt><dd>${LADDER[m.acc[d]]}</dd></div>`).join("")}<div><dt>Games this year</dt><dd>${m.games}</dd></div><div><dt>Last game</dt><dd>${ago(m.last)}</dd></div>${m.assigned.length ? `<div><dt>Assigned</dt><dd>${esc(m.assigned.join(", "))}</dd></div>` : ""}</dl>${no.length ? `<div class="said"><b>Needs a look</b>${no.map(esc).join("<br />")}</div>` : ""}<div class="acts"><a class="btn" href="mailto:${esc(m.email)}">${icon("mail", "sm")} Email</a></div>`);
  }
  const assignSheet = () => sheet(`<h2>Assign training to ${plural(memSel.size, "umpire")}</h2><div class="opts" style="margin-top:20px">${TRAINING.filter((m) => !m.visitor).map((m) => `<button class="choice" data-assign="${m.id}"><span class="grow">${esc(m.title)}<small>${modMeta(m)}</small></span>${icon("chevron-right")}</button>`).join("")}</div>`);
  function syncBulk() {
    const b = $("#bulk"), docs = route() === "documents", sel = docs ? docSel : route() === "members" ? memSel : new Set(), on = mode !== "gate" && role === "staff" && sel.size > 0;
    b.classList.toggle("on", on); if (!on) return;
    b.innerHTML = `<span class="num">${sel.size} selected</span>${docs ? `<button class="btn" data-bulk="rejected">Send back</button><button class="btn main" data-bulk="approved">Approve</button>` : `<button class="btn main" data-assign-open>Assign training</button>`}<button class="icon-btn" data-bulk="clear" aria-label="Clear selection">${icon("x")}</button>`;
  }

  // ---------- sign in ----------
  const linkError = (e) => (e.status === 429 ? "You've asked for a few already. Wait a minute, then try again." : e.status ? "We couldn't send that. Check the address and try again." : "You seem to be offline. Check your connection and try again.");
  const PW_MIN = 8, isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
  const pwField = (id, label, auto, extra = "") => `<div class="field pw"><label for="${id}">${label}</label>${extra}<div><input type="password" id="${id}" name="password" autocomplete="${auto}" autocapitalize="none" spellcheck="false" /><button type="button" data-peek="${id}" aria-label="Show password">Show</button></div></div>`;
  function authError(e) {
    if (!e.status) return "You seem to be offline. Check your connection and try again.";
    if (e.status === 429) return "Too many tries. Wait a minute, then try again.";
    return { invalid_credentials: "That email and password don't match", user_already_exists: "You already have an account with this email", email_exists: "You already have an account with this email", weak_password: "That password is too easy to guess. Try a longer one.", same_password: "That's already your password. Pick a different one.", email_address_invalid: "Check that email address", reauthentication_needed: "Sign out and back in, then try again" }[e.code] || "That didn't work. Try again in a moment.";
  }
  // Someone who already has an account and types its password is simply signed in.
  async function joinOrIn(email, pass, data) {
    try { return await Hub.signUp(email, pass, BACK, data); }
    catch (e) { if (e.code !== "user_already_exists" && e.code !== "email_exists") throw e; try { await Hub.signIn(email, pass); return "in"; } catch (x) { e.code = "user_already_exists"; throw e; } }
  }
  // Safari and Firefox offer to save the password on their own; Chrome is surer when asked.
  const offerToSave = (id, password, name) => { if (!NATIVE && window.PasswordCredential) navigator.credentials.store(new window.PasswordCredential({ id, password, name: name || id })).catch(() => {}); };
  function openGate(view, more) { mode = "gate"; Object.assign(gate, { view, mail: "", error: "", notice: "", busy: false }, more); render(); }
  // "Continue with Google" only shows once Google is switched on in Supabase. Google refuses to open inside an app's own web view, so the phone apps leave it out.
  let googleOn = !NATIVE && !!store.get("usafl.hub.google");
  const googleBtn = () => `<button type="button" class="btn goog" data-google ${googleOn ? "" : "hidden"}><svg viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.96 10.71a5.41 5.41 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58z"/></svg>Continue with Google</button>`;
  function checkGoogle() {
    if (NATIVE) return;
    Hub.googleOn().then((on) => { googleOn = on; store.set("usafl.hub.google", on || null); $$("[data-google]").forEach((b) => { b.hidden = !on; }); }).catch(() => {});
  }
  function viewGate() {
    const g = gate, err = g.error ? `<p class="err" id="g-e" role="alert">${esc(g.error)}</p>` : "", email = `<label class="field"><span>Email</span><input type="email" id="g-email" name="email" autocomplete="username" inputmode="email" value="${esc(g.email)}" /></label>`;
    const form = (inner, label, busy) => `<form id="gate-form" novalidate>${inner}${err}<button class="btn ink" ${g.busy ? "disabled" : ""}>${g.busy ? busy : label}</button></form>`, to = (view, label) => `<button class="btn" data-gate="${view}">${label}</button>`;
    const V = {
      in: () => `<h1>Sign in</h1>${g.notice ? `<p class="tell" role="status">${esc(g.notice)}</p>` : ""}${form(email + pwField("g-pw", "Password", "current-password", `<button type="button" class="lost" data-gate="forgot">Forgot password</button>`), "Sign in", "Signing in")}<div class="alt">${googleBtn()}${to("join", "Create an account")}</div><a class="invite" href="#/visit">${icon("plane")}<span>Coming from Australia for Nationals 2027?</span>${icon("arrow-right")}</a>`,
      join: () => `<h1>Create your account</h1>${form(`<label class="field"><span>Full name</span><input id="g-name" name="name" autocomplete="name" /></label>` + email + pwField("g-pw", `Password (${PW_MIN} or more characters)`, "new-password"), "Create account", "Creating")}<div class="alt">${googleBtn()}${to("in", "I have an account")}</div>`,
      forgot: () => `<h1>Reset your password</h1>${form(email, "Email me a reset link", "Sending")}<div class="alt">${to("in", "Back to sign in")}</div>`,
      mail: () => `<h1>Check your email</h1><p>Open the link we sent to <b style="color:var(--ink)">${esc(g.email)}</b> ${g.mail === "reset" ? "to choose a new password" : "on any device, then sign in"}</p>${err}<div class="alt">${to("in", "Back to sign in")}<button class="btn" data-resend ${g.busy ? "disabled" : ""}>${g.busy ? "Sending" : "Send it again"}</button></div>`,
      new: () => `<h1>Choose a new password</h1>${form(pwField("g-pw", `Password (${PW_MIN} or more characters)`, "new-password"), "Save and sign in", "Saving")}`,
    };
    return `<div class="gate ${shown.startsWith("gate") ? "" : "in"}"><div class="crest"><canvas aria-hidden="true"></canvas><img src="img/logo.webp" width="765" height="645" alt="USAFL Umpires Association" /></div>
      <div class="side"><section class="mid">${V[g.view]()}</section>
      <nav class="foot" aria-label="More"><a href="${NATIVE ? BACK : ""}nationals/">Nationals 2026</a><a href="${NATIVE ? BACK : ""}privacy.html">Privacy</a><a href="${NATIVE ? BACK : ""}terms.html">Terms</a></nav></div></div>`;
  }
  // The dot pattern from the orange cards, rolling slowly and swelling under the pointer.
  function rollDots(box) {
    const cv = $("canvas", box), cx = cv.getContext("2d"), gap = 20, still = calm(); let w = 0, h = 0, px = -999, py = -999, near = 0, want = 0;
    const draw = (now) => {
      if (!cv.isConnected) return;
      if (cv.clientWidth !== w || cv.clientHeight !== h) { w = cv.clientWidth; h = cv.clientHeight; const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.fillStyle = "#1a0c05"; }
      const t = still ? 0 : now / 1000, far = Math.hypot(w, h); near += (want - near) * 0.08;
      cx.clearRect(0, 0, w, h); cx.beginPath();
      for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
        const edge = Math.hypot((x - w / 2) / w, (y - h / 2) / h) * 1.9 - 0.62, wave = 0.5 + 0.5 * Math.sin((x * 0.8 + y) / far * 9 - t * 0.7), touch = near * Math.max(0, 1 - Math.hypot(x - px, y - py) / 150);
        const r = Math.max(0, edge) * (2 + 6.5 * wave) + touch * 4; if (r > 0.4) { cx.moveTo(x + r, y); cx.arc(x, y, Math.min(r, 9), 0, 7); }
      }
      cx.fill(); if (!still) requestAnimationFrame(draw);
    };
    box.onpointermove = (e) => { const b = box.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; want = 1; }; box.onpointerleave = () => { want = 0; };
    if (still) new ResizeObserver(() => draw(0)).observe(box); else requestAnimationFrame(draw);
  }
  async function gateSubmit() {
    const g = gate, val = (id) => ($(id) || { value: "" }).value, pass = val("#g-pw"), name = val("#g-name").trim(); if ($("#g-email")) g.email = val("#g-email").trim();
    const fail = (m, id) => { g.error = m; g.busy = false; render(); const el = id && $(id); if (el) { el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", "g-e"); el.focus(); } };
    if (g.view === "join" && !name) return fail("Enter your name", "#g-name");
    if (g.view !== "new" && !isEmail(g.email)) return fail("Enter your email address", "#g-email");
    if (g.view === "in" && !pass) return fail("Enter your password", "#g-pw");
    if ((g.view === "join" || g.view === "new") && pass.length < PW_MIN) return fail(`Make your password ${PW_MIN} or more characters`, "#g-pw");
    g.busy = true; g.error = ""; render();
    try {
      if (g.view === "forgot") { await Hub.sendReset(g.email, BACK); return openGate("mail", { mail: "reset" }); }
      if (g.view === "new") await Hub.setPassword(pass);
      else if (g.view === "in") await Hub.signIn(g.email, pass);
      else if (await joinOrIn(g.email, pass, { full_name: name, preferred_name: name.split(" ")[0] }) === "confirm") return openGate("mail", { mail: "confirm" });
      if (g.email) offerToSave(g.email, pass, name);
    } catch (e) {
      if (e.code === "email_not_confirmed") return openGate("mail", { mail: "confirm" });
      if (e.code === "user_already_exists") return openGate("in", { notice: "You already have an account with this email. Sign in, or reset your password." });
      if (g.view === "new" && e.status === 401) return openGate("forgot", { error: "That link has expired. Send yourself a new one." });
      return fail(g.view === "forgot" ? linkError(e) : authError(e), g.view === "forgot" ? "#g-email" : "#g-pw");
    }
    openGate("in", { email: "" }); startLive();
  }
  async function resendMail() {
    gate.busy = true; gate.error = ""; render();
    try { await (gate.mail === "reset" ? Hub.sendReset : Hub.resendConfirm)(gate.email, BACK); toast("Sent again"); } catch (e) { gate.error = linkError(e); }
    gate.busy = false; render();
  }
  const passwordSheet = () => sheet(`<h2>Change password</h2><form id="pw-form" novalidate style="margin-top:20px"><input type="email" name="email" autocomplete="username" value="${esc(S.profile.email)}" hidden />${pwField("new-pw", `New password (${PW_MIN} or more characters)`, "new-password")}<p class="err" id="pw-e" role="alert" hidden style="margin-top:12px"></p><div class="acts"><button class="btn main">Save</button></div></form>`);
  async function changePassword() {
    const pass = $("#new-pw").value, btn = $("#pw-form .btn.main"), fail = (m) => { $("#pw-e").textContent = m; $("#pw-e").hidden = false; btn.disabled = false; $("#new-pw").focus(); };
    if (pass.length < PW_MIN) return fail(`Make your password ${PW_MIN} or more characters`);
    btn.disabled = true; try { await Hub.setPassword(pass); } catch (e) { return fail(authError(e)); }
    offerToSave(S.profile.email, pass, S.profile.full_name); closeSheet(); toast("Password changed");
  }
  async function startLive() {
    mode = "loading"; render();
    try {
      const row = await Hub.profile();
      if (!row || !row.is_active) { Hub.forget(); mode = "gate"; gate.view = "in"; gate.notice = row ? "Your account is paused. Contact the committee to get back in." : "We couldn't find your profile. Contact the committee."; render(); return; }
      useProfile(row); role = LIVE_ROLE[row.role]; mode = "live";
      if (role === "staff") await loadApplications().catch(() => { S.applications = []; appsLive = true; appsError = "Couldn't load the EOIs. Reload to try again."; });
      if (row.role === "applicant") try {
        // A visiting Australian's answers ride along on the new account (or wait on this device) until first sign-in.
        let app = await Hub.application();
        if (!app) {
          const pending = visit.sent || visit.claim ? visitAnswers(visit) : (await Hub.metadata()).visit;
          if (pending && pending.track) {
            const done = await handIn(pending, (visit.sent || visit.claim ? visitName() : "") || row.full_name); app = done.app; useProfile(done.row);
          }
        }
        if (app && app.answers && app.answers.track === "nationals-2027") {
          role = "visitor"; Hub.welcome(); S.visitStatus = app.status; S.visitStage = app.travel_stage; S.visitDates = app.arrive_on && app.leave_on ? { arrive: app.arrive_on, leave: app.leave_on } : null; S.visitMessage = app.decision_message || "";
          S.visit = Object.assign({ state: "", league: "", disciplines: [], years: "", level: "", been: "", note: "" }, app.answers);
          const ticks = store.get("usafl.hub.visitDone") || []; S.visitSteps.forEach((s, i) => { s.done = i === 0 || ticks.includes(s.title) || !!(s.dates && S.visitDates); });
          visit = blankVisit(); store.set("usafl.hub.visit", null);
        }
      } catch (e) { // Still signed in, and any answers stay on this device to send on the next visit. Never fall back to sample data.
        mode = "gate"; gate.view = "in"; gate.notice = "We couldn't load your details. Check your connection and reload the page.";
      }
    } catch (e) {
      mode = "gate";
      if (e.status && e.status < 500) { Hub.forget(); gate.notice = "Your sign-in has expired. Sign in again."; } else gate.notice = "We couldn't reach the hub. Check your connection and reload.";
    }
    if (route() === "visit" && !newcomer()) history.replaceState(null, "", location.pathname + location.search + "#/home");
    render();
  }

  // ---------- sheets, reel, toast ----------
  const dlg = $("#sheet");
  function sheet(html, cls = "") { dlg.className = cls; dlg.innerHTML = `<button class="icon-btn x" data-close aria-label="Close">${icon("x")}</button>` + html; dlg.showModal(); dlg.scrollTop = 0; }
  const closeSheet = () => { const v = $("video", dlg); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } if (dlg.open) dlg.close(); };
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeSheet(); });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(); });
  // iPhone and Safari need partial downloads for video, which Cloudflare's static hosting can't send, so they get the segmented copy.
  function openReel() {
    sheet(`<div class="reel"><video playsinline loop poster="media/reel-poster.webp" aria-label="The latest USAFL umpiring reel"></video><button class="tap" data-rl="play" aria-label="Pause"></button><div class="reel-bar"><button data-rl="play" aria-label="Pause">${icon("pause")}</button><input type="range" min="0" max="1000" value="0" aria-label="Seek" /><button data-rl="mute" aria-label="Mute">${icon("volume-2")}</button></div></div>`, "film");
    $(".reel", dlg).append($(".x", dlg));
    const v = $("video", dlg), r = $("input", dlg), ua = navigator.userAgent, apple = /iPad|iPhone|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Android/.test(ua));
    v.src = !NATIVE && apple && v.canPlayType("application/vnd.apple.mpegurl") ? "media/hls/reel.m3u8" : "media/reel.mp4";
    const sync = () => { $$('[data-rl="play"]', dlg).forEach((b) => b.setAttribute("aria-label", v.paused ? "Play" : "Pause")); const b = $('.reel-bar [data-rl="play"]', dlg), m = $('[data-rl="mute"]', dlg); if (b) b.innerHTML = icon(v.paused ? "play" : "pause"); if (m) { m.innerHTML = icon(v.muted ? "volume-x" : "volume-2"); m.setAttribute("aria-label", v.muted ? "Turn sound on" : "Mute"); } };
    ["play", "pause", "volumechange"].forEach((n) => v.addEventListener(n, sync));
    v.addEventListener("timeupdate", () => { if (v.duration) { const p = v.currentTime / v.duration; r.value = p * 1000; r.style.setProperty("--p", p * 100 + "%"); } });
    r.addEventListener("input", () => { if (v.duration) v.currentTime = (r.value / 1000) * v.duration; });
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); sync(); });
  }
  let tt = 0, undo = null;
  function toast(text, fn) { const el = $("#toast"); undo = fn || null; el.innerHTML = `<span>${esc(text)}</span>${fn ? "<button data-undo>Undo</button>" : ""}`; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), fn ? 7000 : 3000); }

  // ---------- render ----------
  const PAGES = {
    home: { umpire: homeUmpire, applicant: homeApplicant, visitor: homeVisitor, staff: homeStaff },
    games: { umpire: viewGames }, accreditation: { umpire: viewAccreditation },
    training: { umpire: viewTraining, applicant: viewTraining, staff: viewTraining },
    news: { umpire: viewNews, applicant: viewNews, visitor: viewNews, staff: viewNews }, profile: { umpire: viewProfile, applicant: viewProfile, visitor: viewProfile, staff: viewProfile },
    application: { applicant: viewApplication }, steps: { applicant: viewSteps }, checklist: { visitor: viewChecklist }, trip: { visitor: viewTrip },
    applications: { staff: viewApplications }, documents: { staff: viewDocuments }, members: { staff: viewMembers },
  };
  // Addresses from the previous design keep working.
  const MOVED = { appointments: "games", events: "games", compliance: "accreditation", learning: "training", announcements: "news", "getting-started": "steps", ready: "checklist", more: "home" };
  function shell(r) {
    const badge = role === "staff" ? { documents: S.docsWaiting.length } : {}, cur = r === "training" && role === "staff" ? "" : r;
    const links = navFor().map((n) => `<a href="#/${n[0]}" ${n[0] === cur ? 'aria-current="page"' : ""}>${icon(n[2])}<span>${n[1]}</span>${badge[n[0]] ? `<span class="count">${badge[n[0]]}</span>` : ""}</a>`).join("");
    const live = mode === "live", swap = !live || LIVE_ROLE[me.role] === "staff";
    const bar = realOnly() ? "" : `<div class="sample">${live ? `<span>Your profile${appsLive ? " and EOIs are" : " is"} live, the rest is sample data</span>` : `<span>Sample data</span>`}${swap ? `<label>Viewing as <select data-role aria-label="Viewing as">${Object.keys(ROLES).map((k) => `<option value="${k}" ${k === role ? "selected" : ""}>${ROLES[k]}</option>`).join("")}</select></label>` : ""}${live ? "" : "<button data-signin>Sign in</button>"}</div>`;
    $("#top").innerHTML = `${bar}<div class="bar"><a class="mark" href="#/home"><img src="icons/icon-192.png" alt="" /><span>USAFL Umpires Hub</span></a><nav class="links" aria-label="Main">${links}</nav><div class="tools">${realOnly() ? "" : `<a class="icon-btn" href="#/news" aria-label="News${unread() ? ", new post" : ""}" ${r === "news" ? 'aria-current="page"' : ""}>${icon("bell")}${unread() ? '<i class="dot"></i>' : ""}</a>`}<a class="face ${S.profile.photo ? "pic" : ""}" href="#/profile" aria-label="Profile">${S.profile.photo ? `<img src="${esc(S.profile.photo)}" alt="" />` : esc(initials(S.profile.full_name))}</a></div></div>`;
    $("#tabs").innerHTML = links;
  }
  let shown = "";
  function render() {
    const view = $("#view"), visiting = route() === "visit" && mode !== "loading";
    if (visiting && mode === "live" && !newcomer()) { location.replace("#/home"); return; }
    if (newcomer() && visit.sent && !visiting) { startLive(); return; } // just sent it, so load their real dashboard
    if (MOVED[route()] && mode !== "gate") { location.replace("#/" + MOVED[route()]); return; }
    const out = mode === "gate" || mode === "loading" || visiting;
    document.body.classList.toggle("out", out); $("#bulk").classList.remove("on");
    if (out) {
      document.body.classList.remove("focus"); view.className = "";
      if (mode === "loading") { view.innerHTML = `<div class="loading" role="status"><span class="sr">Signing you in</span><i></i><i></i><i></i></div>`; shown = ""; return; }
      if (visiting) {
        if (newcomer() && visit.step < 0 && !visit.first) { const n = (me.full_name || "").trim().split(/\s+/); visit.first = n.shift() || ""; visit.last = n.join(" "); }
        const keep = $("#globe"), first = !keep, pw = $("#fly-pw") ? $("#fly-pw").value : ""; view.innerHTML = viewVisit(); if (pw && $("#fly-pw")) $("#fly-pw").value = pw;
        if (keep) $("#globe").replaceWith(keep); else { const c = $("#globe"); globe = window.HubGlobe(c); const g = globe; if (window.ResizeObserver) new ResizeObserver(() => { if (c.isConnected) g.repaint(); }).observe(c); c.addEventListener("click", (e) => { const b = c.getBoundingClientRect(), id = globe.hit(e.clientX - b.left, e.clientY - b.top); if (id) pickState(id); }); flown = null; }
        const at = visit.sent ? "sent" : visit.step + visit.state; if (at !== flown) { flyTo(first); flown = at; } else if (globe.ontick) flyTo(true);
        shown = "visit"; return;
      }
      const typed = ["g-name", "g-pw"].map((id) => [id, $("#" + id)]).filter((x) => x[1]).map((x) => [x[0], x[1].value]); view.innerHTML = viewGate(); rollDots($(".crest"));
      if (shown === "gate" + gate.view) typed.forEach(([id, v]) => { if ($("#" + id)) $("#" + id).value = v; }); // a redraw never loses what's typed
      shown = "gate" + gate.view; return;
    }
    if (realOnly() && (route() === "news" || (newcomer() && !["home", "profile"].includes(route())))) { location.replace("#/home"); return; }
    const r = route(), page = PAGES[r] && PAGES[r][role], key = role + location.hash;
    shell(r); if (r !== "training" || !parts()[1]) play = null;
    const html = page ? page(parts()[1]) : `${title("Page not found")}<a class="btn main" href="#/home">Go home</a>`;
    const focus = r === "training" && !!parts()[1] && role !== "staff";
    document.body.classList.toggle("focus", focus); view.innerHTML = html;
    if (key !== shown && !focus) { view.classList.remove("in"); void view.offsetWidth; view.classList.add("in"); } else view.classList.remove("in");
    shown = key; syncBulk();
    document.title = (r === "home" ? "" : (navFor().find((n) => n[0] === r) || [0, cap(r)])[1] + " · ") + "USAFL Umpires Hub";
    const tg = $("#trip-globe"); if (tg) { const from = (PORTS[S.visit.state] || { at: INLAND }).at, g = window.HubGlobe(tg); tg._g = g; g.go({ from, t: 0.5, at: [-155, 6], zoom: 1, route: true }, true); g.go({ from, t: 1, at: [-155, 6], zoom: 1, route: true, ms: 2200 }); g.spinnable(); }
  }
  const go = (h) => { if (location.hash === h) render(); else location.hash = h; };
  function applyTheme() { const t = store.get("usafl.theme"), d = t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.dataset.theme = d ? "dark" : "light"; $("#theme-color").content = d ? "#0e0e0d" : "#eae9e4"; if (NATIVE) window.Capacitor.Plugins.StatusBar.setStyle({ style: d ? "DARK" : "LIGHT" }).catch(() => {}); [globe, ($("#trip-globe") || {})._g].forEach((g) => { if (g) g.repaint(); }); }
  function pickState(id) { visit.state = id; visitError = ""; visitDir = false; saveVisit(); render(); const b = id === "OTHER" ? $('[data-v="place"]') : $(`[data-state="${id}"]`); if (b) b.focus({ preventScroll: id !== "OTHER" }); }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const t = e.target, on = (s) => t.closest(s); let b;
    if (NATIVE && (b = on("a[download]"))) { // the app's web view can't download, so the file goes to the share sheet
      e.preventDefault(); const P = window.Capacitor.Plugins;
      P.Filesystem.writeFile({ path: b.download, directory: "CACHE", encoding: "utf8", data: decodeURIComponent(b.href.slice(b.href.indexOf(",") + 1)) }).then((f) => P.Share.share({ files: [f.uri] })).catch(() => {}); return;
    }
    if (on("[data-undo]")) { $("#toast").classList.remove("on"); if (undo) undo(); undo = null; return; }
    if (on("[data-close]")) return closeSheet();
    if ((b = on("[data-rl]"))) { const v = $("video", dlg); if (b.dataset.rl === "mute") v.muted = !v.muted; else if (v.paused) v.play().catch(() => {}); else v.pause(); return; }
    if ((b = on("[data-copy]"))) { const m = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(m) : Promise.reject()).then(() => toast(`Copied ${m}`), () => toast(`Couldn't copy. It's ${m}`)); return; }
    if ((b = on("[data-ui]"))) { const [k, v] = b.dataset.ui.split("="); ui[k] = v; docSel.clear(); if (b.tagName === "A") return; if ((k === "apps" || k === "disc" || k === "stage") && parts()[1]) location.hash = "#/applications"; else render(); const f = $(`[data-ui="${k}=${v}"]`); if (f) f.focus({ preventScroll: true }); return; }
    if ((b = on("[data-theme]")) && b.tagName === "BUTTON") { if (b.dataset.theme) store.set("usafl.theme", b.dataset.theme); else try { localStorage.removeItem("usafl.theme"); } catch (x) {} applyTheme(); render(); return; }
    // training
    if ((b = on("[data-answer]"))) return playStep("answer", b.dataset.answer);
    if ((b = on("[data-play]"))) return playStep(b.dataset.play);
    // the journey
    if ((b = on("[data-state]"))) return pickState(b.dataset.state);
    if ((b = on("[data-one]"))) { const f = b.dataset.one; visit[f] = b.dataset.val; visitError = ""; visitDir = false; saveVisit(); render(); ($('[data-v="heardOther"]') || $(`[data-one="${f}"][aria-checked="true"]`)).focus(); return; }
    if ((b = on("[data-many]"))) { const d = b.dataset.many; visit.disciplines = visit.disciplines.includes(d) ? visit.disciplines.filter((x) => x !== d) : ["field", "boundary", "goal"].filter((x) => x === d || visit.disciplines.includes(x)); visitError = ""; visitDir = false; saveVisit(); render(); $(`[data-many="${d}"]`).focus(); return; }
    if (on("[data-weekend]")) return weekendSheet();
    if (on("[data-coming]")) return stageSheet();
    if (on("[data-dates]")) return datesSheet();
    if ((b = on("[data-look]"))) { const g = ($("#trip-globe") || {})._g; if (g) g.look(b.dataset.look === "to" ? [-84.67, 39.05] : (PORTS[S.visit.state] || { at: INLAND }).at); return; }
    if ((b = on("[data-day]"))) return pickDay(b.dataset.day);
    if ((b = on("[data-month]"))) { picking.at += +b.dataset.month; return drawCal(`[data-month="${b.dataset.month}"]`); }
    if (on("[data-savedates]")) return saveDates();
    if ((b = on("[data-stage]"))) return setStage(+b.dataset.stage);
    if ((b = on("[data-step]"))) { // unfold in place so it can animate
      const s = S.visitSteps[+b.dataset.step].title, open = !stepsOpen.has(s); stepsOpen[open ? "add" : "delete"](s);
      b.closest(".task").classList.toggle("open", open); b.setAttribute("aria-expanded", open); $("#step-" + b.dataset.step).inert = !open; $(".how span", b).textContent = open ? "Close" : "How to"; return;
    }
    if ((b = on("[data-fly]"))) { const a = b.dataset.fly; if (a === "next") flyNext(1); else if (a === "back") flyNext(-1); else if (a === "resend") resendVisit(); else if (a === "enter") startLive(); else if (a === "signin") { openGate("in", { email: visit.email }); go("#/home"); } return; }
    // sign in and out
    if (on("[data-signin]") || on("[data-signout]")) { const live = mode === "live"; mode = "gate"; me = null; Object.assign(gate, { view: "in", mail: "", error: "", notice: live ? "You're signed out." : "" }); if (live) { Hub.signOut(); history.replaceState(null, "", location.pathname + location.search + "#/home"); } render(); scrollTo(0, 0); return; }
    if (on("[data-resend]")) return resendMail();
    if (on("[data-google]")) { sessionStorage.setItem("usafl.hub.viaGoogle", "1"); Hub.googleUrl(location.origin + "/").then((u) => { location.href = u; }, () => toast("Google sign-in isn't available in this browser. Use your password.")); return; }
    if ((b = on("[data-gate]"))) { if ($("#g-email")) gate.email = $("#g-email").value.trim(); openGate(b.dataset.gate); const f = $("#gate-form input"); if (f) f.focus({ preventScroll: true }); return; }
    if ((b = on("[data-peek]"))) { const i = $("#" + b.dataset.peek), show = i.type === "password"; i.type = show ? "text" : "password"; b.textContent = show ? "Hide" : "Show"; b.setAttribute("aria-label", show ? "Hide password" : "Show password"); return; }
    if (on("[data-password]")) return passwordSheet();
    // everyday
    if (on("[data-reel]")) return openReel();
    if ((b = on("[data-check]"))) {
      const [k, i] = b.dataset.check.split(":"), o = (k === "visit" ? S.visitSteps : S.onboarding)[+i]; if (k === "visit" && +i === 0) return;
      o.done = !o.done; if (k === "visit" && mode === "live") keepTicks(); render(); const f = $(`[data-check="${k}:${i}"]`); if (f) f.focus({ preventScroll: true }); return;
    }
    if ((b = on("[data-withdraw]"))) { const was = S.application.status; S.application.status = b.dataset.withdraw; render(); toast(b.dataset.withdraw === "withdrawn" ? "EOI withdrawn" : "EOI sent", () => { S.application.status = was; render(); }); return; }
    if ((b = on("[data-save]"))) return saveProfile(b);
    if (on("[data-nophoto]")) return setPhoto(null);
    // committee
    if (on("[data-write]")) return writeSheet();
    if ((b = on("[data-post]"))) {
      const ti = $("#an-t").value.trim(), bo = $("#an-b").value.trim(), draft = b.dataset.post === "draft"; if (!ti || !bo) { $("#an-e").hidden = false; $(ti ? "#an-b" : "#an-t").focus(); return; }
      const p = { title: ti, body: bo, days: 0, audience: $("#an-a").value || null, draft }; S.announcements.unshift(p); closeSheet(); render(); toast(draft ? "Draft saved" : `Sent to ${AUDIENCE[p.audience || ""]}`, () => { S.announcements.splice(S.announcements.indexOf(p), 1); render(); }); return;
    }
    if ((b = on("[data-send]"))) { const p = S.announcements[+b.dataset.send]; p.draft = false; p.days = 0; render(); toast(`Sent to ${AUDIENCE[p.audience || ""]}`, () => { p.draft = true; render(); }); return; }
    if ((b = on("[data-docact]"))) return decideDocs([b.dataset.id], b.dataset.docact);
    if ((b = on("[data-bulk]"))) { if (b.dataset.bulk === "clear") { docSel.clear(); memSel.clear(); render(); } else decideDocs([...docSel], b.dataset.bulk); return; }
    if (on("[data-assign-open]")) return assignSheet();
    if ((b = on("[data-assign]"))) { const m = TRAINING.find((x) => x.id === b.dataset.assign), who = S.members.filter((x) => memSel.has(x.id) && !x.assigned.includes(m.title)), n = memSel.size; who.forEach((x) => x.assigned.push(m.title)); memSel.clear(); closeSheet(); render(); toast(`${m.title} assigned to ${plural(n, "umpire")}`, () => { who.forEach((x) => x.assigned.splice(x.assigned.indexOf(m.title), 1)); render(); }); return; }
    if ((b = on("[data-member]"))) return memberSheet(b.dataset.member);
    const app = role === "staff" && route() === "applications" ? currentApp() : null;
    if (!app) return;
    if (on("[data-note]")) { const body = $("#note").value.trim(); if (!body) { $("#note").focus(); return; } const n = { author: S.profile.full_name, days: 0, body }; app.notes.push(n); render(); toast("Note saved"); if (app.live) Hub.addNote(app.user_id, body).catch(() => { app.notes.splice(app.notes.indexOf(n), 1); render(); toast("Couldn't save that note. Try again."); }); }
  });
  function saveProfile(btn) {
    const P = S.profile; ["full_name", "preferred_name", "phone", "city", "state", "home_club"].forEach((k) => { P[k] = $("#pf-" + k).value.trim(); });
    if (!P.full_name) P.full_name = mode === "live" ? me.full_name || me.email.split("@")[0] : "Sam Carter";
    P.disciplines = $$("[data-disc]:checked").map((c) => c.dataset.disc);
    if (mode !== "live") { render(); toast("Saved"); return; }
    btn.disabled = true; const nul = (v) => v || null;
    Hub.saveProfile({ full_name: P.full_name, preferred_name: nul(P.preferred_name), phone: nul(P.phone), city: nul(P.city), state: nul(P.state), home_club: nul(P.home_club), disciplines: P.disciplines })
      .then((row) => { useProfile(row); render(); toast("Saved"); }, () => { btn.disabled = false; toast("Couldn't save your profile. Try again."); });
  }
  document.addEventListener("change", (e) => {
    if (e.target.id === "pf-photo" && e.target.files[0]) { setPhoto(e.target.files[0]); e.target.value = ""; return; }
    const t = e.target;
    if (t.matches("[data-role]")) { role = t.value; if (mode !== "live") store.set("usafl.hub.previewRole", role); memSel.clear(); docSel.clear(); go("#/home"); scrollTo(0, 0); return; }
    if (t.matches("[data-doc], [data-mem]")) { const s = t.dataset.doc ? docSel : memSel, id = t.dataset.doc || t.dataset.mem; t.checked ? s.add(id) : s.delete(id); syncBulk(); return; }
    if (t.matches("[data-upload]") && t.files.length) { const c = S.compliance.find((x) => x.id === t.dataset.upload), was = { status: c.status, file: c.file }; c.status = "pending_review"; c.file = t.files[0].name; render(); toast(`${c.name} sent to the committee`, () => { Object.assign(c, was); render(); }); }
  });
  document.addEventListener("input", (e) => { const t = e.target; if (t.dataset.v) { visit[t.dataset.v] = t.value; saveVisit(); } else if (t.id === "mem-q") { ui.q = t.value; $("#mem-rows").innerHTML = memRows(); $("#mem-mail").innerHTML = memMail(); } else if (t.id === "eoi-q") { ui.find = t.value; $("#eoi-rows").innerHTML = natRows(); } });
  document.addEventListener("submit", (e) => {
    e.preventDefault(); const id = e.target.id;
    if (id === "fly-form") return flyNext(1);
    if (id === "gate-form") return gateSubmit();
    if (id === "pw-form") return changePassword();
  });
  addEventListener("hashchange", () => { if (dlg.open) closeSheet(); docSel.clear(); memSel.clear(); render(); scrollTo(0, 0); if (appsLive && mode === "live" && route() === "applications" && !parts()[1]) refreshApplications(); });
  let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (globe && $("#globe")) flyTo(true); const g = ($("#trip-globe") || {})._g; if (g) g.repaint(); }, 80); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

  // ---------- boot ----------
  // ?preview=nogames and ?preview=offseason show the empty states (sample data only).
  const pv = new URLSearchParams(location.search).get("preview"); if (pv === "nogames" || pv === "offseason") S.appointments = []; if (pv === "offseason") S.events = [];
  applyTheme();
  const google = Hub.takeGoogle(location.hash); if (google) history.replaceState(null, "", location.pathname + "#/home");
  const back = Hub.takeRedirect(/[?&]error=/.test(location.search) ? location.search.slice(1) : location.hash); if (back) history.replaceState(null, "", location.pathname + "#/home");
  const viaGoogle = sessionStorage.getItem("usafl.hub.viaGoogle"); sessionStorage.removeItem("usafl.hub.viaGoogle");
  const noGoogle = "Google sign-in didn't finish. Try again, or use your password.";
  if (back === "error") gate.notice = viaGoogle ? noGoogle : "That link has expired or was already used. Sign in, or reset your password.";
  if (google) { mode = "loading"; render(); google.then(startLive, () => { mode = "gate"; gate.view = "in"; gate.notice = noGoogle; render(); checkGoogle(); }); }
  else if (back === "reset") { gate.view = "new"; render(); } else if (Hub.signedIn) startLive(); else render();
  if (!Hub.signedIn && !google) checkGoogle();
})();
