'use strict';
// ===== 3D-Welt: Menschen, Labor, alte Linde, Laub- und Nadelbäume =====
const W3=M3.ok?(()=>{const T3=M3.T,{E,R,chain,ball,blade,tube,pic,merge,Mod,mat,finish,attr,V,mesh}=M3.T,{sin,cos,PI,abs,max,min}=Math,mir=f=>[f(1),f(-1)];
// ---------- Menschen ----------
function human(p){const m=new Mod(),sz=p.sz||1;m.pal=p;
 m.b('hip','root',[0,.44,0]).b('ch','hip',[0,.6,0]).b('hd','ch',[0,.86,0]).b('al','ch',[.17,.78,0]).b('al2','al',[.27,.62,.01]).b('ar','ch',[-.17,.78,0]).b('ar2','ar',[-.27,.62,.01]).b('ll','hip',[.09,.42,0]).b('ll2','ll',[.095,.22,0]).b('lr','hip',[-.09,.42,0]).b('lr2','lr',[-.095,.22,0]).b('h1','hd',[0,1.22,-.27]).b('h2','h1',[0,1.0,-.42]).b('cp','ch',[0,.8,-.12]);
 const len=max(.13,.5-(p.len||28.4)*0-((p.len||28.4)-27)*.043),fl=(p.fl||0)*.045,coat=len<.42,sl=p.o=='vest'||p.o=='armor'?p.in||p.t:p.t,sk=p.sk;
 // Kopf
 const F=m.body([E('hd',[0,1.13,0],[.285,.27,.265],.05),E('hd',[0,1.03,.05],[.215,.16,.19],.08),...mir(s=>E('hd',[s*.285,1.1,-.01],[.045,.065,.04],.02)),R('ch',[0,.95,0],[0,.8,0],.07,.075,.03)],{c:sk,res:40,tex:.03});
 const ec=p.ec||'#5a3a24',ang=p.ey=='cool'||p.ey=='sharp',calm=p.ey=='calm'||p.ey=='tired',soft=p.ey=='soft'||p.old;
 m.decal('hd',F,[0,1.075,.5],[0,0,-1],.5,.36,pic(320,230,(g,shut)=>{const ln='#2a1a1c';for(const s of[-1,1]){g.save();g.translate(s*66,-6);g.scale(s,1);
   if(shut||(p.old&&p.ey=='soft'&&p.ms)){g.strokeStyle=ln;g.lineWidth=7;g.beginPath();g.moveTo(-24,4);g.quadraticCurveTo(0,20,26,2);g.stroke()}
   else{const h=calm?26:soft?32:38;g.beginPath();g.ellipse(0,4,27,h,0,0,7);g.fillStyle='#fff';g.fill();g.save();g.clip();const q=g.createLinearGradient(0,-30,0,40);q.addColorStop(0,sh(ec,-.55));q.addColorStop(.55,ec);q.addColorStop(1,sh(ec,.5));g.fillStyle=q;g.beginPath();g.ellipse(-3,7,21,31,0,0,7);g.fill();g.fillStyle='#160e14';g.beginPath();g.ellipse(-3,7,10,17,0,0,7);g.fill();g.fillStyle='rgba(30,10,30,.25)';g.fillRect(-40,-50,80,50-h*.45);g.fillStyle='#fff';g.beginPath();g.ellipse(-3-s*7,-7,8,10,0,0,7);g.fill();g.beginPath();g.ellipse(-3+s*8,20,4,5,0,0,7);g.fill();g.restore();
    g.strokeStyle=ln;g.lineWidth=8;g.beginPath();g.moveTo(-26,-h*.42);g.quadraticCurveTo(0,-h*1.12,29,-h*(ang?.62:.3));g.stroke();if(p.f||p.hs=='pony'||p.hs=='bob'||p.hs=='sharp'){g.lineWidth=5;g.beginPath();g.moveTo(26,-h*.4);g.lineTo(37,-h*.72);g.stroke()}}
   g.strokeStyle=sh(p.hs=='bald'?'#8a8a90':p.hc,-.35);g.lineWidth=p.f?6:9;g.beginPath();const by=-54;g.moveTo(-22,by+(ang?9:calm?0:4));g.quadraticCurveTo(4,by-9,28,by+(ang?-7:soft?6:1));g.stroke();
   if(p.bl2||p.f||soft){g.fillStyle='rgba(240,110,100,.33)';g.beginPath();g.ellipse(24,50,20,11,0,0,7);g.fill()}g.restore()}
  g.strokeStyle='#7a3a30';g.lineWidth=5;g.beginPath();if(p.mo=='grin'){g.moveTo(-24,64);g.quadraticCurveTo(0,70,24,64);g.quadraticCurveTo(16,90,0,90);g.quadraticCurveTo(-16,90,-24,64);g.fillStyle='#8a2a34';g.fill();g.fillStyle='#fff';g.fillRect(-17,66,34,6)}else if(p.mo=='smile'){g.moveTo(-19,68);g.quadraticCurveTo(0,84,19,68)}else if(p.mo=='smirk'){g.moveTo(-16,76);g.quadraticCurveTo(6,80,20,66)}else{g.moveTo(-13,74);g.lineTo(13,74)}g.stroke();
  g.fillStyle=sh(sk,-.22);g.beginPath();g.ellipse(0,42,5,4,0,0,7);g.fill();if(p.bd||p.ms){g.fillStyle=p.hs=='bald'?'#d8d8de':sh(p.hc,.05);if(p.ms)for(const s of[-1,1]){g.beginPath();g.moveTo(0,54);g.quadraticCurveTo(s*26,48,s*44,68);g.quadraticCurveTo(s*18,70,0,60);g.fill()}}}),{em:.45,eye:1});
 if(p.bd)m.body([E('hd',[0,.98,.13],[.16,.1,.13],.03),R('hd',[.17,1.05,.12],[.05,.95,.18],.04,.05),R('hd',[-.17,1.05,.12],[-.05,.95,.18],.04,.05)],{c:p.hc,res:24,tex:.14});
 if(p.gl)mir(s=>{const g=new THREE.TorusGeometry(.082,.011,6,20);g.translate(s*.105,1.07,.285);m.add('hd',g,{c:p.gl,noOl:1,tex:0});if(s>0)m.add('hd',tube([[-.03,1.08,.29],[0,1.09,.292],[.03,1.08,.29]],t=>.01,{n:4,m:6}),{c:p.gl,noOl:1})});
 // Haar
 const hc=p.hc||'#b8bcc4',H=[],hat=p.ht,cut=[E('hd',[0,1.03,.3],[.255,.2,.26],.03,null,1)];
 const shell=E('hd',[0,1.18,-.035],[.325,.27,.305],.04);
 if(p.hs=='bald')H.push(...mir(s=>E('hd',[s*.27,1.1,-.08],[.06,.09,.13],.04)),E('hd',[0,1.06,-.24],[.19,.09,.07],.05));
 else{H.push(shell);const bang=(x,y,z,x2,y2,z2,r)=>H.push(R('hd',[x,y,z],[x2,y2,z2],r,.012,.025));
  if(p.hs=='spiky'){for(const[a,b,l]of[[-1.2,.25,.2],[-.75,.7,.22],[-.2,1.0,.2],[.35,.95,.24],[.85,.62,.24],[1.3,.2,.2]])bang(sin(a)*.24,1.2+b*.16,-.02,sin(a)*(.3+l*.62),1.24+b*(.2+l*.5),.0,.1);for(const[a,b]of[[-.7,.1],[0,.25],[.7,.1],[-.4,-.35],[.4,-.35]])bang(sin(a)*.2,1.22+b*.3,-.22,sin(a)*.34,1.24+b*.5,-.45,.1);for(const x of[-.2,-.09,.03,.15,.23])bang(x,1.34,.2,x*1.12-.035,1.155+abs(x)*.05,.315,.062)}
  else if(p.hs=='sharp'){bang(-.1,1.36,.2,.24,1.1,.27,.09);bang(-.15,1.33,.18,-.25,1.02,.2,.08);mir(s=>bang(s*.26,1.15,-.02,s*.27,.86,.08,.09));H.push(E('hd',[0,1.03,-.18],[.28,.16,.15],.06))}
  else if(p.hs=='bun'){H.push(E('hd',[0,1.5,-.1],[.125,.11,.12],.02));for(const s of[-1,1]){bang(s*.03,1.38,.2,s*.25,1.18,.23,.07);bang(s*.05,1.36,.2,s*.13,1.24,.29,.05)}}
  else{for(const x of[-.2,-.07,.07,.2])bang(x*.8,1.35,.2,x*1.15+.03,1.165+abs(x)*.02,.305,.072)}
  if(p.hs=='pony'){H.push(E('hd',[0,1.24,-.29],[.09,.09,.08],.03),...chain('h1',[[0,1.24,-.32,.06],[0,1.26,-.44,.1,'h1'],[0,1.1,-.5,.11,'h2'],[0,.92,-.46,.07,'h2'],[.01,.8,-.4,.015,'h2']],.05))}
  if(p.hs=='long'||p.hs=='bob'){const y=p.hs=='long'?.68:.93;H.push(R('hd',[0,1.12,-.15],[0,y,-.17],.24,.17,.06),...mir(s=>R('hd',[s*.26,1.14,-.02],[s*.255,y+.05,.02],.085,.05,.05)))}
  if(p.hs=='twin')mir(s=>H.push(...chain('hd',[[s*.27,1.2,-.1,.07],[s*.4,1.16,-.12,.09],[s*.44,.95,-.1,.08],[s*.4,.8,-.06,.015]],.04)));
  if(p.hs=='braid')H.push(...[1.02,.9,.79,.69].map((y,i)=>E('hd',[.2,y,.02+i*.03],[.065-i*.007,.07,.06],.015)),R('hd',[-.26,1.14,0],[-.27,.98,.05],.07,.03));
  if(p.hs=='short')H.push(...mir(s=>R('hd',[s*.28,1.16,.05],[s*.275,1.03,.07],.05,.02)))}
 const hatP=hat&&hat!='headband'&&hat!='hood';if(p.hs!='bald'||1)m.body([...H,...(p.hs=='bald'?[]:cut)],{c:hc,res:p.hs=='spiky'?56:46,tex:.13,tf:11,gloss:.0,paint:[[sh(hc,.16),(x,y,z)=>.022-abs(y-1.33+x*.1+.012*sin(x*60))-(z<.05?1:0)]]});
 if(hat=='headband'){const g=new THREE.TorusGeometry(.305,.028,8,28);g.rotateX(PI/2-.12);g.translate(0,1.23,-.02);m.add('hd',g,{c:p.hat})}
 else if(hatP){const hh=p.hat,big=hat=='straw'||hat=='explorer'||hat=='bucket',top=hat=='beret'?[E('hd',[.06,1.4,-.02],[.34,.11,.33],.05,[0,0,-.18])]:[{b:'hd',k:.03,bb:[[0,1.3,-.03],.36],f:(x,y,z)=>max(E('hd',[0,1.22,-.03],[.345,hat=='explorer'||hat=='straw'?.31:.3,.33]).f(x,y,z),1.27-y+z*.12)}];m.body(top,{c:hh,res:34,tex:hat=='straw'?.16:.08,gloss:hat=='helmet'?.8:0,paint:hat=='beanie'?[[sh(hh,-.2),(x,y)=>1.34-y]]:big?[[p.a&&p.a!='#ffffff'?p.a:sh(hh,-.4),(x,y)=>1.355-y]]:[]});
  if(big){const g=new THREE.CylinderGeometry(hat=='bucket'?.36:.38,hat=='bucket'?.44:.52,.05,28,1);g.translate(0,1.265,-.03);m.add('hd',g,{c:hh,flat:1})}if(hat=='cap')m.add('hd',ball([0,1.28,.28],[.2,.025,.2]),{c:sh(hh,-.15)});if(hat=='beanie')m.add('hd',ball([0,1.55,-.03],.07),{c:sh(hh,.35)});if(hat=='helmet')m.add('hd',blade([[0,1.3,.32],[0,1.56,.1],[0,1.5,-.3]],t=>.04,[1,0,0],{th:.03}),{c:p.a})}
 if(hat=='hood')m.body([E('hd',[0,1.15,-.05],[.37,.36,.34],.05),R('hd',[0,1.4,-.2],[0,1.36,-.42],.14,.04,.08),E('hd',[0,1.09,.3],[.25,.25,.3],.03,null,1)],{c:p.hat,res:44,tex:.07});
 // Körper
 const tor={b:'ch',k:.04,bb:[[0,.55,0],.42],f:(x,y,z)=>{const t=max(0,min(1,(.86-y)/(.86-len))),r=.125+.055*Math.pow(t,.7)+(coat?t*t*(.05+fl):t*t*.01);return max((Math.hypot(x,z*1.22)-r)*.9,max(y-.85,len-y))}};
 const pt=[],op=p.open||p.o=='vest'?p.in||'#eee':0,t2=p.t2;if(p.o=='apron'||p.ap)pt.push([p.ap||'#fff',(x,y,z)=>min(z-.02,.105+(.72-y)*.12-abs(x),.76-y)]);else if(op)pt.push([op,(x,y,z)=>min(z,.045+(y-.5)*.1-abs(x))]);
 if(t2&&!op)pt.push([t2,(x,y,z)=>.032-abs(y-.67)]);else if(p.pt)pt.push([sh(p.t,.35),(x,y,z)=>(p.pt=='vstripe'?sin(Math.atan2(x,z)*12):p.pt=='dot'?sin(x*40)*sin(y*40)-.45:p.pt=='check'?sin(x*34)*sin(y*34):sin(y*52))*.02]);
 if(p.tr)pt.push([p.tr,(x,y,z)=>max(len+.035-y,min(z,.016-abs(x)))]);if(p.bl&&!coat)pt.push([p.bl,(x,y)=>len+.045-y]);
 m.body([tor,...mir(s=>{const a=s>0?'al':'ar',w=p.slw?.085:.056;return[R(a,[s*.13,.785,0],[s*.255,.62,.01],p.o=='puffy'?.075:.062,.056,.04),R(a+2,[s*.255,.62,.01],[s*.285,.5,.05],.056,w,.03)]})],{c:sl!=p.t?p.t:p.t,res:50,tex:.07,wk:30,paint:pt});
 if(p.o=='jacket'||p.o=='mantle'||p.o=='uniform'||p.col=='high'||p.col=='stand'){const g=new THREE.CylinderGeometry(.125,.14,.085,20,1,true);g.translate(0,.855,0);m.add('ch',g,{c:p.o=='jacket'?sh(p.t,-.1):sh(p.t,.12),ds:1})}
 m.body(mir(s=>[E(s>0?'al2':'ar2',[s*.292,.455,.065],[.052,.062,.055],.02),R(s>0?'al2':'ar2',[s*.29,.5,.05],[s*.292,.46,.06],.04,.04)]).flat(),{c:p.gv||sk,res:40,tex:.03});
 // Beine und Schuhe
 m.body(mir(s=>{const a=s>0?'ll':'lr';return[R(a,[s*.075,.46,0],[s*.095,.24,0],.095,.075,.03),R(a+2,[s*.095,.24,0],[s*.1,.11,-.005],.072,p.sht?.06:.066,.03)]}).flat(),{c:p.sht?sk:p.b,res:38,tex:.06,paint:p.sht?[[p.b,(x,y)=>y-.27]]:[]});
 m.body(mir(s=>[E(s>0?'ll2':'lr2',[s*.105,.055,.045],[.08,.06,.13],.02),R(s>0?'ll2':'lr2',[s*.1,.07,-.01],[s*.1,.13,-.01],.07,.07,.03)]).flat(),{c:p.sh||'#4a3424',res:38,tex:.04,paint:[[p.so||'#222',(x,y)=>.032-y]]});
 if(p.sc){const g=new THREE.TorusGeometry(.125,.052,10,22);g.scale(1.05,1,.75);g.rotateX(PI/2+.1);g.translate(0,.885,.01);m.add('ch',g,{c:p.sc});m.add('ch',blade([[.05,.87,.13],[.075,.76,.19],[.07,.62,.19]],t=>.05+.012*t,[0,.2,1],{th:.02,wave:3}),{c:p.sc});}
 if(p.bp){m.body([{b:'ch',k:.04,bb:[[0,.66,-.22],.24],f:(x,y,z)=>{const X=abs(x)-.11,Y=abs(y-.66)-.12,Z=abs(z+.21)-.045;return Math.hypot(max(X,0),max(Y,0),max(Z,0))+min(max(X,Y,Z),0)-.045}},E('ch',[0,.58,-.3],[.095,.07,.045],.015)],{c:p.bp,res:32,tex:.09,paint:[[sh(p.bp,-.28),(x,y)=>y-.73]]});mir(s=>m.add('ch',tube([[s*.1,.83,-.12],[s*.115,.86,.02],[s*.11,.74,.145],[s*.13,.58,.12],[s*.14,.54,-.08]],t=>.022,{n:12,m:7}),{c:sh(p.bp,-.2)}))}
 if(p.cape)m.add('cp',blade([[0,.86,-.1],[0,.6,-.24],[0,.24,-.32]],t=>.15+.14*t,[0,.2,-1],{th:.012,wave:3}),{c:p.cape,ds:1});
 if(p.ep)mir(s=>m.add('ch',ball([s*.17,.82,0],[.08,.035,.08]),{c:p.ep,gloss:.7}));
 if(p.pr=='cane')m.add('ar2',tube([[-.3,.02,.1],[-.3,.5,.1],[-.3,.56,.14],[-.3,.52,.18]],t=>.018,{m:7}),{c:'#7a4a2a'});
 if(p.pr=='rod')m.add('ar2',tube([[-.3,.4,.05],[-.32,.9,.15],[-.33,1.5,.4]],t=>.018*(1-t*.6),{m:6}),{c:'#8a5a30'});
 if(p.pr=='book'){const g=new THREE.BoxGeometry(.06,.2,.16);g.translate(.32,.5,.1);m.add('al2',g,{c:'#a8433a',flat:1})}
 if(p.pr=='basket'){m.add('al2',ball([.34,.36,.1],[.13,.085,.1]),{c:'#c08a4a',tex:.3,tf:30});m.add('al2',[[-.04,0],[.05,.02],[0,-.04]].map(([x,z])=>ball([.34+x,.44,.1+z],.045,8)),{c:'#e8505a'})}
 m.done();m.wrap=new THREE.Group();m.wrap.add(m.g);m.wrap.rotation.x=-.24;m.wrap.scale.setScalar(1.08*sz);m.yaw=0;m.wk=0;return m}
function hpose(m,t,wk,sp){m.rest();const B=m.B,s=sin(wk*PI*2)*sp,c=abs(cos(wk*PI*2))*sp,br=sin(t*2+m.g.id)*(1-sp);m.blink((t*.27+m.g.id*.13)%1>.965);
 B.ll.rotation.x=-s*.75;B.lr.rotation.x=s*.75;B.ll2.rotation.x=max(0,s)*.9+.1*sp;B.lr2.rotation.x=max(0,-s)*.9+.1*sp;B.al.rotation.x=s*.7;B.ar.rotation.x=-s*.7;B.al2.rotation.x=B.ar2.rotation.x=-.5*sp;B.hip.position.y+=c*.035-.01*sp;B.ch.rotation.x=.08*sp;B.ch.rotation.y=s*.12;B.ch.scale.y=1+br*.008;B.hd.rotation.x=br*.02-.04*sp;B.hd.rotation.y=(1-sp)*.1*sin(t*.6+m.g.id);B.al.rotation.z=.03*br;B.ar.rotation.z=-.03*br;B.h1.rotation.x=-.25*sp+.12*sin(t*2.2)+c*.2*sp;B.h1.rotation.z=.14*sin(wk*PI*2-.8)*sp;B.h2.rotation.x=.14*sin(t*2.2-.8)-.2*sp;B.cp.rotation.x=.35*sp+.05*sin(t*2)}
const pool=[];function getH(p){let m=pool.find(h=>h.pal==p&&!h.used);if(!m){m=human(p);pool.push(m)}m.used=1;return m}
function people(a){if(GL.hg)GL.scene.remove(GL.hg);const hg=GL.hg=new THREE.Group();GL.scene.add(hg);pool.forEach(h=>{h.used=0;h.wrap.parent&&h.wrap.parent.remove(h.wrap)});GL.h0=getH(PAL.hero);GL.hn=a.npcs.map(n=>{const h=getH(n.pal);hg.add(h.wrap);h.yaw=YAW[n.dir];return h});hg.add(GL.h0.wrap);GL.h0.yaw=YAW[P.dir];
 if(pool.length>26)for(let i=pool.length-1;i>=0&&pool.length>18;i--)if(!pool[i].used){M3.free(pool[i]);pool.splice(i,1)}}
const YAW=[0,-PI/2,PI/2,PI],turn=(h,y,dt)=>{let d=(y-h.yaw)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;h.yaw+=d*min(1,dt/75);h.g.rotation.y=h.yaw};
// ---------- Bauteile mit Eckenfarben ----------
class Kit{constructor(){this.p=[]}add(g,c){(Array.isArray(g)?g:[g]).forEach(q=>this.p.push([q,c]));return this}
 box(x,y,z,w,h,d,c,r){const g=new THREE.BoxGeometry(w,h,d);if(r){g.rotateX(r[0]||0);g.rotateY(r[1]||0);g.rotateZ(r[2]||0)}g.translate(x,y,z);return this.add(g,c)}
 cyl(x,y,z,r0,r1,h,c,n=14){const g=new THREE.CylinderGeometry(r1,r0,h,n);g.translate(x,y,z);return this.add(g,c)}
 geo(){const g=merge(this.p.map(q=>q[0])),C=[];const c=new THREE.Color();for(const[q,k]of this.p){c.set(k);for(let i=0;i<q.attributes.position.count;i++)C.push(c.r,c.g,c.b)}attr(g,'vc',C,3);return finish(g,null,1)}
 mesh(o={}){const g=this.geo(),M=mat({vc:1,tex:.12,tf:5,...o}),G=new THREE.Group();G.add(new THREE.Mesh(g,M));if(M.ol)G.add(new THREE.Mesh(g,M.ol));G.children.forEach(m=>m.frustumCulled=false);return G}}
const extr=(pts,d,hole)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));if(hole)s.holes.push(new THREE.Path(hole.map(p=>new THREE.Vector2(...p))));return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false})};
const arch=(w,h,n=10)=>{const a=[[-w,0]],r=w;a.push([-w,h-r]);for(let i=1;i<n;i++){const t=PI-i/n*PI;a.push([cos(t)*r,h-r+sin(t)*r])}a.push([w,h-r],[w,0]);return a};
const moved=(g,x,y,z)=>{g.translate(x,y,z);return g};
let labC=null;
// Das Labor: Fachwerk, blaues Ziegeldach, Kuppel mit Fernrohr. Ursprung = Mitte der Front am Boden
function lab(){const k=new Kit(),W=2.32,D=2.35,H=1.42,Z=0,RZ=-D/2,RY=2.72,WL='#f6e8cd',BM='#7c4a2c',ST='#a99e94',BL='#3563bd',r=rng(77),jit=(c,a)=>sh(c,(r()-.5)*a);
 k.box(0,H/2,-D/2,W*2,H,D,WL);
 // Steinsockel
 for(let i=0;i<11;i++)for(let j=0;j<2;j++){const w=W*2/11;k.box(-W+w*(i+.5)+(j?.05:0),.1+j*.17,.03,w*.95,.165,.13,jit(ST,.22))}for(const s of[-1,1])for(let i=0;i<6;i++)for(let j=0;j<2;j++)k.box(s*(W+.02),.1+j*.17,-D/6*(i+.5),.12,.165,D/6*.94,jit(ST,.22));
 // Balken vorne und seitlich
 const bz=.045;for(const x of[-W+.07,-.72,.72,W-.07])k.box(x,.86,bz,.14,1.1,.1,jit(BM,.1));k.box(0,H-.05,bz,W*2,.13,.11,BM);for(const s of[-1,1])k.box(s*1.5,.42,bz,1.45,.09,.09,BM);
 for(const s of[-1,1]){k.box(s*2.05,.62,bz,.09,.5,.07,BM,[0,0,s*.75]);k.box(s*.95,.62,bz,.09,.5,.07,BM,[0,0,-s*.75]);for(const z of[-.08,-D/2,-D+.08])k.box(s*(W+.03),.86,z,.1,1.1,.14,BM);k.box(s*(W+.03),H-.05,-D/2,.1,.13,D,BM);k.box(s*(W+.03),.5,-D/2,.09,.09,D,BM);
  k.box(s*(W+.01),.92,-D*.52,.05,.56,.6,'#6a3f26');k.box(s*(W+.04),.92,-D*.52,.03,.44,.48,'#9fd4ee');k.box(s*(W+.06),.92,-D*.52,.03,.44,.04,BM);k.box(s*(W+.06),.92,-D*.52,.03,.04,.48,BM)}
 // Fenster mit Vorhang, Sims, Blumenkasten
 for(const s of[-1,1]){const x=s*1.5,y=.94;k.box(x,y,.03,.84,.7,.06,'#5d3721');k.box(x,y,.05,.7,.56,.05,'#8fd0f2');k.box(x-.2,y+.02,.08,.17,.52,.012,'#dff3ff',[0,0,.05]);k.box(x+.2,y+.02,.08,.17,.52,.012,'#dff3ff',[0,0,-.05]);k.box(x,y,.095,.05,.58,.04,BM);k.box(x,y,.095,.7,.045,.04,BM);for(const q of[-1,1]){k.box(x+q*.39,y,.09,.08,.74,.08,BM);k.box(x,y+q*.33,.09,.86,.08,.08,BM)}
  k.box(x,y-.42,.17,.84,.13,.2,'#8d5a35');for(let i=0;i<9;i++){k.add(ball([x-.36+i*.09,y-.33+r()*.03,.17+(r()-.5)*.1],.065,7),'#4d9a3a');k.add(ball([x-.36+i*.09,y-.28+r()*.05,.22+(r()-.5)*.08],.042,6),['#ffffff','#ff8fb4','#ffd84a'][i%3])}}
 // Eingang: Steinbogen, zurückgesetzte Tür, Vordach, Stufen
 const o=arch(.5,1.2),n=arch(.36,1.04);k.add(moved(extr(o,.16,n.slice().reverse()),0,.1,.03),'#b3a89c');for(let i=0;i<9;i++){const t=PI*(i+.5)/9;k.box(cos(t)*.43,.8+sin(t)*.43,.13,.15,.13,.17,jit('#b3a89c',.22),[0,0,t-PI/2])}for(const s of[-1,1])for(let j=0;j<4;j++)k.box(s*.43,.2+j*.17,.13,.16,.155,.17,jit('#b3a89c',.22));
 k.add(moved(extr(n,.05),0,.1,.02),'#2c57a8');for(const x of[-.18,0,.18])k.box(x,.45,.075,.015,.66,.012,'#1d3c7c');const fw=arch(.22,.25);k.add(moved(extr(fw,.03),0,.76,.06),'#bfe6fa');k.box(0,.87,.1,.03,.24,.02,'#1d3c7c');k.add(ball([.25,.52,.1],.04,10),'#f0c24a');for(const y of[.28,.68])k.box(-.24,y,.08,.2,.04,.02,'#26334f');
 k.box(0,1.36,.24,1.24,.07,.4,BL,[.32,0,0]);k.box(0,1.29,.42,1.26,.06,.05,'#27498f');
 k.box(0,.05,.3,1.3,.1,.5,'#bdb2a5');k.box(0,.13,.22,1.0,.1,.34,'#c9beb0');k.box(0,.19,.24,.62,.02,.24,'#3a66b8');
 // Dach: Ziegelreihen auf beiden Seiten
 const over=.32,sl=Math.atan2(RY-H,D/2+over),L=Math.hypot(RY-H,D/2+over),RW=W+.3,NR=8,NC=17;for(const f of[1,-1]){k.box(0,(RY+H)/2-.05,RZ+f*(D/2+over)/2,RW*2,.09,L+.02,'#27498f',[f*sl,0,0]);for(let i=0;i<NR;i++)for(let j=0;j<NC;j++){const t=(i+.5)/NR,w=RW*2/NC,x=-RW+w*(j+.5)+(i%2?w*.25:-w*.25),q=new THREE.CylinderGeometry(w*.5,w*.54,L/NR*1.22,7,1,false,-PI/2,PI);q.rotateX(PI/2);q.scale(1,.45,1);q.rotateX(PI);q.rotateZ(PI);if(f<0)q.rotateY(PI);q.rotateX(f*(sl+.07));q.translate(x,H+(RY-H)*(1-t)+.03,RZ+f*(D/2+over)*t);k.add(q,jit(BL,.26))}}
 for(let j=0;j<13;j++){const q=new THREE.CylinderGeometry(.1,.11,RW*2/13*1.08,8);q.rotateZ(PI/2);q.translate(-RW+RW*2/13*(j+.5),RY+.05,RZ);k.add(q,jit('#2f58aa',.15))}
 for(const s of[-1,1]){k.add(moved(extr([[-D/2,H],[D/2,H],[0,RY-.05]],.08).rotateY(PI/2),s*W-.04,0,RZ),WL);k.box(s*(W+.04),(H+RY)/2,RZ,.08,RY-H-.1,.12,BM);for(const f of[1,-1])k.box(s*RW,(RY+H)/2-.03,RZ+f*(D/2+over)/2,.09,.17,L,'#8a5633',[f*sl,0,0])}
 // Zwerchgiebel mit Kolbenzeichen
 const GW=.98,GY=2.5,gz=.16;k.add(moved(extr([[-GW+.12,H],[GW-.12,H],[0,GY-.12]],.12),0,0,gz-.12),WL);k.box(0,H+.03,gz+.03,GW*2-.1,.12,.1,BM);k.box(0,1.6,gz+.02,.1,.3,.07,BM);k.box(0,2.26,gz+.02,.1,.26,.07,BM);const gs=Math.atan2(GY-H,GW),gl=Math.hypot(GY-H,GW);
 for(const s of[-1,1]){for(let i=0;i<5;i++)for(let j=0;j<5;j++){const t=(i+.5)/5,q=new THREE.CylinderGeometry(.13,.145,gl/5*1.3,7,1,false,-PI/2,PI);q.rotateX(PI/2);q.scale(1,.42,1);q.rotateX(PI);q.rotateZ(PI);q.rotateX(gs+.06);q.rotateY(s*PI/2);q.translate(s*(GW+.12)*t,GY+.05-(GY-H+.12)*t,gz+.12-.13-j*.25);k.add(q,jit(BL,.24))}k.box(s*GW*.53,(GY+H)/2-.01,gz+.1,gl+.16,.13,.08,'#8a5633',[0,0,-s*gs])}
 const em=(R_,z,c)=>{const g=new THREE.CylinderGeometry(R_,R_,.05,28);g.rotateX(PI/2);g.translate(0,1.92,z);k.add(g,c)};em(.27,gz+.05,'#e8b440');em(.215,gz+.075,'#eef8fb');k.add(moved(extr([[-.045,.13],[.045,.13],[.045,.03],[.13,-.12],[-.13,-.12],[-.045,.03]],.03),0,1.92,gz+.09),'#3f7fae');k.add(moved(extr([[-.075,-.03],[.075,-.03],[.108,-.1],[-.108,-.1]],.03),0,1.92,gz+.105),'#54d8b4');
 // Solarfelder auf der linken Dachseite
 const onR=(x,t,y)=>[x,H+(RY-H)*(1-t)+y*cos(sl),RZ+(D/2+over)*t+y*sin(sl)];for(let i=0;i<2;i++){const[x,y,z]=onR(-1.72+i*.5,.55,.16);k.box(x,y,z,.47,.04,.62,'#dfe7ee',[sl,0,0]);const[a,b,c]=onR(-1.72+i*.5,.55,.185);k.box(a,b,c,.42,.03,.57,'#203f86',[sl,0,0]);for(let q=-1;q<2;q++){const[d,e,f]=onR(-1.72+i*.5+q*.11,.55,.203);k.box(d,e,f,.012,.012,.57,'#7fb2ea',[sl,0,0])}for(let q=-1;q<2;q++){const[d,e,f]=onR(-1.72+i*.5,.55+q*.1,.203);k.box(d,e,f,.42,.012,.012,'#7fb2ea',[sl,0,0])}}
 k.cyl(-.75,RY+.28,RZ,.025,.02,.5,'#5b6470',8);k.add(ball([-.75,RY+.56,RZ],.075,12),'#e64a3c');
 // Kuppel mit Spalt und Fernrohr
 const dx=1.5,dz=RZ+.42,dy=2.18;k.cyl(dx,dy,dz,.62,.62,.62,'#d5dbe2',26);k.cyl(dx,dy+.32,dz,.67,.67,.09,'#b4bdc8',26);k.cyl(dx,dy-.26,dz,.68,.66,.1,'#b4bdc8',26);const dm=new THREE.SphereGeometry(.6,26,12,0,PI*2,0,PI/2);dm.translate(dx,dy+.36,dz);k.add(dm,'#eef2f6');
 for(let i=0;i<7;i++){const a=i/7*PI*2+.4;k.add(tube([0,1,2,3,4].map(j=>{const b=j/4*PI/2;return[dx+cos(a)*.61*cos(b),dy+.36+sin(b)*.61,dz+sin(a)*.61*cos(b)]}),t=>.012,{n:8,m:5}),'#a9b4c0')}
 k.add(blade([0,1,2,3].map(j=>{const b=.12+j/3*1.35;return[dx,dy+.36+sin(b)*.615,dz+cos(b)*.615]}),t=>.13,[0,.6,1],{th:.02}),'#232c3c');
 const tl=tube([[dx,dy+.5,dz+.1],[dx+.13,dy+.8,dz+.36],[dx+.34,dy+1.12,dz+.6]],t=>t<.62?.1:.135,{n:12,m:14});k.add(tl,'#e0a63a');k.add(tube([[dx+.27,dy+1.0,dz+.52],[dx+.36,dy+1.15,dz+.62]],t=>.16,{n:3,m:14}),'#5b6470');k.add(ball([dx+.365,dy+1.16,dz+.63],[.12,.12,.05],12),'#9fdcf6');
 ['#ff5d4d','#ffc93c','#4fd06a'].forEach((c,i)=>k.add(ball([dx-.18+i*.18,dy+.02,dz+.61+(i==1?.02:0)],.052,10),c));
 return k.mesh()}
