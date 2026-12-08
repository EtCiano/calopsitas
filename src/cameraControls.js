/**
 * cameraControls.js
 *
 * Adiciona interação de "câmera" ao canvas de um app PixiJS:
 *  - Roda do mouse (wheel): aproxima ou afasta a visão (zoom) em torno do cursor.
 *  - Arrastar com o botão do mouse: move ("pane") a câmera pelo stage.
 *
 * Tudo isso é feito transformando o app.stage (escala + posição), então afeta
 * todo o conteúdo adicionado ao stage (sprites, View3D, etc.), funcionando como
 * uma câmera 2D sobreposta à cena.
 *
 * Uso no main.js:
 *   import { installCameraControls } from "./cameraControls.js";
 *   ...
 *   installCameraControls(app, { minZoom: 0.2, maxZoom: 6 });
 */

export function installCameraControls(app, options = {}) {
  const {
    minZoom = 0.2,        // Zoom mínimo permitido
    maxZoom = 6,          // Zoom máximo permitido
    zoomSpeed = 0.001,    // Sensibilidade do zoom pela roda (quanto maior, mais rápido)
    dragButton = -1,      // Botão que arrasta: 0=esquerdo, 1=meio(roda), 2=direito, -1=qualquer
  } = options;

  const canvas = app.canvas;
  const stage = app.stage;

  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  // Flag para bloquear o arrasto da câmera quando outro elemento (ex: token) está sendo arrastado
  let blockCameraDrag = false;

  // Permite definir o bloqueio de fora (ex: quando um token começa a ser arrastado)
  app.setCameraDragBlock = (blocked) => {
    blockCameraDrag = !!blocked;
  };

  const setCursor = (cursor) => {
    canvas.style.cursor = cursor;
  };

  const getMousePos = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  // ---------- Zoom com a roda do mouse ----------
  const onWheel = (event) => {
    // Impede a página de rolar enquanto o cursor está sobre o canvas
    event.preventDefault();
    event.stopPropagation();

    const { x: mouseX, y: mouseY } = getMousePos(event);

    // deltaY > 0 = roda para baixo (afasta/zoom out); deltaY < 0 = aproxima (zoom in)
    // deltaMode: 0 = pixels, 1 = linhas, 2 = páginas
    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 40;   // linhas -> aproxima de pixels
    if (event.deltaMode === 2) delta *= 400;  // páginas -> aproxima de pixels

    const factor = 1 - delta * zoomSpeed;

    const nextScale = Math.min(
      Math.max(stage.scale.x * factor, minZoom),
      maxZoom
    );
    const scaleRatio = nextScale / stage.scale.x;

    // Aplica o novo nível de zoom
    stage.scale.set(nextScale, nextScale);

    // Reposiciona o stage para que o zoom aconteça em torno do cursor do mouse
    stage.position.x = mouseX - (mouseX - stage.position.x) * scaleRatio;
    stage.position.y = mouseY - (mouseY - stage.position.y) * scaleRatio;
  };

  canvas.addEventListener("wheel", onWheel, { passive: false });

  // ---------- Arrastar para mover a câmera ----------
  const onPointerDown = (event) => {
    if (dragButton !== -1 && event.button !== dragButton) return;
    if (isDragging) return;

    isDragging = true;
    const pos = getMousePos(event);
    lastX = pos.x;
    lastY = pos.y;

    setCursor("grabbing");
    canvas.style.userSelect = "none";
    canvas.style.touchAction = "none";
  };

  const onPointerMove = (event) => {
    if (!isDragging || blockCameraDrag) return;

    const pos = getMousePos(event);
    const dx = pos.x - lastX;
    const dy = pos.y - lastY;

    // Move o stage (câmera) acompanhando o mouse 1:1 na tela
    stage.position.x += dx;
    stage.position.y += dy;

    lastX = pos.x;
    lastY = pos.y;
  };

  const onPointerUp = () => {
    if (!isDragging) return;
    isDragging = false;
    setCursor("");
    canvas.style.userSelect = "";
    canvas.style.touchAction = "";
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerUp);

  // Retorna uma função de limpeza para remover todos os listeners
  return () => {
    canvas.removeEventListener("wheel", onWheel);
    canvas.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    canvas.removeEventListener("pointerleave", onPointerUp);
    setCursor("");
    canvas.style.userSelect = "";
    canvas.style.touchAction = "";
  };
}
