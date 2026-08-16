// maps.js
// Constrói o mundo 3D: rua central, escritório da equipe (esquerda) e
// a cena do crime — Casa Miller (direita). Tudo vive numa única THREE.Scene
// para manter a primeira versão simples e robusta.

import * as THREE from 'three';

const MAT = {
  street:   new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 1 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 1 }),
  officeWall: new THREE.MeshStandardMaterial({ color: 0x2f3a4a, roughness: 0.8 }),
  officeFloor: new THREE.MeshStandardMaterial({ color: 0x1a2029, roughness: 0.9 }),
  houseWall: new THREE.MeshStandardMaterial({ color: 0x3a2f2f, roughness: 0.85 }),
  houseFloor: new THREE.MeshStandardMaterial({ color: 0x24191a, roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x4a3223, roughness: 0.7 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x555b63, roughness: 0.4, metalness: 0.6 }),
  glassBlue: new THREE.MeshStandardMaterial({ color: 0x274058, roughness: 0.2, transparent: true, opacity: 0.55 }),
  redJohn: new THREE.MeshStandardMaterial({ color: 0x8c1f28, roughness: 0.5, emissive: 0x330005, emissiveIntensity: 0.4 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.9 }),
};

function box(w, h, d, mat, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Cria o mundo e devolve referências úteis:
 *  - collidables: paredes/objetos sólidos usados na colisão simples do player
 *  - spawnPoints: posições de spawn de NPCs
 *  - clueSpawns: posições/definições de pistas físicas no mundo
 *  - interactables: objetos genéricos interativos (mural, mesa de provas, corpo)
 */
export function buildWorld(scene) {
  const collidables = [];
  const interactables = [];

  // ---------- Iluminação ----------
  const hemi = new THREE.HemisphereLight(0x334455, 0x0a0a0d, 0.6);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0x8fa8c9, 0.9);
  moon.position.set(-30, 60, 20);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -80;
  moon.shadow.camera.right = 80;
  moon.shadow.camera.top = 80;
  moon.shadow.camera.bottom = -80;
  moon.shadow.camera.far = 200;
  scene.add(moon);

  scene.fog = new THREE.FogExp2(0x0b0e14, 0.014);
  scene.background = new THREE.Color(0x05070b);

  // ---------- Rua central ----------
  const street = new THREE.Mesh(new THREE.PlaneGeometry(160, 24), MAT.street);
  street.rotation.x = -Math.PI / 2;
  street.receiveShadow = true;
  scene.add(street);

  const sidewalkN = new THREE.Mesh(new THREE.PlaneGeometry(160, 10), MAT.sidewalk);
  sidewalkN.rotation.x = -Math.PI / 2;
  sidewalkN.position.set(0, 0.02, 17);
  sidewalkN.receiveShadow = true;
  scene.add(sidewalkN);

  const sidewalkS = sidewalkN.clone();
  sidewalkS.position.z = -17;
  scene.add(sidewalkS);

  // luminárias de rua (pontos de luz âmbar espalhados)
  for (let x = -60; x <= 60; x += 20) {
    const pole = box(0.3, 6, 0.3, MAT.metal, x, 3, 10);
    scene.add(pole);
    const lamp = new THREE.PointLight(0xffb066, 1.1, 22, 2);
    lamp.position.set(x, 6, 10);
    scene.add(lamp);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffcf9a, emissive: 0xffb066, emissiveIntensity: 1 }));
    bulb.position.copy(lamp.position);
    scene.add(bulb);
  }

  // ======================================================
  // ESCRITÓRIO DA EQUIPE (mapa 1) — centrado em x = -45
  // ======================================================
  const officeOrigin = new THREE.Vector3(-45, 0, 0);
  buildOffice(scene, officeOrigin, collidables, interactables);

  // ======================================================
  // CENA DO CRIME — CASA MILLER (mapa 2) — centrado em x = 45
  // ======================================================
  const houseOrigin = new THREE.Vector3(45, 0, 0);
  const clueSpawns = buildCrimeScene(scene, houseOrigin, collidables, interactables);

  // pontos de spawn dos NPCs da equipe, dentro do escritório
  const spawnPoints = {
    lisbon: officeOrigin.clone().add(new THREE.Vector3(-4, 0, 3)),
    cho:    officeOrigin.clone().add(new THREE.Vector3(2, 0, -4)),
    rigsby: officeOrigin.clone().add(new THREE.Vector3(6, 0, 2)),
    vanpelt:officeOrigin.clone().add(new THREE.Vector3(-2, 0, -6)),
  };

  const playerSpawn = officeOrigin.clone().add(new THREE.Vector3(0, 0, 14));

  return { collidables, interactables, clueSpawns, spawnPoints, playerSpawn, officeOrigin, houseOrigin };
}

