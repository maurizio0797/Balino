'use strict';
// ===== Animos als echte 3D-Modelle. Blick nach +z. v = Bildhöhe in Modelleinheiten für die Artansicht, s = Größe im Kampf =====
if(M3.ok)(()=>{const D=M3.D,{sin,cos,PI,abs,max,min,exp}=Math,zig=(a,n)=>{const x=a*n/(2*PI);return abs((x-Math.floor(x))*2-1)},pls=(t,p,w=.12)=>{const x=t%p;return x<w*p?sin(x/(w*p)*PI):0},mir=f=>[f(1),f(-1)];
const atk=p=>p<.28?-sin(p/.28*PI/2):p<.5?-1+2*sin((p-.28)/.22*PI/2):1-sin((p-.5)/.5*PI/2);// Ausholen, Stoß, Erholung
// --- 001 Moosel ---
D[0]={v:1.42,s:1,build(m,T){const{E,R,ball,blade,tube,pic,eye}=T;m.b('body','root',[0,.02,0]).b('top','body',[0,.66,0]).b('lf','top',[.02,.7,0]).b('lf2','top',[-.02,.7,0]).b('fl','root',[.24,.08,.12]).b('fr','root',[-.24,.08,.12]);
 const F=m.body([E('body',[0,.36,0],[.53,.33,.45],.05),E('body',[0,.24,.02],[.5,.2,.43],.12)],{c:'#8fc93c',res:52,tex:.07,paint:[['#a9da55',(x,y,z)=>z-.2-(y-.3)*(y-.3)*3-abs(x)*.5],['#5f9e2e',(x,y,z)=>.13-y+.02*sin(x*9)]]});
 m.body([...mir(s=>E(s>0?'fl':'fr',[s*.25,.065,.16],[.13,.075,.16],.03)),...mir(s=>E('root',[s*.26,.06,-.2],[.12,.065,.13],.03))],{c:'#3f7a2a',res:44,tex:.06});
 const cap=(x,y,z)=>{const a=Math.atan2(x,z),e=.4+.1*zig(a+.24,13)+.085*max(0,cos(a))**3;return e};
 const el={b:'body',k:.03,bb:[[0,.4,0],.62],f:(x,y,z)=>{const d=E('body',[0,.35,-.01],[.585,.42,.515],.05).f(x,y,z);return max(d,(cap(x,y,z)-y)*.8)}};
 m.body([el],{c:'#4f9c35',res:78,tex:.34,tf:15,disp:(x,y,z)=>.013*sin(x*31+sin(z*17)*2)*sin(y*29+x*7)*sin(z*33+y*9),paint:[['#3a7d2c',(x,y,z)=>.055+cap(x,y,z)-y],['#6fbb45',(x,y,z)=>y-.7+.05*sin(x*14)+.05*sin(z*17)]]});
 for(const[x,z,y,r]of[[-.27,.3,.6,.085],[.03,.34,.655,.075],[.33,.25,.57,.08],[.1,-.36,.6,.08],[-.3,-.22,.62,.075]]){const N=T.V(x*1.1,.42,z*1.2).normalize(),q=new THREE.Quaternion().setFromUnitVectors(T.V(0,0,1),N),ps=[];for(let i=0;i<5;i++){const a=i*2*PI/5;const g=ball([cos(a)*r*.62,sin(a)*r*.62,.0],[r*.46,r*.46,r*.2],10);ps.push(g)}const mk=g=>{g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));g.translate(x+N.x*.035,y+.035,z+N.z*.035);return g};m.add('body',ps.map(mk),{c:'#ffd94a',tex:.04});m.add('body',mk(ball([0,0,.02],r*.34,10)),{c:'#f08a24',tex:0})}
 const lw=t=>.15*Math.pow(sin(PI*Math.pow(t,.8)),.75),rib=[['#4f9a30',(x,y,z,u)=>.045-abs(u-.5)]];
 m.add('lf',blade([[.02,.68,0],[.1,.86,.02],[.24,1.0,.04],[.36,1.06,.05]],t=>lw(t)*1.1,[-.45,.5,.75],{fold:.16,th:.014}),{c:'#8fd047',gloss:.35,paint:rib});
 m.add('lf2',blade([[-.02,.68,0],[-.1,.84,.02],[-.26,.9,.05],[-.42,.82,.08],[-.5,.7,.09]],t=>lw(t)*.72,[.1,.75,.65],{fold:.2,th:.013}),{c:'#79bf3c',gloss:.35,paint:rib});
 m.add('top',tube([[0,.62,0],[.005,.7,0],[.03,.76,0]],t=>.026,{n:6,m:8}),{c:'#5a9a34'});
 m.add('lf',ball([.385,1.045,.06],.062,18),{c:'#9adcf6',gloss:1,water:1,tex:0});
 const ey=s=>eye({ir:'#5f9a2c',lid:.1,lc:'#7cb534',sl:-s*.12,wd:46,ht:52,look:s*-.12,ly:.1});
 m.decal('body',F,[.2,.345,.6],[0,0,-1],.27,.27,ey(1),{eye:1});m.decal('body',F,[-.2,.345,.6],[0,0,-1],.27,.27,ey(-1),{eye:1});
 m.add('body',ball([0,.3,.462],[.062,.045,.04]),{c:'#3f7a2a',gloss:.7});
 m.decal('body',F,[0,.215,.6],[0,0,-1],.24,.12,pic(128,64,g=>{g.strokeStyle='#33561c';g.lineWidth=6;g.beginPath();g.moveTo(-34,-6);g.quadraticCurveTo(0,20,34,-8);g.stroke()}));
 mir(s=>m.decal('body',F,[s*.36,.24,.55],[-s*.25,0,-1],.12,.08,pic(64,48,g=>{g.fillStyle='rgba(240,140,90,.6)';g.beginPath();g.ellipse(0,0,24,14,0,0,7);g.fill()})))},
 anim(B,t,a,p){const s=sin(t*1.35);B.body.scale.set(1+s*.012,1-s*.018,1+s*.012);B.lf.rotation.z=-.1-.07*sin(t*1.35-.7)-.22*pls(t,6.4,.14);B.lf2.rotation.z=.06*sin(t*1.1-1.2);
  if(a=='look'){B.body.rotation.y=.18*sin(t*.9);B.body.rotation.x=-.06}
  if(a=='atk'){const k=atk(p);B.body.scale.set(1-k*.13,1+k*.17,1-k*.1);B.root.position.z+=max(0,k)*.34;B.root.position.y+=max(0,sin(max(0,min(1,(p-.25)/.4))*PI))*.17;B.body.rotation.x=k*.2;B.lf.rotation.x=k*.7;B.lf2.rotation.x=k*.5}}};
