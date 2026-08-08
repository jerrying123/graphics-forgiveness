import * as d3 from 'd3';

const LOOP_MS = 10000;
const ROUNDS = 20;
const PAYOFF = { CC: [3, 3], CD: [0, 5], DC: [5, 0], DD: [1, 1] };

function simulate() {
  let tftCum = 0;
  let adCum = 0;
  const data = [{ round: 0, tft: 0, ad: 0 }];
  let tftMove = 'C';
  let adMove = 'D';

  for (let r = 1; r <= ROUNDS; r += 1) {
    if (r === 1) {
      tftMove = 'C';
      adMove = 'D';
    } else {
      tftMove = adMove === 'D' ? 'D' : 'C';
      adMove = 'D';
    }
    const key = `${tftMove}${adMove}`;
    const [t, a] = PAYOFF[key];
    tftCum += t;
    adCum += a;
    data.push({ round: r, tft: tftCum, ad: adCum, tftMove, adMove });
  }
  return data;
}

const SERIES = simulate();
const W = 640;
const H = 300;

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeOut(t) {
  return d3.easeCubicOut(t);
}

function roundProgress(t) {
  return Math.floor(easeOut(clamp01(t * 1.05)) * ROUNDS);
}

function renderChart(t) {
  const visibleRound = roundProgress(t);
  const visible = SERIES.filter((d) => d.round <= visibleRound);
  const margin = { top: 32, right: 24, bottom: 44, left: 48 };
  const innerW = W - margin.left - margin.right;
  const innerH = H - margin.top - margin.bottom;
  const x = d3.scaleLinear().domain([0, ROUNDS]).range([0, innerW]);
  const y = d3.scaleLinear().domain([0, d3.max(SERIES, (d) => d.ad) + 2]).range([innerH, 0]);

  const lineTft = d3
    .line()
    .x((d) => x(d.round))
    .y((d) => y(d.tft))
    .curve(d3.curveMonotoneX);

  const lineAd = d3
    .line()
    .x((d) => x(d.round))
    .y((d) => y(d.ad))
    .curve(d3.curveMonotoneX);

  const last = visible[visible.length - 1];
  const betrayalFlash = visibleRound === 1 ? 0.4 + 0.6 * Math.sin(t * Math.PI * 8) : 0;

  const xTicks = d3.range(0, ROUNDS + 1, 5);
  const xAxis = xTicks
    .map(
      (v) =>
        `<line x1="${margin.left + x(v)}" y1="${margin.top + innerH}" x2="${margin.left + x(v)}" y2="${margin.top + innerH + 4}" stroke="#ccc"/>
         <text x="${margin.left + x(v)}" y="${margin.top + innerH + 18}" text-anchor="middle" font-size="10" fill="#666">${v}</text>`,
    )
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="chart">
    <text x="${margin.left}" y="16" font-size="11" font-weight="650" fill="#1a1a1a">Cumulative score over ${ROUNDS} rounds</text>
    <rect x="${margin.left}" y="${margin.top}" width="${innerW}" height="${innerH}" fill="#fafafa" rx="8"/>
    <line x1="${margin.left}" y1="${margin.top + y(0)}" x2="${margin.left + innerW}" y2="${margin.top + y(0)}" stroke="#ddd" stroke-dasharray="4 4"/>
    ${xAxis}
    <g transform="translate(${margin.left},${margin.top})">
      <path d="${lineTft(visible) || ''}" fill="none" stroke="#2563eb" stroke-width="3"/>
      <path d="${lineAd(visible) || ''}" fill="none" stroke="#64748b" stroke-width="3"/>
      ${last ? `<circle cx="${x(last.round)}" cy="${y(last.tft)}" r="5" fill="#2563eb"/>` : ''}
      ${last ? `<circle cx="${x(last.round)}" cy="${y(last.ad)}" r="5" fill="#64748b"/>` : ''}
    </g>
    <g transform="translate(${margin.left + innerW - 150}, ${margin.top + 8})">
      <rect width="140" height="44" rx="8" fill="#fff" stroke="#e8e8e8"/>
      <line x1="12" y1="16" x2="32" y2="16" stroke="#2563eb" stroke-width="3"/>
      <text x="38" y="19" font-size="10" fill="#555">Tit for Tat</text>
      <line x1="12" y1="32" x2="32" y2="32" stroke="#64748b" stroke-width="3"/>
      <text x="38" y="35" font-size="10" fill="#555">Always Defect</text>
    </g>
    <g transform="translate(${margin.left + 8}, ${margin.top + 12})" opacity="${betrayalFlash}">
      <rect width="168" height="22" rx="6" fill="rgba(196,30,58,0.12)" stroke="#c41e3a"/>
      <text x="10" y="15" font-size="10" font-weight="650" fill="#c41e3a">Round 1 betrayal — TFT never catches up</text>
    </g>
    ${last && visibleRound >= 1 ? `<text x="${margin.left + innerW}" y="${margin.top - 6}" text-anchor="end" font-size="10" fill="#666">Round ${visibleRound}</text>` : ''}
  </svg>`;
}

const app = d3.select('#app');
app.html(`
  <div class="pipeline-shell screenshot-target">
    <div class="pipeline-header">
      <div>
        <p class="pipeline-kicker">Exploitation</p>
        <h2 class="pipeline-title">Tit for Tat vs Always Defect</h2>
      </div>
      <p class="pipeline-hint">Auto-plays · ${ROUNDS} rounds</p>
    </div>
    <div id="pd-lines" class="chart-viewport"></div>
    <p class="hint">TFT opens nice; one defection triggers retaliation — but the score gap from round one never closes.</p>
  </div>`);

const stage = app.select('#pd-lines');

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
