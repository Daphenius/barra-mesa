/* Fotografa a prévia (tools/previa.html) e testa arrastar no navegador de verdade (Playwright).
 * Uso: node tools/fotografar.mjs <pasta-de-saida> [escala] [caminho-do-fontawesome] */
import { readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const raiz = resolve(new URL("..", import.meta.url).pathname);
const [saida = "/tmp/bdm", escala = "1", fa = "/home/user/fa/node_modules/@fortawesome/fontawesome-free"] = process.argv.slice(2);
const tipos = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".ttf": "font/ttf" };
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: Number(escala) });
const erros = [];
pg.on("pageerror", (e) => erros.push(String(e)));
pg.on("console", (m) => { if (m.type() === "error") erros.push(m.text()); });
await pg.route("http://previa.local/**", async (rota) => {
  const cam = new URL(rota.request().url()).pathname;
  const arquivo = cam.startsWith("/fa/") ? join(fa, cam.slice(4)) : join(raiz, cam);
  try { await rota.fulfill({ body: await readFile(arquivo), contentType: tipos[extname(arquivo)] ?? "application/octet-stream" }); }
  catch { await rota.fulfill({ status: 404, body: "" }); }
});
const abrir = async (qs) => { await pg.goto(`http://previa.local/tools/previa.html?${qs}`); await pg.waitForSelector("body[data-pronto]"); await pg.waitForTimeout(250); };
const r = {};

// 1) como chega hoje: tudo em Token
await abrir("");
await pg.screenshot({ path: `${saida}/janela-padrao.png` });

// 2) arrastar de verdade: Gazua para Paredes, ordem dentro do grupo, novo grupo, esconder, salvar
await pg.locator('.bdm-botao[data-chave="tokens.gazua-mesa"]').dragTo(pg.locator('.bdm-grupo[data-grupo="walls"]'));
r.gazuaEmParedes = await pg.evaluate(() => __j.estado.find((g) => g.id === "walls").botoes.some((b) => b.chave === "tokens.gazua-mesa"));
await pg.locator('.bdm-botao[data-chave="tokens.target"]').dragTo(pg.locator('.bdm-grupo[data-grupo="notes"]'));
r.ferramentaFicou = await pg.evaluate(() => [__j.estado.find((g) => g.id === "tokens").botoes.some((b) => b.chave === "tokens.target"), window.__aviso ?? null]);
const epic = pg.locator('.bdm-botao[data-chave="tokens.epicRoll"]');
await epic.dragTo(pg.locator('.bdm-botao[data-chave="tokens.select"]'), { targetPosition: { x: 40, y: 3 } });
r.ordemToken = await pg.evaluate(() => __j.estado.find((g) => g.id === "tokens").botoes.map((b) => b.nome));
await pg.locator('[data-acao="novo-grupo"]').click();
await pg.locator('[data-campo="titulo"]').fill("Mesa");
await pg.locator('[data-campo="titulo"]').dispatchEvent("change");
await pg.locator('[data-acao="icone"][data-icone="fa-solid fa-dice-d20"]').click();
await pg.locator('.bdm-grupo[data-grupo="tokens"]').click();
await pg.locator('.bdm-botao[data-chave="tokens.arvore-habilidades"]').dragTo(pg.locator(".bdm-grupo.bdm-novo"));
await pg.locator('.bdm-botao[data-chave="tokens.investigacao-mesa"]').dragTo(pg.locator(".bdm-grupo.bdm-novo"));
await pg.locator(".bdm-grupo.bdm-novo").dragTo(pg.locator('.bdm-grupo[data-grupo="templates"]'), { targetPosition: { x: 40, y: 3 } });
r.ordemGrupos = await pg.evaluate(() => __j.estado.map((g) => g.titulo).slice(0, 3));
await pg.locator(".bdm-grupo.bdm-novo").click();
await pg.screenshot({ path: `${saida}/janela-grupo-novo.png` });
await pg.locator('[data-acao="salvar"]').click();
await pg.waitForTimeout(150);
r.salvo = await pg.evaluate(() => window.__salvo);
await pg.screenshot({ path: `${saida}/barra-depois-de-salvar.png` });
await pg.locator('.bdm-grupo[data-grupo="tokens"]').click();
await pg.locator('.bdm-botao[data-chave="tokens.unconstrainedMovement"] [data-acao="olho"]').click();
r.oculto = await pg.evaluate(() => __j.estado.find((g) => g.id === "tokens").botoes.find((b) => b.nome === "unconstrainedMovement").oculto);

// 3) arranjo de exemplo, Paredes aberto e as barras antes/depois
await abrir("arranjo=exemplo&grupo=walls&barra=walls");
await pg.screenshot({ path: `${saida}/janela-paredes.png` });
await abrir("arranjo=exemplo&grupo=barra-mesa-mesa&barra=barra-mesa-mesa");
await pg.screenshot({ path: `${saida}/janela-mesa.png` });
await abrir("arranjo=exemplo&idioma=en&grupo=notes&barra=notes");
await pg.screenshot({ path: `${saida}/janela-en.png` });

await b.close();
console.log(JSON.stringify(r, null, 1));
if (erros.length) { console.error("ERROS:", erros); process.exit(1); }
