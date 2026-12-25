// Árvore genealógica: lê data/familia.json e desenha uma faixa por geração.
// Em telas largas, linhas ligam cada casal aos filhos; em telas estreitas, vira lista.
(async function () {
  const box = document.getElementById("tree");
  const panel = document.getElementById("tree-panel");
  let root;
  try {
    const res = await fetch("data/familia.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    ({ root } = await res.json());
  } catch (e) {
    box.innerHTML = '<p class="loading">Não foi possível carregar a árvore.</p>';
    console.error(e);
    return;
  }

  // ---------- Pessoas e casais ----------
  const PERSON = 110, LINK = 22, GAP = 18, LABEL = 108;
  const people = [], couples = [];

  function addPerson(data, couple) {
    const p = { id: people.length, data, couple, from: null };
    people.push(p);
    return p;
  }
  function addCouple(list, level, separated) {
    const c = { level, separated, members: [], children: [] };
    c.members = list.filter(Boolean).map((d) => addPerson(d, c));
    c.width = c.members.length * PERSON + (c.members.length - 1) * LINK;
    couples.push(c);
    return c;
  }
  const link = (parents, child) => { parents.children.push(child); child.from = parents; };

  function buildUp(couple) {
    couple.members.forEach((m) => {
      if (!m.data.parents) return;
      const up = addCouple([m.data.parents.father, m.data.parents.mother], couple.level + 1);
      link(up, m);
      buildUp(up);
    });
  }
  function buildDown(p, level) {
    const c = addCouple([p, p.spouse], level, p.spouse && p.spouse.separated);
    (p.children || []).forEach((k) => link(c, buildDown(k, level - 1).members[0]));
    return c;
  }
  const depth = (p) => 1 + Math.max(0, ...(p.children || []).map(depth));
  const center = buildDown(root, depth(root) - 1);
  buildUp(center);

  // ---------- Posição: cada ramo fica o mais junto possível, sem encostar no vizinho ----------
  // Um bloco guarda os casais e, por geração, até onde ele vai para cada lado.
  function block(couple, nexts) {
    const parts = nexts(couple).map((c) => block(c, nexts));
    const all = { items: [], left: {}, right: {} };
    parts.forEach((b) => {
      let shift = 0;
      for (const l in b.left) if (l in all.right) shift = Math.max(shift, all.right[l] + GAP - b.left[l]);
      if (all.items.length && !shift) shift = Math.max(...Object.values(all.right)) + GAP - Math.min(...Object.values(b.left));
      b.items.forEach((i) => { i.x += shift; });
      for (const l in b.left) {
        all.left[l] = Math.min(all.left[l] ?? Infinity, b.left[l] + shift);
        all.right[l] = Math.max(all.right[l] ?? -Infinity, b.right[l] + shift);
      }
      all.items.push(...b.items);
    });
    const tops = parts.map((b) => b.items[b.items.length - 1].x);
    couple.x = tops.length ? (tops[0] + tops[tops.length - 1]) / 2 : 0;
    all.items.push(couple);
    all.left[couple.level] = couple.x - couple.width / 2;
    all.right[couple.level] = couple.x + couple.width / 2;
    return all;
  }
  const up = block(center, (c) => c.members.map((m) => m.from).filter((f) => f && f.level > c.level));
  const xUp = center.x;
  const down = block(center, (c) => c.children.map((p) => p.couple).filter((k) => k.level < c.level));
  const xDown = center.x;
  up.items.forEach((c) => { if (c !== center) c.x -= xUp; });
  down.items.forEach((c) => { if (c !== center) c.x -= xDown; });
  center.x = 0;
  const min = Math.min(...couples.map((c) => c.x - c.width / 2));
  const max = Math.max(...couples.map((c) => c.x + c.width / 2));
  const fullWidth = max - min + LABEL;

  // ---------- Desenho ----------
  const NAMES = ["Geração atual", "Pais e tios", "Avós", "Bisavós", "Trisavós", "Tetravós", "Pentavós", "Hexavós", "Heptavós"];
  const levels = [...new Set(couples.map((c) => c.level))].sort((a, b) => b - a);
  const youngest = couples.filter((c) => c.level === 0).map((c) => c.members[0].data.name);

  box.innerHTML = `<svg class="tree-lines" aria-hidden="true"></svg>` + levels.map((l) => `
    <section class="gen">
      <h2 class="gen-label">${NAMES[l] || `${l}ª geração acima`}</h2>
      <div class="gen-row">${couples.filter((c) => c.level === l).sort((a, b) => a.x - b.x).map((c) => `
        <div class="pair" data-c="${couples.indexOf(c)}">${c.members.map(card).join(
          c.separated ? '<span class="amp sep" title="Separados">//</span>' : '<span class="amp" title="Casados">&amp;</span>')}</div>`).join("")}
      </div>
    </section>`).join("");
  document.getElementById("tree-basis").textContent = `Avós, bisavós e trisavós de ${joinNames(youngest)}.`;

  function card(p) {
    const y = years(p.data);
    const parents = p.from ? `<span class="card-parents">Pais: ${p.from.members.map((m) => esc(m.data.name)).join(" e ")}</span>` : "";
    return `<button type="button" class="card" data-p="${p.id}" aria-pressed="false">
      <span class="card-name">${esc(p.data.name)}</span>
      ${y ? `<span class="card-years">${esc(y)}</span>` : ""}${parents}
    </button>`;
  }

  const svg = box.querySelector("svg");
  const cards = [...box.querySelectorAll(".card")].sort((a, b) => a.dataset.p - b.dataset.p);

  function layout() {
    const wide = box.parentElement.clientWidth >= fullWidth;
    box.classList.toggle("wide", wide);
    box.style.width = wide ? `${fullWidth}px` : "";
    box.querySelectorAll(".gen-row").forEach((row) => {
      let end = 0;
      row.querySelectorAll(".pair").forEach((el) => {
        const c = couples[el.dataset.c], left = c.x - c.width / 2 - min;
        el.style.marginLeft = wide ? `${left - end}px` : "";
        end = left + c.width;
      });
    });
    svg.innerHTML = "";
    if (!wide) return;
    const o = box.getBoundingClientRect();
    svg.setAttribute("width", o.width);
    svg.setAttribute("height", o.height);
    svg.innerHTML = people.filter((p) => p.from).map((p) => {
      const to = cards[p.id].getBoundingClientRect();
      const pair = box.querySelector(`[data-c="${couples.indexOf(p.from)}"]`).getBoundingClientRect();
      const x1 = Math.round(pair.left + pair.width / 2 - o.left) + .5, x2 = Math.round(to.left + to.width / 2 - o.left) + .5;
      // Casal: a linha sai do "&"; pessoa sozinha: sai de baixo do cartão
      const y1 = p.from.members.length > 1 ? pair.top + pair.height / 2 + 13 - o.top : pair.bottom - o.top;
      const y2 = to.top - o.top, mid = Math.round(y2 - 20) + .5, s = Math.sign(x2 - x1), r = Math.min(8, Math.abs(x2 - x1) / 2);
      return `<path data-child="${p.id}" d="M${x1} ${y1}V${mid - r}Q${x1} ${mid} ${x1 + s * r} ${mid}H${x2 - s * r}Q${x2} ${mid} ${x2} ${mid + r}V${y2}"/>`;
    }).join("");
    markPaths();
  }
  let selected = null, onPaths = new Set();
  function markPaths() {
    svg.querySelectorAll("path").forEach((el) => {
      const on = onPaths.has(+el.dataset.child);
      el.classList.toggle("on", on);
      if (on) svg.appendChild(el); // a linha destacada fica por cima
    });
  }
  layout();
  addEventListener("resize", layout);
  if (document.fonts) document.fonts.ready.then(layout);

  // ---------- Tocar numa pessoa ----------
  function select(id) {
    selected = id === selected ? null : id;
    const line = new Set(), paths = new Set();
    if (selected !== null) {
      const goUp = (p) => { line.add(p.id); if (p.from) { paths.add(p.id); p.from.members.forEach(goUp); } };
      const goDown = (p) => p.couple.children.forEach((k) => {
        if (k.couple.level < p.couple.level) { line.add(k.id); paths.add(k.id); goDown(k); }
      });
      goUp(people[selected]);
      goDown(people[selected]);
    }
    box.classList.toggle("focused", selected !== null);
    cards.forEach((el, i) => {
      el.classList.toggle("on", line.has(i));
      el.classList.toggle("selected", i === selected);
      el.setAttribute("aria-pressed", String(i === selected));
    });
    onPaths = paths;
    markPaths();
    showPanel(selected === null ? null : people[selected]);
  }
  function showPanel(p) {
    panel.hidden = !p;
    if (!p) return;
    const d = p.data, names = (l) => joinNames(l.map((x) => x.data.name));
    const partner = p.couple.members.find((m) => m !== p);
    const kids = p.couple.children.filter((k) => k.couple.level < p.couple.level);
    const sibs = d.siblings || (p.from ? names(p.from.children.filter((k) => k !== p)) : "");
    const rows = [
      ["Origem", d.note],
      ["Pais", p.from && names(p.from.members)],
      ["Irmãos", sibs],
      [p.couple.separated ? "Separação" : "Casamento", partner && `${p.couple.separated ? "foi casado(a) com" : "com"} ${partner.data.name}`],
      ["Outro casamento", d.formerSpouses && joinNames(d.formerSpouses.map((s) => s.name))],
      ["Filhos", kids.length && names(kids)],
    ].filter((r) => r[1]);
    panel.innerHTML = `<button type="button" class="panel-close" aria-label="Fechar">×</button>
      <h2>${esc(d.name)}</h2>${years(d) ? `<p class="panel-years">${esc(years(d))}</p>` : ""}
      <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
    panel.querySelector(".panel-close").addEventListener("click", () => select(selected));
  }
  cards.forEach((el, i) => el.addEventListener("click", () => select(i)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && selected !== null) select(selected); });
})();

function years(p) {
  if (p.born && p.died) return `${p.born} – ${p.died}`;
  if (p.born) return `n. ${p.born}`;
  if (p.died) return `† ${p.died}`;
  return "";
}

function joinNames(list) {
  return list.length > 1 ? `${list.slice(0, -1).join(", ")} e ${list[list.length - 1]}` : list[0] || "";
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
