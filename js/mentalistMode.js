// mentalistMode.js
// Habilidade especial de Patrick Jane: "Observação Mentalista".
// Enquanto ativa: dessatura a tela (via filtro CSS no canvas), faz pistas
// importantes brilharem (incluindo pistas escondidas, que só ficam visíveis
// nesse modo) e possui uma barra de energia com recarga.

import * as THREE from 'three';

const MAX_ENERGY = 100;
const DRAIN_PER_SEC = 22;   // ~4.5s de uso contínuo
const RECHARGE_PER_SEC = 12;
const MIN_ENERGY_TO_ACTIVATE = 15;

export class MentalistMode {
  constructor(canvasEl, clueMeshes) {
    this.canvas = canvasEl;
    this.clueMeshes = clueMeshes; // array de THREE.Mesh (pistas físicas do mundo)
    this.active = false;
    this.energy = MAX_ENERGY;
    this.barFill = document.getElementById('mentalist-bar-fill');
    this._glowT = 0;
    this._usedOnce = false;
  }

  get wasUsed() { return this._usedOnce; }

  toggle() {
    if (this.active) {
      this._deactivate();
    } else if (this.energy >= MIN_ENERGY_TO_ACTIVATE) {
      this._activate();
    }
  }

  _activate() {
    this.active = true;
    this._usedOnce = true;
    this.canvas.classList.add('mentalist-active');
    this.clueMeshes.forEach(c => {
      if (c.hidden) c.mesh.visible = true; // revela pistas escondidas
    });
  }

  _deactivate() {
    this.active = false;
    this.canvas.classList.remove('mentalist-active');
    this.clueMeshes.forEach(c => {
      if (c.hidden) c.mesh.visible = false; // some novamente quando desativa
      c.mesh.material.emissive?.setHex(0x000000);
    });
  }

  update(dt) {
    if (this.active) {
      this.energy = Math.max(0, this.energy - DRAIN_PER_SEC * dt);
      if (this.energy <= 0) this._deactivate();

      // efeito de brilho pulsante nas pistas
      this._glowT += dt * 4;
      const pulse = (Math.sin(this._glowT) + 1) / 2; // 0..1
      this.clueMeshes.forEach(c => {
        if (!c.mesh.visible) return;
        const baseColor = c.mesh.userData.baseEmissive ?? 0xc9a35a;
        if (c.mesh.material.emissive) {
          c.mesh.material.emissive.setHex(baseColor);
          c.mesh.material.emissiveIntensity = 0.4 + pulse * 0.8;
        }
      });
    } else {
      this.energy = Math.min(MAX_ENERGY, this.energy + RECHARGE_PER_SEC * dt);
    }

    this.barFill.style.width = `${this.energy}%`;
  }
}