// ---------- Laubkronen ----------
function crown(bl,nl,seed,c0,c1,sz){const r=rng(seed),P=[],N=[],C=[],T=[],UV=[],a=new THREE.Color(c0),b=new THREE.Color(c1),c=new THREE.Color(),n=V(),t=V(),u=V(),q=V();for(const[x,y,z,R_]of bl)for(let i=0;i<nl*R_;i++){const y0=r()*1.55-.55,th=r()*PI*2,s=Math.sqrt(max(0,1-y0*y0));n.set(s*cos(th),y0,s*sin(th));if(bl.some(o=>o[0]!=x&&Math.hypot(x+n.x*R_-o[0],y+n.y*R_*.85-o[1],z+n.z*R_-o[2])<o[3]*.86))continue;t.set(n.x*.5+(r()-.5)*1.1,-.35-r()*.35,n.z*.5+(r()-.5)*1.1).addScaledVector(n,-t.dot(n)*.75).normalize();u.crossVectors(t,n).normalize();const L=sz*(.75+r()*.5),w=L*.42,k=P.length/3,px=x+n.x*R_*(1+r()*.08),py=y+n.y*R_*(.87+r()*.06),pz=z+n.z*R_*(1+r()*.08);
  const v=(l,o,f)=>{q.set(px,py,pz).addScaledVector(t,l).addScaledVector(u,o).addScaledVector(n,f);P.push(q.x,q.y,q.z);N.push(n.x*.8,n.y*.8+.25,n.z*.8);UV.push(0,0);const m=min(1,max(0,.5+n.y*.55+(r()-.5)*.35-(l<L*.3?.12:0)));c.copy(a).lerp(b,m);C.push(c.r,c.g,c.b)};v(0,0,.02);v(L*.42,w,.05);v(L*.5,0,.09);v(L*.42,-w,.05);v(L,0,.03);T.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)}
 const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);attr(g,'uv',UV,2);attr(g,'vc',C,3);g.setIndex(T);return finish(g)}
