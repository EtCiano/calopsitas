import { Graphics } from "pixi.js";

export const TABLETOP_CONFIG = {
  backgroundColor: 0x000000,
  gridCellSize: 64,
  gridColor: 0x888888,
  gridAlpha: 0.8,
  gridWidth: 2,
  gridSize: 5056,
  snap: 0.5,
};

export const USER_CONFIG = {
  modoSelecao: true,
  modoParede: false,
  modoSombra: false,
  modoToken: false
}

export function arredondar_grid(num) {
  const step = TABLETOP_CONFIG.gridCellSize * TABLETOP_CONFIG.snap;
  return Math.round(num / step) * step;
}

export function createTabletop(app) {
  const { backgroundColor, gridCellSize, gridColor, gridAlpha, gridWidth, gridSize } = TABLETOP_CONFIG;

  app.renderer.background.color = backgroundColor;

  app.stage.sortableChildren = true;

  const grid = new Graphics();
  grid.zIndex = -1000;

  grid.position.set(
    arredondar_grid(app.screen.width / 2),
    arredondar_grid(app.screen.height / 2)
  );

  function redraw() {
    grid.clear();
    grid.beginFill(gridColor, gridAlpha);

    for (let x = -gridSize; x <= gridSize; x += gridCellSize) {
      grid.drawRect(x - gridWidth / 2, -gridSize, gridWidth, gridSize * 2);
    }

    for (let y = -gridSize; y <= gridSize; y += gridCellSize) {
      grid.drawRect(-gridSize, y - gridWidth / 2, gridSize * 2, gridWidth);
    }

    grid.endFill();
  }

  redraw();

  app.ticker.add(redraw);
  app.stage.addChild(grid);

  return grid;
}
