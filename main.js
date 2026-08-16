// main.js
// Ponto de entrada do jogo. Monta a cena Three.js, o mundo, o jogador,
// os NPCs, e conecta todos os sistemas (diálogo, investigação, missão,
// dedução, modo mentalista, salvamento) ao loop de jogo e à interface.

import * as THREE from 'three';
import { buildWorld } from './js/maps.js';
import { Player } from './js/player.js';
import { ThirdPersonCamera } from './js/camera.js';
import { createTeamNPCs } from './js/npcs.js';
import { DialogueController } from './js/dialogue.js';
import { InvestigationSystem } from './js/investigation.js';
import { MissionSystem, createDefaultMission } from './js/missions.js';
import { DeductionSystem } from './js/deduction.js';
import { MentalistMode } from './js/mentalistMode.js';
import { saveGame, loadGame, hasSave, createFreshState } from './js/saveSystem.js';

const INTERACT_RANGE = 2.6;
const CLUE_RANGE = 1.8;

// ---------------------------------------------------------------
// Estado do jogo (salvo/carregado via LocalStorage)
// ---------------------------------------------------------------
let gameState = createFreshState();

// ---------------------------------------------------------------
// Setup do Three.js
// ---------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 300);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------
// Mundo, jogador, câmera, NPCs
// ---------------------------------------------------------------
const world = buildWorld(scene);
const player = new Player(scene, world.playerSpawn);
const tpCamera = new ThirdPersonCamera(camera, canvas);
tpCamera.update(player.position, 1000); // posiciona a câmera instantaneamente no spawn (evita "voo" inicial)
const npcs = createTeamNPCs(scene, world.spawnPoints);

// ---------------------------------------------------------------
// Sistemas de jogo
// ---------------------------------------------------------------
const investigation = new InvestigationSystem(gameState);
const mission = new MissionSystem(gameState, {
  onObjectiveComplete: (id) => console.log('[missão] objetivo concluído:', id),
  onMissionComplete: () => {
    gameState.flags.caseSolved = true;
    setTimeout(() => alert('Caso encerrado! Você resolveu "O Assassinato da Casa Miller".'), 200);
  },
});
const deduction = new DeductionSystem(gameState, mission);
const mentalist = new MentalistMode(canvas, world.clueSpawns);

const dialogue = new DialogueController(gameState, (action, npcId) => {
  if (action === 'start_mission') {
    mission.start();
    mission.complete('talk_lisbon');
    gameState.flags.missionStarted = true;
  }
});

// ---------------------------------------------------------------
// Interação: encontra o alvo interativo mais próximo do jogador
// ---------------------------------------------------------------
const interactIndicator = document.getElementById('interact-indicator');
const interactText = document.getElementById('interact-text');

const npcDisplayNames = { lisbon: 'Teresa Lisbon', cho: 'Kimball Cho', rigsby: 'Wayne Rigsby', vanpelt: 'Grace Van Pelt' };
const talkedSuspects = new Set();

function findNearestTarget() {
  let nearest = null, nearestDist = Infinity;

  // NPCs
  for (const key of Object.keys(npcs)) {
    const npc = npcs[key];
    const d = npc.distanceTo(player.position);
    if (d < INTERACT_RANGE && d < nearestDist) {
      nearest = { kind: 'npc', id: key, npc };
      nearestDist = d;
    }
  }

  // interactables genéricos (mural, mesa de provas, corpo)
  for (const obj of world.interactables) {
    const d = obj.mesh.position.distanceTo(player.position);
    if (d < INTERACT_RANGE && d < nearestDist) {
      nearest = { kind: 'object', id: obj.id, obj };
      nearestDist = d;
    }
  }

  // pistas físicas (analisadas com F)
  for (const clue of world.clueSpawns) {
    if (!clue.mesh.visible) continue;
    const d = clue.mesh.position.distanceTo(player.position);
    if (d < CLUE_RANGE && d < nearestDist) {
      nearest = { kind: 'clue', id: clue.id, clue };
      nearestDist = d;
    }
  }

  return nearest;
}

let currentTarget = null;

function updateInteractIndicator() {
  currentTarget = dialogue.isActive() ? null : findNearestTarget();
  if (!currentTarget) {
    interactIndicator.classList.add('hidden');
    return;
  }
  interactIndicator.classList.remove('hidden');
  if (currentTarget.kind === 'clue') {
    interactText.textContent = `Pressione F para analisar: ${currentTarget.clue.name}`;
  } else if (currentTarget.kind === 'npc') {
    interactText.textContent = `Pressione E para falar com ${npcDisplayNames[currentTarget.id]}`;
  } else {
    interactText.textContent = `Pressione E para interagir: ${currentTarget.obj.label}`;
  }
}

