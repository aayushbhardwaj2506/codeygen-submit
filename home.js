// The home page. Judges type their registration number, see their name, then enter their own PIN.
const clean = () => $("reg").value.toUpperCase().replace(/[^A-Z0-9]/g, ""), FULL = /^\d{2}[A-Z]{3}\d{4}$/;
let known = "";
async function hello() {   // shows the judge's name and the PIN box
  const reg = clean(); if (reg === known) return;
  known = ""; $("pinbox").hidden = true; $("hi").textContent = $("pmsg").textContent = "";
  if (!FULL.test(reg)) return;
  try {
    const r = await call("judge_name", { p_reg: reg }); if (reg !== clean()) return;   // changed meanwhile
    if (r.name) { known = reg; $("hi").textContent = "Hi, " + r.name; $("pinbox").hidden = false; $("pin").focus(); } else $("pmsg").textContent = r.error;
  } catch { $("pmsg").textContent = "Could not connect. Check your internet and try again."; }
}
$("reg").addEventListener("input", hello);
$("door").addEventListener("submit", async (ev) => {
  ev.preventDefault(); $("pmsg").textContent = "";
  if (!FULL.test(clean())) { $("pmsg").textContent = "Enter your registration number, like 24BCE1234."; $("reg").focus(); return; }
  if (known !== clean()) return hello();
  if (!/^\d{4}$/.test($("pin").value)) { $("pmsg").textContent = "Enter the 4 digits."; $("pin").focus(); return; }
  $("enter").disabled = true;
  try {
    const r = keep(await call("pin_login", { p_reg: known, p_pin: $("pin").value }));
    if (r.token) { $("pin").value = ""; location.href = "results.html"; } else { $("pmsg").textContent = r.error; $("pin").select(); }
  } catch { $("pmsg").textContent = "Could not connect. Check your internet and try again."; }
  $("enter").disabled = false;
});
call("event_times", {}).then((t) => {
  setTimes(t); const now = new Date(t.now);
  $("when").textContent = now < new Date(t.starts_at) ? `Design it, publish it on GitHub Pages, and send us the link. We start on ${ist(t.starts_at)} IST.` : now < new Date(t.ends_at) ? `Submissions are open until ${ist(t.ends_at)} IST.` : "Submissions are closed. The top 10 updates as the scores come in.";
  $("t1").textContent = `Starts on ${ist(t.starts_at)}`; $("t2").textContent = `Send both links by ${ist(t.ends_at)}`;
}).catch(() => {});
