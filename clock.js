// The countdown, shared by the home page and the submission page. It follows the database clock, not the device's.
const ist = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\b[ap]m\b/, (x) => x.toUpperCase());
let times = null, skew = 0;   // skew: the database clock minus this device's clock
function tick() {
  if (!times) return;
  const now = Date.now() + skew, s = new Date(times.starts_at), e = new Date(times.ends_at), left = Math.max(0, Math.floor(((now < s ? s : e) - now) / 1000));
  document.body.dataset.phase = now < s ? "before" : now < e ? "open" : "closed";
  $("clock").hidden = now >= e; $("cl").textContent = now < s ? "The challenge starts in" : "Time left to submit";
  for (const [id, v] of [["cd", Math.floor(left / 86400)], ["ch", Math.floor(left / 3600) % 24], ["cm", Math.floor(left / 60) % 60], ["cs", left % 60]]) $(id).textContent = String(v).padStart(2, "0");
}
function setTimes(t) { times = t; skew = new Date(t.now) - Date.now(); tick(); }
setInterval(tick, 1000);
