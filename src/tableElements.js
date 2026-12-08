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
    if (pontosNovos.length % 2 !== 0) return;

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

    // Desenha inicialmente se já houver pontos
    if (this.pontos.length >= 2) {
      this.redesenhar();
    }

    return this.elemento;
  }
  
  redesenhar() {
    if (!this.elemento) return;

    this.elemento.clear();

    if (this.pontos.length < 2) return;

    // Desenha uma linha conectando todos os pontos em sequência (polígono aberto)
    this.elemento.moveTo(this.pontos[0], this.pontos[1]);

    for (let i = 2; i < this.pontos.length; i += 2) {
      this.elemento.lineTo(this.pontos[i], this.pontos[i + 1]);
    }

    // Aplica o estilo de linha DEPOIS de definir o caminho (sintaxe PixiJS v8)
    this.elemento.stroke({ width: this.espessura, color: this.cor, alpha: 1 });
  }

  adicionar_ponto(x, y) {
    this.pontos.push(x, y);
    this.redesenhar();
  }
}