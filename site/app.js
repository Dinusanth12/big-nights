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
})();
