// camera.js
// Câmera em terceira pessoa que segue Patrick Jane suavemente.
// Usa Pointer Lock API: clique na tela para travar o mouse e olhar ao redor.

import * as THREE from 'three';

const MOUSE_SENSITIVITY = 0.0022;
const MIN_PITCH = -0.6;
const MAX_PITCH = 0.9;
const DISTANCE = 5.2;
const HEIGHT = 2.0;

export class ThirdPersonCamera {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;
    this.yaw = Math.PI;   // horizontal
    this.pitch = 0.25;    // vertical
    this.currentPos = new THREE.Vector3();
    this.locked = false;

    this.dom.addEventListener('click', () => {
      if (document.pointerLockElement !== this.dom) {
        this.dom.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.dom;
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.yaw -= e.movementX * MOUSE_SENSITIVITY;
      this.pitch -= e.movementY * MOUSE_SENSITIVITY;
      this.pitch = THREE.MathUtils.clamp(this.pitch, MIN_PITCH, MAX_PITCH);
    });
  }

  /** Atualiza posição da câmera para orbitar/seguir o alvo (Patrick Jane). */
  update(target, dt) {
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch) + 0.35,
      Math.cos(this.yaw) * Math.cos(this.pitch)
    ).multiplyScalar(DISTANCE);

    const desired = target.clone().add(new THREE.Vector3(0, HEIGHT, 0)).add(offset);

    const lerpFactor = 1 - Math.pow(0.001, dt);
    this.currentPos.lerp(desired, lerpFactor || 1);

    this.camera.position.copy(this.currentPos);
    const lookTarget = target.clone().add(new THREE.Vector3(0, 1.5, 0));
    this.camera.lookAt(lookTarget);
  }

  /** Ângulo horizontal atual — usado pelo player para mover relativo à câmera. */
  getYaw() {
    return this.yaw;
  }
}
