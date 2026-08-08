import * as d3 from 'd3';

const LOOP_MS = 10000;
const STEPS = [
  {
    id: 'matrix',
    label: 'Payoff matrix',
    detail: 'Two players choose Cooperate or Defect. Each cell shows (Player A, Player B) payoffs.',
  },
  {
    id: 'row-br',
    label: 'A best responses',
    detail: 'Whatever B does, Player A earns more by Defecting — Defect is a dominant strategy.',
  },
  {
    id: 'col-br',
    label: 'B best responses',
    detail: 'Player B faces the same incentives — Defect is best no matter what A plays.',
  },
  {
    id: 'nash',
    label: 'Nash equilibrium',
    detail: 'Mutual Defection (1, 1) is the only Nash equilibrium — neither player can improve by switching alone.',
  },
];

const ROWS = ['Cooperate', 'Defect'];
const COLS = ['Cooperate', 'Defect'];
const PAYOFFS = [
  [
    [3, 3],
    [0, 5],
  ],
  [
    [5, 0],
    [1, 1],
  ],
];

const W = 520;
const H = 340;
const CELL = 88;
const ORIGIN = { x: 130, y: 72 };

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function stepIndex(t) {
  const s = t * STEPS.length;
  return Math.min(STEPS.length - 1, Math.floor(s));
}

function stepProgress(t) {
  const s = t * STEPS.length;
  return clamp01(s - Math.floor(s));
}

function isRowBest(i, j) {
  return PAYOFFS[i][j][0] === Math.max(PAYOFFS[0][j][0], PAYOFFS[1][j][0]);
}

function isColBest(i, j) {
  return PAYOFFS[i][j][1] === Math.max(PAYOFFS[i][0][1], PAYOFFS[i][1][1]);
}

function cellPos(i, j) {
  return { x: ORIGIN.x + j * CELL, y: ORIGIN.y + i * CELL };
}

