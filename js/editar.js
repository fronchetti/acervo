// Editor de legendas: mostra as fotos de um álbum com campos ao lado
// e gera um albums.json novo para substituir o do site.
// Sempre parte do data/albums.json publicado (com todas as fotos e legendas já feitas).
// O rascunho do navegador só guarda o que foi digitado e ainda não foi baixado.
{
  const DRAFT_KEY = "acervo-fronchetti-rascunho";
  const FIELDS = [
    { key: "description", label: "Descrição", wide: true },
    { key: "people", label: "Quem aparece" },
    { key: "date", label: "Quando" },
    { key: "place", label: "Onde" },
  ];
  const $ = (id) => document.getElementById(id);
  const sel = $("ed-album"), list = $("ed-list"), albumBox = $("ed-album-fields");
  let data = null, current = null, dirty = false, saveTimer = null;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const src = (slug, file) => `photos/${encodeURIComponent(slug)}/${encodeURIComponent(file)}`;
  const hasCaption = (p) => FIELDS.some((f) => (p[f.key] || "").trim());

  // ---------- Rascunho ----------
  function readDraft() {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch (e) { return null; }
  }
  function saveDraft() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), albums: data.albums }));
        status("Rascunho salvo neste navegador");
      } catch (e) { status("Não foi possível salvar o rascunho"); }
    }, 400);
  }
  // Põe as legendas do rascunho nas fotos que ainda existem
  function mergeDraft(draft) {
    if (!draft || !Array.isArray(draft.albums)) return 0;
    let n = 0;
    for (const da of draft.albums) {
      const a = data.albums.find((x) => x.slug === da.slug);
      if (!a) continue;
      for (const k of ["title", "description", "era", "cover"]) if (da[k] !== undefined && da[k] !== a[k]) { a[k] = da[k]; n++; }
      for (const dp of da.photos || []) {
        const p = (a.photos || []).find((x) => x.file === dp.file);
        if (!p) continue;
        for (const f of FIELDS) if ((dp[f.key] || "") !== (p[f.key] || "")) { p[f.key] = dp[f.key]; n++; }
      }
    }
    return n;
  }

  function status(t) {
    $("ed-status").textContent = t;
  }
  function markDirty() {
    dirty = true;
    saveDraft();
    progress();
  }

  // ---------- Desenho ----------
  function progress() {
    const a = album();
    if (!a) return;
    const photos = a.photos || [];
    const done = photos.filter(hasCaption).length;
    $("ed-progress").textContent = photos.length ? `${done} de ${photos.length} fotos com legenda` : "Álbum sem fotos";
    for (const o of sel.options) {
      const al = data.albums.find((x) => x.slug === o.value);
      const ph = al.photos || [];
      o.textContent = `${al.title} (${ph.filter(hasCaption).length}/${ph.length})`;
    }
  }
  const album = () => data.albums.find((a) => a.slug === current);

  function renderAlbum() {
    const a = album();
    albumBox.innerHTML = `
      <label class="ed-field"><span>Título do álbum</span><input id="al-title" type="text" value="${esc(a.title)}"></label>
      <label class="ed-field"><span>Descrição do álbum</span><input id="al-description" type="text" value="${esc(a.description)}"></label>`;
    for (const k of ["title", "description"]) {
      $(`al-${k}`).addEventListener("input", (e) => { a[k] = e.target.value; markDirty(); });
    }

    const photos = a.photos || [];
    if (!photos.length) {
      list.innerHTML = '<p class="empty-album">Este álbum ainda não tem fotos. Coloque fotos na pasta dele e envie para o GitHub.</p>';
      progress();
      return;
    }
    const cover = a.cover || photos[0].file;
    list.innerHTML = photos.map((p, i) => `
      <article class="ed-item${hasCaption(p) ? " done" : ""}" data-i="${i}">
        <a class="ed-photo" href="${src(a.slug, p.file)}" target="_blank" rel="noopener" title="Abrir a foto em tamanho grande">
          <img loading="lazy" src="${src(a.slug, p.file)}" alt="">
        </a>
        <div class="ed-fields">
          <div class="ed-meta">
            <span class="ed-num">${i + 1} / ${photos.length}</span>
            <span class="ed-file">${esc(p.file)}</span>
            <label class="ed-cover"><input type="radio" name="cover" value="${i}"${p.file === cover ? " checked" : ""}> Capa do álbum</label>
          </div>
          ${FIELDS.map((f) => f.wide
            ? `<label class="ed-field wide"><span>${f.label}</span><textarea rows="2" data-k="${f.key}">${esc(p[f.key])}</textarea></label>`
            : `<label class="ed-field"><span>${f.label}</span><input type="text" data-k="${f.key}" value="${esc(p[f.key])}"></label>`).join("")}
        </div>
      </article>`).join("");
    progress();
  }

  list.addEventListener("input", (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const item = e.target.closest(".ed-item");
    const p = album().photos[+item.dataset.i];
    p[k] = e.target.value;
    item.classList.toggle("done", hasCaption(p));
    markDirty();
  });
  list.addEventListener("change", (e) => {
    if (e.target.name !== "cover") return;
    album().cover = album().photos[+e.target.value].file;
    markDirty();
  });
  sel.addEventListener("change", () => { current = sel.value; renderAlbum(); window.scrollTo({ top: 0 }); });

  // ---------- Exportar ----------
  function cleanJson() {
    const out = {
      albums: data.albums.map((a) => {
        const o = { slug: a.slug, title: (a.title || "").trim() || a.slug };
        if ((a.description || "").trim()) o.description = a.description.trim();
        if ((a.era || "").trim()) o.era = a.era.trim();
        if (a.cover) o.cover = a.cover;
        o.photos = (a.photos || []).map((p) => {
          const q = { file: p.file };
          for (const f of FIELDS) if ((p[f.key] || "").trim()) q[f.key] = p[f.key].trim();
          return q;
        });
        return o;
      }),
    };
    return JSON.stringify(out, null, 2) + "\n";
  }

  // Depois de baixar ou copiar, as legendas estão no arquivo novo:
  // o rascunho é apagado para nunca passar por cima do albums.json do site.
  function finished(msg) {
    clearTimeout(saveTimer);
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    dirty = false;
    status(msg);
  }

  $("ed-download").addEventListener("click", () => {
    const blob = new Blob([cleanJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "albums.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    finished("albums.json baixado. Agora substitua o da pasta data e envie para o GitHub.");
  });
  $("ed-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(cleanJson());
      finished("Copiado! Cole no lugar de todo o conteúdo do data/albums.json.");
    } catch (e) { status("Não foi possível copiar. Use “Baixar albums.json”."); }
  });
  $("ed-discard").addEventListener("click", () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    dirty = false;
    location.reload();
  });
  addEventListener("beforeunload", (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ""; }
  });

  // ---------- Início ----------
  (async function start() {
    try {
      const res = await fetch("data/albums.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch (e) {
      list.innerHTML = '<p class="loading">Não foi possível carregar os álbuns.</p>';
      return;
    }
    const restored = mergeDraft(readDraft());
    if (restored) status("Rascunho anterior recuperado");
    sel.innerHTML = data.albums.map((a) => `<option value="${esc(a.slug)}">${esc(a.title)}</option>`).join("");
    const firstWithPhotos = data.albums.find((a) => (a.photos || []).length) || data.albums[0];
    current = firstWithPhotos.slug;
    sel.value = current;
    renderAlbum();
  })();
}
