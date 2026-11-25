/* NiTi harmonic lattice engine. SI springs (N/m), masses (u), time (ps),
   positions/displacements (Angstrom). Standalone browser + Node, no dependencies. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.NiTiPhysics=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const AMU=1.66053906660e-27, CONV=1e-24/AMU, ENERGY=1e-20/1.602176634e-19;
const DEFAULTS=Object.freeze({n:4,mNi:58.6934,mTi:47.867,kNiTi:18,kNiNi:12,kTiTi:10,transverse:0.18,second:0.35,shell3:0.12,shell4:0.08,shell5:0.04,tensorOverrides:null,antisiteFactor:1,amplitude:0.12,mode:'M',evolution:'tracked'});
function sitesFor(n){const out=[];for(let x=0;x<2;x++)for(let y=0;y<n;y++)for(let z=0;z<n;z++)for(let b=0;b<2;b++)out.push({id:out.length,cx:x,cy:y,cz:z,basis:b,home:b?'Ti':'Ni',species:b?'Ti':'Ni',massOverride:null,pos:[x+b*.5,y+b*.5,z+b*.5]});return out;}
function validate(p,sites){if(![4,6].includes(p.n))throw Error('Use a 4 × 4 or 6 × 6 periodic lattice.');for(const k of ['mNi','mTi'])if(!Number.isFinite(p[k])||p[k]<=0)throw Error('Atomic masses must be positive.');for(const k of ['kNiTi','kNiNi','kTiTi','transverse','second','shell3','shell4','shell5','antisiteFactor'])if(!Number.isFinite(p[k])||p[k]<0)throw Error('Spring parameters must be finite and nonnegative.');if(p.transverse>1)throw Error('Transverse fraction must be between 0 and 1.');if(!Number.isFinite(p.amplitude)||p.amplitude<=0)throw Error('Amplitude must be positive.');if(sites.length!==4*p.n*p.n)throw Error('Site count does not match lattice.');for(const s of sites){if(!['Ni','Ti',null].includes(s.species))throw Error('Invalid atom species.');if(s.massOverride!==null&&(!Number.isFinite(s.massOverride)||s.massOverride<=0))throw Error('Site masses must be positive.');}}
function massOf(s,p){return s.massOverride===null?(s.species==='Ni'?p.mNi:p.mTi):s.massOverride;}
function symmetricEigen(matrix,n,tolerance=2e-12){
 const a=new Float64Array(matrix),v=new Float64Array(n*n);for(let i=0;i<n;i++)v[i*n+i]=1;
 let scale=0;for(let i=0;i<n;i++)scale=Math.max(scale,Math.abs(a[i*n+i]));scale=Math.max(scale,1e-30);
 let converged=false,sweeps=0;
 for(let sweep=0;sweep<70;sweep++){
  let off=0;for(let p=0;p<n;p++)for(let q=p+1;q<n;q++)off=Math.max(off,Math.abs(a[p*n+q]));
  if(off<tolerance*scale){converged=true;break;}
  const threshold=sweep<5?off*.04:tolerance*scale;
  for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
   const apq=a[p*n+q];if(Math.abs(apq)<=threshold)continue;
   const tau=(a[q*n+q]-a[p*n+p])/(2*apq);
   const t=(tau>=0?1:-1)/(Math.abs(tau)+Math.hypot(1,tau)),c=1/Math.sqrt(1+t*t),s=t*c;
   a[p*n+p]-=t*apq;a[q*n+q]+=t*apq;a[p*n+q]=a[q*n+p]=0;
   for(let k=0;k<n;k++)if(k!==p&&k!==q){const x=a[k*n+p],y=a[k*n+q];a[k*n+p]=a[p*n+k]=c*x-s*y;a[k*n+q]=a[q*n+k]=s*x+c*y;}
   for(let k=0;k<n;k++){const x=v[k*n+p],y=v[k*n+q];v[k*n+p]=c*x-s*y;v[k*n+q]=s*x+c*y;}
  }sweeps++;
 }
 if(!converged){let off=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)off=Math.max(off,Math.abs(a[i*n+j]));if(off>tolerance*scale*8)throw Error('Eigenvalue solver did not converge.');}
 const order=Array.from({length:n},(_,i)=>i).sort((i,j)=>a[i*n+i]-a[j*n+j]);
 const values=new Float64Array(n),vectors=new Float64Array(n*n);
 order.forEach((old,j)=>{values[j]=a[old*n+old];for(let i=0;i<n;i++)vectors[i*n+j]=v[i*n+old];});
 return {values,vectors,sweeps};
}
const COMPONENTS=[
 ['c1xx',1,'Ni–Ti','xx'],['c1xy',1,'Ni–Ti','xy'],
 ['A2xx',2,'Ni–Ni','xx'],['A2yy',2,'Ni–Ni','yy'],['B2xx',2,'Ti–Ti','xx'],['B2yy',2,'Ti–Ti','yy'],
 ['A3xx',3,'Ni–Ni','xx'],['A3yy',3,'Ni–Ni','yy'],['A3yz',3,'Ni–Ni','yz'],['B3xx',3,'Ti–Ti','xx'],['B3yy',3,'Ti–Ti','yy'],['B3yz',3,'Ti–Ti','yz'],
 ['c4xx',4,'Ni–Ti','xx'],['c4yy',4,'Ni–Ti','yy'],['c4xy',4,'Ni–Ti','xy'],['c4yz',4,'Ni–Ti','yz'],
 ['A5xx',5,'Ni–Ni','xx'],['A5xy',5,'Ni–Ni','xy'],['B5xx',5,'Ti–Ti','xx'],['B5xy',5,'Ti–Ti','xy']
];
function tensorComponents(p){
 const t={},r=p.transverse,k=p.kNiTi;
 t.c1xx=k*(r+(1-r)/3);t.c1xy=k*(1-r)/3;
 for(const [a,base] of [['A',p.kNiNi],['B',p.kTiTi]]){
  t[a+'2xx']=base*p.second;t[a+'2yy']=base*p.second*r;
  t[a+'3xx']=base*p.shell3*r;t[a+'3yy']=base*p.shell3*(r+(1-r)/2);t[a+'3yz']=base*p.shell3*(1-r)/2;
  t[a+'5xx']=base*p.shell5*(r+(1-r)/3);t[a+'5xy']=base*p.shell5*(1-r)/3;
 }
 t.c4xx=k*p.shell4*(r+(1-r)*9/11);t.c4yy=k*p.shell4*(r+(1-r)/11);t.c4xy=k*p.shell4*(1-r)*3/11;t.c4yz=k*p.shell4*(1-r)/11;
 if(p.tensorOverrides)for(const [name,value] of Object.entries(p.tensorOverrides)){if(!COMPONENTS.some(x=>x[0]===name)||!Number.isFinite(value))throw Error('Invalid force-constant tensor component.');t[name]=value;}
 return t;
}
function tensorFor(shell,delta,sa,sb,p,t){
 const C=new Float64Array(9),sgn=(i,j)=>Math.sign(delta[i]*delta[j]),pair=[sa.species,sb.species].sort().join('');
 let scale=1;
 const component=name=>{
  if(pair==='NiNi')return t['A'+name];if(pair==='TiTi')return t['B'+name];
  // Explicit closure for an antisite-created unlike bond in an even shell.
  const denom=(p.kNiNi+p.kTiTi)/2;
  return (t['A'+name]+t['B'+name])/2*(denom>0?p.kNiTi/denom:1);
 };
 if(shell===1||shell===4){const base=p.kNiTi;const chemical=pair==='NiTi'?base:pair==='NiNi'?p.kNiNi:p.kTiTi;scale=base>0?chemical/base:1;}
 if(sa.species!==sa.home||sb.species!==sb.home)scale*=p.antisiteFactor;
 if(shell===1||shell===5){const diag=shell===1?t.c1xx:component('5xx'),off=shell===1?t.c1xy:component('5xy');for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i*3+j]=(i===j?diag:off*sgn(i,j))*scale;}
 else if(shell===2){const axis=delta.findIndex(x=>Math.abs(x)>.1);for(let i=0;i<3;i++)C[i*3+i]=component(i===axis?'2xx':'2yy')*scale;}
 else if(shell===3){const zero=delta.findIndex(x=>Math.abs(x)<.1);for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i*3+j]=(i===j?component(i===zero?'3xx':'3yy'):(i!==zero&&j!==zero?component('3yz')*sgn(i,j):0))*scale;}
 else if(shell===4){const axis=delta.findIndex(x=>Math.abs(x)>1);for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i*3+j]=(i===j?(i===axis?t.c4xx:t.c4yy):(i===axis||j===axis?t.c4xy:t.c4yz)*sgn(i,j))*scale;}
 return C;
}
const NEIGHBORS=[[],[]];
for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++){
 const d=[x+(b-a)/2,y+(b-a)/2,z+(b-a)/2],r2=d.reduce((s,v)=>s+v*v,0),shell=[.75,1,2,2.75,3].findIndex(v=>Math.abs(v-r2)<1e-10)+1;
 if(!shell)continue;const first=d.find(v=>Math.abs(v)>1e-10);if(first<0)continue;
 NEIGHBORS[a].push({b,shift:[x,y,z],delta:d,shell});
}
function build(p,sites){
 validate(p,sites);const active=sites.filter(s=>s.species),count=active.length,dim=count*3;
 if(count<2)throw Error('Keep at least two occupied sites.');
 const map=new Int32Array(sites.length).fill(-1);active.forEach((s,i)=>map[s.id]=i);
 const masses=Float64Array.from(active,s=>massOf(s,p)),sqrt=Float64Array.from(masses,Math.sqrt),K=new Float64Array(dim*dim),bonds=[],tensors=tensorComponents(p),cache=new Map();
 const wrap=(v,n)=>(v%n+n)%n;
 const id=(x,y,z,b)=>2*((wrap(x,2)*p.n+wrap(y,p.n))*p.n+wrap(z,p.n))+b;
 for(const sa of sites)for(const nb of NEIGHBORS[sa.basis]){
  const b=id(sa.cx+nb.shift[0],sa.cy+nb.shift[1],sa.cz+nb.shift[2],nb.b),sb=sites[b];
  if(!sa.species||!sb.species||sa.id===b)continue;
  const key=nb.shell+'/'+nb.delta.join(',')+'/'+sa.species+'/'+sb.species+'/'+(sa.species!==sa.home||sb.species!==sb.home);
  let C=cache.get(key);if(!C){C=tensorFor(nb.shell,nb.delta,sa,sb,p,tensors);cache.set(key,C);}
  const ia=map[sa.id]*3,ib=map[b]*3;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const v=C[i*3+j];K[(ia+i)*dim+ia+j]+=v;K[(ib+i)*dim+ib+j]+=v;K[(ia+i)*dim+ib+j]-=v;K[(ib+i)*dim+ia+j]-=v;}
  bonds.push({a:sa.id,b,delta:nb.delta.slice(),shell:nb.shell,C:Array.from(C)});
 }
 const D=new Float64Array(dim*dim);for(let i=0;i<dim;i++)for(let j=0;j<dim;j++)D[i*dim+j]=CONV*K[i*dim+j]/(sqrt[(i/3)|0]*sqrt[(j/3)|0]);
 const eig=symmetricEigen(D,dim),largest=Math.max(...Array.from(eig.values,Math.abs),1e-30),zeroTolerance=largest*2e-9;
 for(let i=0;i<dim;i++)if(Math.abs(eig.values[i])<zeroTolerance)eig.values[i]=0;
 return {p:{...p},sites,active,map,masses,sqrt,K,D,dim,bonds,tensors,...eig,zeroTolerance};
}
function groups(model){const out=[];for(let j=0;j<model.dim;j++){const val=model.values[j];if(Math.abs(val)<=model.zeroTolerance)continue;const last=out[out.length-1];if(last&&Math.abs(val-last.value)<Math.max(1,Math.abs(val))*1e-7)last.indices.push(j);else out.push({value:val,indices:[j]});}return out;}
function massVector(model,physical){const g=new Float64Array(model.dim);for(let i=0;i<model.dim;i++)g[i]=physical[i]*model.sqrt[(i/3)|0];return g;}
function removeCOM(model,u){let total=0;const c=[0,0,0];model.active.forEach((s,i)=>{total+=model.masses[i];for(let a=0;a<3;a++)c[a]+=model.masses[i]*u[i*3+a];});for(let i=0;i<model.active.length;i++)for(let a=0;a<3;a++)u[i*3+a]-=c[a]/total;return u;}
function maxDisplacement(u){let m=0;for(let i=0;i<u.length;i+=3)m=Math.max(m,Math.hypot(u[i],u[i+1],u[i+2]));return m;}
function projectGroup(model,physical){const target=massVector(model,physical),norm=target.reduce((a,b)=>a+b*b,0);let best=null;for(const group of groups(model)){const c=[];let weight=0;for(const j of group.indices){let dot=0;for(let i=0;i<model.dim;i++)dot+=model.vectors[i*model.dim+j]*target[i];c.push(dot);weight+=dot*dot;}if(!best||weight>best.weight)best={...group,weight,c};}if(!best||norm<1e-25)throw Error('No finite-frequency mode overlaps this excitation. Increase the spring constants.');const u=new Float64Array(model.dim);best.indices.forEach((j,k)=>{for(let i=0;i<model.dim;i++)u[i]+=model.vectors[i*model.dim+j]*best.c[k]/model.sqrt[(i/3)|0];});return {...best,overlap:best.weight/norm,u,frequency:Math.sign(best.value)*Math.sqrt(Math.abs(best.value))/(2*Math.PI),unstable:best.value<0};}
function seed(model,mode){const u=new Float64Array(model.dim);model.active.forEach((s,i)=>{const phase=(s.cy+(mode==='M'?s.cz:0))%2?-1:1;if(mode==='M'){u[i*3+1]=phase/Math.SQRT2;u[i*3+2]=phase/Math.SQRT2;}else if(s.home==='Ni')u[i*3]=phase;});return u;}
function potential(model,u){let sum=0;for(let i=0;i<model.dim;i++){let f=0;for(let j=0;j<model.dim;j++)f+=model.K[i*model.dim+j]*u[j];sum+=u[i]*f;}return .5*sum*ENERGY;}
function makeReference(p){const model=build(p,sitesFor(p.n)),matched=projectGroup(model,seed(model,p.mode));const scale=p.amplitude/maxDisplacement(matched.u),u=Float64Array.from(matched.u,x=>x*scale);return {model,u,frequency:matched.frequency,overlap:matched.overlap,energy:potential(model,u),group:matched};}
function prepare(p,sites,reference){const model=build(p,sites),ref=reference||makeReference(p),target=new Float64Array(model.dim);model.active.forEach((s,i)=>{for(let a=0;a<3;a++)target[i*3+a]=ref.u[s.id*3+a];});removeCOM(model,target);const matched=projectGroup(model,target);let initial;
 if(p.evolution==='tracked'){const energy=potential(model,matched.u);if(Math.abs(energy)<1e-25)throw Error('Selected mode has zero energy.');const scale=energy>0&&ref.energy>0?Math.sqrt(ref.energy/energy):p.amplitude/maxDisplacement(matched.u);initial=Float64Array.from(matched.u,x=>x*scale);}else initial=target;
 const q=massVector(model,initial),coeff=new Float64Array(model.dim),terms=[];
 for(let j=0;j<model.dim;j++){let dot=0;for(let i=0;i<model.dim;i++)dot+=model.vectors[i*model.dim+j]*q[i];coeff[j]=dot;if(Math.abs(dot)>1e-12)terms.push({j,c:dot,w:Math.sqrt(Math.abs(model.values[j])),unstable:model.values[j]<0});}
 return {model,ref,target,initial,coeff,terms,matched,initialEnergy:potential(model,initial)};
}
function evaluate(sim,time,withVelocity=false){const {model,terms}=sim,u=new Float64Array(model.dim),velocity=withVelocity?new Float64Array(model.dim):null;for(const term of terms){const c=term.c*(term.unstable?Math.cosh(term.w*time):Math.cos(term.w*time)),v=withVelocity?term.c*term.w*(term.unstable?Math.sinh(term.w*time):-Math.sin(term.w*time)):0;for(let i=0;i<model.dim;i++){const e=model.vectors[i*model.dim+term.j]/model.sqrt[(i/3)|0];u[i]+=e*c;if(withVelocity)velocity[i]+=e*v;}}return {u,velocity};}
function forces(model,u){const out=new Float64Array(model.dim);for(let i=0;i<model.dim;i++){let f=0;for(let j=0;j<model.dim;j++)f-=model.K[i*model.dim+j]*u[j];out[i]=f*ENERGY;}return out;}
function totalEnergy(sim,time){const {u,velocity}=evaluate(sim,time,true);let kinetic=0;for(let i=0;i<sim.model.dim;i++)kinetic+=.5*sim.model.masses[(i/3)|0]*velocity[i]*velocity[i]*ENERGY/CONV;return potential(sim.model,u)+kinetic;}
return {DEFAULTS,CONV,ENERGY,COMPONENTS,NEIGHBORS,tensorComponents,tensorFor,sitesFor,massOf,symmetricEigen,build,groups,seed,makeReference,prepare,evaluate,forces,potential,totalEnergy,maxDisplacement,projectGroup};
});
