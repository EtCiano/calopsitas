import { app } from "./main.js";
import { arredondar_grid } from "./tabletop.js";
import { Sprite, Assets, Graphics } from "pixi.js";

export class Token {
  elemento;

  constructor(pos, nome, scale, imagem, zIndex = 0) {
    this.pos = pos;
    this.nome = nome;
    this.scale = scale;
    this.imagemPath = imagem; // guarda o caminho, não a promise
    this.texture = null; // será preenchido após carregar
    this.isDragging = false;
    this.zIndex = zIndex;
  }

  async criar_elemento(elemento_pai = null) {
    this.texture = await Assets.load(this.imagemPath);

    this.elemento = new Sprite(this.texture);
    this.elemento.name = this.nome;
    this.elemento.anchor.set(0.5);
    this.elemento.eventMode = "static"; // habilita eventos de ponteiro
    this.elemento.cursor = "grab";
    this.elemento.zIndex = this.zIndex;

    this.elemento.position.set(this.pos.x, this.pos.y);
    this.elemento.scale.set(this.scale.x, this.scale.y);

    const target = elemento_pai ?? app.stage;
    target.addChild(this.elemento);

    this.elemento.isToken = true;

    const onPointerDown = (event) => {
      event.stopImmediatePropagation();
      event.preventDefault();

      // Avisa que um elemento foi clicado (para o canvas não processar esse clique)
      app._elementoClicadoAgora = true;

      // Clique direito no token: seleciona para ações do menu
      if (event.button === 2) {
        if (typeof app.onTokenClicada === "function") {
          app.onTokenClicada(this);
        }
        return; // não inicia arrasto com botão direito
      }

      // Clique esquerdo: pode ser clique simples (selecionar) ou arrasto (mover)
      this.isDragging = true;
      this.elemento.cursor = "grabbing";

      if (typeof app.setCameraDragBlock === "function") {
        app.setCameraDragBlock(true);
      }

      app.tokenIsDragging = true;

      const rect = app.canvas.getBoundingClientRect();
      this._dragStartX = event.clientX - rect.left;
      this._dragStartY = event.clientY - rect.top;
      this._startPosX = this.elemento.x;
      this._startPosY = this.elemento.y;
    };

    this.elemento.on("pointerdown", onPointerDown);

    // Listeners globais para arrasto do token (adicionados uma única vez)
    window.addEventListener("pointermove", (moveEvent) => {
      if (!this.isDragging) return;

      const rect = app.canvas.getBoundingClientRect();
      const x = moveEvent.clientX - rect.left;
      const y = moveEvent.clientY - rect.top;

      const dx = Math.abs(x - this._dragStartX);
      const dy = Math.abs(y - this._dragStartY);

      // Se moveu mais que 3 pixels, é arrasto real
      if (dx > 3 || dy > 3) {
        this._justClicked = false;

        const scale = app.stage.scale.x || 1;

        // Deslocamento de tela dividido pelo scale = deslocamento no mundo.
        // O pan da câmera (stage.position) não entra aqui porque estamos
        // calculando um delta entre duas posições de tela, não uma posição absoluta.
        let worldX = this._startPosX + (x - this._dragStartX) / scale;
        let worldY = this._startPosY + (y - this._dragStartY) / scale;

        worldX = arredondar_grid(worldX);
        worldY = arredondar_grid(worldY);

        this.elemento.position.set(worldX, worldY);
      } else {
        this._justClicked = true;
      }
    });

    window.addEventListener("pointerup", () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.elemento.cursor = "grab";

      if (typeof app.setCameraDragBlock === "function") {
        app.setCameraDragBlock(false);
      }

      app.tokenIsDragging = false;

      // Sempre seleciona o token ao terminar (clique simples ou arrasto)
      if (typeof app.onTokenClicada === "function") {
        app.onTokenClicada(this);
      }

      this._justClicked = false;
    });

    window.addEventListener("pointercancel", () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.elemento.cursor = "grab";

      if (typeof app.setCameraDragBlock === "function") {
        app.setCameraDragBlock(false);
      }

      app.tokenIsDragging = false;
      this._justClicked = false;
    });
  }

  // Atualiza propriedades do token dinamicamente
  atualizar(props) {
    if (props.cor !== undefined) {
      this.elemento.tint = props.cor;
    }
    if (props.escala !== undefined) {
      this.elemento.scale.set(props.escala.x, props.escala.y);
    }
    if (props.zIndex !== undefined) {
      this.elemento.zIndex = props.zIndex;
    }
    if (props.nome !== undefined) {
      this.nome = props.nome;
      this.elemento.name = props.nome;
    }
  }

  // Atualiza a imagem do token
  async atualizarImagem(caminhoImagem) {
    this.imagemPath = caminhoImagem;
    this.texture = await Assets.load(caminhoImagem);
    this.elemento.texture = this.texture;
  }
}