function renderMatrix(activeStep, progress, selected) {
  const showRowBr = activeStep >= 1;
  const showColBr = activeStep >= 2;
  const showNash = activeStep >= 3;
  const nashPulse = showNash ? 0.55 + 0.45 * Math.sin(progress * Math.PI * 2) : 0;

  let cells = '';
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      const { x, y } = cellPos(i, j);
      const [a, b] = PAYOFFS[i][j];
      const rowBest = showRowBr && isRowBest(i, j);
      const colBest = showColBr && isColBest(i, j);
      const isNash = i === 1 && j === 1;
      const isSelected = selected && selected[0] === i && selected[1] === j;
      let fill = '#ffffff';
      let stroke = '#e3e3e8';
      let strokeW = 2;

      if (rowBest && colBest) fill = 'rgba(196, 30, 58, 0.12)';
      else if (rowBest) fill = 'rgba(37, 99, 235, 0.1)';
      else if (colBest) fill = 'rgba(124, 58, 237, 0.1)';

      if (isNash && showNash) {
        fill = `rgba(196, 30, 58, ${0.14 + nashPulse * 0.18})`;
        stroke = '#c41e3a';
        strokeW = 3 + nashPulse * 1.5;
      }
      if (isSelected) {
        stroke = '#2563eb';
        strokeW = 3;
      }

      cells += `<g transform="translate(${x},${y})" class="pd-cell" data-i="${i}" data-j="${j}" style="cursor:pointer">
        <rect width="${CELL}" height="${CELL}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>
        <text x="${CELL / 2}" y="${CELL / 2 - 4}" text-anchor="middle" font-size="18" font-weight="650" fill="#1a1a1a">${a}, ${b}</text>
        <text x="${CELL / 2}" y="${CELL / 2 + 16}" text-anchor="middle" font-size="10" fill="#666">(${ROWS[i].slice(0, 1)}, ${COLS[j].slice(0, 1)})</text>
        ${rowBest && !colBest ? `<text x="${CELL - 8}" y="14" text-anchor="end" font-size="9" font-weight="700" fill="#2563eb">A↑</text>` : ''}
        ${colBest && !rowBest ? `<text x="8" y="${CELL - 8}" font-size="9" font-weight="700" fill="#7c3aed">B↑</text>` : ''}
        ${rowBest && colBest ? `<text x="${CELL / 2}" y="14" text-anchor="middle" font-size="9" font-weight="700" fill="#c41e3a">Nash</text>` : ''}
      </g>`;
    }
  }

  const rowLabels = ROWS.map(
    (label, i) =>
      `<text x="${ORIGIN.x - 14}" y="${ORIGIN.y + i * CELL + CELL / 2 + 4}" text-anchor="end" font-size="11" font-weight="600" fill="#555">A: ${label}</text>`,
  ).join('');

  const colLabels = COLS.map(
    (label, j) =>
      `<text x="${ORIGIN.x + j * CELL + CELL / 2}" y="${ORIGIN.y - 14}" text-anchor="middle" font-size="11" font-weight="600" fill="#555">B: ${label}</text>`,
  ).join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="chart">
    <defs>
      <linearGradient id="pd-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fafafa"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" rx="12" fill="url(#pd-bg)"/>
    <text x="${W / 2}" y="28" text-anchor="middle" font-size="12" font-weight="650" fill="#1a1a1a">Standard prisoner's dilemma payoffs</text>
    ${colLabels}
    ${rowLabels}
    ${cells}
    <g transform="translate(${ORIGIN.x + CELL - 4}, ${ORIGIN.y + CELL - 4})" opacity="${showNash ? 0.85 + nashPulse * 0.15 : 0}">
      <circle r="14" fill="none" stroke="#c41e3a" stroke-width="2" opacity="0.5"/>
      <path d="M -5 -2 L 0 3 L 8 -6" fill="none" stroke="#c41e3a" stroke-width="2.5" stroke-linecap="round"/>
    </g>
  </svg>`;
}

const app = d3.select('#app');
app.html(`
  <div class="pipeline-shell screenshot-target">
    <div class="pipeline-header">
      <div>
        <p class="pipeline-kicker">Game theory</p>
        <h2 class="pipeline-title">Finding the Nash equilibrium</h2>
      </div>
      <p class="pipeline-hint">Auto-plays · click a cell</p>
    </div>
    <div id="pd-stage" class="chart-viewport"></div>
    <p class="hint" id="pd-caption">${STEPS[0].detail}</p>
    <div class="war-steps" id="pd-steps"></div>
  </div>`);

const stage = app.select('#pd-stage');
const caption = document.getElementById('pd-caption');
const stepsEl = document.getElementById('pd-steps');

stepsEl.innerHTML = STEPS.map(
  (s, i) =>
    `<button type="button" class="pipeline-step-btn${i === 0 ? ' is-active' : ''}" data-step="${i}">
       <span class="pipeline-step-num">${i + 1}</span>${s.label}
     </button>`,
).join('');

let manualStep = null;
let selected = null;
let paused = false;

function setStep(i, fromUser = false) {
  if (fromUser) {
    manualStep = i;
    paused = true;
  }
  caption.textContent = STEPS[i].detail;
  stepsEl.querySelectorAll('.pipeline-step-btn').forEach((btn, idx) => {
    btn.classList.toggle('is-active', idx === i);
  });
}

function renderFrame(t) {
  const step = manualStep ?? stepIndex(t);
  const progress = manualStep != null ? 0.5 : stepProgress(t);
  stage.html(renderMatrix(step, progress, selected));
  setStep(step);

  stage.selectAll('.pd-cell').on('click', function () {
    const i = Number(this.getAttribute('data-i'));
    const j = Number(this.getAttribute('data-j'));
    selected = [i, j];
    paused = true;
    manualStep = 3;
    renderFrame(t);
  });
}

window.__onCaptureFrame = (frameIndex, frameCount) => {
  const loopT = frameCount <= 1 ? 0 : frameIndex / (frameCount - 1);
  manualStep = null;
  renderFrame(loopT);
};

let start = performance.now();

function tick(now) {
  if (window.__captureMode || paused) return;
  renderFrame(((now - start) % LOOP_MS) / LOOP_MS);
  requestAnimationFrame(tick);
}

stepsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-step]');
  if (!btn) return;
  setStep(Number(btn.dataset.step), true);
  renderFrame(((performance.now() - start) % LOOP_MS) / LOOP_MS);
});

renderFrame(0);
if (!window.__captureMode) requestAnimationFrame(tick);
