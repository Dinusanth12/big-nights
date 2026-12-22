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

// The game: the side you watch now against the greatest version of the club, four modes in order.
// Every number was decided at build time (src/game.js, src/modes.js, both tested) and shipped in the
// club block's data-game JSON; this only renders those numbers and tracks what the user chooses.
(() => {
  const section = document.getElementById("game");
  if (!section) return;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const num = (v, pct) => (v === null || v === undefined ? "n/a" : pct ? `${Math.round(v * 100)}%` : String(v));
  const leadWord = { now: "the side you watch now", peak: "the best-ever version", tie: "a tie", na: "" };

  const blocks = [...section.querySelectorAll(".club-game")];
  const picks = [...section.querySelectorAll(".club-pick")];

  function renderNowOrNever(g, body) {
    body.replaceChildren();
    const intro = el("p", "mode-note", `${g.duels.length} shirts the data can decide. Reveal each, then read the headline.`);
    body.append(intro);
    let revealed = 0;
    const headline = section.querySelector(`.club-game[data-club="${g.club}"] .game-headline`);
    const setHeadline = () => {
      if (revealed < g.duels.length) {
        headline.textContent = `Revealed ${revealed} of ${g.duels.length} shirts...`;
        return;
      }
      const h = g.headline;
      const verb = h.now > h.peak ? "takes" : h.now < h.peak ? "trails" : "splits";
      headline.textContent = `The side you watch now ${verb} ${h.now} of ${h.shirts} shirts against ${g.peakName} (${h.peak} to the legends${h.ties ? `, ${h.ties} level` : ""}).`;
    };
    setHeadline();
    for (const d of g.duels) {
      const card = el("div", "duel");
      const head = el("div", "duel-head");
      head.append(el("span", "duel-slot", d.label), el("span", "duel-vs", `${d.nowName} now vs ${d.peakName} (${d.era})`));
      card.append(head);
      const btn = el("button", "reveal", "Who takes the shirt?");
      const out = el("div", "duel-out");
      out.hidden = true;
      btn.addEventListener("click", () => {
        if (!out.hidden) return;
        const table = el("table", "duel-table");
        const hr = el("tr");
        hr.append(el("th", "", "per 90"), el("th", "num", "now"), el("th", "num", "legend"), el("th", "", ""));
        table.append(hr);
        for (const m of d.metrics) {
          const tr = el("tr");
          const mark = m.lead === "now" ? "now" : m.lead === "peak" ? "peak" : "";
          tr.append(el("td", "", m.label), el("td", `num ${m.lead === "now" ? "won" : ""}`, num(m.now, m.pct)), el("td", `num ${m.lead === "peak" ? "won" : ""}`, num(m.peak, m.pct)), el("td", "lead", m.lead === "tie" ? "level" : m.lead === "now" ? "now" : "legend"));
          table.append(tr);
        }
        out.append(table);
        const line = el("p", `duel-verdict ${d.winner}`, d.winner === "tie" ? `Level: ${d.nowWins} each.` : `This shirt goes to ${leadWord[d.winner]} (${d.winner === "now" ? d.nowWins : d.peakWins} of the ${d.metrics.length} numbers).`);
        out.append(line);
        out.hidden = false;
        card.classList.add("revealed", d.winner);
        btn.remove();
        revealed += 1;
        setHeadline();
      });
      card.append(btn, out);
      body.append(card);
    }
  }

  function renderGuess(block, g, body) {
    body.replaceChildren();
    // Pick one side to show (rotates by day so a reload is not always the same one).
    const idx = new Date().getDate() % g.sides.length;
    const shown = g.sides[idx];
    const charts = [...block.querySelectorAll(".side-chart")];
    for (const c of charts) c.hidden = c.dataset.side !== shown.key;
    body.append(el("p", "mode-note", "One of this club's sides, names stripped. Read the shape and the shots below, then call it."));
    const opts = el("div", "guess-opts");
    let done = false;
    const result = el("p", "guess-result");
    result.hidden = true;
    for (const opt of g.sides) {
      const b = el("button", "guess-opt", opt.name);
      b.addEventListener("click", () => {
        if (done) return;
        done = true;
        const correct = opt.key === shown.key;
        const eraRight = opt.era === shown.era;
        b.classList.add(correct ? "right" : "wrong");
        opts.querySelectorAll("button").forEach((x) => {
          x.disabled = true;
          if (x.textContent === shown.name) x.classList.add("answer");
        });
        const reveal = `It was ${shown.name}, against ${shown.opponent}, ${shown.date}.`;
        result.textContent = correct
          ? `Right. ${reveal}`
          : eraRight
            ? `Not quite, but you called the era right (${shown.era === "peak" ? "a peak side" : "the current side"}). ${reveal}`
            : `Missed. ${reveal}`;
        result.className = `guess-result ${correct ? "right" : eraRight ? "near" : "wrong"}`;
        result.hidden = false;
      });
      opts.append(b);
    }
    body.append(opts, result);
  }

  function renderPeakXI(g, body) {
    body.replaceChildren();
    body.append(el("p", "mode-note", "For each shirt, keep the current player or bring back the legend. Each change trades per-90 gains for losses."));
    const chosen = new Map(g.xi.map((s) => [s.label, "peak"])); // start on the canonical peak side
    const tally = el("p", "xi-tally", "");
    const draw = () => {
      let changed = 0;
      for (const v of chosen.values()) if (v === "now") changed += 1;
      tally.textContent = changed === 0 ? "You have the peak side, on script." : `You changed ${changed} of ${g.xi.length} shirts from the peak side.`;
    };
    for (const s of g.xi) {
      const card = el("div", "xi-shirt");
      card.append(el("span", "xi-slot", s.label));
      const seg = el("div", "xi-toggle");
      const bNow = el("button", "xi-opt", s.nowName);
      const bPeak = el("button", "xi-opt on", `${s.peakName} (peak)`);
      const detail = el("div", "xi-detail");
      const showDetail = (pick) => {
        detail.replaceChildren();
        if (pick === "peak") {
          detail.append(el("p", "xi-line", "On script: the legend stays."));
          return;
        }
        const list = el("ul", "xi-trade");
        for (const r of s.gains) list.append(el("li", "gain", `+${num(r.delta, r.pct)} ${r.label}`));
        for (const r of s.losses) list.append(el("li", "loss", `${num(r.delta, r.pct)} ${r.label}`));
        if (!s.gains.length && !s.losses.length) list.append(el("li", "", "No measurable change on this shirt's numbers."));
        detail.append(el("p", "xi-line", `${s.nowName} in, ${s.peakName} out:`), list);
      };
      const pickIt = (pick) => {
        chosen.set(s.label, pick);
        bNow.classList.toggle("on", pick === "now");
        bPeak.classList.toggle("on", pick === "peak");
        showDetail(pick);
        draw();
      };
      bNow.addEventListener("click", () => pickIt("now"));
      bPeak.addEventListener("click", () => pickIt("peak"));
      seg.append(bNow, bPeak);
      card.append(seg, detail);
      body.append(card);
      showDetail("peak");
    }
    body.append(tally);
    draw();
  }

  function renderVerdict(g, body) {
    body.replaceChildren();
    const btn = el("button", "reveal", "Reveal the verdict");
    const out = el("div", "verdict-out");
    out.hidden = true;
    btn.addEventListener("click", () => {
      if (!out.hidden) return;
      const table = el("table", "verdict-table");
      const hr = el("tr");
      hr.append(el("th", "", "team number"), el("th", "num", "now"), el("th", "num", "peak"), el("th", "", ""));
      table.append(hr);
      for (const r of g.verdict.rows) {
        const tr = el("tr");
        tr.append(el("td", "", r.label), el("td", `num ${r.lead === "now" ? "won" : ""}`, num(r.now, r.pct)), el("td", `num ${r.lead === "peak" ? "won" : ""}`, num(r.peak, r.pct)), el("td", "lead", r.lead === "tie" ? "level" : r.lead === "now" ? "now" : "peak"));
        table.append(tr);
      }
      out.append(table, el("p", "verdict-line", g.verdict.line));
      out.hidden = false;
      btn.remove();
    });
    body.append(btn, out);
  }

  function renderClub(block) {
    const g = JSON.parse(block.dataset.game);
    renderNowOrNever(g, block.querySelector('[data-mode="now-or-never"] .mode-body'));
    renderGuess(block, g, block.querySelector('[data-mode="guess-the-side"] .mode-body'));
    renderPeakXI(g, block.querySelector('[data-mode="peak-xi"] .mode-body'));
    renderVerdict(g, block.querySelector('[data-mode="the-verdict"] .mode-body'));
    block.dataset.rendered = "1";
  }

  function show(club) {
    for (const b of blocks) {
      const on = b.dataset.club === club;
      b.hidden = !on;
      if (on && !b.dataset.rendered) renderClub(b);
    }
    for (const p of picks) p.setAttribute("aria-pressed", String(p.dataset.club === club));
  }
  if (blocks.length) {
    show(blocks[0].dataset.club);
    for (const p of picks) p.addEventListener("click", () => show(p.dataset.club));
  }
})();