// --- Fuchs-Baukasten für 004 ---
D[3]={v:1.78,s:1.06,build(m,T){const{E,R,chain,ball,blade,tube,pic,eye,V}=T;
 m.b('hip','root',[0,.4,-.2]).b('ch','hip',[0,.42,.12]).b('nk','ch',[0,.52,.24]).b('hd','nk',[0,.66,.3]).b('el','hd',[.15,.88,.24]).b('er','hd',[-.15,.88,.24]).b('t1','hip',[0,.42,-.3]).b('t2','t1',[0,.55,-.52]).b('fla','t2',[0,1.0,-.56])
  .sc('hd',1.24).b('l1','ch',[.12,.36,.18]).b('l2','l1',[.13,.2,.18]).b('r1','ch',[-.12,.36,.18]).b('r2','r1',[-.13,.3,.32]).b('hl','hip',[.13,.34,-.2]).b('hl2','hl',[.14,.17,-.27]).b('hr','hip',[-.13,.34,-.2]).b('hr2','hr',[-.14,.17,-.27]);
 const O='#f0702a',DK='#7a2f1c',CR='#ffe6c4';
 m.body([E('ch',[0,.43,.14],[.145,.155,.18],.08),E('hip',[0,.42,-.16],[.135,.135,.19],.1),R('nk',[0,.46,.2],[0,.6,.27],.115,.11,.08),
  R('l1',[.105,.38,.17],[.125,.2,.17],.07,.047,.05),R('l2',[.125,.2,.17],[.13,.05,.18],.047,.05,.03),E('l2',[.13,.045,.21],[.062,.045,.085],.03),
  R('r1',[-.105,.38,.18],[-.13,.27,.3],.07,.05,.05),R('r2',[-.13,.27,.3],[-.125,.2,.41],.048,.045,.03),E('r2',[-.125,.165,.43],[.058,.062,.062],.03),
  ...mir(s=>[E(s>0?'hl':'hr',[s*.115,.34,-.2],[.085,.13,.115],.05),R(s>0?'hl':'hr',[s*.13,.26,-.17],[s*.135,.17,-.28],.062,.042,.04),R(s>0?'hl2':'hr2',[s*.135,.17,-.28],[s*.135,.05,-.23],.042,.046,.03),E(s>0?'hl2':'hr2',[s*.135,.042,-.19],[.06,.042,.085],.03)])],
  {c:O,res:84,tex:.09,paint:[[CR,(x,y,z)=>min(.42-y-(z<-.05?(-.05-z)*.3:0),.085-abs(x))-.02*sin(z*40)*.3-.02],[DK,(x,y,z)=>(z>.25&&x<0?.23+.02*sin(x*90)-y:.13+.018*sin(x*90+z*60)-y)]]});
 const F=m.body([E('hd',[0,.72,.3],[.235,.195,.2],.05),R('hd',[0,.665,.42],[0,.645,.57],.105,.045,.09),...mir(s=>[R('hd',[s*.15,.66,.32],[s*.285,.6,.26],.085,.012,.05),R('hd',[s*.16,.7,.3],[s*.3,.69,.22],.07,.01,.05)])],
  {c:O,res:70,tex:.08,paint:[[CR,(x,y,z)=>.675-y-.0+(z>.42?.0:-(abs(x)<.12?.12-abs(x):0)*.0)-max(0,.1-abs(x))*(z>.4?.35:0)-max(0,abs(x)-.2)*.3]]});
 mir(s=>{const n=s>0?'el':'er',p=[[s*.13,.82,.26],[s*.19,1.0,.25],[s*.235,1.2,.21]],w=t=>.112*Math.pow(1-t,.62)*(.8+.5*min(1,t*4)*.4);m.add(n,blade(p,w,[s*.28,0,1],{th:.035,cup:.25,n:16}),{c:O,paint:[[DK,(x,y)=>y-1.1]]});m.add(n,blade(p.map(([x,y,z],i)=>[x*1.005,y-.012*i,z+.034]),t=>w(t)*.62,[s*.28,0,1],{th:.012,cup:.3}),{c:'#ffc27a',noOl:1});m.add(n,[[-.03,.95],[.0,1],[.03,.92]].map(([d,k])=>blade([[s*.13+d,.83,.3],[s*.15+d*1.2,.93*k+.02,.315]],t=>.028*(1-t),[0,0,1],{th:.01,n:5,m:4})),{c:CR,noOl:1})});
 const ey=s=>eye({ir:'#2f8fe0',alm:1,sl:-s*0+.0,wd:52,ht:46,lid:.2,lc:O,s:s,look:-.18,ly:.15,r:30,lw:7});
 m.decal('hd',F,[.125,.735,.7],[-.1,0,-1],.2,.19,ey(1),{eye:1});m.decal('hd',F,[-.125,.735,.7],[.1,0,-1],.2,.19,ey(-1),{eye:1});
 mir(s=>m.decal('hd',F,[s*.06,.86,.65],[0,-.35,-1],.1,.12,pic(48,64,g=>{g.fillStyle=DK;g.scale(s,1);g.beginPath();g.moveTo(-12,-26);g.quadraticCurveTo(14,-10,10,26);g.quadraticCurveTo(-6,4,-12,-26);g.fill()}),{em:.2}));
 m.add('hd',ball([0,.678,.615],[.036,.027,.026]),{c:'#241418',gloss:1,tex:0});
 m.decal('hd',F,[.05,.615,.75],[-.18,.12,-1],.17,.09,pic(128,64,g=>{g.strokeStyle='#4a1c14';g.lineWidth=6;g.beginPath();g.moveTo(-46,-6);g.quadraticCurveTo(-4,20,46,-20);g.stroke();g.fillStyle='#fff';g.beginPath();g.moveTo(8,5);g.lineTo(15,19);g.lineTo(23,-3);g.fill();g.lineWidth=2.5;g.stroke()}));
 const tf=[];for(let i=-2;i<=2;i++)tf.push(blade([[i*.05,.56,.3],[i*.075,.47,.4-abs(i)*.03],[i*.085,.37+abs(i)*.045,.38-abs(i)*.035]],t=>.062*(1-t)*(.7+t),[i*.3,.3,1],{th:.026,n:8,m:6}));m.add('nk',tf,{c:CR,tex:.05});
 m.body([...chain('t1',[[0,.42,-.3,.055],[0,.42,-.42,.09,'t1'],[0,.5,-.53,.16,'t2'],[0,.68,-.6,.2,'t2'],[0,.86,-.59,.14,'t2'],[0,.99,-.56,.07,'t2']],.09)],{c:O,res:52,tex:.09,paint:[[CR,(x,y,z)=>-.63+.035*sin(y*46)-z-(y-.62)*(y-.62)*2.5]]});
 const rg=new THREE.TorusGeometry(.088,.027,10,24);rg.rotateX(PI/2);rg.translate(0,.985,-.56);m.add('fla',rg,{c:'#f2b92e',gloss:1,tex:0});
 m.add('fla',tube([[0,.97,-.56],[0,1.08,-.56],[.01,1.2,-.57],[-.02,1.32,-.56],[.02,1.47,-.55]],t=>.115*Math.pow(sin(PI*min(1,.24+t*.76)),.9)*(1-t*.25),{n:22,m:14}),{flame:.05,c:'#ff8a1e',cs:['#ea4312','#ffd23c']});
 mir(s=>m.add('fla',tube([[s*.05,1.0,-.56],[s*.12,1.12,-.55],[s*.1,1.27,-.55]],t=>.05*sin(PI*min(1,.2+t*.8)),{n:12,m:10}),{flame:.05,c:'#ff8a1e',cs:['#ea4312','#ffd23c']}))},
 anim(B,t,a,p){const s=sin(t*2.6);B.ch.position.y+=s*.006;B.hd.rotation.x=.03*sin(t*2.6-.6);B.hd.rotation.y=.16*sin(t*.7);B.el.rotation.z=-.06*sin(t*2.6-1)-.25*pls(t,4.3,.05);B.er.rotation.z=.06*sin(t*2.6-1.2)+.25*pls(t+2,5.1,.05);B.t1.rotation.y=.3*sin(t*1.7);B.t2.rotation.y=.22*sin(t*1.7-.8);B.r2.rotation.x=.12*sin(t*2.1);
  if(a=='look'){B.hd.rotation.z=.16*sin(t*1.2);B.r1.rotation.x=-.25+.2*sin(t*5)}
  if(a=='atk'){const k=atk(p),f=max(0,k),b=max(0,-k);B.root.position.z+=f*.42;B.root.position.y+=sin(max(0,min(1,(p-.25)/.42))*PI)*.2-b*.05;B.hip.rotation.x=b*.2-f*.2;B.l1.rotation.x=-f*1.1+b*.3;B.r1.rotation.x=-f*.7;B.hl.rotation.x=f*.9-b*.3;B.hr.rotation.x=f*.75-b*.3;B.hd.rotation.x=f*.25-b*.1;B.t1.rotation.x=f*.5;B.el.rotation.x=B.er.rotation.x=-f*.6}}};
