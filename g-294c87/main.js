import * as d3 from 'd3';

const W = 720;
const H = 340;
const LOOP_MS = 10000;
const PANEL_W = 348;
const GAP = 12;

const PEOPLE = [
  { id: 'a', x: 90, y: 118, color: '#2563eb', label: 'Alex' },
  { id: 'b', x: 174, y: 92, color: '#c41e3a', label: 'Sam' },
  { id: 'c', x: 258, y: 118, color: '#16a34a', label: 'Jordan' },
  { id: 'd', x: 132, y: 198, color: '#7c3aed', label: 'Riley' },
  { id: 'e', x: 216, y: 198, color: '#d97706', label: 'Casey' },
];

const EDGES = [
  ['a', 'b'],
  ['b', 'c'],
  ['a', 'd'],
  ['c', 'e'],
  ['d', 'e'],
  ['b', 'd'],
  ['a', 'c'],
];

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeOut(t) {
  return d3.easeCubicOut(t);
}

function phaseT(t, start, end) {
  return clamp01((t - start) / (end - start));
}

function flatPerson(x, y, color, scale = 1, wave = 0) {
  const s = scale;
  const bob = Math.sin(wave) * 2;
  return `<g transform="translate(${x},${y + bob})">
    <ellipse cx="0" cy="${22 * s}" rx="${14 * s}" ry="${3 * s}" fill="#dce1e8"/>
    <rect x="${-11 * s}" y="${8 * s}" width="${22 * s}" height="${16 * s}" rx="${5 * s}" fill="${color}"/>
    <circle cx="0" cy="0" r="${9 * s}" fill="#fde8d5"/>
    <circle cx="${-3 * s}" cy="${-1 * s}" r="${1.6 * s}" fill="#1a1a1a"/>
    <circle cx="${3 * s}" cy="${-1 * s}" r="${1.6 * s}" fill="#1a1a1a"/>
  </g>`;
}

function leftPanel(t) {
  const enter = easeOut(phaseT(t, 0.05, 0.28));
  const wave = t * Math.PI * 4;
  let people = '';
  PEOPLE.forEach((p, i) => {
    const delay = i * 0.04;
    const op = easeOut(clamp01((enter - delay) / 0.5));
    people += `<g opacity="${op}">${flatPerson(p.x, p.y, p.color, 1.05, wave + i * 0.6)}</g>`;
  });

  const chat = easeOut(phaseT(t, 0.22, 0.42));
  const bubbles = [
    { x: 118, y: 248, w: 72, text: 'Coffee?' },
    { x: 198, y: 262, w: 88, text: 'See you there' },
  ]
    .map(
      (b) =>
        `<g opacity="${chat}">
          <rect x="${b.x}" y="${b.y}" width="${b.w}" height="22" rx="11" fill="#fff" stroke="#e3e3e8"/>
          <text x="${b.x + 10}" y="${b.y + 15}" font-size="9" fill="#555">${b.text}</text>
        </g>`,
    )
    .join('');

  return `<g>
    <rect width="${PANEL_W}" height="${H}" rx="10" fill="#f0f4f8"/>
    <ellipse cx="${PANEL_W / 2}" cy="${H - 28}" rx="120" ry="18" fill="#eaf4ee"/>
    ${people}
    ${bubbles}
    <text x="${PANEL_W / 2}" y="28" text-anchor="middle" font-size="11" font-weight="650" fill="#334155">Friend group</text>
  </g>`;
}

function nodeById(id) {
  const idx = PEOPLE.findIndex((p) => p.id === id);
  const angle = (idx / PEOPLE.length) * Math.PI * 2 - Math.PI / 2;
  const cx = PANEL_W / 2;
  const cy = H / 2 + 12;
  const r = 88;
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, ...PEOPLE.find((p) => p.id === id) };
}

function rightPanel(t, contentOpacity) {
  const split = easeOut(phaseT(t, 0.32, 0.48));
  const edgeT = easeOut(phaseT(t, 0.42, 0.88));
  const reveal = split * contentOpacity;

  let edges = '';
  EDGES.forEach(([from, to], i) => {
    const a = nodeById(from);
    const b = nodeById(to);
    const prog = easeOut(clamp01(edgeT * EDGES.length - i));
    if (prog <= 0) return;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 - 18;
    const ex = d3.interpolate(a.x, b.x)(prog);
    const ey = d3.interpolate(a.y, b.y)(prog);
    edges += `<path d="M ${a.x} ${a.y} Q ${mx} ${my} ${ex} ${ey}" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" opacity="${0.15 + 0.85 * reveal}"/>`;
  });

  let nodes = '';
  PEOPLE.forEach((p, i) => {
    const n = nodeById(p.id);
    const appear = easeOut(clamp01(split * PEOPLE.length - i * 0.4)) * contentOpacity;
    nodes += `<g opacity="${appear}">
      <circle cx="${n.x}" cy="${n.y}" r="8" fill="${p.color}" stroke="#fff" stroke-width="2"/>
      <text x="${n.x}" y="${n.y + 22}" text-anchor="middle" font-size="9" fill="#555">${p.label}</text>
    </g>`;
  });

  return `<g>
    <rect width="${PANEL_W}" height="${H}" rx="10" fill="#f7f7f8"/>
    <g opacity="${contentOpacity}">${edges}${nodes}</g>
    <text x="${PANEL_W / 2}" y="28" text-anchor="middle" font-size="11" font-weight="650" fill="#334155">Social network</text>
  </g>`;
}

function scene(t) {
  const leftX = Math.round((W - PANEL_W * 2 - GAP) / 2);
  const rightX = leftX + PANEL_W + GAP;
  const rightReveal = easeOut(phaseT(t, 0.28, 0.4));

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="chart">
    <rect width="${W}" height="${H}" fill="#ffffff"/>
    <g transform="translate(${leftX},0)">${leftPanel(t)}</g>
    <g transform="translate(${rightX},0)">${rightPanel(t, rightReveal)}</g>
    <text x="${W / 2}" y="${H - 10}" text-anchor="middle" font-size="9" fill="#888" opacity="${phaseT(t, 0.7, 0.95)}">Same people — two ways to see ties</text>
  </svg>`;
}

const app = d3.select('#app');
app.html(`
  <div class="pipeline-shell pipeline-shell--flat screenshot-target">
    <div class="pipeline-header">
      <div>
        <p class="pipeline-kicker">Social networks</p>
        <h2 class="pipeline-title">From friend group to graph</h2>
      </div>
      <p class="pipeline-hint">Auto-plays · 10s loop</p>
    </div>
    <div id="social-stage" class="social-chart-stage"></div>
  </div>`);

const stage = app.select('#social-stage');

function renderFrame(t) {
  stage.html(scene(t));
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
