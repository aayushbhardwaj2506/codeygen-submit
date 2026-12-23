// The home page. The PIN only leads to the results page; scores are protected there by each judge's own sign-in.
$("door").addEventListener("submit", async (ev) => {
  ev.preventDefault(); $("pmsg").textContent = "";
  if (!/^\d{4}$/.test($("pin").value)) { $("pmsg").textContent = "Enter the 4 digits."; $("pin").focus(); return; }
  $("enter").disabled = true;
  try {
    const r = await call("judge_door", { p_pin: $("pin").value });
    if (r.ok) { $("pin").value = ""; location.href = "results.html"; } else { $("pmsg").textContent = r.error; $("pin").select(); }
  } catch { $("pmsg").textContent = "Could not connect. Check your internet and try again."; }
  $("enter").disabled = false;
});
call("event_times", {}).then((t) => {
  const f = (x) => new Date(x).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }), now = new Date(t.now);
  $("when").textContent = now < new Date(t.starts_at) ? `The challenge starts on ${f(t.starts_at)} IST.` : now < new Date(t.ends_at) ? `Submissions are open until ${f(t.ends_at)} IST.` : "Submissions are closed. See the live top 10 below.";
}).catch(() => {});