function handleInteractKey() {
  if (dialogue.isActive() || !currentTarget) return;

  if (currentTarget.kind === 'npc') {
    dialogue.start(currentTarget.id, npcDisplayNames[currentTarget.id]);
    if (currentTarget.id !== 'lisbon') {
      talkedSuspects.add(currentTarget.id);
      if (['cho', 'rigsby', 'vanpelt'].every(s => talkedSuspects.has(s))) {
        mission.complete('talk_suspects');
      }
    }
  } else if (currentTarget.kind === 'object') {
    handleObjectInteract(currentTarget.obj);
  }
}

function handleClueKey() {
  if (dialogue.isActive() || !currentTarget || currentTarget.kind !== 'clue') return;
  const clue = currentTarget.clue;
  const added = investigation.collectClue(clue);
  if (added) {
    if (investigation.state.clues.length >= 5) mission.complete('find_5_clues');
  }
}

function handleObjectInteract(obj) {
  if (obj.id === 'corpo_vitima') {
    dialogue.showCustom('Patrick Jane', 'J',
      'O corpo mostra um único ferimento. Não há sinais de luta — a vítima conhecia o agressor, ou não o viu chegar.',
      [{ text: '(Fechar)' }]);
    mission.complete('examine_body');
  } else if (obj.id === 'mesa_provas') {
    const count = gameState.clues.length;
    dialogue.showCustom('Mesa de Provas', 'E',
      count > 0
        ? `Há ${count} pista(s) catalogadas até agora. Consulte o caderno para revisar os detalhes.`
        : 'A mesa está vazia. Nenhuma pista foi catalogada ainda.',
      [{ text: '(Fechar)' }]);
  } else if (obj.id === 'mural_investigacao') {
    handleMuralInteract();
  }
}

function handleMuralInteract() {
  const readyForContradiction = mission.isDone('find_contradiction');
  if (!readyForContradiction) {
    dialogue.showCustom('Mural de Investigação', 'M',
      'Ainda faltam conexões. Recolha mais pistas e use o Quadro de Dedução para encontrar contradições.',
      [{ text: '(Fechar)' }]);
    return;
  }
  if (mission.isDone('resolve_case')) {
    dialogue.showCustom('Mural de Investigação', 'M',
      'O caso já foi resolvido. Volte para falar com Lisbon.', [{ text: '(Fechar)' }]);
    return;
  }
  dialogue.showCustom('Mural de Investigação', 'M',
    'Com as pistas conectadas, um padrão emerge. Quem você aponta como principal suspeito?',
    [
      {
        text: 'O intruso que entrou pela porta dos fundos.',
        onSelect: () => {
          mission.complete('choose_suspect');
          mission.complete('resolve_case');
          alert('Você conectou as pegadas, a maçaneta e a mancha de sangue: o intruso agiu sozinho — mas o símbolo escondido sugere que Red John pode estar por trás de tudo isso.');
        },
      },
      {
        text: 'Alguém próximo da vítima, ligado à carta de ameaça.',
        onSelect: () => {
          mission.complete('choose_suspect');
          mission.complete('resolve_case');
          alert('Você aponta um conhecido da vítima como autor da ameaça — mas Lisbon nota que isso não explica o símbolo escondido atrás do quadro...');
        },
      },
      { text: 'Ainda não tenho certeza.', close: true },
    ]);
}

// ---------------------------------------------------------------
// Minimapa (desenhado em canvas 2D simples)
// ---------------------------------------------------------------
const minimapCanvas = document.getElementById('minimap');
const mmCtx = minimapCanvas.getContext('2d');
const MM_SCALE = 0.55;

function drawMinimap() {
  const w = minimapCanvas.width, h = minimapCanvas.height;
  mmCtx.clearRect(0, 0, w, h);
  mmCtx.fillStyle = 'rgba(5,7,11,0.9)';
  mmCtx.fillRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2;
  const toMap = (x, z) => [cx + x * MM_SCALE, cy + z * MM_SCALE];

  // escritório
  mmCtx.fillStyle = 'rgba(47,58,74,0.9)';
  let [ox, oz] = toMap(world.officeOrigin.x, world.officeOrigin.z);
  mmCtx.fillRect(ox - 14, oz - 11, 28, 22);

  // casa do crime
  mmCtx.fillStyle = 'rgba(140,31,40,0.55)';
  let [hx, hz] = toMap(world.houseOrigin.x, world.houseOrigin.z);
  mmCtx.fillRect(hx - 12, hz - 10, 24, 20);

  // jogador
  const [px, pz] = toMap(player.position.x, player.position.z);
  mmCtx.fillStyle = '#c9a35a';
  mmCtx.beginPath();
  mmCtx.arc(px, pz, 4, 0, Math.PI * 2);
  mmCtx.fill();

  // direção do jogador
  const dirX = Math.sin(player.yaw) * 8, dirZ = Math.cos(player.yaw) * 8;
  mmCtx.strokeStyle = '#c9a35a';
  mmCtx.beginPath();
  mmCtx.moveTo(px, pz);
  mmCtx.lineTo(px + dirX, pz + dirZ);
  mmCtx.stroke();
}

