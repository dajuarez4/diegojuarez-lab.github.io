/* UI, spring rendering and file exports. All dynamics live in physics.js. */
(()=>{'use strict';
const P=window.NiTiPhysics,$=id=>document.getElementById(id),TAU=2*Math.PI,A=3.0;
const fields=['mNi','mTi','kNiTi','kNiNi','kTiTi','transverse','second','shell3','shell4','shell5','antisiteFactor','amplitude'];
let params={...P.DEFAULTS},sites=P.sitesFor(params.n),sim=null,reference=null,refKey='',time=0,playing=true,tool='inspect',selected=10,pairFirst=null,history=[],solveTimer=null,solveToken=0,solving=false;
let width=0,height=0,dpr=1,hits=[],springGroups=[],lastU=null,lastInspector=0,spectrumData=[],lastStamp=0;
const canvas=$('board'),ctx=canvas.getContext('2d'),spectrum=$('spectrum'),sc=spectrum.getContext('2d');
const C={ink:'#172b43',muted:'#65758a',grid:'#e5ebf1',blue:'#55aaff',cyan:'#2ad5ff',purple:'#aa55ff',violet:'#807fff'};
const fmt=(n,d=3)=>Number.isFinite(n)?n.toFixed(d):'—';
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function read(){const p={...params};for(const key of fields)p[key]=Number($(key).value);p.n=Number($('n').value);p.evolution=$('evolution').value;p.tensorOverrides={};for(const el of document.querySelectorAll('[data-tensor]'))if(el.value.trim()!=='')p.tensorOverrides[el.dataset.tensor]=Number(el.value);return p;}
function syncControls(){for(const key of fields)$(key).value=params[key];$('n').value=params.n;$('evolution').value=params.evolution;document.querySelectorAll('[data-mode]').forEach(b=>{const on=b.dataset.mode===params.mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});for(const el of document.querySelectorAll('[data-tensor]'))el.value=params.tensorOverrides&&Object.hasOwn(params.tensorOverrides,el.dataset.tensor)?params.tensorOverrides[el.dataset.tensor]:'';updateLabels();}
function updateLabels(){for(const key of ['transverse','second','shell3','shell4','shell5','antisiteFactor'])$(key+'-value').value=fmt(Number($(key).value),2);$('speed-value').value=fmt(Number($('speed').value),2)+' ps/s';$('gain-value').value='×'+fmt(Number($('gain').value),1);$('evolution-note').textContent=$('evolution').value==='tracked'?'Compare modes at the same initial energy.':'The original displacement excites the changed lattice.';$('stage-title').textContent=params.mode==='M'?'M₅′ · diagonal shuffle':'X₅′ · in / out of the page';const t=P.tensorComponents({...params,tensorOverrides:null});for(const el of document.querySelectorAll('[data-tensor]'))el.placeholder=fmt(t[el.dataset.tensor],4);}
function saveUndo(){history.push(sites.map(s=>({species:s.species,massOverride:s.massOverride})));if(history.length>50)history.shift();$('undo').disabled=false;}
function restoreSnapshot(a){a.forEach((v,i)=>Object.assign(sites[i],v));pairFirst=null;}
function setTool(name){tool=name;pairFirst=null;document.querySelectorAll('[data-tool]').forEach(b=>{const on=b.dataset.tool===tool;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});status({inspect:'Click an atom to inspect its motion.',vacancy:'Click an atom to remove it and all its interactions; click a vacancy to restore it.',antisite:'Click an atom to exchange its chemical species and update its mass and bonds.',pair:'Select two different species to create a composition-preserving antisite pair.'}[tool]);}
function editSite(id){const s=sites[id];if(!s)return;selected=id;if(tool==='inspect'){refreshInspector(true);return;}
 if(tool==='vacancy'){saveUndo();s.species=s.species?null:s.home;s.massOverride=null;pairFirst=null;scheduleSolve();return;}
 if(tool==='antisite'){if(!s.species){status('Restore the vacancy before replacing its atom.');return;}saveUndo();s.species=s.species==='Ni'?'Ti':'Ni';s.massOverride=null;scheduleSolve();return;}
 if(!s.species){status('An antisite pair needs two occupied sites.');return;}
 if(pairFirst===null){pairFirst=id;status(`First site: ${s.species} #${id}. Choose an atom of the other species.`);return;}
 if(pairFirst===id){pairFirst=null;status('Pair selection cancelled.');return;}
 const first=sites[pairFirst];if(first.species===s.species){status('Choose an atom of the other species to preserve composition.');return;}
 saveUndo();[first.species,s.species]=[s.species,first.species];first.massOverride=s.massOverride=null;pairFirst=null;scheduleSolve();
}
function scheduleSolve(delay=0){clearTimeout(solveTimer);const token=++solveToken;solveTimer=setTimeout(()=>{solving=true;$('solve-overlay').hidden=false;requestAnimationFrame(()=>setTimeout(()=>solve(token),0));},delay);}
function solve(token){if(token!==solveToken)return;const started=performance.now();try{
 const next=read();if(next.n!==params.n){sites=P.sitesFor(next.n);history=[];$('undo').disabled=true;selected=10;pairFirst=null;}
 params=next;updateLabels();
 const key=JSON.stringify({...params,evolution:undefined});if(key!==refKey){reference=P.makeReference(params);refKey=key;}
 sim=P.prepare(params,sites,reference);$('onsite-ni').textContent=fmt(reference.model.K[0],4);$('onsite-ti').textContent=fmt(reference.model.K[3*reference.model.dim+3],4);time=0;lastU=P.evaluate(sim,0).u;
 const countNi=sites.filter(s=>s.species==='Ni').length,countTi=sites.filter(s=>s.species==='Ti').length,vac=sites.filter(s=>!s.species).length,as=sites.filter(s=>s.species&&s.species!==s.home).length;
 const unstable=sim.terms.some(t=>t.unstable),f=sim.matched.frequency,f0=reference.frequency;
 $('frequency').innerHTML=fmt(Math.abs(f),3)+` <small>${f<0?'i THz':'THz'}</small>`;
 $('frequency').classList.toggle('instability',f<0);$('frequency-shift').textContent=f>0&&f0>0?`${f-f0>=0?'+':''}${fmt((f/f0-1)*100,1)}% vs pristine (${fmt(f0,3)} THz)`:'Imaginary frequency: exponential motion';
 $('overlap').innerHTML=fmt(Math.min(100,sim.matched.overlap*100),1)+'<small>%</small>';
 $('mixture').textContent=params.evolution==='tracked'?'Closest normal-mode eigenspace':`${sim.terms.length} normal-mode components`;
 $('defect-count').innerHTML=(vac+as)+' <small>sites</small>';$('composition').textContent=`${countNi} Ni · ${countTi} Ti · ${vac} vacancies`;
 $('energy').innerHTML=fmt(sim.initialEnergy*1000,2)+' <small>meV</small>';
 $('energy-drift').textContent=unstable?'Unstable harmonic motion':'Total cell energy · no damping';
 $('boundary-tag').textContent=`2 × ${params.n} × ${params.n} periodic · ${sim.model.active.length} atoms solved`;
 springGroups=makeSpringGroups();makeSpectrum();refreshInspector(true);
 const msg=unstable?'This tensor set has an instability. Motion will grow exponentially; playback stops at large displacements.':`${vac} vacancies · ${as} antisite atoms · ${sim.model.bonds.length} spring links · ${fmt(performance.now()-started,0)} ms solve`;
 status(msg,unstable);$('spectrum-note').textContent=`${sim.model.dim} displacement coordinates · 5 neighbor shells · ${sim.model.values.filter(v=>v===0).length} zero-frequency coordinates`;
 }catch(e){playing=false;updatePlay();status('Changes could not be applied: '+e.message,true);console.error(e);}finally{solving=false;$('solve-overlay').hidden=true;}
}
function makeSpringGroups(){if(!sim)return[];const layer=Number($('slice').value),group=new Map();for(const b of sim.model.bonds){const a=sites[b.a],z=sites[b.b];if(a.cx!==layer&&z.cx!==layer)continue;const by=a.pos[1]+b.delta[1],bz=a.pos[2]+b.delta[2],sign=Math.sign(b.delta[0]);const key=[b.shell,a.pos[1],a.pos[2],by,bz,sign].join('/');const old=group.get(key);if(!old||a.cx===layer&&sites[old.a].cx!==layer)group.set(key,b);}return [...group.values()].sort((a,b)=>b.shell-a.shell);}
function makeSpectrum(){if(!sim)return;const m=sim.model,target=sim.target,g=new Float64Array(m.dim);let norm=0;for(let i=0;i<m.dim;i++){g[i]=target[i]*m.sqrt[(i/3)|0];norm+=g[i]*g[i];}spectrumData=P.groups(m).map(group=>{let weight=0;for(const j of group.indices){let c=0;for(let i=0;i<m.dim;i++)c+=m.vectors[i*m.dim+j]*g[i];weight+=c*c;}return {frequency:Math.sign(group.value)*Math.sqrt(Math.abs(group.value))/TAU,weight:weight/(norm||1),matched:Math.abs(group.value-sim.matched.value)<1e-7*Math.max(1,Math.abs(group.value))};});drawSpectrum();}
function resize(){const r=canvas.getBoundingClientRect();width=r.width;height=r.height;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);const s=spectrum.getBoundingClientRect();spectrum.width=Math.round(s.width*dpr);spectrum.height=Math.round(s.height*dpr);sc.setTransform(dpr,0,0,dpr,0,0);drawSpectrum();}
function geometry(){const pad=55,scale=Math.min((width-pad*2)/(params.n+.15),(height-86)/(params.n+.15)),mid=(params.n-.5)/2;return {scale,map:(y,z)=>[width/2+(y-mid)*scale,height/2+7-(z-mid)*scale]};}
function uAt(id,u){const i=sim.model.map[id];return i<0?[0,0,0]:[u[i*3],u[i*3+1],u[i*3+2]];}
function mix(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t));}
function springColor(strain,shell,focus=false){const opacity=focus?.85:shell===1?.62:shell===2?.14:.045;if(!$('color-springs').checked)return `rgba(117,137,159,${opacity})`;const t=Math.min(1,Math.abs(strain)/.045),rgb=mix([172,186,202],strain>=0?[42,191,231]:[164,88,233],t);return `rgba(${rgb.join(',')},${opacity})`;}
function coil(a,b,offset,color,shell,extension){const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);ctx.strokeStyle=color;ctx.lineWidth=shell===1?1.35:.8;ctx.beginPath();if(length<5){const r=5+Math.min(6,Math.abs(extension)*30);ctx.ellipse(a[0]+offset,a[1],r,r*.60,0,0,TAU);ctx.stroke();return;}
 const nx=-dy/length,ny=dx/length,turns=Math.max(3,Math.min(8,Math.floor(length/15))),amp=shell<=2?2.5:1.5,samples=turns*8;
 for(let i=0;i<=samples;i++){const t=i/samples,envelope=Math.min(1,t*8,(1-t)*8),wave=Math.sin(t*turns*TAU)*amp*envelope+offset;const x=a[0]+t*dx+nx*wave,y=a[1]+t*dy+ny*wave;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();}
