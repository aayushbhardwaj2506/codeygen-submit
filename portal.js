// Shared by results.html and admin.html: signing in and talking to the database.
const C = window.SUBMIT, $ = (id) => document.getElementById(id);
// Owner and in-charges: forgotten when the tab closes. Judges: remembered on their device until the 12 hours are over or they sign out.
const kept = (k) => (sessionStorage.getItem("portal") ? sessionStorage : localStorage).getItem(k) || "";
const store = { get token() { return kept("portal"); }, get role() { return kept("role"); } };
const call = async (name, body) => {
  const r = await fetch(C.url.replace(/\/+$/, "") + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error("refused");
  return r.json();
};
const isCode = (s) => /^[A-HJ-NP-Z2-9]{4}(-?[A-HJ-NP-Z2-9]{4}){3}$/.test(s.trim());
async function signIn(secret) {   // a personal code, or the owner's password
  const r = isCode(secret) ? await call("code_login", { p_code: secret }) : await call("owner_login", { p_password: secret });
  return keep(r);
}
function keep(r) {
  if (r.token) { forget(); const s = r.role === "judge" ? localStorage : sessionStorage; s.setItem("portal", r.token); s.setItem("role", r.role); }
  return r;
}
function forget() { for (const s of [sessionStorage, localStorage]) { s.removeItem("portal"); s.removeItem("role"); } }
function setUpSignIn(start) {
  const f = $("f"), go = async (secret) => {
    $("msg").textContent = ""; $("go").disabled = true;
    try {
      const r = await signIn(secret);
      if (r.token) { f.pw.value = ""; await start(); } else $("msg").textContent = r.error;
    } catch { $("msg").textContent = "Could not connect. Check your internet and try again."; }
    $("go").disabled = false;
  };
  f.addEventListener("submit", (ev) => { ev.preventDefault(); go(f.pw.value); });
  addEventListener("hashchange", () => { if (location.hash.startsWith("#code=")) location.reload(); });   // a link opened while the page is already open
  const invite = /^#code=([\w-]+)$/.exec(location.hash);   // personal link; the code is removed from the address at once
  if (invite) { history.replaceState(null, "", location.pathname); forget(); go(invite[1]); }
  else if (store.token) start().catch(() => { $("msg").textContent = "Could not connect. Please reload."; });
}
