/* Presentation only. All quantum state transitions come from compiled engine.py. */
const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'diego-quantum-lock-v1';
const actionNames = { X: 'X', H: 'H', Z: 'Z', ISOLATE: 'Isolate', WAIT: 'Wait' };
let engine, model, state, best = Array(6).fill(null), molecule = null;
let paused = reduceMotion.matches, visible = true, boardVisible = true, dirty = true;
let phase = 0.42, lastFrame = 0, pulseStart = -10000, pulseKind = '', wonThisAttempt = false;

function loadProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    if (value && Array.isArray(value.best)) {
      best = best.map((_, i) => Number.isInteger(value.best[i]) && value.best[i] > 0 && value.best[i] <= engine.LEVELS[i].budget ? value.best[i] : null);
      let gap = false;
      best = best.map((v) => { if (v === null) gap = true; return gap ? null : v; });
    }
  } catch { /* Storage can be unavailable in private or restricted browsing. */ }
}
function saveProgress() { try { localStorage.setItem(KEY, JSON.stringify({ best })); } catch { /* Session still works. */ } }
function completed() { return best.filter((v) => v !== null).length; }
function unlocked() { return Math.min(completed(), 5); }
function starsFor(index) {
  if (best[index] === null) return 0;
  const extra = best[index] - engine.LEVELS[index].optimal;
  return extra <= 0 ? 3 : extra === 1 ? 2 : 1;
}
function totalStars() { return best.reduce((sum, _, i) => sum + starsFor(i), 0); }
function percentage(value) { return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`; }
function number(value) { return (Math.abs(value) < 0.0005 ? 0 : value).toFixed(2); }
function complex(pair) {
  return Math.abs(pair[1]) < 0.0005 ? number(pair[0]) : `${number(pair[0])}${pair[1] >= 0 ? '+' : ''}${number(pair[1])}i`;
}
function plainView() { return JSON.parse(JSON.stringify(engine.view(model))); }

function renderNavigation() {
  $('completed-count').textContent = completed();
  $('total-stars').textContent = `${totalStars()} ★`;
  const nav = $('level-nav');
  nav.replaceChildren();
  for (let i = 0; i < 6; i++) {
    const button = document.createElement('button');
    button.textContent = best[i] === null ? String(i + 1) : '✓';
    button.disabled = i > unlocked();
    button.className = `${i === state.level ? 'current' : ''} ${best[i] !== null ? 'complete' : ''}`;
    button.setAttribute('aria-label', `Level ${i + 1}: ${engine.LEVELS[i].title}${best[i] !== null ? ', completed' : ''}`);
    if (i === state.level) button.setAttribute('aria-current', 'step');
    button.addEventListener('click', () => chooseLevel(i));
    nav.append(button);
  }
}

function render() {
  state = plainView();
  const level = state.definition;
  $('level-caption').textContent = `LOCK ${state.level + 1} / 6`;
  $('topic').textContent = level.topic;
  $('mission-title').textContent = level.title;
  $('goal').textContent = level.goal;
  $('target').textContent = level.target_name;
  $('remaining').textContent = state.remaining;
  $('hint-text').textContent = level.hint;
  $('noise-requirement').hidden = !level.wait_required;
  $('wait-mark').classList.toggle('done', state.waited);
  $('state-label').textContent = state.label;
  $('p0').textContent = percentage(state.p0);
  $('p1').textContent = percentage(state.p1);
  $('p0-bar').style.width = percentage(state.p0);
  $('p1-bar').style.width = percentage(state.p1);
  $('coherence').textContent = percentage(state.coherence);
  $('coherence-bar').style.width = percentage(state.coherence);
  $('coherence-note').textContent = state.coherence < 1e-8 && state.purity > .999
    ? 'A pure |0⟩ or |1⟩ has zero coherence in this measurement basis.'
    : 'Tracks phase coherence, not just population. Noise can reduce it while both probabilities stay unchanged.';
  $('fidelity').textContent = percentage(state.fidelity);
  $('fidelity-bar').style.width = percentage(state.fidelity);
  $('fidelity-note').textContent = level.wait_required && !state.waited
    ? 'Reach 95% and complete the coherent noise step to open the lock.'
    : 'The lock opens at 95% when its mission is complete.';
  $('purity').textContent = number(state.purity);
  ['rho00', 'rho01', 'rho10', 'rho11'].forEach((id, i) => { $(id).textContent = complex(state.density[Math.floor(i / 2)][i % 2]); });
  const px = 44 + state.r[0] * 30, py = 44 - state.r[1] * 30;
  $('phase-hand').setAttribute('x2', px);
  $('phase-hand').setAttribute('y2', py);
  $('phase-tip').setAttribute('cx', px);
  $('phase-tip').setAttribute('cy', py);
  $('phase-description').textContent = state.coherence < 1e-8 ? 'No relative phase to display.'
    : `Relative phase: ${Math.round(Math.atan2(state.r[1], state.r[0]) * 180 / Math.PI)}°. ${state.coherence < 0.999 ? 'Coherence is reduced.' : 'A coherent superposition.'}`;
  $('isolation-tag').textContent = state.isolated ? 'Environment isolated' : 'Environment exposed';
  $('isolation-tag').classList.toggle('protected', state.isolated);
  $('lock-indicator').classList.toggle('open', state.won);
  for (const button of document.querySelectorAll('[data-action]')) {
    button.disabled = !state.available.includes(button.dataset.action);
    button.title = level.actions.includes(button.dataset.action) ? `Apply ${actionNames[button.dataset.action]}` : 'Unlocked in a later mission';
  }
  $('operation-help').textContent = state.won ? 'This lock is open. Continue or replay to improve your sequence.'
    : state.failed ? 'Retry and use the hint to find a winning sequence.'
      : level.superposed_wait && !state.waited && state.coherence < 0.9 ? 'Prepare a coherent superposition before Wait becomes available.'
        : state.level >= 4 ? 'Isolate before Wait to preserve phase information through the noise step.'
          : 'Each operation uses one move. The highlighted controls are available in this mission.';
  $('sequence').replaceChildren(...state.history.map((action) => {
    const item = document.createElement('li');
    item.textContent = actionNames[action];
    item.classList.toggle('environment', action === 'WAIT' || action === 'ISOLATE');
    return item;
  }));
  $('empty-sequence').hidden = state.history.length > 0;
  $('feedback').className = `feedback ${state.won ? 'success' : state.failed ? 'failure' : ''}`;
  $('feedback-title').textContent = state.won ? `Lock opened! ${'★'.repeat(state.stars)}` : state.failed ? 'A fresh try is all it takes.' : state.history.length ? 'Watch the state change.' : 'Ready when you are.';
  $('feedback-text').textContent = state.won ? level.lesson : state.message;
  $('next-level').hidden = !state.won;
  $('next-level').textContent = state.level === 5 ? 'See your result' : 'Next lock';
  $('failed-retry').hidden = !state.failed;
  renderNavigation();
  dirty = true;
}

function chooseLevel(index, scroll = true) {
  if (index > unlocked() || index < 0 || index > 5) return;
  model = engine.create_game(index);
  wonThisAttempt = false;
  document.querySelector('.hint').open = false;
  render();
  if (scroll && window.innerWidth <= 720) document.querySelector('.mission').scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth', block: 'start' });
}

function apply(action) {
  if (!engine || !engine.act(model, action)) return;
  pulseStart = performance.now();
  pulseKind = action;
  state = plainView();
  if (state.won && !wonThisAttempt) {
    wonThisAttempt = true;
    best[state.level] = best[state.level] === null ? state.moves : Math.min(best[state.level], state.moves);
    saveProgress();
    celebrate();
  }
  render();
  if (state.won || state.failed) $('feedback').scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth', block: 'nearest' });
}

function celebrate() {
  if (reduceMotion.matches) return;
  const shower = document.createElement('div');
  shower.className = 'confetti';
  shower.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('i');
    piece.style.left = `${(i * 37.7) % 100}%`;
    piece.style.background = ['#7046ad', '#4cb6a2', '#c7a548'][i % 3];
    piece.style.animationDelay = `${(i % 5) * 0.07}s`;
    shower.append(piece);
  }
  document.body.append(shower);
  setTimeout(() => shower.remove(), 2500);
}

function showVictory() {
  $('victory-stars').textContent = `${totalStars()} / 18 stars`;
  if (!$('victory-dialog').open) $('victory-dialog').showModal();
}

function canvasSize() {
  const canvas = $('molecule'), rect = canvas.getBoundingClientRect();
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  return { width: rect.width, height: rect.height, ratio };
}
let size;

function drawMolecule(time) {
  const canvas = $('molecule'), ctx = canvas.getContext('2d');
  const { width: w, height: h, ratio } = size;
  if (!w || !h) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.43, scale = Math.min(h * 0.39, w * 0.30) / 10.5;
  const pulse = Math.max(0, 1 - (time - pulseStart) / 700);
  const color = state.isolated ? '#187f70' : '#7046ad';
  ctx.strokeStyle = state.isolated ? '#c5e1d8' : '#e7dff0';
  ctx.lineWidth = state.isolated ? 2 : 1;
  for (const r of [h * 0.35, h * 0.40]) {
    ctx.beginPath();ctx.ellipse(cx, cy, r, r * 0.70, -0.24, 0, Math.PI * 2);ctx.stroke();
  }
  if (pulse > 0 && !reduceMotion.matches) {
    ctx.strokeStyle = color;ctx.globalAlpha = pulse * 0.30;
    ctx.beginPath();ctx.arc(cx, cy, h * (.25 + (1 - pulse) * .21), 0, Math.PI * 2);ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (molecule) {
    const sin = Math.sin(phase), cos = Math.cos(phase), tilt = 0.36;
    const points = molecule.atoms.map(([element, x, y, z]) => {
      const xx = x * cos + z * sin, zz = -x * sin + z * cos;
      const yy = y * Math.cos(tilt) - zz * Math.sin(tilt);
      const depth = y * Math.sin(tilt) + zz * Math.cos(tilt);
      return { element, x: cx + xx * scale, y: cy - yy * scale, depth };
    });
    ctx.lineCap = 'round';
    for (const [i, j] of molecule.bonds) {
      const a = points[i], b = points[j];
      ctx.strokeStyle = a.element === 'Tb' || b.element === 'Tb' ? '#a6b8cf' : '#a8b6c4';
      ctx.lineWidth = a.element === 'H' || b.element === 'H' ? 0.8 : 1.6;
      ctx.beginPath();ctx.moveTo(a.x, a.y);ctx.lineTo(b.x, b.y);ctx.stroke();
    }
    for (const point of points.sort((a, b) => a.depth - b.depth)) {
      const radius = point.element === 'Tb' ? 10 : point.element === 'H' ? 2.2 : point.element === 'N' ? 4.1 : 3.5;
      const colors = { Tb: '#7046ad', N: '#467ba9', H: '#d8e0e8', C: '#42586d' };
      ctx.fillStyle = colors[point.element];
      ctx.beginPath();ctx.arc(point.x, point.y, radius * (.96 + point.depth * .014), 0, Math.PI * 2);ctx.fill();
      ctx.fillStyle = '#ffffff66';ctx.beginPath();ctx.arc(point.x - radius * .24, point.y - radius * .28, radius * .30, 0, Math.PI * 2);ctx.fill();
    }
  } else {
    ctx.fillStyle = color;ctx.beginPath();ctx.arc(cx, cy, 12, 0, Math.PI * 2);ctx.fill();
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4, x = cx + Math.cos(angle) * 66, y = cy + Math.sin(angle) * 45;
      ctx.strokeStyle = '#a6b8cf';ctx.beginPath();ctx.moveTo(cx, cy);ctx.lineTo(x, y);ctx.stroke();
      ctx.fillStyle = '#467ba9';ctx.beginPath();ctx.arc(x, y, 5, 0, Math.PI * 2);ctx.fill();
    }
  }
  if (pulseKind === 'WAIT' && pulse > 0 && !reduceMotion.matches) {
    ctx.strokeStyle = state.isolated ? '#187f70' : '#bd613b';
    ctx.globalAlpha = pulse * 0.5;ctx.lineWidth = 1.8;ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const x = w * .13 + i * w * .74 / 59, y = h * .80 + Math.sin(i * .6 - time * .015) * 6;
      if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();ctx.globalAlpha = 1;
  }
}

function animate(time) {
  const canDraw = visible && boardVisible && size;
  if (canDraw && time - lastFrame > 32 && (dirty || !paused || time - pulseStart < 750)) {
    if (!paused && !reduceMotion.matches) phase += Math.min(50, time - lastFrame) * 0.00018;
    lastFrame = time;
    drawMolecule(time);
    dirty = false;
  }
  requestAnimationFrame(animate);
}

function wireEvents() {
  for (const button of document.querySelectorAll('[data-action]')) button.addEventListener('click', () => apply(button.dataset.action));
  $('retry').addEventListener('click', () => chooseLevel(state.level, false));
  $('failed-retry').addEventListener('click', () => chooseLevel(state.level, false));
  $('next-level').addEventListener('click', () => state.level === 5 ? showVictory() : chooseLevel(state.level + 1));
  const openAbout = () => { if (!$('about-dialog').open) $('about-dialog').showModal(); };
  $('about-open').addEventListener('click', openAbout);
  $('about-footer').addEventListener('click', openAbout);
  $('about-close').addEventListener('click', () => $('about-dialog').close());
  $('victory-replay').addEventListener('click', () => { $('victory-dialog').close();chooseLevel(0); });
  $('rotation').textContent = paused ? 'Resume rotation' : 'Pause rotation';
  $('rotation').setAttribute('aria-pressed', String(paused));
  $('rotation').addEventListener('click', () => {
    paused = !paused;
    $('rotation').textContent = paused ? 'Resume rotation' : 'Pause rotation';
    $('rotation').setAttribute('aria-pressed', String(paused));dirty = true;
  });
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    const key = { x: 'X', h: 'H', z: 'Z', i: 'ISOLATE', w: 'WAIT' }[event.key.toLowerCase()];
    if (key) { event.preventDefault();apply(key); }
  });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden;dirty = true; });
  const resize = new ResizeObserver(() => { size = canvasSize();dirty = true; });
  resize.observe($('molecule'));
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { boardVisible = entry.isIntersecting;dirty = true; }).observe($('molecule'));
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) paused = true;
    $('rotation').textContent = paused ? 'Resume rotation' : 'Pause rotation';dirty = true;
  });
}

async function boot() {
  try {
    [engine, molecule] = await Promise.all([
      import('./generated/engine.js'),
      fetch('molecule.json').then((r) => { if (!r.ok) throw new Error('Geometry unavailable');return r.json(); }).catch(() => null),
    ]);
    if (!molecule) document.querySelector('.atom-key').lastChild.textContent = ' Illustrative coordination cage';
    loadProgress();
    chooseLevel(completed() === 6 ? 0 : completed(), false);
    wireEvents();
    size = canvasSize();
    requestAnimationFrame(animate);
    document.documentElement.dataset.ready = 'true';
  } catch (error) {
    $('feedback-title').textContent = 'The game could not finish loading.';
    $('feedback-text').textContent = 'Check your connection and reload the page. All game files are served from this website.';
    console.error('Quantum Lock initialization:', error);
  }
}
boot();
