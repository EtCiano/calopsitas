import { Application } from "pixi.js";

import { installCameraControls } from "./cameraControls.js";
import { TABLETOP_CONFIG, USER_CONFIG, createTabletop, arredondar_grid } from "./tabletop.js";
import { Token, Parede, Sombra } from "./tableElements.js";
import {
  atualizarEstadosBotoes,
  atualizarInputsSelecao,
  inicializarInputsUI,
  obterConfigParede,
  obterConfigSombra,
  obterConfigToken,
} from "./ui.js";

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
  [x] fazer a UI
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
  let objetoSelecionado = null; // { tipo: 'parede'|'sombra'|'token', instancia: Parede|Sombra|Token }

  // Flag: quando true, o próximo clique esquerdo no modo parede cria uma NOVA instância
  let novoSpawnParede = false;
  let novoSpawnSombra = false;

  // Inicializa os inputs da UI
  inicializarInputsUI();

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
    event.preventDefault(); // impede o menu nativo do navegador

    const rect = app.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Converte coordenadas de tela para coordenadas do mundo (stage)
    const scale = app.stage.scale.x || 1;
    const offsetX = app.stage.position.x || 0;
    const offsetY = app.stage.position.y || 0;

    contextMenuWorldX = (x - offsetX) / scale;
    contextMenuWorldY = (y - offsetY) / scale;

    // Posiciona o menu na tela (coordenadas de tela, não do mundo)
    contextMenu.style.left = `${event.clientX}px`;
    contextMenu.style.top = `${event.clientY}px`;

    // Mostra/esconde itens específicos baseado se há objeto selecionado
    const temObjeto = !!objetoSelecionado;
    const ehParede = objetoSelecionado && objetoSelecionado.tipo === "parede";
    const ehSombra = objetoSelecionado && objetoSelecionado.tipo === "sombra";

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
            `${SPAWN_CONFIG.token.nome} #${Date.now()}`,
            SPAWN_CONFIG.token.escala,
            SPAWN_CONFIG.token.imagem,
            1
          );
          await novoToken.criar_elemento(app.stage);
          console.log("Token criado em:", snapX, snapY);
          break;
        }
        case "spawn-parede": {
          if (!paredeInstancia) {
            const config = await obterConfigParede();
            const novaParede = new Parede(config.cor, config.espessura);
            await novaParede.criar_elemento(app.stage);
            paredeInstancia = novaParede;
          }
          paredeInstancia.adicionar_pontos({ x: snapX, y: snapY });
          console.log("Ponto adicionado à parede:", snapX, snapY);
          objetoSelecionado = { tipo: "parede", instancia: paredeInstancia };
          atualizarInputsSelecao(objetoSelecionado);
          break;
        }
        case "spawn-sombra": {
          if (!sombraInstancia) {
            const config = await obterConfigSombra();
            const novaSombra = new Sombra(config.cor, config.alpha, config.espessura);
            await novaSombra.criar_elemento(app.stage);
            sombraInstancia = novaSombra;
          }
          sombraInstancia.adicionar_pontos({ x: snapX, y: snapY });
          console.log("Ponto adicionado à sombra:", snapX, snapY);
          objetoSelecionado = { tipo: "sombra", instancia: sombraInstancia };
          atualizarInputsSelecao(objetoSelecionado);
          break;
        }
        case "nova-parede": {
          if (!objetoSelecionado || objetoSelecionado.tipo !== "parede") break;
          novoSpawnParede = true;
          objetoSelecionado = null;
          atualizarInputsSelecao(null);
          USER_CONFIG.modoParede = true;
          USER_CONFIG.modoSombra = false;
          USER_CONFIG.modoToken = false;
          USER_CONFIG.modoSelecao = false;
          atualizarEstadosBotoes();
          console.log("Próximo clique criará uma nova parede.");
          break;
        }
        case "nova-sombra": {
          if (!objetoSelecionado || objetoSelecionado.tipo !== "sombra") break;
          novoSpawnSombra = true;
          objetoSelecionado = null;
          atualizarInputsSelecao(null);
          USER_CONFIG.modoSombra = true;
          USER_CONFIG.modoParede = false;
          USER_CONFIG.modoToken = false;
          USER_CONFIG.modoSelecao = false;
          atualizarEstadosBotoes();
          console.log("Próximo clique criará uma nova sombra.");
          break;
        }
        case "fechar-path": {
          if (!USER_CONFIG.modoParede) {
            console.log("Fechar Polígono só funciona no modo Parede.");
            break;
          }
          if (objetoSelecionado && objetoSelecionado.tipo === "parede") {
            objetoSelecionado.instancia.fecharPath();
            console.log("Polígono da parede fechado.");
            objetoSelecionado = null;
            atualizarInputsSelecao(null);
            // Após fechar, prepara para nova parede no próximo clique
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
            console.log("Elemento excluído");
          }
          break;
        }
        case "limpar": {
          objetoSelecionado = null;
          novoSpawnParede = false;
          novoSpawnSombra = false;
          console.log("Seleção limpa");
          break;
        }
        default:
          console.log("Ação desconhecida:", action);
      }
    });
  }

  // Callbacks para quando clica direito em uma parede ou sombra existente
  app.onParedeClicada = (parede) => {
    objetoSelecionado = { tipo: "parede", instancia: parede };
    atualizarInputsSelecao(objetoSelecionado);
    console.log("Parede selecionada. Use o menu para criar nova, fechar ou excluir.");
  };

  app.onSombraClicada = (sombra) => {
    objetoSelecionado = { tipo: "sombra", instancia: sombra };
    atualizarInputsSelecao(objetoSelecionado);
    console.log("Sombra selecionada.");
  };

  app.onTokenClicada = (token) => {
    objetoSelecionado = { tipo: "token", instancia: token };
    atualizarInputsSelecao(objetoSelecionado);
    console.log("Token selecionado.");
  };

  // Listener de clique esquerdo na tela (coloca conforme o modo ativo)
  app.canvas.addEventListener("pointerdown", async (event) => {
    // Se clicou em um elemento (parede/sombra/token), o handler do próprio
    // elemento já tratou a seleção; não processa criação/seleção aqui.
    if (app._elementoClicadoAgora) {
      app._elementoClicadoAgora = false;
      return;
    }

    // Ignora se está arrastando um token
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

    // Botão esquerdo (0) = coloca conforme o modo ativo
    if (event.button === 0) {
      if (USER_CONFIG.modoSelecao) {
        // No modo seleção, clicar em vazio deseleciona tudo.
        // Clicar em um elemento é tratado pelos handlers dos próprios
        // elementos (onParedeClicada / onSombraClicada / onTokenClicada),
        // que chamam stopImmediatePropagation para não chegar até aqui.
        objetoSelecionado = null;
        atualizarInputsSelecao(null);
        return;
      }

      if (USER_CONFIG.modoParede) {
        // Se pediu para criar nova parede, cria a instância primeiro
        if (novoSpawnParede || !paredeInstancia) {
          const config = obterConfigParede();
          const novaParede = new Parede(config.cor, config.espessura);
          await novaParede.criar_elemento(app.stage);
          paredeInstancia = novaParede;
          novoSpawnParede = false;
        }
        if (paredeInstancia) {
          paredeInstancia.adicionar_pontos({ x: snapX, y: snapY });
          console.log("Ponto adicionado à parede:", snapX, snapY);
          // Sincroniza inputs com o elemento atual
          objetoSelecionado = { tipo: "parede", instancia: paredeInstancia };
          atualizarInputsSelecao(objetoSelecionado);
        } else {
          console.error("Nenhuma instância de parede disponível.");
        }
      } else if (USER_CONFIG.modoSombra) {
        // Se pediu para criar nova sombra, cria a instância primeiro
        if (novoSpawnSombra || !sombraInstancia) {
          const config = obterConfigSombra();
          const novaSombra = new Sombra(config.cor, config.alpha, config.espessura);
          await novaSombra.criar_elemento(app.stage);
          sombraInstancia = novaSombra;
          novoSpawnSombra = false;
        }
        if (sombraInstancia) {
          sombraInstancia.adicionar_pontos({ x: snapX, y: snapY });
          console.log("Ponto adicionado à sombra:", snapX, snapY);
          // Sincroniza inputs com o elemento atual
          objetoSelecionado = { tipo: "sombra", instancia: sombraInstancia };
          atualizarInputsSelecao(objetoSelecionado);
        } else {
          console.error("Nenhuma instância de sombra disponível.");
        }
      } else if (USER_CONFIG.modoToken) {
        const config = await obterConfigToken();
        const novoToken = new Token(
          { x: snapX, y: snapY },
          config.nome,
          config.escala,
          config.imagem,
          1
        );
        await novoToken.criar_elemento(app.stage);
        console.log("Token criado em:", snapX, snapY);
      }
    }

    // Botão direito (2) = não faz nada por aqui (usa o menu de contexto)
    // Botão do meio (1) = mexe a câmera (tratado pelo cameraControls)
  });
})();
