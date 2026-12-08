import { Application, Assets, Sprite } from "pixi.js";

import { installCameraControls } from "./cameraControls.js";
import { TABLETOP_CONFIG, createTabletop, arredondar_grid } from "./tabletop.js";
import { Token } from "./tableElements.js";

export const app = new Application();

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
