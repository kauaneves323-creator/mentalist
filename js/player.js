// player.js
// Controla Patrick Jane: modelo 3D estilizado (terno cinza, sem gravata —
// fiel ao visual do personagem), movimentação WASD, corrida com Shift,
// e uma colisão simples baseada em caixas (AABB) contra o cenário.

import * as THREE from 'three';

const WALK_SPEED = 4.2;
const RUN_SPEED = 8.0;
const PLAYER_RADIUS = 0.4;

export class Player {
  constructor(scene, spawnPosition) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.copy(spawnPosition);
    this.scene.add(this.group);

    this._buildModel();

    this.velocity = new THREE.Vector3();
    this.moveState = { forward: false, back: false, left: false, right: false, run: false };
    this.yaw = Math.PI; // direção que o personagem olha
    this.walkCycle = 0;
    this.isMoving = false;

    this._bindKeys();
  }

  _buildModel() {
    const suit = new THREE.MeshStandardMaterial({ color: 0x9098a3, roughness: 0.6 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.7 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xd8b48f, roughness: 0.8 });
    const hair = new THREE.MeshStandardMaterial({ color: 0xc9b26a, roughness: 0.6 });

    // torso (terno cinza-claro característico de Jane)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 4, 8), suit);
    torso.position.y = 1.15;
    torso.castShadow = true;
    this.group.add(torso);
    this.torso = torso;

    // camisa aparecendo no colarinho
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.15, 8), shirt);
    collar.position.y = 1.55;
    this.group.add(collar);

    // cabeça
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), skin);
    head.position.y = 1.85;
    head.castShadow = true;
    this.group.add(head);
    this.head = head;

    // cabelo cacheado (loiro-acinzentado)
    const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hair);
    hairMesh.position.y = 1.95;
    this.group.add(hairMesh);

    // braços
    this.armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.55, 4, 6), suit);
    this.armL.position.set(0.38, 1.2, 0);
    this.armL.castShadow = true;
    this.group.add(this.armL);

    this.armR = this.armL.clone();
    this.armR.position.x = -0.38;
    this.group.add(this.armR);

    // pernas
    this.legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.6, 4, 6),
      new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.6 }));
    this.legL.position.set(0.15, 0.5, 0);
    this.legL.castShadow = true;
    this.group.add(this.legL);

    this.legR = this.legL.clone();
    this.legR.position.x = -0.15;
    this.group.add(this.legR);
  }

  _bindKeys() {
    window.addEventListener('keydown', (e) => {
      switch (e.code) {
        case 'KeyW': this.moveState.forward = true; break;
        case 'KeyS': this.moveState.back = true; break;
        case 'KeyA': this.moveState.left = true; break;
        case 'KeyD': this.moveState.right = true; break;
        case 'ShiftLeft':
        case 'ShiftRight': this.moveState.run = true; break;
      }
    });
    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW': this.moveState.forward = false; break;
        case 'KeyS': this.moveState.back = false; break;
        case 'KeyA': this.moveState.left = false; break;
        case 'KeyD': this.moveState.right = false; break;
        case 'ShiftLeft':
        case 'ShiftRight': this.moveState.run = false; break;
      }
    });
  }

  get position() { return this.group.position; }

  /**
   * Atualiza o movimento. cameraYaw é o ângulo horizontal da câmera,
   * usado para que WASD seja sempre relativo à direção da câmera.
   */
  update(dt, cameraYaw, collidables) {
    const { forward, back, left, right, run } = this.moveState;
    const moveX = (right ? 1 : 0) - (left ? 1 : 0);
    const moveZ = (back ? 1 : 0) - (forward ? 1 : 0);
    this.isMoving = moveX !== 0 || moveZ !== 0;

    const speed = run ? RUN_SPEED : WALK_SPEED;

    if (this.isMoving) {
      const len = Math.hypot(moveX, moveZ) || 1;
      const dirX = moveX / len, dirZ = moveZ / len;

      // roda o vetor de movimento local pelo yaw da câmera
      const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
      const worldX = dirX * cos - dirZ * sin;
      const worldZ = dirX * sin + dirZ * cos;

      const desired = new THREE.Vector3(worldX, 0, worldZ).multiplyScalar(speed * dt);
      this._tryMove(desired, collidables);

      this.yaw = Math.atan2(worldX, worldZ);
      this.group.rotation.y = this.yaw;

      this.walkCycle += dt * (run ? 12 : 8);
      const swing = Math.sin(this.walkCycle) * 0.5;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.7;
      this.armR.rotation.x = swing * 0.7;
    } else {
      // idle: leve balanço de respiração
      this.walkCycle += dt * 2;
      this.legL.rotation.x = THREE.MathUtils.lerp(this.legL.rotation.x, 0, 0.1);
      this.legR.rotation.x = THREE.MathUtils.lerp(this.legR.rotation.x, 0, 0.1);
      this.armL.rotation.x = THREE.MathUtils.lerp(this.armL.rotation.x, 0, 0.1);
      this.armR.rotation.x = THREE.MathUtils.lerp(this.armR.rotation.x, 0, 0.1);
      this.torso.position.y = 1.15 + Math.sin(this.walkCycle) * 0.01;
    }
  }

  _tryMove(desired, collidables) {
    // resolve eixo X e Z separadamente para permitir "deslizar" nas paredes
    const pos = this.group.position;

    pos.x += desired.x;
    if (this._collides(pos, collidables)) pos.x -= desired.x;

    pos.z += desired.z;
    if (this._collides(pos, collidables)) pos.z -= desired.z;
  }

  _collides(pos, collidables) {
    if (!collidables) return false;
    for (const obj of collidables) {
      const box3 = obj.userData._box3 || (obj.userData._box3 = new THREE.Box3());
      box3.setFromObject(obj);
      box3.expandByScalar(PLAYER_RADIUS * 0.3);
      if (pos.x > box3.min.x - PLAYER_RADIUS && pos.x < box3.max.x + PLAYER_RADIUS &&
          pos.z > box3.min.z - PLAYER_RADIUS && pos.z < box3.max.z + PLAYER_RADIUS) {
        return true;
      }
    }
    return false;
  }
}
