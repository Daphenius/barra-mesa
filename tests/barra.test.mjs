/* Testes do núcleo da Barra da Mesa (sem Foundry). */
import assert from "node:assert/strict";
import { PONTEIRO, aplicar, arranjoDe, catalogar, montarEstado } from "../scripts/nucleo.js";
import { controlesExemplo, limparComoFoundry } from "./controles-exemplo.mjs";

let ok = 0;
const teste = (nome, fn) => { fn(); ok++; console.log(`  ✓ ${nome}`); };
const ordem = (tools) => Object.values(tools).filter((t) => t.visible !== false).sort((a, b) => a.order - b.order).map((t) => t.name);
const ordemGrupos = (c) => Object.values(c).filter((g) => g.visible !== false).sort((a, b) => a.order - b.order).map((g) => g.name);

teste("sem arranjo nada muda", () => {
  const a = controlesExemplo(), b = controlesExemplo();
  aplicar(a, {});
  assert.deepEqual(JSON.stringify(a), JSON.stringify(b));
});

teste("catálogo traz grupos na ordem e os botões dos módulos com o tipo", () => {
  const cat = catalogar(controlesExemplo());
  assert.deepEqual(cat.map((g) => g.nome).slice(0, 4), ["tokens", "templates", "tiles", "objetos-vivos"]);
  const tk = cat[0].ferramentas;
  assert.equal(tk.find((f) => f.nome === "gazua-mesa").tipo, "botao");
  assert.equal(tk.find((f) => f.nome === "select").tipo, "ferramenta");
  assert.equal(tk.find((f) => f.nome === "unconstrainedMovement").tipo, "alterna");
  assert.equal(tk.find((f) => f.nome === "epicRoll").chave, "tokens.epicRoll");
});

// arranjo feito pela janela: Gazua em Paredes, Investigação em Anotações, grupo "Mesa" com Árvore e Dados, Notas antes de Paredes
const arranjoJanela = () => {
  const e = montarEstado(catalogar(controlesExemplo()), {});
  const g = (id) => e.find((x) => x.id === id);
  const tirar = (gid, chave) => { const l = g(gid).botoes; return l.splice(l.findIndex((b) => b.chave === chave), 1)[0]; };
  g("walls").botoes.push(tirar("tokens", "tokens.gazua-mesa"));
  g("notes").botoes.unshift(tirar("tokens", "tokens.investigacao-mesa"));
  const mesa = { id: "barra-mesa-abc", titulo: "Mesa", icone: "fa-solid fa-dragon", novo: true, botoes: [tirar("tokens", "tokens.epicRoll"), tirar("tokens", "tokens.arvore-habilidades")] };
  e.splice(1, 0, mesa);
  g("tokens").botoes.unshift(tirar("tokens", "tokens.ruler"));
  g("lighting").botoes.find((b) => b.chave === "lighting.day").oculto = true;
  const notas = e.splice(e.indexOf(g("notes")), 1)[0];
  e.splice(e.indexOf(g("walls")), 0, notas);
  return arranjoDe(e);
};

teste("Mestre: botões mudam de grupo, grupo novo aparece e a ordem vale", () => {
  const c = aplicar(controlesExemplo(), arranjoJanela());
  limparComoFoundry(c);
  assert.deepEqual(ordem(c.tokens.tools), ["ruler", "select", "target", "unconstrainedMovement"]);
  assert.deepEqual(ordem(c.walls.tools), ["select", "walls", "doors", "clone", "gazua-mesa"]);
  assert.deepEqual(ordem(c.notes.tools), ["investigacao-mesa", "select", "journal", "toggle"]);
  assert.deepEqual(ordem(c["barra-mesa-abc"].tools), [PONTEIRO, "epicRoll", "arvore-habilidades"]);
  assert.equal(c["barra-mesa-abc"].activeTool, PONTEIRO);
  assert.deepEqual(ordemGrupos(c).slice(0, 2), ["tokens", "barra-mesa-abc"]);
  assert.ok(ordemGrupos(c).indexOf("notes") < ordemGrupos(c).indexOf("walls"));
  assert.equal(c.lighting.tools.day, undefined);   // escondido
  assert.equal(typeof c.walls.tools["gazua-mesa"].onChange, "function");
});

