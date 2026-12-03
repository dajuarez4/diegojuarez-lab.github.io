/* Two-control runner. Game logic is compiled from engine.py. */
const $ = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-action]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = $('track'), ctx = canvas.getContext('2d');
let engine, game, state, size, last = null, accumulator = 0, frame = 0;
let visible = !document.hidden, painted = false, pointerStart;
function snapshot() { return JSON.parse(JSON.stringify(engine.view(game))); }
function press(action) {
  if (!engine) return;
  if (action === 'PLAY' || game.status !== 'running') {engine.control(game,'PLAY');accumulator=0;last=null;}
  if (action !== 'PLAY') engine.control(game,action);
  state=snapshot();updateUI();draw();
}
function updateUI() {
  const running=state.status==='running';
  for(const button of buttons) button.classList.toggle('recommended',running&&state.suggested===button.dataset.action);
  [...$('hearts').children].forEach((heart,i)=>heart.classList.toggle('empty',i>=state.lives));
  $('hearts').setAttribute('aria-label',`${state.lives} hearts remaining`);
  $('score').textContent=state.score;$('time').textContent=`${state.remaining} s`;
  $('time').setAttribute('aria-label',`${state.remaining} seconds remaining`);
  $('cool-status').hidden=!state.cooling;$('shield-status').hidden=!state.shielding;
  $('progress').style.width=`${state.progress*100}%`;
  document.querySelector('[role="progressbar"]').setAttribute('aria-valuenow',String(Math.round(state.progress*100)));
  const hint=running?state.hint:state.status==='lost'?state.hint:'Jump heat and portals. Duck the waves.';
  if($('coach').textContent!==hint)$('coach').textContent=hint;
  $('coach').classList.toggle('urgent',running&&!!state.suggested);
  $('overlay').hidden=running;$('overlay').classList.toggle('win',state.status==='won');
  if(!running) {
    $('overlay-title').textContent=state.status==='ready'?'Keep the memory.':state.status==='won'?'You made it!':'Give it another run.';
    $('overlay-text').textContent=state.status==='ready'?'Jump heat and portals. Duck the waves.':state.status==='won'?`45 seconds. ${state.score} points. ${state.lives} hearts.`:`Score: ${state.score}. You can try again.`;
    $('overlay-action').textContent=state.status==='ready'?'Tap Jump to play':'Tap Jump to play again';
  }
  $('small-help').textContent=state.status==='won'?'A stronger barrier helps. Tunneling can still get through.':'Two controls. Pickups work automatically.';
}
function resize() {
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
  size={w:rect.width,h:rect.height,dpr};if(state)draw();
}
function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function line(points,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
function avatar(x,ground,scale) {
  const base=ground-state.height*scale,crouch=state.ducking,body=base-(crouch?10:25)*scale;
  const phase=state.status==='running'&&!reduced.matches?state.distance*.16:0;
  ctx.save();if(state.invulnerable>0&&!reduced.matches&&Math.floor(state.elapsed*12)%2)ctx.globalAlpha=.45;
  if(state.shielding){ctx.fillStyle='#dbf4eb85';ctx.strokeStyle='#3b9e87';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,body,33*scale,(crouch?23:36)*scale,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
  const stride=state.height>0?.7:Math.sin(phase);
  line([[x-5*scale,body+8*scale],[x-9*scale,base-4*scale],[x+(-12+stride*4)*scale,base-2*scale]],'#3f4c65',2.5*scale);
  line([[x+5*scale,body+8*scale],[x+9*scale,base-4*scale],[x+(12-stride*4)*scale,base-2*scale]],'#3f4c65',2.5*scale);
  const nodes=[];for(let i=0;i<6;i++){const a=i*Math.PI/3;nodes.push([x+Math.cos(a)*(crouch?20:15)*scale,body+Math.sin(a)*(crouch?7:15)*scale]);}
  for(const p of nodes)line([[x,body],p],'#b2a7c5',1.7*scale);nodes.forEach((p,i)=>circle(...p,3.4*scale,i%2?'#729aad':'#9a79c3'));
  ctx.fillStyle='#754ab5';ctx.beginPath();ctx.ellipse(x,body,11*scale,(crouch?6:11)*scale,0,0,Math.PI*2);ctx.fill();
  for(const xx of [x-3.2*scale,x+3.2*scale]){circle(xx,body-2*scale,2.1*scale,'#fff');circle(xx+.6*scale,body-2*scale,1*scale,'#283249');}
  line([[x-2*scale,body+3*scale],[x+2.5*scale,body+3.5*scale]],'#fff',1.3*scale);ctx.restore();
}
function heat(x,ground,scale) {
  ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);const cool=state.cooling;
  ctx.fillStyle=cool?'#87bfda':'#e58a57';ctx.beginPath();ctx.moveTo(-12,0);ctx.bezierCurveTo(-17,-9,-6,-13,-8,-22);ctx.bezierCurveTo(-1,-18,-3,-11,2,-29);ctx.bezierCurveTo(10,-18,17,-8,12,0);ctx.closePath();ctx.fill();
  ctx.fillStyle=cool?'#d6edf7':'#f3c785';ctx.beginPath();ctx.moveTo(-5,0);ctx.quadraticCurveTo(-8,-7,1,-16);ctx.quadraticCurveTo(0,-8,7,0);ctx.fill();ctx.restore();
}
function wave(x,ground,scale) {
  const phase=reduced.matches?0:state.elapsed*5;for(let k=-1;k<=1;k++){const points=[];for(let j=0;j<=32;j++)points.push([x+(-26+j*52/32)*scale,ground+(-47+k*8+Math.sin(j*.44-phase)*5)*scale]);line(points,k?'#8fbfb5':'#237f70',2.2*scale);}
}
function portal(x,ground,scale) {
  ctx.save();ctx.strokeStyle='#8351b4';ctx.lineWidth=3*scale;ctx.fillStyle='#8351b41a';ctx.beginPath();ctx.ellipse(x,ground-15*scale,18*scale,16*scale,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  line([[x-9*scale,ground-15*scale],[x+9*scale,ground-15*scale]],'#8351b4',2*scale);line([[x+4*scale,ground-20*scale],[x+9*scale,ground-15*scale],[x+4*scale,ground-10*scale]],'#8351b4',2*scale);ctx.restore();
}
function pickup(x,ground,scale,kind) {
  const y=ground-27*scale;circle(x,y,18*scale,kind==='cool'?'#e7f5fd':kind==='axes'?'#e3f4ec':'#fff2d9');
  if(kind==='cool'){for(let i=0;i<3;i++){const a=i*Math.PI/3,dx=Math.cos(a)*10*scale,dy=Math.sin(a)*10*scale;line([[x-dx,y-dy],[x+dx,y+dy]],'#237eae',2*scale);}}
  else if(kind==='axes'){for(const d of [-7,0,7]){const xx=x+d*scale;line([[xx,y+9*scale],[xx,y-9*scale]],'#208b73',1.8*scale);line([[xx-2*scale,y-6*scale],[xx,y-9*scale],[xx+2*scale,y-6*scale]],'#208b73',1.8*scale);}}
  else{ctx.fillStyle='#956b19';ctx.font=`600 ${15*scale}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('S+',x,y);}
}
function flag(x,ground,scale){line([[x,ground],[x,ground-76*scale]],'#9b8bb6',2.5*scale);ctx.fillStyle='#754ab5';ctx.beginPath();ctx.moveTo(x,ground-76*scale);ctx.lineTo(x+29*scale,ground-66*scale);ctx.lineTo(x,ground-54*scale);ctx.closePath();ctx.fill();}
function draw() {
  if(!size||!state)return;const {w,h,dpr}=size;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  if(state.cooling){ctx.fillStyle='#f4faff';ctx.fillRect(0,0,w,h);}
  const scale=Math.min(1.25,Math.max(.36,(h-45)/230)),ground=h-20,player=Math.min(112,w*.235);
  if(!reduced.matches)for(let i=0;i<4;i++){const x=((i*237+110-state.distance*.14)%(w+180)+w+180)%(w+180)-90;ctx.strokeStyle='#edf1f5';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,h*.24+(i%2)*h*.10,31,8,0,Math.PI,0);ctx.stroke();}
  line([[0,ground],[w,ground]],'#d6dce5',1.5);const offset=state.distance*scale%54;for(let x=-offset;x<w;x+=54)line([[x,ground+10],[x+13,ground+10]],'#e5e9ee',1);
  for(const item of state.pickups){const x=player+(item.x-state.distance)*scale;if(!item.collected&&x>-40&&x<w+40)pickup(x,ground,scale,item.kind);}
  for(const obstacle of state.obstacles){const x=player+(obstacle.x-state.distance)*scale;if(x<-65||x>w+65)continue;ctx.globalAlpha=obstacle.resolved?.3:1;if(obstacle.kind==='heat')heat(x,ground,scale);else if(obstacle.kind==='tunnel')portal(x,ground,scale);else wave(x,ground,scale);ctx.globalAlpha=1;}
  const finishX=player+(engine.FINISH-state.distance)*scale;if(finishX<w+45)flag(finishX,ground,scale);avatar(player,ground,scale);
  if(state.status==='won')for(let i=0;i<10;i++){const a=i*Math.PI*2/10;circle(player+Math.cos(a)*53*scale,ground-38*scale+Math.sin(a)*44*scale,2*scale,i%2?'#d9bb67':'#a1cebf');}
  if(state.flash>0&&!reduced.matches){ctx.fillStyle=`rgba(229,129,113,${state.flash*.22})`;ctx.fillRect(0,0,w,h);}painted=true;
}
function animate(timestamp) {
  if(last===null)last=timestamp;const dt=Math.min(.05,Math.max(0,(timestamp-last)/1000));last=timestamp;
  if(visible&&game.status==='running'){accumulator+=dt;while(accumulator>=1/120){engine.tick(game,1/120);accumulator-=1/120;}state=snapshot();if(frame%2===0||state.status!=='running')updateUI();draw();}
  else if(!painted)draw();frame++;requestAnimationFrame(animate);
}
async function boot() {
  try{
    engine=await import('./generated/engine.js?v=runner2');game=engine.create_game();state=snapshot();
    for(const button of buttons)button.addEventListener('click',()=>press(button.dataset.action));
    canvas.addEventListener('pointerdown',event=>{pointerStart={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);});
    canvas.addEventListener('pointerup',event=>{if(pointerStart?.id===event.pointerId)press(event.clientY-pointerStart.y>25?'DUCK':'JUMP');pointerStart=null;});
    canvas.addEventListener('pointercancel',()=>{pointerStart=null;});
    document.addEventListener('keydown',event=>{if(event.ctrlKey||event.metaKey||event.altKey||event.repeat)return;const action={Space:'JUMP',ArrowUp:'JUMP',ArrowDown:'DUCK',KeyR:'PLAY'}[event.code];if(action){event.preventDefault();press(action);}});
    document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=null;accumulator=0;});
    new ResizeObserver(resize).observe(canvas);updateUI();resize();requestAnimationFrame(animate);
    window.MoleculeRun={snapshot};document.documentElement.dataset.ready='true';
  }catch(error){$('small-help').textContent='The game could not load. Reload to try again.';console.error('Molecule Run:',error);}
}
boot();
