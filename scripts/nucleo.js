/* Barra da Mesa — núcleo: lê e reorganiza os controles da cena.
 * Tudo aqui roda dentro do gancho nativo getSceneControlButtons: o Foundry monta os grupos
 * (Token, Paredes, Luzes...) e cada módulo põe os seus botões; por último a Barra da Mesa
 * muda só a ordem, o grupo e a visibilidade (order, tools, visible), que é o que o Foundry lê.
 * Nada mexe no HTML da barra. Este arquivo não usa o Foundry diretamente, para poder ser testado. */

export const MOD = "barra-mesa";
/** Ferramenta de base de um grupo novo: o Foundry precisa de uma ferramenta comum ativa em cada grupo. */
export const PONTEIRO = "barra-mesa-ponteiro";
export const PREFIXO_GRUPO = "barra-mesa-";

export const vazio = (a) => !a || (!a.grupos?.length && !Object.keys(a.novos ?? {}).length && !Object.keys(a.ferramentas ?? {}).length && !a.ocultos?.length);

/** Tipo do botão: "botao" resolve no clique (pode mudar de grupo), "alterna" liga/desliga, "ferramenta" é do grupo. */
export function tipoDe(t) {
  if (t?.toggle) return "alterna";
  if (t?.button) return "botao";
  return "ferramenta";
}
export const podeMover = (t) => tipoDe(t) === "botao";
export const podeOcultar = (t) => tipoDe(t) !== "ferramenta";

/** Retrato dos grupos e botões como chegaram (antes de reorganizar). Chave do botão: "grupo.nome" de origem. */
export function catalogar(controles) {
  return Object.values(controles ?? {}).filter((c) => c && !c.name?.startsWith(PREFIXO_GRUPO)).map((c) => ({
    nome: c.name,
    titulo: c.title ?? c.name,
    icone: c.icon ?? "fa-solid fa-circle",
    ordem: Number(c.order) || 0,
    ferramentas: Object.entries(c.tools ?? {}).map(([n, t]) => ({
      chave: `${c.name}.${n}`, nome: n, grupo: c.name,
      titulo: t.title ?? n, icone: t.icon ?? "fa-solid fa-circle",
      ordem: Number(t.order) || 0, tipo: tipoDe(t), soJogadores: t.visible === false
    })).sort((a, b) => a.ordem - b.ordem)
  })).sort((a, b) => a.ordem - b.ordem);
}

function grupoNovo(id, g) {
  return {
    name: id, title: g.titulo || "Grupo", icon: g.icone || "fa-solid fa-star", order: 1000, visible: true,
    activeTool: PONTEIRO,
    tools: { [PONTEIRO]: { name: PONTEIRO, title: "BARRAMESA.Ponteiro", icon: "fa-solid fa-arrow-pointer", order: 0, visible: true } },
    onChange: () => {}
  };
}

