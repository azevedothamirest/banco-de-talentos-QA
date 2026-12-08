/* ==========================================================================
   Banco de talentos de QA
   Lê a aba "vitrine" publicada na planilha e monta os cards com filtros.
   ========================================================================== */

// ---------- Configuração ----------------------------------------------------

const CONFIG = {
  // Link CSV da aba "vitrine" publicada na web. Não use o link de edição da planilha.
  sheetCsvUrl:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vSgom5x2WUIPpnKSVvnBsljTxGfmRgnA5-5cSN1bXQQGsbMiQYY4di3xkRilN5tj06Pvd06zFxgcbuw/pub?gid=834861503&single=true&output=csv",
  // Formulário usado para entrar (ou se identificar) no banco.
  formUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSdra2ouS61MWCwPGPlibB6p8Cu6A2oYqb0AqBJuRSpGdxfEKQ/viewform",
  // Tempo mínimo da tela de carregamento, em milissegundos.
  minLoaderMs: 3000,
  // Perfis por página.
  perPage: 9,
};

// Dados de exemplo, usados só se a planilha não carregar.
const SAMPLE_PEOPLE = [
  { nome: "Exemplo A", linkedin: "", sen: "Sênior", anos: "Mais de 8 anos", tipos: "Testes manuais, Automação de API", ferr: "Cypress, Postman, TestRail", mod: "Remoto", reg: "Ambos", ing: "Avançado", esp: "Básico", disp: "Imediata" },
  { nome: "Anônimo", linkedin: "", sen: "Júnior", anos: "De 1 a 3 anos", tipos: "Testes manuais, Performance", ferr: "Jira, JMeter", mod: "Híbrido", reg: "PJ", ing: "Intermediário", esp: "Básico", disp: "Em 30 dias" },
  { nome: "Exemplo B", linkedin: "", sen: "Pleno", anos: "De 3 a 5 anos", tipos: "Automação de UI, Testes de API", ferr: "Playwright, GitHub Actions", mod: "Remoto", reg: "PJ", ing: "Avançado", esp: "Intermediário", disp: "Imediata" },
  { nome: "Anônimo", linkedin: "", sen: "Pleno", anos: "De 3 a 5 anos", tipos: "Automação de UI, Segurança", ferr: "Selenium, azure devops", mod: "Presencial", reg: "CLT", ing: "Intermediário", esp: "Básico", disp: "Em 15 dias" },
];

// ---------- Elementos da página ---------------------------------------------

const $ = (id) => document.getElementById(id);

const els = {
  loader: $("loader"),
  counter: $("counter"),
  anonCounter: $("anonCounter"),
  resultCount: $("filterCount"),
  demoNotice: $("demoNotice"),
  grid: $("grid"),
  pager: $("pager"),
  search: $("search"),
  seniority: $("filterSeniority"),
  modality: $("filterModality"),
  profile: $("filterProfile"),
  sort: $("sortOrder"),
  modal: $("anonModal"),
  modalClose: $("anonClose"),
  modalForm: $("anonForm"),
};

// ---------- Utilidades ------------------------------------------------------

/** Converte CSV em matriz de células, respeitando aspas. */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Transforma o CSV da vitrine em lista de pessoas. */
function toPeople(text) {
  const rows = parseCSV(text);
  const header = rows.findIndex((r) => (r[0] || "").trim() === "Nome");
  if (header < 0) throw new Error("Cabeçalho da vitrine não encontrado.");

  return rows
    .slice(header + 1)
    .filter((r) => r.some((c) => c.trim()))
    .map((r, ordem) => ({
      ordem,
      nome: r[0] || "",
      linkedin: normalizeProfile(r[1]),
      sen: r[2] || "",
      anos: r[3] || "",
      tipos: r[4] || "",
      ferr: r[5] || "",
      mod: r[6] || "",
      reg: r[7] || "",
      ing: r[8] || "",
      esp: r[9] || "",
      disp: r[10] || "",
    }));
}

/**
 * Um único campo: LinkedIn (URL, /in/usuario, @usuario ou só o usuário) ou portfólio (qualquer domínio).
 */