function sdf(ps,st,disp){const f=(x,y,z)=>{let d=1e3;for(const p of ps){const e=p.f(x,y,z),k=p.k,h=k-abs(d-e);d=min(d,e);if(h>0)d-=h*h/(4*k)}return disp?d-disp(x,y,z):d};const lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];for(const p of ps)for(let i=0;i<p.bb.length;i+=2)for(let a=0;a<3;a++){lo[a]=min(lo[a],p.bb[i][a]-p.bb[i+1]-st*2);hi[a]=max(hi[a],p.bb[i][a]+p.bb[i+1]+st*2)}const m=mesh(f,lo,hi,st),g=new THREE.BufferGeometry();attr(g,'position',m.P,3);attr(g,'normal',m.N,3);g.setIndex(m.T);attr(g,'uv',new Float32Array(m.P.length/3*2),2);return g}
let lindeC=null;
function linde(){const G=new THREE.Group(),ps=[...chain('',[[0,.1,0,.42],[-.05,.7,.02,.33],[.05,1.3,0,.29],[-.05,1.8,-.05,.24]],.12)];for(let i=0;i<8;i++){const a=i*.785+.2;ps.push(...chain('',[[cos(a)*.22,.35,sin(a)*.2,.2],[cos(a)*.6,.1,sin(a)*.5,.13],[cos(a)*.95+.1*sin(i*3),-.02,sin(a)*.82,.05]],.12))}
 ps.push(...chain('',[[0,1.35,0,.2],[.55,1.85,.15,.14],[1.25,2.1,.3,.09],[1.75,2.12,.42,.05]],.1),...chain('',[[-.05,1.5,0,.18],[-.6,2.0,.1,.12],[-1.1,2.3,.1,.07]],.1),...chain('',[[0,1.7,0,.2],[.1,2.4,-.3,.12],[.2,2.9,-.4,.08]],.1));
 const tg=sdf(ps,.06,(x,y,z)=>.022*sin(Math.atan2(x,z)*9+y*3+sin(y*4)));finish(tg,[(x,y,z)=>.34+.2*sin(x*5+1)*sin(z*4)-y-.12,(x,y,z)=>sin(Math.atan2(x,z)*9+y*3+sin(y*4))*.05-.036]);const tm=mat({c:'#a2703f',cs:['#7da33c','#7c5130'],tex:.18,tf:6});for(const m of[tm,tm.ol])G.add(new THREE.Mesh(tg,m));
 const bl=[[0,3.15,-.3,1.05],[-1.0,2.75,-.1,.85],[1.05,2.8,-.05,.85],[-.45,2.5,.55,.72],[.6,2.55,.6,.7],[.1,3.75,-.55,.75],[-1.35,3.2,-.6,.6],[1.35,3.3,-.6,.62],[1.75,2.5,.25,.5]];
 const bg=sdf(bl.map(([x,y,z,r])=>E('',[x,y,z],[r*.93,r*.78,r*.93],.08)),.13);finish(bg,[(x,y,z)=>y-2.9+.2*sin(x*4)]);const bm=mat({c:'#3f7f2a',cs:['#4f9a30'],tex:.3,tf:6});for(const m of[bm,bm.ol])G.add(new THREE.Mesh(bg,m));
 G.add(new THREE.Mesh(crown(bl,330,5,'#4f9a2c','#c3e04e',.27),mat({vc:1,ds:1,noOl:1,tex:.06,sway:.004})));
 // drei Klanggläser mit offenem Messingbogen
 const gl=G.gl=[];[['#7ddc4a',1.0,1.12,.75],['#ffb52e',1.42,.98,.72],['#4ab4f6',1.82,1.16,.62]].forEach(([c,x,y,z],i)=>{const h=new THREE.Group(),L=2.12-y;h.position.set(x,y+L,z);const k=new Kit();k.cyl(0,-L/2+.14,0,.008,.008,L-.26,'#6a5230',5);const t=new THREE.TorusGeometry(.105,.016,6,18,PI*1.35);t.rotateZ(-PI*.175);t.translate(0,-L+.06,0);k.add(t,'#e4c484');k.cyl(0,-L+.12,0,.05,.035,.06,'#e4c484',10);k.box(0,-L-.29,0,.075,.2,.012,sh(c,.25));k.cyl(0,-L-.15,0,.006,.006,.1,'#6a5230',4);h.add(k.mesh({noOl:1}));const b=finish(ball([0,-L,0],[.125,.14,.125],18)),bm_=mat({c,gloss:1.2,water:1,tex:0,em:.25});h.add(new THREE.Mesh(b,bm_),new THREE.Mesh(b,bm_.ol));G.add(h);gl.push(h)});
 return G}
