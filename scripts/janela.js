/* Barra da Mesa — janela de organizar (ApplicationV2 nativa).
 * Esquerda: os grupos da barra, na ordem (arraste para mudar). Centro: os botões do grupo escolhido
 * (arraste para mudar a ordem; solte num grupo da esquerda para mudar de grupo; olho esconde).
 * Direita: como a barra vai ficar. Salvar grava a configuração do mundo e a barra se remonta para todos. */
import { MOD, PREFIXO_GRUPO, arranjoDe, montarEstado } from "./nucleo.js";

const { ApplicationV2 } = foundry.applications.api;
const TIPO = "application/x-barra-mesa";
const ICONES = ["fa-dragon", "fa-dice-d20", "fa-hat-wizard", "fa-book-open", "fa-scroll", "fa-toolbox", "fa-star", "fa-chess-rook", "fa-gem", "fa-compass", "fa-feather", "fa-crown", "fa-dungeon", "fa-wand-sparkles"];

const T = (k, dados) => {
  const c = `BARRAMESA.${k}`;
  let s = game.i18n.localize(c);
  if (dados) for (const [n, v] of Object.entries(dados)) s = s.replaceAll(`{${n}}`, v);
  return s;
};
const L = (s) => (s ? game.i18n.localize(s) : "");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icone = (cls) => `<i class="${esc(cls)}"></i>`;
const novoId = () => `${PREFIXO_GRUPO}${foundry.utils.randomID(8)}`;

