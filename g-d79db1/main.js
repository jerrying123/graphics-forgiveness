import * as d3 from 'd3';

const YOU_COLOR = '#16a34a';
const OPP_COLOR = '#c41e3a';

const STRATEGIES = [
  {
    id: 'tft',
    label: 'Tit for Tat',
    color: '#c41e3a',
    summary: 'Cooperate first, then copy whatever your opponent did last round.',
    traits: ['Nice', 'Retaliatory', 'Clear', 'Forgiving'],
  },
  {
    id: 'ac',
    label: 'Always Cooperate',
    color: '#16a34a',
    summary: 'Play cooperate every round — easy to exploit.',
    traits: ['Nice'],
  },
  {
    id: 'ad',
    label: 'Always Defect',
    color: '#64748b',
    summary: 'Play defect every round — punishes cooperators.',
    traits: ['Retaliatory'],
  },
  {
    id: 'rand',
    label: 'Random',
    color: '#7c3aed',
    summary: 'Cooperate or defect at random each round.',
    traits: [],
  },
  {
    id: 'grudger',
    label: 'Grudger',
    color: '#2563eb',
    summary: 'Cooperate until betrayed once, then defect forever.',
    traits: ['Nice', 'Retaliatory'],
  },
];

const PAYOFF = {
  CC: [3, 3],
  CD: [0, 5],
  DC: [5, 0],
  DD: [1, 1],
};

function strategyById(id) {
  return STRATEGIES.find((s) => s.id === id) ?? STRATEGIES[0];
}

function moveFor(strategyId, history, player, rng = Math.random, salt = 0) {
  const self = history.map((h) => (player === 'you' ? h.you : h.opp));
  const opp = history.map((h) => (player === 'you' ? h.opp : h.you));

  switch (strategyId) {
    case 'ac':
      return 'C';
    case 'ad':
      return 'D';
    case 'rand':
      return rng(salt) < 0.5 ? 'C' : 'D';
    case 'grudger':
      return opp.some((m) => m === 'D') ? 'D' : 'C';
    case 'tft':
    default:
      if (self.length === 0) return 'C';
      return opp[self.length - 1];
  }
}

function simulate(youId, oppId, rounds, rng = Math.random) {
  const history = [];
  for (let r = 0; r < rounds; r++) {
    const you = moveFor(youId, history, 'you', rng, r * 2 + 1);
    const opp = moveFor(oppId, history, 'opp', rng, r * 2 + 2);
    const key = `${you}${opp}`;
    const [youPts, oppPts] = PAYOFF[key];
    const youTotal = (history.at(-1)?.youTotal ?? 0) + youPts;
    const oppTotal = (history.at(-1)?.oppTotal ?? 0) + oppPts;
    history.push({ round: r + 1, you, opp, youPts, oppPts, youTotal, oppTotal });
  }
  return history;
}

