import { app } from "./main.js";
import { arredondar_grid } from "./tabletop.js";
import { Point, Sprite, Assets, Polygon, Graphics } from "pixi.js";

export class Token {
  elemento;

  constructor(pos, nome, scale, imagem, zIndex = 0) {
    this.pos = pos;
    this.nome = nome;
    this.scale = scale;
    this.imagemPath = imagem; // guarda o caminho, não a promise
    this.texture = null; // será preenchido após carregar
    this.isDragging = false;
    this.zIndex = zIndex; // ordem de renderização na árvore do PixiJS

    console.log("classe criada", this);
  }

  async criar_elemento(elemento_pai = null) {
    console.log("elemento criado");

    // Carrega a textura de verdade (aguarda a promise)
    this.texture = await Assets.load(this.imagemPath);

    this.elemento = new Sprite(this.texture);
    this.elemento.name = this.nome
    this.elemento.anchor.set(0.5);
    this.elemento.eventMode = "static"; // habilita eventos de ponteiro
    this.elemento.cursor = "grab";
    this.elemento.zIndex = this.zIndex; // define zIndex para ordenação no stage

    this.elemento.position.set(this.pos.x, this.pos.y);
    this.elemento.scale.set(this.scale.x, this.scale.y);

    const target = elemento_pai ?? app.stage;
    target.addChild(this.elemento);

    // Marca este elemento como token para o listener de clique no canvas ignorar
    this.elemento.isToken = true;

    // ---------- Drag and Drop ----------
    const onPointerDown = (event) => {
      event.stopImmediatePropagation(); // para a propagação imediatamente
      event.preventDefault();

      // Clique direito no token: seleciona para ações do menu
      if (event.button === 2) {
        if (typeof app.onTokenClicada === "function") {
          app.onTokenClicada(this);
        }
        return; // não inicia arrasto com botão direito
      }

      this.isDragging = true;
      this.elemento.cursor = "grabbing";

      // Bloqueia o arrasto da câmera enquanto o token está sendo arrastado
      if (typeof app.setCameraDragBlock === "function") {
        app.setCameraDragBlock(true);
      }

      // Flag global para impedir criação de parede enquanto arrasta token
      app.tokenIsDragging = true;

      const rect = app.canvas.getBoundingClientRect();
      this._dragStartX = event.clientX - rect.left;
      this._dragStartY = event.clientY - rect.top;
      this._startPosX = this.elemento.x;
      this._startPosY = this.elemento.y;
    };

    const onPointerMove = (event) => {
      if (!this.isDragging) return;

      const rect = app.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      // Converte coordenadas de tela para coordenadas do mundo (stage),
      // considerando zoom (scale) e pan (position) da câmera.
      const scale = app.stage.scale.x || 1;
      const offsetX = app.stage.position.x || 0;
      const offsetY = app.stage.position.y || 0;

      let worldX = this._startPosX + (x - this._dragStartX) / scale;
      let worldY = this._startPosY + (y - this._dragStartY) / scale;

      // Aplica snap ao grid nas coordenadas finais do mundo
      worldX = arredondar_grid(worldX);
      worldY = arredondar_grid(worldY);

      this.elemento.position.set(worldX, worldY);
    };

    const onPointerUp = () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.elemento.cursor = "grab";

      // Desbloqueia o arrasto da câmera
      if (typeof app.setCameraDragBlock === "function") {
        app.setCameraDragBlock(false);
      }

      // Libera a flag global
      app.tokenIsDragging = false;
    };

    this.elemento.on("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    // -----------------------------------
  }
}

export class Parede {
  static paredes = []
  elemento;
  pontos = [];
  constructor(cor, espessura) {
    this.cor = cor;
    this.espessura = espessura;
    Parede.paredes.push(this)
  }

  adicionar_pontos(...pontosNovos) {
    this.pontos.push(...pontosNovos);
    this.redesenhar();
  }

  async criar_elemento(elemento_pai = null) {
    console.log("parede criada");

    this.elemento = new Graphics();
    this.elemento.eventMode = "static";
    this.elemento.cursor = "crosshair";
    this.elemento.name = `parede #${Parede.paredes.indexOf(this)}`

    const target = elemento_pai ?? app.stage;
    target.addChild(this.elemento);

    if (this.pontos.length >= 1) {
      this.redesenhar();
    }

    // Clique direito na parede: seleciona para ações do menu
    this.elemento.on("pointerdown", (event) => {
      if (event.button !== 2) return;
      event.stopPropagation();
      event.preventDefault();

      if (typeof app.onParedeClicada === "function") {
        app.onParedeClicada(this);
      }
    });

    return this.elemento;
  }

  // Fecha o polígono adicionando o primeiro ponto ao final
  fecharPath() {
    if (this.pontos.length < 2) return;
    const primeiro = this.pontos[0];
    this.pontos.push({ x: primeiro.x, y: primeiro.y });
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

  // adicionar_ponto(ponto) {
  //   this.pontos.push(ponto);
  //   this.redesenhar();
  // }
}

export class Sombra {
  static sombras = []
  elemento;
  pontos = [];
  constructor(cor = 0x333333, alpha = 1, espessura = 0) {
    this.cor = cor;
    this.alpha = alpha
    this.espessura = espessura;
    Sombra.sombras.push(this)
  }

  adicionar_pontos(...pontosNovos) {
    this.pontos.push(...pontosNovos);
    this.redesenhar();
  }

  async criar_elemento(elemento_pai = null) {
    console.log("sombra criada");

    this.elemento = new Graphics();
    this.elemento.eventMode = "static";
    this.elemento.cursor = "crosshair";
    this.elemento.name = `sombra #${Sombra.sombras.indexOf(this)}`;
    this.elemento.zIndex = 1000; // zIndex alto para ficar sempre em cima

    const target = elemento_pai ?? app.stage;
    target.addChild(this.elemento);

    if (this.pontos.length >= 2) {
      this.redesenhar();
    }

    // Clique direito na sombra: prepara para spawn de nova sombra
    this.elemento.on("pointerdown", (event) => {
      if (event.button !== 2) return;
      event.stopPropagation();
      event.preventDefault();

      if (typeof app.onSombraClicada === "function") {
        app.onSombraClicada(this);
      }
    });

    return this.elemento;
  }

  // Fecha o polígono (garante que está fechado)
  fecharPath() {
    if (this.pontos.length < 2) return;
    // A sombra já usa closePath no redesenhar, mas garante consistência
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

  // adicionar_ponto(ponto) {
  //   this.pontos.push(ponto);
  //   this.redesenhar();
  // }
}