// Instanz-Bäume: nur die Bäume im Blickfeld werden gezeichnet
const TK={};
function treeKit(k){if(TK[k])return TK[k];const[ty,b]=k.split('|'),pal={forest:['#2f7a2c','#8cc83e'],swamp:['#3f6a3a','#9ab84a'],night:['#1f4a6a','#4a9a9a'],mountain:['#3f7a3a','#a0c850']}[b]||['#3f9230','#b4dc48'];let tg,bg,lg;
 if(ty=='pine'){const sn=b=='snow',c=sn?['#3a7a80','#e8f6fc']:['#1f6a3c','#6ab84a'],k_=new Kit();k_.cyl(0,.25,0,.13,.09,.6,'#8a5a36',8);tg=k_.geo();const q=new Kit();for(let i=0;i<4;i++){const y=.42+i*.42,r=.68-i*.15,g=new THREE.ConeGeometry(r,.72,11,1);const p=g.attributes.position;for(let j=0;j<p.count;j++)if(p.getY(j)<0&&Math.hypot(p.getX(j),p.getZ(j))>.01){const o=j%2?1.1:.86;p.setX(j,p.getX(j)*o);p.setZ(j,p.getZ(j)*o);p.setY(j,p.getY(j)-(j%2?.07:0))}g.computeVertexNormals();g.translate(0,y+.3,0);q.add(g,sh(c[0],i*.1));}bg=q.geo();{const p=bg.attributes.position,C=bg.attributes.vc,a=new THREE.Color(c[0]),d=new THREE.Color(c[1]),e=new THREE.Color();for(let i=0;i<p.count;i++){const f=min(1,max(0,sn?bg.attributes.normal.getY(i)*1.5+.15:.12+p.getY(i)*.3-Math.hypot(p.getX(i),p.getZ(i))*.35));e.copy(a).lerp(d,f);C.setXYZ(i,e.r,e.g,e.b)}}}
 else{const v=+ty[3];const k_=new Kit();k_.add(tube([[0,-.05,0],[.03,.4,0],[-.02,.85,0]],t=>.15-.05*t+.06*Math.pow(1-t,6),{n:6,m:8}),'#96643a');k_.add(tube([[0,.6,0],[.2,.85,.05],[.34,1.05,.1]],t=>.06,{n:4,m:6}),'#96643a');tg=k_.geo();const bl=v?[[0,1.5,0,.56],[-.36,1.2,.12,.42],[.38,1.22,.1,.42],[.05,1.15,.32,.4]]:[[0,1.3,0,.6],[-.3,1.62,-.1,.42],[.32,1.6,-.08,.44],[.3,1.12,.25,.38],[-.33,1.12,.22,.4]];bg=new Kit().add(bl.map(([x,y,z,r])=>ball([x,y,z],[r*.93,r*.79,r*.93],11)),sh(pal[0],.12)).geo();{const q=bg.attributes,a=new THREE.Color(pal[0]),d=new THREE.Color(pal[1]),e=new THREE.Color();for(let i=0;i<q.position.count;i++){e.copy(a).lerp(d,min(.8,max(0,.32+q.normal.getY(i)*.5)));q.vc.setXYZ(i,e.r,e.g,e.b)}}lg=crown(bl,230,v+3,pal[0],pal[1],.235)}
 const o={vc:1,tex:.14,tf:7,sway:.006};const mk=(g,m)=>{const i=new THREE.InstancedMesh(g,m,420);i.frustumCulled=false;i.count=0;return i},ms=[];for(const g of[tg,bg]){const M=mat(o);ms.push(mk(g,M));if(!(ty=='pine'&&g==bg))ms.push(mk(g,M.ol))}if(lg)ms.push(mk(lg,mat({...o,ds:1,noOl:1})));return TK[k]=ms}