function buildOffice(scene, origin, collidables, interactables) {
  const W = 26, D = 20, H = 6;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.officeFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.copy(origin);
  floor.receiveShadow = true;
  scene.add(floor);

  // paredes com um vão de porta na parede sul (voltada para a rua, +z)
  const wallN = box(W, H, 0.4, MAT.officeWall, origin.x, H / 2, origin.z - D / 2);
  const wallW = box(0.4, H, D, MAT.officeWall, origin.x - W / 2, H / 2, origin.z);
  const wallE = box(0.4, H, D, MAT.officeWall, origin.x + W / 2, H / 2, origin.z);
  const wallS1 = box(W / 2 - 2, H, 0.4, MAT.officeWall, origin.x - W / 4 - 1, H / 2, origin.z + D / 2);
  const wallS2 = box(W / 2 - 2, H, 0.4, MAT.officeWall, origin.x + W / 4 + 1, H / 2, origin.z + D / 2);
  [wallN, wallW, wallE, wallS1, wallS2].forEach(w => { scene.add(w); collidables.push(w); });

  // teto simples (sem sombra pra performance)
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.officeWall);
  roof.rotation.x = Math.PI / 2;
  roof.position.set(origin.x, H, origin.z);
  scene.add(roof);

  // letreiro do prédio
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), MAT.glassBlue);
  sign.position.set(origin.x, H + 0.8, origin.z + D / 2 + 0.21);
  scene.add(sign);

  // luz interna fria (tom policial azulado)
  const officeLight = new THREE.PointLight(0x9fb4d6, 0.8, 20);
  officeLight.position.set(origin.x, H - 0.5, origin.z);
  scene.add(officeLight);

  // mesas de trabalho
  [[-8, -6], [-2, -7], [4, -5], [8, -7]].forEach(([dx, dz]) => {
    const desk = box(2.4, 0.9, 1.2, MAT.wood, origin.x + dx, 0.45, origin.z + dz);
    scene.add(desk);
    collidables.push(desk);
    const monitor = box(0.6, 0.5, 0.1, MAT.metal, origin.x + dx, 1.15, origin.z + dz - 0.4);
    scene.add(monitor);
  });

  // sofá do escritório de Jane (característico da série)
  const couch = box(2.6, 0.6, 1, MAT.wood, origin.x - 10, 0.3, origin.z + 6);
  scene.add(couch);
  collidables.push(couch);

  // ---------- Mural de investigação (interativo) ----------
  const mural = box(4, 2.4, 0.15, MAT.paper, origin.x + 10, 1.6, origin.z - D / 2 + 0.3);
  mural.material = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 1 });
  scene.add(mural);
  collidables.push(mural);
  interactables.push({
    id: 'mural_investigacao',
    mesh: mural,
    label: 'Mural de Investigação',
    type: 'mural',
  });

  // ---------- Mesa de provas (interativo) ----------
  const evidenceTable = box(2.2, 0.9, 1.4, MAT.metal, origin.x + 10, 0.45, origin.z - 3);
  scene.add(evidenceTable);
  collidables.push(evidenceTable);
  interactables.push({
    id: 'mesa_provas',
    mesh: evidenceTable,
    label: 'Mesa de Provas',
    type: 'evidence_table',
  });
}

