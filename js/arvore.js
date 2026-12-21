// Árvore genealógica: lê data/familia.json e desenha a árvore
(async function () {
  const box = document.getElementById("tree");
  try {
    const res = await fetch("data/familia.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const { root } = await res.json();
    box.innerHTML = `<ul>${node(root)}</ul>`;
    if (hasSeparated(root)) {
      box.insertAdjacentHTML("afterend", '<p class="tree-legend"><span class="amp">&amp;</span> casados · <span class="amp sep">//</span> separados</p>');
    }
    // Centraliza a rolagem horizontal no celular
    const wrap = box.parentElement;
    wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2;
  } catch (e) {
    box.innerHTML = '<p class="loading">Não foi possível carregar a árvore.</p>';
    console.error(e);
  }
})();

function years(p) {
  if (p.born && p.died) return `${p.born} – ${p.died}`;
  if (p.born) return `${p.born}`;
  if (p.died) return `† ${p.died}`;
  return "";
}

function person(p) {
  const y = years(p);
  return `<div class="person">
    <span class="person-name">${esc(p.name)}</span>
    ${y ? `<span class="person-years">${esc(y)}</span>` : ""}
    ${p.note ? `<span class="person-note">${esc(p.note)}</span>` : ""}
  </div>`;
}

// Casamentos anteriores (ex.: "formerSpouses": [{ "name": "Luís Carlos" }])
function former(p) {
  const list = p.formerSpouses || [];
  if (!list.length) return "";
  const label = list.length === 1 ? "1º casamento" : "Casamentos anteriores";
  return `<div class="former">${label}: ${list.map((s) => esc(s.name)).join(", ")}</div>`;
}

// Cônjuge: "&" para casados, "//" para separados ("separated": true)
function spouse(s) {
  if (s.separated) {
    return `<span class="amp sep" title="Separados" aria-label="separado(a) de">//</span><div class="separated">${person(s)}</div>`;
  }
  return `<span class="amp" aria-label="casado(a) com">&amp;</span>${person(s)}`;
}

function hasSeparated(p) {
  return !!(p.spouse && p.spouse.separated) || (p.children || []).some(hasSeparated);
}

function node(p) {
  const kids = p.children || [];
  return `<li>
    <div class="couple${p.spouse ? " has-spouse" : ""}">
      <div class="couple-row">
        ${person(p)}
        ${p.spouse ? spouse(p.spouse) : ""}
      </div>
      ${former(p)}
    </div>
    ${kids.length ? `<ul>${kids.map(node).join("")}</ul>` : ""}
  </li>`;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
