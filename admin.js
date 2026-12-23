const show = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const box = (t) => new Date(new Date(t).getTime() + 330 * 60000).toISOString().slice(0, 16);   // IST for the input, whatever the device's own zone
const ROLE = { judge: "Judge", incharge: "Portal in-charge" };

function signOut(text = "") { forget(); $("panel").hidden = true; $("new").hidden = $("newpin").hidden = true; $("link").textContent = $("code").textContent = $("pinval").textContent = ""; $("f").hidden = false; $("msg").textContent = text; }
async function ask(name, body, where) {   // returns the answer, or null after showing what went wrong
  $(where).textContent = "";
  try {
    const r = await call(name, { p_token: store.token, ...body });
    if (r.error === "login") { signOut("Please sign in again."); return null; }
    if (r.error) { $(where).className = "bad"; $(where).textContent = r.error; return null; }
    return r;
  } catch { $(where).className = "bad"; $(where).textContent = "Not confirmed. Check your internet and reload to see what was saved."; return null; }
}
function button(text, act) {
  const b = document.createElement("button"); b.type = "button"; b.className = "q"; b.textContent = text;
  b.addEventListener("click", async () => { b.disabled = true; await act(); b.disabled = false; });
  return b;
}
async function people() {
  const r = await ask("portal_people", {}, "pmsg"); if (!r) return false;
  const owner = r.role === "owner"; $("rolebox").hidden = $("run").hidden = !owner;
  $("people").replaceChildren(...r.people.map((p) => {
    const li = document.createElement("li"), d = document.createElement("div"), s = document.createElement("small");
    s.textContent = `${ROLE[p.role]}, ${p.reg_no ? p.reg_no + (p.pin ? ", has a PIN, " : ", ") : ""}${p.last_login ? "last signed in " + show(p.last_login) : "not signed in yet"}`; d.append(p.name, s); li.append(d);
    if (p.role === "judge") li.append(button("New PIN", async () => {
      const reg = p.reg_no || prompt(`Registration number of ${p.name}?`); if (!reg || (p.pin && !confirm(`Make a new PIN for ${p.name}? The old one stops working.`))) return;
      const r = await ask("portal_new_pin", { p_id: p.id, p_reg: reg }, "pmsg"); if (!r) return;
      await people(); $("pinname").textContent = `${r.name} (${r.reg_no})`; $("pinval").textContent = r.pin; $("newpin").hidden = false; $("newpin").focus();
    }));
    if (owner || p.role === "judge") li.append(
      button("New link", async () => { if (confirm(`Make a new link for ${p.name}? Their old one stops working.`)) invite(await ask("portal_change", { p_id: p.id, p_remove: false }, "pmsg")); }),
      button("Remove", async () => { if (confirm(`Remove ${p.name}? They lose access at once. Scores they already gave stay.`) && await ask("portal_change", { p_id: p.id, p_remove: true }, "pmsg")) { $("new").hidden = true; await people(); } }));
    return li;
  }));
  if (!r.people.length) { const li = document.createElement("li"); li.textContent = "Nobody added yet."; $("people").append(li); }
  return true;
}
function invite(r) {
  if (!r) return;
  $("newname").textContent = `Link for ${r.name} (${ROLE[r.role]})`;
  $("code").textContent = r.code.match(/.{4}/g).join("-");
  $("link").textContent = new URL((r.role === "judge" ? "results.html" : "admin.html") + "#code=" + r.code, location.href).href;
  $("copy").textContent = "Copy link"; $("new").hidden = false; $("new").focus();
}
function fill(t) { $("now").textContent = `Now set to: ${show(t.starts_at)} until ${show(t.ends_at)}.`; $("times").start.value = box(t.starts_at); $("times").end.value = box(t.ends_at); }
async function start() {
  if (store.role === "judge") { location.replace("results.html"); return; }
  if (!await people()) { if (store.token) signOut("Could not connect. Please try again."); return; }
  $("f").hidden = true; $("panel").hidden = false;
  call("event_times", {}).then(fill).catch(() => { $("now").textContent = "The current times could not be loaded. Reload the page."; });
}

$("add").addEventListener("submit", async (ev) => {
  ev.preventDefault(); const f = ev.target, b = f.querySelector("button"); b.disabled = true;
  const r = await ask("portal_add", { p_name: f.name.value, p_role: $("rolebox").hidden ? "judge" : f.role.value }, "pmsg");
  if (r) { f.reset(); await people(); invite(r); }
  b.disabled = false;
});
$("times").addEventListener("submit", async (ev) => {
  ev.preventDefault(); const f = ev.target, b = f.querySelector("button"); b.disabled = true;
  const r = await ask("portal_set_times", { p_starts_at: f.start.value + ":00+05:30", p_ends_at: f.end.value + ":00+05:30" }, "tmsg");
  if (r) { fill(r); $("tmsg").className = "good"; $("tmsg").textContent = "Saved. The submission page updates within a minute. Tell the participants too."; }
  b.disabled = false;
});
$("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("link").textContent); $("copy").textContent = "Copied"; } catch { $("copy").textContent = "Select the link and copy it"; } });
$("out").addEventListener("click", (ev) => { ev.preventDefault(); signOut(); });
setUpSignIn(start);