function normalizeProfile(raw) {
  let v = (raw || "").trim().replace(/\s+/g, "");
  if (!v) return "";
  if (/linkedin\.com/i.test(v)) return /^https?:\/\//i.test(v) ? v : "https://" + v.replace(/^\/+/, "");
  if (/^https?:\/\//i.test(v)) return v;
  if (/\./.test(v)) return "https://" + v;
  v = v.replace(/^\/+/, "").replace(/^in\//i, "").replace(/^@/, "").replace(/\/+$/, "").split(/[?#]/)[0];
  return v ? "https://www.linkedin.com/in/" + v : "";
}

/** Rótulo do botão conforme o tipo do link. */
function profileLabel(url) {
  return /linkedin\.com/i.test(url) ? "Ver LinkedIn" : "Ver portfólio";
}

/** Cria um elemento com classe e texto, sem usar innerHTML (evita injeção de HTML). */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Chave de comparação: ignora maiúsculas, acentos, espaços e pontuação. */
function keyOf(text) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#]/g, "");
}

function isAnonymous(person) {
  const name = person.nome.trim().toLowerCase();
  return name === "" || name === "anônimo" || name === "anonimo";
}

function plural(n, singular, pluralForm) {
  return n === 1 ? singular : pluralForm;
}

// ---------- Filtro de múltipla escolha --------------------------------------
// A pessoa aparece se tiver qualquer uma das opções marcadas.

function createMultiFilter(root, label, valuesOf, groupOf = null, groupOrder = []) {
  const button = root.querySelector("button");
  const panel = root.querySelector(".panel");
  const search = panel.querySelector('input[type="search"]');
  const clear = panel.querySelector(".clear");
  const list = panel.querySelector(".options");

  const selected = new Set();
  const openGroups = new Set();
  let options = [];
  let onChange = () => {};

  function build(people) {
    const index = new Map();
    people.forEach((person) => {
      const seen = new Set();
      valuesOf(person).forEach((value) => {
        const key = keyOf(value);
        if (!key) return;
        let entry = index.get(key);
        if (!entry) {
          entry = { forms: new Map(), count: 0 };
          index.set(key, entry);
        }
        entry.forms.set(value, (entry.forms.get(value) || 0) + 1);
        if (!seen.has(key)) {
          seen.add(key);
          entry.count++;
        }
      });
    });

    // Nome exibido: prefere a forma com letra maiúscula e a mais usada.
    options = [...index.entries()].map(([key, entry]) => {
      const [bestLabel] = [...entry.forms.entries()].sort(
        (a, b) => (/[A-Z]/.test(b[0]) - /[A-Z]/.test(a[0])) || (b[1] - a[1])
      )[0];
      return { key, label: bestLabel, count: entry.count };
    });
    options.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }

  /** Quantos dos valores selecionados a pessoa tem (usado em "Mais aderentes"). */
  function score(person) {
    if (!selected.size) return 0;
    return valuesOf(person).filter((v) => selected.has(keyOf(v))).length;
  }

  function matches(person) {
    if (!selected.size) return true;
    return valuesOf(person).some((v) => selected.has(keyOf(v)));
  }

  function updateButton() {
    button.textContent = selected.size ? `${label} (${selected.size})` : label;
    button.classList.toggle("on", selected.size > 0);
  }

  function renderOptions() {
    list.replaceChildren();
    const term = search.value.trim().toLowerCase();
    const termKey = keyOf(term);

    const visible = options.filter(
      (o) => !term || o.label.toLowerCase().includes(term) || (termKey && o.key.includes(termKey))
    );

    // Subgrupos (ex.: Gestão, Automação): só quando o filtro informa groupOf.
    const groups = new Map(groupOrder.map((name) => [name, []]));
    visible.forEach((o) => {
      const name = groupOf ? groupOf(o.label) : "";
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(o);
    });
    groups.forEach((items, name) => {
      if (!items.length) return;
      let target = list;
      if (name) {
        // Categoria recolhível: fechada por padrão, abre ao buscar ou ao clicar.
        const open = !!term || openGroups.has(name);
        const head = el("button", "group-title", name);
        head.type = "button";
        head.setAttribute("aria-expanded", String(open));
        const body = el("div", "group-body");
        body.hidden = !open;
        head.addEventListener("click", () => {
          const willOpen = body.hidden;
          body.hidden = !willOpen;
          head.setAttribute("aria-expanded", String(willOpen));
          if (willOpen) openGroups.add(name);
          else openGroups.delete(name);
        });
        list.append(head, body);
        target = body;
      }
      items.forEach((o) => {
      const row = el("label", "option");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = selected.has(o.key);
      box.addEventListener("change", () => {
        if (box.checked) selected.add(o.key);
        else selected.delete(o.key);
        updateButton();
        onChange();
      });
      row.append(box, el("span", null, o.label), el("small", null, String(o.count)));
      target.appendChild(row);
      });
    });

    if (!visible.length) list.appendChild(el("div", "option", "Nenhuma opção encontrada"));
  }

  button.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = panel.hidden;
    // Fecha os outros painéis: só um filtro fica aberto por vez.
    document.querySelectorAll(".panel").forEach((other) => (other.hidden = true));
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  });
  panel.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", () => {
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
  });
  search.addEventListener("input", renderOptions);
  clear.addEventListener("click", () => {
    selected.clear();
    renderOptions();
    updateButton();
    onChange();
  });

  return {
    build,
    matches,
    score,
    refresh() { renderOptions(); updateButton(); },
    onChange(fn) { onChange = fn; },
    isActive() { return selected.size > 0; },
    clear() {
      selected.clear();
      renderOptions();
      updateButton();
    },
    key() { return [...selected].sort().join("|"); },
  };
}

