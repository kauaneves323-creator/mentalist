// missions.js
// Define a missão principal da primeira versão: "O Assassinato da Casa Miller".
// Os objetivos avançam conforme o jogador realiza ações no mundo
// (falar com personagens, achar pistas, usar a habilidade mentalista, etc).

const MAIN_MISSION = {
  id: 'casa_miller',
  title: 'O Assassinato da Casa Miller',
  objectives: [
    { id: 'talk_lisbon', text: 'Falar com Teresa Lisbon', done: false },
    { id: 'go_crime_scene', text: 'Ir até a cena do crime', done: false },
    { id: 'examine_body', text: 'Examinar o corpo', done: false },
    { id: 'find_5_clues', text: 'Encontrar pelo menos 5 pistas', done: false },
    { id: 'talk_suspects', text: 'Conversar com os suspeitos (Cho, Rigsby, Van Pelt)', done: false },
    { id: 'use_mentalist_mode', text: 'Usar a habilidade Observação Mentalista', done: false },
    { id: 'find_contradiction', text: 'Descobrir a contradição nos depoimentos (quadro de dedução)', done: false },
    { id: 'choose_suspect', text: 'Escolher o principal suspeito no mural', done: false },
    { id: 'resolve_case', text: 'Resolver o caso', done: false },
  ],
};

/** Cria uma cópia nova do estado inicial da missão principal (usado ao começar um novo jogo). */
export function createDefaultMission() {
  return {
    id: MAIN_MISSION.id,
    title: MAIN_MISSION.title,
    started: false,
    completed: false,
    objectives: MAIN_MISSION.objectives.map(o => ({ ...o })),
  };
}

export class MissionSystem {
  constructor(gameState, hooks) {
    this.state = gameState; // gameState.mission: { id, objectives: [{id, done}], started, completed }
    this.hooks = hooks;     // { onObjectiveComplete(id), onMissionComplete() }
    this.objectiveTextEl = document.getElementById('objective-text');
    this.missionBody = document.getElementById('mission-body');
    this.missionTitleEl = document.getElementById('mission-title');

    if (!this.state.mission) {
      this.state.mission = createDefaultMission();
    }
    this._updateHUDObjective();
  }

  /** Atualiza o texto de objetivo do HUD — chamado externamente após carregar/reiniciar o estado. */
  refreshHUD() { this._updateHUDObjective(); }

  start() {
    if (this.state.mission.started) return;
    this.state.mission.started = true;
    this._updateHUDObjective();
    this.renderPanel();
  }

  complete(objectiveId) {
    const obj = this.state.mission.objectives.find(o => o.id === objectiveId);
    if (!obj || obj.done) return;
    obj.done = true;
    this.hooks?.onObjectiveComplete?.(objectiveId);
    this._updateHUDObjective();
    this.renderPanel();
    this._checkMissionComplete();
  }

  isDone(objectiveId) {
    return !!this.state.mission.objectives.find(o => o.id === objectiveId)?.done;
  }

  _checkMissionComplete() {
    const all = this.state.mission.objectives.filter(o => o.id !== 'resolve_case');
    if (all.every(o => o.done) && !this.isDone('resolve_case')) {
      // pronto para resolver — mas "resolve_case" só é marcado manualmente no mural
    }
    if (this.state.mission.objectives.every(o => o.done) && !this.state.mission.completed) {
      this.state.mission.completed = true;
      this.hooks?.onMissionComplete?.();
    }
  }

  _updateHUDObjective() {
    if (!this.state.mission.started) {
      this.objectiveTextEl.textContent = 'Fale com Teresa Lisbon no escritório.';
      return;
    }
    const next = this.state.mission.objectives.find(o => !o.done);
    this.objectiveTextEl.textContent = next
      ? next.text
      : 'Caso resolvido! Volte para falar com a equipe.';
  }

  renderPanel() {
    this.missionTitleEl.textContent = this.state.mission.title;
    this.missionBody.innerHTML = '';
    this.state.mission.objectives.forEach(o => {
      const div = document.createElement('div');
      div.className = 'mission-objective' + (o.done ? ' done' : '');
      div.innerHTML = `<span class="obj-mark">${o.done ? '✔' : '○'}</span><span>${o.text}</span>`;
      this.missionBody.appendChild(div);
    });
  }
}
