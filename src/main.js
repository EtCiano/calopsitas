import { Application, Assets, Sprite } from "pixi.js";

import { installCameraControls } from "./cameraControls.js";
import { TABLETOP_CONFIG, USER_CONFIG, createTabletop, arredondar_grid } from "./tabletop.js";
import { Token, Parede, Sombra } from "./tableElements.js";
import { atualizarEstadosBotoes } from "./buttons.js";

export const app = new Application();
globalThis.__PIXI_APP__ = app;

(async () => {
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
    dragButton: 1, // só o botão do meio mexe a câmera
  });

  createTabletop(app);

  /* fluxo de trabalho:
  [x] fazer as classes
  [ ] fazer a UI
  [ ] fazer o QOL
  [ ] fazer a mecanica de save (local ou banco de dados) 
  [ ] fazer a conexão entre os players (web socket)
  */

  // Instâncias globais
  let paredeInstancia = null;
  let sombraInstancia = null;
  let tokenExemplo = null;

  // Posição do menu de contexto no mundo (stage)
  let contextMenuWorldX = 0;
  let contextMenuWorldY = 0;

  // Objeto selecionado via clique direito em existente
  let objetoSelecionado = null;

  // Flag: quando true, o próximo clique esquerdo no modo parede cria uma NOVA instância
  let novoSpawnParede = false;
  let novoSpawnSombra = false;

  // Inicializa as instâncias
  paredeInstancia = new Parede(0xff0000, 32);
  await paredeInstancia.criar_elemento(app.stage);

  sombraInstancia = new Sombra(0x333333, 0.6);
  await sombraInstancia.criar_elemento(app.stage);

  // Cria o token de exemplo inicial
  tokenExemplo = new Token(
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

  // ---------- Menu de contexto ----------
  const contextMenu = document.getElementById("context-menu");

  const itemNovaParede = contextMenu.querySelector("[data-action='nova-parede']");
  const itemNovaSombra = contextMenu.querySelector("[data-action='nova-sombra']");
  const itemFecharPath = contextMenu.querySelector("[data-action='fechar-path']");
  const itemExcluir = contextMenu.querySelector("[data-action='excluir-elemento']");
  const separadores = contextMenu.querySelectorAll(".context-menu-separator");
  const itemSeparadorEspecifico = separadores.length > 1 ? separadores[1] : null;

  // Mostra o menu de contexto no clique direito
  app.canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();

    const rect = app.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const scale = app.stage.scale.x || 1;
    const offsetX = app.stage.position.x || 0;
    const offsetY = app.stage.position.y || 0;

    contextMenuWorldX = (x - offsetX) / scale;
    contextMenuWorldY = (y - offsetY) / scale;

    contextMenu.style.left = `${event.clientX}px`;
    contextMenu.style.top = `${event.clientY}px`;

    const temObjeto = !!objetoSelecionado;
    const ehParede = objetoSelecionado && objetoSelecionado.tipo === "parede";
    const ehSombra = objetoSelecionado && objetoSelecionado.tipo === "sombra";
    const ehToken = objetoSelecionado && objetoSelecionado.tipo === "token";

    itemNovaParede.style.display = temObjeto && ehParede ? "block" : "none";
    itemNovaSombra.style.display = temObjeto && ehSombra ? "block" : "none";
    itemFecharPath.style.display = temObjeto && ehParede ? "block" : "none";
    itemExcluir.style.display = temObjeto ? "block" : "none";
    itemSeparadorEspecifico.style.display = temObjeto ? "block" : "none";

    contextMenu.style.display = "block";
  });

  // Esconde o menu ao clicar fora dele
  document.addEventListener("pointerdown", (event) => {
    if (!contextMenu.contains(event.target)) {
      contextMenu.style.display = "none";
    }
  });

  // Ações dos itens do menu de contexto
  const menuItems = contextMenu.querySelectorAll(".context-menu-item");
  for (const item of menuItems) {
    item.addEventListener("click", async (event) => {
      event.stopPropagation();
      const action = item.dataset.action;
      const snapX = arredondar_grid(contextMenuWorldX);
      const snapY = arredondar_grid(contextMenuWorldY);

      contextMenu.style.display = "none";

      switch (action) {
        case "spawn-token": {
          const novoToken = new Token(
            { x: snapX, y: snapY },
            `token #${Date.now()}`,
            { x: 0.3, y: 0.3 },
            "https://cdn.pfps.gg/pfps/8601-solaire-pfp.png",
            1
          );
          await novoToken.criar_elemento(app.stage);
          console.log("Token criado em:", snapX, snapY);
          break;
        }
        case "spawn-parede": {
          if (!paredeInstancia) {
            const novaParede = new Parede(0xff0000, 32);
            await novaParede.criar_elemento(app.stage);
            paredeInstancia = novaParede;
          }
          paredeInstancia.adicionar_pontos({ x: snapX, y: snapY });
          break;
        }
        case "spawn-sombra": {
          if (!sombraInstancia) {
            const novaSombra = new Sombra(0x333333, 0.6);
            await novaSombra.criar_elemento(app.stage);
            sombraInstancia = novaSombra;
          }
          sombraInstancia.adicionar_pontos({ x: snapX, y: snapY });
          break;
        }
        case "nova-parede": {
          if (!objetoSelecionado || objetoSelecionado.tipo !== "parede") break;
          novoSpawnParede = true;
          objetoSelecionado = null;
          USER_CONFIG.modoParede = true;
          USER_CONFIG.modoSombra = false;
          USER_CONFIG.modoToken = false;
          USER_CONFIG.modoSelecao = false;
          atualizarEstadosBotoes();
          break;
        }
        case "nova-sombra": {
          if (!objetoSelecionado || objetoSelecionado.tipo !== "sombra") break;
          novoSpawnSombra = true;
          objetoSelecionado = null;
          USER_CONFIG.modoSombra = true;
          USER_CONFIG.modoParede = false;
          USER_CONFIG.modoToken = false;
          USER_CONFIG.modoSelecao = false;
          atualizarEstadosBotoes();
          break;
        }
        case "fechar-path": {
          if (!USER_CONFIG.modoParede) break;
          if (objetoSelecionado && objetoSelecionado.tipo === "parede") {
            objetoSelecionado.instancia.fecharPath();
            objetoSelecionado = null;
            novoSpawnParede = true;
          }
          break;
        }
        case "excluir-elemento": {
          if (objetoSelecionado) {
            const { instancia, tipo } = objetoSelecionado;
            if (instancia.elemento && instancia.elemento.parent) {
              instancia.elemento.parent.removeChild(instancia.elemento);
            }
            if (tipo === "parede" && paredeInstancia === instancia) {
              paredeInstancia = null;
            }
            if (tipo === "sombra" && sombraInstancia === instancia) {
              sombraInstancia = null;
            }
            objetoSelecionado = null;
            novoSpawnParede = false;
            novoSpawnSombra = false;
          }
          break;
        }
        case "limpar": {
          objetoSelecionado = null;
          novoSpawnParede = false;
          novoSpawnSombra = false;
          break;
        }
      }
    });
  }

  // Callbacks para quando clica direito em uma parede ou sombra existente
  app.onParedeClicada = (parede) => {
    objetoSelecionado = { tipo: "parede", instancia: parede };
  };

  app.onSombraClicada = (sombra) => {
    objetoSelecionado = { tipo: "sombra", instancia: sombra };
  };

  app.onTokenClicada = (token) => {
    objetoSelecionado = { tipo: "token", instancia: token };
  };

  // Listener de clique esquerdo na tela
  app.canvas.addEventListener("pointerdown", async (event) => {
    if (event.target && event.target.isToken) return;
    if (app.tokenIsDragging) return;

    const rect = app.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const scale = app.stage.scale.x || 1;
    const offsetX = app.stage.position.x || 0;
    const offsetY = app.stage.position.y || 0;

    const worldX = (x - offsetX) / scale;
    const worldY = (y - offsetY) / scale;

    const snapX = arredondar_grid(worldX);
    const snapY = arredondar_grid(worldY);

    if (event.button === 0) {
      if (USER_CONFIG.modoParede) {
        if (novoSpawnParede || !paredeInstancia) {
          const novaParede = new Parede(0xff0000, 32);
          await novaParede.criar_elemento(app.stage);
          paredeInstancia = novaParede;
          novoSpawnParede = false;
        }
        if (paredeInstancia) {
          paredeInstancia.adicionar_pontos({ x: snapX, y: snapY });
        }
      } else if (USER_CONFIG.modoSombra) {
        if (novoSpawnSombra || !sombraInstancia) {
          const novaSombra = new Sombra(0x333333, 0.6);
          await novaSombra.criar_elemento(app.stage);
          sombraInstancia = novaSombra;
          novoSpawnSombra = false;
        }
        if (sombraInstancia) {
          sombraInstancia.adicionar_pontos({ x: snapX, y: snapY });
        }
      } else if (USER_CONFIG.modoToken) {
        const novoToken = new Token(
          { x: snapX, y: snapY },
          `token #${Date.now()}`,
          { x: 0.3, y: 0.3 },
          "https://cdn.pfps.gg/pfps/8601-solaire-pfp.png",
          1
        );
        await novoToken.criar_elemento(app.stage);
      }
    }
  });
})();