// ---------- Regras de valor por filtro --------------------------------------

/** Lê o regime: "ambos", "todos" ou "qualquer" contam como CLT e PJ. */
function regimeOf(person) {
  const text = person.reg.toLowerCase();
  const all = /ambos|todos|qualquer|indiferente/.test(text);
  const clt = all || /clt/.test(text);
  const pj = all || /\bpj\b/.test(text);
  return { clt, pj, both: clt && pj };
}

// Regime nos filtros: CLT, PJ e CLT/PJ. Quem aceita os dois entra nas três opções.
function regimeValues(person) {
  const r = regimeOf(person);
  const values = [];
  if (r.clt) values.push("CLT");
  if (r.pj) values.push("PJ");
  if (r.both) values.push("CLT/PJ");
  return values;
}

// Regime exibido no card.
function regimeLabel(person) {
  const r = regimeOf(person);
  if (r.both) return "CLT/PJ";
  if (r.clt) return "CLT";
  if (r.pj) return "PJ";
  return person.reg;
}

// Ferramentas: separa por vírgula, ponto e vírgula, barra vertical ou quebra de linha.
function toolValues(person) {
  return person.ferr.split(/[,;|\n]+/).map((s) => s.trim()).filter(Boolean);
}

// Categorias de ferramentas, na ordem em que aparecem no filtro.
const TOOL_GROUPS = [
  ["Gestão", ["jira", "azure devops", "azure boards", "trello", "asana", "notion", "clickup", "monday"]],
  ["Testes e automação", ["testrail", "xray", "zephyr", "qase", "cypress", "selenium", "playwright", "cucumber", "gherkin", "appium", "testng", "junit", "pytest", "robot framework", "katalon", "webdriverio", "espresso", "detox"]],
  ["API", ["postman", "soapui", "insomnia", "bruno", "rest assured", "restassured", "swagger"]],
  ["Performance", ["jmeter", "k6", "gatling", "loadrunner", "locust"]],
  ["Segurança", ["owasp zap", "zap", "burp suite", "burp", "sonarqube"]],
  ["CI/CD e DevOps", ["github actions", "jenkins", "gitlab ci", "circleci", "docker", "kubernetes", "terraform", "ansible"]],
  ["Banco de dados", ["sql", "mysql", "postgresql", "postgres", "oracle", "sql server", "mongodb", "dbeaver"]],
  ["Versionamento", ["github", "gitlab", "bitbucket", "git"]],
  ["Monitoramento", ["grafana", "datadog", "kibana", "new relic", "prometheus", "elastic"]],
];
const OTHER_TOOLS = "Outras ferramentas";
const TOOL_GROUP_ORDER = [...TOOL_GROUPS.map(([name]) => name), OTHER_TOOLS];

