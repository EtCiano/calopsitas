import { app } from "./main.js";
import { arredondar_grid } from "./tabletop.js";
import { Sprite, Assets, Graphics } from "pixi.js";

export class Token {
  elemento;

  constructor(pos, nome, scale, imagem, zIndex = 0) {
    this.pos = pos;
    this.nome = nome;
    this.scale = scale;
    this.imagemPath = imagem;
    this.texture = null;
    this.isDragging = false;
    this.zIndex = zIndex;
  }

  async criar_elemento(elemento_pai = null) {
    this.texture = await Assets.load(this.imagemPath);

    this.elemento = new Sprite(this.texture);
    this.elemento.name = this.nome;
    this.elemento.anchor.set(0.5);
    this.elemento.eventMode = "static";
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

      if (event.button === 2) {
        if (typeof app.onTokenClicada === "function") {
          app.onTokenClicada(this);
        }
        return;
      }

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

    const onPointerMove = (event) => {
      if (!this.isDragging) return;

      const rect = app.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const scale = app.stage.scale.x || 1;
      const offsetX = app.stage.position.x || 0;
      const offsetY = app.stage.position.y || 0;

      let worldX = this._startPosX + (x - this._dragStartX - offsetX) / scale;
      let worldY = this._startPosY + (y - this._dragStartY - offsetY) / scale;

      worldX = arredondar_grid(worldX);
      worldY = arredondar_grid(worldY);

      this.elemento.position.set(worldX, worldY);
    };

    const onPointerUp = () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.elemento.cursor = "grab";

      if (typeof app.setCameraDragBlock === "function") {
        app.setCameraDragBlock(false);
      }

      app.tokenIsDragging = false;
    };

    this.elemento.on("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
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

  fecharPath() {
    if (this.pontos.length < 2) return;
    this.redesenhar();
  }

  redesenhar() {
    if (!this.elemento) return;

    this.elemento.clear();

    if (this.pontos.length < 2) return;

    this.elemento.beginFill(this.cor, this.alpha);

    this.elemento.moveTo(this.pontos[0].x, this.pontos[0].y);

    for (let i = 1; i < this.pontos.length; i += 1) {
      this.elemento.lineTo(this.pontos[i].x, this.pontos[i].y);
    }
    this.elemento.closePath();

    this.elemento.endFill();
  }
}
