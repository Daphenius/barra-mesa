/* Prévia da janela sem o Foundry: imita só game.i18n, game.settings e ApplicationV2.
 * ?arranjo=exemplo abre com um arranjo pronto; ?grupo=<id> escolhe o grupo; ?janela=0 só mostra as barras. */
import { controlesExemplo, limparComoFoundry } from "../tests/controles-exemplo.mjs";

const q = new URLSearchParams(location.search);
const textos = await (await fetch(`/lang/${q.get("idioma") ?? "pt-BR"}.json`)).json();
const pegar = (o, c) => c.split(".").reduce((x, k) => x?.[k], o);
const NATIVOS = { "CONTROLS.GroupToken": "Tokens", "CONTROLS.GroupMeasure": "Modelos de medida", "CONTROLS.GroupTile": "Tiles", "CONTROLS.GroupDrawing": "Desenhos", "CONTROLS.GroupWall": "Paredes", "CONTROLS.GroupLighting": "Iluminação", "CONTROLS.GroupSound": "Sons", "CONTROLS.GroupRegion": "Regiões", "CONTROLS.GroupNotes": "Anotações",
  "CONTROLS.select": "Selecionar", "CONTROLS.target": "Mirar", "CONTROLS.ruler": "Régua", "CONTROLS.unconstrainedMovement": "Movimento livre", "CONTROLS.circle": "Círculo", "CONTROLS.cone": "Cone", "CONTROLS.clear": "Limpar modelos", "CONTROLS.tile": "Colocar tile", "CONTROLS.browse": "Navegar tiles", "CONTROLS.rect": "Retângulo", "CONTROLS.walls": "Paredes", "CONTROLS.doors": "Portas", "CONTROLS.clone": "Clonar parede", "CONTROLS.light": "Luz", "CONTROLS.day": "Transição para o dia", "CONTROLS.sound": "Som ambiente", "CONTROLS.rectangle": "Região", "CONTROLS.journal": "Diário", "CONTROLS.toggle": "Mostrar anotações", "CONTROLS.biblioteca": "Biblioteca" };
let arranjo = {};
globalThis.game = {
  i18n: { localize: (k) => pegar(textos, k) ?? NATIVOS[k] ?? k },
  settings: { get: () => arranjo, set: async (_m, _k, v) => { arranjo = v; window.__salvo = v; desenharBarras(); } }
};
globalThis.ui = { notifications: { info() {}, warn: (m) => { window.__aviso = m; } } };
const instancias = new Map();
class ApplicationV2 {
  async render() {
    instancias.set(this.constructor.DEFAULT_OPTIONS.id, this);
    this.element ??= document.getElementById(this.constructor.DEFAULT_OPTIONS.id);
    const html = await this._renderHTML();
    this._replaceHTML(html, this.element.querySelector(".window-content"));
    this.rendered = true; return this;
  }
  close() { this.element.remove(); }
}
let n = 0;
globalThis.foundry = { applications: { api: { ApplicationV2 }, instances: instancias }, utils: { randomID: () => `novo${++n}xxxx` } };

const { aplicar, catalogar } = await import("../scripts/nucleo.js");
const { JanelaBarra } = await import("../scripts/janela.js");
document.getElementById("titulo").textContent = game.i18n.localize("BARRAMESA.Janela.Titulo");

if (q.get("arranjo") === "exemplo") arranjo = {
  grupos: ["tokens", "barra-mesa-mesa", "templates", "tiles", "objetos-vivos", "drawings", "notes", "walls", "lighting", "sounds", "regions"],
  novos: { "barra-mesa-mesa": { titulo: "Mesa", icone: "fa-solid fa-dragon" } },
  ferramentas: {
    tokens: ["tokens.select", "tokens.target", "tokens.ruler", "tokens.unconstrainedMovement"],
    "barra-mesa-mesa": ["tokens.arvore-habilidades", "tokens.epicRoll"],
    walls: ["walls.select", "walls.walls", "walls.doors", "walls.clone", "tokens.gazua-mesa"],
    notes: ["notes.select", "notes.journal", "tokens.investigacao-mesa", "notes.toggle"]
  },
  ocultos: ["lighting.day"]
};

/** Desenha a barra como o Foundry desenharia: antes (sem arranjo) e depois (com o arranjo salvo). */
function barra(controles, ativo, rotulo) {
  const gs = Object.values(controles).sort((a, b) => a.order - b.order);
  const ts = Object.values(controles[ativo]?.tools ?? {}).sort((a, b) => a.order - b.order);
  const li = (i, at) => `<li class="${at ? "ativo" : ""}"><i class="${i}"></i></li>`;
  return `<div class="barra-foundry"><span class="rotulo">${rotulo}</span><ol>${gs.map((g) => li(g.icon, g.name === ativo)).join("")}</ol><ol>${ts.map((t) => li(t.icon, t.name === controles[ativo].activeTool)).join("")}</ol></div>`;
}
function desenharBarras() {
  const ativo = q.get("barra") ?? "tokens";
  const antes = limparComoFoundry(controlesExemplo());
  const depois = limparComoFoundry(aplicar(controlesExemplo(), arranjo));
  document.getElementById("barras").innerHTML = (q.get("antes") === "0" ? "" : barra(antes, "tokens", "Antes")) + barra(depois, depois[ativo] ? ativo : "tokens", q.get("antes") === "0" ? "" : "Depois");
}
desenharBarras();

JanelaBarra.fonte = () => catalogar(controlesExemplo());
const j = new JanelaBarra();
if (q.get("grupo")) j.sel = q.get("grupo");
if (q.get("janela") === "0") document.getElementById("barra-mesa").remove(); else await j.render();
window.__j = j;
document.body.dataset.pronto = "1";
