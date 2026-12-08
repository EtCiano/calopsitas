/**
 * tabletop.js
 *
 * Configurações do tabletop e criação do quadriculado como um elemento
 * Graphics dentro do app.stage do PixiJS. Como faz parte do stage, o grid
 * acompanha naturalmente o zoom e o movimento da câmera.
 */

import { Graphics } from "pixi.js";

export const TABLETOP_CONFIG = {
  backgroundColor: 0x000000, // preto
  gridCellSize: 64,          // tamanho de cada célula em pixels
  gridColor: 0x888888,       // cor das linhas do grid (cinza)
  gridAlpha: 0.8,            // transparência das linhas (0 a 1)
  gridWidth: 2,              // espessura das linhas em pixels
  gridSize: 5056,            // metade da área total (79 * 64, múltiplo de gridCellSize)
  snap: 0.5,                   // fator de snap: 1 = célula inteira, 0.5 = metade, 0.25 = quarto, etc.
};

/**
 * Arredonda um número para o múltiplo mais próximo de (gridCellSize * snap).
 * Útil para alinhar objetos às linhas do grid com granularidade ajustável.
 * snap: 1 = célula inteira, 0.5 = metade da célula, 0.25 = quarto, etc.
 */
export function arredondar_grid(num) {
  const step = TABLETOP_CONFIG.gridCellSize * TABLETOP_CONFIG.snap;
  return Math.round(num / step) * step;
}

/**
 * Cria o tabletop: define o fundo preto e desenha um quadriculado centralizado
 * no app.stage, cobrindo uma área fixa grande (-gridSize a +gridSize).
 *
 * Retorna o objeto Graphics do grid.
 */
export function createTabletop(app) {
  const { backgroundColor, gridCellSize, gridColor, gridAlpha, gridWidth, gridSize } = TABLETOP_CONFIG;

  // Fundo preto do renderer
  app.renderer.background.color = backgroundColor;

  // Permite ordenação por zIndex no stage
  app.stage.sortableChildren = true;

  const grid = new Graphics();
  grid.zIndex = -1000; // fica atrás de tudo

  // Centraliza o grid na tela, alinhado ao grid (múltiplo de gridCellSize)
  grid.position.set(
    arredondar_grid(app.screen.width / 2),
    arredondar_grid(app.screen.height / 2)
  );

  function redraw() {
    grid.clear();
    grid.beginFill(gridColor, gridAlpha);

    // Desenha linhas de -gridSize a +gridSize, independente do tamanho da tela
    // Como o grid é filho do stage, quando o stage faz zoom, o grid escala junto

    // Linhas verticais (retângulos finos de largura gridWidth)
    for (let x = -gridSize; x <= gridSize; x += gridCellSize) {
      grid.drawRect(x - gridWidth / 2, -gridSize, gridWidth, gridSize * 2);
    }

    // Linhas horizontais (retângulos finos de altura gridWidth)
    for (let y = -gridSize; y <= gridSize; y += gridCellSize) {
      grid.drawRect(-gridSize, y - gridWidth / 2, gridSize * 2, gridWidth);
    }

    grid.endFill();
  }

  // Desenha imediatamente
  redraw();

  // Redesenha a cada frame (para cobrir redimensionamento de janela)
  app.ticker.add(redraw);

  // Adiciona ao stage
  app.stage.addChild(grid);

  return grid;
}
