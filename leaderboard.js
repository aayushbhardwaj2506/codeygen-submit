// The public top 10. Reads only public_top10(), which holds nothing private.
const C = window.SUBMIT, $ = (id) => document.getElementById(id);
const el = (tag, text = "", cls = "") => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
let shown = "";
function site(e) {   // names and links come from students, so only real web links are made clickable
  const a = el("a", e.name);
  if (/^https?:\/\//i.test(e.url)) { a.href = e.url; a.target = "_blank"; a.rel = "noopener noreferrer nofollow"; }
  return a;
}
function draw(d) {
  $("podium").replaceChildren(...d.top.slice(0, 3).map((e, i) => {
    const li = el("li"), m = el("span", i + 1, "medal"); m.setAttribute("aria-hidden", "true");
    li.append(m, site(e), el("div", e.score, "step")); return li;
  }));
  $("rest").replaceChildren(...d.top.slice(3).map((e, i) => {
    const li = el("li"), bar = el("div", "", "meter"), f = el("i"); f.style.width = e.score + "%"; bar.append(f);
    li.append(el("b", i + 4, "place"), site(e), el("b", e.score), bar); return li;
  }));
  $("podium").hidden = !d.top.length; $("rest").hidden = d.top.length < 4; $("empty").hidden = !!d.top.length;
  $("live").hidden = !d.top.length; $("live").textContent = d.final ? "Final results" : "Live"; $("live").classList.toggle("final", d.final);
  $("upd").textContent = !d.top.length ? "" : (d.final ? "" : "Judging is still going on, so places can change. ") + "Last change: " + new Date(d.updated).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) + " IST";
}
async function refresh() {
  if (document.hidden) return;
  try {
    const r = await fetch(C.url.replace(/\/+$/, "") + "/rest/v1/rpc/public_top10", { method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(15000) });
    const d = await r.json(), now = JSON.stringify(d);
    if (!r.ok || !Array.isArray(d.top)) throw 0;
    if (now !== shown) { draw(d); shown = now; }
  } catch { if (!shown) $("upd").textContent = "Could not load the scores. Trying again..."; }
}
refresh(); setInterval(refresh, 20000);
document.addEventListener("visibilitychange", refresh);
