'use strict';
// ===== Haut der Animos: Material je Art, Fell-, Feder- und Schuppenkleid, Lider, Krallen, Hohlraumschatten =====
if(M3.ok)(()=>{const D=M3.D,T=M3.T,{V,attr,mat,blade,tube,shard,ball,merge,finish,Mod}=T,{sin,cos,PI,abs,max,min,sqrt,hypot,pow}=Math,C=c=>new THREE.Color(c);
// Zufall mit festem Start: gleiche Art sieht immer gleich aus
const rn=s=>()=>{s=(s*16807+11)%2147483647;return s/2147483647};
const MT={f:1,s:2,r:3,m:4,v:5,b:6,e:7,c:8,i:9,l:10,g:11,n:0};
// Farbe eines Punktes aus der Bemalung
const painter=b=>{const cs=b.pt.map(p=>C(p[0])),c0=C(b.c||'#fff');return(x,y,z,q)=>{q.copy(c0);b.pt.forEach((p,i)=>{if(p[1](x,y,z)>0)q.copy(cs[i])});return q}};
// Punkte gleichmäßig über ein Netz verteilen
function scatter(b,n,d,r,ok){const P=b.P,N=b.N,cnt=P.length/3,G=new Map(),L=[],k=(x,y,z)=>(x+4096)+8192*((y+4096)+8192*(z+4096)),q=v=>Math.floor(v/d);for(let t=0;t<n*7&&L.length<n;t++){const i=(r()*cnt|0)*3,x=P[i],y=P[i+1],z=P[i+2],a=q(x),e=q(y),c=q(z);let hit=0;for(let X=a-1;X<=a+1&&!hit;X++)for(let Y=e-1;Y<=e+1&&!hit;Y++)for(let Z=c-1;Z<=c+1&&!hit;Z++){const l=G.get(k(X,Y,Z));if(l)for(const j of l)if((P[j]-x)**2+(P[j+1]-y)**2+(P[j+2]-z)**2<d*d){hit=1;break}}if(hit)continue;if(ok&&!ok(x,y,z,N[i],N[i+1],N[i+2]))continue;const g=k(a,e,c);(G.get(g)||G.set(g,[]).get(g)).push(i);L.push(i)}return L}
// Form eines Haarbüschels, einer Feder oder Schuppe: [quer, längs, hoch] je Punkt
const SHP={fur:{v:[[-.6,0,0],[.6,0,0],[-1,.42,.3],[0,.45,1],[1,.42,.3],[-.35,.78,.55],[.35,.78,.55],[0,1,.35]],t:[0,1,3,0,3,2,1,4,3,2,3,5,3,6,5,3,4,6,5,6,7]},
 feather:{v:[[-.5,0,0],[.5,0,0],[-1,.4,.25],[0,.4,1],[1,.4,.25],[-.86,.78,.4],[0,.8,1],[.86,.78,.4],[0,1,.7]],t:[0,1,3,0,3,2,1,4,3,2,3,6,2,6,5,3,4,7,3,7,6,5,6,8,6,7,8]},
 scale:{v:[[-.85,0,0],[.85,0,0],[-1,.5,.7],[0,.45,1.15],[1,.5,.7],[-.6,.86,.8],[.6,.86,.8],[0,1.02,.75]],t:[0,1,3,0,3,2,1,4,3,2,3,5,3,6,5,3,4,6,5,6,7]}};
// Kleid über einem Körper
function coat(m,b,o,lod,seed){const r=rn(seed+7),sp=SHP[o.sh||'fur'],pc=painter(b),nb=b.N,dc=(m.dc||[]).filter(e=>e.F===b.F||1),ey=dc.filter(e=>e.eye),q=C('#fff');
 let mz=o.mz;if(!mz){if(ey.length){const a=ey.reduce((s,e)=>[s[0]+e.p[0]/ey.length,s[1]+e.p[1]/ey.length,s[2]+e.p[2]/ey.length],[0,0,0]);mz=[0,a[1]-.1,a[2]+.22]}else mz=[0,1.2,.9]}
 const L0=o.l||.075,W0=o.w||.0165,d=(o.d||.0275)*(lod?1.75:1)/(o.k||1),n=lod?(o.n||3800)*.35:o.n||3800,fade=o.fade==null?.34:o.fade;
 const pts=scatter(b,n,d,r,(x,y,z,nx,ny,nz)=>{for(const e of dc)if(hypot(x-e.p[0],y-e.p[1],z-e.p[2])<e.r*(e.eye?.86:.8))return false;if(o.ok&&!o.ok(x,y,z,nx,ny,nz))return false;return y>(o.y0==null?.05:o.y0)});
 const P=[],Nn=[],UV=[],VC=[],I=[],SI=[],SW=[],n_=V(),f_=V(),s_=V(),nq=V();let k=0;for(const i of pts){const x=b.P[i],y=b.P[i+1],z=b.P[i+2];n_.set(nb[i],nb[i+1],nb[i+2]);let e=9;for(const c of ey)e=min(e,hypot(x-c.p[0],y-c.p[1],z-c.p[2])-c.r);const me=hypot(x-mz[0],y-mz[1],z-mz[2]);
  let g=min(1,.3+max(0,min(e,me-.16))/fade);const low=y<(o.leg||.34)?.35+.65*y/(o.leg||.34):1;g*=low;if(o.mul)g*=o.mul(x,y,z);if(g<.12)continue;
  // Strich: weg von der Schnauze, dazu Schwerkraft
  if(o.fl)f_.set(...o.fl(x,y,z));else{f_.set(x-mz[0],y-mz[1],z-mz[2]).normalize();f_.y-=(o.gr==null?.5:o.gr)+(y<.5?.8:0)}f_.x+=(r()-.5)*.35;f_.y+=(r()-.5)*.35;f_.z+=(r()-.5)*.35;f_.addScaledVector(n_,-f_.dot(n_));if(f_.lengthSq()<1e-5)continue;f_.normalize();s_.crossVectors(f_,n_);
  const l=L0*g*(.78+r()*.5),w=W0*(.8+r()*.45)*(lod?1.6:1)*min(1,.45+g*.6),lf=(o.lf==null?.34:o.lf)*l,up=o.up||.0;pc(x,y,z,q);const v=1+(r()-.5)*(o.va||.24),bi=b.SI?i/3*4:0;
  for(const[a,t,h]of sp.v){const X=a*w,Y=t*l-.006,H=lf*t*(1-t*.35)*1.4+h*w*.32+up*t*l-.004;P.push(x+s_.x*X+f_.x*Y+n_.x*H,y+s_.y*X+f_.y*Y+n_.y*H,z+s_.z*X+f_.z*Y+n_.z*H);nq.copy(n_).addScaledVector(s_,a*.42).addScaledVector(f_,(t-.4)*(o.tip||.25)).normalize();Nn.push(nq.x,nq.y,nq.z);UV.push(a*.5+.5,t);const c=v*(.66+.42*t+(1-abs(a))*.08);VC.push(q.r*c,q.g*c,q.b*c);for(let j=0;j<4;j++){SI.push(b.SI[bi+j]);SW.push(b.SW[bi+j])}}
  for(const t of sp.t)I.push(k+t);k+=sp.v.length}
 if(!k)return;const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',Nn,3);attr(g,'uv',UV,2);attr(g,'vc',VC,3);g.setIndex(I);skinned(m,g,SI,SW,{vc:1,ds:1,mt:0,tex:.05,gloss:o.gl||0,noOl:!o.ol})}
function skinned(m,g,SI,SW,o){g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));attr(g,'skinWeight',SW,4);if(!g.attributes.mk)finish(g,(o.pt||[]).map(p=>p[1]),o.flat);const M=mat({...o,cs:(o.pt||[]).map(p=>p[0]),skin:1});for(const x of[M,M.ol])if(x){const s=new THREE.SkinnedMesh(g,x);s.frustumCulled=false;m.g.add(s);m.sm.push(s)}(m.sk||(m.sk=[])).push([g,M]);return M}
// Anbauteile, die sich mit der Haut bewegen: Liste [Geometrie, Wurzelpunkt]
function graft(m,L,o,b){b=b||m.bod[0];if(!L.length)return;const SI=[],SW=[],gs=[];for(let[g,p]of L)for(const e of Array.isArray(g)?g.flat(9):[g]){let B=0,D_=1e9;for(let i=0;i<b.P.length;i+=3){const d=(b.P[i]-p[0])**2+(b.P[i+1]-p[1])**2+(b.P[i+2]-p[2])**2;if(d<D_){D_=d;B=i/3*4}}for(let i=0;i<e.attributes.position.count;i++)for(let j=0;j<4;j++){SI.push(b.SI[B+j]);SW.push(b.SW[B+j])}gs.push(e)}skinned(m,merge(gs),SI,SW,o)}
// Oberfläche treffen: Startpunkt und Richtung
const hit=(F,p,d,far=3)=>{const l=hypot(...d);d=d.map(v=>v/l);let t=0;for(let i=0;i<70;i++){const e=F(p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t);if(e<.002)return[p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t];t+=max(.002,e*.8);if(t>far)return null}return null};
const nrm=(F,p)=>{const e=.006,a=[0,1,2].map(i=>{const q=p.slice(),w=p.slice();q[i]+=e;w[i]-=e;return F(...q)-F(...w)}),l=hypot(...a)||1;return a.map(v=>v/l)};
const uni=m=>(x,y,z)=>{let d=9;for(const b of m.bod)d=min(d,b.F(x,y,z));return d};
// Gebogener Kegel für Dornen, Krallen, Hörner
const cone=(p,d,l,r,bend=[0,0,0],n=5)=>tube([p,[p[0]+d[0]*l*.5+bend[0]*.35,p[1]+d[1]*l*.5+bend[1]*.35,p[2]+d[2]*l*.5+bend[2]*.35],[p[0]+d[0]*l+bend[0],p[1]+d[1]*l+bend[1],p[2]+d[2]*l+bend[2]]],t=>r*pow(1-t,.8)+.0015,{n,m:7});
// Lider: Wulst über und unter dem Auge in Hautfarbe
function lids(m,o){for(const e of(m.dc||[]).filter(e=>e.eye)){const b=m.bod.find(b=>b.F===e.F)||m.bod[0],s=e.s||{},T_=e.top,n=T_.length-1,at=(u,v)=>{const x=max(0,min(n,(u*.5+.5)*n)),y=max(0,min(n,(v*.5+.5)*n)),i=min(n-1,x|0),j=min(n-1,y|0),a=x-i,c=y-j,M=(p,q,t)=>p.map((w,k)=>w+(q[k]-w)*t);return M(M(T_[i][j],T_[i+1][j],a),M(T_[i][j+1],T_[i+1][j+1],a),c)};
  const W=min(1,(s.wd||44)/64*1.04),H=min(.96,(s.ht||54)/64*1.03),sl=((s.sl||0)*.6+.2)*(s.s||1),d=e.d,up=[],lo=[];for(let i=0;i<=8;i++){const u=i/8*2-1,q=1-u*u;const p=at(u*W*1.06,H*(.3+.5*q)+u*sl*H*.6);up.push([p[0]+d.x*-.004,p[1],p[2]-d.z*.006]);const p2=at(u*W*.98,-H*(.02+.78*q)+u*sl*H*.3);lo.push([p2[0],p2[1],p2[2]-d.z*.002])}
  const q=C('#fff');painter(b)(...up[4].map((v,i)=>i==1?v+.02:v),q);const c='#'+q.clone().multiplyScalar(o.lid||.74).getHexString(),w=e.w*(o.lw||.085);const G=[[tube(up,t=>w*pow(sin(PI*min(1,.1+t*.84)),.7),{n:14,m:7}),e.p]];if(o.lo!==0)G.push([tube(lo,t=>w*.45*pow(sin(PI*(.06+t*.88)),.8),{n:12,m:6}),e.p]);
  if(b.SI&&m.bod.includes(b))graft(m,G,{c,mt:o.mt==5?0:o.mt,tex:.1,noOl:1,gloss:o.gloss},b)}}
// Krallen an Pfoten mit Zehen
function claws(m,q,c){const{w,L,r,f=1}=q,G=[];for(const[z,x0]of[[L,w],[-L-.03,w]])for(const s of[1,-1])for(const i of[-1,0,1]){const x=s*x0+i*r*.68*f,Z=z+.035*f+r*(1.28-abs(i)*.22)*f+r*.42*f;G.push([cone([x,.05*f,Z],[i*.12,.12,1],r*.8*f,r*.24*f,[0,-r*.55*f,0]),[x,.05,Z-.03]])}graft(m,G,{c,gloss:.7,mt:0,tex:.05})}
// Rückenkamm: n Dornen entlang z
function ridge(m,o){const F=o.b!=null?m.bod[o.b].F:uni(m),b=m.bod[o.b||0],G=[];for(let i=0;i<o.n;i++){const k=o.n>1?i/(o.n-1):0,z=o.z[0]+(o.z[1]-o.z[0])*k,x=(o.x||0)*(o.zz?(i%2?1:-1):1),p=hit(F,[x,o.top||3.2,z],[0,-1,0],4);if(!p)continue;const h=o.h*(o.pf?o.pf(k):sin(PI*(.14+k*.76))),w=o.w*(.6+.4*h/o.h),N=nrm(F,p),y=p[1]-.02;const lean=o.lean==null?.55:o.lean;
   if(o.st=='plate')G.push([blade([[p[0],y,p[2]],[p[0]+N[0]*h*.55,y+h*.6,p[2]-lean*h*.35],[p[0]+N[0]*h*.8,y+h,p[2]-lean*h*.9]],t=>w*pow(sin(PI*min(1,.24+t*.76)),.8),[1,0,.05],{th:o.th||.018,n:7,m:5}),p]);
   else if(o.st=='shard')G.push([shard([p[0],y,p[2]],[p[0]+N[0]*h*.5,y+h,p[2]-lean*h*.5],w,5),p]);
   else G.push([cone([p[0],y,p[2]],[N[0]*.6,1,-lean*.5],h,w,[0,-h*.08,-lean*h*.45],7),p])}graft(m,G,{mt:0,gloss:.35,tex:.1,...o.m,flat:o.st=='shard'},b)}
// Leuchtende oder dunkle Linien auf der Haut: Punktlisten als Blickstrahlen [x,y] von vorn, Seite oder oben
function rune(m,L,o){const F=uni(m),G=[];for(const l of L){const pts=[];for(const p of l.p){const h=l.a=='s'?hit(F,[l.s*2,p[1],p[0]],[-l.s,0,0],4):l.a=='o'?hit(F,[p[0],3.2,p[1]],[0,-1,0],4):hit(F,[p[0],p[1],3],[0,0,-1],5);if(h)pts.push(h)}if(pts.length>1)G.push([tube(pts,t=>(o.r||.011)*(sin(PI*(.08+t*.84))*.7+.3),{n:pts.length*5,m:5}),pts[pts.length>>1]])}for(const g of G)graft(m,[g],{noOl:1,tex:0,...o.m})}
// Hohlraumschatten aus dem Abstandsfeld
function shadeAO(m,low){const CC=m.bod.map(()=>new Map()),cs=.16,F=(x,y,z)=>{let d=9;const i=Math.floor(x/cs),j=Math.floor(y/cs),k=Math.floor(z/cs),key=(i+512)+1024*((j+512)+1024*(k+512));for(let n=0;n<m.bod.length;n++){const f=m.bod[n].F;if(!f.pick){d=min(d,f(x,y,z));continue}let l=CC[n].get(key);if(!l)CC[n].set(key,l=f.pick((i+.5)*cs,(j+.5)*cs,(k+.5)*cs,.32));if(!l[0].length)continue;f.use(l);d=min(d,f(x,y,z));f.use()}return d},D_=low?[.07]:[.045,.13],one=(g,off)=>{const p=g.attributes.position,n=g.attributes.normal,c=p.count,a=new Float32Array(c);for(let i=0;i<c;i++){const x=p.getX(i)+off[0],y=p.getY(i)+off[1],z=p.getZ(i)+off[2],X=n.getX(i),Y=n.getY(i),Z=n.getZ(i);let q=0;for(const d of D_)q+=max(0,1-max(0,F(x+X*d,y+Y*d,z+Z*d))/d)*(low?1:.62);q+=max(0,.1-y)*2.2*max(0,.35-Y);a[i]=min(1,max(0,q-.06))}g.setAttribute('ao',new THREE.BufferAttribute(a,1))};
 (m.sk||[]).forEach(([g])=>one(g,[0,0,0]));(m.ad||[]).forEach(x=>{const o=x.userData.o,r=x.userData.r;if(o.map||o.flame||o.em>.4||o.op<1||x.geometry.attributes.position.count>6000)return;one(x.geometry,[r.x,r.y,r.z])})}
const SPEC={};
// Bauablauf jeder Art erweitern
function wrap(id){const d=D[id];if(!d||d.wr)return;d.wr=1;const b0=d.build,S=SPEC[id]||{},K=S.k||'n';d.build=(m,T_)=>{const low=(Mod.rf||1)<1;m.ek=(S.ek||.86)*1.08;M3.qo=null;b0.call(d,m,T_);m.qo=M3.qo;if(S.pre)S.pre(m,T,low);m.bod=m.bod||[];
  const kt=MT[K],set=(M,k)=>{if(!M||!M.uniforms||!M.uniforms.mt)return;const u=M.uniforms;if(!u.mt.value)u.mt.value=k;u.ms.value=S.ms||1;if(M.ol)M.ol.uniforms=u};
  m.bod.forEach((b,i)=>{const o=b.o;if(o.em>.4||o.flame)return;set(b.M,o.mt!=null?o.mt:S.bk&&S.bk[i]!=null?MT[S.bk[i]]:kt)});
  (m.ad||[]).forEach(x=>{const o=x.userData.o;if(o.map||o.flame||o.em>.4)return;if(o.mt!=null)return;set(x.material,o.flat?(K=='i'||/#[c-f].[e-f].f/.test(o.c||'')?9:3):o.ds&&(K=='s'||K=='m')?4:K=='f'&&o.fur?1:K=='v'?5:K=='b'||K=='e'||K=='l'||K=='r'||K=='g'||K=='c'||K=='s'&&!o.gloss?kt:0)});
  if(m.bod.length){if(S.lids!==0)lids(m,{mt:kt,...S.lid});if(S.post)S.post(m,T,low);
   if(m.qo&&!m.qo.hoof&&S.cl!==0)claws(m,m.qo,S.cl||'#2a2226');
   const co=S.coat===undefined?(K=='f'?{}:null):S.coat;if(co)(co.on||m.bod.map((_,i)=>i)).forEach((n,i)=>{const b=m.bod[n];if(b)coat(m,b,{...co,...(co['b'+n]||{})},low,id*13+n)})
   shadeAO(m,low)}}}
M3.H2={SPEC,wrap,coat,graft,ridge,rune,claws,lids,cone,hit,nrm,uni,rn,painter,skinned,MT};
})();
