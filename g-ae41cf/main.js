import * as d3 from 'd3';

const LOOP_MS = 8000;
const W = 640;
const H = 360;

const NODES = [
  { id: 'you', label: 'You', x: 320, y: 180, color: '#2563eb', isYou: true },
  { id: 'f1', label: '', x: 215, y: 118, color: '#16a34a', showDegree: true },
  { id: 'hub', label: '', x: 460, y: 110, color: '#c41e3a', isHub: true, showDegree: true },
  { id: 'f3', label: '', x: 200, y: 262, color: '#7c3aed', showDegree: true },
  { id: 'h1', label: '', x: 540, y: 60, color: '#94a3b8', satellite: true },
  { id: 'h2', label: '', x: 580, y: 130, color: '#94a3b8', satellite: true },
  { id: 'h3', label: '', x: 560, y: 200, color: '#94a3b8', satellite: true },
  { id: 'h4', label: '', x: 520, y: 260, color: '#94a3b8', satellite: true },
  { id: 'h5', label: '', x: 420, y: 40, color: '#94a3b8', satellite: true },
  { id: 'm1', label: '', x: 118, y: 88, color: '#cbd5e1', satellite: true },
  { id: 'q1', label: '', x: 82, y: 278, color: '#cbd5e1', satellite: true },
  { id: 'q2', label: '', x: 158, y: 312, color: '#cbd5e1', satellite: true },
];

const LINKS = [
  ['you', 'f1'],
  ['you', 'hub'],
  ['you', 'f3'],
  ['f1', 'm1'],
  ['f3', 'q1'],
  ['f3', 'q2'],
  ['hub', 'h1'],
  ['hub', 'h2'],
  ['hub', 'h3'],
  ['hub', 'h4'],
  ['hub', 'h5'],
];

function nodeDegree(id) {
  return LINKS.filter(([a, b]) => a === id || b === id).length;
}

function friendsOf(id) {
  return LINKS.filter(([a, b]) => a === id || b === id).map(([a, b]) => (a === id ? b : a));
}

function friendsAvgDegree(id) {
  const friends = friendsOf(id);
  if (!friends.length) return 0;
  return friends.reduce((sum, fid) => sum + nodeDegree(fid), 0) / friends.length;
}

const YOUR_DEGREE = nodeDegree('you');
const FRIEND_AVG = friendsAvgDegree('you');

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeOut(t) {
  return d3.easeCubicOut(t);
}

function statProgress(t, start, end) {
  return easeOut(clamp01((t - start) / (end - start)));
}

function renderNetwork(t) {
  const enter = statProgress(t, 0.05, 0.35);
  const stats = statProgress(t, 0.38, 0.72);
  const compare = statProgress(t, 0.72, 0.95);
  const hubPulse = 0.55 + 0.45 * Math.sin(t * Math.PI * 2);

  let links = '';
  LINKS.forEach(([a, b], i) => {
    const na = NODES.find((n) => n.id === a);
    const nb = NODES.find((n) => n.id === b);
    const prog = easeOut(clamp01(enter * LINKS.length - i * 0.35));
    if (prog <= 0) return;
    links += `<line x1="${na.x}" y1="${na.y}" x2="${d3.interpolate(na.x, nb.x)(prog)}" y2="${d3.interpolate(na.y, nb.y)(prog)}" stroke="#d1d5db" stroke-width="1.5"/>`;
  });

  let nodes = '';
  NODES.forEach((n, i) => {
    const appear = easeOut(clamp01(enter * NODES.length - i * 0.25));
    const degree = nodeDegree(n.id);
    const r = n.isYou ? 14 : n.isHub ? 12 + hubPulse * 3 : n.satellite ? 5 : 10;
    const glow = n.isHub
      ? `<circle cx="${n.x}" cy="${n.y}" r="${r + 8 + hubPulse * 6}" fill="none" stroke="#c41e3a" stroke-width="1.5" opacity="${0.15 + hubPulse * 0.2}"/>`
      : '';
    const degreeLabel = n.showDegree
      ? `<text x="${n.x}" y="${n.y - 16}" text-anchor="middle" font-size="9" fill="#888" opacity="${stats}">${degree} friends</text>`
      : '';
    nodes += `<g opacity="${appear}">
      ${glow}
      <circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${n.color}" stroke="#fff" stroke-width="2"/>
      ${n.isYou ? `<text x="${n.x}" y="${n.y + 26}" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">You</text>` : ''}
      ${degreeLabel}
    </g>`;
  });

  const yourStat = Math.round(d3.interpolate(0, YOUR_DEGREE)(stats));
  const avgStat = (FRIEND_AVG * stats).toFixed(1);

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="chart">
    <defs>
      <linearGradient id="fp-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fafafa"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" rx="12" fill="url(#fp-bg)"/>
    ${links}
    ${nodes}
    <g transform="translate(24, 24)" opacity="${stats}">
      <rect width="168" height="58" rx="10" fill="#fff" stroke="#e8e8e8"/>
      <text x="12" y="20" font-size="10" fill="#666">Your friends</text>
      <text x="12" y="40" font-size="18" font-weight="700" fill="#2563eb">${yourStat}</text>
      <text x="52" y="40" font-size="11" fill="#888">connections</text>
    </g>
    <g transform="translate(24, 92)" opacity="${stats}">
      <rect width="168" height="58" rx="10" fill="#fff" stroke="#e8e8e8"/>
      <text x="12" y="20" font-size="10" fill="#666">Friends' avg. friends</text>
      <text x="12" y="40" font-size="18" font-weight="700" fill="#c41e3a">${avgStat}</text>
      <text x="72" y="40" font-size="11" fill="#888">each</text>
    </g>
    <g transform="translate(${W / 2 - 210}, ${H - 54})" opacity="${compare}">
      <rect width="420" height="44" rx="22" fill="rgba(196,30,58,0.08)" stroke="rgba(196,30,58,0.35)"/>
      <text x="210" y="27" text-anchor="middle" font-size="11" font-weight="650" fill="#c41e3a">On average, your friends know more people than you</text>
    </g>
  </svg>`;
}

const app = d3.select('#app');
app.html(`
  <div class="pipeline-shell screenshot-target">
    <div class="pipeline-header">
      <div>
        <p class="pipeline-kicker">Network effects</p>
        <h2 class="pipeline-title">The friendship paradox</h2>
      </div>
      <p class="pipeline-hint">Auto-plays · hub pulses</p>
    </div>
    <div id="fp-stage" class="chart-viewport fp-chart-stage"></div>
    <p class="hint">Well-connected friends pull the average up — you're likelier to be friends with popular people.</p>
  </div>`);

const stage = app.select('#fp-stage');

function renderFrame(t) {
  stage.html(renderNetwork(t));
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