// Hohes Gras: gebogene Halmbüschel, je Gebiet eigene Farben
const GRS={blade:['#46a043','#a5dc4c','#fff3b0'],fern:['#2f7f48','#6fbf4e','#c8ea8a'],alpine:['#5f9a55','#b6dc78','#ffffff'],reed:['#3c5a34','#a2b25a','#8a5a34'],dune:['#a58a3c','#eed98a','#fff6cf'],dry:['#a8722c','#f2cd6a','#fff0b8'],frost:['#7aa6c8','#eaf6ff','#ffffff']};
function grassKit(k){if(TK[k])return TK[k];const[ty,gs]=k.split('|'),v=+ty[4],r=rng(31+v*17),[c0,c1,c2]=GRS[gs],P=[],N=[],C=[],T=[],U=[],a=new THREE.Color(c0),b=new THREE.Color(c1),t=new THREE.Color(c2),c=new THREE.Color(),fern=gs=='fern';
 const strip=(x,z,an,h,w,bend,tip,lean=0)=>{const n=5,k=P.length/3,dx=cos(an),dz=sin(an);for(let i=0;i<=n;i++){const u=i/n,y=h*(u-.18*bend*u*u*u),o=h*bend*u*u*.75+lean*u,ww=w*Math.pow(1-u,.7)*(fern?.7+sin(u*PI)*1.1:1);for(const s of[-1,1]){P.push(x+dx*o-dz*ww*s,y,z+dz*o+dx*ww*s);N.push(dx*.25-dz*s*.35,.9,dz*.25+dx*s*.35+.25);U.push(0,0);c.copy(a).lerp(b,min(1,u*1.15));if(tip&&u>.75)c.lerp(t,.55);C.push(c.r,c.g,c.b)}if(i<n){const q=k+i*2;T.push(q,q+1,q+2,q+1,q+3,q+2)}}};
 const n=fern?21:28;for(let i=0;i<n;i++){const an=r()*PI*2,q=.12+Math.sqrt(r())*.34,x=cos(an)*q,z=sin(an)*q*.92,out=an+(r()-.5)*1.4;strip(x,z,out,(gs=='reed'?.62:.44)+r()*.2,.034+r()*.018+(fern?.018:0),.35+r()*.75,r()<.35)}
 // einzelne Ähren oder Blüten machen den Fangrand lesbar
 for(let i=0;i<(gs=='blade'||gs=='alpine'?3:2);i++){const x=(r()-.5)*.6,z=(r()-.5)*.55,h=.56+r()*.12;strip(x,z,r()*6,h,.012,.1,0);const g=ball([x+.01,h,z],[.035,gs=='reed'?.09:.045,.035],6),g2=g.attributes,k=P.length/3;for(let j=0;j<g2.position.count;j++){P.push(g2.position.getX(j),g2.position.getY(j),g2.position.getZ(j));N.push(g2.normal.getX(j),g2.normal.getY(j),g2.normal.getZ(j));U.push(0,0);c.set(gs=='blade'?['#fff6c4','#ffb3d0','#ffe26a'][(i+v)%3]:c2);C.push(c.r,c.g,c.b)}for(let j=0;j<g.index.count;j++)T.push(g.index.getX(j)+k)}
 const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);attr(g,'uv',U,2);attr(g,'vc',C,3);g.setIndex(T);finish(g);const o={vc:1,tex:.05,ds:1,noOl:1,sway:.16},m=new THREE.InstancedMesh(g,mat(o),420);m.frustumCulled=false;m.count=0;return TK[k]=[m]}
