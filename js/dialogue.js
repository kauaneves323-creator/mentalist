// dialogue.js
// Sistema de diálogos: árvores de conversa por personagem + controlador de UI.
// Cada nó de diálogo tem um texto e opções; cada opção pode levar a outro nó,
// executar uma ação (flag, missão) ou encerrar a conversa.

const portraitColors = {
  lisbon: '#2c3648', cho: '#1e242e', rigsby: '#3a3126', vanpelt: '#40301c',
  jane: '#9098a3', redjohn: '#8c1f28',
};

function portraitDataURL(id, initial) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = portraitColors[id] || '#232c3a';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#c9a35a';
  ctx.font = 'bold 64px Georgia';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initial, 64, 68);
  return canvas.toDataURL();
}

/**
 * Árvores de diálogo. `state` é o GameState global — usado nas condições
 * "when" e nas ações "do", permitindo que o progresso da missão influencie
 * o que os personagens dizem.
 */
export function buildDialogueTrees(gameState) {
  return {
    lisbon: {
      portrait: portraitDataURL('lisbon', 'L'),
      start: () => gameState.flags.missionStarted ? 'followup' : 'intro',
      nodes: {
        intro: {
          text: 'Jane, temos um novo caso. Uma vítima foi encontrada esta manhã na Casa Miller.',
          options: [
            { text: 'Já sei quem fez isso.', next: 'joke' },
            { text: 'Vamos examinar a cena.', action: 'start_mission', next: 'brief' },
            { text: 'O que sabemos sobre a vítima?', next: 'victim_info' },
          ],
        },
        joke: {
          text: 'Você ainda nem viu a cena do crime, Jane. Tente se conter, pelo menos até chegarmos lá.',
          options: [
            { text: 'Só estou economizando tempo, Lisbon. Vamos.', action: 'start_mission', next: 'brief' },
          ],
        },
        victim_info: {
          text: 'David Miller, 42 anos. Encontrado morto em casa pela esposa. Sem sinais claros de arrombamento.',
          options: [
            { text: 'Entendido. Vamos até lá.', action: 'start_mission', next: 'brief' },
          ],
        },
        brief: {
          text: 'A casa fica do outro lado da rua. Cho e Rigsby já estão isolando a área. Encontre pistas e fale com os suspeitos.',
          options: [{ text: '(Encerrar conversa)', next: null }],
        },
        followup: {
          text: gameState.flags.caseSolved
            ? 'Bom trabalho no caso Miller, Jane. Como sempre, um pouco de teatro, mas resultado.'
            : 'Como está a investigação na Casa Miller? Encontrou algo?',
          options: [
            { text: gameState.clues.length > 0 ? `Já tenho ${gameState.clues.length} pista(s).` : 'Ainda estou procurando.', next: null },
            { text: '(Encerrar conversa)', next: null },
          ],
        },
      },
    },

    cho: {
      portrait: portraitDataURL('cho', 'C'),
      start: () => 'main',
      nodes: {
        main: {
          text: 'Não toquei em nada. A esposa disse que ouviu um barulho às 23h e depois silêncio.',
          options: [
            { text: 'Alguma testemunha na vizinhança?', next: 'witness' },
            { text: 'Obrigado, Cho.', next: null },
          ],
        },
        witness: {
          text: 'Um vizinho viu um carro escuro saindo da rua por volta da meia-noite. Sem placa registrada.',
          options: [{ text: 'Bom saber. Vou dar uma olhada na casa.', next: null }],
        },
      },
    },

    rigsby: {
      portrait: portraitDataURL('rigsby', 'R'),
      start: () => 'main',
      nodes: {
        main: {
          text: 'A porta dos fundos estava destrancada. Pode ter sido alguém que a vítima conhecia.',
          options: [
            { text: 'Achou alguma pista lá fora?', next: 'clue_hint' },
            { text: 'Valeu.', next: null },
          ],
        },
        clue_hint: {
          text: 'Tem pegadas de lama entrando pela sala. E aquela maçaneta pode ter impressões digitais.',
          options: [{ text: 'Vou verificar.', next: null }],
        },
      },
    },

    vanpelt: {
      portrait: portraitDataURL('vanpelt', 'V'),
      start: () => 'main',
      nodes: {
        main: {
          text: 'Cruzei os registros da vítima. Ele recebeu ameaças por carta nos últimos meses.',
          options: [
            { text: 'Isso pode ter relação com Red John?', next: 'redjohn_hint' },
            { text: 'Entendido, obrigado.', next: null },
          ],
        },
        redjohn_hint: {
          text: 'Não sei ainda... mas se houver um símbolo desenhado em algum lugar da casa, saberemos.',
          options: [{ text: 'Vou procurar com atenção.', next: null }],
        },
      },
    },
  };
}

export class DialogueController {
  constructor(gameState, onAction) {
    this.state = gameState;
    this.onAction = onAction; // callback(actionName)
    this.trees = buildDialogueTrees(gameState);

    this.box = document.getElementById('dialogue-box');
    this.nameEl = document.getElementById('dialogue-name');
    this.textEl = document.getElementById('dialogue-text');
    this.optionsEl = document.getElementById('dialogue-options');
    this.portraitEl = document.getElementById('dialogue-portrait');

    this.active = false;
    this.currentTreeId = null;
  }

  isActive() { return this.active; }

  start(npcId, displayName) {
    // reconstruye árvores para refletir o estado mais recente (flags/pistas)
    this.trees = buildDialogueTrees(this.state);
    const tree = this.trees[npcId];
    if (!tree) return;
    this.currentTreeId = npcId;
    this.active = true;
    this.box.classList.remove('hidden');
    this.portraitEl.style.backgroundImage = `url(${tree.portrait})`;
    this.nameEl.textContent = displayName;
    this._renderNode(tree.start());
    document.exitPointerLock?.();
  }

  _renderNode(nodeId) {
    if (nodeId === null || nodeId === undefined) {
      this.close();
      return;
    }
    const tree = this.trees[this.currentTreeId];
    const node = tree.nodes[nodeId];
    if (!node) { this.close(); return; }

    this.textEl.textContent = typeof node.text === 'function' ? node.text() : node.text;
    this.optionsEl.innerHTML = '';
    node.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.textContent = opt.text;
      btn.onclick = () => {
        if (opt.action && this.onAction) this.onAction(opt.action, this.currentTreeId);
        this._renderNode(opt.next);
      };
      this.optionsEl.appendChild(btn);
    });
  }

  close() {
    this.active = false;
    this.box.classList.add('hidden');
    this.currentTreeId = null;
  }

  /**
   * Exibe uma "conversa" avulsa que não faz parte de uma árvore de NPC —
   * usada para narração de objetos interativos (mural, corpo, mesa de provas).
   * options: [{ text, onSelect }]
   */
  showCustom(name, initial, text, options) {
    this.currentTreeId = null;
    this.active = true;
    this.box.classList.remove('hidden');
    this.portraitEl.style.backgroundImage = `url(${portraitDataURL('jane', initial)})`;
    this.nameEl.textContent = name;
    this.textEl.textContent = text;
    this.optionsEl.innerHTML = '';
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.textContent = opt.text;
      btn.onclick = () => {
        opt.onSelect?.();
        if (opt.close !== false) this.close();
      };
      this.optionsEl.appendChild(btn);
    });
    document.exitPointerLock?.();
  }
}
