// Página de álbum + visualizador
(async function () {
  const slug = new URLSearchParams(location.search).get("a");
  const grid = document.getElementById("photo-grid");
  const $ = (id) => document.getElementById(id);

  let album;
  try {
    const res = await fetch("data/albums.json", { cache: "no-cache" });
    const data = await res.json();
    album = data.albums.find((x) => x.slug === slug);
  } catch (e) { console.error(e); }

  if (!album) {
    $("album-title").textContent = "Álbum não encontrado";
    return;
  }

  document.title = `${album.title} · Acervo da Família Fronchetti`;
  $("album-title").textContent = album.title;
  $("album-era").textContent = album.era || "";
  $("album-description").textContent = album.description || "";
  const photos = album.photos || [];
  $("album-count").textContent = photos.length ? `${photos.length} ${photos.length === 1 ? "foto" : "fotos"}` : "";
  if (!photos.length) {
    grid.outerHTML = '<p class="empty-album">Ainda não há fotos neste álbum.</p>';
    return;
  }

  $("album-edit").href = `editar.html?a=${encodeURIComponent(album.slug)}`;
  const src = (p) => `photos/${encodeURIComponent(album.slug)}/${encodeURIComponent(p.file)}`;

  photos.forEach((p, i) => {
    const btn = document.createElement("button");
    btn.className = "photo-thumb";
    btn.setAttribute("aria-label", p.description || `Foto ${i + 1}`);
    btn.innerHTML = `<img loading="lazy" src="${src(p)}" alt="">${hasCaption(p) ? '<span class="has-caption" aria-hidden="true">✎</span>' : ""}`;
    btn.addEventListener("click", () => open(i));
    grid.appendChild(btn);
  });

  // ---------- Visualizador ----------
  const viewer = $("viewer"), img = $("viewer-img"), cap = $("viewer-caption"), counter = $("viewer-counter");
  let current = 0, lastFocus = null;

  function hasCaption(p) { return !!(p.description || p.people || p.date || p.place); }

  function render() {
    const p = photos[current];
    img.classList.remove("loaded");
    img.onload = () => img.classList.add("loaded");
    img.src = src(p);
    img.alt = p.description || `Foto ${current + 1} de ${album.title}`;
    counter.textContent = `${current + 1} / ${photos.length}`;
    $("viewer-edit").href = `editar.html?a=${encodeURIComponent(album.slug)}&f=${current + 1}`;

    if (hasCaption(p)) {
      const meta = [
        p.people && `<span><b>Quem:</b> ${esc(p.people)}</span>`,
        p.date && `<span><b>Quando:</b> ${esc(p.date)}</span>`,
        p.place && `<span><b>Onde:</b> ${esc(p.place)}</span>`,
      ].filter(Boolean).join("");
      cap.innerHTML = `${p.description ? `<p>${esc(p.description)}</p>` : ""}${meta ? `<div class="meta">${meta}</div>` : ""}`;
      cap.hidden = false;
    } else {
      cap.innerHTML = "";
      cap.hidden = true;
    }
    // Pré-carrega as vizinhas
    [current - 1, current + 1].forEach((j) => {
      if (photos[j]) { const pre = new Image(); pre.src = src(photos[j]); }
    });
  }

  function open(i) {
    lastFocus = document.activeElement;
    current = i;
    viewer.hidden = false;
    document.body.classList.add("no-scroll");
    render();
    $("viewer-close").focus();
  }
  function close() {
    viewer.hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus) lastFocus.focus();
  }
  const next = () => { current = (current + 1) % photos.length; render(); };
  const prev = () => { current = (current - 1 + photos.length) % photos.length; render(); };

  $("viewer-close").addEventListener("click", close);
  $("viewer-next").addEventListener("click", next);
  $("viewer-prev").addEventListener("click", prev);
  viewer.addEventListener("click", (e) => { if (e.target === viewer) close(); });

  document.addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
  });

  // Deslizar no celular
  let x0 = null, y0 = null;
  viewer.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  viewer.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    x0 = y0 = null;
  });
})();

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
