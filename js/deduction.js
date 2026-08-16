// deduction.js
// Quadro de dedução: o jogador seleciona duas pistas do caderno e, se a
// combinação for válida, uma nova conclusão é revelada — podendo destravar
// objetivos da missão (ex.: encontrar a contradição nos depoimentos).

const COMBINATIONS = [
  {
    pair: ['pegadas', 'sangue'],
    conclusion: 'As pegadas de lama levam direto até a mancha de sangue — o intruso esteve perto da vítima no momento do crime.',
    unlock: null,
  },
  {
    pair: ['carta', 'fotografia'],
    conclusion: 'A carta de ameaça e a fotografia antiga mostram a mesma caligrafia — a vítima conhecia o autor da ameaça.',
    unlock: null,
  },
  {
    pair: ['impressoes', 'pegadas'],
    conclusion: 'As impressões digitais na maçaneta combinam com o trajeto das pegadas: o suspeito entrou e saiu pela porta dos fundos.',
    unlock: 'find_contradiction',
  },
  {
    pair: ['simbolo_redjohn', 'carta'],
    conclusion: 'O símbolo escondido atrás do quadro e o tom da carta de ameaça sugerem a mesma origem: isto pode ser obra de Red John.',
    unlock: 'find_contradiction',
  },
];

export class DeductionSystem {
  constructor(gameState, missionSystem) {
    this.state = gameState; // gameState.deductions: array de conclusões já feitas
    this.missionSystem = missionSystem;
    this.cluesEl = document.getElementById('deduction-clues');
    this.conclusionsEl = document.getElementById('deduction-conclusions');
    this.deduceBtn = document.getElementById('btn-deduce');
    this.selected = [];

    this.deduceBtn.addEventListener('click', () => this._tryDeduce());
  }

  renderPanel() {
    this.cluesEl.innerHTML = '';
    this.state.clues.forEach(c => {
      const chip = document.createElement('div');
      chip.className = 'deduction-chip' + (this.selected.includes(c.id) ? ' selected' : '');
      chip.textContent = c.name;
      chip.onclick = () => this._toggleSelect(c.id, chip);
      this.cluesEl.appendChild(chip);
    });
    this._renderConclusions();
  }

  _toggleSelect(id, chipEl) {
    const idx = this.selected.indexOf(id);
    if (idx >= 0) {
      this.selected.splice(idx, 1);
      chipEl.classList.remove('selected');
    } else {
      if (this.selected.length >= 2) return; // só duas pistas por vez
      this.selected.push(id);
      chipEl.classList.add('selected');
    }
    this.deduceBtn.disabled = this.selected.length !== 2;
  }

  _tryDeduce() {
    if (this.selected.length !== 2) return;
    const [a, b] = this.selected;
    const match = COMBINATIONS.find(c =>
      (c.pair[0] === a && c.pair[1] === b) || (c.pair[0] === b && c.pair[1] === a));

    if (match && !this.state.deductions.includes(match.conclusion)) {
      this.state.deductions.push(match.conclusion);
      if (match.unlock) this.missionSystem.complete(match.unlock);
    } else if (!match) {
      this.state.deductions.push('Essas pistas não parecem estar conectadas. Tente outra combinação.');
    }

    this.selected = [];
    this.deduceBtn.disabled = true;
    this.renderPanel();
  }

  _renderConclusions() {
    this.conclusionsEl.innerHTML = '';
    this.state.deductions.forEach(text => {
      const div = document.createElement('div');
      div.className = 'conclusion-entry';
      div.textContent = text;
      this.conclusionsEl.appendChild(div);
    });
  }
}
