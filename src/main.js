import { Application, Assets, Sprite, Point, Polygon } from "pixi.js";

import { installCameraControls } from "./cameraControls.js";
import { TABLETOP_CONFIG, createTabletop, arredondar_grid } from "./tabletop.js";
import { Token, Parede } from "./tableElements.js";

export const app = new Application();
globalThis.__PIXI_APP__ = app;

await app.init({
  background: TABLETOP_CONFIG.backgroundColor,
  resizeTo: window,
  antialias: true,
});
document.getElementById("pixi-container").appendChild(app.canvas);

installCameraControls(app, {
  minZoom: 0.2,
  maxZoom: 6,
  zoomSpeed: 0.001,
  dragButton: -1,
});

createTabletop(app);

// apartir daqui pra baixo, tudo é inutil

const tokenExemplo = new Token(
  {
    x: arredondar_grid(app.screen.width / 2),
    y: arredondar_grid(app.screen.height / 2),
  },
  "solaire",
  { x: 0.3, y: 0.3 },
  "https://cdn.pfps.gg/pfps/8601-solaire-pfp.png",
  1
);
await tokenExemplo.criar_elemento(app.stage);

// Cria a parede
const parede = new Parede(0xff0000, 32);
await parede.criar_elemento(app.stage);

// Listener de clique na tela para adicionar um novo ponto à parede (polígono aberto)
app.canvas.addEventListener("pointerdown", async (event) => {
  // Ignora se o clique foi em um token ou se está arrastando um token
  if (event.target && event.target.isToken) return;
  if (app.tokenIsDragging) return;

  const rect = app.canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  // Converte coordenadas de tela para coordenadas do mundo (stage),
  // considerando zoom (scale) e pan (position) da câmera.
  const scale = app.stage.scale.x || 1;
  const offsetX = app.stage.position.x || 0;
  const offsetY = app.stage.position.y || 0;

  const worldX = (x - offsetX) / scale;
  const worldY = (y - offsetY) / scale;

  // Aplica snap ao grid
  const snapX = arredondar_grid(worldX);
  const snapY = arredondar_grid(worldY);

  parede.adicionar_ponto(snapX, snapY);
  console.log("Ponto adicionado à parede:", snapX, snapY);
});

// const texture = await Assets.load("assets/bunny.png");

const bunnyCount = 16;
const bunnySquare = Math.floor(Math.sqrt(bunnyCount));
const spacing = TABLETOP_CONFIG.gridCellSize * 2;

const bunnys = [];

for (let i = 0; i < bunnyCount; i++) {
  

  const col = i % bunnySquare;
  const row = Math.floor(i / bunnySquare);

  const offset = Math.floor(bunnySquare / 2);
  const bunny = new Token(
    {
      x: arredondar_grid(app.screen.width / 2 + (col - offset) * spacing),
      y: arredondar_grid(app.screen.height / 2 + (row - offset) * spacing)
    },
    `coelho #${i}`,
    {x: 0.1, y: 0.1},
    "https://mir-s3-cdn-cf.behance.net/project_modules/hd_webp/c4d0b1228802773.6859a1762ffd1.jpg"
  );
  await bunny.criar_elemento()
  
  bunnys.push(bunny);
}

app.renderer.on("resize", (width, height) => {
  bunnys.forEach((bunny, i) => {
    const col = i % bunnySquare;
    const row = Math.floor(i / bunnySquare);
    const offset = Math.floor(bunnySquare / 2);
    bunny.position.set(
      arredondar_grid(width / 2 + (col - offset) * spacing),
      arredondar_grid(height / 2 + (row - offset) * spacing)
    );
  });
});

app.ticker.add((time) => {
  bunnys.forEach((bunny) => {
    bunny.elemento.rotation += 0.1 * time.deltaTime;
  });
  if (tokenExemplo.isDragging) {
    tokenExemplo.elemento.rotation -= 0.1 * time.deltaTime;
  }
});
