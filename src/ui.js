import { USER_CONFIG } from "./tabletop.js";

const selecao_button = document.getElementById("selecao-button");
const parede_button = document.getElementById("parede-button");
const sombra_button = document.getElementById("sombra-button");
const token_button = document.getElementById("token-button");

// Inputs de parede
const corParedeInput = document.getElementById("cor-parede");
const espessuraParedeInput = document.getElementById("espessura-parede");

// Inputs de sombra
const corSombraInput = document.getElementById("cor-sombra");
const alphaSombraInput = document.getElementById("alpha-sombra");
const espessuraSombraInput = document.getElementById("espessura-sombra");

// Inputs de token
const nomeTokenInput = document.getElementById("nome-token");
const posXTokenInput = document.getElementById("posx-token");
const posYTokenInput = document.getElementById("posy-token");
const scaleXTokenInput = document.getElementById("scalex-token");
const scaleYTokenInput = document.getElementById("scaley-token");
const zIndexTokenInput = document.getElementById("zindex-token");
const imagemTokenInput = document.getElementById("imagem-token");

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

// Estado do objeto selecionado (para atualizar inputs)
let objetoSelecionado = null; // { tipo: 'parede'|'sombra'|'token', instancia: objeto }

// Função para esconder todos os inputs
function esconderTodosInputs() {
  document.querySelectorAll(".parede-toolbar").forEach(el => (el.style.display = "none"));
  document.querySelectorAll(".sombra-toolbar").forEach(el => (el.style.display = "none"));
  document.querySelectorAll(".token-toolbar").forEach(el => (el.style.display = "none"));
}

// Mostra os inputs baseado no tipo do elemento selecionado
export function atualizarInputsSelecao(objeto) {
  objetoSelecionado = objeto;
  esconderTodosInputs();

  if (!objeto) return;

  const tipo = objeto.tipo;
  const instancia = objeto.instancia;

  // Mostra os inputs do tipo selecionado
  if (tipo === "parede") {
    document.querySelectorAll(".parede-toolbar").forEach(el => (el.style.display = "flex"));
    corParedeInput.value = `#${instancia.cor.toString(16).padStart(6, "0")}`;
    espessuraParedeInput.value = instancia.espessura;
  } else if (tipo === "sombra") {
    document.querySelectorAll(".sombra-toolbar").forEach(el => (el.style.display = "flex"));
    corSombraInput.value = `#${instancia.cor.toString(16).padStart(6, "0")}`;
    alphaSombraInput.value = instancia.alpha;
    espessuraSombraInput.value = instancia.espessura;
  } else if (tipo === "token") {
    document.querySelectorAll(".token-toolbar").forEach(el => (el.style.display = "flex"));
    nomeTokenInput.value = instancia.nome || "";
    posXTokenInput.value = Math.round(instancia.elemento.position.x);
    posYTokenInput.value = Math.round(instancia.elemento.position.y);
    scaleXTokenInput.value = instancia.elemento.scale.x;
    scaleYTokenInput.value = instancia.elemento.scale.y;
    zIndexTokenInput.value = instancia.elemento.zIndex;
  }
}

// Inicializa os listeners dos inputs
export function inicializarInputsUI() {
  // ---------- Inputs de Parede ----------
  corParedeInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "parede") return;
    const cor = parseInt(corParedeInput.value.replace("#", ""), 16);
    objetoSelecionado.instancia.atualizar({ cor });
  });

  espessuraParedeInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "parede") return;
    const espessura = parseInt(espessuraParedeInput.value) || 0;
    objetoSelecionado.instancia.atualizar({ espessura });
  });

  // ---------- Inputs de Sombra ----------
  corSombraInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "sombra") return;
    const cor = parseInt(corSombraInput.value.replace("#", ""), 16);
    objetoSelecionado.instancia.atualizar({ cor });
  });

  alphaSombraInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "sombra") return;
    const alpha = parseFloat(alphaSombraInput.value) || 0;
    objetoSelecionado.instancia.atualizar({ alpha });
  });

  espessuraSombraInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "sombra") return;
    const espessura = parseInt(espessuraSombraInput.value) || 0;
    objetoSelecionado.instancia.atualizar({ espessura });
  });

  // ---------- Inputs de Token ----------
  nomeTokenInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "token") return;
    objetoSelecionado.instancia.atualizar({ nome: nomeTokenInput.value });
  });

  posXTokenInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "token") return;
    const x = parseInt(posXTokenInput.value) || 0;
    objetoSelecionado.instancia.elemento.position.set(x, objetoSelecionado.instancia.elemento.position.y);
  });

  posYTokenInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "token") return;
    const y = parseInt(posYTokenInput.value) || 0;
    objetoSelecionado.instancia.elemento.position.set(objetoSelecionado.instancia.elemento.position.x, y);
  });

  scaleXTokenInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "token") return;
    const sx = parseFloat(scaleXTokenInput.value) || 1;
    objetoSelecionado.instancia.elemento.scale.set(sx, objetoSelecionado.instancia.elemento.scale.y);
  });

  scaleYTokenInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "token") return;
    const sy = parseFloat(scaleYTokenInput.value) || 1;
    objetoSelecionado.instancia.elemento.scale.set(objetoSelecionado.instancia.elemento.scale.x, sy);
  });

  zIndexTokenInput.addEventListener("input", () => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "token") return;
    const z = parseInt(zIndexTokenInput.value) || 0;
    objetoSelecionado.instancia.elemento.zIndex = z;
    objetoSelecionado.instancia.atualizar({ zIndex: z });
  });

  // Upload de imagem para token
  imagemTokenInput.addEventListener("change", async (event) => {
    if (!objetoSelecionado || objetoSelecionado.tipo !== "token") return;

    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target.result;
      await objetoSelecionado.instancia.atualizarImagem(dataUrl);
      imagemTokenInput.value = ""; // reseta o input
    };
    reader.readAsDataURL(file);
  });
}

