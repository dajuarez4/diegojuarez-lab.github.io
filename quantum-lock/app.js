/* Five-button runner. Game logic is compiled from engine.py. */
const $ = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-action]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let engine, game, state, size, last = null, accumulator = 0, lastStatus = 'ready';
let visible = !document.hidden, frame = 0, painted = false;
const canvas = $('track'), ctx = canvas.getContext('2d');

function snapshot() { return JSON.parse(JSON.stringify(engine.view(game))); }
function press(action) {
  if (!engine) return;
  if (action !== 'PLAY' && game.status !== 'running') {
    engine.control(game, 'PLAY');accumulator = 0;last = null;
  }
  if (!engine.control(game, action)) return;
  if (action === 'PLAY') { accumulator = 0;last = null; }
  state = snapshot();
  updateUI();draw();
}

function updateUI() {
  const running = state.status === 'running';
  for (const button of buttons) {
    const action = button.dataset.action;
    button.disabled = running && (action === 'SHIELD' && state.shield_cd > 0 || action === 'COOL' && state.cool_cd > 0);
    button.classList.toggle('recommended', running && state.suggested === action && !button.disabled);
    button.classList.toggle('active-shield', action === 'SHIELD' && state.shielding);
    button.classList.toggle('active-cool', action === 'COOL' && state.cooling);
    if (action === 'SHIELD') button.setAttribute('aria-label', state.shielding ? 'Shield active' : state.shield_cd > 0 ? `Shield recharging: ${Math.ceil(state.shield_cd)} seconds` : 'Shield: protect against one bump');
    if (action === 'COOL') button.setAttribute('aria-label', state.cooling ? 'Cooling active: the game is slowed' : state.cool_cd > 0 ? `Cool recharging: ${Math.ceil(state.cool_cd)} seconds` : 'Cool: slow the game for a moment');
  }
  const playLabel = state.status === 'ready' ? 'Play' : running ? 'Restart' : 'Again';
  $('play-label').textContent = playLabel;
  document.querySelector('[data-action="PLAY"]').setAttribute('aria-label', playLabel);
  $('play-symbol').setAttribute('href', state.status === 'ready' ? '#play-icon' : '#again-icon');
  [...$('hearts').children].forEach((heart, i) => heart.classList.toggle('empty', i >= state.lives));
  $('hearts').setAttribute('aria-label', `${state.lives} hearts remaining`);
  $('progress').style.width = `${state.progress * 100}%`;
  document.querySelector('[role="progressbar"]').setAttribute('aria-valuenow', String(Math.round(state.progress * 100)));
  $('coach').textContent = running ? state.hint : state.status === 'won' ? 'Cool, quiet surroundings can help molecular spins.' : 'Jump over heat. Duck under waves.';
  $('coach').classList.toggle('urgent', running && !!state.suggested);
  $('overlay').hidden = running;
  $('overlay').classList.toggle('win', state.status === 'won');
  if (!running) {
    $('overlay-tag').textContent = state.status === 'ready' ? 'READY?' : state.status === 'won' ? 'YOU DID IT!' : 'ONE MORE TRY?';
    $('overlay-title').innerHTML = state.status === 'ready' ? 'Get your molecule<br>to the flag.' : state.status === 'won' ? 'You win!' : 'Almost there.';
    $('overlay-text').textContent = state.status === 'ready' ? 'Tap Jump to start your run.' : state.status === 'won' ? 'Your molecule made it through the noise.' : 'Tap Jump or Again to try another run.';
  }
  $('small-help').textContent = running ? 'Shield saves one bump. Cool slows everything down.' : state.status === 'won' ? 'A little protection makes a difference. Want another run?' : state.status === 'lost' ? 'Tap Jump or Again. Try as many times as you like.' : 'Tap Jump or Play to start. Use your fingers on the buttons.';
  if (state.status !== lastStatus && !running) $('coach').setAttribute('aria-live', 'polite');
  lastStatus = state.status;
}

function resize() {
  const rect = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);canvas.height = Math.round(rect.height * dpr);
  size = { w: rect.width, h: rect.height, dpr };
  if (state) draw();
}
function circle(x,y,r,color) { ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill(); }
function line(points,color,width=2) {
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}

