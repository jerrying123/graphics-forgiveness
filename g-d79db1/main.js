import * as d3 from 'd3';

const LOOP_MS = 10000;

const STRATEGIES = [
  { id: 'tft', label: 'Tit for Tat', score: 504, color: '#c41e3a', highlight: true },
  { id: 'ac', label: 'Always Cooperate', score: 399, color: '#16a34a' },
  { id: 'ad', label: 'Always Defect', score: 225, color: '#64748b' },
  { id: 'rand', label: 'Random', score: 303, color: '#7c3aed' },
  { id: 'grudger', label: 'Grudger', score: 260, color: '#2563eb' },
];

const BADGES = [
  { label: 'Nice', detail: 'Opens with cooperation' },
  { label: 'Retaliatory', detail: 'Punishes defection' },
  { label: 'Clear', detail: 'Easy to read' },
  { label: 'Forgiving', detail: 'Cooperates again after peace' },
];

const W = 680;
const H = 320;
const maxScore = d3.max(STRATEGIES, (d) => d.score);

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeOut(t) {
  return d3.easeCubicOut(t);
}

function barProgress(t) {
  return easeOut(clamp01(t * 1.15));
}

function badgeProgress(t) {
  return easeOut(clamp01((t - 0.55) / 0.35));
}

function renderChart(t) {
  const grow = barProgress(t);
  const badgeT = badgeProgress(t);
  const margin = { top: 36, right: 24, bottom: 48, left: 148 };
  const innerW = W - margin.left - margin.right;
  const innerH = H - margin.top - margin.bottom;
  const x = d3.scaleLinear().domain([0, maxScore]).range([0, innerW]);
  const y = d3.scaleBand().domain(STRATEGIES.map((d) => d.id)).range([0, innerH]).padding(0.22);

  let bars = '';
  STRATEGIES.forEach((d) => {
    const bw = x(d.score) * grow;
    const by = y(d.id);
    const bh = y.bandwidth();
    const isTft = d.highlight;
    bars += `<g transform="translate(${margin.left},${margin.top + by})">
      <text x="-12" y="${bh / 2 + 4}" text-anchor="end" font-size="11" font-weight="${isTft ? 650 : 500}" fill="${isTft ? '#c41e3a' : '#555'}">${d.label}</text>
      <rect x="0" y="0" width="${Math.max(2, bw)}" height="${bh}" rx="6" fill="${d.color}" opacity="${isTft ? 1 : 0.82}"/>
      ${grow > 0.85 ? `<text x="${bw + 8}" y="${bh / 2 + 4}" font-size="11" font-weight="600" fill="#1a1a1a">${Math.round(d.score * grow)}</text>` : ''}
      ${isTft ? `<rect x="-4" y="-3" width="${bw + 8}" height="${bh + 6}" rx="8" fill="none" stroke="#c41e3a" stroke-width="1.5" opacity="${0.25 + grow * 0.35}"/>` : ''}
    </g>`;
  });

  let badgeHtml = '';
  BADGES.forEach((b, i) => {
    const bx = 24 + (i % 2) * 156;
    const by = innerH + margin.top + 8 + Math.floor(i / 2) * 28;
    const op = badgeT;
    badgeHtml += `<g transform="translate(${bx},${by})" opacity="${op}">
      <rect x="0" y="0" width="142" height="22" rx="11" fill="rgba(196,30,58,0.08)" stroke="rgba(196,30,58,0.35)"/>
      <text x="10" y="15" font-size="10" font-weight="700" fill="#c41e3a">${b.label}</text>
      <text x="58" y="15" font-size="9" fill="#666">${b.detail}</text>
    </g>`;
  });

  return `<svg viewBox="0 0 ${W} ${H + 52}" width="${W}" height="${H + 52}" class="chart">
    <text x="${margin.left}" y="18" font-size="11" font-weight="650" fill="#1a1a1a">Round-robin tournament score (Axelrod)</text>
    <line x1="${margin.left}" y1="${margin.top + innerH + 6}" x2="${margin.left + innerW}" y2="${margin.top + innerH + 6}" stroke="#ddd"/>
    ${bars}
    ${badgeHtml}
  </svg>`;
}

const app = d3.select('#app');
app.html(`
  <div class="pipeline-shell screenshot-target">
    <div class="pipeline-header">
      <div>
        <p class="pipeline-kicker">Iterative prisoner's dilemma</p>
        <h2 class="pipeline-title">Tit for Tat wins the tournament</h2>
      </div>
      <p class="pipeline-hint">Auto-plays · bars grow in</p>
    </div>
    <div id="tft-bars" class="chart-viewport"></div>
    <p class="hint">Simple beats clever — cooperate first, mirror last move, forgive when they return.</p>
  </div>`);

const stage = app.select('#tft-bars');

function renderFrame(t) {
  stage.html(renderChart(t));
}

window.__onCaptureFrame = (frameIndex, frameCount) => {
  const loopT = frameCount <= 1 ? 0 : frameIndex / (frameCount - 1);
  renderFrame(loopT);
};

let start = performance.now();

function tick(now) {
  if (window.__captureMode) return;
  renderFrame(((now - start) % LOOP_MS) / LOOP_MS);
  requestAnimationFrame(tick);
}

renderFrame(0);
if (!window.__captureMode) requestAnimationFrame(tick);