const grass=(b,x,y,L)=>{const gs=BIO[b].gs;if(!GRS[gs])return false;const v=hsh(x,y,21)>.5?1:0;L.push(['gras'+v+'|'+gs,x+.5+(hsh(x,y,22)-.5)*.14,y+.62+(hsh(x,y,23)-.5)*.14,.95+hsh(x,y,24)*.25,hsh(x,y,25)*6.28,0]);return true};
let trees=[],tkey='';
const kind=(t,b)=>t=='oak'?'oak0|'+b:t=='pine'?'pine|'+b:null;
function build(a,grp,T3D,b,fog){trees=T3D;trees.forEach((t,i)=>{if(t[0].startsWith('oak'))t[0]='oak'+(hsh(t[1]|0,t[2]|0,3)>.5?1:0)+'|'+b});tkey='';M3.U.fN.value=fog.near;M3.U.fF.value=fog.far;M3.U.fogC.value.copy(fog.color);GL.lin=null;GL.tg&&GL.scene.remove(GL.tg);GL.tg=new THREE.Group();GL.scene.add(GL.tg);new Set(trees.map(t=>t[0])).forEach(k=>(k[0]=='g'?grassKit(k):treeKit(k)).forEach(m=>GL.tg.add(m)));
 if(a.id==0){lindeC=lindeC||linde();lindeC.position.set(8,0,16.4);GL.tg.add(lindeC);GL.lin=lindeC;yardC=yardC||yard();yardC.position.set(0,0,0);GL.tg.add(yardC)}}
