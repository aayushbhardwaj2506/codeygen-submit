const NAMES = { submissions: "Final results", practice: "Practice run" };   // the demo list is not shown
const NONE = "No results yet. Scores appear here after the AI judge has run.";
let ready = false;   // true once the real results are in
let latest = 0;
const stamp = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const PAGE = /^(board|live)$|^(leaderboard|statistics|reports\/[\w-]+)\.html$/;
function show(html) {   // a fresh frame each time, so refresh and Back behave
  const old = $("page"), frame = old.cloneNode(false);
  frame.srcdoc = html; old.replaceWith(frame);
}
function go(list, name) {   // the address remembers the page, so Back works
  const h = "#" + list + "/" + name;
  if (location.hash === h) route(); else location.hash = h;
}
const homePage = () => ready ? "board" : "live";   // before the real results: who has submitted so far
function route() {
  if (!store.token || $("view").hidden || !$("list").options.length) return;
  const m = /^#(\w+)\/(.+)$/.exec(location.hash), known = m && [...$("list").options].some((o) => o.value === m[1]);
  if (known) $("list").value = m[1];
  const page = known && PAGE.test(m[2]) ? m[2] : homePage(), rep = /^reports\/(.+)\.html$/.exec(page);
  openId = rep ? rep[1] : null; $("scorethis").hidden = true; closeForm();
  document.querySelectorAll("[data-page]").forEach((b) => b.dataset.page === page ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  $("board").hidden = page !== "board"; $("live").hidden = page !== "live"; $("page").hidden = page === "board" || page === "live";
  page === "board" ? openBoard() : page === "live" ? openLive() : load(page);
  if (rep) getBoard().then((ok) => { if (ok && openId === rep[1]) $("scorethis").hidden = !student(openId) || scores.locked; }).catch(() => {});
}
function signOut(text = "") {
  latest++; forget(); closeForm(); board = scores = null; $("rows").replaceChildren(); $("podium").replaceChildren(); $("subs").replaceChildren(); $("live").hidden = $("board").hidden = true;
  show(""); history.replaceState(null, "", location.pathname); $("view").hidden = true; $("in").hidden = false; $("msg").textContent = text;
}
const note = (t) => { $("note").textContent = t; $("note").hidden = !t; };

async function load(name) {
  const n = ++latest;
  note("Loading..."); show("");
  try {
    const r = await call("portal_results", { p_token: store.token, p_list: $("list").value, p_name: name });
    if (n !== latest) return;   // something else was opened meanwhile
    if (r.error === "login") return signOut("Please sign in again.");
    if (r.error) return note(name.startsWith("reports/") ? r.error : NONE);
    note(""); show(r.html);
    $("upd").textContent = "Updated " + stamp(r.updated);
  } catch { if (n === latest) note("This could not be loaded. Check your internet and try again."); }
}
// ---- Submissions so far (view only) ----
async function openLive() {
  const n = ++latest; show(""); note($("subs").children.length ? "" : "Loading...");
  await drawLive(n);
}
async function drawLive(n) {
  try {
    const r = await call("portal_live", { p_token: store.token });
    if (n !== latest || !store.token) return;   // something else was opened meanwhile
    if (r.error) return signOut("Please sign in again.");
    note(r.entries.length ? "" : "Nobody has submitted yet.");
    $("count").textContent = r.entries.length;
    $("liveupd").textContent = "Checked " + stamp(r.now);
    $("subs").replaceChildren(...r.entries.map((e) => {
      const li = el("li"), who = el("div"), at = el("span", stamp(e.at), "mut");
      who.append(el("b", e.name), el("small", e.reg_no)); if (e.late) at.append(" ", el("span", "Late", "pill warn"));
      li.append(who, at, ...[["Open site", e.url], ["Open repo", e.repo]].map(([t, u]) => {
        const a = el("a", t); if (/^https?:\/\//i.test(u)) a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", `${t} of ${e.name}`); return a;
      }));
      li.dataset.name = (e.name + " " + e.reg_no).toLowerCase(); return li;
    }));
    findLive();
  } catch { if (n === latest) { note("The list could not be updated. It tries again by itself."); } }
}
function findLive() {
  const q = $("livefind").value.trim().toLowerCase();
  for (const li of $("subs").children) li.hidden = !!q && !li.dataset.name.includes(q);
}
$("livefind").addEventListener("input", findLive);
setInterval(() => { if (!document.hidden && !$("view").hidden && !$("live").hidden) drawLive(latest); }, 30000);
// ---- Judges' scores ----
let board = null, scores = null, boardList = "", openId = null, editing = null, dirty = false;
const el = (tag, text = "", cls = "") => { const x = document.createElement(tag); x.textContent = text; if (cls) x.className = cls; return x; };
const student = (id) => board?.entries.find((x) => x.id === id);
const num = (x) => x == null ? "" : String(Math.round(x * 10) / 10);
async function getBoard() {   // the students and AI marks, then the newest judge scores
  const list = $("list").value;
  const [b, s] = await Promise.all([call("portal_results", { p_token: store.token, p_list: list, p_name: "board.json" }), call("portal_scores", { p_token: store.token, p_list: list })]);
  if (b.error === "login" || s.error === "login") { signOut("Please sign in again."); return false; }
  if (list !== $("list").value) return false;   // another list was chosen meanwhile
  board = b.error ? null : JSON.parse(b.html); scores = s; boardList = list;
  if (board) $("upd").textContent = "AI scores: " + stamp(b.updated);
  return !!board;
}
async function openBoard() {
  const n = ++latest; show("");
  if (boardList !== $("list").value) { $("rows").replaceChildren(); $("podbox").hidden = true; note("Loading..."); }
  try {
    const ok = await getBoard(); if (n !== latest) return;
    note(ok ? "" : NONE); if (ok) draw(); else $("board").hidden = true;
  } catch { if (n === latest) note("The scores could not be loaded. Check your internet and reload."); }
}
function draw() {
  const f = scores.final, last = (e) => f[e.id]?.score ?? e.total;   // 4 votes: judges who scored, the AI in the empty places
  const given = {}; for (const x of scores.all) (given[x.entry] ??= {})[x.scorer] = x.total;
  const judges = [...scores.judges]; for (const x of scores.all) if (!judges.some((j) => j.id === x.scorer)) judges.push({ id: x.scorer, name: x.name });   // others who scored
  const heads = judges.map((j) => j.id === scores.me ? "You" : j.name.split(/[ .]/)[0]);
  $("cols").replaceChildren(...[["#"], ["Student"], [""], ["Final", "n"], ["AI", "n ai"], ...heads.map((h) => [h, "n"]), ["Status"]].map(([t, c]) => el("th", t, c)));
  const by = (a, b) => (last(b) ?? -1) - (last(a) ?? -1) || (b.total ?? -1) - (a.total ?? -1);
  const shown = (e, tag, cls) => { const x = el(tag, "", cls); x.append(el("span", num(last(e)), f[e.id] ? "" : "ai")); return x; };
  const late = board.entries.filter((e) => e.status === "Late").sort(by), on = board.entries.filter((e) => e.status !== "Late"), ranked = on.filter((e) => last(e) != null).sort(by), rest = on.filter((e) => last(e) == null);
  const row = (e, place) => {
    const tr = el("tr"), name = el("td"), a = el("a", e.name), act = el("td"), b = el("button", scores.locked ? "View" : scores.mine[e.id] ? "Edit" : "Score", "q");
    a.href = "#"; a.addEventListener("click", (ev) => { ev.preventDefault(); openForm(e.id); }); name.append(a);
    b.setAttribute("aria-label", `${b.textContent} ${e.name}`); b.addEventListener("click", () => openForm(e.id)); act.append(b);
    tr.append(el("td", place), name, act, shown(e, "td", "n"), el("td", num(e.total), "n ai"), ...judges.map((j) => el("td", num(given[e.id]?.[j.id]) || "-", "n")), el("td"));
    ["Final", "AI", ...heads].forEach((t, i) => { tr.children[i + 3].dataset.l = t; });
    tr.lastChild.append(el("span", e.status, "pill " + ({ Clear: "ok", "Check first": "warn" }[e.status] || "")));
    if (last(e) != null) { const m = el("div", "", f[e.id] ? "meter" : "meter ai"), i = el("i"); i.style.width = last(e) + "%"; m.append(i); name.append(m); }
    tr.dataset.name = e.name.toLowerCase();
    tr.children[3].style.fontWeight = 700; return tr;
  };
  const head = (t) => { const tr = el("tr", "", "sep"), d = el("td", t); d.colSpan = 6 + judges.length; tr.append(d); return tr; };
  $("rows").replaceChildren(...ranked.map((e, i) => row(e, i + 1)), ...(rest.length ? [head(`Not opened by the AI, needs a judge's score (${rest.length})`), ...rest.map((e) => row(e, "-"))] : []), ...(late.length ? [head(`Late, not ranked (${late.length})`), ...late.map((e) => row(e, "-"))] : []));
  find(); $("podbox").hidden = !ranked.length; $("podhead").textContent = scores.locked ? "Final top 3" : "Top 3 so far";
  $("podium").replaceChildren(...ranked.slice(0, 3).map((e, i) => {
    const li = el("li"), b = el("button", e.name), m = el("span", i + 1, "medal"); m.setAttribute("aria-hidden", "true"); b.addEventListener("click", () => openForm(e.id));
    li.append(m, b, shown(e, "div", "step")); return li;
  }));
  $("state").textContent = scores.locked ? "The scores are locked. This is the final result." : "";
  $("lock").hidden = scores.role === "judge"; $("lock").textContent = scores.locked ? "Unlock scores" : "Lock scores";
}
function find() {   // hides the rows that do not match
  const q = $("find").value.trim().toLowerCase();
  for (const tr of $("rows").children) tr.hidden = !!q && !(tr.dataset.name || "").includes(q);
}
$("find").addEventListener("input", find);
const inputs = () => [...$("cats").querySelectorAll("input")];
function sum() {   // blank categories keep the AI marks
  const e = student(editing); let t = 0;
  for (const i of inputs()) { const v = i.value === "" ? e.marks[i.name] : i.valueAsNumber; if (v == null || Number.isNaN(v)) return null; t += v; }
  return Math.min(100, t);
}
function drawForm() {
  const parts = $("sf").way.value === "parts"; $("totalbox").hidden = parts; $("parts").hidden = !parts;
  const used = inputs().some((i) => i.value !== ""), t = sum();
  $("sum").textContent = !used ? "enter at least one category" : t == null ? "fill in every category" : num(t) + " / 100";
}
function openForm(id) {
  const e = student(id), m = scores.mine[id], f = $("sf"); if (!e) return;
  editing = id; dirty = false; f.reset(); $("smsg").textContent = ""; $("who").textContent = e.name;
  $("site").hidden = !/^https?:/i.test(e.url); if (!$("site").hidden) $("site").href = e.url;
  $("report").hidden = e.total == null || openId === id;
  $("notes").replaceChildren(...e.notes.map((x) => el("li", x)));
  $("hint").textContent = e.total == null ? "The AI could not open this site, so fill in every category." : "Fill in only what you want to change. Categories left blank keep the AI marks.";
  $("cats").replaceChildren(...board.criteria.map((c) => {
    const l = el("label"), i = el("input"); i.type = "number"; i.name = c.id; i.min = 0; i.max = c.points; i.step = 0.1; i.inputMode = "decimal"; i.value = m?.marks?.[c.id] ?? "";
    l.append(el("span", `${c.name} (out of ${c.points})`), i, el("small", e.marks[c.id] == null ? "" : "AI " + num(e.marks[c.id]), "ai")); return l;
  }));
  if (m) { f.comment.value = m.comment; if (m.marks) f.way.value = "parts"; else f.total.value = num(m.total); }
  else if ($("showai").checked) f.total.value = num(e.total);   // start from the AI score and adjust it
  const all = scores.all.filter((x) => x.entry === id); $("others").hidden = !all.length;
  $("olist").replaceChildren(...all.map((x) => {
    const li = el("li", `${x.name}: ${num(x.total)}${x.marks ? " (by category)" : ""}${x.comment ? " - " + x.comment : ""}`);
    if (scores.role === "owner" && !scores.locked) { const b = el("button", "Remove", "q"); b.type = "button"; b.addEventListener("click", () => { if (confirm(`Remove the score from ${x.name}?`)) send("portal_score_clear", { p_entry: id, p_scorer: x.scorer }); }); li.append(b); }
    return li;
  }));
  f.querySelectorAll("input,textarea,#save,#clear").forEach((x) => { x.disabled = scores.locked; }); $("clear").hidden = !m; $("save").hidden = scores.locked;
  drawForm(); if (!$("dlg").open) $("dlg").showModal();
}
function closeForm(ask = false) {
  if (!$("dlg").open || (ask && dirty && !confirm("Close without saving your score?"))) return false;
  dirty = false; $("dlg").close(); return true;
}
async function send(name, body) {
  const buttons = $("sf").querySelectorAll("button"), id = editing; $("smsg").textContent = ""; buttons.forEach((b) => { b.disabled = true; });
  try {
    const r = await call(name, { p_token: store.token, p_list: boardList, ...body });
    if (r.error === "login") signOut("Please sign in again. Your last score was not saved.");
    else if (r.error) $("smsg").textContent = r.error;
    else { if (editing === id) closeForm(); if (await getBoard().catch(() => false)) { if (!$("board").hidden) draw(); } note(openId ? "Saved." : ""); }
  } catch { $("smsg").textContent = "Not confirmed. Check your internet and press the button again."; }
  buttons.forEach((b) => { b.disabled = false; });
}
$("sf").addEventListener("submit", (ev) => {
  ev.preventDefault(); const f = ev.target, parts = f.way.value === "parts", used = parts ? inputs().filter((i) => i.value !== "" || i.validity.badInput) : [f.total];
  const wrong = used.find((i) => i.value === "" || !i.checkValidity());
  if (!used.length || wrong) { $("smsg").textContent = !used.length ? "Enter marks for at least one category." : `Enter a number from 0 to ${wrong.max}, with at most one decimal.`; (wrong || inputs()[0]).focus(); return; }
  if (parts && sum() == null) { $("smsg").textContent = "Fill in every category, or give one total."; return; }
  send("portal_score", { p_entry: editing, p_total: parts ? null : f.total.valueAsNumber, p_marks: parts ? Object.fromEntries(used.map((i) => [i.name, i.valueAsNumber])) : null, p_comment: f.comment.value });
});
$("sf").addEventListener("input", () => { dirty = true; drawForm(); });
$("clear").addEventListener("click", () => { if (confirm("Remove your score for this student?")) send("portal_score_clear", { p_entry: editing }); });
$("close").addEventListener("click", () => closeForm(true));
$("dlg").addEventListener("cancel", (ev) => { ev.preventDefault(); closeForm(true); });
$("report").addEventListener("click", (ev) => { ev.preventDefault(); const id = editing; if (closeForm(true)) go(boardList, `reports/${id}.html`); });
$("scorethis").addEventListener("click", () => { if (openId) openForm(openId); });
$("lock").addEventListener("click", async () => {
  const on = !scores.locked; if (!confirm(on ? "Lock the scores? Judges cannot change anything until you unlock them." : "Unlock the scores? Judges can change them again.")) return;
  $("lock").disabled = true;
  try { const r = await call("portal_lock", { p_token: store.token, p_list: boardList, p_locked: on }); if (r.error === "login") signOut("Please sign in again."); else if (r.error) note(r.error); else await openBoard(); }
  catch { note("Not confirmed. Reload the page to see if the scores are locked."); }
  $("lock").disabled = false;
});
const showAi = (on) => { document.body.classList.toggle("noai", !on); $("showai").checked = on; sessionStorage.setItem("ai", on ? "1" : "0"); };
$("showai").addEventListener("change", (ev) => showAi(ev.target.checked)); showAi(sessionStorage.getItem("ai") !== "0");
setInterval(async () => {   // other judges' scores appear by themselves
  if (document.hidden || $("view").hidden || $("board").hidden || $("dlg").open || !board) return;
  try {
    const list = boardList, s = await call("portal_scores", { p_token: store.token, p_list: list });
    if (s.error === "login") return signOut("Please sign in again.");
    if (list === $("list").value && !$("dlg").open && JSON.stringify(s) !== JSON.stringify(scores)) { scores = s; draw(); }
  } catch { /* try again next time */ }
}, 15000);

async function start() {
  const r = await call("portal_results", { p_token: store.token });
  if (r.error) return signOut("Please sign in again.");
  const has = (k) => r.lists.some((x) => x.list === k), lists = Object.keys(NAMES).filter((k) => k === "submissions" || has(k));
  ready = has("submissions"); $("list").hidden = lists.length < 2;
  $("list").replaceChildren(...lists.map((k) => new Option(NAMES[k], k)));
  $("manage").hidden = store.role === "judge"; $("in").hidden = true; $("view").hidden = false;
  route();
}

document.querySelectorAll("[data-page]").forEach((b) => b.addEventListener("click", () => go($("list").value, b.dataset.page)));
$("list").addEventListener("change", () => go($("list").value, "board"));
$("out").addEventListener("click", () => signOut());
addEventListener("message", (e) => {   // a link was clicked inside the page
  if (store.token && e.source === $("page").contentWindow && PAGE.test(e.data?.open)) go($("list").value, e.data.open);
});
addEventListener("hashchange", route);
setUpSignIn(start);
