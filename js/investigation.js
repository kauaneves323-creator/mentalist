// investigation.js
// Sistema de investigação: registrar pistas no caderno, mostrar notificação
// ao encontrar uma pista, e renderizar o painel do caderno.

export class InvestigationSystem {
  constructor(gameState) {
    this.state = gameState; // gameState.clues: array de ids já coletados
    this.notebookBody = document.getElementById('notebook-body');
    this.toast = document.getElementById('clue-toast');
    this.toastName = document.getElementById('clue-toast-name');
    this.clueCountEl = document.getElementById('clue-count');
    this._toastTimer = null;
  }

  hasClue(id) {
    return this.state.clues.some(c => c.id === id);
  }

  /** Registra uma pista encontrada no mundo (clueDef vem de maps.js). */
  collectClue(clueDef) {
    if (this.hasClue(clueDef.id)) return false;
    this.state.clues.push({ id: clueDef.id, name: clueDef.name, desc: clueDef.desc, type: clueDef.type });
    this._showToast(clueDef.name);
    this._renderNotebook();
    this.clueCountEl.textContent = String(this.state.clues.length);
    return true;
  }

  _showToast(name) {
    this.toastName.textContent = name;
    this.toast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toast.classList.add('hidden'), 2600);
  }

  _renderNotebook() {
    if (this.state.clues.length === 0) {
      this.notebookBody.innerHTML = '<p class="empty-msg">Nenhuma pista encontrada ainda. Explore a cena do crime.</p>';
      return;
    }
    this.notebookBody.innerHTML = '';
    this.state.clues.forEach(c => {
      const div = document.createElement('div');
      div.className = 'clue-entry';
      div.innerHTML = `
        <div class="clue-name">${c.name}</div>
        <div class="clue-desc">${c.desc}</div>
        <div class="clue-loc">Categoria: ${c.type}</div>
      `;
      this.notebookBody.appendChild(div);
    });
  }

  refresh() { this._renderNotebook(); this.clueCountEl.textContent = String(this.state.clues.length); }
}