let yardC=null;
// Trittsteine zur Tür und rundes Blumenbeet neben der Linde
function yard(){const k=new Kit(),r=rng(9);[[13.5,18.12,.36],[13.42,18.5,.33],[13.58,18.86,.37],[13.46,19.2,.31]].forEach(([x,z,R_])=>{const g=new THREE.CylinderGeometry(R_*.93,R_,.06,11);g.scale(1.15,1,.52);g.translate(x,.03,z);k.add(g,sh('#c9bfae',(r()-.5)*.15))});
 const cx=10,cz=17.45;for(let i=0;i<13;i++){const a=i/13*PI*2;k.add(ball([cx+cos(a)*.86,.1,cz+sin(a)*.44],[.2,.14,.13],8),sh('#a9a094',(r()-.5)*.25))}k.add(ball([cx,.08,cz],[.78,.12,.38],12),'#6a4a30');
 const col=['#ffffff','#ff7fb0','#ffd648','#b884ec','#ff9a5a'];for(let i=0;i<34;i++){const a=r()*PI*2,q=Math.sqrt(r()),x=cx+cos(a)*q*.7,z=cz+sin(a)*q*.33,h=.24+(.45-(z-cz))*.35*(.6+r()*.6);k.add(ball([x,h*.55,z],[.09,h*.5,.08],6),sh('#4f9a34',(r()-.5)*.3));const c=col[(x-cx+.8)*3|0]||col[i%5];for(let j=0;j<4;j++)k.add(ball([x+(r()-.5)*.12,h+.02+r()*.07,z+(r()-.5)*.08],.05,6),sh(c,(r()-.6)*.2))}
 return k.mesh({tex:.08})}
// Farnstadt: Halle aus zwei Wurzelbögen unter Farnwedeln. Ursprung = Mitte der Front am Boden
let rootC=null;
function rootHall(){const G=new THREE.Group(),k=new Kit(),r=rng(41),put=(g,o,mk)=>{finish(g,mk);const M=mat(o);G.add(new THREE.Mesh(g,M));if(M.ol)G.add(new THREE.Mesh(g,M.ol))};
 // Sockel und heller Bodenstreifen
 for(let i=0;i<15;i++){const a=PI*(i+.5)/15;k.add(ball([cos(a)*2.3,.12,-1.1+sin(a)*1.25],[.3,.2,.24],8),sh('#9a9488',(r()-.5)*.25))}
 for(let i=0;i<5;i++)k.box((r()-.5)*.05,.03,.35+i*.27,.92-(i%2)*.1,.05,.24,sh('#efe6c8',(r()-.5)*.12));k.box(0,.07,.12,1.25,.14,.42,'#cfc6b0');
 // Hallenkörper: moosige Kuppel mit Nische
 put(sdf([E('',[0,.75,-1.15],[2.05,1.65,1.2],.1),E('',[-1.25,.5,-.9],[.85,.95,.95],.2),E('',[1.25,.5,-.9],[.85,.95,.95],.2)],.075,(x,y,z)=>.05*sin(x*5+1)*sin(y*6)*sin(z*5)),{c:'#8a6440',cs:['#5f9a3a','#86bf48','#5c4028'],tex:.24,tf:5},[(x,y,z)=>y-1.0+.18*sin(x*4+z*3),(x,y,z)=>y-1.75+.12*sin(x*6),(x,y,z)=>min(.95-y,sin(Math.atan2(x,z+1.1)*17+y*2)*.05-.036)]);
 // Tür in der Wurzelnische
 const d=arch(.4,1.08),o=arch(.54,1.24);k.add(moved(extr(o,.3),0,.1,-.14),'#5a3c26');k.add(moved(extr(arch(.46,1.14),.03),0,.1,.16),'#2e2018');k.add(moved(extr(d,.05),0,.1,.17),'#8a5a32');for(const x of[-.2,0,.2])k.box(x,.56,.225,.018,.86,.012,'#5a3a20');k.add(ball([.27,.58,.25],.04,9),'#f0c24a');for(const y of[.32,.84])k.box(-.2,y,.232,.34,.05,.02,'#3f4a3a');
 k.add(blade([[0,.72,.24],[0,.92,.26],[0,1.12,.24]],t=>.13*sin(PI*min(1,.08+t*.9)),[0,0,1],{th:.02,n:10}),'#a6e05a');
 for(const s of[-1,1]){k.add(moved(extr(arch(.2,.5),.05),s*1.22,.62,-.1).rotateY(0),'#3a281a');k.add(moved(extr(arch(.15,.43),.03),s*1.22,.655,-.03),'#ffd878');k.box(s*1.22,.86,.01,.025,.4,.02,'#4a3220');k.box(s*1.22,.84,.01,.28,.025,.02,'#4a3220')}
 // zwei Wurzelbögen, vorne gekreuzt
 const big=[[-2.25,-.05,.2,.34],[-2.05,.9,.16,.27],[-1.45,1.95,.08,.24],[-.45,2.62,.02,.22],[.6,2.55,.0,.21],[1.5,1.9,.06,.22],[2.05,.9,.14,.25],[2.28,-.05,.22,.32]],sm=[[-1.35,-.05,.5,.24],[-1.12,.75,.42,.18],[-.6,1.6,.34,.165],[.25,2.0,.28,.15],[.95,1.5,.36,.16],[1.12,.75,.44,.18],[1.42,-.05,.52,.24]],rt=[];
 const cr=(p,n)=>{const c=T3.curve(p),L=[];for(let i=0;i<=n;i++){const u=i/n,q=c.getPoint(u),j=min(p.length-2,u*(p.length-1)|0),f=u*(p.length-1)-j;L.push([q.x,q.y,q.z,p[j][3]+(p[j+1][3]-p[j][3])*f])}return L};
 rt.push(...chain('',cr(big,22),.08),...chain('',cr(sm,18),.08));for(const[x,z,dx,dz]of[[-2.2,.2,-.45,.3],[-2.2,.2,.1,.5],[2.25,.2,.45,.28],[2.25,.2,-.1,.52],[-1.35,.5,-.25,.38],[-1.35,.5,.28,.3],[1.42,.5,.3,.36],[1.42,.5,-.25,.32]])rt.push(...chain('',[[x,.3,z,.17],[x+dx*.6,.08,z+dz*.6,.12],[x+dx*1.15,-.03,z+dz*1.15,.05]],.1));
 rt.push(...chain('',[[-.45,2.6,0,.14],[-.7,2.95,.05,.09],[-1.1,3.1,.1,.05]],.08),...chain('',[[.6,2.5,0,.14],[.95,2.88,.04,.09],[1.35,2.98,.08,.045]],.08));
 put(sdf(rt,.06,(x,y,z)=>.02*sin(x*9+y*13)+.016*sin((x-y)*17)),{c:'#a2744a',cs:['#74aa42','#6f4a2c'],tex:.22,tf:6},[(x,y,z)=>.06*sin(x*7)*sin(y*5+z*4)-.034+(y>2.3?.03:0)+(y<.25?.02:0),(x,y,z)=>.02*sin(x*9+y*13)+.016*sin((x-y)*17)<-.019?.01:-.01]);
 // Farnwedel über dem Dach
 const fr=[],rb=[];const frond=(x,y,z,dx,dz,L,up)=>{const P=[[x,y,z],[x+dx*L*.4,y+up,z+dz*L*.4],[x+dx*L*.8,y+up*.75,z+dz*L*.8],[x+dx*L*1.05,y+up*.05,z+dz*L*1.05]],c=T3.curve(P);rb.push(tube(P,t=>.032*(1-t*.8),{n:10,m:5}));const sx=-dz,sz=dx;for(let i=1;i<13;i++){const t=i/13,q=c.getPoint(t),l=.36*sin(PI*min(1,.18+t*.8))*(L/1.6);for(const s of[-1,1])fr.push(blade([[q.x,q.y,q.z],[q.x+(sx*s*.8+dx*.4)*l*.55,q.y+.03,q.z+(sz*s*.8+dz*.4)*l*.55],[q.x+(sx*s*.8+dx*.55)*l,q.y-.07,q.z+(sz*s*.8+dz*.55)*l]],u=>.062*sin(PI*min(1,.2+u*.8)),[0,1,.15],{th:.01,n:4,m:3}))}};
 for(const[x,y,z,a,L,u]of[[-.9,2.2,-.7,2.6,1.55,.5],[-.35,2.38,-.7,2.1,1.35,.62],[.2,2.4,-.7,1.15,1.35,.62],[.8,2.25,-.7,.55,1.55,.5],[-1.3,1.85,-1.0,3.15,1.35,.45],[1.3,1.85,-1.0,0,1.35,.45],[-.6,2.3,-1.4,3.8,1.4,.6],[.6,2.3,-1.4,5.6,1.4,.6],[0,2.35,-1.5,4.7,1.3,.7],[-1.5,1.35,-.55,2.5,.95,.3],[1.5,1.35,-.55,.65,.95,.3]])frond(x,y,z,cos(a),sin(a),L,u);
 const kf=new Kit();fr.forEach((g,i)=>kf.add(g,sh('#5fb23e',((i>>1)%13)/13*.35-.12)));rb.forEach(g=>kf.add(g,'#3f7a2c'));G.add(kf.mesh({tex:.06}));
 // eingerollte junge Wedel
 for(const s of[-1,1]){const P=[[s*1.9,.1,.7],[s*1.95,.55,.72]];for(let i=0;i<12;i++){const t=i/11,q=.2*(1-t*.85),a=(s>0?PI:0)+s*-t*PI*2.4;P.push([s*1.75+cos(a)*-q*1,.72+sin(PI*.5*0+t*PI*2.4)*q,.72])}k.add(tube(P,t=>.05*(1-t*.65),{n:34,m:7}),'#6cbc48')}
 // steinernes Blatt fängt das Brunnenwasser
 const bx=-1.95,bz=1.05;k.cyl(bx,.16,bz,.3,.22,.32,'#968f84',12);k.add(blade([[bx-.5,.36,bz-.05],[bx-.05,.3,bz],[bx+.4,.33,bz+.03],[bx+.62,.44,bz+.03]],t=>.3*sin(PI*min(1,.12+t*.86)),[0,1,0],{th:.045,cup:.42,n:14,m:10}),'#bdb5a6');k.add(ball([bx,.35,bz],[.33,.025,.17],16),'#6fd0f2');k.add(tube([[bx-.36,1.0,bz-.42],[bx-.2,1.0,bz-.2],[bx-.08,.75,bz-.06],[bx-.04,.36,bz]],t=>.026,{n:12,m:6}),'#bfeefc');k.add(tube([[bx-.5,-.02,bz-.55],[bx-.52,.6,bz-.55],[bx-.42,1.05,bz-.45],[bx-.26,1.02,bz-.27]],t=>.075*(1-t*.45),{n:12,m:8}),'#8a6440');
 // Wappenblatt am Scheitel
 k.add(ball([0,2.28,.3],[.27,.27,.07],18),'#e4c484');k.add(ball([0,2.28,.335],[.215,.215,.06],18),'#2f6a3c');k.add(blade([[0,2.12,.4],[0,2.28,.42],[0,2.45,.4]],t=>.105*sin(PI*min(1,.1+t*.88)),[0,0,1],{th:.02,n:9}),'#b6ea62');
 G.add(k.mesh());return G}