function toolGroup(label) {
  const key = label.trim().toLowerCase();
  const found = TOOL_GROUPS.find(([, items]) => items.includes(key));
  return found ? found[0] : OTHER_TOOLS;
}

// Idiomas: cada idioma com o nível, por exemplo "Inglês · Avançado".
function languageValues(person) {
  return [
    person.ing ? `Inglês · ${person.ing.trim()}` : "",
    person.esp ? `Espanhol · ${person.esp.trim()}` : "",
  ].filter(Boolean);
}

// Modalidade: a planilha pode trazer mais de uma (ex.: "Remoto, Híbrido").
function modValues(person) {
  return (person.mod || "").split(/[,;|\n\/]+/).map((s) => s.trim()).filter(Boolean);
}

// Tipos de teste: separa por vírgula, como as ferramentas.
function testValues(person) {
  return (person.tipos || "").split(/[,;|\n]+/).map((s) => s.trim()).filter(Boolean);
}

// Experiência: o próprio texto da planilha ("De 1 a 3 anos", "Mais de 8 anos").
function experienceValues(person) {
  return person.anos ? [person.anos.trim()] : [];
}

// ---------- Estado ----------------------------------------------------------

const filters = {
  regime: createMultiFilter(document.querySelector('[data-filter="regime"]'), "Regime", regimeValues),
  tools: createMultiFilter(document.querySelector('[data-filter="tools"]'), "Ferramentas", toolValues, toolGroup, TOOL_GROUP_ORDER),
  languages: createMultiFilter(document.querySelector('[data-filter="languages"]'), "Idiomas", languageValues),
  tests: createMultiFilter(document.querySelector('[data-filter="tests"]'), "Tipos de teste", testValues),
  experience: createMultiFilter(document.querySelector('[data-filter="experience"]'), "Experiência", experienceValues),
};

let people = [];
let page = 1;
let lastSignature = "";

// ---------- Filtragem e ordenação -------------------------------------------

function matchesSearch(person, term) {
  if (!term) return true;
  return Object.values(person).join(" ").toLowerCase().includes(term);
}

function matchesProfile(person) {
  const choice = els.profile.value;
  if (!choice) return true;
  return (choice === "anonimo") === isAnonymous(person);
}

function visiblePeople() {
  const term = els.search.value.trim().toLowerCase();
  return people.filter(
    (p) =>
      (!els.seniority.value || p.sen === els.seniority.value) &&
      (!els.modality.value || modValues(p).includes(els.modality.value)) &&
      matchesProfile(p) &&
      filters.regime.matches(p) &&
      filters.tools.matches(p) &&
      filters.languages.matches(p) &&
      filters.tests.matches(p) &&
      filters.experience.matches(p) &&
      matchesSearch(p, term) &&
      matchesMinAderencia(p)
  );
}

/** Com vaga analisada, mostra só quem tem pelo menos 50% das ferramentas da vaga. */
const MIN_ADERENCIA = 0.5;

/** Distância entre duas senioridades na escala (0 = igual, 1 = vizinha); null se não reconhecer. */
function senDistance(a, b) {
  const i = SEN_ORDER.indexOf(normalizeText(a || ""));
  const j = SEN_ORDER.indexOf(normalizeText(b || ""));
  return i < 0 || j < 0 ? null : Math.abs(i - j);
}

/** Passa se atinge o mínimo de ferramentas e, quando a vaga define senioridade, se for a mesma ou vizinha. */
function vagaPasses(p) {
  if (!vaga.tools.size || vagaHits(p).length / vaga.tools.size < MIN_ADERENCIA) return false;
  const d = vaga.sen ? senDistance(p.sen, vaga.sen) : null;
  return d === null || d <= 1;
}

function matchesMinAderencia(p) {
  if (!vaga) return true;
  // Se ninguém chega a 50%, mostra só quem tem pelo menos uma ferramenta da vaga.
  if (vaga.fallback) return vagaHits(p).length > 0;
  return vagaPasses(p);
}

/** Perfis identificados primeiro; anônimos sempre no final. A ordem original é mantida em cada grupo. */
function orderedPeople(list) {
  const sorted = [...list].sort(comparePeople(els.sort.value));
  return [...sorted.filter((p) => !isAnonymous(p)), ...sorted.filter(isAnonymous)];
}