export class Parede {
  elemento;
  pontos = [];
  constructor(cor, espessura) {
    this.cor = cor;
    this.espessura = espessura;
  }

  adicionar_pontos(...pontosNovos) {
    this.pontos.push(...pontosNovos);
    this.redesenhar();
  }

  async criar_elemento(elemento_pai = null) {
    this.elemento = new Graphics();
    this.elemento.eventMode = "static";
    this.elemento.cursor = "crosshair";
    this.elemento.name = `parede`;

    const target = elemento_pai ?? app.stage;
    target.addChild(this.elemento);

    if (this.pontos.length >= 1) {
      this.redesenhar();
    }

    // Clique esquerdo na parede: seleciona para edição
    this.elemento.on("pointerdown", (event) => {
      event.stopImmediatePropagation();
      event.preventDefault();

      // Avisa que um elemento foi clicado (para o canvas não processar esse clique)
      app._elementoClicadoAgora = true;

      if (event.button === 2) {
        if (typeof app.onParedeClicada === "function") {
          app.onParedeClicada(this);
        }
        return;
      }

      // Clique esquerdo: seleciona
      if (typeof app.onParedeClicada === "function") {
        app.onParedeClicada(this);
      }
    });

    return this.elemento;
  }

  // Atualiza propriedades da parede dinamicamente
  atualizar(props) {
    if (props.cor !== undefined) {
      this.cor = props.cor;
    }
    if (props.espessura !== undefined) {
      this.espessura = props.espessura;
    }
    this.redesenhar();
  }

  // Fecha o polígono adicionando o primeiro ponto ao final
  fecharPath() {
    if (this.pontos.length < 2) return;
    const primeiro = this.pontos[0];
    this.pontos.push({ x: primeiro.x, y: primeiro.y });
    this.redesenhar();
  }

  redesenhar() {
    if (!this.elemento) return;

    this.elemento.clear();

    this.elemento.moveTo(this.pontos[0].x, this.pontos[0].y);

    for (let i = 1; i < this.pontos.length; i += 1) {
      this.elemento.lineTo(this.pontos[i].x, this.pontos[i].y);
    }

    this.elemento.stroke({ width: this.espessura, color: this.cor, alpha: 1 });
  }
}

export class Sombra {
  elemento;
  pontos = [];
  constructor(cor = 0x333333, alpha = 1, espessura = 0) {
    this.cor = cor;
    this.alpha = alpha;
    this.espessura = espessura;
  }

  adicionar_pontos(...pontosNovos) {
    this.pontos.push(...pontosNovos);
    this.redesenhar();
  }

  async criar_elemento(elemento_pai = null) {
    this.elemento = new Graphics();
    this.elemento.eventMode = "static";
    this.elemento.cursor = "crosshair";
    this.elemento.name = `sombra`;
    this.elemento.zIndex = 1000;

    const target = elemento_pai ?? app.stage;
    target.addChild(this.elemento);

    if (this.pontos.length >= 2) {
      this.redesenhar();
    }

    // Clique esquerdo na sombra: seleciona para edição
    this.elemento.on("pointerdown", (event) => {
      event.stopImmediatePropagation();
      event.preventDefault();

      // Avisa que um elemento foi clicado (para o canvas não processar esse clique)
      app._elementoClicadoAgora = true;

      if (event.button === 2) {
        if (typeof app.onSombraClicada === "function") {
          app.onSombraClicada(this);
        }
        return;
      }

      // Clique esquerdo: seleciona
      if (typeof app.onSombraClicada === "function") {
        app.onSombraClicada(this);
      }
    });

    return this.elemento;
  }

  // Atualiza propriedades da sombra dinamicamente
  atualizar(props) {
    if (props.cor !== undefined) {
      this.cor = props.cor;
    }
    if (props.alpha !== undefined) {
      this.alpha = props.alpha;
    }
    if (props.espessura !== undefined) {
      this.espessura = props.espessura;
    }
    this.redesenhar();
  }

  // Fecha o polígono (garante que está fechado)
  fecharPath() {
    if (this.pontos.length < 2) return;
    this.redesenhar();
  }

  redesenhar() {
    if (!this.elemento) return;

    this.elemento.clear();

    if (this.pontos.length < 2) return;

    // Usa beginFill/endFill para preenchimento sólido (PixiJS v8)
    this.elemento.beginFill(this.cor, this.alpha);

    this.elemento.moveTo(this.pontos[0].x, this.pontos[0].y);

    for (let i = 1; i < this.pontos.length; i += 1) {
      this.elemento.lineTo(this.pontos[i].x, this.pontos[i].y);
    }
    this.elemento.closePath();

    this.elemento.endFill();
  }
}