function bld(bl){if(bl.type=='gym'&&bl.gym===0){rootC=rootC||rootHall();rootC.position.set(bl.x+2.5,0,bl.y+2.72);GL.tg.add(rootC);return true}if(bl.type!='lab')return false;labC=labC||lab();labC.position.set(bl.x+2.5,0,bl.y+2.72);GL.tg.add(labC);return true}
const M_=new THREE.Matrix4(),Q_=new THREE.Quaternion(),E_=new THREE.Euler();
function frame(dt,px,py){const t=tick/1000,U=M3.U;U.t.value=t;U.o.value=.00125;
 const key=Math.round(GL.cx)+','+Math.round(GL.cz);if(key!=tkey){tkey=key;const n={};for(const[k,x,z,s,r,l]of trees){if(abs(x-GL.cx)>11+max(0,GL.cz-z)*.35||z-GL.cz>7||GL.cz-z>19)continue;const i=n[k]=(n[k]||0)+1;if(i>420)continue;E_.set(l,r,l*.7);Q_.setFromEuler(E_);M_.compose(V(x,0,z),Q_,V(s,s,s));TK[k].forEach(m=>m.setMatrixAt(i-1,M_))}for(const k in TK)TK[k].forEach(m=>{m.count=min(420,n[k]||0);m.instanceMatrix.needsUpdate=true})}
 const h=GL.h0,mv=P.mv>0;h.sp=(h.sp||0)+((mv?1:0)-(h.sp||0))*min(1,dt/90);if(mv)h.wk+=dt/(K.b?430:560);turn(h,YAW[P.dir],dt);h.wrap.position.set(px+.5,0,py+.62);hpose(h,t,h.wk,h.sp);
 A.npcs.forEach((n,i)=>{const q=GL.hn[i],o=GL.nm[i];q.wrap.visible=o.visible;o.material.visible=false;if(!o.visible||abs(n.x-GL.cx)>11||abs(n.y-GL.cz)>17){q.wrap.visible=false;return}const X=n.x+.5,Z=n.y+.62,lx=q.lx==null?X:q.lx,lz=q.lz==null?Z:q.lz,mo=Math.hypot(X-lx,Z-lz);q.lx=X;q.lz=Z;q.sp=(q.sp||0)+((mo>.0005?1:0)-(q.sp||0))*min(1,dt/90);if(mo<1)q.wk+=mo*.5;turn(q,YAW[n.dir],dt);q.wrap.position.set(X,0,Z);hpose(q,t+i,q.wk,q.sp)});
 GL.pm.material.visible=false;const w=A.w,fr=A.o[(P.y+1)*w+P.x],hid=fr=='T'||fr=='Y'||fr=='B'||A.o[(P.y+2)*w+P.x]=='B';GL.pg.visible=hid;
 if(GL.lin)GL.lin.gl.forEach((g,i)=>{g.rotation.z=.1*sin(t*1.3+i*1.1);g.rotation.x=.06*sin(t*1.7+i)})}
// Dialogbild und Kampfauftritt aus demselben Modell
function face(p,px,o){const h=pool.find(q=>q.pal==p)||getH(p),c=document.createElement('canvas');c.width=c.height=px;const w=h.g.parent;hpose(h,1,0,0);h.blink(false);h.g.updateMatrixWorld(true);M3.shot(c.getContext('2d'),h,0,0,px,o);if(w)w.add(h.g);return c}
return{human,getH,people,kind,build,bld,frame,face,lab,linde,pool,grass}})():undefined;