// ---------- Leitura das configurações atuais dos inputs ----------

export function obterConfigParede() {
  return {
    cor: parseInt(corParedeInput.value.replace("#", ""), 16) || 0xff0000,
    espessura: parseInt(espessuraParedeInput.value) || 32,
  };
}

export function obterConfigSombra() {
  return {
    cor: parseInt(corSombraInput.value.replace("#", ""), 16) || 0x333333,
    alpha: parseFloat(alphaSombraInput.value) || 0.6,
    espessura: parseInt(espessuraSombraInput.value) || 0,
  };
}

export function obterConfigToken() {
  const arquivo = imagemTokenInput.files[0];
  if (arquivo) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({
          nome: nomeTokenInput.value || "token",
          escala: {
            x: parseFloat(scaleXTokenInput.value) || 0.3,
            y: parseFloat(scaleYTokenInput.value) || 0.3,
          },
          imagem: e.target.result, // data URL
        });
      };
      reader.readAsDataURL(arquivo);
    });
  }
  return Promise.resolve({
    nome: nomeTokenInput.value || "token",
    escala: {
      x: parseFloat(scaleXTokenInput.value) || 0.3,
      y: parseFloat(scaleYTokenInput.value) || 0.3,
    },
    imagem: SPAWN_CONFIG.token.imagem,
  });
}

selecao_button.addEventListener("click", () => {
  USER_CONFIG.modoSelecao = true;
  USER_CONFIG.modoParede = false;
  USER_CONFIG.modoSombra = false;
  USER_CONFIG.modoToken = false;
  atualizarEstadosBotoes();
  // Ao clicar em seleção, deseleciona qualquer objeto
  objetoSelecionado = null;
  esconderTodosInputs();
});

parede_button.addEventListener("click", () => {
  USER_CONFIG.modoSelecao = false;
  USER_CONFIG.modoParede = true;
  USER_CONFIG.modoSombra = false;
  USER_CONFIG.modoToken = false;
  atualizarEstadosBotoes();
  // Mostra inputs da parede mesmo sem objeto selecionado (para spawn com essas config)
  esconderTodosInputs();
  document.querySelectorAll(".parede-toolbar").forEach(el => (el.style.display = "flex"));
});

sombra_button.addEventListener("click", () => {
  USER_CONFIG.modoSelecao = false;
  USER_CONFIG.modoParede = false;
  USER_CONFIG.modoSombra = true;
  USER_CONFIG.modoToken = false;
  atualizarEstadosBotoes();
  // Mostra inputs da sombra
  esconderTodosInputs();
  document.querySelectorAll(".sombra-toolbar").forEach(el => (el.style.display = "flex"));
});

token_button.addEventListener("click", () => {
  USER_CONFIG.modoSelecao = false;
  USER_CONFIG.modoParede = false;
  USER_CONFIG.modoSombra = false;
  USER_CONFIG.modoToken = true;
  atualizarEstadosBotoes();
  // Mostra inputs do token
  esconderTodosInputs();
  document.querySelectorAll(".token-toolbar").forEach(el => (el.style.display = "flex"));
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

  const modoAtivoLocal = ["selecao", "parede", "sombra", "token"].find((m) =>
    USER_CONFIG[`modo${m.charAt(0).toUpperCase()}${m.slice(1)}`]
  );

  if (mapaModo[modoAtivoLocal]) {
    mapaModo[modoAtivoLocal].classList.add("ativo");
  }
}

atualizarEstadosBotoes();
