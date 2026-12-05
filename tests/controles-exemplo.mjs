/* Controles da cena como o Foundry monta (grupos nativos do v13/v14) + os botões dos módulos do Daphenius,
 * do jeito que cada módulo registra hoje. Usado pelos testes e pela prévia. */
export function controlesExemplo({ gm = true } = {}) {
  const ft = (name, icon, order, extra = {}) => ({ name, title: `CONTROLS.${name}`, icon, order, ...extra });
  const c = {
    tokens: { name: "tokens", order: 1, title: "CONTROLS.GroupToken", icon: "fa-solid fa-user-large", activeTool: "select", onChange() {},
      tools: { select: ft("select", "fa-solid fa-expand", 1), target: ft("target", "fa-solid fa-bullseye", 2), ruler: ft("ruler", "fa-solid fa-ruler", 3),
        unconstrainedMovement: ft("unconstrainedMovement", "fa-solid fa-ghost", 4, { toggle: true, visible: gm }) } },
    templates: { name: "templates", order: 2, title: "CONTROLS.GroupMeasure", icon: "fa-solid fa-ruler-combined", activeTool: "circle",
      tools: { circle: ft("circle", "fa-regular fa-circle", 1), cone: ft("cone", "fa-solid fa-angle-left", 2), clear: ft("clear", "fa-solid fa-trash", 9, { button: true, visible: gm }) } },
    tiles: { name: "tiles", order: 3, title: "CONTROLS.GroupTile", icon: "fa-solid fa-cubes", activeTool: "select", visible: gm,
      tools: { select: ft("select", "fa-solid fa-expand", 1), tile: ft("tile", "fa-solid fa-cube", 2), browse: ft("browse", "fa-solid fa-folder", 3, { button: true }) } },
    drawings: { name: "drawings", order: 4, title: "CONTROLS.GroupDrawing", icon: "fa-solid fa-pencil", activeTool: "select",
      tools: { select: ft("select", "fa-solid fa-expand", 1), rect: ft("rect", "fa-solid fa-square", 2) } },
    walls: { name: "walls", order: 5, title: "CONTROLS.GroupWall", icon: "fa-solid fa-border-all", activeTool: "walls", visible: gm,
      tools: { select: ft("select", "fa-solid fa-expand", 1), walls: ft("walls", "fa-solid fa-bars", 2), doors: ft("doors", "fa-solid fa-door-open", 3), clone: ft("clone", "fa-regular fa-clone", 4, { button: true }) } },
    lighting: { name: "lighting", order: 6, title: "CONTROLS.GroupLighting", icon: "fa-regular fa-lightbulb", activeTool: "light", visible: gm,
      tools: { light: ft("light", "fa-solid fa-lightbulb", 1), day: ft("day", "fa-solid fa-sun", 2, { button: true }) } },
    sounds: { name: "sounds", order: 7, title: "CONTROLS.GroupSound", icon: "fa-solid fa-music", activeTool: "sound", visible: gm,
      tools: { sound: ft("sound", "fa-solid fa-volume-high", 1) } },
    regions: { name: "regions", order: 8, title: "CONTROLS.GroupRegion", icon: "fa-solid fa-vector-square", activeTool: "select", visible: gm,
      tools: { select: ft("select", "fa-solid fa-expand", 1), rectangle: ft("rectangle", "fa-solid fa-square", 2) } },
    notes: { name: "notes", order: 9, title: "CONTROLS.GroupNotes", icon: "fa-solid fa-bookmark", activeTool: "select",
      tools: { select: ft("select", "fa-solid fa-expand", 1), journal: ft("journal", "fa-solid fa-book-open", 2, { button: true }), toggle: ft("toggle", "fa-solid fa-map-pin", 3, { toggle: true }) } }
  };
  // Módulos do Daphenius, como registram hoje (todos no fim de Token)
  const tk = c.tokens.tools;
  tk["arvore-habilidades"] = { name: "arvore-habilidades", title: "Árvore da Mesa", icon: "fas fa-sitemap", button: true, visible: true, order: Object.keys(tk).length, onChange() {} };
  if (gm) tk["gazua-mesa"] = { name: "gazua-mesa", title: "Painel de fechaduras", icon: "fa-solid fa-key", button: true, visible: true, order: Object.keys(tk).length, onChange() {} };
  tk["investigacao-mesa"] = { name: "investigacao-mesa", title: "Investigação da Mesa", icon: "fa-solid fa-magnifying-glass", button: true, visible: true, order: Object.keys(tk).length, onChange() {} };
  if (gm) tk.epicRoll = { name: "epicRoll", title: "Dados em Cena", icon: "fa-solid fa-dice-d20", button: true, order: 99, onChange() {} };
  // Objetos Vivos: grupo próprio logo depois de Tiles
  if (gm) c["objetos-vivos"] = { name: "objetos-vivos", title: "Objetos Vivos", icon: "fa-solid fa-cube", layer: "tiles", visible: true, activeTool: "select", order: 3.5,
    tools: { select: ft("select", "fa-solid fa-hand-pointer", 1), biblioteca: ft("biblioteca", "fa-solid fa-shapes", 2, { button: true }) } };
  return c;
}

/** O que o Foundry faz depois do gancho (SceneControls#prepareControls): tira o invisível e grupos vazios. */
export function limparComoFoundry(controls, ativos = {}) {
  for (const [id, control] of Object.entries(controls)) {
    if (control.visible === false) { delete controls[id]; continue; }
    ativos[control.name] ||= control.activeTool;
    for (const [tid, tool] of Object.entries(control.tools)) if (tool.visible === false) delete control.tools[tid];
    if (!Object.keys(control.tools).length) delete controls[id];
  }
  return controls;
}