/** Reorganiza os controles (o objeto do gancho) conforme o arranjo salvo. Muda o próprio objeto. */
export function aplicar(controles, arranjo) {
  if (!controles || vazio(arranjo)) return controles;

  // 1) grupos novos
  for (const [id, g] of Object.entries(arranjo.novos ?? {})) {
    if (!id.startsWith(PREFIXO_GRUPO) || controles[id]) continue;
    controles[id] = grupoNovo(id, g);
  }

  // 2) onde estava cada botão (pela chave de origem)
  const onde = new Map();
  for (const [g, c] of Object.entries(controles)) for (const n of Object.keys(c?.tools ?? {})) onde.set(`${g}.${n}`, { g, n });

  // 3) mover e ordenar
  for (const [destino, lista] of Object.entries(arranjo.ferramentas ?? {})) {
    const alvo = controles[destino];
    if (!alvo?.tools || !Array.isArray(lista)) continue;
    const tocados = new Set();
    let pos = 1;
    for (const chave of lista) {
      const o = onde.get(chave);
      if (!o) continue;                                   // módulo desligado ou botão que não existe para este usuário
      const t = controles[o.g]?.tools?.[o.n];
      if (!t) continue;
      if (o.g !== destino) {
        if (!podeMover(t)) continue;                      // ferramentas e liga/desliga ficam no grupo delas
        delete controles[o.g].tools[o.n];
        let nome = o.n;
        if (alvo.tools[nome]) nome = `${o.g}-${o.n}`;     // mesmo nome já usado no grupo de destino
        t.name = nome;
        alvo.tools[nome] = t;
        o.g = destino; o.n = nome;
      }
      t.order = pos++;
      tocados.add(t);
    }
    // botões que o arranjo não conhece (módulo instalado depois) ficam no fim, na ordem deles
    for (const t of Object.values(alvo.tools)) if (!tocados.has(t) && t.name !== PONTEIRO) t.order = 1000 + (Number(t.order) || 0);
  }

  // 4) esconder
  for (const chave of arranjo.ocultos ?? []) {
    const o = onde.get(chave);
    const t = o && controles[o.g]?.tools?.[o.n];
    if (t && podeOcultar(t)) t.visible = false;
  }

  // 5) ordem dos grupos
  if (arranjo.grupos?.length) {
    const ordem = new Map(arranjo.grupos.map((g, i) => [g, i + 1]));
    for (const c of Object.values(controles)) if (c) c.order = ordem.get(c.name) ?? 1000 + (Number(c.order) || 0);
  }

  // 6) grupo novo sem nenhum botão para este usuário não aparece
  for (const [id, c] of Object.entries(controles)) {
    if (!id.startsWith(PREFIXO_GRUPO)) continue;
    const reais = Object.values(c.tools ?? {}).filter((t) => t.name !== PONTEIRO && t.visible !== false);
    if (!reais.length) c.visible = false;
  }
  return controles;
}

/** Estado da janela: grupos na ordem e, em cada um, os botões na ordem, a partir do retrato e do arranjo. */
export function montarEstado(catalogo, arranjo = {}) {
  const porChave = new Map();
  const grupos = new Map();
  for (const c of catalogo ?? []) {
    grupos.set(c.nome, { id: c.nome, titulo: c.titulo, icone: c.icone, novo: false, ordem: c.ordem, botoes: [] });
    for (const f of c.ferramentas) porChave.set(f.chave, f);
  }
  for (const [id, g] of Object.entries(arranjo.novos ?? {})) grupos.set(id, { id, titulo: g.titulo, icone: g.icone, novo: true, ordem: 1000, botoes: [] });

  const ocultos = new Set(arranjo.ocultos ?? []);
  const colocado = new Set();
  const ferr = arranjo.ferramentas ?? {};
  for (const [g, lista] of Object.entries(ferr)) {
    const grupo = grupos.get(g);
    if (!grupo || !Array.isArray(lista)) continue;
    for (const chave of lista) {
      const f = porChave.get(chave);
      if (!f || colocado.has(chave)) continue;
      if (f.grupo !== g && f.tipo !== "botao") continue;
      grupo.botoes.push({ ...f, oculto: ocultos.has(chave) });
      colocado.add(chave);
    }
  }
  // o que não está no arranjo fica no grupo de origem, depois dos já arrumados
  for (const c of catalogo ?? []) for (const f of c.ferramentas) {
    if (colocado.has(f.chave)) continue;
    grupos.get(c.nome).botoes.push({ ...f, oculto: ocultos.has(f.chave) });
  }

  const ordem = arranjo.grupos ?? [];
  const lista = [...grupos.values()];
  const pos = (g) => { const i = ordem.indexOf(g.id); return i < 0 ? 1000 + g.ordem : i; };
  lista.sort((a, b) => pos(a) - pos(b));
  return lista;
}

/** Do estado da janela para o arranjo que vai para a configuração do mundo. */
export function arranjoDe(estado) {
  const a = { grupos: [], novos: {}, ferramentas: {}, ocultos: [] };
  for (const g of estado) {
    a.grupos.push(g.id);
    if (g.novo) a.novos[g.id] = { titulo: g.titulo, icone: g.icone };
    a.ferramentas[g.id] = g.botoes.map((b) => b.chave);
    for (const b of g.botoes) if (b.oculto) a.ocultos.push(b.chave);
  }
  return a;
}
