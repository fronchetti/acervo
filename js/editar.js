// Editor de legendas, uma foto por vez.
// Sempre parte do data/albums.json publicado (com todas as fotos e legendas já feitas).
// O rascunho do navegador só guarda o que foi digitado e ainda não foi baixado.
// Abre direto num álbum/foto com editar.html?a=<slug>&f=<número da foto>
{
  const DRAFT_KEY = "acervo-fronchetti-rascunho";
  const FIELDS = ["description", "people", "date", "place"];
  const $ = (id) => document.getElementById(id);
  const sel = $("ed-album"), img = $("ed-img");
  let data = null, slug = null, idx = 0, dirty = false, saveTimer = null;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const src = (s, file) => `photos/${encodeURIComponent(s)}/${encodeURIComponent(file)}`;
  // Conta como "com legenda" quando tem descrição ou pessoas (o local sozinho não conta)
  const hasCaption = (p) => ["description", "people"].some((k) => (p[k] || "").trim());
  const album = () => data.albums.find((a) => a.slug === slug);
  const photos = () => album().photos || [];

  // ---------- Rascunho ----------
  function readDraft() {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch (e) { return null; }
  }
  function saveDraft() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), albums: data.albums }));
        status("Rascunho salvo neste navegador. Baixe o albums.json quando terminar.");
      } catch (e) { status("Não foi possível salvar o rascunho."); }
    }, 400);
  }
  function mergeDraft(draft) {
    if (!draft || !Array.isArray(draft.albums)) return 0;
    let n = 0;
    for (const da of draft.albums) {
      const a = data.albums.find((x) => x.slug === da.slug);
      if (!a) continue;
      for (const k of ["title", "description", "cover"]) if (da[k] !== undefined && da[k] !== a[k]) { a[k] = da[k]; n++; }
      for (const dp of da.photos || []) {
        const p = (a.photos || []).find((x) => x.file === dp.file);
        if (!p) continue;
        for (const k of FIELDS) if ((dp[k] || "") !== (p[k] || "")) { p[k] = dp[k]; n++; }
      }
    }
    return n;
  }
  const status = (t) => { $("ed-status").textContent = t; };
  function changed() { dirty = true; saveDraft(); progress(); }

  // ---------- Mostrar ----------
  function progress() {
    const ph = photos();
    const done = ph.filter(hasCaption).length;
    $("ed-progress").textContent = ph.length ? `${done} de ${ph.length} fotos com legenda` : "";
    $("ed-bar").style.width = ph.length ? `${(done / ph.length) * 100}%` : "0";
    for (const o of sel.options) {
      const a = data.albums.find((x) => x.slug === o.value);
      const p = a.photos || [];
      o.textContent = `${a.title} (${p.filter(hasCaption).length}/${p.length})`;
    }
  }

  function show() {
    const a = album(), ph = photos();
    $("al-title").value = a.title || "";
    $("al-description").value = a.description || "";
    const empty = !ph.length;
    $("ed-empty").hidden = !empty;
    img.hidden = empty;
    $("ed-form").classList.toggle("disabled", empty);
    for (const id of ["ed-prev", "ed-next-arrow", "ed-prev-btn", "ed-next", "ed-skip"]) $(id).disabled = empty;
    for (const k of FIELDS) $(`f-${k}`).disabled = empty;
    $("f-cover").disabled = empty;
    if (empty) {
      $("ed-pos").textContent = "Sem fotos";
      $("ed-file").textContent = "";
      for (const k of FIELDS) $(`f-${k}`).value = "";
      progress();
      return;
    }
    idx = Math.max(0, Math.min(idx, ph.length - 1));
    const p = ph[idx];
    img.src = src(a.slug, p.file);
    img.alt = p.description || `Foto ${idx + 1}`;
    $("ed-pos").textContent = `Foto ${idx + 1} de ${ph.length}`;
    $("ed-file").textContent = p.file;
    for (const k of FIELDS) $(`f-${k}`).value = p[k] || "";
    $("f-cover").checked = (a.cover || ph[0].file) === p.file;
    $("ed-prev-btn").disabled = idx === 0;
    $("ed-prev").disabled = idx === 0;
    $("ed-next").textContent = idx === ph.length - 1 ? "Última foto" : "Próxima →";
    $("ed-next").disabled = idx === ph.length - 1;
    $("ed-next-arrow").disabled = idx === ph.length - 1;
    // Pré-carrega a próxima
    if (ph[idx + 1]) { const pre = new Image(); pre.src = src(a.slug, ph[idx + 1].file); }
    progress();
    try { history.replaceState(null, "", `?a=${encodeURIComponent(a.slug)}&f=${idx + 1}`); } catch (e) {}
  }

  function go(n, focus = true) {
    const ph = photos();
    if (!ph.length) return;
    idx = Math.max(0, Math.min(n, ph.length - 1));
    show();
    if (focus) $("f-description").focus();
  }
  const next = () => go(idx + 1);
  const prev = () => go(idx - 1);
  function skip() {
    const ph = photos();
    for (let i = 1; i <= ph.length; i++) {
      const j = (idx + i) % ph.length;
      if (!hasCaption(ph[j])) return go(j);
    }
    status("Todas as fotos deste álbum já têm legenda.");
  }

  // ---------- Eventos ----------
  for (const k of FIELDS) {
    const el = $(`f-${k}`);
    el.addEventListener("input", () => { photos()[idx][k] = el.value; changed(); });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); next(); }
    });
  }
  $("f-cover").addEventListener("change", (e) => {
    const a = album();
    if (e.target.checked) a.cover = photos()[idx].file;
    else delete a.cover;
    changed();
  });
  for (const k of ["title", "description"]) {
    $(`al-${k}`).addEventListener("input", (e) => { album()[k] = e.target.value; changed(); });
  }
  $("ed-next").addEventListener("click", next);
  $("ed-next-arrow").addEventListener("click", next);
  $("ed-prev-btn").addEventListener("click", prev);
  $("ed-prev").addEventListener("click", prev);
  $("ed-skip").addEventListener("click", skip);
  sel.addEventListener("change", () => { slug = sel.value; idx = 0; show(); });
  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (typing) return;
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") prev();
  });

  // ---------- Salvar ----------
  function cleanJson() {
    const out = {
      albums: data.albums.map((a) => {
        const o = { slug: a.slug, title: (a.title || "").trim() || a.slug };
        if ((a.description || "").trim()) o.description = a.description.trim();
        if ((a.era || "").trim()) o.era = a.era.trim();
        if (a.cover) o.cover = a.cover;
        if (a.documents) o.documents = a.documents;
        o.photos = (a.photos || []).map((p) => {
          const q = { file: p.file };
          for (const k of FIELDS) if ((p[k] || "").trim()) q[k] = p[k].trim();
          return q;
        });
        return o;
      }),
    };
    return JSON.stringify(out, null, 2) + "\n";
  }
  // Depois de baixar ou copiar, o rascunho é apagado para nunca passar por cima do albums.json do site.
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
    finished("albums.json baixado (pasta Downloads). Coloque na pasta data do site e envie para o GitHub.");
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
      status("Não foi possível carregar os álbuns.");
      return;
    }
    if (mergeDraft(readDraft())) { dirty = true; status("Rascunho anterior recuperado. Baixe o albums.json quando terminar."); }
    sel.innerHTML = data.albums.map((a) => `<option value="${esc(a.slug)}">${esc(a.title)}</option>`).join("");
    const q = new URLSearchParams(location.search);
    const wanted = data.albums.find((a) => a.slug === q.get("a"));
    slug = (wanted || data.albums.find((a) => (a.photos || []).length) || data.albums[0]).slug;
    sel.value = slug;
    idx = Math.max(0, (parseInt(q.get("f"), 10) || 1) - 1);
    show();
  })();
}