function avatar(x, ground, scale) {
  const base = ground - state.height * scale;
  const crouch = state.ducking, body = base - (crouch ? 10 : 25) * scale;
  const phase = state.status === 'running' && !reduced.matches ? state.distance * .16 : 0;
  ctx.save();
  if (state.invulnerable > 0 && !reduced.matches && Math.floor(state.elapsed * 12) % 2) ctx.globalAlpha = .45;
  if (state.shielding) {
    ctx.fillStyle='#dbf4eb80';ctx.strokeStyle='#60b5a1';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(x,body,32*scale,(crouch?23:35)*scale,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  const stride = state.height > 0 ? .7 : Math.sin(phase);
  line([[x-5*scale,body+8*scale],[x-9*scale,base-4*scale],[x+(-12+stride*4)*scale,base-2*scale]],'#3f4c65',2.5*scale);
  line([[x+5*scale,body+8*scale],[x+9*scale,base-4*scale],[x+(12-stride*4)*scale,base-2*scale]],'#3f4c65',2.5*scale);
  const nodes=[];
  for(let i=0;i<6;i++) {
    const angle=i*Math.PI/3;
    nodes.push([x+Math.cos(angle)*(crouch?20:15)*scale,body+Math.sin(angle)*(crouch?7:15)*scale]);
  }
  for(const p of nodes)line([[x,body],p],'#b2a7c5',1.7*scale);
  for(let i=0;i<nodes.length;i++)circle(...nodes[i],3.4*scale,i%2?'#729aad':'#9a79c3');
  ctx.fillStyle='#754ab5';ctx.beginPath();ctx.ellipse(x,body,11*scale,(crouch?6:11)*scale,0,0,Math.PI*2);ctx.fill();
  for(const xx of [x-3.2*scale,x+3.2*scale]) {
    circle(xx,body-2*scale,2.1*scale,'#fff');circle(xx+.6*scale,body-2*scale,1*scale,'#283249');
  }
  line([[x-2*scale,body+3*scale],[x+2.5*scale,body+3.5*scale]],'#fff',1.3*scale);
  ctx.restore();
}

function heat(x,ground,scale) {
  ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);
  ctx.fillStyle='#e58a57';ctx.beginPath();ctx.moveTo(-12,0);ctx.bezierCurveTo(-17,-9,-6,-13,-8,-22);ctx.bezierCurveTo(-1,-18,-3,-11,2,-27);ctx.bezierCurveTo(10,-18,17,-8,12,0);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f3c785';ctx.beginPath();ctx.moveTo(-5,0);ctx.quadraticCurveTo(-8,-7,1,-15);ctx.quadraticCurveTo(0,-8,7,0);ctx.fill();ctx.restore();
}
function wave(x,ground,scale) {
  const phase=reduced.matches?0:state.elapsed*5;
  for(let k=-1;k<=1;k++) {
    const points=[];
    for(let j=0;j<=32;j++)points.push([x+(-26+j*52/32)*scale,ground+(-47+k*8+Math.sin(j*.44-phase)*5)*scale]);
    line(points,k?'#9bcac2':'#278d80',2.1*scale);
  }
}
function flag(x,ground,scale) {
  line([[x,ground],[x,ground-76*scale]],'#9b8bb6',2.5*scale);
  ctx.fillStyle='#754ab5';ctx.beginPath();ctx.moveTo(x,ground-76*scale);ctx.lineTo(x+29*scale,ground-66*scale);ctx.lineTo(x,ground-54*scale);ctx.closePath();ctx.fill();
}
function draw() {
  if (!size || !state) return;
  const {w,h,dpr}=size;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  if(state.cooling){ctx.fillStyle='#f3faff';ctx.fillRect(0,0,w,h);}
  const scale=Math.min(1.2,Math.max(.4,(h-65)/220));
  const ground=h-43, player=Math.min(112,w*.235);
  // Quiet background shapes and ground marks supply the scrolling reference.
  ctx.strokeStyle='#edf1f5';ctx.lineWidth=1;
  for(let i=0;i<4;i++) {
    const x=((i*237+110-state.distance*.14)%(w+180)+w+180)%(w+180)-90;
    ctx.beginPath();ctx.ellipse(x,h*.30+(i%2)*h*.12,31,8,0,Math.PI,0);ctx.stroke();
  }
  line([[0,ground],[w,ground]],'#d6dce5',1.5);
  const offset=state.distance*scale%54;
  for(let x=-offset;x<w;x+=54)line([[x,ground+11],[x+13,ground+11]],'#e5e9ee',1);
  for(const obstacle of state.obstacles) {
    const x=player+(obstacle.x-state.distance)*scale;
    if(x < -65 || x > w+65)continue;
    ctx.globalAlpha=obstacle.resolved?.36:1;
    if(obstacle.kind==='heat')heat(x,ground,scale);else wave(x,ground,scale);
    ctx.globalAlpha=1;
  }
  const finishX=player+(engine.FINISH-state.distance)*scale;
  if(finishX<w+45)flag(finishX,ground,scale);
  avatar(player,ground,scale);
  if(state.status==='won') {
    for(let i=0;i<10;i++) {
      const angle=i*Math.PI*2/10;
      circle(player+Math.cos(angle)*53*scale,ground-38*scale+Math.sin(angle)*44*scale,2*scale,i%2?'#d9bb67':'#a1cebf');
    }
  }
  if(state.flash>0 && !reduced.matches){ctx.fillStyle=`rgba(229,129,113,${state.flash*.22})`;ctx.fillRect(0,0,w,h);}
  painted=true;
}

function animate(timestamp) {
  if(last===null)last=timestamp;
  const dt=Math.min(.05,Math.max(0,(timestamp-last)/1000));last=timestamp;
  if(visible && game.status==='running') {
    accumulator+=dt;
    while(accumulator>=1/120) {engine.tick(game,1/120);accumulator-=1/120;}
    state=snapshot();
    if(frame%2===0 || state.status!=='running')updateUI();
    draw();
  } else if(!painted)draw();
  frame++;
  requestAnimationFrame(animate);
}

async function boot() {
  try {
    engine=await import('./generated/engine.js?v=runner1');
    game=engine.create_game();state=snapshot();
    for(const button of buttons)button.addEventListener('click',()=>press(button.dataset.action));
    document.addEventListener('keydown',event=>{
      if(event.ctrlKey||event.metaKey||event.altKey||event.repeat)return;
      const action=event.code==='Space'&&game.status!=='running'?'PLAY':
        {Space:'JUMP',ArrowUp:'JUMP',ArrowDown:'DUCK',KeyS:'SHIELD',KeyC:'COOL',KeyR:'PLAY'}[event.code];
      if(action){event.preventDefault();press(action);}
    });
    document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=null;accumulator=0;});
    new ResizeObserver(resize).observe(canvas);
    updateUI();resize();requestAnimationFrame(animate);
    // Read-only state access is also useful for reproducible gameplay checks.
    window.MoleculeRun={snapshot};
    document.documentElement.dataset.ready='true';
  } catch(error) {
    $('small-help').textContent='Please check your connection and reload to play.';
    console.error('Molecule Run:',error);
  }
}
boot();
