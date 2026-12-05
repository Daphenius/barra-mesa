/* Barra da Mesa — entrada do módulo.
 * Configuração do mundo "arranjo" (o Mestre organiza, todos veem igual), menu nativo nas
 * configurações do módulo e o gancho getSceneControlButtons, registrado por último. */
import { MOD, aplicar, catalogar, vazio } from "./nucleo.js";
import { JanelaBarra } from "./janela.js";

let retrato = null;   // grupos e botões como chegaram, antes de reorganizar (para a janela)

function organizar(controles) {
  try {
    retrato = catalogar(controles);
    aplicar(controles, game.settings.get(MOD, "arranjo"));
  } catch (err) {
    console.error(`${MOD} | não deu para reorganizar a barra; ela fica como o Foundry montou`, err);
  }
}

/** Monta a barra de novo (o Foundry só chama o gancho quando a barra é montada do zero). */
export function remontar() {
  if (ui.controls?.rendered) ui.controls.render({ reset: true });
}
export const pegarRetrato = () => retrato;

JanelaBarra.fonte = () => retrato;
JanelaBarra.remontar = remontar;

Hooks.once("init", () => {
  game.settings.register(MOD, "arranjo", {
    scope: "world", config: false, type: Object, default: {},
    onChange: () => remontar()
  });
  game.settings.registerMenu(MOD, "organizar", {
    name: "BARRAMESA.Menu.Nome", label: "BARRAMESA.Menu.Botao", hint: "BARRAMESA.Menu.Dica",
    icon: "fa-solid fa-table-columns", type: JanelaBarra, restricted: true
  });
});

// Depois que todos os módulos registraram os ganchos deles: o nosso roda por último.
Hooks.once("setup", () => Hooks.on("getSceneControlButtons", organizar));

Hooks.once("ready", () => {
  // algum módulo pode ter registrado o gancho dele depois do nosso: passa o nosso para o fim e remonta
  Hooks.off("getSceneControlButtons", organizar);
  Hooks.on("getSceneControlButtons", organizar);
  if (!vazio(game.settings.get(MOD, "arranjo"))) remontar();
  game.modules.get(MOD).api = { abrir: () => JanelaBarra.abrir(), remontar, retrato: () => retrato };
});
