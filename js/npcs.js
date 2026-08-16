// npcs.js
// Define os NPCs da equipe (Lisbon, Cho, Rigsby, Van Pelt): modelos 3D
// estilizados com cores distintas, animação idle, rotina de patrulha simples
// e comportamento de "olhar para Patrick Jane" quando ele se aproxima.

import * as THREE from 'three';

const INTERACT_RANGE = 2.6;
const LOOK_RANGE = 6;

export class NPC {
  /**
   * @param {THREE.Scene} scene
   * @param {THREE.Vector3} position
   * @param {object} opts { name, id, suitColor, hairColor, patrolRadius }
   */
  constructor(scene, position, opts) {
    this.scene = scene;
    this.id = opts.id;
    this.name = opts.name;
    this.group = new THREE.Group();
    this.group.position.copy(position);
    this.homePosition = position.clone();
    this.patrolRadius = opts.patrolRadius ?? 1.6;
    this.patrolAngle = Math.random() * Math.PI * 2;
    this.patrolSpeed = 0.25 + Math.random() * 0.15;
    scene.add(this.group);

    this._buildModel(opts);

    this.walkCycle = Math.random() * 10;
    this.lookingAtPlayer = false;
  }

  _buildModel({ suitColor = 0x445566, hairColor = 0x3a2c1e, skinColor = 0xd8b48f }) {
    const suit = new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.6 });
    const skin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.8 });
    const hair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 4, 8), suit);
    torso.position.y = 1.15;
    torso.castShadow = true;
    this.group.add(torso);
    this.torso = torso;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), skin);
    head.position.y = 1.83;
    head.castShadow = true;
    this.group.add(head);
    this.head = head;

    const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
    hairMesh.position.y = 1.93;
    this.group.add(hairMesh);

    this.armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 4, 6), suit);
    this.armL.position.set(0.35, 1.2, 0);
    this.armL.castShadow = true;
    this.group.add(this.armL);
    this.armR = this.armL.clone();
    this.armR.position.x = -0.35;
    this.group.add(this.armR);

    this.legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.58, 4, 6),
      new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.6 }));
    this.legL.position.set(0.14, 0.48, 0);
    this.legL.castShadow = true;
    this.group.add(this.legL);
    this.legR = this.legL.clone();
    this.legR.position.x = -0.14;
    this.group.add(this.legR);

    // marcador flutuante com o nome (billboard simples via sprite)
    this.nameSprite = makeNameSprite(this.name);
    this.nameSprite.position.y = 2.35;
    this.group.add(this.nameSprite);
  }

  get position() { return this.group.position; }

  distanceTo(vec3) {
    return this.group.position.distanceTo(vec3);
  }

  update(dt, playerPos) {
    const dist = this.distanceTo(playerPos);

    if (dist < LOOK_RANGE) {
      // olha para o jogador
      this.lookingAtPlayer = true;
      const dx = playerPos.x - this.group.position.x;
      const dz = playerPos.z - this.group.position.z;
      const targetYaw = Math.atan2(dx, dz);
      this.group.rotation.y = lerpAngle(this.group.rotation.y, targetYaw, 0.06);
      // idle sutil
      this.walkCycle += dt * 1.5;
      this.torso.position.y = 1.15 + Math.sin(this.walkCycle) * 0.008;
    } else {
      this.lookingAtPlayer = false;
      // rotina simples: caminha em círculo pequeno ao redor do ponto inicial
      this.patrolAngle += dt * this.patrolSpeed;
      const targetX = this.homePosition.x + Math.cos(this.patrolAngle) * this.patrolRadius;
      const targetZ = this.homePosition.z + Math.sin(this.patrolAngle) * this.patrolRadius;
      const dx = targetX - this.group.position.x;
      const dz = targetZ - this.group.position.z;
      this.group.position.x += dx * dt * 1.2;
      this.group.position.z += dz * dt * 1.2;

      const targetYaw = Math.atan2(dx, dz);
      this.group.rotation.y = lerpAngle(this.group.rotation.y, targetYaw, 0.04);

      this.walkCycle += dt * 5;
      const swing = Math.sin(this.walkCycle) * 0.25;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
    }
  }

  isInInteractRange(playerPos) {
    return this.distanceTo(playerPos) < INTERACT_RANGE;
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function makeNameSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 34px Courier New';
  ctx.fillStyle = '#c9a35a';
  ctx.textAlign = 'center';
  ctx.fillText(text, 128, 42);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.6, 0.4, 1);
  return sprite;
}

/** Cria os quatro NPCs principais da equipe nos pontos de spawn definidos pelo mapa. */
export function createTeamNPCs(scene, spawnPoints) {
  const npcs = {};
  npcs.lisbon = new NPC(scene, spawnPoints.lisbon, {
    id: 'lisbon', name: 'Teresa Lisbon', suitColor: 0x2c3648, hairColor: 0x2a1c14, patrolRadius: 1.2,
  });
  npcs.cho = new NPC(scene, spawnPoints.cho, {
    id: 'cho', name: 'Kimball Cho', suitColor: 0x1e242e, hairColor: 0x151515, patrolRadius: 0.8,
  });
  npcs.rigsby = new NPC(scene, spawnPoints.rigsby, {
    id: 'rigsby', name: 'Wayne Rigsby', suitColor: 0x3a3126, hairColor: 0x3a2415, patrolRadius: 1.6,
  });
  npcs.vanpelt = new NPC(scene, spawnPoints.vanpelt, {
    id: 'vanpelt', name: 'Grace Van Pelt', suitColor: 0x40301c, hairColor: 0xaa5522, patrolRadius: 1.0,
  });
  return npcs;
}
