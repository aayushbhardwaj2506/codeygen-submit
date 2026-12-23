const C = window.SUBMIT, $ = (id) => document.getElementById(id), f = $("f");
const link = (s) => (s = s.trim(), s && !/^https?:\/\//i.test(s) ? "https://" + s : s);

function fail(text, backup) {
  $("msg").textContent = text;
  if (backup && /^https:\/\//.test(C.backupForm)) { $("form").href = C.backupForm; $("backup").hidden = false; }
}

const ist = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\b[ap]m\b/, (x) => x.toUpperCase());
let times = null, skew = 0;   // skew: the database clock minus this device's clock
function tick() {
  if (!times) return;
  const now = Date.now() + skew, s = new Date(times.starts_at), e = new Date(times.ends_at), left = Math.max(0, Math.floor(((now < s ? s : e) - now) / 1000));
  $("clock").hidden = now >= e; $("cl").textContent = now < s ? "The challenge starts in" : "Time left to submit";
  for (const [id, v] of [["cd", Math.floor(left / 86400)], ["ch", Math.floor(left / 3600) % 24], ["cm", Math.floor(left / 60) % 60], ["cs", left % 60]]) $(id).textContent = String(v).padStart(2, "0");
}
setInterval(tick, 1000);
async function showTimes() {
  try {
    const r = await fetch(C.url.replace(/\/+$/, "") + "/rest/v1/rpc/event_times", { method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(15000) });
    const t = await r.json();
    if (!r.ok || !t.ends_at) throw 0;
    times = t; skew = new Date(t.now) - Date.now(); tick();
    const now = new Date(t.now), b = document.createElement("b");
    b.textContent = ist(t.ends_at);
    $("when").replaceChildren("Deadline: ", b, " IST. " + (now < new Date(t.starts_at) ? `The challenge starts on ${ist(t.starts_at)}. Entries sent before then do not count.` : now > new Date(t.ends_at) ? "The deadline has passed. Entries sent now are marked late." : ""));
  } catch { $("when").textContent = "Please check the deadline with the organisers."; }
}
showTimes(); setInterval(showTimes, 60000);   // picks up a changed deadline

f.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  $("msg").textContent = ""; $("go").disabled = true; $("go").textContent = "Submitting...";
  const d = { p_name: f.name.value.trim(), p_reg_no: f.reg.value.replace(/\s/g, "").toUpperCase(), p_url: link(f.url.value), p_repo: link(f.repo.value) };
  try {
    const r = await fetch(C.url.replace(/\/+$/, "") + "/rest/v1/rpc/submit_portfolio", {
      method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: JSON.stringify(d), signal: AbortSignal.timeout(15000),
    });
    const b = await r.json().catch(() => null);
    if (r.ok && typeof b === "string") {   // only the database's own time counts as success
      const t = new Date(b).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" });
      $("what").textContent = `${d.p_name} (${d.p_reg_no}), ${d.p_url}, received ${t} IST.`;
      f.hidden = true; $("done").hidden = false; $("done").focus();
    } else if (b && b.code === "P0001") fail(b.message, /organiser/.test(b.message));   // our own validation message
    else fail("Your entry was NOT saved. Please try again.", true);
  } catch {
    fail("We couldn't confirm that your entry was saved. Check your internet and submit again.", true);
  }
  $("go").disabled = false; $("go").textContent = "Submit";
});
$("again").addEventListener("click", () => { $("done").hidden = true; f.hidden = false; $("backup").hidden = true; f.name.focus(); });
