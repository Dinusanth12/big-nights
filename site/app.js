// Hover read-outs, the final picker and the season filter. The page works without this file:
// every final shows, every season shows, and the tables carry the numbers.
(() => {
  const tip = document.getElementById("tip");
  let guide = null;

  function place(e) {
    const pad = 14;
    const r = tip.getBoundingClientRect();
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - pad;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - pad;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest("[data-tip]");
    if (!el) return;
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    place(e);
    if (el.classList.contains("hover-col")) {
      guide = el.ownerSVGElement.querySelector(".guide");
      if (guide) {
        const x = Number(el.getAttribute("x")) + Number(el.getAttribute("width")) / 2;
        guide.setAttribute("x1", x);
        guide.setAttribute("x2", x);
        guide.setAttribute("visibility", "visible");
      }
    }
  });
  document.addEventListener("pointermove", (e) => {
    if (!tip.hidden) place(e);
  });
  document.addEventListener("pointerout", (e) => {
    const el = e.target.closest("[data-tip]");
    if (!el || el.contains(e.relatedTarget)) return;
    tip.hidden = true;
    if (guide) guide.setAttribute("visibility", "hidden");
  });

  // Final picker: one final at a time, the choice kept in the URL hash.
  const picks = [...document.querySelectorAll(".pick")];
  const finals = [...document.querySelectorAll("article.final")];
  function show(id, scroll) {
    for (const f of finals) f.hidden = f.dataset.final !== id;
    for (const p of picks) p.setAttribute("aria-pressed", String(p.dataset.show === id));
    if (scroll) document.getElementById(`final-${id}`).scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (finals.length) {
    const fromHash = (location.hash.match(/^#final-(\d+)$/) || [])[1];
    show(fromHash && finals.some((f) => f.dataset.final === fromHash) ? fromHash : finals[0].dataset.final, false);
    for (const p of picks) {
      p.addEventListener("click", () => {
        show(p.dataset.show, false);
        history.replaceState(null, "", `#final-${p.dataset.show}`);
      });
    }
  }

  // Season filter for the shot map.
  const select = document.getElementById("season");
  if (select) {
    const groups = [...document.querySelectorAll(`#${select.dataset.target} g.season`)];
    select.addEventListener("change", () => {
      for (const g of groups) g.style.display = select.value === "all" || g.dataset.season === select.value ? "" : "none";
    });
  }
  // Squad: one scouting file at a time, picked from the board, kept in the URL hash.
  const files = [...document.querySelectorAll("article.scout")];
  const chips = [...document.querySelectorAll(".chip-link")];
  function scout(key, scroll) {
    if (!files.some((f) => f.dataset.player === key)) return;
    for (const f of files) f.hidden = f.dataset.player !== key;
    for (const c of chips) c.classList.toggle("on", c.dataset.player === key);
    if (scroll && innerWidth < 900) document.getElementById(`scout-${key}`).scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (files.length) {
    const fromHash = (location.hash.match(/^#scout-([a-z]+)$/) || [])[1];
    scout(fromHash || "yamal", false);
    for (const c of chips) {
      c.addEventListener("click", (e) => {
        e.preventDefault();
        scout(c.dataset.player, true);
        history.replaceState(null, "", `#scout-${c.dataset.player}`);
      });
    }
  }

  // Head to head: two players' per-90 numbers as bars growing out from the middle.
  const h2h = document.getElementById("h2h");
  const selA = document.getElementById("h2h-a");
  const selB = document.getElementById("h2h-b");
  function cell(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function drawH2H() {
    const labels = JSON.parse(h2h.dataset.labels);
    const pick = (key) => document.getElementById(`scout-${key}`);
    const A = pick(selA.value);
    const B = pick(selB.value);
    if (!A || !B) return;
    const a = JSON.parse(A.dataset.h2h);
    const b = JSON.parse(B.dataset.h2h);
    const table = cell("table", "h2h-table");
    const head = cell("tr");
    head.append(cell("th", `num ${A.dataset.club}`, A.dataset.name), cell("th", "", ""), cell("th", "h2h-mid", "per 90"), cell("th", "", ""), cell("th", B.dataset.club, B.dataset.name));
    table.append(head);
    for (const [key, label] of Object.entries(labels)) {
      const va = a[key];
      const vb = b[key];
      const max = Math.max(va, vb) || 1;
      const dec = key === "npGoals" || key === "npxg" || key === "xa" ? 2 : 1;
      const tr = cell("tr");
      const barA = cell("td", `bar-cell left ${A.dataset.club}`);
      const ba = cell("span", "bar");
      ba.style.width = `${(100 * va) / max}%`;
      barA.append(ba);
      const barB = cell("td", `bar-cell ${B.dataset.club}`);
      const bb = cell("span", "bar");
      bb.style.width = `${(100 * vb) / max}%`;
      barB.append(bb);
      tr.append(cell("td", "num", va.toFixed(dec)), barA, cell("td", "h2h-mid", label), barB, cell("td", "", vb.toFixed(dec)));
      table.append(tr);
    }
    h2h.replaceChildren(table);
  }
  if (h2h && selA && selB) {
    selA.addEventListener("change", drawH2H);
    selB.addEventListener("change", drawH2H);
    drawH2H();
  }
})();