function seededRng(seed) {
  let s = seed;
  return (salt = 0) => {
    s = (s * 1103515245 + 12345 + salt) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeOut(t) {
  return d3.easeCubicOut(t);
}

const app = d3.select('#app');
app.html(`
  <div class="pipeline-shell screenshot-target">
    <div class="pipeline-header">
      <div>
        <p class="pipeline-kicker">Iterative prisoner's dilemma</p>
        <h2 class="pipeline-title">Pick a strategy — watch it play out</h2>
      </div>
      <p class="pipeline-hint">Select strategies · set rounds · play</p>
    </div>
    <div class="tft-sim">
      <div class="tft-controls">
        <label class="tft-field">
          <span>Your strategy</span>
          <select id="you-strategy"></select>
        </label>
        <label class="tft-field">
          <span>Opponent</span>
          <select id="opp-strategy"></select>
        </label>
        <label class="tft-field tft-field-rounds">
          <span>Rounds <strong id="rounds-val">12</strong></span>
          <input type="range" id="rounds" min="5" max="20" value="12"/>
        </label>
        <button type="button" class="pipeline-step-btn is-active" id="play-btn">▶ Play rounds</button>
        <div class="tft-strategy-blurbs">
          <p class="tft-strategy-blurb tft-strategy-blurb--you" id="you-strategy-blurb"></p>
          <p class="tft-strategy-blurb tft-strategy-blurb--opp" id="opp-strategy-blurb"></p>
        </div>
      </div>
      <div class="tft-stage">
        <div class="tft-scoreboard">
          <div class="tft-score" id="you-score">
            <span class="tft-score-label">You</span>
            <span class="tft-score-num">0</span>
          </div>
          <div class="tft-score" id="opp-score">
            <span class="tft-score-label">Opponent</span>
            <span class="tft-score-num">0</span>
          </div>
        </div>
        <div class="tft-rounds-head">
          <span>Round</span><span>You</span><span>Opp</span><span>Payoff</span>
        </div>
        <div class="tft-rounds" id="rounds-list-wrap">
          <div class="tft-rounds-inner" id="rounds-list"></div>
        </div>
        <svg id="score-chart" viewBox="0 0 420 120" width="420" height="120"></svg>
      </div>
    </div>
    <p class="hint" id="footer-hint">Cooperate (C) or defect (D) each round — payoffs: both C → 3·3, both D → 1·1, mixed → 0·5 or 5·0.</p>
  </div>`);

const youSelect = document.getElementById('you-strategy');
const oppSelect = document.getElementById('opp-strategy');
const roundsInput = document.getElementById('rounds');
const roundsVal = document.getElementById('rounds-val');
const playBtn = document.getElementById('play-btn');
const roundsList = document.getElementById('rounds-list');
const youStrategyBlurb = document.getElementById('you-strategy-blurb');
const oppStrategyBlurb = document.getElementById('opp-strategy-blurb');
const youScoreEl = document.getElementById('you-score');
const oppScoreEl = document.getElementById('opp-score');
const scoreChart = d3.select('#score-chart');

for (const s of STRATEGIES) {
  youSelect.insertAdjacentHTML('beforeend', `<option value="${s.id}">${s.label}</option>`);
  oppSelect.insertAdjacentHTML(
    'beforeend',
    `<option value="${s.id}"${s.id === 'ad' ? '' : ''}>${s.label}</option>`
  );
}
youSelect.value = 'tft';
oppSelect.value = 'rand';

function formatStrategyBlurb(meta) {
  const traits = meta.traits.length
    ? `<span class="tft-traits">${meta.traits.map((t) => `<em>${t}</em>`).join(' · ')}</span>`
    : '';
  return `<strong>${meta.label}:</strong> ${meta.summary}${traits}`;
}

function updateBlurbs() {
  youStrategyBlurb.innerHTML = formatStrategyBlurb(strategyById(youSelect.value));
  oppStrategyBlurb.innerHTML = formatStrategyBlurb(strategyById(oppSelect.value));
}

function moveChip(move, color) {
  return `<span class="tft-chip" style="background:${move === 'C' ? '#dcfce7' : '#fee2e2'};color:${move === 'C' ? '#166534' : '#991b1b'};border-color:${color}">${move}</span>`;
}

function renderPartial(history, visibleCount, youMeta, oppMeta) {
  const visible = history.slice(0, visibleCount);
  const last = visible[visible.length - 1];

  youScoreEl.style.setProperty('--score-accent', YOU_COLOR);
  oppScoreEl.style.setProperty('--score-accent', OPP_COLOR);
  youScoreEl.querySelector('.tft-score-num').textContent = last ? last.youTotal : 0;
  oppScoreEl.querySelector('.tft-score-num').textContent = last ? last.oppTotal : 0;
  youScoreEl.querySelector('.tft-score-label').textContent = youMeta.label;
  oppScoreEl.querySelector('.tft-score-label').textContent = oppMeta.label;

  roundsList.innerHTML = visible
    .map(
      (row, i) => `<div class="tft-round-row${i === visible.length - 1 ? ' is-current' : ''}">
        <span>${row.round}</span>
        <span>${moveChip(row.you, YOU_COLOR)}</span>
        <span>${moveChip(row.opp, OPP_COLOR)}</span>
        <span class="tft-payoff">+${row.youPts} · +${row.oppPts}</span>
      </div>`
    )
    .join('');

  requestAnimationFrame(() => {
    roundsList.scrollTop = roundsList.scrollHeight;
  });

  scoreChart.selectAll('*').remove();
  if (visible.length < 2) return;

  const margin = { top: 12, right: 12, bottom: 22, left: 32 };
  const w = 420 - margin.left - margin.right;
  const h = 120 - margin.top - margin.bottom;
  const x = d3.scaleLinear().domain([1, history.length]).range([0, w]);
  const y = d3.scaleLinear().domain([0, d3.max(history, (d) => Math.max(d.youTotal, d.oppTotal)) || 5]).nice().range([h, 0]);
  const g = scoreChart.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const line = d3.line().x((d) => x(d.round)).y((d) => y(d.youTotal));
  const lineOpp = d3.line().x((d) => x(d.round)).y((d) => y(d.oppTotal));

  g.append('path').attr('d', line(visible)).attr('fill', 'none').attr('stroke', YOU_COLOR).attr('stroke-width', 2.5);
  g.append('path').attr('d', lineOpp(visible)).attr('fill', 'none').attr('stroke', OPP_COLOR).attr('stroke-width', 2.5).attr('stroke-dasharray', '5 4');
}

let playTimer = null;
let visibleCount = 0;
let fullHistory = [];

function resetAndPlay() {
  if (playTimer) clearInterval(playTimer);
  const rounds = Number(roundsInput.value);
  const youId = youSelect.value;
  const oppId = oppSelect.value;
  const rng = seededRng(42 + rounds * 7);
  fullHistory = simulate(youId, oppId, rounds, rng);
  visibleCount = 0;
  playBtn.textContent = '↺ Replay';

  const youMeta = strategyById(youId);
  const oppMeta = strategyById(oppId);
  updateBlurbs();
  renderPartial(fullHistory, 0, youMeta, oppMeta);

  playTimer = setInterval(() => {
    if (window.__captureMode) return;
    visibleCount += 1;
    renderPartial(fullHistory, visibleCount, youMeta, oppMeta);
    if (visibleCount >= fullHistory.length) {
      clearInterval(playTimer);
    }
  }, 420);
}

roundsInput.addEventListener('input', () => {
  roundsVal.textContent = roundsInput.value;
});
playBtn.addEventListener('click', resetAndPlay);
youSelect.addEventListener('change', updateBlurbs);
oppSelect.addEventListener('change', updateBlurbs);

updateBlurbs();

window.__onCaptureFrame = (frameIndex, frameCount) => {
  const t = frameCount <= 1 ? 0 : frameIndex / (frameCount - 1);
  youSelect.value = 'tft';
  oppSelect.value = 'rand';
  roundsInput.value = '12';
  roundsVal.textContent = '12';

  const youMeta = strategyById('tft');
  const oppMeta = strategyById('rand');
  const history = simulate('tft', 'rand', 12, seededRng(99));
  const visible = Math.max(1, Math.min(12, Math.ceil(easeOut(t) * 12)));
  updateBlurbs();
  renderPartial(history, visible, youMeta, oppMeta);
};

if (!window.__captureMode) {
  resetAndPlay();
}