function draw(){ctx.clearRect(0,0,width,height);if(!sim)return;const g=geometry(),gain=Number($('gain').value)/A,layer=Number($('slice').value),u=lastU||sim.initial,visibleShells=new Set([...document.querySelectorAll('.visible-shell:checked')].map(x=>Number(x.value)));
 const p0=g.map(-.18,-.18),p1=g.map(params.n-.32,params.n-.32);ctx.save();ctx.beginPath();ctx.rect(30,38,width-60,height-68);ctx.clip();
 ctx.strokeStyle=C.grid;ctx.lineWidth=.7;for(let i=0;i<params.n;i++){let a=g.map(i,0),b=g.map(i,params.n-.5);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();a=g.map(0,i);b=g.map(params.n-.5,i);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}
 for(const bond of springGroups){if(!visibleShells.has(bond.shell))continue;const a=sites[bond.a];const endpoint=[a.pos[1]+bond.delta[1],a.pos[2]+bond.delta[2]];if(endpoint.some(v=>v<-.01||v>params.n-.49))continue;const focus=bond.a===selected||bond.b===selected;const ua=uAt(bond.a,u),ub=uAt(bond.b,u),r=Math.hypot(...bond.delta),du=ub.map((x,i)=>x-ua[i]),extension=du.reduce((s,x,i)=>s+x*bond.delta[i]/r,0),strain=extension/(r*A);
 const pa=g.map(a.pos[1]+gain*ua[1],a.pos[2]+gain*ua[2]),pb=g.map(a.pos[1]+bond.delta[1]+gain*ub[1],a.pos[2]+bond.delta[2]+gain*ub[2]);
 // Opposite-depth strands are separated just enough to reveal compression
 // and extension that otherwise overlap exactly in the [100] projection.
 coil(pa,pb,Math.sign(bond.delta[0])*1.7,springColor(strain,bond.shell,focus),bond.shell,extension);
 }
 if($('show-ghost').checked){const phase=reference.frequency<0?Math.cosh(-TAU*reference.frequency*time):Math.cos(TAU*reference.frequency*time);for(const s of sites)if(s.cx===layer){const v=[reference.u[s.id*3]*phase,reference.u[s.id*3+1]*phase,reference.u[s.id*3+2]*phase],q=g.map(s.pos[1]+gain*v[1],s.pos[2]+gain*v[2]);ctx.strokeStyle='#9ba9b970';ctx.lineWidth=1;ctx.beginPath();ctx.arc(q[0],q[1],8,0,TAU);ctx.stroke();}}
 hits=[];for(const s of sites)if(s.cx===layer){const v=uAt(s.id,u),pos=g.map(s.pos[1]+gain*v[1],s.pos[2]+gain*v[2]),depth=gain*v[0],radius=Math.max(6,Math.min(17,9*(1+depth*.65)));hits.push({id:s.id,x:pos[0],y:pos[1],r:radius});
 if(s.id===selected||s.id===pairFirst){ctx.beginPath();ctx.arc(pos[0],pos[1],radius+7,0,TAU);ctx.strokeStyle=s.id===pairFirst?C.purple:C.blue;ctx.lineWidth=1.5;ctx.stroke();}
 if(!s.species){ctx.beginPath();ctx.setLineDash([3,3]);ctx.arc(pos[0],pos[1],9,0,TAU);ctx.strokeStyle=C.blue;ctx.lineWidth=1.4;ctx.stroke();ctx.setLineDash([]);continue;}
 const antisite=s.species!==s.home;if(antisite){ctx.beginPath();ctx.arc(pos[0],pos[1],radius+3.5,0,TAU);ctx.fillStyle='#f6edff';ctx.fill();ctx.strokeStyle=C.purple;ctx.lineWidth=1.7;ctx.stroke();}
 ctx.beginPath();ctx.arc(pos[0],pos[1],radius,0,TAU);ctx.fillStyle=s.species==='Ni'?C.ink:'#fff';ctx.strokeStyle=C.ink;ctx.lineWidth=1.7;ctx.fill();ctx.stroke();
 if(Math.abs(v[0])>1e-5){const cx=pos[0]+radius+5,cy=pos[1]-radius-4,rr=3+Math.min(5,Math.abs(v[0])*25);ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fillStyle='white';ctx.fill();ctx.strokeStyle=v[0]>0?C.cyan:C.purple;ctx.lineWidth=1.3;ctx.stroke();if(v[0]>0){ctx.beginPath();ctx.arc(cx,cy,rr*.3,0,TAU);ctx.fillStyle=C.cyan;ctx.fill();}else{ctx.beginPath();ctx.moveTo(cx-rr*.4,cy-rr*.4);ctx.lineTo(cx+rr*.4,cy+rr*.4);ctx.moveTo(cx-rr*.4,cy+rr*.4);ctx.lineTo(cx+rr*.4,cy-rr*.4);ctx.stroke();}}
 }
 ctx.restore();
 // Fixed, labeled view axes. Positive x is toward the viewer.
 const ax=37,ay=height-29;ctx.strokeStyle=C.muted;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ax,ay-27);ctx.lineTo(ax,ay);ctx.lineTo(ax+30,ay);ctx.stroke();ctx.fillStyle=C.muted;ctx.font='11px system-ui';ctx.fillText('z',ax-4,ay-33);ctx.fillText('y',ax+35,ay+3);ctx.fillText(`slice x = ${layer} · springs through shell 5`,width-235,height-19);
}
function drawSpectrum(){const w=spectrum.width/dpr,h=spectrum.height/dpr;if(!w||!h)return;sc.clearRect(0,0,w,h);if(!spectrumData.length)return;const left=31,right=w-13,top=14,bottom=h-27,min=Math.min(0,...spectrumData.map(x=>x.frequency)),max=Math.max(...spectrumData.map(x=>x.frequency))*1.04,den=max-min||1,x=f=>left+(f-min)/den*(right-left);
 sc.strokeStyle=C.grid;sc.lineWidth=1;for(const val of [0,.5,1]){const y=bottom-val*(bottom-top);sc.beginPath();sc.moveTo(left,y);sc.lineTo(right,y);sc.stroke();sc.fillStyle=C.muted;sc.font='9px system-ui';sc.textAlign='right';sc.fillText(Math.round(val*100)+'%',left-5,y+3);}
 for(const d of spectrumData){const y=bottom-Math.min(1,d.weight)*(bottom-top);sc.strokeStyle=d.matched?C.purple:C.blue;sc.lineWidth=d.matched?4:2;sc.beginPath();sc.moveTo(x(d.frequency),bottom);sc.lineTo(x(d.frequency),y);sc.stroke();}
 sc.fillStyle=C.muted;sc.font='10px system-ui';sc.textAlign='center';for(let i=0;i<4;i++){const f=min+(max-min)*i/3;sc.fillText(fmt(f,1),x(f),bottom+14);}sc.fillText('Frequency / THz (negative = imaginary)',(left+right)/2,h-1);
}
function updatePlay(){$('play').textContent=playing?'Pause':'Play';}
function refreshInspector(force=false){if(selected===null||!sites[selected])return;const s=sites[selected];$('selected-title').textContent=`Site #${s.id} · ${s.species||'vacancy'}`;$('selected-badge').textContent=!s.species?'Missing atom':s.species!==s.home?'Antisite':s.home+' sublattice';$('selected-description').textContent=`Cell (${s.cx}, ${s.cy}, ${s.cz}) · ${s.home} site${s.species?' · '+fmt(P.massOf(s,params),4)+' u':''}`;
 for(const id of ['site-mass','site-mass-reset'])$(id).disabled=!s.species;$('restore-site').disabled=false;
 if(force&&document.activeElement!==$('site-mass'))$('site-mass').value=s.species?fmt(P.massOf(s,params),4):'';
 if(!sim||!s.species){for(const id of ['ux','uy','uz','fx','fy','fz'])$(id).textContent='—';return;}
 const i=sim.model.map[s.id];if(i<0)return;const u=lastU||sim.initial;const f=[0,0,0];for(let a=0;a<3;a++){const row=(i*3+a)*sim.model.dim;for(let j=0;j<sim.model.dim;j++)f[a]-=sim.model.K[row+j]*u[j]*P.ENERGY;}
 for(let a=0;a<3;a++){$(['ux','uy','uz'][a]).textContent=fmt(u[i*3+a],5);$(['fx','fy','fz'][a]).textContent=fmt(f[a],5);}
}
function frame(stamp){const dt=lastStamp?Math.min((stamp-lastStamp)/1000,.05):0;lastStamp=stamp;if(sim){if(playing&&!solving)time+=dt*Number($('speed').value);lastU=P.evaluate(sim,time).u;const m=P.maxDisplacement(lastU);if(!Number.isFinite(m)||sim.terms.some(t=>t.unstable)&&m>.65){playing=false;updatePlay();status('Unstable motion exceeded 0.65 Å. Restart or change the force constants.',true);}draw();$('time-tag').textContent='t = '+fmt(time,3)+' ps';if(stamp-lastInspector>100){refreshInspector();lastInspector=stamp;}}
 requestAnimationFrame(frame);
}
function download(text,type,name){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function exportModel(){download(JSON.stringify({format:'niti-bvk-playground-v1',params,sites,time_ps:time,view:'from +x; horizontal y, vertical z',lattice_parameter_A:A,force_constant_convention:'Kii=sum Cij; Kij=-Cij; all five neighbor shells; onsite derived by acoustic sum rule',model_scope:'User-defined harmonic model; not a fit to the GIFs.'},null,2),'application/json','NiTi_BvK_model.json');}
function exportTrajectory(){if(!sim)return;let end=4;const growth=Math.max(0,...sim.terms.filter(t=>t.unstable).map(t=>t.w));if(growth)end=Math.min(end,2/growth);const rows=['time_ps,site_id,species,mass_u,x0_A,y0_A,z0_A,ux_A,uy_A,uz_A,vx_A_per_ps,vy_A_per_ps,vz_A_per_ps,Fx_eV_per_A,Fy_eV_per_A,Fz_eV_per_A'];
 for(let j=0;j<=400;j++){const t=end*j/400,{u,velocity}=P.evaluate(sim,t,true),f=P.forces(sim.model,u);sim.model.active.forEach((s,i)=>rows.push([t,s.id,s.species,sim.model.masses[i],...s.pos.map(x=>x*A),...u.slice(i*3,i*3+3),...velocity.slice(i*3,i*3+3),...f.slice(i*3,i*3+3)].map(x=>typeof x==='number'?x.toPrecision(12):x).join(',')));}
 download(rows.join('\n')+'\n','text/csv',`NiTi_${params.mode}_trajectory.csv`);status(`Exported 401 exact modal snapshots over ${fmt(end,3)} ps; physical values without display magnification.`);
}
function importHELD(text){const rows=text.split(/\r?\n/).map(line=>line.split(',').map(x=>x.trim()).filter(Boolean)).filter(row=>row.length===22&&row.every(x=>Number.isFinite(Number(x)))).map(row=>row.map(Number));if(!rows.length)throw Error('No numeric 22-column HELD rows found.');const means=Array.from({length:22},(_,i)=>rows.reduce((s,r)=>s+r[i],0)/rows.length),overrides={};P.COMPONENTS.forEach(([name],i)=>overrides[name]=-means[i+2]*16.02176634);params.tensorOverrides=overrides;for(const el of document.querySelectorAll('[data-tensor]'))el.value=fmt(overrides[el.dataset.tensor],8);$('held-note').textContent=`Averaged ${rows.length} fits. Converted offsite Φ from eV/Å² to spring C in N/m; onsite terms will be rebuilt from the bond sums.`;scheduleSolve();return overrides;}
function initTensors(){const holder=$('tensor-inputs');for(let shell=1;shell<=5;shell++){const title=document.createElement('div');title.className='tensor-shell';title.textContent=`Shell ${shell}`;holder.append(title);const grid=document.createElement('div');grid.className='tensor-grid';for(const [name,s,pair,component] of P.COMPONENTS.filter(x=>x[1]===shell)){const label=document.createElement('label');label.textContent=`${name} · ${pair}`;const input=document.createElement('input');input.type='number';input.step='.01';input.dataset.tensor=name;input.setAttribute('aria-label',`${name} shell ${s} ${pair} ${component} in N/m`);input.addEventListener('change',()=>scheduleSolve());label.append(input);grid.append(label);}holder.append(grid);}}
initTensors();syncControls();setTool('inspect');
for(const key of fields){$(key).addEventListener($(key).type==='range'?'input':'change',()=>{updateLabels();scheduleSolve($(key).type==='range'?140:0);});}
$('n').addEventListener('change',()=>scheduleSolve());$('evolution').addEventListener('change',()=>{updateLabels();scheduleSolve();});
for(const el of document.querySelectorAll('[data-mode]'))el.addEventListener('click',()=>{params.mode=el.dataset.mode;syncControls();scheduleSolve();});
for(const el of document.querySelectorAll('[data-tool]'))el.addEventListener('click',()=>setTool(el.dataset.tool));
$('slice').addEventListener('change',()=>{pairFirst=null;selected=sites.find(s=>s.cx===Number($('slice').value))?.id;springGroups=makeSpringGroups();refreshInspector(true);});
$('play').addEventListener('click',()=>{playing=!playing;updatePlay();});$('restart').addEventListener('click',()=>{time=0;lastU=sim?P.evaluate(sim,0).u:null;});$('step').addEventListener('click',()=>{playing=false;time+=.02;updatePlay();});
for(const key of ['speed','gain'])$(key).addEventListener('input',updateLabels);
$('clear').addEventListener('click',()=>{saveUndo();sites.forEach(s=>{s.species=s.home;s.massOverride=null;});pairFirst=null;scheduleSolve();});
$('undo').addEventListener('click',()=>{if(!history.length)return;restoreSnapshot(history.pop());$('undo').disabled=history.length===0;scheduleSolve();});
$('restore-site').addEventListener('click',()=>{if(selected===null)return;saveUndo();const s=sites[selected];s.species=s.home;s.massOverride=null;scheduleSolve();});
$('site-mass').addEventListener('change',()=>{if(selected===null)return;const value=Number($('site-mass').value);if(!Number.isFinite(value)||value<=0){status('Site mass must be positive.',true);return;}saveUndo();sites[selected].massOverride=value;scheduleSolve();});
$('site-mass-reset').addEventListener('click',()=>{if(selected===null)return;saveUndo();sites[selected].massOverride=null;scheduleSolve();});
$('defaults').addEventListener('click',()=>{sim=null;lastU=null;springGroups=[];reference=null;refKey='';params={...P.DEFAULTS};sites=P.sitesFor(params.n);history=[];pairFirst=null;selected=10;time=0;$('undo').disabled=true;$('slice').value='0';$('held-note').textContent='';setTool('inspect');syncControls();scheduleSolve();});
canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null;for(const h of hits){const d=Math.hypot(h.x-x,h.y-y);if(d<Math.max(h.r+12,22)&&(!best||d<best.d))best={id:h.id,d};}if(best)editSite(best.id);});
canvas.addEventListener('keydown',e=>{const delta={ArrowLeft:-2*params.n,ArrowRight:2*params.n,ArrowUp:2,ArrowDown:-2}[e.key];if(delta!==undefined){e.preventDefault();const start=Number($('slice').value)*2*params.n*params.n,n=2*params.n*params.n;selected=start+(((selected??start)-start+delta)%n+n)%n;refreshInspector(true);}if(e.key==='Enter'&&selected!==null){e.preventDefault();editSite(selected);}});
$('references').addEventListener('click',()=>$('reference-dialog').showModal());$('close-reference').addEventListener('click',()=>$('reference-dialog').close());$('export-model').addEventListener('click',exportModel);$('trajectory').addEventListener('click',exportTrajectory);
$('import-held').addEventListener('click',()=>$('held-file').click());$('held-file').addEventListener('change',async()=>{try{const f=$('held-file').files[0];if(f)importHELD(await f.text());}catch(e){status(e.message,true);}});$('clear-tensors').addEventListener('click',()=>{params.tensorOverrides=null;document.querySelectorAll('[data-tensor]').forEach(el=>el.value='');$('held-note').textContent='';scheduleSolve();});
new ResizeObserver(resize).observe($('board').parentElement);new ResizeObserver(drawSpectrum).observe($('spectrum'));
window.addEventListener('resize',resize);
window.NiTiLab={getState:()=>({params:{...params},sites:sites.map(s=>({...s})),time,playing,tool,selected,pairFirst,solving,error:$('status').classList.contains('error')}),getSimulation:()=>sim,applyAtSite:editSite,setTool,importHELD,rebuild:scheduleSolve};
resize();scheduleSolve();requestAnimationFrame(frame);
})();