teste("jogador: só o que ele tem; grupo novo fica com o que sobrou para ele", () => {
  const c = limparComoFoundry(aplicar(controlesExemplo({ gm: false }), arranjoJanela()));
  assert.deepEqual(Object.keys(c).sort(), ["barra-mesa-abc", "drawings", "notes", "templates", "tokens"]);
  assert.deepEqual(ordem(c["barra-mesa-abc"].tools), [PONTEIRO, "arvore-habilidades"]);
  assert.deepEqual(ordem(c.notes.tools), ["investigacao-mesa", "select", "journal", "toggle"]);
});

teste("grupo novo sem nenhum botão do usuário não aparece", () => {
  const a = { grupos: [], novos: { "barra-mesa-x": { titulo: "GM", icone: "fa-solid fa-crown" } }, ferramentas: { "barra-mesa-x": ["tokens.gazua-mesa"] }, ocultos: [] };
  const gm = limparComoFoundry(aplicar(controlesExemplo(), a));
  assert.ok(gm["barra-mesa-x"]);
  const jog = limparComoFoundry(aplicar(controlesExemplo({ gm: false }), a));
  assert.equal(jog["barra-mesa-x"], undefined);
});

teste("ferramenta comum não muda de grupo, mesmo se o arranjo pedir", () => {
  const c = aplicar(controlesExemplo(), { ferramentas: { walls: ["tokens.target", "walls.select"] } });
  assert.ok(c.tokens.tools.target);
  assert.equal(c.walls.tools.target, undefined);
});

teste("nome repetido no destino ganha o grupo de origem no nome", () => {
  const c = aplicar(controlesExemplo(), { ferramentas: { walls: ["tiles.browse"] } });
  const ctrl = controlesExemplo();
  ctrl.walls.tools.day = { name: "day", icon: "x", order: 9, button: true };
  aplicar(ctrl, { ferramentas: { walls: ["lighting.day"] } });
  assert.ok(ctrl.walls.tools["lighting-day"]);
  assert.equal(ctrl.walls.tools["lighting-day"].name, "lighting-day");
  assert.ok(c.walls.tools.browse);
});

teste("módulo instalado depois: botão novo vai para o fim do grupo dele", () => {
  const arr = arranjoJanela();
  const c = controlesExemplo();
  c.tokens.tools.novo = { name: "novo", title: "Novo", icon: "fa-solid fa-star", order: 0, button: true };
  limparComoFoundry(aplicar(c, arr));
  assert.equal(ordem(c.tokens.tools).at(-1), "novo");
});

teste("módulo desligado: chave sem botão é ignorada", () => {
  const c = controlesExemplo();
  delete c.tokens.tools["gazua-mesa"];
  assert.doesNotThrow(() => limparComoFoundry(aplicar(c, arranjoJanela())));
  assert.equal(c.walls.tools["gazua-mesa"], undefined);
});

teste("a janela reabre com o que foi salvo (ida e volta)", () => {
  const arr = arranjoJanela();
  const e = montarEstado(catalogar(controlesExemplo()), arr);
  assert.deepEqual(arranjoDe(e), arr);
  const mesa = e.find((g) => g.id === "barra-mesa-abc");
  assert.equal(mesa.titulo, "Mesa");
  assert.deepEqual(mesa.botoes.map((b) => b.nome), ["epicRoll", "arvore-habilidades"]);
});

/* O SceneControls do Foundry (v13) com a troca de grupo: confere que ir e voltar do grupo novo não quebra. */
teste("trocar para o grupo novo e voltar não chama botão nem quebra", () => {
  const c = limparComoFoundry(aplicar(controlesExemplo(), arranjoJanela()));
  const ativos = {}; for (const g of Object.values(c)) ativos[g.name] ||= g.activeTool;
  let atual = "tokens", chamados = [];
  for (const t of Object.values(c).flatMap((g) => Object.values(g.tools))) { const f = t.onChange; t.onChange = (...a) => { chamados.push(t.name); f?.(...a); }; }
  const trocar = (control) => {
    let tool = ativos[control];
    if (!(tool in c[control].tools)) tool = ativos[control];
    const anterior = c[atual].tools[ativos[atual]];
    const mudouGrupo = control !== atual ? control : null;
    const mudouTool = mudouGrupo ? tool : null;
    if (mudouTool) anterior.onChange?.({}, false);       // o Foundry chama onChange da ferramenta anterior: precisa existir
    atual = control; ativos[control] = tool;
    if (mudouTool) c[control].tools[tool].onChange?.({}, true);
  };
  trocar("barra-mesa-abc"); trocar("tokens"); trocar("barra-mesa-abc"); trocar("walls");
  assert.ok(!chamados.includes("epicRoll") && !chamados.includes("arvore-habilidades"));
});

console.log(`\n${ok} testes passaram.`);
