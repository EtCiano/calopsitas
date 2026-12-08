import { USER_CONFIG } from "./tabletop.js";

const selecao_button = document.getElementById("selecao-button");
const parede_button = document.getElementById("parede-button");
const sombra_button = document.getElementById("sombra-button");
const token_button = document.getElementById("token-button");

const toolbar_dir = document.getElementById("ui-toolbar-dir");

// Configurações de spawn para o menu de contexto
export const SPAWN_CONFIG = {
  token: {
    imagem: "https://cdn.pfps.gg/pfps/8601-solaire-pfp.png",
    escala: { x: 0.3, y: 0.3 },
    nome: "token",
  },
  parede: {
    cor: 0xff0000,
    espessura: 32,
  },
  sombra: {
    cor: 0x333333,
    alpha: 0.6,
    espessura: 0,
  },
};

// Estado ativo dos botões de modo
let modoAtivo = "selecao";

selecao_button.addEventListener("click", (e) => {
  USER_CONFIG.modoSelecao = true;
  USER_CONFIG.modoParede = false;
  USER_CONFIG.modoSombra = false;
  USER_CONFIG.modoToken = false;
  modoAtivo = "selecao";
  atualizarEstadosBotoes();
});

parede_button.addEventListener("click", (e) => {
  USER_CONFIG.modoSelecao = false;
  USER_CONFIG.modoParede = true;
  USER_CONFIG.modoSombra = false;
  USER_CONFIG.modoToken = false;
  modoAtivo = "parede";
  atualizarEstadosBotoes();
});

sombra_button.addEventListener("click", (e) => {
  USER_CONFIG.modoSelecao = false;
  USER_CONFIG.modoParede = false;
  USER_CONFIG.modoSombra = true;
  USER_CONFIG.modoToken = false;
  modoAtivo = "sombra";
  atualizarEstadosBotoes();
});

token_button.addEventListener("click", (e) => {
  USER_CONFIG.modoSelecao = false;
  USER_CONFIG.modoParede = false;
  USER_CONFIG.modoSombra = false;
  USER_CONFIG.modoToken = true;
  modoAtivo = "token";
  atualizarEstadosBotoes();
});

export function atualizarEstadosBotoes() {
  [selecao_button, parede_button, sombra_button, token_button].forEach(
    (btn) => {
      btn.classList.remove("ativo");
    }
  );

  const mapaModo = {
    selecao: selecao_button,
    parede: parede_button,
    sombra: sombra_button,
    token: token_button,
  };
  if (mapaModo[modoAtivo]) {
    mapaModo[modoAtivo].classList.add("ativo");
  }
}

atualizarEstadosBotoes();
