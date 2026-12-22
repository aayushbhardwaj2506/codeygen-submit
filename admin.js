const C = window.SUBMIT, $ = (id) => document.getElementById(id), f = $("f");
const call = async (name, body) => {
  const r = await fetch(C.url.replace(/\/+$/, "") + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  const b = await r.json();
  if (!r.ok) throw new Error("refused");
  return b;
};
const show = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const box = (t) => new Date(new Date(t).getTime() + 330 * 60000).toISOString().slice(0, 16);   // IST for the input, whatever the device's own zone
function fill(t) {
  $("now").textContent = `Now set to: ${show(t.starts_at)} until ${show(t.ends_at)}.`;
  f.start.value = box(t.starts_at); f.end.value = box(t.ends_at);
}
call("event_times", {}).then(fill).catch(() => { $("now").textContent = "The current times could not be loaded. Check your internet and reload."; });

f.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  $("msg").textContent = ""; $("done").hidden = true; $("go").disabled = true;
  try {
    const r = await call("set_event_times", { p_password: f.pw.value, p_starts_at: f.start.value + ":00+05:30", p_ends_at: f.end.value + ":00+05:30" });
    if (r.ok) { fill(r); f.pw.value = ""; $("done").hidden = false; $("done").focus(); }
    else $("msg").textContent = r.error;
  } catch { $("msg").textContent = "Not confirmed. Reload this page to see which times are set."; }
  $("go").disabled = false;
});
