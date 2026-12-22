const NAMES = { submissions: "Final results", practice: "Practice run", demo: "Demo" };
let latest = 0;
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
  if (!store.token || $("view").hidden || !$("list").options.length) return;
  const m = /^#(\w+)\/(.+)$/.exec(location.hash), known = m && [...$("list").options].some((o) => o.value === m[1]);
  if (known) $("list").value = m[1];
  load(known && PAGE.test(m[2]) ? m[2] : "leaderboard.html");
}
function signOut(text = "") {
  latest++; forget();
  show(""); history.replaceState(null, "", location.pathname); $("view").hidden = true; $("in").hidden = false; $("msg").textContent = text;
}
const note = (t) => { $("note").textContent = t; $("note").hidden = !t; };

async function load(name) {
  const n = ++latest;
  note("Loading..."); show("");
  document.querySelectorAll("[data-page]").forEach((b) => b.dataset.page === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  try {
    const r = await call("portal_results", { p_token: store.token, p_list: $("list").value, p_name: name });
    if (n !== latest) return;   // something else was opened meanwhile
    if (r.error === "login") return signOut("Please sign in again.");
    if (r.error) return note(r.error);
    note(""); show(r.html);
    $("upd").textContent = "Updated " + new Date(r.updated).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";
  } catch { if (n === latest) note("This could not be loaded. Check your internet and try again."); }
}
async function start() {
  const r = await call("portal_results", { p_token: store.token });
  if (r.error) return signOut("Please sign in again.");
  const lists = Object.keys(NAMES).filter((k) => r.lists.some((x) => x.list === k));
  $("list").replaceChildren(...lists.map((k) => new Option(NAMES[k], k)));
  $("manage").hidden = store.role === "judge"; $("in").hidden = true; $("view").hidden = false;
  lists.length ? route() : note("No results yet. They appear here after the judge has run.");
}

document.querySelectorAll("[data-page]").forEach((b) => b.addEventListener("click", () => go($("list").value, b.dataset.page)));
$("list").addEventListener("change", () => go($("list").value, "leaderboard.html"));
$("out").addEventListener("click", () => signOut());
addEventListener("message", (e) => {   // a link was clicked inside the page
  if (store.token && e.source === $("page").contentWindow && PAGE.test(e.data?.open)) go($("list").value, e.data.open);
});
addEventListener("hashchange", route);
setUpSignIn(start);