// ---------------------------------------------------------------
// Painéis (caderno, dedução, missão, pausa)
// ---------------------------------------------------------------
const panels = ['notebook-panel', 'deduction-panel', 'mission-panel', 'pause-menu'];
function closeAllPanels() {
  panels.forEach(id => document.getElementById(id).classList.add('hidden'));
}
function openPanel(id) {
  closeAllPanels();
  document.getElementById(id).classList.remove('hidden');
}
document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => document.getElementById(btn.dataset.close).classList.add('hidden'));
});

document.getElementById('btn-notebook').addEventListener('click', () => { investigation.refresh(); openPanel('notebook-panel'); });
document.getElementById('btn-deduction').addEventListener('click', () => { deduction.renderPanel(); openPanel('deduction-panel'); });
document.getElementById('btn-objectives').addEventListener('click', () => { mission.renderPanel(); openPanel('mission-panel'); });
document.getElementById('btn-resume').addEventListener('click', () => closeAllPanels());
document.getElementById('btn-save').addEventListener('click', () => {
  const ok = saveGame(gameState);
  alert(ok ? 'Progresso salvo com sucesso.' : 'Não foi possível salvar o progresso.');
});

// ---------------------------------------------------------------
// Teclado: interações e menu
// ---------------------------------------------------------------
let paused = false;
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyE') handleInteractKey();
  if (e.code === 'KeyF') handleClueKey();
  if (e.code === 'KeyQ') mentalist.toggle();
  if (e.code === 'Escape') {
    const pauseMenu = document.getElementById('pause-menu');
    if (pauseMenu.classList.contains('hidden')) {
      openPanel('pause-menu');
    } else {
      closeAllPanels();
    }
    document.exitPointerLock?.();
  }
});

// entra na cena do crime pela primeira vez -> objetivo "go_crime_scene"
function checkAreaObjectives() {
  if (player.position.x > world.houseOrigin.x - 14 && !mission.isDone('go_crime_scene') && gameState.flags.missionStarted) {
    mission.complete('go_crime_scene');
  }
  if (mentalist.wasUsed) mission.complete('use_mentalist_mode');
}

// ---------------------------------------------------------------
// Loop principal
// ---------------------------------------------------------------
const clock = new THREE.Clock();
let running = false;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!running) return;

  const anyPanelOpen = panels.some(id => !document.getElementById(id).classList.contains('hidden'));
  const gameplayActive = !dialogue.isActive() && !anyPanelOpen;

  if (gameplayActive) {
    player.update(dt, tpCamera.getYaw(), world.collidables);
  }
  tpCamera.update(player.position, dt);

  Object.values(npcs).forEach(npc => npc.update(dt, player.position));
  mentalist.update(dt);

  if (gameplayActive) {
    updateInteractIndicator();
    checkAreaObjectives();
  } else {
    interactIndicator.classList.add('hidden');
  }

  drawMinimap();
  renderer.render(scene, camera);
}
animate();

// ---------------------------------------------------------------
// Tela de abertura / novo jogo / continuar
// ---------------------------------------------------------------
const startScreen = document.getElementById('start-screen');
const hud = document.getElementById('hud');

if (hasSave()) {
  document.getElementById('btn-continue').style.display = 'block';
}

// IMPORTANTE: os sistemas (investigation, mission, deduction) guardam uma
// referência ao MESMO objeto `gameState`. Por isso, tanto para "novo jogo"
// quanto para "continuar", mutamos o objeto existente em vez de trocar a
// referência — assim todos os sistemas continuam sincronizados.
document.getElementById('btn-start').addEventListener('click', () => {
  Object.assign(gameState, createFreshState());
  gameState.mission = createDefaultMission();
  talkedSuspects.clear();
  mission.refreshHUD();
  beginGame();
});

document.getElementById('btn-continue').addEventListener('click', () => {
  const loaded = loadGame();
  if (loaded) Object.assign(gameState, loaded);
  mission.refreshHUD();
  beginGame();
});

function beginGame() {
  investigation.refresh();
  mission.renderPanel();
  startScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  running = true;
}