// --- 007 Tropfli ---
D[6]={v:1.5,s:1,build(m,T){const{E,R,chain,ball,blade,pic,eye,merge}=T;m.b('body','root',[0,.06,0]).b('tip','body',[0,.78,-.03]).b('tip2','tip',[0,.98,-.07]).b('fin','body',[.12,.42,-.36]).b('fl','root',[.17,.06,.05]).b('fr','root',[-.17,.06,.05]);
 const F=m.body([E('body',[0,.42,0],[.42,.375,.39],.05),...chain('body',[[0,.55,0,.31],[0,.75,-.02,.165,'body'],[.01,.92,-.03,.082,'tip']],.13),...chain('tip',[[.01,.92,-.03,.075],[.03,1.04,-.06,.05,'tip2'],[.09,1.13,-.09,.036,'tip2'],[.17,1.14,-.1,.026,'tip2'],[.21,1.09,-.1,.019,'tip2'],[.19,1.05,-.095,.012,'tip2']],.03)],{c:'#58b4ee',res:74,tex:.05,tf:4,gloss:.75,water:1,paint:[['#7cccf6',(x,y,z)=>y-.62-.05*sin(x*8+z*3)],['#3e97de',(x,y,z)=>.2-y+.025*sin(x*11+z*7)]]});
 mir(s=>m.body([E(s>0?'fl':'fr',[s*.18,.065,.07],[.115,.07,.165],.04,[0,s*.35,0])],{c:'#2f6fd0',res:26,gloss:.6,tex:.04}));
 const rays=[];for(let i=0;i<4;i++){const a=.95-i*.6;rays.push([[.1,.42,-.34],[.17+cos(a)*.04,.42+sin(a)*.14,-.48-cos(a)*.03],[.26+(i%2)*.0,.43+sin(a)*.32,-.62-cos(a)*.1]])}
 m.add('fin',T.web(rays,.17),{c:'#3f83e2',ds:1,gloss:.3,tex:.05,paint:[['#2a5fc0',(x,y,z,u,v)=>v-.86]]});m.add('fin',rays.map(r=>T.tube(r,t=>.024*(1-t*.65),{n:8,m:8})),{c:'#2a5fc0',gloss:.4});
 const ey=s=>eye({ir:'#2a7be0',wd:42,ht:56,look:-s*.16,ly:-.1,r:33});
 m.decal('body',F,[.175,.52,.6],[0,0,-1],.27,.29,ey(1),{eye:1});m.decal('body',F,[-.175,.52,.6],[0,0,-1],.27,.29,ey(-1),{eye:1});
 m.decal('body',F,[0,.325,.6],[0,0,-1],.27,.2,pic(128,96,g=>{g.beginPath();g.moveTo(-46,-30);g.quadraticCurveTo(0,-20,46,-30);g.quadraticCurveTo(38,34,0,36);g.quadraticCurveTo(-38,34,-46,-30);g.fillStyle='#6e1f3a';g.fill();g.save();g.clip();g.beginPath();g.ellipse(2,28,30,22,0,0,7);g.fillStyle='#ff7f8a';g.fill();g.restore();g.lineWidth=6;g.strokeStyle='#1a2f5c';g.stroke()}));
 for(const[x,y,z,r]of[[.36,.52,.14,.055],[.385,.38,.12,.038],[.33,.27,.2,.045],[-.38,.36,.1,.042],[-.3,.62,.05,.032]])m.add('body',ball([x,y,z],r,16),{c:'#bfe9fb',gloss:1.3,water:1,tex:0,ol:'#5fb2e6'});
 m.b('bu','root',[-.16,1.2,0]);m.add('bu',ball([-.16,1.2,0],.055,18),{c:'#c8edfc',gloss:1.4,water:1,tex:0,ol:'#6cb8e6'});m.add('bu',ball([-.08,1.31,-.02],.025,12),{c:'#d8f2fc',gloss:1.4,water:1,tex:0,ol:'#6cb8e6'})},
 anim(B,t,a,p){const s=sin(t*2.2),hop=max(0,sin(t*2.2-.5))*.02;B.body.scale.set(1-s*.022,1+s*.03,1-s*.022);B.root.position.y+=hop;B.tip.rotation.x=.1*sin(t*2.2-.9);B.tip2.rotation.x=.2*sin(t*2.2-1.5);B.tip2.rotation.z=.12*sin(t*1.6);B.fin.rotation.y=.28*sin(t*3.1);B.bu.position.y+=.05*sin(t*1.3);B.bu.position.x+=.03*sin(t*.9);
  if(a=='look'){const h=abs(sin(t*4));B.root.position.y+=h*.1;B.fl.rotation.x=B.fr.rotation.x=h*.5}
  if(a=='atk'){const k=atk(p),f=max(0,k);B.body.scale.set(1-k*.17,1+k*.2,1-k*.12);B.root.position.z+=f*.3;B.root.position.y+=sin(max(0,min(1,(p-.25)/.42))*PI)*.26;B.body.rotation.x=k*.3;B.tip.rotation.x=-k*.6;B.fl.rotation.x=B.fr.rotation.x=f*.8}}};
})();