export class JanelaBarra extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "barra-mesa",
    classes: ["bdm-app"],
    tag: "section",
    window: { title: "BARRAMESA.Janela.Titulo", icon: "fa-solid fa-table-columns", resizable: true },
    position: { width: 940, height: 640 }
  };

  /** Quem dá o retrato da barra e remonta a barra (barra.js preenche; a prévia troca). */
  static fonte = () => null;
  static remontar = () => {};

  static abrir() {
    const j = foundry.applications.instances.get("barra-mesa") ?? new JanelaBarra();
    return j.render({ force: true });
  }

  estado = null;
  sel = null;
  padrao = false;       // apertou "Restaurar padrão" e não mexeu depois
  arrastando = null;

  get title() { return T("Janela.Titulo"); }

  _carregar() {
    const retrato = JanelaBarra.fonte();
    if (!retrato) return false;
    this.estado = montarEstado(retrato, game.settings.get(MOD, "arranjo") ?? {});
    this.sel ??= this.estado[0]?.id ?? null;
    return true;
  }
  get grupo() { return this.estado?.find((g) => g.id === this.sel) ?? this.estado?.[0] ?? null; }
  _grupoDe(chave) { return this.estado.find((g) => g.botoes.some((b) => b.chave === chave)); }
  _origem(b) { return this.estado.find((g) => g.id === b.grupo); }
  _mexeu() { this.padrao = false; }

  /* ----- HTML ----- */
  async _renderHTML() {
    if (!this.estado && !this._carregar()) {
      return `<div class="bdm-raiz bdm-sem"><p>${esc(T("Janela.SemBarra"))}</p></div>`;
    }
    const g = this.grupo;
    this.sel = g?.id ?? null;

    const grupos = this.estado.map((x) => {
      const n = x.botoes.filter((b) => !b.oculto).length;
      return `<li class="bdm-grupo${x === g ? " bdm-sel" : ""}${x.novo ? " bdm-novo" : ""}" draggable="true" data-grupo="${esc(x.id)}" data-tooltip="${esc(T("Grupo.Dica"))}">
        <i class="fa-solid fa-grip-vertical bdm-alca"></i><span class="bdm-ic">${icone(x.icone)}</span>
        <span class="bdm-nome">${esc(L(x.titulo))}</span><span class="bdm-cont">${n}</span></li>`;
    }).join("");

    const cab = g?.novo
      ? `<div class="bdm-edita">
          <label>${esc(T("Grupo.Nome"))} <input type="text" data-campo="titulo" value="${esc(g.titulo)}" maxlength="40"></label>
          <div class="bdm-icones">${ICONES.map((i) => `<button type="button" data-acao="icone" data-icone="fa-solid ${i}" class="${g.icone === `fa-solid ${i}` ? "bdm-sel" : ""}">${icone(`fa-solid ${i}`)}</button>`).join("")}</div>
          <button type="button" class="bdm-perigo" data-acao="apagar-grupo">${icone("fa-solid fa-trash")} ${esc(T("Grupo.Apagar"))}</button>
        </div>`
      : `<h3>${icone(g?.icone)} ${esc(L(g?.titulo))}</h3>`;

    const tipos = { botao: T("Tipo.Botao"), alterna: T("Tipo.Alterna"), ferramenta: T("Tipo.Ferramenta") };
    const botoes = (g?.botoes ?? []).map((b) => {
      const veio = b.grupo !== g.id ? `<small>${esc(T("Botao.Veio", { grupo: L(this._origem(b)?.titulo ?? b.grupo) }))}</small>` : "";
      const fixo = b.tipo !== "botao";
      const olho = b.tipo === "ferramenta" ? `<span class="bdm-cadeado" data-tooltip="${esc(T("Botao.Fixo"))}">${icone("fa-solid fa-lock")}</span>`
        : `<button type="button" class="bdm-olho" data-acao="olho" data-tooltip="${esc(T(b.oculto ? "Botao.Mostrar" : "Botao.Esconder"))}">${icone(b.oculto ? "fa-solid fa-eye-slash" : "fa-solid fa-eye")}</button>`;
      return `<li class="bdm-botao${b.oculto ? " bdm-oculto" : ""}${fixo ? " bdm-fixo" : ""}" draggable="true" data-chave="${esc(b.chave)}">
        <i class="fa-solid fa-grip-vertical bdm-alca"></i><span class="bdm-ic">${icone(b.icone)}</span>
        <span class="bdm-nome">${esc(L(b.titulo))}${veio}</span>
        <span class="bdm-tipo bdm-tipo-${b.tipo}">${esc(tipos[b.tipo])}</span>${olho}</li>`;
    }).join("");

    const visiveis = this.estado.filter((x) => x.botoes.some((b) => !b.oculto));
    const previa = `<div class="bdm-mini">
        <div class="bdm-mini-col">${visiveis.map((x) => `<span class="${x === g ? "bdm-sel" : ""}" data-tooltip="${esc(L(x.titulo))}">${icone(x.icone)}</span>`).join("")}</div>
        <div class="bdm-mini-col">${g?.novo ? `<span data-tooltip="${esc(T("Ponteiro"))}">${icone("fa-solid fa-arrow-pointer")}</span>` : ""}${(g?.botoes ?? []).filter((b) => !b.oculto).map((b) => `<span data-tooltip="${esc(L(b.titulo))}">${icone(b.icone)}</span>`).join("")}</div>
      </div>`;

    return `<div class="bdm-raiz">
      <p class="bdm-dica">${icone("fa-solid fa-circle-info")} ${esc(T("Janela.Dica"))}</p>
      <div class="bdm-colunas">
        <section class="bdm-painel bdm-p-grupos"><h4>${esc(T("Janela.Grupos"))}</h4>
          <ol class="bdm-lista bdm-lista-grupos">${grupos}</ol>
          <button type="button" class="bdm-acao" data-acao="novo-grupo">${icone("fa-solid fa-plus")} ${esc(T("Grupo.Novo"))}</button>
        </section>
        <section class="bdm-painel bdm-p-botoes">${cab}
          <ol class="bdm-lista bdm-lista-botoes" data-grupo="${esc(g?.id)}">${botoes || `<li class="bdm-vazio">${esc(T("Grupo.Vazio"))}</li>`}</ol>
        </section>
        <section class="bdm-painel bdm-p-previa"><h4>${esc(T("Janela.ComoFica"))}</h4>${previa}</section>
      </div>
      <footer class="bdm-rodape">
        <button type="button" data-acao="restaurar">${icone("fa-solid fa-rotate-left")} ${esc(T("Janela.Restaurar"))}</button>
        <span class="bdm-espaco"></span>
        <button type="button" data-acao="fechar">${esc(T("Janela.Cancelar"))}</button>
        <button type="button" class="bdm-salvar" data-acao="salvar">${icone("fa-solid fa-floppy-disk")} ${esc(T("Janela.Salvar"))}</button>
      </footer>
    </div>`;
  }

  _replaceHTML(html, conteudo) {
    const lista = conteudo.querySelector(".bdm-lista-botoes");
    const rol = lista?.scrollTop ?? 0;
    conteudo.innerHTML = html;
    const nova = conteudo.querySelector(".bdm-lista-botoes");
    if (nova) nova.scrollTop = rol;
    this._ligar(conteudo);
  }

  /* ----- ações ----- */
  _ligar(raiz) {
    if (raiz.dataset.bdmLigado) return;      // a área da janela é a mesma a cada desenho: liga uma vez só
    raiz.dataset.bdmLigado = "1";
    raiz.addEventListener("click", (ev) => this._clique(ev));
    raiz.addEventListener("change", (ev) => {
      if (ev.target.dataset?.campo !== "titulo") return;
      const g = this.grupo; if (!g?.novo) return;
      g.titulo = ev.target.value.trim() || T("Grupo.NovoNome");
      this._mexeu(); this.render();
    });
    raiz.addEventListener("dragstart", (ev) => this._inicio(ev));
    raiz.addEventListener("dragover", (ev) => this._sobre(ev));
    raiz.addEventListener("drop", (ev) => this._soltar(ev));
    raiz.addEventListener("dragend", () => { this.arrastando = null; this._limparMarcas(raiz); });
  }

  _clique(ev) {
    const el = ev.target.closest("[data-acao], .bdm-grupo");
    if (!el) return;
    const acao = el.dataset.acao ?? "grupo";
    const g = this.grupo;
    switch (acao) {
      case "grupo": this.sel = el.dataset.grupo; return this.render();
      case "olho": {
        const b = g?.botoes.find((x) => x.chave === el.closest(".bdm-botao")?.dataset.chave);
        if (b) { b.oculto = !b.oculto; this._mexeu(); this.render(); }
        return;
      }
      case "icone": if (g?.novo) { g.icone = el.dataset.icone; this._mexeu(); this.render(); } return;
      case "novo-grupo": {
        const novo = { id: novoId(), titulo: T("Grupo.NovoNome"), icone: "fa-solid fa-dragon", novo: true, ordem: 1000, botoes: [] };
        const i = this.estado.indexOf(g);
        this.estado.splice(i < 0 ? this.estado.length : i + 1, 0, novo);
        this.sel = novo.id; this._mexeu(); return this.render();
      }
      case "apagar-grupo": {
        if (!g?.novo) return;
        for (const b of g.botoes) (this._origem(b) ?? this.estado[0]).botoes.push(b);   // voltam para o grupo de onde vieram
        const i = this.estado.indexOf(g);
        this.estado.splice(i, 1);
        this.sel = this.estado[Math.max(0, i - 1)]?.id ?? null; this._mexeu(); return this.render();
      }
      case "restaurar": {
        const retrato = JanelaBarra.fonte();
        this.estado = montarEstado(retrato, {});
        if (!this.estado.some((x) => x.id === this.sel)) this.sel = this.estado[0]?.id ?? null;
        this.padrao = true; return this.render();
      }
      case "fechar": return this.close();
      case "salvar": return this.salvar();
    }
  }

  async salvar() {
    const arranjo = this.padrao ? {} : arranjoDe(this.estado);
    await game.settings.set(MOD, "arranjo", arranjo);
    ui.notifications?.info(T("Janela.Salvo"));
  }

  /* ----- arrastar ----- */
  _inicio(ev) {
    const b = ev.target.closest?.(".bdm-botao");
    const g = ev.target.closest?.(".bdm-grupo");
    if (b) this.arrastando = { tipo: "botao", chave: b.dataset.chave };
    else if (g) this.arrastando = { tipo: "grupo", id: g.dataset.grupo };
    else return;
    ev.dataTransfer.effectAllowed = "move";
    ev.dataTransfer.setData(TIPO, JSON.stringify(this.arrastando));
    ev.dataTransfer.setData("text/plain", "");
  }

  /** Onde soltar: {acao, alvo, depois} ou null. */
  _destino(ev) {
    const a = this.arrastando;
    if (!a) return null;
    const li = ev.target.closest?.("li");
    if (a.tipo === "grupo") {
      const alvo = ev.target.closest?.(".bdm-grupo");
      if (!alvo || alvo.dataset.grupo === a.id) return null;
      return { acao: "ordem-grupo", el: alvo, depois: this._metade(ev, alvo) };
    }
    const b = this.grupo?.botoes.find((x) => x.chave === a.chave);
    if (!b) return null;
    const grupoEl = ev.target.closest?.(".bdm-grupo");
    if (grupoEl) {
      if (grupoEl.dataset.grupo === this.grupo.id) return null;
      if (b.tipo !== "botao" && grupoEl.dataset.grupo !== b.grupo) return { acao: "proibido", el: grupoEl };
      return { acao: "mudar-grupo", el: grupoEl };
    }
    if (ev.target.closest?.(".bdm-lista-botoes")) {
      if (li?.classList.contains("bdm-botao") && li.dataset.chave !== a.chave) return { acao: "ordem-botao", el: li, depois: this._metade(ev, li) };
      if (!li) return { acao: "fim-botao", el: null };
    }
    return null;
  }
  _metade(ev, el) { const r = el.getBoundingClientRect(); return ev.clientY > r.top + r.height / 2; }
  _limparMarcas(raiz) { (raiz ?? this.element)?.querySelectorAll(".bdm-antes, .bdm-depois, .bdm-alvo, .bdm-proibido").forEach((e) => e.classList.remove("bdm-antes", "bdm-depois", "bdm-alvo", "bdm-proibido")); }

  _sobre(ev) {
    const d = this._destino(ev);
    this._limparMarcas();
    if (!d) return;
    ev.preventDefault();
    if (d.acao === "proibido") { ev.dataTransfer.dropEffect = "none"; d.el.classList.add("bdm-proibido"); return; }
    ev.dataTransfer.dropEffect = "move";
    if (d.acao === "mudar-grupo") d.el.classList.add("bdm-alvo");
    else if (d.el) d.el.classList.add(d.depois ? "bdm-depois" : "bdm-antes");
  }

  _soltar(ev) {
    const d = this._destino(ev);
    const a = this.arrastando;
    this.arrastando = null;
    this._limparMarcas();
    if (!d || !a) return;
    ev.preventDefault();
    if (d.acao === "proibido") return ui.notifications?.warn(T("Botao.NaoMuda"));
    if (a.tipo === "grupo") {
      const g = this.estado.find((x) => x.id === a.id);
      const alvo = this.estado.find((x) => x.id === d.el.dataset.grupo);
      this.estado.splice(this.estado.indexOf(g), 1);
      this.estado.splice(this.estado.indexOf(alvo) + (d.depois ? 1 : 0), 0, g);
    } else {
      const lista = this.grupo.botoes;
      const b = lista.find((x) => x.chave === a.chave);
      if (d.acao === "mudar-grupo") {
        lista.splice(lista.indexOf(b), 1);
        this.estado.find((x) => x.id === d.el.dataset.grupo).botoes.push(b);
      } else if (d.acao === "fim-botao") {
        lista.splice(lista.indexOf(b), 1); lista.push(b);
      } else {
        const alvo = lista.find((x) => x.chave === d.el.dataset.chave);
        lista.splice(lista.indexOf(b), 1);
        lista.splice(lista.indexOf(alvo) + (d.depois ? 1 : 0), 0, b);
      }
    }
    this._mexeu();
    this.render();
  }
}