function buildCrimeScene(scene, origin, collidables, interactables) {
  const W = 22, D = 18, H = 5.5;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.houseFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.copy(origin);
  floor.receiveShadow = true;
  scene.add(floor);

  const wallN = box(W, H, 0.4, MAT.houseWall, origin.x, H / 2, origin.z - D / 2);
  const wallW = box(0.4, H, D, MAT.houseWall, origin.x - W / 2, H / 2, origin.z);
  const wallE = box(0.4, H, D, MAT.houseWall, origin.x + W / 2, H / 2, origin.z);
  const wallS1 = box(W / 2 - 2, H, 0.4, MAT.houseWall, origin.x - W / 4 - 1, H / 2, origin.z + D / 2);
  const wallS2 = box(W / 2 - 2, H, 0.4, MAT.houseWall, origin.x + W / 4 + 1, H / 2, origin.z + D / 2);
  [wallN, wallW, wallE, wallS1, wallS2].forEach(w => { scene.add(w); collidables.push(w); });

  // divisória interna (2 cômodos: sala + quarto)
  const divider = box(0.3, H, D / 2, MAT.houseWall, origin.x, H / 2, origin.z - D / 4);
  scene.add(divider);
  collidables.push(divider);

  const roof = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.houseWall);
  roof.rotation.x = Math.PI / 2;
  roof.position.set(origin.x, H, origin.z);
  scene.add(roof);

  // iluminação tensa, mais fria e escura — luz de perícia
  const forensicLight = new THREE.PointLight(0xbfd6ff, 0.7, 18);
  forensicLight.position.set(origin.x, H - 0.3, origin.z + 3);
  scene.add(forensicLight);
  const redAccent = new THREE.PointLight(0x8c1f28, 0.5, 10);
  redAccent.position.set(origin.x + 6, 1.5, origin.z - 5);
  scene.add(redAccent);

  // móveis da sala
  const table = box(1.6, 0.7, 1, MAT.wood, origin.x - 4, 0.35, origin.z + 4);
  scene.add(table); collidables.push(table);
  const shelf = box(2, 2, 0.4, MAT.wood, origin.x - 8, 1, origin.z - 1);
  scene.add(shelf); collidables.push(shelf);

  // ---------- Corpo da vítima (interativo — "examinar o corpo") ----------
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.4, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.8 }));
  body.rotation.z = Math.PI / 2;
  body.position.set(origin.x + 2, 0.3, origin.z + 2);
  scene.add(body);
  interactables.push({
    id: 'corpo_vitima',
    mesh: body,
    label: 'Corpo da Vítima',
    type: 'body',
  });

  // contorno de giz (decorativo)
  const chalk = new THREE.Mesh(new THREE.RingGeometry(1, 1.15, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  chalk.rotation.x = -Math.PI / 2;
  chalk.position.set(origin.x + 2, 0.01, origin.z + 2);
  scene.add(chalk);

  // ---------- Pistas físicas espalhadas pela cena ----------
  const clueDefs = [
    {
      id: 'pegadas', name: 'Pegadas de lama', type: 'footprint',
      desc: 'Pegadas de lama que atravessam a sala e param perto da janela dos fundos.',
      pos: origin.clone().add(new THREE.Vector3(-1, 0.02, 5)),
      geo: new THREE.CircleGeometry(0.5, 6), color: 0x3a2a1a, rotateFlat: true,
    },
    {
      id: 'carta', name: 'Carta rasgada', type: 'letter',
      desc: 'Uma carta rasgada ao meio, com uma ameaça mal escrita endereçada à vítima.',
      pos: origin.clone().add(new THREE.Vector3(-8.6, 0.9, -1)),
      geo: new THREE.PlaneGeometry(0.4, 0.5), color: 0xe9e4d8,
    },
    {
      id: 'fotografia', name: 'Fotografia antiga', type: 'photo',
      desc: 'Foto amassada da vítima com um homem não identificado, tirada há anos.',
      pos: origin.clone().add(new THREE.Vector3(-3.7, 0.75, 4)),
      geo: new THREE.PlaneGeometry(0.3, 0.4), color: 0xcfc7b0,
    },
    {
      id: 'sangue', name: 'Mancha de sangue', type: 'blood',
      desc: 'Uma mancha de sangue seco no chão, incompatível com a posição do corpo.',
      pos: origin.clone().add(new THREE.Vector3(4, 0.015, -2)),
      geo: new THREE.CircleGeometry(0.4, 10), color: 0x5c0d12, rotateFlat: true,
    },
    {
      id: 'impressoes', name: 'Impressões digitais', type: 'fingerprint',
      desc: 'Impressões digitais parciais na maçaneta da porta dos fundos.',
      pos: origin.clone().add(new THREE.Vector3(0, 1.1, -D / 2 + 0.3)),
      geo: new THREE.CircleGeometry(0.12, 10), color: 0xc9a35a,
    },
    {
      id: 'simbolo_redjohn', name: 'Símbolo de Red John', type: 'symbol',
      desc: 'Um pequeno smiley desenhado com sangue atrás do quadro — a assinatura de Red John.',
      pos: origin.clone().add(new THREE.Vector3(6.5, 1.6, -D / 2 + 0.25)),
      geo: new THREE.CircleGeometry(0.25, 16), color: 0x8c1f28, hidden: true,
    },
  ];

  const clueSpawns = clueDefs.map(def => {
    const mat = new THREE.MeshStandardMaterial({
      color: def.color, roughness: 0.6,
      emissive: def.hidden ? 0x000000 : 0x000000,
    });
    const mesh = new THREE.Mesh(def.geo, mat);
    if (def.rotateFlat) mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(def.pos);
    mesh.userData.baseEmissive = def.hidden ? 0x8c1f28 : 0xc9a35a;
    mesh.userData.isClueMesh = true;
    mesh.userData.hidden = !!def.hidden; // só visível/destacável no modo mentalista
    mesh.visible = !def.hidden;
    scene.add(mesh);
    return { ...def, mesh };
  });

  // suspeito NPC placeholder ambientado na casa (vizinho)
  return clueSpawns;
}
