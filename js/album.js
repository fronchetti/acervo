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
  const documents = album.documents || [];
  $("album-count").textContent = [
    photos.length && `${photos.length} ${photos.length === 1 ? "foto" : "fotos"}`,
    documents.length && `${documents.length} ${documents.length === 1 ? "documento" : "documentos"}`,
  ].filter(Boolean).join(" · ");
  if (!photos.length && !documents.length) {
    grid.outerHTML = '<p class="empty-album">Ainda não há fotos neste álbum.</p>';
    return;
  }

  $("album-edit").href = `editar.html?a=${encodeURIComponent(album.slug)}`;
  const src = (p) => `photos/${encodeURIComponent(album.slug)}/${encodeURIComponent(p.file)}`;

  photos.forEach((p, i) => {
    const btn = document.createElement("button");
    btn.className = "photo-thumb";
    btn.setAttribute("aria-label", p.description || `Foto ${i + 1}`);
    btn.innerHTML = `<img loading="lazy" src="${src(p)}" alt="">`;
    btn.addEventListener("click", () => open(photoItems, i));
    grid.appendChild(btn);
  });

  // ---------- Documentos (ficam em documentos/<álbum>/<id>/) ----------
  const docPath = (d, file) => `documentos/${encodeURIComponent(album.slug)}/${encodeURIComponent(d.id)}/${encodeURIComponent(file)}`;
  const photoItems = photos.map((p, i) => ({ ...p, url: src(p), label: `${i + 1} / ${photos.length}` }));
  const docItems = [];
  if (documents.length) {
    const docGrid = $("doc-grid");
    documents.forEach((d) => {
      const first = docItems.length;
      d.pages.forEach((file, i) => docItems.push({
        ...d, doc: true, url: docPath(d, file), pdf: d.pdf && docPath(d, d.pdf),
        label: d.pages.length > 1 ? `Página ${i + 1} de ${d.pages.length}` : "Documento",
      }));
      const btn = document.createElement("button");
      btn.className = "doc-card";
      btn.innerHTML = `
        <span class="doc-thumb"><img loading="lazy" src="${docPath(d, d.pages[0])}" alt=""></span>
        <span class="doc-info">
          <span class="doc-date">${esc(d.date)}</span>
          <span class="doc-title">${esc(d.title)}</span>
        </span>`;
      btn.addEventListener("click", () => open(docItems, first));
      docGrid.appendChild(btn);
    });
    $("doc-section").hidden = false;
    $("photo-heading").hidden = !photos.length;
  }

  // ---------- Visualizador ----------
  const viewer = $("viewer"), img = $("viewer-img"), cap = $("viewer-caption"), counter = $("viewer-counter");
  const stage = $("viewer-stage"), zoomBtn = $("viewer-zoom"), pdfLink = $("viewer-pdf");
  let items = photoItems, current = 0, lastFocus = null;

  function zoom(on) {
    stage.classList.toggle("zoomed", on);
    viewer.classList.toggle("is-zoomed", on);
    zoomBtn.textContent = on ? "Reduzir" : "Ampliar";
    if (on) stage.scrollTo(0, 0);
  }

  function hasCaption(p) { return !!(p.description || p.people || p.date || p.place); }

  function render() {
    const p = items[current];
    zoom(false);
    viewer.classList.toggle("is-doc", !!p.doc);
    zoomBtn.hidden = !p.doc;
    pdfLink.hidden = !p.pdf;
    if (p.pdf) pdfLink.href = p.pdf;
    img.classList.remove("loaded");
    img.onload = () => img.classList.add("loaded");
    img.src = p.url;
    img.alt = p.title ? `${p.title}, ${p.label.toLowerCase()}` : p.description || `Foto ${current + 1} de ${album.title}`;
    counter.textContent = p.label;

    if (hasCaption(p)) {
      const meta = [
        p.people && `<span><b>Quem:</b> ${esc(p.people)}</span>`,
        p.date && `<span><b>Quando:</b> ${esc(p.date)}</span>`,
        p.place && `<span><b>Onde:</b> ${esc(p.place)}</span>`,
        p.source && `<span><b>Fonte:</b> ${esc(p.source)}</span>`,
      ].filter(Boolean).join("");
      cap.innerHTML = `${p.title ? `<h2>${esc(p.title)}</h2>` : ""}${p.description ? `<p>${esc(p.description)}</p>` : ""}${meta ? `<div class="meta">${meta}</div>` : ""}`;
      cap.hidden = false;
    } else {
      cap.innerHTML = "";
      cap.hidden = true;
    }
    // Pré-carrega as vizinhas
    [current - 1, current + 1].forEach((j) => {
      if (items[j]) { const pre = new Image(); pre.src = items[j].url; }
    });
  }

  function open(list, i) {
    items = list;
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
  const next = () => { current = (current + 1) % items.length; render(); };
  const prev = () => { current = (current - 1 + items.length) % items.length; render(); };

  zoomBtn.addEventListener("click", () => zoom(!stage.classList.contains("zoomed")));
  img.addEventListener("click", () => { if (items[current].doc) zoom(!stage.classList.contains("zoomed")); });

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
    if (x0 === null || stage.classList.contains("zoomed")) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    x0 = y0 = null;
  });
})();

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
