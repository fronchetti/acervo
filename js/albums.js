// Lista de álbuns
(async function () {
  const grid = document.getElementById("album-grid");
  try {
    const res = await fetch("data/albums.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const { albums } = await res.json();
    grid.innerHTML = "";
    if (!albums || !albums.length) {
      grid.innerHTML = '<p class="loading">Nenhum álbum ainda.</p>';
      return;
    }
    albums.forEach((album) => {
      const count = (album.photos || []).length;
      const docs = (album.documents || []).length;
      const total = [
        count && `${count} ${count === 1 ? "foto" : "fotos"}`,
        docs && `${docs} ${docs === 1 ? "documento" : "documentos"}`,
      ].filter(Boolean).join(" · ");
      const cover = album.cover || ((album.photos || [])[0] || {}).file;
      const a = document.createElement("a");
      a.className = "album-card";
      a.href = `album.html?a=${encodeURIComponent(album.slug)}`;
      a.innerHTML = `
        <div class="album-cover${cover ? "" : " empty"}">
          ${cover ? `<img loading="lazy" src="photos/${encodeURIComponent(album.slug)}/${encodeURIComponent(cover)}" alt="">` : "<span>Fotos em breve</span>"}
        </div>
        <div class="album-info">
          ${album.era ? `<p class="eyebrow">${esc(album.era)}</p>` : ""}
          <h2>${esc(album.title)}</h2>
          ${album.description ? `<p>${esc(album.description)}</p>` : ""}
          <p class="album-count">${total || "Ainda sem fotos"}</p>
        </div>`;
      grid.appendChild(a);
    });
  } catch (e) {
    grid.innerHTML = '<p class="loading">Não foi possível carregar os álbuns.</p>';
    console.error(e);
  }
})();

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
