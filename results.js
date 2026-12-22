const C = window.SUBMIT, $ = (id) => document.getElementById(id), f = $("f");
const NAMES = { submissions: "Final results", practice: "Practice run", demo: "Demo" };
let token = sessionStorage.getItem("judge") || "", latest = 0;   // forgotten when the tab closes
const call = async (name, body) => {
  const r = await fetch(C.url.replace(/\/+$/, "") + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error("refused");
  return r.json();
};
const PAGE = /^(leaderboard|statistics|reports\/[\w-]+)\.html$/;
function show(html) {   // a fresh frame each time, so refresh and Back behave
  const old = $("page"), frame = old.cloneNode(false);
  frame.srcdoc = html; old.replaceWith(frame);
}
function go(list, name) {   // the address remembers the page, so Back works
  const h = "#" + list + "/" + name;
  if (location.hash === h) route(); else location.hash = h;
}
function route() {
  if (!token || $("view").hidden || !$("list").options.length) return;
  const m = /^#(\w+)\/(.+)$/.exec(location.hash), known = m && [...$("list").options].some((o) => o.value === m[1]);
  if (known) $("list").value = m[1];
  load(known && PAGE.test(m[2]) ? m[2] : "leaderboard.html");
}
function signOut(text = "") {
  token = ""; latest++; sessionStorage.removeItem("judge");
  show(""); history.replaceState(null, "", location.pathname); $("view").hidden = true; $("in").hidden = false; $("msg").textContent = text;
}
const note = (t) => { $("note").textContent = t; $("note").hidden = !t; };

async function load(name) {
  const n = ++latest;
  note("Loading..."); show("");
  document.querySelectorAll("[data-page]").forEach((b) => b.dataset.page === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  try {
    const r = await call("judge_results", { p_token: token, p_list: $("list").value, p_name: name });
    if (n !== latest) return;   // something else was opened meanwhile
    if (r.error === "login") return signOut("Please sign in again.");
    if (r.error) return note(r.error);
    note(""); show(r.html);
    $("upd").textContent = "Updated " + new Date(r.updated).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";
  } catch { if (n === latest) note("This could not be loaded. Check your internet and try again."); }
}
async function start() {
  const r = await call("judge_results", { p_token: token });
  if (r.error) return signOut("Please sign in again.");
  const lists = Object.keys(NAMES).filter((k) => r.lists.some((x) => x.list === k));
  $("list").replaceChildren(...lists.map((k) => new Option(NAMES[k], k)));
  $("in").hidden = true; $("view").hidden = false;
  lists.length ? route() : note("No results yet. They appear here after the judge has run.");
}

f.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  $("msg").textContent = ""; $("go").disabled = true;
  try {
    const r = await call("judge_login", { p_password: f.pw.value });
    if (r.token) { token = r.token; sessionStorage.setItem("judge", token); f.pw.value = ""; await start(); }
    else $("msg").textContent = r.error;
  } catch { $("msg").textContent = "Could not connect. Check your internet and try again."; }
  $("go").disabled = false;
});
document.querySelectorAll("[data-page]").forEach((b) => b.addEventListener("click", () => go($("list").value, b.dataset.page)));
$("list").addEventListener("change", () => go($("list").value, "leaderboard.html"));
$("out").addEventListener("click", () => signOut());
addEventListener("message", (e) => {   // a link was clicked inside the page
  if (token && e.source === $("page").contentWindow && PAGE.test(e.data?.open)) go($("list").value, e.data.open);
});
addEventListener("hashchange", route);
if (token) start().catch(() => signOut("Could not connect. Please sign in again."));