/** Vaga colada pelo recrutador: ferramentas, senioridade e modalidade encontradas no texto. */
let vaga = null;

function normalizeText(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Chave da ferramenta na vaga: Git e GitHub contam como uma ferramenta só. */
function toolCanon(v) {
  const k = keyOf(v);
  return k === "github" ? "git" : k;
}

const SEN_ORDER = ["estagio", "junior", "pleno", "senior", "lead", "especialista"];

/** Ferramentas da vaga com peso: 2 nas obrigatórias, 1 no que vem depois de "desejável" ou "diferencial". */
function analyzeVaga(text) {
  // Ferramentas e senioridade vêm só dos requisitos: a seção de benefícios e a parte institucional ficam de fora.
  const full = normalizeText(text);
  const cutAt = full.search(/beneficios|remuneracao|informacoes adicionais|sobre a |sobre nos|diversidade|por que se juntar/);
  const t = cutAt > 0 ? full.slice(0, cutAt) : full;
  const at = (word) => {
    const m = new RegExp(`(^|[^a-z0-9+#])${escapeRegex(normalizeText(word))}($|[^a-z0-9+#])`).exec(t);
    return m ? m.index : -1;
  };
  const desirableAt = (() => {
    const m = /desej|diferencial|bonus|plus/.exec(t);
    return m ? m.index : Infinity;
  })();

  const tools = new Map();
  people.forEach((p) =>
    toolValues(p).forEach((v) => {
      const i = at(v);
      if (i >= 0 && !tools.has(toolCanon(v))) tools.set(toolCanon(v), i < desirableAt ? 2 : 1);
    })
  );

  const sen = [...new Set(people.map((p) => p.sen).filter(Boolean))].find((s) => at(s) >= 0) || "";
  const modLabels = { remoto: "Remoto", hibrido: "Híbrido", presencial: "Presencial" };
  // Modalidade vem do texto inteiro, porque "home office" costuma aparecer em informações adicionais.
  const mods = [
    ...new Set([
      ...Object.keys(modLabels).filter((k) => full.includes(k)),
      ...(/home office|100% remot|full remote|totalmente remot/.test(full) ? ["remoto"] : []),
    ]),
  ];

  return { tools, sen, mods, modLabels };
}

/** Pontos de aderência à vaga: ferramenta (1 cada), senioridade (2) e modalidade (1). */
/** Pontos de aderência: ferramentas (2 obrigatória, 1 desejável), senioridade (2 igual, 1 vizinha) e modalidade (1). */
function vagaScore(p) {
  if (!vaga) return 0;
  const seen = new Set();
  const toolPts = toolValues(p).reduce((n, v) => {
    if (seen.has(toolCanon(v))) return n;
    seen.add(toolCanon(v));
    return n + (vaga.tools.get(toolCanon(v)) || 0);
  }, 0);
  let senPts = 0;
  if (vaga.sen) {
    const i = SEN_ORDER.indexOf(normalizeText(p.sen || ""));
    const j = SEN_ORDER.indexOf(normalizeText(vaga.sen));
    if (i >= 0 && j >= 0) senPts = Math.max(0, 2 - Math.abs(i - j));
    else if (p.sen === vaga.sen) senPts = 2;
  }
  const modText = normalizeText(p.mod || "");
  const modHit = vaga.mods.some((k) => modText.includes(k)) ? 1 : 0;
  return toolPts + senPts + modHit;
}

/** Ferramentas da pessoa que aparecem na vaga. */
function vagaHits(person) {
  if (!vaga) return [];
  const byKey = new Map();
  toolValues(person)
    .filter((v) => vaga.tools.has(toolCanon(v)))
    .forEach((v) => byKey.has(toolCanon(v)) || byKey.set(toolCanon(v), v));
  return [...byKey.values()];
}

function runVaga() {
  const text = document.getElementById("vagaText").value.trim();
  if (!text) return;
  vaga = analyzeVaga(text);
  vaga.fallback = !people.some((p) => vagaPasses(p));
  els.sort.value = "aderente";
  const status = document.getElementById("vagaStatus");
  const modNames = vaga.mods.map((k) => vaga.modLabels[k]).join(" / ");
  status.hidden = false;
  document.getElementById("vagaMinWrap").hidden = false;
  status.textContent =
    `Vaga analisada: ${vaga.tools.size} ${plural(vaga.tools.size, "ferramenta", "ferramentas")}` +
    (vaga.sen ? `, ${vaga.sen}` : "") +
    (modNames ? `, ${modNames}` : "") +
    ". Ordenado por aderência." +
    (vaga.fallback ? " Nenhum perfil chegou a 50%: mostrando os mais aderentes." : "");
  render();
}

function clearVaga() {
  vaga = null;
  document.getElementById("vagaText").value = "";
  document.getElementById("vagaStatus").hidden = true;
  document.getElementById("vagaMinWrap").hidden = true;
  els.sort.value = "primeiro";
  render();
}

/** Ordem da vitrine: primeiro cadastro (planilha), último cadastro ou A–Z. */
function comparePeople(mode) {
  if (mode === "az") return (a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" });
  if (mode === "aderente") {
    const term = els.search.value.trim().toLowerCase();
    const scoreOf = (p) =>
      Object.values(filters).reduce((n, f) => n + f.score(p), 0) +
      (term && Object.values(p).join(" ").toLowerCase().includes(term) ? 1 : 0) +
      vagaScore(p);
    return (a, b) => scoreOf(b) - scoreOf(a) || a.ordem - b.ordem;
  }
  if (mode === "ultimo") return (a, b) => b.ordem - a.ordem;
  return (a, b) => a.ordem - b.ordem;
}

/** Muda a página para 1 sempre que um filtro muda. */
function currentSignature() {
  return [
    els.search.value.trim().toLowerCase(),
    els.seniority.value,
    els.modality.value,
    els.profile.value,
    els.sort.value,
    filters.regime.key(),
    filters.tests.key(),
    filters.experience.key(),
    filters.tools.key(),
    filters.languages.key(),
  ].join("#");
}

// ---------- Renderização ----------------------------------------------------

/** Disponibilidade exibida em caixa alta quando começa com "imediat". */
function dispLabel(d) {
  return /^imediat/i.test(d || "") ? "IMEDIATO" : d;
}

/** Avatar com um tom discreto, sempre o mesmo para a mesma pessoa. */
function avatarNode(person, anonymous) {
  const node = el("div", anonymous ? "avatar anon" : "avatar", anonymous ? "?" : person.nome.trim()[0].toUpperCase());
  if (!anonymous) {
    let hash = 0;
    for (const ch of person.nome) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    node.style.background = `hsl(${hash % 360} 32% 26%)`;
  }
  return node;
}

/** Lista de candidatos selecionados para copiar. */
const shortlist = new Map();

function updateShortlist() {
  const bar = document.getElementById("shortlist");
  const n = shortlist.size;
  bar.hidden = n === 0;
  document.getElementById("shortCount").textContent = `${n} ${plural(n, "selecionado", "selecionados")}`;
}

function copyShortlist() {
  const text = [...shortlist.values()]
    .map((p) => `${p.nome} - ${p.linkedin || "sem LinkedIn"}`)
    .join("\n");
  navigator.clipboard.writeText(text).then(() => {
    document.getElementById("shortCopy").textContent = "Copiado!";
    setTimeout(() => (document.getElementById("shortCopy").textContent = "Copiar lista"), 1500);
  });
}

function renderCard(person) {
  const anonymous = isAnonymous(person);
  const card = el("article", anonymous ? "card anon-card" : "card");
  if (anonymous) card.addEventListener("click", openModal);

  const top = el("div", "card-top");
  top.appendChild(
    avatarNode(person, anonymous)
  );
  const who = el("div");
  who.append(
    el("div", "name", anonymous ? "Anônimo" : person.nome),
    el("div", "seniority", person.sen || "—")
  );
  top.appendChild(who);
  card.appendChild(top);

  if (!anonymous) {
    const key = person.linkedin || person.nome;
    const pick = el("label", "pick");
    pick.title = "Adicionar à lista de candidatos";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = shortlist.has(key);
    box.addEventListener("change", () => {
      if (box.checked) shortlist.set(key, person);
      else shortlist.delete(key);
      updateShortlist();
    });
    pick.append(box, el("span", null, "Selecionar"));
    card.appendChild(pick);
  }

  const tags = el("div", "tags");
  [person.mod, regimeLabel(person), dispLabel(person.disp)]
    .filter(Boolean)
    .forEach((t) => {
      const tag = el("span", "tag", t);
      tag.title = t;
      tags.appendChild(tag);
    });
  card.appendChild(tags);

  if (vaga) {
    const hits = vagaHits(person);
    const box = el("div", "aderencia");
    box.append(
      el("b", null, `Aderência: ${hits.length} de ${vaga.tools.size}`),
      el("span", null, hits.length ? hits.join(", ") : "Nenhuma ferramenta da vaga encontrada")
    );
    card.appendChild(box);
  }

  if (anonymous) {
    const note = el("div", "anon-note");
    note.append(
      el("b", null, "Perfil anônimo"),
      el("span", null, "Quer aparecer para os recrutadores com nome e LinkedIn? Clique para ver como.")
    );
    card.appendChild(note);
  }

  const addRow = (label, value) => {
    if (!value) return;
    const row = el("div", "row");
    row.append(el("b", null, `${label}: `), document.createTextNode(value));
    card.appendChild(row);
  };
  addRow("Experiência", person.anos);
  addRow("Tipos de teste", person.tipos);
  addRow("Ferramentas", person.ferr);
  addRow("Inglês", person.ing);
  addRow("Espanhol", person.esp);

  // Rodapé do card: botão na mesma altura em todos os cards.
  const actions = el("div", "actions");
  if (/^https?:\/\//.test(person.linkedin)) {
    const link = el("a", "profile-link", profileLabel(person.linkedin));
    link.href = person.linkedin;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.addEventListener("click", (e) => e.stopPropagation());
    actions.appendChild(link);
  }
  card.appendChild(actions);

  return card;
}

/** Arte exibida quando nenhum perfil bate com os filtros. */
function emptyArt() {
  const box = el("div", "empty-art");
  box.appendChild(el("div", "empty-orb", "?"));
  box.appendChild(el("h3", null, "NENHUM QA ENCONTRADO"));
  box.appendChild(el("p", null, "Tente remover algum filtro para ver mais perfis."));

  const clearAll = el("button", "empty-clear", "Limpar filtros");
  clearAll.type = "button";
  clearAll.addEventListener("click", () => {
    els.search.value = "";
    els.seniority.value = "";
    els.modality.value = "";
    els.profile.value = "";
    Object.values(filters).forEach((f) => f.clear());
    render();
  });
  box.appendChild(clearAll);
  return box;
}

function renderPager(pages) {
  els.pager.replaceChildren();
  els.pager.hidden = pages <= 1;
  if (pages <= 1) return;

  const go = (n) => {
    page = n;
    render();
    els.grid.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const prev = el("button", null, "← Anterior");
  prev.type = "button";
  prev.disabled = page <= 1;
  prev.addEventListener("click", () => go(page - 1));

  const next = el("button", null, "Próxima →");
  next.type = "button";
  next.disabled = page >= pages;
  next.addEventListener("click", () => go(page + 1));

  els.pager.append(prev, el("span", null, `Página ${page} de ${pages}`), next);
}

function render() {
  const signature = currentSignature();
  if (signature !== lastSignature) {
    page = 1;
    lastSignature = signature;
  }

  const ordered = orderedPeople(visiblePeople());
  const pages = Math.max(1, Math.ceil(ordered.length / CONFIG.perPage));
  page = Math.min(page, pages);
  const slice = ordered.slice((page - 1) * CONFIG.perPage, page * CONFIG.perPage);

  const active =
    Boolean(els.search.value.trim() || els.seniority.value || els.modality.value || els.profile.value) ||
    Object.values(filters).some((f) => f.isActive());
  els.resultCount.textContent = active
    ? `${ordered.length} ${plural(ordered.length, "encontrado", "encontrados")} com os filtros selecionados`
    : `${ordered.length} ${plural(ordered.length, "perfil", "perfis")} na vitrine`;
  els.grid.replaceChildren();

  if (!ordered.length) {
    els.grid.appendChild(emptyArt());
  } else {
    slice.forEach((p) => els.grid.appendChild(renderCard(p)));
  }
  renderPager(pages);
}

/** Anima o número de 0 até o alvo. Com "reduzir movimento" ativo, mostra direto. */
function countUp(node, target, duration = 1400) {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    node.textContent = String(target);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    node.textContent = String(Math.round(target * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderCounters() {
  const anonymousCount = people.filter(isAnonymous).length;

  // Contador que sobe de 0 até o total, com o texto "disponíveis".
  const total = el("b", null, "0");
  els.counter.replaceChildren(
    total,
    document.createTextNode(` ${plural(people.length, "QA disponível", "QAs disponíveis")}`)
  );
  countUp(total, people.length);
  els.anonCounter.replaceChildren(
    el("b", null, String(anonymousCount)),
    document.createTextNode(` ${plural(anonymousCount, "anônimo", "anônimos")}`)
  );
}

function fillSelect(select, label, values) {
  select.replaceChildren();
  const first = el("option", null, label);
  first.value = "";
  select.appendChild(first);
  [...new Set(values.filter(Boolean))].sort().forEach((v) => {
    const option = el("option", null, v);
    option.value = v;
    select.appendChild(option);
  });
}

// ---------- Modal de perfil anônimo -----------------------------------------

function openModal() {
  els.modal.hidden = false;
}

function closeModal() {
  els.modal.hidden = true;
}

// ---------- Inicialização ---------------------------------------------------

function setup(all, isDemo) {
  // Perfis anônimos ficam fora da vitrine pública; continuam na planilha.
  people = all.filter((p) => !isAnonymous(p)).map((p, i) => ({ ...p, ordem: p.ordem ?? i }));
  els.anonCounter.hidden = true;
  els.profile.hidden = true;

  fillSelect(els.seniority, "Senioridade", people.map((p) => p.sen));
  fillSelect(els.modality, "Modalidade", people.flatMap((p) => modValues(p)));

  Object.values(filters).forEach((f) => {
    f.build(people);
    f.onChange(render);
    f.refresh();
  });

  els.search.addEventListener("input", render);
  els.seniority.addEventListener("change", render);
  els.modality.addEventListener("change", render);
  els.profile.addEventListener("change", render);
  els.sort.addEventListener("change", render);
  document.getElementById("shortCopy").addEventListener("click", copyShortlist);
  document.getElementById("vagaRun").addEventListener("click", runVaga);
  document.getElementById("vagaClear").addEventListener("click", clearVaga);
  document.getElementById("shortClear").addEventListener("click", () => {
    shortlist.clear();
    updateShortlist();
    render();
  });

  els.anonCounter.addEventListener("click", openModal);
  els.modalClose.addEventListener("click", closeModal);
  els.modalForm.href = CONFIG.formUrl;
  els.modal.addEventListener("click", (e) => {
    if (e.target === els.modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
    if (e.key === "Escape") setFilters(false);
  });

  // Painel de filtros: abre e fecha como pop-up
  const filtersBtn = document.getElementById("filtersBtn");
  const filtersPop = document.getElementById("filtersPop");
  const setFilters = (open) => {
    filtersPop.hidden = !open;
    filtersBtn.setAttribute("aria-expanded", String(open));
  };
  filtersBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setFilters(filtersPop.hidden);
  });
  filtersPop.addEventListener("click", (e) => e.stopPropagation());
  document.getElementById("filtersApply").addEventListener("click", () => setFilters(false));
  document.addEventListener("click", () => setFilters(false));

  els.demoNotice.hidden = !isDemo;
  renderCounters();
  render();
}

async function loadPeople() {
  try {
    const response = await fetch(CONFIG.sheetCsvUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { data: toPeople(await response.text()), demo: false };
  } catch (error) {
    console.warn("Não foi possível carregar a planilha; usando exemplos.", error);
    return { data: SAMPLE_PEOPLE, demo: true };
  }
}

async function init() {
  const started = performance.now();
  const { data, demo } = await loadPeople();

  setup(data, demo);

  const wait = Math.max(0, CONFIG.minLoaderMs - (performance.now() - started));
  setTimeout(() => els.loader.classList.add("hide"), wait);
}

init();
