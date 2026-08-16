# O Mentalista — Investigações (jogo 3D fã-feito, inspirado em *The Mentalist*)

Protótipo jogável em **Three.js** puro (sem build step), em terceira pessoa,
com investigação, diálogos, uma habilidade especial e um caso completo
investigável de ponta a ponta.

> Este é um projeto de fã, não-comercial, feito para fins de estudo e
> entretenimento pessoal. Os nomes dos personagens são uma homenagem à série
> *The Mentalist* (Warner Bros./CBS); nenhum modelo 3D, textura ou áudio
> original da série é usado — todo o visual é geométrico e estilizado.

## Como rodar

1. Abra a pasta `mentalista-game` no VS Code.
2. Instale a extensão **Live Server**.
3. Clique com o botão direito em `index.html` → **Open with Live Server**.
4. O Three.js é carregado via CDN (`unpkg.com`) através de um *import map* —
   é necessário estar conectado à internet na primeira vez.

Não é necessário `npm install` nem qualquer build step.

## Controles

| Tecla | Ação |
|---|---|
| `W A S D` | Mover Patrick Jane |
| `Shift` | Correr |
| Mouse (clique para travar o cursor) | Girar a câmera em terceira pessoa |
| `E` | Interagir (falar com NPCs, examinar objetos) |
| `F` | Analisar pista física próxima |
| `Q` | Ativar/desativar Observação Mentalista |
| `Esc` | Abrir/fechar menu de pausa |

## O que já está implementado (primeira versão)

- Um mundo 3D único contendo **dois locais conectados por uma rua**: o
  Escritório da Equipe e a cena do crime (Casa Miller) — cumprindo o
  requisito de pelo menos um mapa jogável e uma cena de crime.
- Patrick Jane controlável, com modelo estilizado, animação de caminhada/corrida
  e colisão simples contra paredes e móveis.
- Câmera em terceira pessoa com *pointer lock* (clique para travar o mouse).
- Quatro NPCs da equipe (Lisbon, Cho, Rigsby, Van Pelt) com modelo próprio,
  rotina de patrulha simples, animação idle e comportamento de olhar para o
  jogador quando ele se aproxima.
- Sistema de diálogos com árvore de opções por personagem.
- Sistema de pistas: pegadas, carta, fotografia, mancha de sangue, impressões
  digitais e um símbolo de Red John **escondido**, só revelado durante a
  Observação Mentalista.
- Caderno de investigação (`📓`), que lista todas as pistas coletadas.
- Habilidade **Observação Mentalista** (`Q`): dessatura a tela, faz pistas
  brilharem e revela pistas escondidas — com barra de energia e recarga.
- Quadro de dedução (`🧩`): conecta pares de pistas coletadas em conclusões,
  algumas das quais destravam objetivos da missão.
- Missão completa e investigável: **"O Assassinato da Casa Miller"**, com 9
  objetivos sequenciais, do primeiro contato com Lisbon até resolver o caso
  no mural de investigação (com duas conclusões possíveis).
- HUD com objetivo atual, contador de pistas, barra de energia, minimapa e
  indicador de interação.
- Salvamento e carregamento de progresso via `LocalStorage` (pistas, missão,
  deduções e flags de diálogo).

## O que ainda não está implementado (roteiro para expandir)

A especificação original pede um jogo muito mais amplo do que cabe em uma
primeira entrega. Ficaram fora desta versão, como próximos passos sugeridos:

- Os mapas **Cidade** (área urbana com NPCs ambientes) e **Local Secreto de
  Red John** (desbloqueado ao fim da campanha).
- Áudio (música ambiente, passos, efeitos de interação/pista, tema do modo
  mentalista).
- Pós-processamento (bloom, reflexos, partículas) — hoje o jogo usa apenas
  neblina e um filtro CSS de dessaturação para a habilidade especial.
- Sistema de capítulos/campanha com múltiplos casos e conquistas.
- Detecção formal de contradições em depoimentos (hoje simplificada pelo
  Quadro de Dedução).
- Modelos 3D mais detalhados (atualmente geométricos/estilizados, sem
  malhas externas ou texturas de personagem).

## Estrutura do projeto

```
/mentalista-game
│
├── index.html          Estrutura da página + toda a interface (HUD, diálogo, painéis)
├── style.css            Tema visual noir policial
├── main.js               Orquestrador: loop de jogo, interação, ligação da UI
│
├── /js
│   ├── player.js          Modelo e movimentação de Patrick Jane
│   ├── camera.js           Câmera em terceira pessoa (pointer lock)
│   ├── maps.js              Construção do mundo (escritório + cena do crime)
│   ├── npcs.js               NPCs da equipe (modelo, patrulha, olhar para o jogador)
│   ├── dialogue.js            Árvores de diálogo + controlador de UI
│   ├── investigation.js        Caderno de investigação / coleta de pistas
│   ├── missions.js              Missão "O Assassinato da Casa Miller"
│   ├── deduction.js              Quadro de dedução (conecta pistas)
│   ├── mentalistMode.js           Habilidade Observação Mentalista
│   └── saveSystem.js               Salvamento em LocalStorage
│
└── /assets
    ├── models   (reservado para expansão futura)
    ├── textures (reservado para expansão futura)
    ├── sounds   (reservado para expansão futura — áudio ainda não implementado)
    └── images   (reservado para expansão futura)
```

## Como jogar a missão do início ao fim

1. Comece no escritório. Fale com **Teresa Lisbon** (`E`) e escolha
   "Vamos examinar a cena." para iniciar a missão.
2. Siga pela rua até a **Casa Miller**, à direita do mapa.
3. Examine o **corpo da vítima** (`E`).
4. Explore a casa e analise as pistas com `F`: pegadas, carta, fotografia,
   mancha de sangue e impressões digitais. Ative a Observação Mentalista
   (`Q`) perto do quadro na parede para revelar o símbolo escondido de Red
   John.
5. Volte ao escritório e converse com **Cho**, **Rigsby** e **Van Pelt**.
6. Abra o **Quadro de Dedução** (`🧩`) e conecte pares de pistas relacionadas
   — por exemplo, impressões digitais + pegadas.
7. Volte ao **Mural de Investigação** no escritório e escolha o suspeito
   principal para resolver o caso.
