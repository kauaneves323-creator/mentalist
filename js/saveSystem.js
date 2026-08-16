// saveSystem.js
// Salvamento simples usando LocalStorage: guarda pistas coletadas, missão,
// deduções feitas e flags de diálogo/progresso.

const SAVE_KEY = 'mentalista_save_v1';

export function saveGame(gameState) {
  try {
    const payload = JSON.stringify(gameState);
    localStorage.setItem(SAVE_KEY, payload);
    return true;
  } catch (e) {
    console.warn('Falha ao salvar o jogo:', e);
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Falha ao carregar o jogo:', e);
    return null;
  }
}

export function hasSave() {
  return !!localStorage.getItem(SAVE_KEY);
}

export function createFreshState() {
  return {
    clues: [],
    deductions: [],
    flags: {
      missionStarted: false,
      caseSolved: false,
    },
    mission: null, // preenchido pelo MissionSystem na primeira vez
  };
}
