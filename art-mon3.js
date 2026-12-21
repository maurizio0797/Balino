'use strict';
// ===== Animos 58–134: jedes von Hand gezeichnet (ersetzt die Schablonen aus art-mon2.js) =====
(()=>{
const K=_AM.K,{S,L,F,pE,pC,pT,pP,tr,samp,tube,soft,gsh,glow,spark,hl,eye,claw,fang,paw,hleg,fleg,haunch,horn,crys,fire,leafS,feather,furTex,scales,spots,nose,blush,beastHead,birdHead,dragonHead,serpHead,serpBody,batWing,tatWing,fwing,foldWing,quills,ghostP,mix,al,OL,LIT}=K;
const{sin,cos,PI,abs,atan2,hypot,min,max,sqrt}=Math,TAU=PI*2;let g,R;
const def=(id,fn,fit)=>{_AM.D[id]=sp=>{g=K.g;R=K.R;fn(sp)};if(fit)_AM.FIT[id]=fit;else delete _AM.FIT[id]};
// ---------- gemeinsame Bausteine ----------
// Umriss mehrerer Kreise (Wolle, Wolken, Laub)
function unionP(cs,cx,cy,n){const p=[];for(let i=0;i<n;i++){const a=i/n*TAU,dx=cos(a),dy=sin(a);let best=0;cs.forEach(([x,y,r])=>{const ox=cx-x,oy=cy-y,b=ox*dx+oy*dy,c=ox*ox+oy*oy-r*r,D=b*b-c;if(D>=0){const t=-b+sqrt(D);if(t>best)best=t}});p.push(cx+dx*best,cy+dy*best)}return p}
const puffs=(pf,cx,cy,c,o={})=>S(pC(unionP(pf,cx,cy,o.n||44)),c,{d:o.d??3,sc:o.sc,ol:o.ol,lw:o.lw,in:()=>{pf.forEach(([x,y,r])=>{g.strokeStyle=al(o.cc||OL(c),o.ca??.3);g.lineWidth=.7;g.beginPath();g.arc(x,y,r*.6,PI*.9,PI*1.9);g.stroke()});if(o.in)o.in()}});
const note=(x,y,s,c)=>{g.save();g.shadowColor='#ffffff';g.shadowBlur=3;el(g,x,y,s,s*.75,c,0,-.4);L([x+s*.85,y,x+s*.85,y-s*3.2,x+s*2.2,y-s*2.4],c,s*.45);g.restore()};
const pet=(x,y,l,w,a,c,o={})=>S(pC(tr([0,-w*.45,l*.5,-w,l,0,l*.5,w,0,w*.45],x,y,a)),c,{d:w*.4,e:w*.3,lw:o.lw??1.4,ol:o.ol,in:()=>L(tr([l*.1,0,l*.8,0],x,y,a),al('#ffffff',.4),.5)});
const flower=(x,y,r,c,cc)=>{g.save();g.lineWidth=.7;for(let i=0;i<5;i++){const a=i/5*TAU-.3;el(g,x+cos(a)*r,y+sin(a)*r,r*.72,r*.72,c,OL(c))}el(g,x,y,r*.6,r*.6,cc||'#ffe066',OL(cc||'#ffe066'));g.restore()};
const smile=(x,y,w,c='#2a1a22',lw=1)=>L([x-w,y,x,y+w*.55,x+w,y],c,lw);
const omouth=(x,y,w,h,o={})=>S(pC([x-w,y,x,y-h*.15,x+w,y,x+w*.6,y+h,x-w*.6,y+h]),'#3a1020',{d:0,e:0,lw:1.2,rim:0,ol:o.ol,in:()=>el(g,x,y+h,w*.6,h*.45,o.tc||'#f06a8a')});
const shut=(x,y,w,c='#2a1a22',lw=1.2,up=1)=>L([x-w,y,x,y-w*.7*up,x+w,y],c,lw);
const hoofLeg=(p,c,hf,w=2.6)=>{S(pT(p,[w,w*.9,w*.8]),c,{d:.8,lw:1.5});const n=p.length,a=atan2(p[n-1]-p[n-3],p[n-2]-p[n-4]);S(pC(tr([0,-w*1.1,4,-w*1.25,4.4,w*1.25,0,w*1.1],p[n-2],p[n-1],a)),hf,{d:.6,lw:1.3})};
const bolt=(p,c='#fff6a0',w=1.8)=>{g.save();g.shadowColor=c;g.shadowBlur=5;g.lineJoin='miter';g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();g.strokeStyle='#ffffff';g.lineWidth=w*.4;g.stroke();g.restore()};
const bub=(x,y,r)=>{g.save();g.lineWidth=.7;el(g,x,y,r,r,al('#ffffff',.25),al('#ffffff',.9));el(g,x-r*.3,y-r*.3,r*.25,r*.25,'#ffffff');g.restore()};
const dash=(x,y,r,a0,a1,c,w=.8)=>{g.save();g.strokeStyle=c;g.lineWidth=w;g.setLineDash([1.5,2.5]);g.beginPath();g.arc(x,y,r,a0,a1);g.stroke();g.restore()};
const rot=(x,y,a,fn)=>{g.save();g.translate(x,y);g.rotate(a);fn();g.restore()};
const heart=(x,y,s,c)=>S(pC([x,y+s,'k',x-s*1.15,y-s*.15,x-s*.6,y-s,'k',x,y-s*.35,x+s*.6,y-s,x+s*1.15,y-s*.15]),c,{d:s*.3,lw:1.1});
const spines=(pts,c='#fff8e0')=>pts.forEach(([x,y,a])=>{[-.5,0,.5].forEach(k=>L([x,y,x+cos(a+k)*2.4,y+sin(a+k)*2.4],c,.6))});
// kleiner Fisch nach links (lokal ~35 breit), Strichstärke bleibt beim Skalieren gleich
const fishy=(x,y,s,a,c1,c2,o={})=>rot(x,y,a,()=>{g.save();g.scale(s,s);const lw=1.7/s,ol=o.ol;
 S(pC([9,0,'k',20,-9,16.5,0,'k',20,9]),c2,{d:1,lw,ol,in:()=>[[12,0,18,-6],[12,0,18,0],[12,0,18,6]].forEach(p=>L(p,al(OL(c2),.4),.5/s))});
 S(pC([-5,-6.5,'k',3,-14,9,-5]),c2,{d:.8,lw,ol});
 S(pC([-15,0,-9,-7.5,2,-8.5,10,-3.5,12.5,0,10,3.5,2,8.5,-9,7.5]),c1,{d:2.2,lw,ol,in:()=>{soft(-2,7,13,5,o.belly||'#fff4e0',.85);if(o.pat)o.pat();scales(-6,-9,12,6,2.6,OL(c1),.3,.4)}});
 S(pC([-3,2,'k',4,9,-6,6.5]),c2,{d:.6,lw,ol});L([-7.6,-5,-7,0,-7.6,5],al(OL(c1),.5),.7/s);
 if(o.face)o.face();else{eye(-10,-1.6,2.7,{ic:o.ic||'#2a3a6a',m:o.m??0,sk:c1});L([-15,2,-12.6,3.4],OL(c1),.9/s)}
 if(o.post)o.post();g.restore()});
const wdrop=(x,y,s,a=0)=>rot(x,y,a,()=>S(pC([0,-s*1.7,'k',s,0,0,s,-s,0]),'#bfe8ff',{d:.4,lw:1,ol:'#2a6aa8'}));
const flip=(x,fn)=>{g.save();g.translate(2*x,0);g.scale(-1,1);fn();g.restore()};


// 59 Wollbock – schlägt vor Übermut hinten aus, Hörnchen voran
def(59,({c1,c2,c3})=>{const hf='#5a4638',dk=sh(c1,-.2),wo=OL(c3),hc='#c8ac84';
 gsh(40,20);
 [[72,85,6],[80,81,4.5],[87,85,3.5]].forEach(([x,y,r])=>soft(x,y,r,r*.7,'#fff6e0',.75));
 hoofLeg([68,44,78,38,85,28],dk,hf);hoofLeg([70,50,82,48,91,41],c1,hf);
 hoofLeg([41,60,37,72,34,82],dk,hf);hoofLeg([47,62,46,74,44,83],c1,hf);
 puffs([[77,34,4.4],[80,31,3.4],[81,36,3]],79,34,c2,{n:16,d:1.2,lw:1.6,ol:wo});
 const pf=[[57,50,13.5],[45,53,9],[48,43,8.5],[60,38,9.5],[71,42,8.5],[71,54,8.5],[61,61,8.5],[47,61,7.5]];
 puffs(pf,58,50,c2,{d:3.2,sc:mix(c3,c2,.5),ol:wo,cc:c3,ca:.5});
 // Ohr
 S(pC(tr([0,-2,6,-3.2,11,0,6,3.2,0,2],37,56,-.35)),dk,{d:1,lw:1.5});
 // gesenkter Kopf
 S(pC([34,50,40,56,38,66,30,74,22,77,17,71,21,60,26,52]),c1,{d:2.2,in:()=>{soft(21,72,6,5,'#fffaf0',.7);S(pC([30,50,27,60,25,68,29,62,33,52]),'#fffaf0',{lw:0,d:0,e:0,rim:0})}});
 horn([31,53,25,47,18,47],2.6,hc,{rs:3});horn([35,51,31,44,25,41],2.4,sh(hc,-.12),{rs:3});
 puffs([[35,51,4.6],[39,54.5,3.6]],36,52.5,c2,{n:16,d:1,lw:1.5,ol:wo});
 eye(30,62,3.3,{ic:'#6a4630',lid:[-.75,-.25],sk:c1});
 L([26,57.5,31,56.5,34,58.5],'#6a4a40',1);
 S(pC([17.5,70.5,21,70,19.5,73]),'#e88a9a',{d:0,e:0,lw:.8,rim:0});L([20,76.2,24,77,27.5,74],'#6a4a40',.9);blush(27,69,2.6);
 [[5,54,12,56],[3,62,11,63],[6,70,12,70]].forEach(p=>L(p,al('#ffffff',.85),1.1));
 spark(11,46,2.4,'#fff6c0')},[.95,1,0]);

// 60 Widderon – steht frontal auf gesprengtem Fels, mächtige Schneckenhörner
def(60,({c1,c2,c3})=>{const hf='#3e3028',fc='#6a5446',hc='#cdb48a',wo=OL(c3),st='#9a9088';
 [[16,82,8,6,1],[80,83,9,6,2],[30,87,5,3,3],[68,87,5,3,4]].forEach(([x,y,w,h,s])=>S(pP([x-w,y+h*.6,x-w*.6,y-h*.5,x+w*.1,y-h,x+w,y-h*.2,x+w*.8,y+h*.7]),s%2?st:sh(st,-.12),{d:1.2,lw:1.5}));
 L([10,72,14,66],al('#ffffff',.7),1);L([86,72,83,65],al('#ffffff',.7),1);L([6,78,2,74],al('#ffffff',.6),.9);L([90,78,94,74],al('#ffffff',.6),.9);
 gsh(48,30);
 [30,66].forEach(x=>{S(pT([x,62,x,82],[3.6,3.2]),sh(fc,-.2),{d:1,lw:1.5});S(pC([x-4,81,x+4,81,x+4.4,87,x-4.4,87]),hf,{d:.6,lw:1.3})});
 [39,57].forEach(x=>{S(pT([x,64,x,81],[4.6,4]),fc,{d:1.2,lw:1.6});S(pC([x-5.2,80,x+5.2,80,x+5.8,88,x-5.8,88]),hf,{d:.8,lw:1.4});L([x,81,x,88],OL(hf),.7)});
 const pf=[[48,56,17],[31,54,10.5],[65,54,10.5],[35,66,9.5],[61,66,9.5],[48,41,12],[36,43,9.5],[60,43,9.5],[48,71,10]];
 puffs(pf,48,56,c2,{n:52,d:3.6,sc:mix(c3,c2,.5),ol:wo,cc:c3,ca:.5});
 // Hörner
 [-1,1].forEach(d=>{const p=[];for(let i=0;i<=12;i++){const t=i/12,a=-2.46+t*6.1,r=14.5-10.5*t;p.push(48+d*(17.5+cos(a)*r),44+sin(a)*r)}const w=[5.4,5.2,4.8,4.2,3.4,2.4,1.3];
  S(pT(p,w,40),d<0?sh(hc,-.1):hc,{d:1.8,lw:1.8,post:()=>{const t=tube(p,w,40);g.strokeStyle=al(OL(hc),.5);g.lineWidth=.6;for(let i=2;i<38;i+=2){g.beginPath();g.moveTo(t.L[i][0],t.L[i][1]);g.lineTo(t.R[i][0],t.R[i][1]);g.stroke()}}})});
 // Gesicht
 S(pC([40,33,56,33,58.5,46,54.5,60,48,64,41.5,60,37.5,46]),fc,{d:2.2,in:()=>{S(pC([46,32,50,32,51.5,50,48,58,44.5,50]),'#fff8ec',{lw:0,d:0,e:0,rim:0});soft(48,60,6,4,'#3a2a24',.5)}});
 puffs([[48,33,5.5],[42.5,35,3.6],[53.5,35,3.6]],48,34,c2,{n:18,d:1.2,lw:1.6,ol:wo});
 eye(42.6,45.5,3.1,{ic:'#e0a030',lid:[-.85,-.1],sk:fc,pup:'s'});eye(53.4,45.5,3.1,{ic:'#e0a030',lid:[-.1,-.85],sk:fc,pup:'s'});
 L([39,40.5,45.5,43],'#2a1c16',1.6);L([57,40.5,50.5,43],'#2a1c16',1.6);
 S(pC([44.5,56,51.5,56,50,60,46,60]),'#2a1a1e',{d:0,e:0,lw:.8,rim:0});L([44,62.4,48,61.4,52,62.4],'#2a1a1e',.9);
 soft(38,61,5,3,'#ffffff',.6);soft(58,61,5,3,'#ffffff',.6);
 puffs([[48,69,5.5],[43,68,4],[53,68,4]],48,69,c2,{n:18,d:1.2,lw:1.5,ol:wo})});

// 61 Knospi – Zwiebelchen im Erdhügel, reckt den Keim selig der Sonne entgegen
def(61,({c1,c2,c3})=>{const dk='#2a4a22';
 g.save();const q=g.createLinearGradient(6,4,52,62);q.addColorStop(0,al('#fff6a0',.4));q.addColorStop(1,al('#fff6a0',0));g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.lineTo(24,0);g.lineTo(70,66);g.lineTo(30,80);g.lineTo(0,30);g.closePath();g.fill();g.restore();
 gsh(48,24);
 rot(48,80,-.12,()=>{
  S(pT([0,-41,-2,-50,-7,-57],[2.2,1.7,1.3]),c2,{d:.6,lw:1.4});
  leafS(-7,-57,19,7,-2.55,c2);leafS(-7,-57,15,6.5,-.75,mix(c2,c1,.45));el(g,-7,-57,2.2,2.2,c3,OL(c3));
  S(pC([0,-40,'k',-1,-44,2,-40,10,-30,15,-16,11,-3,0,1,-11,-3,-15,-16,-10,-30]),c1,{d:3,sc:c2,in:()=>{soft(0,-6,10,7,'#e4f8c0',.7);[-8,-3,3,8].forEach(x=>L([x*.25,-40,x*1.2,-22,x*.9,-2],al(c2,.45),.7))}});
  leafS(-13,-16,9,3.2,-2.5,c2);leafS(13,-18,9,3.2,-.75,c2);
  shut(-5.5,-20,3,dk,1.4);shut(5.5,-21,3,dk,1.4);blush(-9,-15,3);blush(9,-16,3);omouth(0,-15,2.6,3.4)});
 S(pC([24,89,28,81,38,77,48,79,58,76,68,80,72,89]),'#7a5438',{d:1.6,lw:1.6,in:()=>{for(let i=0;i<30;i++)el(g,26+R()*44,78+R()*10,.5,.5,al(R()>.5?'#3a2414':'#b08a60',.7))}});
 L([36,79,31,76,29,78],'#c8a070',1.3);L([60,78,66,75,68,77],'#c8a070',1.3);
 for(let i=0;i<4;i++)spark(10+R()*30,10+R()*30,.7+R(),'#fff6c0')});

// 62 Blütana – Blütenkleid, Kranz im Haar, zwei Bienen als Gefolge
def(62,({c1,c2,c3})=>{const bee=(x,y,s,d)=>{g.save();g.translate(x,y);g.scale(d*s,s);dash(9,3,8,PI*.1,PI*.9,al('#ffffff',.7));el(g,1,-3,2.6,1.6,al('#ffffff',.85),'#8a8aa0',-.5);el(g,-1.5,-3.2,2.2,1.4,al('#ffffff',.85),'#8a8aa0',.4);
  S(pE(0,0,3.4,2.5),'#ffd23a',{d:.6,lw:1.1,in:()=>{g.fillStyle='#3a2a20';g.fillRect(-.8,-3,1.3,6);g.fillRect(1.6,-3,1.2,6)}});el(g,-2.2,-.4,.6,.6,'#1a1020');g.restore()};
 gsh(48,24);
 L([70,46,76,42,74,36,80,32],al('#ffd0e4',.85),1.2);L([22,52,16,48,19,42,13,38],al('#ffd0e4',.85),1.2);
 el(g,42,87,4.5,2.4,sh(c1,-.25),OL(c1));el(g,55,87,4.5,2.4,sh(c1,-.25),OL(c1));
 for(let i=0;i<5;i++)pet(48+(i-2)*4.5,64,22,7,PI*.5-(i-2)*.36,sh(c2,-.14));
 for(let i=0;i<4;i++)pet(48+(i-1.5)*4.5,59,16,6.5,PI*.5-(i-1.5)*.46,i%2?c2:mix(c2,'#ffffff',.25));
 leafS(41,59,12,3.8,2.5,c1);S(pT([55,59,62,56,67,50],[1.8,1.5,1.2]),c1,{d:.5,lw:1.3});flower(68,48,2.6,'#ffffff',c3);
 S(pC([38,55,'k',42,63,45,58,'k',48,65,51,58,'k',54,63,58,55,48,52]),sh(c1,-.2),{d:1,lw:1.4});
 S(pE(48,41,13.5,12.5),c1,{d:2.8,in:()=>soft(48,48,9,5,'#fff6c8',.45)});
 [[35.5,38,-.9],[60.5,38,-2.2]].forEach(([x,y,a])=>leafS(x,y,7,2.6,a,sh(c1,-.25)));
 [[36.5,35,c2],[40.5,30.5,'#ffffff'],[46,28.2,'#c8a0ff'],[52,28.6,c2],[57,31.5,'#ffffff'],[60,36,'#ffb060']].forEach(([x,y,c],i)=>flower(x,y,2.7,c,i%2?c2:c3));
 eye(43,43.5,3.5,{ic:'#7a3a8a',m:0,sk:c1});eye(53,43.5,3.5,{ic:'#7a3a8a',m:0,sk:c1});
 blush(39.5,48.5,3);blush(56.5,48.5,3);smile(48,48.5,2.2,'#3a5a2a',1);
 bee(17,28,1,1);bee(82,22,.9,-1)});

// 63 Florabella – tanzt eine Arabesque; hinter ihr spriessen Blumen
def(63,({c1,c2,c3})=>{const dk=sh(c1,-.22),lp=mix(c2,'#ffffff',.35);
 glow(46,48,40,c3,.25);gsh(44,18);
 [[70,86,3,c2],[81,83,2.4,'#ffffff'],[90,86,2,c3]].forEach(([x,y,r,c])=>{L([x,88,x+.5,y+2],'#4fae4a',1);leafS(x,87,4,1.4,-.5,'#4fae4a');flower(x+.5,y,r,c,c==c3?c2:c3)});
 L([62,88,62,84],'#4fae4a',1);leafS(62,84,3.5,1.3,-2.3,'#4fae4a');leafS(62,84,3.5,1.3,-.8,'#4fae4a');
 // Blütenwirbel
 L([74,30,84,44,80,60,66,70],al(c2,.45),1.6);[[76,32,.8],[84,46,1.7],[79,61,2.4],[20,62,-2],[12,46,-1.2],[18,30,-.6]].forEach(([x,y,a],i)=>pet(x,y,5,1.8,a,i%2?lp:c2,{lw:.9}));
 L([26,70,12,56,14,38,26,26],al(c2,.45),1.6);
 // Beine
 S(pT([50,62,63,67,76,62],[2.7,2.2,1.5]),dk,{d:.8,lw:1.5});S(pE(78,61,3.2,1.7,-.35),c2,{d:.5,lw:1.2});
 S(pT([45,62,44.5,74,44,85],[2.7,2.2,1.5]),c1,{d:.8,lw:1.5});S(pC([42,83,46,83,45,89.5,43,89.5]),c2,{d:.5,lw:1.2});
 // Tutu
 [1.9,1.25,2.5,.7,2.95,.25,3.4,-.15].forEach((a,i)=>pet(47.5,58,i<2?11:16,5.2,a,i%2?c2:lp));
 // Oberkörper
 S(pC([43.5,45,52.5,45,51.5,57,44.5,57]),sh(c2,-.1),{d:1.2,lw:1.5,in:()=>L([46,47,48,52,50,47],al('#ffffff',.6),.7)});
 S(pT([45,47,37,40,39,27],[2.1,1.8,1.4]),c1,{d:.6,lw:1.4});leafS(39,27,8,2.8,-1.25,c1);
 S(pT([51,47,61,44,70,37],[2.1,1.8,1.4]),c1,{d:.6,lw:1.4});leafS(70,37,8,2.8,-.55,c1);
 // Blütenkrone + Kopf
 for(let i=0;i<7;i++){const a=-PI*1.08+i/6*PI*1.16;pet(48+cos(a)*7,33.5+sin(a)*7,10,4.2,a,i%2?lp:c2)}
 S(pE(48,35,9.5,9),c1,{d:2.2,in:()=>soft(48,40,7,4,'#fffbe0',.4)});
 el(g,48,25.5,2.6,2.2,c3,OL(c3));
 shut(44,36,2.6,'#2a4a22',1.3,-1);shut(52.5,36,2.6,'#2a4a22',1.3,-1);[[41,36.6,40,38.6],[55.4,36.6,56.4,38.6]].forEach(p=>L(p,'#2a4a22',.8));
 blush(41.5,40,2.6);blush(55,40,2.6);smile(48.2,40.2,2,'#3a5a2a',1);
 for(let i=0;i<8;i++)spark(6+R()*84,8+R()*70,.6+R()*1.2,R()>.5?'#ffffff':c3)});
// Kiemenbüschel
const gill=(x,y,a,l,c)=>{const ex=x+cos(a)*l,ey=y+sin(a)*l;for(let k=1;k<=4;k++){const t=k/4.6,px=x+(ex-x)*t,py=y+(ey-y)*t;[-1,1].forEach(d=>L([px,py,px+cos(a+d*1.1)*l*.28,py+sin(a+d*1.1)*l*.28],mix(c,'#ffffff',.3),1))}S(pT([x,y,(x+ex)/2,(y+ey)/2-1,ex,ey],[2.1,1.7,1]),c,{d:.5,lw:1.2})};
const plus=(x,y,s,c='#b8ffd0')=>{g.save();g.shadowColor=c;g.shadowBlur=4;L([x-s,y,x+s,y],c,s*.5);L([x,y-s,x,y+s],c,s*.5);g.restore()};

// 64 Zündel – dreht sich im Kreis und schnappt nach dem eigenen Flammenschweif
def(64,({c1,c2,c3})=>{const dk=sh(c1,-.25),st=sh(c1,-.4);
 gsh(50,26);dash(50,62,33,PI*.95,PI*1.9,al('#ffffff',.7),1);dash(50,62,27,PI*1.1,PI*1.75,al('#ffffff',.5),.8);
 const tl=[66,77,54,85,38,85,23,77];S(pT(tl,[4.2,3.6,3,2.2]),c1,{d:1.2,in:()=>[[50,82,50,88],[42,82,42,88],[33,80,32,86]].forEach(p=>L(p,st,1.3))});
 fire(20,77,5.5,13,-.35);
 S(pE(73,84,5.5,3),dk,{d:.8,lw:1.4});
 const bd=[36,58,44,46,58,42,70,50,74,64,66,77],bw=[6,8.5,10,10.5,9.5,7];
 S(pT(bd,bw,36),c1,{d:3,in:()=>{const t=tube(bd,bw,12);for(let i=3;i<11;i++){const a=t.L[i],b=t.R[i],m=t.s[i];L([a[0],a[1],(a[0]+m[0])/2,(a[1]+m[1])/2],st,1.5);L([b[0],b[1],(b[0]*2+m[0])/3,(b[1]*2+m[1])/3],st,1.3)}soft(52,58,8,10,c2,.5)}});
 haunch(68,69,7.5,8.5,c1);S(pE(66,85,6,3),c1,{d:.8,lw:1.4,in:()=>soft(62,85,3,2,c2,.9)});
 S(pT([42,62,35,68,28,69],[3.4,3,2.6]),dk,{d:.8,lw:1.5});el(g,27,69,2.8,2.4,c2,OL(c1));
 S(pT([46,64,39,73,31,75],[3.8,3.2,2.8]),c1,{d:1,lw:1.5});el(g,30,75,3,2.5,c2,OL(c1));
 rot(34,49,-.7,()=>beastHead(0,0,12.5,c1,{sn:.2,el:1,ei:'#ffb8a8',ic:'#3a8a50',m:0,er:.28,mz:c2,cheek:.3,cc:c2,
  mo:[-10,5.5,-6,8,-1,5],pat:()=>{[[-2,-11,-1,-7],[2,-12,2,-8],[6,-11,5,-7]].forEach(p=>L(p,st,1.4))}}));
 [[10,60],[14,52],[28,90]].forEach(([x,y])=>spark(x,y,1.4,c3));
 for(let i=0;i<5;i++)el(g,10+R()*18,56+R()*14,.7,.7,'#ffb040')});

// 65 Lohkatz – sitzt schnurrend da, auf dem Rücken tanzen Flämmchen mit Gesicht
def(65,({c1,c2,c3})=>{const dk=sh(c1,-.25),cr='#ffe2a8',st=c2,ink='#4a1a10';
 glow(48,44,36,'#ff9a2a',.3);gsh(48,28);
 const imp=(x,y,w,h,l)=>{fire(x,y,w,h,l);const ox=l*h*.25;el(g,x-w*.32+ox,y-h*.28,.8,1.1,ink);el(g,x+w*.32+ox,y-h*.28,.8,1.1,ink);L([x-w*.25+ox,y-h*.14,x+ox,y-h*.08,x+w*.25+ox,y-h*.14],ink,.6)};
 imp(22,62,6.5,16,-.2);imp(75,60,6.5,17,.2);imp(15,78,4.5,10,-.3);imp(82,78,4.5,10,.3);
 S(pC([36,56,48,52,60,56,67,72,62,86,34,86,29,72]),c1,{d:3,in:()=>{S(pC([40,58,48,56,56,58,57,74,48,81,39,74]),cr,{lw:0,d:0,e:0,rim:0});[[30,66,36,67],[30,72,36,72.5],[66,66,60,67],[66,72,60,72.5]].forEach(p=>L(p,st,1.6))}});
 [43,53].forEach(x=>{S(pT([x,66,x,84],[3.6,3.2]),c1,{d:1,lw:1.5});S(pE(x,86,4.4,2.6),st,{d:.6,lw:1.3})});
 S(pT([64,80,75,87,60,91,40,90,28,86],[4.2,4.2,3.8,3.2,2.4]),c1,{d:1.4,in:()=>[[66,84,68,90],[56,88,56,94],[46,87,46,93],[37,86,36,92]].forEach(p=>L(p,st,1.4))});
 fire(25,86,4.5,10,-.4);
 [-1,1].forEach(d=>{S(pC([48+d*14,35,'k',48+d*16,17,48+d*4,27]),c1,{d:1.4,lw:1.8});S(pC([48+d*12.5,32,'k',48+d*14.5,21.5,48+d*7,28]),'#ffb8a8',{lw:0,d:0,e:0,rim:0})});
 S(pC([48,25,60,29,65,40,'k',69,47,61,49,'k',60,54,48,54,'k',36,54,35,49,'k',27,47,31,40,36,29]),c1,{d:2.6,in:()=>{soft(48,50,11,6,cr,.9);[[44,26,44.5,31],[48,25,48,31],[52,26,51.5,31],[32,40,37,41],[64,40,59,41]].forEach(p=>L(p,st,1.6))}});
 shut(42,41,3.4,ink,1.6);shut(54,41,3.4,ink,1.6);blush(38,46,3);blush(58,46,3);
 S(pC([46.4,44,49.6,44,48,46.2]),'#e86a7a',{d:0,e:0,lw:.7,rim:0});L([44.5,47.6,46.4,49,48,46.6,49.6,49,51.5,47.6],ink,.9);
 [[37,46,26,44],[37,48,26,49.5],[59,46,70,44],[59,48,70,49.5]].forEach(p=>L(p,al('#ffffff',.9),.6));
 [[66,24],[72,18]].forEach(([x,y],i)=>L([x,y,x+3,y-2,x+6,y,x+9,y-2],al('#ffffff',.85-i*.25),1.1));
 for(let i=0;i<6;i++)el(g,14+R()*68,14+R()*30,.7,.7,R()>.5?c3:'#ff8a2a')});

// 66 Infernox – schleicht geduckt; der Leib zerfällt zu Rauch, nur Mähne und Augen glühen
def(66,({c1,c2,c3})=>{const dk=sh(c1,-.35),sm=(x,y,r,a)=>soft(x,y,r,r*.8,sh(c1,-.2),a);
 glow(34,52,28,c2,.32);gsh(40,24);
 [[92,36,6,.3],[86,46,9,.45],[78,54,11,.6],[90,60,7,.35],[84,70,9,.5],[72,68,11,.8],[94,78,5,.25],[70,80,7,.5]].forEach(a=>sm(...a));
 L([72,48,82,38,92,30],al(c1,.55),1.6);L([76,74,86,78,94,74],al(c1,.5),1.4);
 S(pT([42,66,36,76,29,84],[4.6,3.6,3]),dk,{d:1,lw:1.6});paw(27,88,3,dk,{cl:1.8,cc:c3});
 S(pC([34,56,48,49,62,51,73,58,71,69,58,75,44,75,34,68]),c1,{d:3.2,in:()=>{g.save();g.shadowColor=c2;g.shadowBlur=4;[[50,54,54,60,51,66],[60,54,63,60,61,68],[44,58,46,64]].forEach(p=>L(p,c2,1.2));g.restore();soft(72,62,10,12,sh(c1,-.2),.9)}});
 sm(73,60,11,.85);sm(68,72,8,.7);
 S(pT([52,68,49,78,43,85],[5.2,4,3.2]),c1,{d:1.2,lw:1.6});paw(41,88,3.3,c1,{cl:2,cc:c3});
 fire(47,58,6,15,.6);fire(42,50,6.5,18,.4);fire(36,44,6,16,.2);fire(52,64,5,11,.8);
 beastHead(27,58,11.5,c1,{sn:.38,el:1.15,elean:.4,ei:c2,ic:c3,m:2,pup:'s',fang:1,fang2:1,cheek:.35,cc:dk,mz:sh(c1,.12),
  back:()=>{fire(33,48,5.5,15,.05);fire(40,56,5,12,.5)},pat:()=>{g.save();g.shadowColor=c2;g.shadowBlur=4;L([24,48,27,51,25,54],c2,1);g.restore()}});
 soft(20.5,56.5,4,4,c3,.35);soft(27,56.5,4.5,4.5,c3,.35);
 for(let i=0;i<10;i++)el(g,20+R()*60,10+R()*36,.5+R()*.5,.5+R()*.5,R()>.5?c3:c2)});

// 67 Quappel – schwebt frontal im Wasser, Kiemenbüschel paddeln, es gluckst Blasen
def(67,({c1,c2,c3})=>{const dk=sh(c1,-.25),bl='#eaf6ff';
 g.save();g.lineWidth=1.1;el(g,48,84,30,5,al('#ffffff',.18),al('#ffffff',.8));g.lineWidth=.8;el(g,48,84,19,3,0,al('#ffffff',.6));g.restore();
 S(pC([60,62,72,52,80,36,72,20,'k',66,22,70,34,64,48]),mix(c1,'#ffffff',.45),{d:1.2,lw:1.3,in:()=>[[70,50,76,38],[66,46,72,32]].forEach(p=>L(p,al(c1,.6),.6))});
 S(pT([56,62,67,52,72,38,69,24],[6,5,3.4,1.3]),c1,{d:1.6});
 [[29,52,-2.6],[27,58,-3.2],[29,64,2.7]].forEach(([x,y,a])=>gill(x,y,a,13,c2));[[67,52,-.55],[69,58,.05],[67,64,.45]].forEach(([x,y,a])=>gill(x,y,a,13,c2));
 S(pE(38,77,4.4,2.6,.4),dk,{d:.6,lw:1.3});S(pE(58,77,4.4,2.6,-.4),dk,{d:.6,lw:1.3});
 S(pC([48,39,62,43,69,57,63,72,48,78,33,72,27,57,34,43]),c1,{d:3.6,in:()=>{soft(48,71,14,8,bl,.8);[[38,46],[44,43],[56,44],[60,48]].forEach(([x,y])=>el(g,x,y,1.1,.9,al(dk,.6)))}});
 eye(40,56,4.2,{ic:'#2a3a6a',m:0,sk:c1});eye(56,56,4.2,{ic:'#2a3a6a',m:0,sk:c1});blush(35,63,3.2);blush(61,63,3.2);omouth(48,62.5,3.2,4.4);
 bub(46,31,2.6);bub(52,22,3.4);bub(44,12,2);bub(16,34,2.2);bub(84,60,1.8);
 for(let i=0;i<4;i++)L([10+i*3,78-i*2,14+i*3,79-i*2],al('#ffffff',.6),.8)});

// 68 Lurchon – hat gerade verloren: Pflaster am Kopf, weisse Fahne – und strahlt trotzdem
def(68,({c1,c2,c3})=>{const dk=sh(c1,-.25),bl='#eaf6ff';
 gsh(50,28);
 S(pC([60,74,74,78,86,70,90,58,'k',84,60,80,70,70,72]),mix(c2,'#ffffff',.3),{d:1,lw:1.3});
 S(pT([58,77,72,83,84,77,89,64],[6,5.5,4,1.4]),c1,{d:1.6});
 [38,58].forEach(x=>{S(pE(x,86,6.5,3),dk,{d:.8,lw:1.4});[-3,0,3].forEach(k=>L([x+k,84.5,x+k,87.5],OL(c1),.5))});
 S(pC([38,58,58,58,63,74,57,86,39,86,33,74]),c1,{d:2.8,in:()=>{S(pE(48,76,9.5,9.5),bl,{lw:0,d:0,e:0,rim:0});[[36,68],[60,70],[58,64]].forEach(([x,y])=>el(g,x,y,1.3,1.1,c2))}});
 S(pT([38,66,30,62,24,53],[2.9,2.5,2.1]),c1,{d:.8,lw:1.5});el(g,23,51,3.2,3.2,c1,OL(c1));[[-1.6,-2.6],[.6,-3.2],[2.6,-2.2]].forEach(([a,b])=>L([23+a,51+b,23+a*1.5,51+b*1.6],OL(c1),1.6));
 L([73,62,75,30],'#8a6a40',1.5);S(pC([75,30,'k',89,33,84,37,'k',88,42,75,42]),'#ffffff',{d:1,lw:1.2,ol:'#8a8aa0'});
 S(pT([58,66,66,65,72,60],[2.9,2.5,2.1]),c1,{d:.8,lw:1.5});el(g,73,59,3.2,3.2,c1,OL(c1));
 [[27,42,-2.5],[25,47,3.1],[27,52,2.6]].forEach(([x,y,a])=>gill(x,y,a,11,c2));[[69,42,-.65],[71,47,.05],[69,52,.55]].forEach(([x,y,a])=>gill(x,y,a,11,c2));
 S(pC([48,29,64,32,72.5,43,66,56,48,60,30,56,23.5,43,32,32]),c1,{d:3,in:()=>soft(48,55,17,6,bl,.55)});
 rot(58,35,.5,()=>{[[-5.5,-2,11,4],[-2,-5.5,4,11]].forEach(([x,y,w,h])=>{rr(g,x,y,w,h,1.6);g.fillStyle='#f6dcb4';g.fill();g.strokeStyle='#a07a50';g.lineWidth=.6;g.stroke()})});
 spark(66,25,2.2,'#ffffff');L([38,34,41,37],OL(c1),.8);L([40,33,43,36],OL(c1),.8);
 eye(36,44,3.3,{ic:'#2a3a6a',m:0,sk:c1});eye(60,44,3.3,{ic:'#2a3a6a',m:0,sk:c1});
 L([33,50,40,54.5,48,55.6,56,54.5,63,50],'#1a3a6a',1.5);blush(30.5,50.5,3.2);blush(65.5,50.5,3.2)});

// 69 Tidalurch – schreitet voran, und der Fluss folgt ihm auf dem Fuss
def(69,({c1,c2,c3})=>{const dk=sh(c1,-.28),bl='#dff0ff',wa='#8ad0ff',fn=mix(c2,'#ffffff',.25);
 glow(48,54,38,wa,.25);
 S(pT([98,84,82,78,64,86,46,81,28,87],[7,6.5,5.5,4,2]),wa,{d:1.4,lw:1.3,ol:'#3a7ac0',in:()=>{L([94,81,80,76,64,83,46,79],al('#ffffff',.85),1.1);L([90,87,76,82,62,89],al('#ffffff',.5),.8)}});
 [[86,74],[70,80],[92,70]].forEach(([x,y])=>{g.save();g.strokeStyle='#ffffff';g.lineWidth=1.1;g.beginPath();g.arc(x,y,2.6,PI*.2,PI*1.5);g.stroke();g.restore()});
 gsh(42,24);
 S(pT([38,64,34,74,30,83],[4,3.4,3]),dk,{d:1,lw:1.5});S(pE(27,86,5,2.4),dk,{d:.6,lw:1.3});
 S(pT([63,64,70,73,68,83],[4.4,3.6,3]),dk,{d:1,lw:1.5});S(pE(65,86,5,2.4),dk,{d:.6,lw:1.3});
 const tl=[64,58,79,58,90,46,87,30,77,25];
 S(pT(tl,[9,9.5,8.5,6.5,2]),fn,{d:1.4,lw:1.4,in:()=>{const t=tube(tl,[9,9.5,8.5,6.5,2],12);for(let i=1;i<12;i++)L([t.L[i][0],t.L[i][1],t.R[i][0],t.R[i][1]],al(c2,.7),.6)}});
 S(pT(tl,[6.5,5.6,4.4,3,1.2]),c1,{d:1.6});
 S(pC([33,46,'k',39,28,45,40,'k',53,26,57,42,'k',66,32,69,50,50,54]),fn,{d:1.6,lw:1.5,in:()=>[[38,46,39,31],[44,46,45,40],[50,46,53,29],[58,46,57,42],[62,48,66,35]].forEach(p=>L(p,al(c2,.8),.7))});
 S(pC([28,54,40,44,58,44,70,52,70,64,58,70,40,70,30,66]),c1,{d:3.2,in:()=>{S(pC([26,61,40,66,60,66,72,60,66,74,40,75,26,69]),bl,{lw:0,d:0,e:0,rim:0});[[46,50,2.2],[54,54,1.6],[62,52,2],[40,54,1.4]].forEach(([x,y,r])=>el(g,x,y,r,r*.8,al(c3,.75)))}});
 S(pT([43,63,37,72,37,83],[4.8,4,3.4]),c1,{d:1.2,lw:1.6});S(pE(34,86,5.8,2.7),c1,{d:.7,lw:1.4});[-3,0,3].forEach(k=>L([33+k,84.6,32.6+k,87.6],OL(c1),.5));
 S(pT([60,63,66,73,60,83],[5,4.2,3.6]),c1,{d:1.2,lw:1.6});S(pE(57,86,5.8,2.7),c1,{d:.7,lw:1.4});[-3,0,3].forEach(k=>L([56+k,84.6,55.6+k,87.6],OL(c1),.5));
 [[35,41,-1.9],[37,44,-1.35],[38,48,-.8]].forEach(([x,y,a])=>gill(x,y,a,12,c2));
 S(pC([34,38,38.5,48,34,58,22,61,12,57,9.5,50,15,43.5,25,38]),c1,{d:2.6,in:()=>{S(pC([9,53,20,57,34,55,34,62,14,62]),bl,{lw:0,d:0,e:0,rim:0})}});
 eye(22.5,47,3.4,{ic:'#ffd040',m:1,sk:c1});L([11,54,18,57.5,26,56.5,31.5,53],'#123a6a',1.2);el(g,12.5,49.5,.7,.5,'#123a6a');
 plus(77,12,2.8);plus(54,16,2);plus(90,58,1.8);plus(14,28,2.2);
 bub(20,70,1.6);bub(88,20,2)});

// 70 Summsel – runde Hummel unter Strom: das Fell steht ihr zu Berge
def(70,({c1,c2,c3})=>{const ink='#2a2236';
 glow(48,54,32,c3,.3);soft(48,89,15,2.6,'#1a1226',.35);
 [-1,1].forEach(d=>{g.save();g.lineWidth=1;el(g,48+d*23,36,14,7,al('#ffffff',.6),al('#8a8ab0',.9),d*-.5);el(g,48+d*25,45,10,5,al('#ffffff',.4),al('#8a8ab0',.7),d*-.2);g.restore();L([48+d*30,26,48+d*36,30],al('#ffffff',.7),.8);L([48+d*34,50,48+d*39,48],al('#ffffff',.7),.8)});
 S(pC([44,76,'k',48,87,52,76]),'#f0e8d8',{d:.8,lw:1.4});
 const p=[];for(let i=0;i<34;i++){const a=i/34*TAU,r=i%2?19.5:24+R()*3.5;p.push('k',48+cos(a)*r,57+sin(a)*r*.95)}
 S(pC(p),c2,{d:3.2,lw:1.8,ol:ink,in:()=>{S(pC([22,60,48,64,74,60,74,68,48,72,22,68]),c1,{lw:0,d:0,e:0,rim:0});S(pC([28,74,48,78,68,74,64,84,32,84]),c1,{lw:0,d:0,e:0,rim:0});furTex(26,36,70,80,40,'#ffffff',.5,3.5,-1.57)}});
 L([42,38,38,26,31,21],ink,1.5);L([54,38,58,26,65,21],ink,1.5);el(g,31,21,1.8,1.8,c2,ink);el(g,65,21,1.8,1.8,c2,ink);
 bolt([32,20,41,24,48,16,55,23,64,20],c3,1.3);
 eye(40,51,5.2,{ic:'#4a3a7a',m:0,sk:c2});eye(56,51,5.2,{ic:'#4a3a7a',m:0,sk:c2});blush(34,58,3);blush(62,58,3);omouth(48,58,2,2.6);
 L([30,66,24,70,22,66],ink,1.6);L([66,66,72,70,74,66],ink,1.6);
 bolt([10,60,15,64,11,67,16,72],c3,1.2);bolt([84,56,80,61,85,63,81,69],c3,1.2);
 [[14,40],[82,38],[20,82],[78,84]].forEach(([x,y])=>spark(x,y,1.6,c3))});

// 71 Stromkäfer – richtet sich auf und hält sein Horn in die Gewitterwolke
def(71,({c1,c2,c3})=>{const ink='#16162a',st=mix(c1,c3,.45),lg=(p)=>{S(pT(p,[2.4,2,1.5]),ink,{d:.5,lw:1.3});const n=p.length;L([p[n-2],p[n-1],p[n-2]-3,p[n-1]+.6],ink,1.4)};
 puffs([[24,13,8],[34,9,9.5],[45,13,8],[16,17,6],[52,17,5.5],[34,17,8]],34,14,'#6a6a8a',{n:32,d:2.2,ol:'#2a2a44',lw:1.7,cc:'#2a2a44'});
 glow(33,30,12,c3,.5);bolt([35,22,30,28,36,29,32,36],c3,2.2);
 gsh(58,24);
 lg([58,72,66,78,62,87]);lg([66,68,78,76,78,87]);
 rot(60,60,-.55,()=>S(pE(0,0,19,14.5),c2,{d:3.2,ol:ink,in:()=>{L([-19,0,19,0],ink,1.1);bolt([-8,-10,-2,-6,-7,-4,1,2],c3,1.1);bolt([4,4,9,7,5,9,11,12],c3,1);hl(-6,-8,6,2.4,-.2,.5)}}));
 lg([46,56,38,62,32,58]);
 S(pE(44,48,9.5,9),c1,{d:2.2,ol:ink,in:()=>hl(41,43,4,2,-.4,.35)});
 lg([42,50,33,52,27,45]);
 S(pT([33,36,29,28,30,19,35,14],[3,2.5,1.8,.6]),st,{d:1,lw:1.6,ol:ink});S(pC([30,25,'k',24,22,29.5,29]),st,{d:.5,lw:1.3,ol:ink});
 S(pE(35,41,7.4,6.8),c1,{d:1.8,ol:ink});
 eye(31.4,41.5,2.9,{far:1,ic:c2,m:0,sk:c1});eye(37.2,41,3.4,{ic:c2,m:0,sk:c1});smile(33,46,2,'#c8d8ff',.9);
 L([38,35,43,29,47,30],ink,1.1);el(g,47,30,1.3,1.3,c3,ink);
 spark(35,13,3.2,c3);[[22,36],[44,22],[24,48]].forEach(([x,y])=>spark(x,y,1.5,'#ffffff'))},[.95,-2,0]);

// 72 Donnerhorn – rammt mit gesenktem Gabelhorn; der Donner rollt voraus
def(72,({c1,c2,c3})=>{const ink='#12122a',st=mix(c1,c3,.4),lt=sh(c1,.18),lg=(p,w=3)=>{S(pT(p,[w,w*.8,w*.55]),ink,{d:.6,lw:1.4});const n=p.length;claw(p[n-2]-1,p[n-1]-.5,2.6,2.6,st)};
 glow(14,60,20,c3,.4);
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al(c3,.95-i*.28);g.lineWidth=1.8-i*.4;g.beginPath();g.arc(12,60,7+i*5.5,PI*.6,PI*1.4);g.stroke();g.restore()}
 gsh(56,32);L([18,89,30,87,36,90,50,88],'#3a2a20',1);
 lg([46,66,40,74,38,87]);lg([60,68,60,78,56,87]);lg([74,66,82,74,82,87]);
 S(pC([60,50,76,26,94,24,88,46,74,56]),'#dff4ff',{d:1,lw:1.2,ol:'#6a8ab0',sa:.3,in:()=>[[64,48,90,26],[68,50,88,36]].forEach(p=>L(p,al('#6a8ab0',.6),.5))});
 S(pE(68,63,17,10.5,-.08),c1,{d:3,ol:ink,in:()=>{for(let i=0;i<5;i++)L([58+i*6,53,60+i*6,73],al(ink,.5),.7)}});
 S(pC([54,54,66,34,84,34,86,48,72,60]),c2,{d:2.4,ol:ink,in:()=>{bolt([64,50,70,44,67,42,75,38],c3,1.2);hl(70,40,7,2.2,-.6,.45)}});
 for(let i=0;i<4;i++)crys(58+i*6,49-i*3.6,6+i,1.6,-.7,c3,{gl:i==3});
 lg([44,68,36,76,32,87],3.4);lg([56,70,54,80,48,87],3.4);lg([70,70,74,80,70,87],3.4);
 S(pC([36,50,48,45,57,54,55,68,42,73,33,64]),lt,{d:2.6,ol:ink,in:()=>{L([40,52,50,50],al('#ffffff',.3),1);scales(34,54,56,72,4,ink,.25)}});
 S(pT([42,50,30,40,15,43,5,56],[4.2,3.8,3,1]),st,{d:1.4,lw:1.8,ol:ink});S(pC([20,41,'k',16,33,25,40]),st,{d:.6,lw:1.4,ol:ink});
 S(pE(31,64,7.6,6.4),c1,{d:1.8,ol:ink});
 S(pT([27,67,19,70,10,65],[2.6,2.2,.8]),st,{d:.8,lw:1.5,ol:ink});
 eye(31,62.5,3,{ic:c3,m:2,sk:c1,glow:c3,pup:'s'});L([27,58,34,60.5],ink,1.6);
 bolt([6,56,9,59,6,62,11,65],c3,1.3);spark(6,56,3,c3);
 [[90,60,96,60],[90,66,96,67],[88,72,95,74]].forEach(p=>L(p,al('#ffffff',.8),1))});

// 73 Bröckel – kullert kopfüber dahin, die Füsschen strampeln in der Luft
def(73,({c1,c2,c3})=>{const dk=sh(c1,-.24),ink='#2a221c',swirl=(x,y,r)=>{el(g,x,y,r,r,'#fbf9ff',ink);const p=[];for(let i=0;i<=14;i++){const t=i/14,a=t*TAU*1.6;p.push(x+cos(a)*r*.8*t,y+sin(a)*r*.8*t)}L(p,ink,.8)};
 [[78,84,6],[86,80,4.5],[90,86,3.5]].forEach(([x,y,r])=>soft(x,y,r,r*.7,'#f4ead8',.8));
 g.save();g.strokeStyle=al('#ffffff',.75);g.lineWidth=1.1;g.beginPath();g.arc(48,62,29,-PI*.42,PI*.1);g.stroke();g.lineWidth=.8;g.beginPath();g.arc(48,62,34,-PI*.3,0);g.stroke();g.restore();
 gsh(46,22);
 rot(46,64,2.45,()=>{
  S(pE(-9,21,5.5,3.8),dk,{d:.8,lw:1.5});S(pE(9,22,5.5,3.8),dk,{d:.8,lw:1.5});
  L([-19,2,-25,-2],dk,3);L([20,2,26,-3],dk,3);
  S(pC(['k',-19,-5,'k',-9,-20,'k',9,-19,'k',20,-4,'k',16,14,'k',-2,20,'k',-17,12]),c1,{d:3.2,in:()=>{[[-9,-20,-3,-6,-19,-5],[-3,-6,9,-19],[-3,-6,4,6,20,-4],[4,6,-2,20],[4,6,-17,12]].forEach(p=>L(p,al(ink,.3),.7));
   S(pC([-12,-18,-2,-22,10,-19,6,-14,-2,-16,-8,-13]),c2,{lw:0,d:.8,e:0,rim:0});for(let i=0;i<16;i++)el(g,-16+R()*32,-16+R()*32,.5,.5,al(R()>.5?'#ffffff':ink,.5));crys(12,8,6,1.8,.9,c3)}});
  swirl(-6,0,4.2);swirl(6,0,4.2);L([-4,8,-1.5,6.6,1,8.4,3.5,6.8],ink,1.1);blush(-11,5,2.6);blush(11,5,2.6)});
 [[20,36],[30,24],[66,26]].forEach(([x,y],i)=>spark(x,y,2.2-i*.3,'#fff6c0'))});

// 74 Klippox – trägt seine Jahreskristalle der Grösse nach; der jüngste funkelt noch
def(74,({c1,c2,c3})=>{const dk=sh(c1,-.24),lt=sh(c1,.14),ink='#2a221c',lg=(x,c)=>{S(pP([x-5,68,x+5,68,x+6,88,x-6.5,88]),c,{d:1.4,lw:1.6});L([x-2,84,x-2,88],al(ink,.6),.6);L([x+2,84,x+2,88],al(ink,.6),.6)};
 gsh(50,32);lg(36,dk);lg(64,dk);
 S(pC(['k',78,60,'k',90,62,'k',86,70,'k',78,70]),dk,{d:1,lw:1.5});
 crys(41,51,8,2.2,-.22,c3);crys(49,48,12,2.8,-.1,c3);crys(58,47,17,3.4,.04,c3);crys(68,49,23,4.2,.18,c3,{gl:1});
 S(pC(['k',26,62,'k',32,51,'k',50,45,'k',70,47,'k',81,58,'k',79,72,'k',56,77,'k',32,75]),c1,{d:3.2,in:()=>{[[32,51,44,60,26,62],[44,60,50,45],[44,60,62,62,70,47],[62,62,79,72],[62,62,56,77],[44,60,32,75]].forEach(p=>L(p,al(ink,.3),.7));
  S(pC([30,52,50,44,72,47,66,52,52,50,40,55]),c2,{lw:0,d:.8,e:0,rim:0});[[58,64],[61,64],[64,64],[67,64]].forEach(([x,y])=>L([x,y,x-.6,y+7],al('#ffffff',.75),.9));L([56,69.5,69,65.5],al('#ffffff',.75),.9)}});
 crys(34,53,4.5,1.5,-.4,'#e8fbff');spark(33,47,2.6,'#ffffff');
 lg(44,c1);lg(72,c1);
 S(pC(['k',9,60,'k',15,49,'k',28,47,'k',35,56,'k',33,69,'k',18,71]),lt,{d:2.4,in:()=>{[[15,49,22,58,9,60],[22,58,28,47],[22,58,33,69]].forEach(p=>L(p,al(ink,.25),.6))}});
 S(pC(['k',12,53,'k',26,50,'k',27,54,'k',14,56]),dk,{d:.6,lw:1.3});
 eye(20.5,60,3.3,{ic:c3,m:1,sk:lt});L([12,66,18,67.5,25,66],ink,1.1);
 [[40,76],[60,78]].forEach(([x,y])=>{L([x,y,x-1.5,y-4],c2,1.1);L([x+1.5,y,x+2,y-5],c2,1.1);L([x+3,y,x+4.5,y-3.5],c2,1.1)})});

// 75 Gebirgon – schläft seit hundert Jahren; auf seinem Rücken stehen längst Haus und Baum
def(75,({c1,c2,c3})=>{const dk=sh(c1,-.24),lt=sh(c1,.12),ink='#2a221c',gd=sh(c2,-.25);
 gsh(50,42);
 S(pC([12,88,16,62,32,44,52,37,72,45,84,62,88,88]),c1,{d:3.6,in:()=>{[[20,70,34,62,30,88],[34,62,56,66,52,88],[56,66,76,60,74,88],[34,62,40,48],[56,66,60,46]].forEach(p=>L(p,al(ink,.28),.7));
  S(pC([15,64,32,43,52,36,72,44,85,64,76,56,68,62,58,54,48,60,40,53,30,60,22,56]),c2,{lw:0,d:1.6,e:.8,rim:0,sc:gd});for(let i=0;i<14;i++){const x=24+R()*50,y=42+R()*12;L([x,y,x+.6,y-2.6],gd,.7)}}});
 crys(80,60,9,2.4,.6,c3,{gl:1});crys(84,66,6,1.8,.9,c3);
 // Häuschen + Baum + Pfad
 L([44,46,47,52,44,58,48,62],al('#e8d8b0',.9),1.4);
 S(pP([37,36,47,36,47,45,37,45]),'#f4ead8',{d:1,lw:1.3});S(pP([35,37,42,29,49,37]),'#d8563a',{d:.8,lw:1.3});g.fillStyle='#6a4a30';g.fillRect(41,40,2.6,5);g.fillStyle='#8ad0ff';g.fillRect(38.4,38.6,1.8,1.8);
 L([44.8,30,44.8,26],'#6a4a30',1.2);soft(46,23,2.4,2,'#ffffff',.7);soft(48.5,20,3,2.4,'#ffffff',.5);
 L([62,40,62,31],'#6a4a30',1.8);puffs([[62,27,5.5],[57.5,30,4],[66.5,30,4],[62,22.5,4]],62,27,gd,{n:20,d:1.4,lw:1.4});
 // Arme und Kopf, tief schlafend
 S(pC(['k',8,89,'k',10,78,'k',26,73,'k',56,77,'k',60,89]),dk,{d:1.6,lw:1.7,in:()=>{L([26,73,28,89],al(ink,.4),.7);L([44,76,44,89],al(ink,.4),.7)}});
 S(pC(['k',19,76,'k',23,62,'k',38,57,'k',52,63,'k',53,78,'k',39,85,'k',23,83]),lt,{d:2.6,in:()=>{[[23,62,32,70,19,76],[32,70,38,57],[32,70,39,85]].forEach(p=>L(p,al(ink,.22),.6));S(pC([22,63,38,56,53,63,46,62,38,60,30,63]),c2,{lw:0,d:.6,e:0,rim:0})}});
 shut(30,71,3,ink,1.5,-1);shut(43,71,3,ink,1.5,-1);L([34,78,37,79,40,78],ink,1.1);
 g.save();g.lineWidth=.8;el(g,49,77,4.2,4.2,al('#cfeeff',.55),al('#ffffff',.95));el(g,47.6,75.6,1,1,'#ffffff');g.restore();
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.6;g.lineJoin='round';[[10,46,7],[15,34,9],[22,20,12]].forEach(([x,y,s])=>{g.font='bold '+s+'px sans-serif';g.strokeText('Z',x,y);g.fillText('Z',x,y)});g.restore();
 // Vögelchen auf dem Kopf
 S(pE(27,58.5,3,2.4),'#ffb84a',{d:.6,lw:1.1});el(g,25.4,57.8,.5,.5,ink);L([24,58.6,22.4,59],'#d8563a',1)});

// 76 Flöckli – schielt auf die Schneeflocke, die gerade auf seiner Nase landet
def(76,({c1,c2,c3})=>{const wo=OL(c2),fl=(x,y,r,a=1)=>{g.save();g.strokeStyle=al('#ffffff',a);g.shadowColor=c3;g.shadowBlur=3;g.lineWidth=r*.3;g.lineCap='round';for(let i=0;i<3;i++){const t=i*PI/3+.3;g.beginPath();g.moveTo(x-cos(t)*r,y-sin(t)*r);g.lineTo(x+cos(t)*r,y+sin(t)*r);g.stroke()}g.restore()};
 gsh(48,28);
 puffs([[70,77,7.5],[77,71,6],[79,80,5]],74,76,c1,{n:22,d:1.8,ol:wo,sc:c2,cc:c2,ca:.6});
 S(pC([37,60,'k',29,65,34,68,'k',27,76,34,78,36,87,60,87,62,78,'k',69,76,62,68,'k',67,65,59,60,48,56]),c1,{d:3.2,sc:c2,ol:wo,in:()=>{soft(48,76,10,10,'#ffffff',.9);furTex(30,60,66,86,30,c2,.55,3,1.4)}});
 [42,54].forEach(x=>{S(pT([x,68,x,84],[3.6,3.2]),c1,{d:1,lw:1.5,ol:wo,sc:c2});S(pE(x,86.5,5,2.8),c1,{d:.8,lw:1.4,ol:wo,sc:c2});[-1.6,1.6].forEach(k=>L([x+k,85,x+k,88],al(wo,.6),.5))});
 [-1,1].forEach(d=>{S(pE(48+d*14,29,6,7,d*.45),c1,{d:1.6,ol:wo,sc:c2});S(pE(48+d*14,30,3.4,4.4,d*.45),c2,{lw:0,d:0,e:0,rim:0})});
 S(pC([48,25,60,28,66,39,'k',73,45,65,48,'k',65,55,56,54,48,57,40,54,'k',31,55,31,48,'k',23,45,30,39,36,28]),c1,{d:3,sc:c2,ol:wo,in:()=>{soft(48,50,9,6,'#ffffff',.95);furTex(30,28,66,40,14,c2,.5,3,-1.5)}});
 eye(40.5,40,4.8,{ic:'#3ab0e0',m:0,sk:c1,lx:.38,ly:.1});eye(55.5,40,4.8,{ic:'#3ab0e0',m:0,sk:c1,lx:-.38,ly:.1});
 nose(48.4,46.5,2.2,'#3a4a6a');glow(48,43,5,c3,.6);fl(48,43,3.4);
 L([44.5,50,48,51.4,51.5,50],'#3a4a6a',1);S(pC([46.4,51.4,49.6,51.4,49.8,55,48,56.4,46.2,55]),'#f08a9a',{d:.4,e:0,lw:.9,rim:0});
 blush(35,47,3.2);blush(61,47,3.2);
 [[16,20,3],[80,14,3.4],[24,44,2.2],[78,44,2.4],[12,66,2],[86,64,2.2],[64,8,1.8],[34,10,2]].forEach(([x,y,r])=>fl(x,y,r,.9))});

// 77 Eisluchs – pirscht geduckt und lautlos; hinter ihm glitzern Raureif-Spuren
def(77,({c1,c2,c3})=>{const dk=sh(c2,-.2),ink='#22324e',wo=OL(c2),print=(x,y,s)=>{soft(x,y,s*2.6,s*1.3,c3,.55);el(g,x,y,s,s*.6,'#ffffff');[-1,0,1].forEach(k=>el(g,x+k*s*.85-s*.5,y-s*.95,s*.32,s*.26,'#ffffff'))};
 print(84,88,2.6);print(93,84,2);
 gsh(44,32);
 S(pT([76,60,84,56,89,49],[3.6,3.2,2.6]),c1,{d:1,ol:wo,sc:c2});el(g,89.5,48,2.8,2.6,ink);
 S(pT([70,66,77,76,70,84],[5,4,3]),dk,{d:1,lw:1.6,ol:wo});S(pE(67,86,6,2.6),dk,{d:.6,lw:1.3,ol:wo});
 S(pT([36,68,27,73,18,75],[3.8,3.2,2.8]),dk,{d:1,lw:1.6,ol:wo});S(pE(15.5,75.5,3.6,2.6),dk,{d:.6,lw:1.3,ol:wo});
 S(pC([30,62,40,53,52,58,64,51,77,55,81,68,73,78,52,80,36,78,28,72]),c1,{d:3,sc:c2,ol:wo,in:()=>{soft(52,80,18,5,'#ffffff',.9);g.save();g.lineWidth=1;[[46,62],[56,58],[64,62],[72,60],[58,68],[68,70],[44,70]].forEach(([x,y])=>el(g,x,y,2.2,1.8,al(c2,.35),al(dk,.8)));g.restore();furTex(30,54,80,78,24,c2,.4,3,.3)}});
 haunch(70,68,9.5,9.5,c1,{ol:wo});S(pE(71,86.5,7.5,3),c1,{d:.8,lw:1.4,ol:wo,sc:c2});
 S(pT([43,69,41,79,35,85],[4.6,3.8,3.2]),c1,{d:1.2,lw:1.6,ol:wo,sc:c2});paw(33,88.5,3.2,c1,{ol:wo});
 beastHead(22,62,11,c1,{ol:wo,sn:.3,el:1.5,elean:.5,ec:c1,ei:c2,ic:'#3ab0e0',m:2,pup:'s',cheek:.75,cc:c1,mz:'#ffffff',earTuft:1,
  pat:()=>{[[26,52,27,56],[30,52,30,56]].forEach(p=>L(p,al(dk,.9),1.1))}});
 L([32.8,35.6,36,28],ink,1.5);L([9.8,38,7.6,31],ink,1.3);
 [[8,70,2,71],[9,73,3,75.5]].forEach(p=>L(p,al('#ffffff',.8),.6));
 [[52,40],[66,36],[90,66]].forEach(([x,y])=>spark(x,y,1.6,'#ffffff'))});

// 78 Gletschar – thront auf dem Eissockel; sein Atem lässt den Wasserfall erstarren
def(78,({c1,c2,c3})=>{const dk=sh(c2,-.2),ice='#e8fbff',wo=OL(c2),ink='#22324e';
 glow(42,40,36,c3,.25);
 S(pC(['k',0,6,10,5,14,28,11,58,13,89,'k',0,89]),'#a8dcf8',{d:2,lw:1.4,ol:'#4a8ac0',in:()=>{[[3,8,4,88],[7,8,8,60],[10,20,9,88]].forEach(p=>L(p,al('#ffffff',.8),1))}});
 [[5,30,9],[11,46,11],[7,64,8]].forEach(([x,y,h])=>crys(x,y,h,1.8,PI,ice));
 S(pP([22,89,30,78,76,78,84,89]),'#b8e4f8',{d:1.6,lw:1.6,ol:'#4a8ac0',in:()=>{L([30,80,76,80],al('#ffffff',.8),1);[[40,80,36,89],[58,80,60,89],[68,80,74,89]].forEach(p=>L(p,al('#4a8ac0',.5),.6))}});
 S(pT([70,72,84,74,90,62,86,50],[4.6,4.2,3.4,2]),c1,{d:1.4,ol:wo,sc:c2});crys(86,51,11,2.8,-.2,c3,{gl:1});
 S(pT([41,56,39,68,39,76],[4.6,4,3.6]),dk,{d:1,lw:1.6,ol:wo});S(pE(37,77,5,2.4),dk,{d:.6,lw:1.3,ol:wo});
 S(pC([40,44,54,42,66,52,72,68,66,78,42,78,37,62]),c1,{d:3.4,sc:c2,ol:wo,in:()=>{soft(46,72,8,10,'#ffffff',.9);g.save();g.lineWidth=1;[[56,52],[62,60],[54,62],[64,70]].forEach(([x,y])=>el(g,x,y,2.4,2,al(c2,.35),al(dk,.8)));g.restore()}});
 for(let i=0;i<4;i++)crys(58+i*4,46+i*6,9+i*1.6,2.3,.7+i*.15,c3,{gl:i==1});
 haunch(62,68,10,10,c1,{ol:wo});S(pE(58,77,9,3),c1,{d:.8,lw:1.4,ol:wo,sc:c2});
 S(pT([48,58,47,70,47,76],[5,4.4,4]),c1,{d:1.2,lw:1.6,ol:wo,sc:c2});S(pE(45,77,5.6,2.6),c1,{d:.6,lw:1.3,ol:wo});for(let k=0;k<3;k++)claw(40.5+k*2.4,78,1.8,1.8,ice);
 S(pC([30,36,44,34,53,42,53,54,'k',47,63,45,54,'k',39,63,37,54,'k',28,59,28,48]),c2,{d:2,ol:wo,in:()=>furTex(28,34,54,62,26,'#ffffff',.6,4,1.4)});
 beastHead(28,34,12,c1,{ol:wo,sn:.5,el:.95,elean:.3,ec:c1,ei:c2,ic:'#3ab0e0',m:2,pup:'s',cheek:.6,cc:c1,mz:'#ffffff',earTuft:1,
  back:()=>{crys(27,24,10,2.1,-.3,c3);crys(32,22,14,2.6,-.02,ice,{gl:1});crys(37,24,10,2.1,.3,c3)}});
 fang(14.5,39.5,9,1.7,.12);fang(20,40.5,10,1.9,.04);
 [[7,42,6,.8],[2,46,5,.6],[10,48,4,.5]].forEach(([x,y,r,a])=>soft(x,y,r,r*.6,'#ffffff',a));L([13,43,6,45],al('#ffffff',.8),.8);L([13,46,7,49],al('#ffffff',.7),.7);
 [[16,28],[20,54],[76,34],[90,30]].forEach(([x,y])=>spark(x,y,1.6,'#ffffff'))},[.96,2,0]);

// 79 Piepsi – hockt als lebende Wetterfahne auf dem Pfeil und meldet den Wind
def(79,({c1,c2,c3})=>{const ink='#2a3a5a',fe='#6a6a78',rd='#d8563a';
 L([48,92,48,68],fe,2.4);L([20,76,76,76],fe,1.8);S(pP([18,76,28,70.5,28,81.5]),rd,{d:.8,lw:1.3});S(pP([72,76,82,69,79,76,82,83]),rd,{d:.8,lw:1.3});el(g,48,69,2.6,2.6,'#e8c040',OL('#e8c040'));
 [[66,26,80,23,85,29,79,32],[70,40,86,38,90,43],[10,34,22,31,27,36]].forEach(p=>L(p,al('#ffffff',.85),1.2));
 [0,1,2].forEach(i=>feather(60,58,13,3,-.25+i*.3,i%2?c1:c2));
 [0,1,2].forEach(i=>feather(49,38,9+i,2.4,-1.1+i*.4,c2,{lw:1}));
 L([44,62,43,67,40,68],c3,1.6);L([52,62,53,67,56,68],c3,1.6);
 flip(48,()=>S(pC([35,49,25,43,'k',18,45,24,49,'k',19,53,28,55,35,57]),c2,{d:1.2,lw:1.5}));
 S(pE(48,50,15.5,14.5),c1,{d:3.2,sc:c2,in:()=>{soft(48,58,10,7,'#ffffff',.9);for(let i=0;i<10;i++)el(g,36+R()*24,38+R()*10,.7,.6,al(c2,.8))}});
 S(pC([35,49,25,43,'k',18,45,24,49,'k',19,53,28,55,35,57]),c2,{d:1.2,lw:1.5});
 eye(41.5,46.5,4.2,{ic:'#3a2a20',m:0,sk:c1});eye(54.5,46.5,4.2,{ic:'#3a2a20',m:0,sk:c1});blush(36.5,53,2.8);blush(59.5,53,2.8);
 S(pC([44.6,52.6,48,50,51.4,52.6,48,54]),c3,{d:.5,lw:1.2});S(pC([45.2,54,50.8,54,48,60]),'#7a2a30',{d:0,e:0,lw:1.1,rim:0,in:()=>el(g,48,58.4,1.6,1.2,'#f08a9a')});
 note(24,22,2.2,'#ffffff');note(34,12,1.8,c3);note(14,50,1.6,'#ffffff')});

// 80 Schwingel – Sturzflug kopfüber, und ihm ist längst schwindelig
def(80,({c1,c2,c3})=>{const ink='#1a2a4a',cr='#f2f4ff',swirl=(x,y,r)=>{el(g,x,y,r,r,'#fbf9ff',ink);const p=[];for(let i=0;i<=14;i++){const t=i/14,a=t*TAU*1.6;p.push(x+cos(a)*r*.8*t,y+sin(a)*r*.8*t)}L(p,ink,.8)};
 [[58,4,66,22],[70,8,76,24],[48,2,54,14],[82,20,85,32],[66,30,70,40]].forEach(p=>L(p,al('#ffffff',.8),1.1));
 soft(30,89,11,2.2,'#1a1226',.3);
 rot(48,48,-.95,()=>{
  [0,1,2].forEach(i=>feather(17,-3+i*3,17,3.2,-.18+i*.18,i%2?c1:c2));
  S(pC([2,-6,24,-25,'k',33,-28,28,-19,'k',35,-18,25,-11,'k',30,-8,14,-3]),c2,{d:1.6,lw:1.6,in:()=>[[8,-8,28,-24],[12,-6,30,-16]].forEach(p=>L(p,al(ink,.4),.6))});
  S(pC([-18,0,-8,-9.5,8,-9.5,20,-3.5,20,3.5,8,9.5,-8,9.5]),c1,{d:2.8,sc:c2,in:()=>S(pC([-20,3,-6,2,10,4,20,3,10,11,-10,11]),cr,{lw:0,d:0,e:0,rim:0})});
  L([6,8,14,12,18,11],c3,1.5);L([10,9,18,14,22,13],c3,1.5);
  S(pC([2,4,24,16,'k',35,17,28,10,'k',36,7,24,4,'k',28,0,12,-2]),sh(c2,.1),{d:1.6,lw:1.6,in:()=>[[8,4,30,14],[12,2,30,6]].forEach(p=>L(p,al(ink,.4),.6))});
  [0,1].forEach(i=>feather(-14,-7,9,2.2,-.5+i*.4,c2,{lw:1}));
  S(pE(-18,-1,9.5,9),c1,{d:2.2,sc:c2});
  S(pC([-25,-5,'k',-37,-1,-25,2.5]),c3,{d:.6,lw:1.3});L([-26,-1,-35,-1],OL(c3),.6);
  swirl(-21.5,-3,3.5);swirl(-13.5,-3.4,3.9);blush(-18,4,2.6)});
 [[20,56,0],[26,76,1],[48,74,2],[14,68,1]].forEach(([x,y,i])=>spark(x,y,2.4-i*.4,i%2?'#fff6a0':'#ffffff'));dash(36,64,17,0,TAU,al('#ffffff',.6),.8)});

// 81 Orkanis – ein Schlag der riesigen Schwingen, und die Wolken stieben davon
def(81,({c1,c2,c3})=>{const ink='#14244a',cr='#f2f4ff';
 glow(48,36,34,c3,.6);for(let i=0;i<10;i++){const a=-PI+i/9*PI;L([48+cos(a)*24,36+sin(a)*24,48+cos(a)*(31+(i%2)*4),36+sin(a)*(31+(i%2)*4)],al(c3,.8),1.1)}
 [-1,1].forEach(d=>{puffs([[48+d*40,74,6],[48+d*46,78,5],[48+d*34,78,4.5]],48+d*40,76,'#ffffff',{n:20,d:1.4,lw:1.3,ol:'#8aa0c8',cc:'#8aa0c8'});L([48+d*26,74,48+d*31,75],al('#ffffff',.8),1);L([48+d*24,80,48+d*30,81],al('#ffffff',.8),1)});
 fwing(40,46,-2.72,35,25,sh(c1,-.1),c2,9,{side:-1,fan:1.3,tilt:.2,ol:ink,cc:c1});
 fwing(56,46,-.42,35,25,c1,c2,9,{side:1,fan:1.3,tilt:.2,ol:ink,cc:c1});
 for(let i=0;i<5;i++)feather(48+(i-2)*1.5,68,20-abs(i-2)*3,3.6,PI/2-(i-2)*.24,i%2?c1:c2,{ol:ink});
 [44,52].forEach(x=>{L([x,70,x,79],c3,2);[-2.4,0,2.4].forEach(k=>L([x,79,x+k,82.5],c3,1.3))});
 S(pC([48,33,58.5,42,58.5,62,48,73,37.5,62,37.5,42]),c1,{d:3,ol:ink,in:()=>{S(pC([42,46,48,44,54,46,55,62,48,71,41,62]),cr,{lw:0,d:0,e:0,rim:0});[52,58,64].forEach(y=>L([43.5,y,48,y+2.4,52.5,y],al(c2,.8),1))}});
 birdHead(46.5,31,9.5,c1,{ol:ink,m:2,ic:c3,bl:.8,back:()=>[0,1,2].forEach(i=>feather(51,25,12+i*2,2.6,-1.15+i*.38,i%2?c1:c2,{ol:ink})),
  mask:()=>S(pC([36,27,46,26,56,30,54,34,44,32,36,31]),c2,{lw:0,d:0,e:0,rim:0})});
 [[14,14,24,12,27,17],[70,12,82,10,86,15]].forEach(p=>L(p,al('#ffffff',.85),1.2))},[.8,0,-3]);

// 82 Schemchen – lugt halb aus seiner Schattenpfütze und kichert hinter vorgehaltenen Händen
def(82,({c1,c2,c3})=>{const ink='#1a1230',lt=sh(c1,.18);
 S(pE(48,80,31,7.5),c2,{d:1.4,ol:ink,in:()=>soft(48,79,24,4.5,'#0a0618',.7)});
 [[20,74,16,66,20,60],[76,74,81,68,78,62]].forEach(p=>L(p,al(c2,.8),1.6));
 S(pC([46,44,'k',49,31,57,35,53,38,54,45]),c1,{d:1.2,sc:c2,ol:ink});
 S(pC([32,81,32,60,38,47,48,42,58,47,64,60,64,81]),c1,{d:3.2,sc:c2,ol:ink,in:()=>{soft(48,60,10,10,lt,.5);soft(48,84,22,12,c2,.95)}});
 S(pC([18,80,32,77,48,79,64,77,78,80,64,87,32,87]),c2,{d:1,lw:1.6,ol:ink,in:()=>soft(48,85,20,3,'#0a0618',.6)});
 shut(41,54,3.8,ink,1.7);eye(55.5,53.5,4.2,{ic:c3,m:0,sk:c1,glow:c3});blush(36.5,59,3);blush(60,59,3);
 S(pE(43,65,5.6,4.2,.35),lt,{d:1,lw:1.5,ol:ink});S(pE(53,65.5,5.6,4.2,-.35),lt,{d:1,lw:1.5,ol:ink});[-1.5,1.5].forEach(k=>{L([43+k,62.5,43.4+k,66],al(ink,.6),.5);L([53+k,63,52.6+k,66.5],al(ink,.6),.5)});
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.4;g.lineJoin='round';[['hi',70,44,8,-.2],['hi',78,33,6.5,-.1],['hi',16,42,6.5,.2]].forEach(([t,x,y,s,a])=>{g.save();g.translate(x,y);g.rotate(a);g.font='bold '+s+'px sans-serif';g.strokeText(t,0,0);g.fillText(t,0,0);g.restore()});g.restore();
 [[26,30],[70,22]].forEach(([x,y])=>spark(x,y,1.6,c3))});

// 83 Dunkelwicht – hält die erbeutete Socke hoch: „Pssst!“ Auf der Leine fehlt nur eine
def(83,({c1,c2,c3})=>{const ink='#140e2a',lt=sh(c1,.16),sock=(x,y,s,a,c)=>rot(x,y,a,()=>{g.save();g.scale(s,s);S(pC(['k',-4,-12,'k',4,-12,4,2,10,6,9,12,-2,11,-4,4]),'#ffffff',{d:1,lw:1.3,ol:'#5a5a78',in:()=>{g.fillStyle=c;g.fillRect(-6,-9,12,2.4);g.fillRect(-6,-4.4,12,2.4);el(g,7,10,4,3,c)}});g.restore()});
 glow(46,48,30,c3,.2);soft(46,89,14,2.6,'#1a1226',.35);
 L([0,66,14,71,30,70],'#c8b8a0',.9);sock(8,76,.55,0,'#5ab0e8');g.fillStyle='#b08a5a';g.fillRect(7,67.5,1.8,4);g.fillRect(21,69,1.8,4);
 S(pC([33,35,'k',28,19,42,28]),c1,{d:1.2,sc:c2,ol:ink});S(pC([53,27,'k',64,17,62,35]),c1,{d:1.2,sc:c2,ol:ink});
 S(pC([30,44,36,30,50,26,62,32,66,46,62,60,66,70,'k',75,81,62,79,'k',58,87,50,79,'k',42,85,38,75,30,60]),c1,{d:3.2,sc:c2,ol:ink,in:()=>{soft(48,62,9,9,lt,.5);[66,72].forEach(y=>L([40,y,48,y+2,58,y],al(c2,.6),1.4))}});
 S(pT([62,46,71,43,77,37],[3.2,2.7,2.3]),c1,{d:.8,lw:1.5,ol:ink,sc:c2});
 sock(80,27,.95,.25,c3);[[76,36],[79,37.4],[81.6,36.4]].forEach(([x,y])=>el(g,x,y,1.5,1.5,lt,ink));
 S(pT([33,54,38,58,44,54],[3.2,2.7,2.2]),c1,{d:.8,lw:1.5,ol:ink,sc:c2});S(pT([44,54,45,47],[1.5,1.2]),lt,{d:.4,lw:1.3,ol:ink});
 eye(40,41,4.2,{ic:c3,lid:[-.75,-.35],sk:c1,lx:.4,glow:c3});eye(54,40.5,4.4,{ic:c3,lid:[-.35,-.75],sk:c1,lx:.4,glow:c3});
 L([47,49,52,51.5,58,48],ink,1.3);fang(55,50,2.2,.9,-.2);blush(60,47,2.6);
 [[86,12],[90,40],[66,14]].forEach(([x,y])=>spark(x,y,1.7,'#ffffff'))});

// 84 Nachtmahr – reitet auf einem Albtraum-Ross aus Rauch
def(84,({c1,c2,c3})=>{const ink='#07040f',pf=['#3a1260','#8a2a8a','#ff4a8a','#ff9ac0','#ffe6f2'],gw=p=>{g.save();g.shadowColor=c3;g.shadowBlur=5;L(p,c3,1.1);g.restore()};
 glow(48,50,42,c3,.16);soft(50,90,30,3,'#07040f',.4);
 S(pT([80,72,90,66,95,52],[5.5,3.6,1]),c2,{d:1.4,ol:ink});S(pT([78,76,90,80,96,74],[4.4,3,.8]),c2,{d:1.2,ol:ink});
 S(pT([40,78,36,86,29,91],[4.4,2.8,.8]),c2,{d:1,ol:ink});S(pT([64,78,64,86,59,92],[4.4,2.8,.8]),c2,{d:1,ol:ink});
 S(pT([50,80,48,87,43,91],[3.6,2.4,.7]),sh(c2,-.3),{d:.8,ol:ink});
 S(pC([62,30,80,25,93,35,'k',85,38,91,48,'k',81,46,83,56,66,53]),sh(c1,-.35),{d:1.6,ol:ink});
 puffs([[54,70,14],[37,70,10],[70,70,10.5],[45,62,9],[63,62,9],[80,74,6.5]],55,70,c2,{n:40,d:2.8,ol:ink,cc:c1,ca:.6,in:()=>{for(let i=0;i<14;i++)el(g,30+R()*52,60+R()*22,.4,.4,al('#ffffff',.6))}});
 [[30,62,5,12,.5],[26,54,5,12,.4],[22,46,4.5,11,.3]].forEach(([x,y,w,h,l])=>fire(x,y,w,h,l,{pal:pf,gl:0}));
 S(pT([36,68,27,56,21,45],[8,6.5,5.4]),c2,{d:1.8,ol:ink});
 S(pC([20,36,'k',21,27,26,36]),c2,{d:.6,lw:1.4,ol:ink});
 S(pC([25,36,29,45,22,53,10,61,4.5,59,4.5,52,11,44,16,36]),c2,{d:2,ol:ink,in:()=>soft(8,57,5,4,c1,.6)});
 eye(17,46,2.7,{solid:1,ic:c3,glow:c3,lid:[-.2,-.8],sk:c2});el(g,6.5,55.5,.8,.6,c3);fire(4,54,2,6,-.6,{pal:pf,gl:0});
 S(pC([44,57,42,38,48,24,58,21,66,29,68,46,66,58,56,63]),c1,{d:3,sc:c2,ol:ink,in:()=>{soft(54,40,9,9,sh(c1,.2),.5);soft(56,62,12,6,c2,.9)}});
 S(pC([46,27,'k',42,16,51,23]),c1,{d:.8,sc:c2,lw:1.5,ol:ink});S(pC([59,22,'k',66,13,65,28]),c1,{d:.8,sc:c2,lw:1.5,ol:ink});
 eye(50,36,3.7,{solid:1,ic:c3,glow:c3,lid:[-.85,-.15],sk:c1});eye(60,35.5,3.9,{solid:1,ic:c3,glow:c3,lid:[-.15,-.85],sk:c1});
 S(pC(['k',47,44,'k',50,46.5,'k',52.5,44.4,'k',55,47,'k',57.5,44.4,'k',60,46.5,'k',63,44,'k',60,50,'k',55,51.5,'k',50,50]),'#ffffff',{d:0,e:0,lw:1.2,ol:ink,rim:0});
 S(pT([47,49,40,53,34,55],[3.2,2.7,2.3]),c1,{d:.8,lw:1.5,ol:ink,sc:c2});gw([34,55,25,51,13,56]);
 for(let i=0;i<9;i++)spark(6+R()*84,4+R()*40,.5+R()*.9,R()>.5?c3:'#c8b8ff')});

// 85 Kitzel – liegt scheu im hohen Gras; seine Flecken glimmen im Mondlicht
def(85,({c1,c2,c3})=>{const dk=sh(c1,-.22),ink='#4a2e1a',hf='#5a4638',gr='#6aae52',ear=(x,y,a,c)=>S(pC(tr([0,-2.6,8,-5,16,0,8,5,0,2.6],x,y,a)),c,{d:1.2,lw:1.6,in:()=>S(pC(tr([2,-1.4,8,-2.8,13,0,8,2.8,2,1.4],x,y,a)),'#f4b8b0',{lw:0,d:0,e:0,rim:0})});
 g.save();g.shadowColor='#fff6c0';g.shadowBlur=8;F(pC([72,5,'k',82,9,84,20,78,28,'k',70,30,76,24,77,15]),'#fffbe0');g.restore();
 glow(50,62,34,c3,.22);gsh(52,30);
 [[80,88,70,2.2],[86,88,76,1.6]].forEach(([x,y,t,w])=>S(pC([x-w,y,'k',x+1,t,x+w,y]),sh(gr,-.2),{d:.5,lw:1.1}));
 puffs([[80,68,4],[83,65,3]],81,67,c2,{n:14,d:.8,lw:1.4,ol:OL(c1)});
 S(pC([30,70,42,60,60,60,74,66,79,78,70,87,40,87,28,80]),c1,{d:3,in:()=>{soft(50,86,18,5,c2,.9);g.save();g.shadowColor=c3;g.shadowBlur=5;[[46,66,2.2],[54,64,1.8],[62,67,2.2],[70,72,1.8],[56,72,1.6],[66,78,1.4],[44,73,1.5]].forEach(([x,y,r])=>el(g,x,y,r,r*.85,'#fffbe0'));g.restore()}});
 S(pC([58,76,70,73,78,81,71,88,58,87]),c1,{d:1.4,lw:1.5});S(pE(60,87,4,2),hf,{d:.4,lw:1.1});
 S(pT([42,79,33,84,25,84],[3.6,3,2.4]),c1,{d:1,lw:1.5});S(pE(23,84.5,3,2),hf,{d:.4,lw:1.1});
 S(pT([38,68,33,57,31,48],[6.4,5.2,4.6]),c1,{d:1.6,in:()=>soft(30,60,4,8,c2,.7)});
 ear(23,37,-2.45,dk);
 S(pC([30,32,38,36,40,45,34,53,24,57,16,55,13.5,49,18,42,22,34]),c1,{d:2.4,in:()=>{soft(17,52,6,5,c2,.9);[[30,35],[34,39]].forEach(([x,y])=>el(g,x,y,1,.9,'#fffbe0'))}});
 ear(35,35,-.85,c1);
 eye(19.5,44.5,3,{far:1,ic:'#5a3a20',m:0,sk:c1,ly:-.15});eye(28.5,43.5,4.6,{ic:'#5a3a20',m:0,sk:c1,ly:-.15});
 el(g,14.2,49.6,1.7,1.3,'#2a1a1e');L([15,53.4,18,54.4],ink,.8);blush(27,51,3.4);
 [[8,88,62,2.4],[14,88,54,2.6],[20,88,66,2.2],[26,88,72,2],[4,88,72,2]].forEach(([x,y,t,w])=>S(pC([x-w,y,'k',x+1.5,t,x+w,y]),gr,{d:.6,lw:1.2}));
 [[60,40],[44,30],[88,50],[10,36]].forEach(([x,y])=>{glow(x,y,3,c3,.7);el(g,x,y,.8,.8,'#ffffff')})});

// 86 Lichthirsch – reckt das Geweih ins erste Morgenlicht, bis es golden glüht
def(86,({c1,c2,c3})=>{const dk=sh(c1,-.22),ink='#4a2e1a',hf='#5a4638',an='#fff4d0',br=(p,w,c=an)=>{g.save();g.shadowColor=c3;g.shadowBlur=6;L(p,c,w);g.restore()};
 glow(14,76,32,'#ffd880',.6);g.save();g.beginPath();g.rect(0,0,96,85);g.clip();S(pE(12,85,15,15),'#ffe9a0',{d:1.6,lw:1.2,ol:'#e0a020',in:()=>soft(12,88,14,8,'#ffb060',.8)});g.restore();
 L([0,85.5,96,85.5],al('#fff0c0',.6),1);
 g.save();const q=g.createLinearGradient(12,76,46,6);q.addColorStop(0,al('#fff4b0',.5));q.addColorStop(1,al('#fff4b0',0));g.fillStyle=q;g.beginPath();g.moveTo(8,74);g.lineTo(30,0);g.lineTo(62,0);g.lineTo(20,80);g.closePath();g.fill();g.restore();
 gsh(56,26);
 hoofLeg([68,62,73,74,70,84],dk,hf,2.4);hoofLeg([45,62,38,67,41,76],dk,hf,2.2);
 puffs([[78,54,3.4],[80,51,2.6]],79,53,c2,{n:14,d:.8,lw:1.4,ol:OL(c1)});
 S(pC([40,52,54,49,68,51,77,57,75,68,60,71,46,70,38,64]),c1,{d:2.8,in:()=>{soft(56,71,16,4,c2,.9);[[56,55],[63,57],[70,58],[60,61],[67,63]].forEach(([x,y])=>el(g,x,y,1.4,1.2,al(c2,.9)))}});
 hoofLeg([70,64,77,74,74,84],c1,hf,2.7);hoofLeg([47,64,47,75,46,84],c1,hf,2.6);
 S(pT([45,57,39,43,37,30],[7.4,5.6,4.4]),c1,{d:1.8,in:()=>{soft(38,52,5,10,c2,.8);furTex(34,44,44,62,10,'#ffffff',.5,3,1.5)}});
 br([35,21,35,10,40,2],1.9,sh(an,-.15));br([35.5,12,30,6],1.5,sh(an,-.15));
 rot(35,24,.5,()=>{S(pC(tr([0,-2,6,-3.6,12,0,6,3.6,0,2],5,-4,-.5)),dk,{d:.8,lw:1.4});
  S(pC([6,-5,8.5,3,2,7.5,-8,6.5,-14.5,3.4,-14.5,-1,-8,-4.2,0,-7]),c1,{d:1.8,in:()=>soft(-12,3,5,3.4,c2,.9)});
  eye(-2,-1,2.7,{ic:'#5a3a20',m:1,sk:c1});el(g,-14.4,.6,1.5,1.2,'#2a1a1e');L([-13,4.4,-9,5],ink,.7)});
 br([38,20,43,10,52,4],2.3);br([43.5,11,38.5,4],1.8);br([47.5,7,48,0],1.8);br([40.6,15.5,48,13],1.6);
 [[52,4],[48,0],[38.5,4],[40,2]].forEach(([x,y])=>spark(x,y,2.6,'#fffbe0'));
 [[66,30],[78,40],[24,44]].forEach(([x,y])=>spark(x,y,1.4,c3))},[.9,2,0]);

// 87 Solcervus – trägt die Sonne im Geweih über den Gipfel
def(87,({c1,c2,c3})=>{const dk=sh(c1,-.22),ink='#4a2e1a',hf='#e8b84a',an='#fff6d8',br=(p,w)=>{g.save();g.shadowColor=c3;g.shadowBlur=6;L(p,an,w);g.restore()};
 S(pC(['k',6,90,'k',28,78,'k',48,74,'k',68,78,'k',90,90]),'#8a8aa4',{d:2,lw:1.6,in:()=>{S(pC(['k',28,78,'k',48,74,'k',68,78,60,80,52,78,44,81,36,79]),'#ffffff',{lw:0,d:0,e:0,rim:0});[[28,78,22,90],[68,78,74,90],[48,76,46,90]].forEach(p=>L(p,al('#3a3a54',.4),.7))}});
 glow(48,20,30,c3,.75);for(let i=0;i<14;i++){const a=i/14*TAU;L([48+cos(a)*14,20+sin(a)*14,48+cos(a)*(19+(i%2)*4),20+sin(a)*(19+(i%2)*4)],al(c3,.9),1.2)}
 S(pE(48,20,11.5,11.5),'#fff0a0',{d:1.6,lw:1.4,ol:'#e0a020',in:()=>soft(45,17,8,8,'#ffffff',.8)});
 [-1,1].forEach(d=>{const X=x=>48+d*x;br([X(5),37,X(16),33,X(22),20,X(17),6],2.6);br([X(18),30,X(28),29],2);br([X(21.5),21,X(31),15],2);br([X(19.5),11,X(26),3],1.8);
  [[28,29,0],[31,15,-.5],[26,3,-1],[17,6,-1.6]].forEach(([x,y,a])=>{g.save();g.shadowColor=c3;g.shadowBlur=5;leafS(X(x),y,7,2.6,d>0?a:PI-a,'#fff08a',{lw:.9});g.restore()})});
 [33,63].forEach(x=>{S(pT([x,60,x,80],[2.8,2.5]),dk,{d:.8,lw:1.4});S(pC([x-3,79,x+3,79,x+3.4,84,x-3.4,84]),hf,{d:.5,lw:1.2})});
 [41,55].forEach(x=>{S(pT([x,64,x,81],[3.4,3]),c1,{d:1,lw:1.5});S(pC([x-3.6,80,x+3.6,80,x+4,86,x-4,86]),hf,{d:.6,lw:1.3})});
 S(pC([35,52,48,47,61,52,64,65,55,74,41,74,32,65]),c1,{d:3,in:()=>{S(pC([40,54,48,51,56,54,'k',54,62,51,58,'k',48,66,45,58,'k',42,62]),c2,{lw:0,d:0,e:0,rim:0});furTex(40,52,56,64,12,'#ffffff',.5,3,1.57)}});
 [-1,1].forEach(d=>S(pC(tr([0,-2.2,6,-3.8,12,0,6,3.8,0,2.2],48+d*6,40,d>0?-.25:PI+.25)),d<0?dk:c1,{d:.8,lw:1.4}));
 S(pC([42,35,54,35,56.5,47,52.5,57.5,48,60,43.5,57.5,39.5,47]),c1,{d:2.2,in:()=>{S(pC([46.4,34,49.6,34,50.6,48,48,54,45.4,48]),c2,{lw:0,d:0,e:0,rim:0});soft(48,58,5,3,c2,.9)}});
 eye(43.4,45.5,2.9,{ic:'#e0a818',m:1,sk:c1});eye(52.6,45.5,2.9,{ic:'#e0a818',m:1,sk:c1});
 S(pC([45.4,55,50.6,55,49.4,58.4,46.6,58.4]),'#2a1a1e',{d:0,e:0,lw:.7,rim:0});
 [[12,40,.4],[84,46,2.4],[76,64,1],[18,62,2]].forEach(([x,y,a])=>{g.save();g.shadowColor=c3;g.shadowBlur=4;leafS(x,y,5,1.8,a,'#fff08a',{lw:.8});g.restore()});
 for(let i=0;i<8;i++)spark(6+R()*84,30+R()*40,.6+R(),'#fffbe0')},[.88,0,0]);

// 88 Schleimi – kriecht wie ein Schneck voran und zieht eine leuchtende Spur
def(88,({c1,c2,c3})=>{const ink='#2a1040',lt=sh(c1,.22),tr2=[98,84,86,77,76,86,64,81,54,86];
 g.save();g.shadowColor=c3;g.shadowBlur=9;L(tr2,c3,5.5);g.restore();L(tr2,'#f6ffc0',1.6);[[90,88,1.6],[70,89,1.3],[80,82,1]].forEach(([x,y,r])=>{glow(x,y,r*2.4,c3,.7);el(g,x,y,r,r*.7,'#f6ffc0')});
 gsh(40,24);
 S(pT([29,47,24,37,19,31],[1.9,1.6,1.4]),c1,{d:.6,lw:1.5,sc:c2});S(pT([37,46,40,36,43,30],[1.9,1.6,1.4]),c1,{d:.6,lw:1.5,sc:c2});
 S(pC([68,87,60,76,50,68,44,54,36,44,26,45,20,56,22,70,19,80,23,87]),c1,{d:3.2,sc:c2,in:()=>{soft(34,80,16,6,lt,.6);[[34,66,2.4],[44,74,1.8],[54,80,1.5],[30,74,1.3]].forEach(([x,y,r])=>{g.lineWidth=.6;el(g,x,y,r,r,al('#ffffff',.2),al('#ffffff',.7))});hl(28,52,5,2.2,-.7,.7)}});
 eye(18.5,27.5,4.6,{ic:'#4a2a7a',m:0,sk:c1});eye(43.5,26.5,5,{ic:'#4a2a7a',m:0,sk:c1});
 L([23,60,29,64.5,37,60],ink,1.3);S(pC([27,63.6,32,63.4,31,67.4,28.4,67.6]),'#f08ab0',{d:.4,e:0,lw:.9,rim:0});blush(21,62,2.8);blush(39,62,2.8);
 [[16,84,2,3.4],[12,88,1.4,2]].forEach(([x,y,w,h])=>S(pC([x,y-h,'k',x+w,y,x,y+w,x-w,y]),c1,{d:.6,lw:1.2,sc:c2}));
 [[60,60],[74,66],[50,50]].forEach(([x,y])=>spark(x,y,1.5,c3))});

// 89 Glibbor – grübelt mit der Hand am Kinn; dabei blubbert es in ihm
def(89,({c1,c2,c3})=>{const ink='#2a1040',lt=sh(c1,.22);
 gsh(48,28);S(pE(48,85.5,27,4.6),c2,{d:1,lw:1.5,in:()=>hl(40,84,8,1.2,0,.4)});
 S(pC([47,33,60,40,68,56,70,72,64,85,32,85,26,72,28,56,35,40]),c1,{d:3.6,sc:c2,in:()=>{soft(46,74,14,9,lt,.5);S(pE(52,70,6,5,.3),al(c2,.55),{lw:0,d:0,e:0,rim:0});g.lineWidth=.7;[[38,78,2.4],[42,68,1.8],[36,60,1.4],[58,62,1.6],[60,78,2],[46,40,1.2]].forEach(([x,y,r])=>{el(g,x,y,r,r,al('#ffffff',.2),al('#ffffff',.8));el(g,x-r*.3,y-r*.3,r*.25,r*.25,'#ffffff')});hl(38,44,6,2.4,-.8,.7)}});
 S(pT([31,70,40,75,52,73],[3.6,3.1,2.7]),lt,{d:.8,lw:1.5,ol:ink});
 S(pT([66,72,64,63,55,60],[3.6,3.1,2.7]),lt,{d:.8,lw:1.5,ol:ink});el(g,53.5,60,3.4,3,lt,ink);
 eye(40,50,4.5,{ic:'#4a2a7a',lid:[-.5,-.75],sk:c1,ly:-.3,lx:.25});eye(54,49,4.5,{ic:'#4a2a7a',lid:[-.9,-.9],sk:c1,ly:-.3,lx:.25});
 L([35.5,43.4,43,45],ink,1.4);L([50.5,41.4,58.5,42.6],ink,1.4);L([43,57.6,46.5,56.6,49.5,58.2],ink,1.2);
 bub(66,35,1.8);bub(71,28,2.8);
 puffs([[79,14,8.5],[70,16,6],[88,16,6],[79,19,7.5]],79,15.5,'#ffffff',{n:26,d:1.4,lw:1.5,ol:'#6a5a8a',cc:'#6a5a8a'});
 g.save();g.fillStyle=c2;g.font='bold 14px sans-serif';g.textAlign='center';g.fillText('?',79,21);g.restore();
 bub(28,30,2.6);bub(22,19,1.9);bub(34,20,1.4);bub(18,40,1.3)});

// 90 Morastus – ein Berg aus Sumpfschlamm mit gähnendem Schlund; Stiefel und Wegweiser stecken noch drin
def(90,({c1,c2,c3})=>{const ink='#1e0a30',mud=sh(c1,-.28),lt=sh(c1,.14),drip=(x,y,w,h)=>S(pC([x-w,y,x-w*.6,y+h*.6,x,y+h,x+w*.6,y+h*.6,x+w,y]),c1,{d:.8,lw:1.4,ol:ink});
 glow(48,56,38,c2,.14);
 S(pE(48,86,44,5.5),mud,{d:1,lw:1.5,ol:ink,in:()=>{soft(30,85,12,2.4,c2,.5);soft(70,87,10,2,c2,.4)}});
 [[84,60,86,30],[90,62,91,38],[6,62,5,40]].forEach(([x,y,a,b])=>{L([x,y,a,b],'#5a8a40',1.3);S(pE(a,b-3,1.7,4.6),'#6a4630',{d:.5,lw:1})});
 L([79,66,83,38],'#8a6a40',2.2);S(pP([73,38,90,34,91,42,74,46]),'#b89060',{d:.8,lw:1.3,in:()=>{L([77,41.6,87,39.4],'#5a3a20',.8);L([84,37.6,87.4,39.3,85,42],'#5a3a20',.8)}});
 S(pC([7,87,11,64,22,46,36,31,50,24,63,32,75,48,85,66,89,87]),c1,{d:4.2,ol:ink,in:()=>{[[20,56,18,70,22,82],[32,40,28,54],[66,40,72,56,70,70],[80,66,82,80],[50,28,52,40]].forEach(p=>L(p,al(mud,.9),1.5));
  [[24,64,3],[72,62,2.6],[58,36,2.2],[38,38,1.8],[16,78,2.2],[80,78,2]].forEach(([x,y,r])=>{soft(x,y,r*2,r*2,c2,.5);el(g,x,y,r,r*.8,c2)});hl(36,36,7,2.6,-.8,.35)}});
 [[36,29,2.4,6],[58,29,2,5]].forEach(a=>drip(...a));
 S(pT([14,72,5,62,7,50],[4.4,3.4,2.2]),c1,{d:1,lw:1.6,ol:ink});drip(7,49,2.2,5);
 S(pC([27,62,48,54,70,62,67,78,48,85,30,78]),'#16041e',{d:0,e:0,lw:1.8,ol:ink,rim:0,in:()=>{soft(48,76,14,7,c2,.35);for(let i=0;i<3;i++)dash(48,72,4+i*4,0,TAU,al(c3,.5-i*.12),.8)}});
 [[32,59.6,36,69,40,57],[42,55.6,46,65,50,54.2],[53,54.6,57,64.4,61,57.4]].forEach(([a,b,c,d,e,f])=>S(pC([a,b,'k',c,d,e,f]),lt,{d:.6,lw:1.4,ol:ink}));
 [[36,80.6,40,73,44,82.6],[53,83,57,74.4,61,80.6]].forEach(([a,b,c,d,e,f])=>S(pC([a,b,'k',c,d,e,f]),lt,{d:.6,lw:1.4,ol:ink}));
 eye(36,44,4.8,{ic:c3,solid:1,glow:c3,lid:[-.85,-.2],sk:c1,ol:ink});eye(60,44,4.8,{ic:c3,solid:1,glow:c3,lid:[-.2,-.85],sk:c1,ol:ink});
 rot(23,74,-.5,()=>S(pC(['k',-3.4,-9,'k',3.4,-9,3.4,1,9,4,8,8,-3.4,8]),'#7a5030',{d:1,lw:1.3,in:()=>{g.fillStyle='#3a2414';g.fillRect(-4,5.6,14,2.6)}}));
 bub(92,74,2);bub(64,18,1.8);bub(30,22,2.4);bub(12,34,1.5)});

// 91 Schuppi – niest einen Funkenregen und plumpst vor Schreck auf den Hosenboden
def(91,({c1,c2,c3})=>{const dk=sh(c1,-.25),bl=mix(c1,'#fff0d0',.6),ink='#3a2010',hc='#f0e6d0';
 gsh(58,28);
 glow(14,50,16,c3,.5);for(let i=0;i<11;i++){const a=PI*.62+i/10*PI*.76,r0=5+R()*3,r1=12+R()*9;L([20+cos(a)*r0,51+sin(a)*r0,20+cos(a)*r1,51+sin(a)*r1],i%2?'#ffe890':c3,1.3)}
 [[6,38,2.6],[3,56,2.2],[10,66,2],[14,30,1.6]].forEach(([x,y,s])=>spark(x,y,s,'#fff6c0'));fire(10,54,3.4,7,-.9);
 S(pT([70,79,84,84,93,76,91,65],[5.4,4.4,3,1.2]),c1,{d:1.4});S(pC([88,66,'k',92,56,95,67]),c2,{d:.6,lw:1.3});
 batWing(68,56,80,40,[[93,37],[91,50]],c2,mix(c3,'#ffe0b0',.35),{end:[72,62]});
 S(pC([50,52,64,51,75,61,75,76,65,85,50,85,42,75,42,62]),c1,{d:3.2,in:()=>{S(pC([44,60,54,56,62,64,62,80,52,86,44,78]),bl,{lw:0,d:0,e:0,rim:0,in:()=>{for(let i=0;i<5;i++)L([42,62+i*5,64,62.6+i*5],al(c2,.5),.7)}})}});
 [[64,54],[70,58],[74,65]].forEach(([x,y],i)=>S(pC([x-2.4,y+1.4,'k',x+2.4,y-5.4,x+3,y+2]),c2,{d:.5,lw:1.2}));
 [[46,82,-.5],[63,85,.15]].forEach(([x,y,a])=>{S(pE(x,y,6.2,4.2,a),c1,{d:1,lw:1.5,in:()=>soft(x-1,y,3,2.2,bl,.9)});[-1,0,1].forEach(k=>claw(x-5+k*1.2,y-2+k*2.2,2.9,1.9,hc))});
 S(pT([48,63,40,59,35,51],[2.9,2.5,2.1]),c1,{d:.8,lw:1.5});S(pT([62,63,69,60,74,53],[2.9,2.5,2.1]),dk,{d:.8,lw:1.5});
 horn([51,32,55,24,60,22],2.2,hc,{rs:3});horn([42,31,44,23,48,19],2,hc,{rs:3});
 S(pC([29,36,44,30,58,36,62,49,55,60,38,62,24,57,19,48,22,40]),c1,{d:3,in:()=>{S(pC([18,50,30,54,46,56,58,54,54,62,36,64,22,58]),bl,{lw:0,d:0,e:0,rim:0});scales(40,30,62,48,3.4,dk,.4)}});
 L([33,41,39,44.5,33,48],ink,1.7);L([51,40,45,43.5,51,47],ink,1.7);blush(40,51,3);
 el(g,21.6,46,.9,.7,ink);el(g,24.6,44.8,.9,.7,ink);
 S(pC([22,51,30,49,38,52,36,59,28,60,23,56]),'#4a1420',{d:0,e:0,lw:1.3,rim:0,in:()=>el(g,30,58.4,4.4,2.2,'#f08a8a')});fang(25,50.6,2.2,.9);fang(35,51,2.2,.9);
 [[78,26],[84,20]].forEach(([x,y],i)=>L([x,y,x+2,y-3,x+5,y-1],al('#ffffff',.8),1))});

// 92 Drakon – stösst sich vom Fels ab und flattert, was die kleinen Flügel hergeben
def(92,({c1,c2,c3})=>{const dk=sh(c1,-.25),ink='#3a2010',hc='#f0e6d0',mem=mix(c3,'#ffe0b0',.4),ol=OL(c1),drop=(x,y,s)=>S(pC([x,y-s*1.6,'k',x+s,y,x,y+s,x-s,y]),'#8ad0ff',{d:.4,lw:1,ol:'#2a6aa8'});
 S(pP([62,90,65,77,84,73,97,79,97,90]),'#9a9088',{d:1.6,lw:1.6,in:()=>{L([65,77,76,82,84,73],al('#3a3028',.35),.7);L([76,82,78,90],al('#3a3028',.35),.7)}});
 dash(60,84,26,PI*1.05,PI*1.7,al('#ffffff',.75),1);soft(34,90,13,2.2,'#1a1226',.3);
 batWing(44,44,33,19,[[18,10],[11,24],[20,36]],sh(c1,-.2),sh(mem,-.15),{end:[40,44]});
 [[8,8,14,4],[4,22,2,30],[26,6,34,4]].forEach(p=>L(p,al('#ffffff',.8),1.1));
 const bd=[28,48,42,50,56,56,68,64,80,62,88,54],bw=[5.5,9,9,5.5,3,1];
 S(pT(bd,bw,36),c1,{d:2.8,ol,in:()=>{g.save();g.translate(-1,3);F(pT(bd,bw.map(v=>v*.55),36),c2);g.restore();scales(30,40,90,66,3.4,dk,.3)}});
 S(pC([86,56,'k',92,46,93,58]),c2,{d:.5,lw:1.3});
 [[42,43,0],[50,45,.2],[58,49,.4],[65,54,.6]].forEach(([x,y,a])=>S(pC(tr([-2.4,1,'k',.6,-6,2.6,1.4],x,y,a)),c2,{d:.5,lw:1.2}));
 S(pT([43,58,41,66,36,70],[3.4,2.8,2.2]),c1,{d:.8,lw:1.5,ol});[0,1,2].forEach(k=>claw(34.5+k*1.3,70.5,2.6,1.9,hc));
 S(pT([57,62,60,71,55,77],[4.2,3.3,2.5]),c1,{d:1,lw:1.5,ol});[0,1,2].forEach(k=>claw(53+k*1.4,78,2.5,2,hc));
 batWing(50,46,63,19,[[80,9],[84,26],[73,38]],c1,mem,{end:[56,48]});
 [[88,8,92,14],[90,28,94,32],[70,4,62,3]].forEach(p=>L(p,al('#ffffff',.8),1.1));
 rot(24,44,.18,()=>dragonHead(0,0,8.6,c1,{ol,jc:c2,ic:'#ffb020',m:2,pup:'r',mc:'#e05a6a',fc:c2,back:()=>{horn([3,-6,9,-12,16,-13],2,hc,{rs:3});horn([6,-3,13,-7,19,-6],1.7,sh(hc,-.1),{rs:3})}}));
 S(pC([10,49,13,48.6,12.6,53,10.6,53.6]),'#f08a9a',{d:.3,e:0,lw:.9,rim:0});
 drop(30,30,1.8);drop(36,26,1.4);drop(22,28,1.3)});

// 93 Urdrako – bäumt sich auf und brüllt Magma in den Himmel; unter den Schuppen glüht es
def(93,({c1,c2,c3})=>{const ol='#2a100a',mg='#ff7a1a',hc='#f0e6d0',mem=sh(c2,-.2),lv=p=>{g.save();g.shadowColor=c3;g.shadowBlur=5;L(p,mg,1.5);L(p,'#ffe890',.5);g.restore()};
 glow(50,50,44,mg,.25);gsh(58,34);
 tatWing(54,44,30,22,[[9,16],[5,36],[17,52]],[44,54],sh(c1,-.25),sh(mem,-.2),{ol,edge:mg,cc:hc});
 tatWing(64,44,83,13,[[96,20],[96,42],[87,58]],[70,56],c1,mem,{ol,edge:mg,cc:hc});
 const tl=[70,79,84,85,94,78,93,64];S(pT(tl,[7,5.5,4,2]),c1,{d:1.8,ol,in:()=>scales(66,60,98,90,3,'#000000',.25)});
 S(pC(['k',88,66,'k',90,56,'k',96,54,'k',99,62,'k',96,68]),sh(c1,-.2),{d:1.2,lw:1.5,ol});
 hleg(72,66,7,sh(c1,-.3),{cl:2.6,cc:hc,ol});
 S(pC([44,40,58,35,70,43,77,60,75,76,63,85,48,83,42,68,40,52]),c1,{d:4,ol,in:()=>{S(pC([40,48,50,45,55,60,55,82,46,84,40,66]),c2,{lw:0,d:1,e:0,rim:0,in:()=>{for(let i=0;i<7;i++)L([38,50+i*5,56,51+i*5],al(ol,.5),.7)}});scales(54,36,78,84,3.4,'#000000',.25)}});
 lv([60,46,64,52,61,58,66,64]);lv([68,54,71,60]);lv([58,66,62,72,60,78]);lv([46,54,49,60,47,66]);
 for(let i=0;i<5;i++){const x=60+i*4.4,y=36+i*6.2;S(pC(tr([-3,1,'k',1,-8-(i%2)*2,3.4,2],x,y,.55+i*.12)),sh(c2,-.25),{d:.6,lw:1.3,ol})}
 hleg(62,68,8,c1,{cl:3,cc:hc,ol,f:4});haunch(65,66,9,11,c1,{ol:al(ol,.7),in:()=>{scales(56,54,76,78,3,'#000000',.25);lv([62,60,66,66,63,72])}});
 S(pT([49,54,39,56,32,49],[4,3.4,2.8]),sh(c1,-.2),{d:.8,ol});[0,1,2].forEach(k=>claw(30,46+k*1.8,2.6+k*.2,2.6,hc));
 S(pT([52,61,42,67,33,64],[4.6,3.8,3]),c1,{d:1,ol});[0,1,2].forEach(k=>claw(31,61.6+k*1.8,2.8+k*.2,2.8,hc));
 const nk=[50,43,44,33,39,25];S(pT(nk,[9.4,7.6,6.6]),c1,{d:2,ol,in:()=>{scales(32,18,60,50,3,'#000000',.25);S(pT([46,46,40,35,35,27],[4,3.4,3]),c2,{lw:0,d:.6,e:0,rim:0})}});lv([47,36,44,31,45,27]);
 fire(11,15,7,17,-.75);fire(15,18,5,11,-.6,{gl:0});
 rot(34,21,.6,()=>dragonHead(0,0,9.6,c1,{ol,jc:c2,ic:c3,eg:c3,m:2,solid:1,mc:'#ffb040',fc:sh(c2,-.2),back:()=>{horn([3,-6,11,-13,21,-13],2.6,hc,{rs:3});horn([6,-2,16,-6,25,-3],2.2,sh(hc,-.1),{rs:3})}}));
 for(let i=0;i<12;i++)el(g,4+R()*40,2+R()*26,.5+R()*.6,.5+R()*.6,R()>.5?c3:mg)},[.8,3,0]);

// 94 Welpino – heult mit voller Hingabe den Mond an – und trifft keinen einzigen Ton
def(94,({c1,c2,c3})=>{const dk=sh(c1,-.25),ink='#2a2a3a';
 glow(76,17,17,'#fff6c0',.5);S(pE(76,17,10.5,10.5),'#fff6d0',{d:1.4,lw:1.2,ol:'#c8b060',in:()=>{[[72,14,2.4],[79,20,1.8],[78,12,1.2]].forEach(([x,y,r])=>el(g,x,y,r,r,al('#c8b060',.35)))}});
 gsh(52,26);
 S(pT([66,80,78,83,85,75],[4,4.6,2.2]),c1,{d:1.2,in:()=>soft(84,76,4,4,c2,.9)});
 S(pT([44,66,43,84],[3.4,3]),dk,{d:1,lw:1.5});S(pE(42,86.5,4.4,2.5),c2,{d:.6,lw:1.3});
 S(pC([44,54,56,52,66,62,70,76,64,87,42,87,38,74,40,62]),c1,{d:3,in:()=>{S(pC([42,58,50,56,54,66,52,78,44,78,40,68]),c2,{lw:0,d:0,e:0,rim:0});furTex(40,54,70,86,22,dk,.35,3,1.2)}});
 S(pE(61,86.5,7.5,3),c1,{d:.8,lw:1.4,in:()=>soft(56,87,3,2,c2,.9)});
 S(pT([51,66,51,84],[3.6,3.2]),c1,{d:1,lw:1.5});S(pE(50,86.5,4.6,2.6),c2,{d:.6,lw:1.3});
 rot(47,42,.9,()=>{beastHead(0,0,12.5,c1,{sn:.4,el:.9,ei:'#f0b0b0',ic:'#3a5a9a',m:3,er:.24,mz:c2,cheek:.25,cc:c2,mo:[-14,5,-10,5.4,-6,5]});
  S(pE(-12.4,6.4,3,3.6,-.2),'#4a1420',{d:0,e:0,lw:1.2,rim:0,in:()=>el(g,-12,8.4,1.8,1.4,'#f08a9a')})});
 rot(26,22,-.5,()=>note(0,0,2.6,'#ffffff'));rot(15,34,.7,()=>note(0,0,2.1,c3));rot(38,10,.3,()=>note(0,0,1.9,'#ffffff'));
 L([18,22,13,20,16,15,10,13,13,8],al('#ffffff',.9),1.2);L([30,34,25,35,27,31,22,31],al('#ffffff',.8),1);
 S(pC([62,40,'k',64,44,62,46,60,44]),'#8ad0ff',{d:.3,lw:.9,ol:'#2a6aa8'})});

// 95 Rudelwolf – trägt den müden Welpen auf dem Rücken; keiner bleibt zurück
def(95,({c1,c2,c3})=>{const dk=sh(c1,-.25),pc=mix(c1,'#ffffff',.3),sad=sh(c1,-.14);
 gsh(52,36);
 S(pT([74,58,86,62,92,74],[5,6.8,2.6]),c1,{d:1.6,in:()=>{soft(91,73,5,5,c2,.9);furTex(74,56,94,76,12,dk,.4,3,.9)}});
 hleg(73,62,5,dk,{});fleg(41,64,4.2,dk,{});
 S(pC([30,56,44,50,62,50,77,54,81,62,75,70,58,73,42,73,32,66]),c1,{d:3,in:()=>{S(pC([36,52,50,48,66,49,78,54,70,58,52,57,40,60]),sad,{lw:0,d:0,e:0,rim:0});soft(54,73,18,4.5,c2,.9);furTex(32,52,80,72,26,dk,.35,3,.3)}});
 hleg(69,64,5.6,c1,{pc:c2});fleg(43,64,5,c1,{pc:c2});haunch(71,60,7.5,9,c1);
 // Welpe
 S(pT([64,44,70,42,72,37],[2.4,2.6,1.4]),pc,{d:.6,lw:1.4});
 S(pE(57,45,9,6.5,-.1),pc,{d:1.8,in:()=>furTex(50,40,66,50,8,dk,.3,2.5,.5)});
 [[51,51.5],[60,52.5]].forEach(([x,y])=>{S(pT([x,y-3,x-.6,y+3],[2.2,2]),pc,{d:.5,lw:1.3});el(g,x-.7,y+3.6,2.4,1.7,c2,OL(pc))});
 beastHead(47,40,7.6,pc,{sn:.3,el:.8,ei:'#f0b0b0',ic:'#3a5a9a',m:3,er:.26,mz:c2,cheek:.2,cc:c2});
 heart(60,29,2.6,'#ff7a9a');
 S(pC([28,50,40,48,46,56,44,66,'k',40,73,38,66,'k',33,72,32,64,'k',25,66,26,58]),c2,{d:1.4,lw:1.6,in:()=>furTex(26,50,46,70,14,dk,.3,3.5,1.4)});
 beastHead(23,47,11.5,c1,{sn:.62,el:1.15,ei:'#d8a8a8',ic:c3,m:1,mz:c2,cheek:.4,cc:c2,pup:'r',
  pat:()=>S(pC([18,36,28,35,34,40,28,42,22,41]),sad,{lw:0,d:0,e:0,rim:0})});
 [[90,88,1.6],[82,90,1.2]].forEach(([x,y,r])=>{el(g,x,y,r,r*.7,al('#3a3a4a',.45));[-1,0,1].forEach(k=>el(g,x+k*r*.8-r*.4,y-r,r*.3,r*.3,al('#3a3a4a',.45)))})});

// 96 Alphor – steht auf dem Felssporn vor dem Mond; sein Heulen rollt über drei Täler
def(96,({c1,c2,c3})=>{const dk=sh(c1,-.28),ink='#1e1e30',sad=sh(c1,-.16);
 glow(58,32,32,'#fff6c0',.5);S(pE(60,31,23,23),'#fff6d0',{d:2,lw:1.2,ol:'#c8b060',in:()=>{[[52,24,5],[68,38,4],[66,20,2.6],[50,40,2.4]].forEach(([x,y,r])=>el(g,x,y,r,r,al('#c8b060',.3)))}});
 [[60,'#b8b8d0'],[70,'#9a9ab8'],[80,'#7c7c9c']].forEach(([y,c],i)=>S(pP([0,y+6,6,y-2+i,14,y+4,22,y-6+i*2,32,y+3,40,y+10,40,92,0,92]),c,{d:1,lw:1.2,ol:'#4a4a68'}));
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al('#ffffff',.9-i*.25);g.lineWidth=1.5-i*.3;g.beginPath();g.arc(30,10,7+i*6,PI*.55,PI*1.25);g.stroke();g.restore()}
 S(pP([32,92,40,73,58,68,84,71,97,82,97,92]),'#5e586e',{d:2,lw:1.6,in:()=>{[[40,73,54,80,58,68],[54,80,52,92],[84,71,78,84,97,82]].forEach(p=>L(p,al(ink,.35),.7))}});
 S(pT([79,52,90,51,96,41],[5,6.4,2.2]),c1,{d:1.4,in:()=>furTex(78,40,97,56,10,dk,.4,3,-.6)});
 hleg(77,56,5,dk,{gy:74,cl:1.4});fleg(55,58,4.2,dk,{gy:71,cl:1.4});
 S(pC([44,51,56,44,70,44,81,48,85,56,79,62,64,65,52,65,44,60]),c1,{d:3,in:()=>{S(pC([50,45,62,42,76,45,84,52,72,52,58,50]),sad,{lw:0,d:0,e:0,rim:0});soft(62,65,16,4,c2,.9);furTex(46,46,84,64,22,dk,.35,3,.3)}});
 [[58,43,-.3],[64,42,-.15],[70,42.6,0],[76,44.6,.2]].forEach(([x,y,a])=>S(pC(tr([-2.6,1,'k',-1,-6.4,2.6,1.4],x,y,a)),c2,{d:.5,lw:1.2}));
 hleg(73,58,5.6,c1,{gy:74,cl:1.6,pc:c2});fleg(57,58,5,c1,{gy:71,cl:1.6,pc:c2});haunch(75,54,7.2,8.4,c1);
 S(pT([51,55,45,43,41,32],[8.4,6.6,5.6]),c1,{d:1.8,in:()=>{soft(42,46,4,10,c2,.9);furTex(38,34,54,60,14,dk,.35,3.5,1.4)}});
 S(pC([46,40,'k',53,42,50,47,'k',56,50,51,54,'k',55,59,46,58]),c2,{d:1,lw:1.5});
 rot(39,25,.95,()=>{beastHead(0,0,10.6,c1,{sn:.66,el:1.2,elean:.4,ei:'#d8a8a8',ic:c3,m:3,mz:c2,cheek:.5,cc:c2,fang:1,mo:[-14.6,4.4,-10,5,-6,4.4],pat:()=>{L([-1,-8,2,-2],al('#f4d0d0',.9),1);S(pC([-5,-9,4,-10,9,-5,3,-4,-3,-4.4]),sad,{lw:0,d:0,e:0,rim:0})}});
  S(pE(-12.6,6,2.8,3.4,-.2),'#4a1420',{d:0,e:0,lw:1.2,rim:0})});
 [[88,10],[12,20],[92,30]].forEach(([x,y])=>spark(x,y,1.5,'#ffffff'))});

// 97 Kaktini – breitet im Töpfchen die Arme aus: „Umarmung?“ Der Ballon hat es nicht überlebt
def(97,({c1,c2,c3})=>{const dk=sh(c1,-.25),ink='#1e4a2a',pot='#c8703a';
 gsh(48,24);
 L([85,90,83,72,87,60],al('#ffffff',.9),.8);[[86,55,.3],[92,60,1.4],[80,52,-.8]].forEach(([x,y,a])=>S(pC(tr([-3,0,'k',0,-2.4,3,0,'k',0,1.6],x,y,a)),'#e8463a',{d:.4,lw:1}));spark(87,48,3.4,'#ffffff');
 S(pT([37,56,25,54,17,43],[5.2,4.8,4.2]),c1,{d:1.4,sc:dk});spines([[20,40,-2.2],[15,46,3],[26,50,-1.6],[30,58,1.6]]);
 S(pT([59,56,71,54,79,43],[5.2,4.8,4.2]),c1,{d:1.4,sc:dk});spines([[76,40,-.9],[81,46,0],[70,50,-1.5],[66,58,1.5]]);
 S(pC([48,29,60,35,62.5,54,60,71,36,71,33.5,54,36,35]),c1,{d:3,sc:dk,in:()=>{[40,48,56].forEach(x=>L([x,32,x+(x-48)*.15,70],al(dk,.6),.8));soft(48,62,9,6,'#c8f0b0',.4)}});
 spines([[35,40,PI],[34,56,PI],[61,40,0],[62,56,0],[42,30,-1.9],[54,30,-1.2]]);
 flower(57.5,31,3.6,c2,c3);
 S(pP([32,68,64,68,64,74,32,74]),sh(pot,.14),{d:1,lw:1.5});S(pP([35,74,61,74,58,89,38,89]),pot,{d:1.6,lw:1.5,in:()=>{g.fillStyle=al('#ffffff',.5);g.fillRect(34,79,28,2.4)}});
 eye(41.5,49,4.2,{ic:'#3a7a4a',m:0,sk:c1,ly:.05});eye(54.5,49,4.2,{ic:'#3a7a4a',m:0,sk:c1,ly:.05});
 L([37.5,42,44,40.6],ink,1.2);L([52,40.6,58.5,42],ink,1.2);blush(37.5,56,3);blush(58.5,56,3);L([45.6,58.4,48,57.2,50.4,58.4],ink,1.2);
 heart(20,24,3.6,c2);heart(74,24,2.6,c2);heart(30,14,2,'#ffb0c8')});

// 98 Stachelkakt – prall wie ein Fass: Wasservorrat für ein Jahr, Zapfhahn inklusive
def(98,({c1,c2,c3})=>{const dk=sh(c1,-.25),ink='#1e4a2a',wa='#8ad0ff',mt='#b8b8c8';
 gsh(48,32);S(pE(37,87.5,6.5,3),dk,{d:.8,lw:1.4});S(pE(57,87.5,6.5,3),dk,{d:.8,lw:1.4});
 S(pT([23,60,14,58,12,49],[4.6,4.2,3.6]),c1,{d:1.2,sc:dk});S(pT([73,58,82,55,84,46],[4.6,4.2,3.6]),c1,{d:1.2,sc:dk});spines([[11,46,-1.9],[85,43,-1.2]]);
 S(pC([48,33,64,37,74.5,52,74.5,70,64,85,32,85,21.5,70,21.5,52,32,37]),c1,{d:3.8,sc:dk,in:()=>{g.fillStyle=al(wa,.3);g.fillRect(16,60,64,30);L([20,60,30,58.6,40,60.6,50,58.6,60,60.6,70,58.6,76,60],al('#ffffff',.85),1);
  [[-20,-.5],[-10,-.25],[0,0],[10,.25],[20,.5]].forEach(([x,k])=>L([48+x*.5,34,48+x*1.25,58,48+x*.9,85],al(dk,.6),.8));g.lineWidth=.6;[[34,72,1.6],[60,76,1.3],[44,78,1]].forEach(([x,y,r])=>el(g,x,y,r,r,0,al('#ffffff',.8)))}});
 spines([[21,56,PI],[23,72,PI],[75,54,0],[31,38,-2.4],[65,38,-.7],[36,66,1.57],[60,66,1.57],[48,40,-1.57]]);
 flower(48,31,4.8,c2,c3);flower(39,34.4,2.6,'#ffffff',c2);flower(57,34.4,2.6,'#ffffff',c2);
 eye(40,51,4.3,{ic:'#3a7a4a',m:3,sk:c1});eye(56,51,4.3,{ic:'#3a7a4a',m:3,sk:c1});L([41,59,48,62.6,55,59],ink,1.3);blush(35,58,3);blush(61,58,3);
 S(pP([72,70,84,70,84,74.5,72,74.5]),mt,{d:.8,lw:1.3});S(pP([81,72,85.5,72,85.5,79,81,79]),mt,{d:.8,lw:1.3});L([77,70,77,65],'#6a6a80',1.5);L([73.5,65,80.5,65],'#d8563a',2.4);
 S(pC([83.2,80.5,'k',85,84,83.2,85.6,81.4,84]),wa,{d:.3,lw:.9,ol:'#2a6aa8'});
 S(pP([77,86,90,86,88,91,79,91]),'#8a8aa0',{d:.8,lw:1.3,in:()=>{g.fillStyle=wa;g.fillRect(77,86,14,1.6)}})});

// 99 Kaktoross – der Wüstenriese wandert mit geschultertem Bündel; die Regenwolke weckt seine Blüte
def(99,({c1,c2,c3})=>{const dk=sh(c1,-.25),ink='#1e4a2a',sand=c3;
 puffs([[40,8,7],[50,6,8.5],[60,9,6.5],[32,11,5],[50,11,7]],46,9,'#8a94b0',{n:30,d:2,lw:1.6,ol:'#3a4460',cc:'#3a4460'});
 [[36,18],[42,20],[48,17],[54,20],[60,18],[39,25],[57,26]].forEach(([x,y])=>L([x,y,x-1,y+3.4],'#8ad0ff',1.1));
 S(pC([-2,92,-2,83,18,79,42,85,68,79,98,85,98,92]),sand,{d:1.6,lw:1.5,ol:'#a08a50',in:()=>{for(let i=0;i<40;i++)el(g,R()*96,80+R()*10,.35,.35,al(R()>.5?'#ffffff':'#8a6a30',.6))}});
 [[78,84],[88,86]].forEach(([x,y])=>el(g,x,y,3,1.2,al('#8a6a30',.45)));
 S(pT([45,66,37,74,31,83],[4.4,3.6,3]),dk,{d:1,lw:1.6});S(pE(28,84.5,5.4,2.6),dk,{d:.6,lw:1.3});
 S(pT([41,45,29,47,26,35],[4.6,4.4,3.8]),dk,{d:1.2,lw:1.6});spines([[25,32,-1.7],[23,40,PI],[32,50,1.57]]);
 L([62,46,86,28],'#8a6a40',1.8);S(pE(86,27,6,5.4),'#d8563a',{d:1.2,lw:1.4,in:()=>{[[84,25],[88,29],[87,24],[84,29]].forEach(([x,y])=>el(g,x,y,.8,.8,'#ffffff'))}});L([82,31,80,34],'#d8563a',1.4);
 S(pT([55,66,61,76,63,84],[4.8,4,3.4]),c1,{d:1,lw:1.6,sc:dk});S(pE(61,86,5.8,2.8),c1,{d:.6,lw:1.3,sc:dk});
 for(let i=0;i<7;i++){const a=-PI+i/6*PI;pet(50+cos(a)*3,21+sin(a)*2,8,3,a,i%2?mix(c2,'#ffffff',.3):c2,{lw:1.1})}el(g,50,21,2.6,2,'#ffe066',OL('#ffe066'));
 S(pC([44,25,50,21.5,56,25,60.5,44,58.5,69,40,69,37.5,44]),c1,{d:3.4,sc:dk,in:()=>{[43,49,55].forEach(x=>L([x+(x-49)*-.1,26,x,68],al(dk,.6),.8));soft(48,60,7,7,'#c8f0b0',.35)}});
 spines([[38,34,PI],[38,52,PI],[60,34,0],[60,58,0],[46,62,1.57],[54,56,1.57]]);
 S(pT([58,50,66,49,70,41],[4.6,4.4,3.8]),c1,{d:1.2,lw:1.6,sc:dk});spines([[72,38,-1],[71,46,0]]);
 eye(43.4,38,3.2,{far:1,ic:'#3a6a3a',m:1,sk:c1});eye(51.4,38,3.7,{ic:'#3a6a3a',m:1,sk:c1});L([40,34,46,33.4],ink,1.2);L([49,33,55,34],ink,1.2);L([41.6,46.6,46.6,48.4,52,46.6],ink,1.2)});

// 100 Flossi – schnellt im hohen Bogen aus dem Wasser; unten spritzt die Krone
def(100,({c1,c2,c3})=>{const wa='#5ab0e8',wl='#c8ecff';
 dash(52,84,34,PI*1.08,PI*1.62,al('#ffffff',.75),1);
 S(pC([-2,93,-2,81,14,78,30,82,48,78,66,82,82,78,98,81,98,93]),wa,{d:1.6,lw:1.5,ol:'#2a6aa8',in:()=>{[[6,84,16,82,26,85],[40,86,52,83,62,86],[74,84,84,82,92,85]].forEach(p=>L(p,al('#ffffff',.8),1))}});
 S(pC([62,82,'k',59,66,66,75,'k',70,58,74,74,'k',82,62,80,77,'k',89,70,86,82]),wl,{d:1,lw:1.3,ol:'#2a6aa8'});
 g.save();g.lineWidth=1;el(g,74,83,15,2.6,0,al('#ffffff',.9));g.restore();
 fishy(42,40,1.85,.72,c1,c2,{belly:'#fff4e0',pat:()=>{[[-2,-9,0,9],[5,-8,6,8]].forEach(p=>L(p,al('#ffffff',.55),1.6))},
  face:()=>{eye(-10,-1.8,3,{ic:'#2a3a6a',m:0,sk:c1});blush(-9.5,3,1.8);S(pC([-15.4,1,-12.4,1.4,-12.8,4.4,-14.8,4]),'#5a1420',{d:0,e:0,lw:.6,rim:0})}});
 [[58,56,2.2,.5],[66,46,1.6,.8],[50,68,1.8,.2],[72,62,1.3,1],[84,54,1.5,.9],[26,66,1.3,-.5]].forEach(a=>wdrop(...a));
 [[14,18],[70,20],[82,34]].forEach(([x,y])=>spark(x,y,2,c3))});

// 101 Schwarmfin – im Schwarm formen sie einen grossen Fisch, und der Anführer guckt grimmig
def(101,({c1,c2,c3})=>{const o=(m)=>({m,pat:()=>{[[-3,-9,-2,9],[4,-8,5,8]].forEach(p=>L(p,al('#ffffff',.8),1.5))}});
 g.save();g.strokeStyle=al('#ffffff',.55);g.lineWidth=1.1;g.setLineDash([2.4,3]);g.beginPath();pC([4,50,20,28,48,18,72,28,80,44,'k',94,28,90,50,'k',94,72,80,56,72,72,48,82,20,72])();g.stroke();g.restore();
 fishy(72,34,.78,.1,sh(c1,-.1),c2,o(2));fishy(72,66,.78,-.1,sh(c1,-.1),c2,o(2));fishy(86,50,.62,0,sh(c1,-.15),c2,o(2));
 fishy(52,29,.92,.12,c1,c2,o(2));fishy(52,71,.92,-.12,c1,c2,o(2));fishy(60,50,.86,0,sh(c1,-.06),c2,o(2));
 fishy(27,50,1.35,0,c1,c2,{pat:()=>{[[-3,-9,-2,9],[4,-8,5,8]].forEach(p=>L(p,al('#ffffff',.8),1.5))},
  face:()=>{eye(-10,-1.8,2.9,{ic:'#c82a1a',m:2,sk:c1});L([-13,-5.4,-7.4,-3.6],'#3a1a10',1.1);L([-15,2.2,-11.6,3.6,-9.6,3],'#3a1a10',.8);fang(-13,2.6,1.6,.6)}});
 [[8,34,1.8],[12,26,1.3],[6,66,1.5]].forEach(([x,y,r])=>bub(x,y,r));
 [[96,40,99,40],[96,60,99,60]].forEach(p=>L(p,al('#ffffff',.7),1))});

// 102 Leviafin – steigt unter dem winzigen Fischerboot auf: ein Schatten, grösser als das Boot
def(102,({c1,c2,c3})=>{const ink='#0e1e44';
 glow(50,58,42,c1,.3);
 L([0,15,12,13,24,15.5,36,13,48,15.5,60,13,72,15.5,84,13,96,15],al('#ffffff',.85),1.2);
 S(pP([40,9,60,9,56,15.5,44,15.5]),'#8a5a38',{d:.8,lw:1.3});L([50,9,50,0],'#5a3a20',1.2);S(pP([51,1,58,7,51,7]),'#ffffff',{d:.5,lw:1});el(g,45.5,7.4,1.4,1.4,'#f0c8a0',ink);
 L([58,9,66,3],'#5a3a20',.8);L([66,3,67,30],al('#ffffff',.8),.5);g.save();g.strokeStyle='#d8d8e8';g.lineWidth=.8;g.beginPath();g.arc(66,31,1.4,0,PI*1.3);g.stroke();g.restore();
 fishy(50,58,2.45,.34,c1,c2,{ol:ink,belly:c2,pat:()=>{S(pC([-15,-2,-6,-8,6,-8.6,12,-3,6,-4,-4,-4]),sh(c1,-.3),{lw:0,d:0,e:0,rim:0})},
  face:()=>{S(pC([-15.4,1.6,-10,2.6,-6,1.6,-7,5,-12,5.6]),'#1a0a20',{d:0,e:0,lw:.6,ol:ink,rim:0});[-14,-12,-10,-8].forEach(x=>fang(x,2,1.5,.5));
   eye(-9.6,-2.4,2.5,{ic:c3,m:2,sk:c1,glow:c3,pup:'s'});L([-12.6,-5.6,-7,-4.4],ink,.8);
   S(pC([-13,-5,'k',-15.6,-10.6,-11.4,-6]),'#f0e6d0',{d:.3,lw:.6,ol:ink});
   [[-13,5,-15,9,-13,12],[-10,5.6,-11,10,-8.6,12.6]].forEach(p=>L(p,c3,.6))},
  post:()=>{[[-2,-8.4,-.4],[2,-8.8,-.1],[6,-7,.2]].forEach(([x,y,a])=>S(pC(tr([-1,0,'k',.4,-3.4,1.2,.2],x,y,a)),c3,{d:.2,lw:.5,ol:ink}))}});
 fishy(12,36,.36,.2,'#ff9a5a','#ffd8a0');fishy(22,28,.3,.3,'#ff9a5a','#ffd8a0');
 bub(20,60,2);bub(14,72,1.4);bub(86,30,1.8);bub(90,84,1.5)},[.92,0,0]);

// 103 Hoppel – mitten im Hüpfer, die Ohren flattern; stillstehen kann es einfach nicht
def(103,({c1,c2,c3})=>{const dk=sh(c1,-.2),ink='#4a2e1a',wh=c3,ear=(x,y,a,c)=>S(pC(tr([0,-3,10,-5,21,0,10,5,0,3],x,y,a)),c,{d:1.2,lw:1.6,in:()=>S(pC(tr([3,-1.6,10,-2.8,18,0,10,2.8,3,1.6],x,y,a)),c2,{lw:0,d:0,e:0,rim:0})});
 soft(48,90,15,2.4,'#1a1226',.3);dash(79,90,11,PI,TAU,al('#ffffff',.8),1);dash(93,90,6,PI,TAU,al('#ffffff',.6),.8);
 [[64,84,4],[70,88,3]].forEach(([x,y,r])=>soft(x,y,r,r*.7,'#f4ead8',.7));
 [[34,74,30,80],[42,78,40,84],[50,76,50,82]].forEach(p=>L(p,al('#ffffff',.8),1.1));
 ear(42,32,-.62,dk);
 S(pT([58,58,68,65,78,62],[5,4,3.2]),dk,{d:1,lw:1.5});S(pE(81,61,6.6,3,-.3),dk,{d:.6,lw:1.3});
 puffs([[67,45,4.6],[70,42,3.4],[71,47,3.2]],69,45,wh,{n:16,d:1,lw:1.4,ol:OL(c1)});
 S(pE(53,53,14.5,11.5,-.38),c1,{d:3,in:()=>soft(48,60,10,6,'#fff6ea',.9)});
 S(pT([60,60,71,69,82,68],[5.6,4.4,3.4]),c1,{d:1.2,lw:1.5});S(pE(85,67.6,7,3.2,-.15),c1,{d:.7,lw:1.4,in:()=>{[[83,68],[86,67],[88.6,68]].forEach(([x,y])=>el(g,x,y,1,.8,c2))}});
 S(pT([44,57,37,63,32,60],[3.2,2.7,2.3]),c1,{d:.8,lw:1.5});S(pT([49,60,43,67,38,65],[3.2,2.7,2.3]),c1,{d:.8,lw:1.5});
 S(pE(38,41,11.5,10.5),c1,{d:2.6,in:()=>soft(33,46,7,5,'#fff6ea',.95)});
 ear(45,33,-.3,c1);
 eye(31.6,39.6,3.3,{far:1,ic:'#5a3a20',m:0,sk:c1});eye(40.6,39,4.2,{ic:'#5a3a20',m:0,sk:c1});
 S(pC([28.4,44,31.6,44,30,46]),'#e88a9a',{d:0,e:0,lw:.7,rim:0});S(pC([27,47,30,46.4,33.4,47.4,32,51,28.4,51]),'#5a1420',{d:0,e:0,lw:1,rim:0});g.fillStyle='#ffffff';g.fillRect(29,47,2.6,2.2);
 blush(41,46,3);[[27,45,19,43],[27,46.6,19,47.6]].forEach(p=>L(p,al('#ffffff',.9),.6));
 [[18,26],[70,26]].forEach(([x,y])=>spark(x,y,1.8,'#fff6c0'))});

// 104 Sprungor – setzt mit einem einzigen Satz über ein ganzes Haus
def(104,({c1,c2,c3})=>{const dk=sh(c1,-.2),ink='#4a2e1a',wh=c3,ear=(x,y,a,c)=>S(pC(tr([0,-3,11,-5,24,0,11,5,0,3],x,y,a)),c,{d:1.2,lw:1.6,in:()=>S(pC(tr([3,-1.6,11,-2.8,20,0,11,2.8,3,1.6],x,y,a)),c2,{lw:0,d:0,e:0,rim:0})});
 dash(48,96,46,PI*1.06,PI*1.94,al('#ffffff',.7),1.1);
 soft(72,70,3.4,2.6,'#ffffff',.6);soft(74,65,4.4,3.2,'#ffffff',.45);
 g.fillStyle='#8a5a48';g.fillRect(64,72,4.6,9);
 S(pP([34,92,34,79,62,79,62,92]),'#f4ead8',{d:1.4,lw:1.5,in:()=>{g.fillStyle='#6a4a30';g.fillRect(45,84,5.4,8);g.fillStyle='#8ad0ff';g.fillRect(37,82.4,5,4.4);g.fillRect(54,82.4,5,4.4)}});
 S(pP([29,80.5,48,66,67,80.5]),'#d8563a',{d:1.4,lw:1.5,in:()=>{[72,76].forEach(y=>L([30,y+2,66,y+2],al('#6a1a10',.4),.6))}});
 ear(36,22,-.12,dk);
 S(pT([62,34,76,37,88,32],[6,4.6,3.4]),dk,{d:1.2,lw:1.6});S(pE(91,31,7,3,-.3),dk,{d:.6,lw:1.3});
 puffs([[72,24,4.8],[75.4,21,3.6],[76.4,26,3.2]],74,24,wh,{n:16,d:1,lw:1.4,ol:OL(c1)});
 S(pC([30,30,44,21,60,23,71,30,67,41,50,43,36,41]),c1,{d:3,in:()=>soft(48,42,14,5,'#fff6ea',.9)});
 S(pT([64,38,78,44,90,41],[6.6,5,3.6]),c1,{d:1.4,lw:1.6});S(pE(93,40.4,7.4,3.2,-.15),c1,{d:.7,lw:1.4,in:()=>{[[91,41],[94,40],[96.6,41]].forEach(([x,y])=>el(g,x,y,1,.8,c2))}});
 S(pC([30,34,'k',27,41,33,38,'k',34,45,39,39,'k',43,44,42,34]),c2,{d:.8,lw:1.4});
 S(pT([36,39,26,44,18,41],[3.6,3,2.5]),c1,{d:.8,lw:1.5});S(pT([40,41,31,48,23,47],[3.6,3,2.5]),c1,{d:.8,lw:1.5});
 S(pE(26,28,10.5,9.5),c1,{d:2.4,in:()=>soft(21,33,6.4,4.6,'#fff6ea',.95)});
 ear(33,23,.06,c1);
 eye(20,26.4,3,{far:1,ic:'#5a3a20',m:2,sk:c1});eye(28.6,26,3.8,{ic:'#5a3a20',m:2,sk:c1});
 S(pC([16.6,30.6,19.6,30.6,18,32.4]),'#e88a9a',{d:0,e:0,lw:.7,rim:0});L([17,34.4,20.6,35.6,24.6,34],ink,1.1);blush(29,32.6,2.6);
 [[80,14,90,12],[82,20,93,19],[70,10,78,7]].forEach(p=>L(p,al('#ffffff',.8),1.1))},[.9,-4,0]);

// 105 Glühwurm – trägt sein leuchtendes Hinterteil wie eine Laterne vor den Kindern her
def(105,({c1,c2,c3})=>{const dk=sh(c1,-.25),ink='#1e2a1a';
 glow(68,27,28,c3,.6);glow(68,27,13,'#ffffff',.55);
 S(pC([-2,92,-2,86,14,83,40,86,70,82,98,86,98,92]),'#b89a6a',{d:1.2,lw:1.4,ol:'#6a5030',in:()=>{for(let i=0;i<30;i++)el(g,R()*96,84+R()*7,.35,.35,al(R()>.5?'#ffffff':'#5a4020',.5))}});
 [[74,86],[80,88],[86,85.6],[92,88]].forEach(([x,y])=>el(g,x,y,1.6,.9,al('#5a4020',.6),0,.2));
 gsh(40,22);
 for(let i=0;i<10;i++){const a=i/10*TAU;L([68+cos(a)*11.5,27+sin(a)*11.5,68+cos(a)*(15+(i%2)*3),27+sin(a)*(15+(i%2)*3)],al(c3,.9),1.1)}
 S(pE(68,27,9,9),c3,{d:1.6,lw:1.5,ol:'#8a8a20',in:()=>soft(66,25,6,6,'#ffffff',.9)});
 [[65,37.5,6.8],[63,47.5,7.2],[60,58,7.8],[53,67.5,8.2],[43,73.5,8.6]].forEach(([x,y,r],i)=>{if(i>2)[-2.6,2.6].forEach(k=>L([x+k,y+r-1,x+k-.6,y+r+3.4],dk,1.8));S(pE(x,y,r,r),i%2?c2:c1,{d:r*.36,lw:1.6,ol:ink,in:()=>L([x-r,y+1,x,y+r*.5,x+r,y+1],al(ink,.25),.7)})});
 L([24,62,20,52,14,49],ink,1.3);L([32,61,34,51,40,47],ink,1.3);glow(14,49,3.4,c3,.8);el(g,14,49,1.5,1.5,c3,ink);glow(40,47,3.4,c3,.8);el(g,40,47,1.5,1.5,c3,ink);
 S(pT([36,80,28,84,22,80],[2.2,1.9,1.6]),dk,{d:.5,lw:1.3,ol:ink});
 S(pE(29,72,11.5,10.8),c1,{d:2.8,ol:ink,in:()=>soft(27,78,8,4.4,c2,.7)});
 eye(24,70.5,4.2,{ic:'#6a8a2a',m:0,sk:c1});eye(34,70.5,4.2,{ic:'#6a8a2a',m:0,sk:c1});blush(19.6,76.4,2.6);blush(38.4,76.4,2.6);smile(29,76.6,2.6,ink,1.2);
 S(pT([18,74,11,70,8,63],[2.2,1.9,1.6]),c1,{d:.5,lw:1.3,ol:ink});
 [[84,52],[50,36],[90,66],[40,20]].forEach(([x,y])=>{glow(x,y,3,c3,.7);el(g,x,y,.8,.8,'#ffffff')})});

// 106 Laternox – schwebt als Wegweiser voran; sein Hinterleib ist eine echte Laterne
def(106,({c1,c2,c3})=>{const ink='#1a241a',mt='#3a3a30';
 g.save();const q=g.createLinearGradient(58,64,10,92);q.addColorStop(0,al(c3,.55));q.addColorStop(1,al(c3,0));g.fillStyle=q;g.beginPath();g.moveTo(52,58);g.lineTo(0,70);g.lineTo(0,96);g.lineTo(40,96);g.lineTo(64,72);g.closePath();g.fill();g.restore();
 glow(60,66,24,c3,.6);soft(50,91,14,2.2,'#1a1226',.3);
 [-1,1].forEach(d=>{g.save();g.lineWidth=1;el(g,50+d*17,30,13,6,al('#ffffff',.55),al('#8a9a8a',.9),d*-.6);el(g,50+d*19,39,9,4.4,al('#ffffff',.4),al('#8a9a8a',.7),d*-.25);g.restore()});
 [[26,18,22,14],[76,16,80,12],[84,28,89,26]].forEach(p=>L(p,al('#ffffff',.7),.9));
 L([52,56,50,66,46,70],ink,1.4);L([56,54,62,52],ink,1.4);
 S(pP([54,51,64,51,65,54,53,54]),mt,{d:.5,lw:1.2});
 S(pC([52,54,66,54,71,62,69,74,59,79,49,74,47,62]),c3,{d:1.6,lw:1.6,ol:'#6a6a20',in:()=>{soft(58,64,9,10,'#ffffff',.9);[[53,54,49,66,53,78],[59,54,59,79],[65,54,69,66,65,78]].forEach(p=>L(p,mt,1.1));L([47,63,59,65,71,63],mt,1);L([49,72,59,74,69,72],mt,1)}});
 S(pP([55,78,63,78,61,82,57,82]),mt,{d:.5,lw:1.2});
 S(pE(47,48,8.4,7.6),c1,{d:2,ol:ink,in:()=>soft(45,51,5,3.4,c2,.6)});
 S(pT([43,50,31,52,21,47],[2.1,1.8,1.5]),ink,{d:.4,lw:1});L([21,47,16,45],ink,1.6);L([21,47,17,49.6],ink,1.2);
 S(pE(38,37,9.4,8.8),c1,{d:2.2,ol:ink});
 S(pC([28,33,37,23,'k',41,16,46,27,49,33,38,31]),c2,{d:1,lw:1.5,ol:ink});L([41,16,45,12],'#d8563a',1.4);
 L([33,30,28,22,23,20],ink,1.1);el(g,23,20,1.3,1.3,c3,ink);
 eye(33.4,38.4,3.3,{far:1,ic:'#8aa030',m:0,sk:c1});eye(40.6,38,4,{ic:'#8aa030',m:0,sk:c1});smile(36,43.4,2.2,'#d8e8c0',1);
 g.save();g.shadowColor=c3;g.shadowBlur=5;L([6,58,18,58],c3,2);L([10,54,5.4,58,10,62],c3,2);g.restore();
 [[14,14],[84,56],[30,8],[90,80]].forEach(([x,y])=>spark(x,y,1.5,'#ffffff'))});

// 107 Fledri – schläft kopfüber am Ast, in die Flügel gewickelt; ein Fuss rutscht schon
def(107,({c1,c2,c3})=>{const ink='#1e1638',dk=sh(c1,-.25),br='#8a6040';
 S(pT([-2,10,30,8,62,11,98,8],[3.6,3.4,3.2,2.8]),br,{d:1.2,lw:1.6,in:()=>{[[10,9,22,9.4],[40,10,54,10.6],[70,9.6,84,9]].forEach(p=>L(p,al('#3a2414',.5),.6))}});
 leafS(78,8,9,3.4,-.6,'#6aae52');leafS(20,9,8,3,-2.4,'#6aae52');
 L([44,12,45,24],c1,2.4);[-1.6,0,1.6].forEach(k=>L([44+k,7,44+k,12],ink,1.1));
 L([53,25,55,18],c1,2.4);[-1.4,0,1.4].forEach(k=>L([55+k,18,55.6+k*1.3,14.6],ink,1));
 [[59,13,62,11],[60,17,64,16.4]].forEach(p=>L(p,al('#ffffff',.85),.9));
 S(pC([37,24,48,22,59,24,64,44,58,60,48,64,38,60,32,44]),c2,{d:2.6,ol:ink,in:()=>{[[48,23,40,58],[48,23,56,58],[42,24,34,46],[54,24,62,46]].forEach(p=>L(p,al(ink,.4),.7));L([48,23,48,63],al(ink,.7),1.1)}});
 claw(42,25,-1.2,2.4,'#f0e6d0');claw(54,25,-1.9,2.4,'#f0e6d0');
 S(pC([39,72,'k',35,86,46,76]),c1,{d:1,lw:1.6,ol:ink,in:()=>S(pC([40,74,'k',37.4,82,44,76]),'#f0a8c8',{lw:0,d:0,e:0,rim:0})});
 S(pC([50,76,'k',61,86,57,72]),c1,{d:1,lw:1.6,ol:ink,in:()=>S(pC([52,76,'k',58.6,82,56,74]),'#f0a8c8',{lw:0,d:0,e:0,rim:0})});
 S(pE(48,66,12,10.4),c1,{d:2.6,ol:ink,in:()=>furTex(38,58,58,62,8,'#ffffff',.4,2.6,-1.57)});
 shut(42.6,68.6,3,ink,1.5,-1);shut(53.4,68.6,3,ink,1.5,-1);blush(39,64.6,2.6);blush(57,64.6,2.6);
 S(pE(48,61.6,2,1.6),'#4a1430',{d:0,e:0,lw:1,rim:0});fang(46.8,62.6,1.6,.6,PI);
 g.save();g.lineWidth=.8;el(g,56,58,4,4,al('#cfeeff',.5),al('#ffffff',.95));el(g,54.8,56.8,.9,.9,'#ffffff');g.restore();
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.5;g.lineJoin='round';[[70,56,7],[77,68,9],[84,82,11]].forEach(([x,y,s])=>{g.font='bold '+s+'px sans-serif';g.strokeText('z',x,y);g.fillText('z',x,y)});g.restore();
 S(pC([28,34,'k',30,38,28,40,26,38]),'#8ad0ff',{d:.3,lw:.9,ol:'#2a6aa8'});
 spark(14,40,2,c3);spark(20,62,1.4,c3)});

// 108 Nachtschwinge – riesige Lauscher, weite Schwingen; sie hört jeden Herzschlag im Dunkeln
def(108,({c1,c2,c3})=>{const ink='#120c2a',dk=sh(c1,-.25),ear=d=>{S(pC([48+d*4,34,'k',48+d*21,6,48+d*13,38]),c1,{d:1.6,lw:1.8,ol:ink});S(pC([48+d*7,33,'k',48+d*18.6,13,48+d*12,35]),'#d890c8',{lw:0,d:.8,e:0,rim:0,sc:c2});[20,26].forEach(y=>L([48+d*(8+(34-y)*.34),y,48+d*(14+(34-y)*.2),y+1],al(ink,.4),.6))};
 glow(48,46,40,c2,.2);
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al('#ffffff',.6-i*.16);g.lineWidth=1.1;g.beginPath();g.arc(48,48,26+i*7,PI*.3,PI*.7);g.stroke();g.restore()}
 batWing(40,50,20,29,[[2,33],[5,52],[16,66]],c1,c2,{end:[37,60],ol:ink});
 batWing(56,50,76,29,[[94,33],[91,52],[80,66]],c1,c2,{end:[59,60],ol:ink});
 [43,53].forEach(x=>{L([x,72,x,78],c1,2.2);[-1.6,0,1.6].forEach(k=>L([x,78,x+k,81],ink,1))});
 S(pC([40,48,48,44,56,48,58.5,62,52,74,48,76,44,74,37.5,62]),c1,{d:2.8,ol:ink,in:()=>{soft(48,60,7,10,sh(c1,.3),.7);furTex(40,48,56,72,16,'#ffffff',.35,3,1.57)}});
 ear(-1);ear(1);
 S(pE(48,40,11.5,10.4),c1,{d:2.4,ol:ink});
 eye(42.8,40,3.5,{ic:c3,lid:[-.85,-.25],sk:c1,glow:c3,pup:'s'});eye(53.2,40,3.5,{ic:c3,lid:[-.25,-.85],sk:c1,glow:c3,pup:'s'});
 S(pC([46.4,44.4,48,43,49.6,44.4,48,46.2]),'#2a1a3a',{d:0,e:0,lw:.7,rim:0});L([44.4,47.6,48,49,51.6,47.6],ink,1);fang(45.6,48,2.2,.8);fang(50.4,48,2.2,.8);
 g.save();g.shadowColor=c3;g.shadowBlur=5;g.lineJoin='miter';g.strokeStyle=c3;g.lineWidth=1.4;g.beginPath();[[4,86],[18,86],[22,79],[27,92],[31,83],[34,86],[46,86]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();
 heart(54,86,3,c3);heart(88,82,2.4,c3);dash(88,82,6,0,TAU,al(c3,.7),.8);dash(88,82,10,PI*.8,PI*1.6,al(c3,.45),.8);
 [[10,14],[86,12],[72,84]].forEach(([x,y])=>spark(x,y,1.5,'#c8b8ff'))},[.94,0,0]);

// 109 Schlängli – bäumt sich auf und zischt furchterregend. Der Schmetterling bleibt einfach sitzen
def(109,({c1,c2,c3})=>{const ink='#1e3a14',bl=mix(c1,'#fffbe0',.6);
 gsh(58,26);
 const sp=[88,82,74,88,58,84,58,74,70,71,72,61,60,55,49,49,45,40],w=[1.4,3,4.6,5,5.2,5.2,5,4.8,4.6];
 serpBody(sp,w,c1,bl,{pat:t=>{for(let i=4;i<42;i+=5)L([t.L[i][0],t.L[i][1],t.R[i][0],t.R[i][1]],al(c2,.85),2.2)}});
 rot(86,76,-.2,()=>{g.save();g.lineWidth=.7;el(g,-2.6,-2,3,2.2,'#ff9ac8',OL('#ff9ac8'),.5);el(g,2.6,-2,3,2.2,'#ff9ac8',OL('#ff9ac8'),-.5);el(g,-2,1.4,2,1.5,'#ffc8e0',OL('#ff9ac8'),-.3);el(g,2,1.4,2,1.5,'#ffc8e0',OL('#ff9ac8'),.3);g.restore();L([0,-3,0,3],ink,1.1);L([0,-3,-1.6,-6],ink,.5);L([0,-3,1.6,-6],ink,.5)});
 S(pE(42,31,11,10),c1,{d:2.6,in:()=>{soft(40,38,8,4,bl,.8);scales(36,20,54,30,3,ink,.25)}});
 S(pC([33,33,40,31,48,34,46,42,39,44,34,40]),'#4a1420',{d:0,e:0,lw:1.3,rim:0,in:()=>el(g,40,42,4,2,'#f08a9a')});fang(36,33,2.4,.8);fang(44.6,33.6,2.4,.8);
 L([38,42,30,45,26,43],'#e0405a',1.1);L([30,45,26,47.6],'#e0405a',1.1);
 eye(36,26,3.7,{ic:'#c8a020',m:0,sk:c1});eye(46,25.6,4.2,{ic:'#c8a020',m:0,sk:c1});L([32,21.6,38.6,23],ink,1.4);L([43,22.6,50,20.6],ink,1.4);blush(50,32,2.8);
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.5;g.lineJoin='round';[[22,34,10,-.2],[14,26,8,.2],[8,20,6.4,-.1]].forEach(([x,y,s,a])=>{g.save();g.translate(x,y);g.rotate(a);g.font='bold '+s+'px sans-serif';g.strokeText('s',0,0);g.fillText('s',0,0);g.restore()});g.restore();
 S(pC([58,22,'k',60,26,58,28,56,26]),'#8ad0ff',{d:.3,lw:.9,ol:'#2a6aa8'})});

// 110 Kobrax – frontal aufgerichtet, der Nackenschild weit gespreizt: die Maus erstarrt
def(110,({c1,c2,c3})=>{const ink='#16300e',bl=mix(c1,'#fffbe0',.55);
 glow(48,34,36,c3,.22);
 for(let i=0;i<3;i++)dash(48,34,30+i*6,0,TAU,al(c3,.6-i*.16),.9);
 gsh(50,32);
 S(pT([70,82,82,80,89,71],[3.4,2.2,1]),c1,{d:.8});
 S(pE(48,81,25,7),c1,{d:2.4,in:()=>{for(let i=0;i<7;i++)L([26+i*7.4,74,28+i*7.4,88],al(c2,.8),2);scales(22,74,74,88,3,ink,.22)}});
 S(pE(48,73,18,6),c1,{d:2,in:()=>{for(let i=0;i<5;i++)L([33+i*7.4,67,35+i*7.4,79],al(c2,.8),2)}});
 S(pT([48,72,48,58,48,46],[7.4,6.8,6.2]),c1,{d:1.6,in:()=>{g.fillStyle=bl;g.fillRect(44,44,8,30);for(let i=0;i<7;i++)L([44,48+i*4,52,48+i*4],al(ink,.4),.6)}});
 S(pC([48,11,64,15,76.5,30,74.5,46,62,56,54,60,48,62,42,60,34,56,21.5,46,19.5,30,32,15]),c1,{d:3.2,in:()=>{S(pC([44,40,52,40,53,62,43,62]),bl,{lw:0,d:0,e:0,rim:0});for(let i=0;i<6;i++)L([43.5,43+i*3.4,52.5,43+i*3.4],al(ink,.4),.6);
  [31.5,64.5].forEach(x=>{g.save();g.lineWidth=1.2;el(g,x,36,6.6,8,c3,ink);el(g,x,36,3.6,4.6,c2,ink);el(g,x,36,1.4,2,ink);g.restore()});scales(20,12,76,30,3.4,ink,.22)}});
 S(pC([48,17,56,21,58.5,30,54.5,38.5,48,41,41.5,38.5,37.5,30,40,21]),sh(c1,.12),{d:2,in:()=>soft(48,38,6,3.4,bl,.8)});
 eye(43.2,28,3.2,{ic:c3,pup:'s',lid:[-.85,-.2],sk:c1,glow:c3});eye(52.8,28,3.2,{ic:c3,pup:'s',lid:[-.2,-.85],sk:c1,glow:c3});
 el(g,46.2,34.4,.6,.8,ink);el(g,49.8,34.4,.6,.8,ink);L([43.6,37,48,38.4,52.4,37],ink,1);
 L([48,38.6,48,45],'#e0405a',1.3);L([48,45,45.6,48.4],'#e0405a',1.1);L([48,45,50.4,48.4],'#e0405a',1.1);
 S(pE(11,84,5.4,3.8),'#c0b8b0',{d:1,lw:1.3});el(g,7.4,80.6,1.8,1.8,'#c0b8b0',OL('#c0b8b0'));el(g,7.2,83.4,.8,.8,ink);L([16,85,21,86,22,83],'#a09890',.8);
 [[4,74,2,71],[9,73,9,69.6],[14,74,16,71]].forEach(p=>L(p,al('#ffffff',.9),1))});

// 111 Eiszapf – baumelt zwischen echten Eiszapfen von der Höhlendecke; an der Nase hängt ein Tropfen
def(111,({c1,c2,c3})=>{const ink='#22426a';
 S(pC(['k',-2,-2,'k',98,-2,'k',98,9,80,13,60,9,40,14,20,10,'k',-2,12]),'#5a5a72',{d:1.6,lw:1.6,in:()=>{[[10,2,24,5],[40,4,56,3],[70,6,88,3]].forEach(p=>L(p,al('#1e1e30',.4),.7))}});
 [[16,10,24,3.2],[28,12,13,2.3],[72,11,28,3.6],[84,10,15,2.5],[62,9,9,1.8]].forEach(([x,y,h,w])=>crys(x,y,h,w,PI,'#cfeeff'));
 const sp=[52,6,56,15,46,21,50,32,50,48,50,62,46,74,36,79,29,73],w=[3,4.4,5,5.4,5.2,4.8,4.4,4.2,4];
 serpBody(sp,w,c1,c3,{pat:t=>{for(let i=6;i<40;i+=6)L([t.L[i][0],t.L[i][1],t.R[i][0],t.R[i][1]],al('#ffffff',.8),1.8)}});
 [[55,30,.9],[55.6,42,1.1],[55,54,1.3]].forEach(([x,y,a])=>crys(x,y,5.4,1.5,a,c2));
 serpHead(27,71,6.8,c1,{ic:'#3ab0e0',m:1,pup:'r',jc:c3,top:()=>{crys(29,65,5,1.4,-.2,'#e8fbff');crys(32.6,66,4,1.2,.3,c2)}});
 wdrop(15.6,75,1.7);wdrop(16,84,1.1);g.save();g.lineWidth=.9;el(g,17,90,7,1.6,al('#cfeeff',.6),al('#ffffff',.9));g.restore();
 blush(27,74.6,2.2);
 [[66,50],[36,40],[80,60],[10,40]].forEach(([x,y])=>spark(x,y,1.6,'#ffffff'))});

// 112 Frostwyrm – taucht in Bögen durch den Schneesturm wie ein Delfin durchs Meer
def(112,({c1,c2,c3})=>{const ink='#1e3a6a',band=t=>{for(let i=5;i<42;i+=6)L([t.L[i][0],t.L[i][1],t.R[i][0],t.R[i][1]],al(c2,.8),2.2)},fl=(x,y,r)=>{g.save();g.strokeStyle='#ffffff';g.lineWidth=r*.3;for(let i=0;i<3;i++){const t=i*PI/3+.3;g.beginPath();g.moveTo(x-cos(t)*r,y-sin(t)*r);g.lineTo(x+cos(t)*r,y+sin(t)*r);g.stroke()}g.restore()};
 for(let i=0;i<16;i++){const x=10+R()*86,y=4+R()*60;L([x,y,x-7-R()*5,y+2.6],al('#ffffff',.65),.9)}
 S(pC([-2,93,-2,70,16,64,34,72,52,66,72,74,98,68,98,93]),'#dcecfa',{d:1.4,lw:1.4,ol:'#7aa0cc'});
 S(pC([84,60,'k',97,50,93,62,'k',98,72,86,68]),c2,{d:1,lw:1.4,ol:ink});
 const a1=[90,80,85,54,71,44,59,56,55,80],w1=[4.6,6.2,7,7,6.4];
 S(pC([80,50,'k',76,34,70,42,'k',64,32,62,46]),c2,{d:1,lw:1.4,ol:ink,in:()=>[[76,37,74,46],[66,35,66,45]].forEach(p=>L(p,al('#ffffff',.6),.6))});
 serpBody(a1,w1,c1,c3,{pat:band});
 const a2=[46,82,41,58,31,42,21,37],w2=[6.6,7,6.6,5.8];
 S(pC([40,50,'k',42,34,34,40,'k',32,28,27,38]),c2,{d:1,lw:1.4,ol:ink,in:()=>[[40,38,38,46],[32,31,31,39]].forEach(p=>L(p,al('#ffffff',.6),.6))});
 serpBody(a2,w2,c1,c3,{pat:band});
 serpHead(17,35,8,c1,{ic:'#3ab0e0',m:1,pup:'r',jc:c3,top:()=>{crys(21,28,7,1.7,.3,'#e8fbff',{gl:1});crys(25,30,5,1.4,.7,c2)}});
 L([6,38,2,42,4,46],c3,.9);L([8,40,6,45,9,48],c3,.9);
 S(pC([-2,93,-2,81,20,77,44,83,66,79,98,83,98,93]),'#ffffff',{d:1.4,lw:1.4,ol:'#7aa0cc'});
 [[46,80,6],[56,79,5],[90,80,5.4],[38,82,4]].forEach(([x,y,r])=>soft(x,y,r,r*.8,'#ffffff',.95));
 [[50,20,2.6],[82,24,2.2],[12,14,2],[60,8,1.8],[94,40,2]].forEach(a=>fl(...a))});

// 113 Kohlchen – glimmt behaglich mit Schal im Schnee; zwei Vögelchen wärmen sich an ihm
def(113,({c1,c2,c3})=>{const ink='#1a1012',sn='#f4faff',gl=p=>{g.save();g.shadowColor=c3;g.shadowBlur=5;L(p,c3,1.5);L(p,'#ffe890',.5);g.restore()},bird=(x,d)=>{S(pE(x,82,5,4.4),'#8ab8e8',{d:1,lw:1.3});S(pC([x+d*4,80,'k',x+d*8,81,x+d*4,83]),'#ffb84a',{d:.3,lw:.9});el(g,x+d*2,80.6,.8,.8,ink);soft(x+d*2.6,83,1.8,1.2,'#ff8a8a',.6);L([x-d*4,83,x-d*8,80],'#6a98c8',1.6)};
 glow(48,64,36,c3,.45);
 g.save();g.lineWidth=.8;el(g,48,88,30,3.6,al('#8a6a50',.5),0);g.restore();
 S(pC([-2,93,-2,81,8,77,20,82,25,93]),sn,{d:1.2,lw:1.3,ol:'#8ab0d8'});S(pC([71,93,76,82,88,77,98,81,98,93]),sn,{d:1.2,lw:1.3,ol:'#8ab0d8'});
 [[40,38,38,32,41,27],[48,34,46,28,49,23],[57,38,59,32,56,27]].forEach(p=>L(p,al('#ffffff',.6),1.1));
 fire(50,48,6.4,14,.1);
 S(pE(40,86.5,5.4,2.6),sh(c1,-.3),{d:.6,lw:1.3,ol:ink});S(pE(57,86.5,5.4,2.6),sh(c1,-.3),{d:.6,lw:1.3,ol:ink});
 S(pC(['k',29,64,'k',36,50,'k',52,46,'k',66,54,'k',71,70,'k',62,85,'k',38,85,'k',27,76]),c1,{d:3,ol:ink,in:()=>{[[36,50,44,60,29,64],[44,60,52,46],[44,60,60,64,66,54],[60,64,62,85],[44,60,38,85]].forEach(p=>L(p,al('#000000',.35),.7));gl([34,56,38,60,35,64]);gl([58,52,61,57]);gl([40,80,46,82,50,79]);gl([62,74,65,78]);soft(48,70,12,8,c3,.25)}});
 S(pC([28,66,48,71,71,66,71,73,48,78.5,28,73]),'#d8563a',{d:1.2,lw:1.5,in:()=>{g.fillStyle='#ffffff';for(let i=0;i<6;i++)g.fillRect(31+i*7.4,62,2.8,20)}});
 S(pP([59,75,66,74,67.6,87,61,87.6]),'#d8563a',{d:1,lw:1.4,in:()=>{g.fillStyle='#ffffff';g.fillRect(58,79,10,2.4);g.fillRect(58,84,10,2.4)}});
 eye(42,58.6,4.2,{ic:c3,m:0,sk:c1,glow:c3,ol:ink});eye(56,58.6,4.2,{ic:c3,m:0,sk:c1,glow:c3,ol:ink});smile(49,64.6,3,'#ffb060',1.3);blush(36.6,63.4,2.6);blush(61.4,63.4,2.6);
 bird(14,1);bird(84,-1);
 for(let i=0;i<6;i++)el(g,30+R()*36,22+R()*20,.6,.6,R()>.5?c3:'#ffe890')});

// 114 Glutgolem – steht mit verschränkten Armen Wache vor seinem Vulkan
def(114,({c1,c2,c3})=>{const ink='#140c10',lv=p=>{g.save();g.shadowColor=c3;g.shadowBlur=6;L(p,c3,1.8);L(p,'#ffe890',.6);g.restore()},rk=(pts,c,inn)=>{const p=[];for(let i=0;i<pts.length;i+=2)p.push('k',pts[i],pts[i+1]);S(pC(p),c,{d:2.4,ol:ink,in:inn})};
 S(pP([58,91,71,50,81,50,97,91]),'#5a4a4c',{d:2,lw:1.6,ol:ink,in:()=>{lv([75,52,73,64,77,76,74,90]);lv([79,52,83,62,82,72])}});
 fire(76,51,5.4,13,0);[[80,32,5],[84,24,6],[90,16,5]].forEach(([x,y,r])=>soft(x,y,r,r*.8,'#4a4048',.6));
 glow(42,56,34,c3,.3);gsh(44,34);
 rk([28,68,44,66,46,89,24,89],sh(c1,-.15),()=>lv([36,72,34,80]));rk([46,66,60,68,65,89,44,89],c1,()=>lv([54,72,57,80,54,86]));
 rk([21,40,44,33,67,40,65,66,44,73,23,66],c1,()=>{lv([34,40,40,46,36,50]);lv([54,40,58,46]);L([44,34,44,48],al('#000000',.4),.8)});
 rk([8,40,23,35,28,50,15,57],c2,()=>lv([14,42,19,48]));rk([62,35,80,40,77,55,62,52],c2,()=>lv([70,40,72,48]));
 rk([13,53,40,57,57,50,61,59,40,65,15,63],sh(c1,.14),()=>{L([40,57,40,65],al('#000000',.4),.8);lv([22,58,30,60,34,58])});
 rk([53,47,66,47,69,58,56,61],c2,()=>{[57.6,61.6].forEach(x=>L([x,48,x+1,54],al('#000000',.5),.7))});
 rk([18,60,30,58,32,68,20,70],c2);
 fire(44,22,6.4,13,0);fire(14,37,4,8,-.2);fire(72,37,4,8,.2);
 rk([33,22,53,20,59,32,51,41,36,41,29,32],c2,()=>{L([33,22,44,28,53,20],al('#000000',.4),.7)});
 g.save();g.shadowColor=c3;g.shadowBlur=6;F(pP([35.6,29.6,43,31,42.4,34,36.4,33.2]),'#ffe890');F(pP([52.4,29.6,45.6,31,46.2,34,51.6,33.2]),'#ffe890');g.restore();
 L([34,27.4,43.6,29.6],ink,1.6);L([54,27.4,45,29.6],ink,1.6);lv([39,37.4,43,36.4,47,37.6,49.6,36.6]);
 for(let i=0;i<8;i++)el(g,10+R()*60,6+R()*24,.6,.6,R()>.5?c3:'#ffe890')});

// 115 Funkspatz – hockt aufgeplustert auf der Stromleitung; sein Gezwitscher knistert
def(115,({c1,c2,c3})=>{const ink='#4a3a10',wire='#2a2a3a',br='#8a5a2a',zf=(x,y,a,l,c)=>S(pC(tr([0,-2,'k',l*.4,-3,'k',l*.35,-.6,'k',l,-1,'k',l*.5,1.6,'k',l*.55,3.4,'k',0,2],x,y,a)),c,{d:.6,lw:1.3});
 g.fillStyle='#6a5040';g.fillRect(3,38,3.4,56);g.fillRect(-1,42,12,2.4);g.fillRect(89.6,38,3.4,56);g.fillRect(85,42,12,2.4);
 L([-2,46,48,53,98,46],wire,1);L([-2,64,24,70,48,72,72,70,98,64],wire,1.5);
 glow(48,58,26,c3,.4);
 [[18,68.6],[78,68.6]].forEach(([x,y])=>{glow(x,y,4,c3,.8);spark(x,y,2.6,'#ffffff')});bolt([24,70,28,66,30,72,34,68],c3,1.1);bolt([62,69,66,73,68,67,72,70],c3,1.1);
 [[60,62,.5],[61,58,.2],[60,54,-.1]].forEach(([x,y,a],i)=>zf(x,y,a,14,i%2?c1:c2));
 L([44,68,44,73],'#e88a2a',1.8);L([52,68,52,73],'#e88a2a',1.8);[[44],[52]].forEach(([x])=>[-2,0,2].forEach(k=>L([x,72.4,x+k,74.6],'#e88a2a',1.1)));
 const p=[];for(let i=0;i<26;i++){const a=i/26*TAU,r=i%2?12.6:15+R()*2;p.push('k',48+cos(a)*r,56+sin(a)*r*.95)}
 S(pC(p),c1,{d:3,in:()=>{soft(46,62,9,6,'#fffbe0',.9);S(pC([40,42,48,40,56,42,54,47,48,46,42,47]),br,{lw:0,d:0,e:0,rim:0})}});
 S(pC([56,52,'k',68,54,61,58,'k',66,63,56,63]),c2,{d:1,lw:1.4,in:()=>[[58,55,64,55.6],[58,59,63,60.6]].forEach(q=>L(q,al(ink,.4),.6))});
 [[44,43,-1.9],[48,42,-1.5],[52,43,-1.15]].forEach(([x,y,a],i)=>zf(x,y,a,9+(i==1)*3,i==1?c3:c2));
 eye(41.4,52,4,{ic:'#3a2a10',m:0,sk:c1});eye(52,51.6,4.4,{ic:'#3a2a10',m:0,sk:c1});soft(37,57.4,2.6,2,br,.7);soft(57,57.4,2.6,2,br,.7);
 S(pC([43.6,56.4,46.6,54.6,49.6,56.4,46.6,57.6]),'#e88a2a',{d:.4,lw:1.1});S(pC([44.4,57.6,48.8,57.6,46.6,61.4]),'#7a2a20',{d:0,e:0,lw:1,rim:0});
 bolt([32,46,26,42,29,39,22,35],c3,1.3);bolt([30,54,22,54,24,50,16,49],c3,1.1);note(20,26,2,'#ffffff');
 [[70,40],[78,52],[14,60]].forEach(([x,y])=>spark(x,y,1.6,c3))});

// 116 Donnervogel – jagt mit Donnerschrei vor der Gewitterwand her
def(116,({c1,c2,c3})=>{const ink='#1e1e36',zf=(x,y,a,l,c)=>S(pC(tr([0,-2.6,'k',l*.4,-3.6,'k',l*.35,-.8,'k',l,-1,'k',l*.5,2,'k',l*.55,4,'k',0,2.6],x,y,a)),c,{d:.8,lw:1.4,ol:ink});
 puffs([[76,20,12],[61,24,9],[89,26,9],[74,31,11],[92,15,7],[56,16,6]],75,24,'#5a5a78',{n:36,d:2.4,lw:1.7,ol:'#22223a',cc:'#22223a'});
 bolt([72,40,65,52,73,54,63,72],c3,2.4);bolt([88,37,84,47,90,49,86,60],c3,1.6);
 [[58,40],[80,62],[94,66],[68,78],[54,60]].forEach(([x,y])=>L([x,y,x-2,y+5],al('#bfe8ff',.8),1));
 glow(36,48,26,c3,.3);
 fwing(42,46,-2.05,30,21,sh(c1,-.12),c2,8,{side:-1,fan:1.1,tilt:.2,ol:ink,cc:c1});
 [[60,54,.15],[61,58,.4],[59,61,.7]].forEach(([x,y,a],i)=>zf(x,y,a,22-i*3,i%2?c3:c1));
 S(pC([24,50,38,42,54,45,64,54,56,61,40,62,28,58]),c1,{d:2.8,ol:ink,in:()=>{soft(40,60,14,4.4,'#fffbe0',.9);[44,50,56].forEach(x=>L([x,47,x+2,53,x,59],al(c2,.6),1))}});
 [[38,60,30,68],[46,61,40,70]].forEach(([a,b,c,d])=>{L([a,b,c,d],'#e88a2a',2);[0,1,2].forEach(k=>claw(c-2.4+k*1.6,d+.6,2.2,2.4,'#2a2a3a'))});
 fwing(48,48,-1.02,35,24,c1,c2,9,{side:1,fan:1.2,tilt:.15,ol:ink,cc:c1});
 birdHead(25,44,9.4,c1,{ol:ink,m:2,ic:c3,bl:1.1,back:()=>[[28,37,-1.5,11],[31,38,-1.1,13],[33,40,-.7,10]].forEach(([x,y,a,l],i)=>zf(x,y,a,l,i==1?c3:c2)),
  mask:()=>S(pC([15,40,25,39,35,43,33,47,23,45,15,44]),c2,{lw:0,d:0,e:0,rim:0})});
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al('#ffffff',.9-i*.25);g.lineWidth=1.5-i*.3;g.beginPath();g.arc(12,48,6+i*5,PI*.72,PI*1.28);g.stroke();g.restore()}
 bolt([10,66,14,62,13,68,18,64],c3,1.1)},[.92,2,0]);

// 117 Pustel – segelt lachend an seinem Pusteschirm hoch über den Hügeln
def(117,({c1,c2,c3})=>{const ink='#2a4a22';
 S(pC([-2,93,-2,87,16,83,34,87,56,82,78,87,98,83,98,93]),'#7ab85a',{d:1.2,lw:1.3,in:()=>{g.fillStyle='#f4ead8';g.fillRect(60,81,3,2.6);g.fillStyle='#d8563a';g.beginPath();g.moveTo(59,81);g.lineTo(61.5,78.4);g.lineTo(64,81);g.fill();el(g,22,82.6,2,2.4,'#3a7a34')}});
 [[2,44,18,40,28,46,22,52,14,48],[62,72,80,68,92,74],[4,66,16,64,24,68]].forEach(p=>L(p,al('#ffffff',.8),1.2));
 for(let i=0;i<11;i++){const a=-PI*.93+i/10*PI*.86,x=50+cos(a)*27,y=37+sin(a)*25;L([50,38,x,y],'#ffffff',.9);for(let k=0;k<6;k++){const t=a+(k-2.5)*.42;L([x,y,x+cos(t)*5,y+sin(t)*5],al('#ffffff',.95),.7)}soft(x+cos(a)*2,y+sin(a)*2,4.4,4.4,'#ffffff',.6)}
 el(g,50,38,2,1.6,'#e8dcb8',OL('#e8dcb8'));L([50,39,49.6,54],'#e8dcb8',1.5);
 S(pC(tr([0,-1.4,5,-2.6,10,0,5,2.6,0,1.4],57,60,.4)),'#ff9a5a',{d:.5,lw:1.1});
 L([44.6,74,43,80],c1,2.4);L([54,74,56.6,79],c1,2.4);el(g,42.6,80.6,2.6,1.6,sh(c1,-.25),ink);el(g,57.2,79.6,2.6,1.6,sh(c1,-.25),ink);
 S(pC([50,52,58.5,58,58.5,68,50,76.5,41.5,68,41.5,58]),c1,{d:2.6,in:()=>soft(50,70,6,5,'#f0ffd8',.8)});
 S(pT([43,60,44.6,54,48.6,50],[2,1.8,1.5]),c1,{d:.5,lw:1.4});S(pT([57,60,55,54,51,50],[2,1.8,1.5]),c1,{d:.5,lw:1.4});
 shut(46,61.6,2.4,ink,1.4);shut(54,61.6,2.4,ink,1.4);omouth(50,65,2.8,4);blush(43.6,66,2.2);blush(56.4,66,2.2);
 [[24,20,.5],[80,30,2.2],[84,52,.9]].forEach(([x,y,a])=>{L([x,y,x+cos(a)*5,y+sin(a)*5],'#ffffff',.7);soft(x,y,2.6,2.6,'#ffffff',.8)});
 [[14,28],[76,14]].forEach(([x,y])=>spark(x,y,1.6,c3))});

// 118 Sturmpuster – bläst mit dicken Backen ein Regenwölkchen über das durstige Feld
def(118,({c1,c2,c3})=>{const ink='#2a4a22',dk=sh(c1,-.22);
 S(pC([-2,93,-2,85,20,83,40,87,45,93]),'#8a6a40',{d:1.2,lw:1.4,in:()=>{[[2,88,40,90],[0,91,42,92.4]].forEach(p=>L(p,al('#3a2414',.5),.7))}});
 [8,18,28,37].forEach(x=>{L([x,86,x,81],'#4fae4a',1.1);leafS(x,81.6,3.4,1.3,-2.4,'#6ac05a',{lw:.8});leafS(x,81.6,3.4,1.3,-.8,'#6ac05a',{lw:.8})});
 [[13,64],[19,68],[25,63],[31,68],[22,73],[15,74],[29,75]].forEach(([x,y])=>L([x,y,x-.8,y+3.6],'#8ad0ff',1.1));
 puffs([[15,52,7],[24,48.6,8.4],[33,52.6,6.6],[24,56,7.4]],24,52.6,'#c8d4e8',{n:26,d:1.8,lw:1.5,ol:'#5a6a8a',cc:'#5a6a8a'});
 el(g,20.6,52,.9,1.1,'#2a3450');el(g,26.6,52,.9,1.1,'#2a3450');el(g,23.6,55.6,1.1,1.3,'#2a3450');
 [[45,57,40,56,37,57],[45,61,41,62,38,60.6],[44,65,40,67,38,65.4]].forEach(p=>L(p,al('#ffffff',.9),1.2));
 gsh(66,26);
 S(pE(58,81.6,6.4,3),dk,{d:.6,lw:1.3});S(pE(75,81.6,6.4,3),dk,{d:.6,lw:1.3});
 S(pE(67,60,20.5,19.5),c1,{d:3.6,in:()=>soft(68,70,12,8,'#e8ffe0',.6)});
 puffs([[67,40,8.4],[57.6,43.4,6.2],[76.4,43.4,6.2],[62.6,36,5.2],[71.6,36,5.2]],67,40.6,c2,{n:28,d:1.6,lw:1.5,ol:'#7a90b0',cc:'#7a90b0'});
 S(pE(54,62,7.4,6.6),sh(c1,.16),{d:1.2,lw:1.3,in:()=>soft(53,63,5,4,'#ff8a9a',.5)});
 L([53,49.4,57.6,52,53,54.4],ink,1.5);L([70,48.6,65.4,51.4,70,54],ink,1.5);
 S(pE(47.6,62.6,2.2,3),'#2a4a22',{d:0,e:0,lw:1.1,rim:0});blush(73,59,3.2);
 S(pT([80,64,86,60,88,54],[3,2.6,2.2]),c1,{d:.8,lw:1.4});S(pT([62,72,60,77,56,78],[3,2.6,2.2]),sh(c1,.1),{d:.8,lw:1.4});
 S(pC([84,40,'k',86,44,84,46,82,44]),'#8ad0ff',{d:.3,lw:.9,ol:'#2a6aa8'});
 spark(88,16,3,c3);spark(78,10,1.6,c3)});

// 119 Krabbli – tippelt seitwärts über den Strand und winkt mit der grossen Schere
def(119,({c1,c2,c3})=>{const ink='#5a1e10',dk=sh(c1,-.25),lg=(p,c)=>S(pT(p,[2.7,2.1,1.1]),c,{d:.6,lw:1.4,ol:ink});
 S(pC([-2,93,-2,85,30,82,66,85,98,82,98,93]),'#f0e0b0',{d:1.2,lw:1.4,ol:'#a08a50',in:()=>{for(let i=0;i<30;i++)el(g,R()*96,84+R()*8,.35,.35,al(R()>.5?'#ffffff':'#8a6a30',.6))}});
 for(let i=0;i<5;i++){L([68+i*6,85.6,69+i*6,87.4],al('#8a6a30',.6),1);L([70+i*6,89,71+i*6,90.6],al('#8a6a30',.6),1)}
 [[66,58,74,58],[68,64,78,65],[66,70,74,72]].forEach(p=>L(p,al('#ffffff',.8),1.1));
 gsh(44,26);
 [[30,68,19,65,12,76],[30,72,19,74,14,85],[33,75,26,81,23,87]].forEach(p=>lg(p,dk));[[58,68,65,63,68,74],[58,72,65,71,66,82],[56,75,60,80,60,87]].forEach(p=>lg(p,dk));
 S(pT([30,61,22,57,18,51],[2.7,2.3,2]),c1,{d:.6,lw:1.4,ol:ink});
 S(pC([14,52,11,44,16,40,20,44,19,50]),c2,{d:1,lw:1.4,ol:ink});S(pC([19,52,24,49,25,43,21,46]),c2,{d:.6,lw:1.3,ol:ink});
 S(pC([26,62,34,52,54,52,62,62,58,74,44,78,30,74]),c1,{d:3,ol:ink,in:()=>{soft(44,76,14,4,c3,.8);[[36,58],[52,58],[44,56],[40,64],[50,65]].forEach(([x,y])=>el(g,x,y,1.2,1,al(c2,.9)))}});
 S(pT([58,58,67,49,70,38],[3.2,2.8,2.4]),c1,{d:.8,lw:1.5,ol:ink});
 S(pC([64,36,61,23,69,13,77,19,73,29]),c2,{d:1.6,lw:1.6,ol:ink,in:()=>hl(66,20,3,1.4,-.9,.6)});S(pC([72,36,80,32,83,21,77,25,74,31]),c2,{d:1,lw:1.5,ol:ink});
 [[56,20,6],[88,22,6]].forEach(([x,y,r],i)=>{g.save();g.strokeStyle=al('#ffffff',.85);g.lineWidth=1.1;g.beginPath();g.arc(x,y,r,i?-PI*.4:PI*.6,i?PI*.4:PI*1.4);g.stroke();g.restore()});
 L([38,54,36,44],c1,2.6);L([50,54,52,44],c1,2.6);eye(36,41,4.2,{ic:'#2a3a6a',m:0,sk:c1});eye(52,41,4.2,{ic:'#2a3a6a',m:0,sk:c1});
 L([39,65,44,68.6,49,65],ink,1.3);blush(34,65,2.8);blush(54,65,2.8);
 S(pC([8,86,12,80,18,84,16,89,10,89]),'#ffd0e0',{d:.8,lw:1.2,in:()=>[[12,81,11,88],[14.6,82,14.6,88]].forEach(p=>L(p,al('#c86a8a',.6),.5))})});

// 120 Scherenfürst – gekrönt und breitbeinig; in seiner Riesenschere zerbricht ein Anker
def(120,({c1,c2,c3})=>{const ink='#4a140a',dk=sh(c1,-.25),mt='#6a7488',gd='#ffd24a',lg=(p,c)=>S(pT(p,[3.4,2.6,1.2]),c,{d:.8,lw:1.5,ol:ink});
 gsh(50,38);
 const legs=()=>{[[28,66,14,62,8,77],[28,72,14,75,10,87],[32,76,22,82,20,89]].forEach(p=>lg(p,dk))};legs();flip(49,legs);
 S(pT([74,60,83,52,85,43],[4.2,3.8,3.4]),c1,{d:1,lw:1.6,ol:ink});
 S(pC([79,45,76,31,86,24,93,30,89,39]),c2,{d:1.6,lw:1.6,ol:ink});S(pC([87,45,95,41,96,32,91,35]),c2,{d:1,lw:1.5,ol:ink});
 [[96,22,99,19],[98,27,102,26]].forEach(p=>L(p,al('#ffffff',.9),1));
 S(pC([21,62,31,48,49,44,67,48,77,62,71,76,49,82,27,76]),c1,{d:3.6,ol:ink,in:()=>{soft(49,80,18,4.4,c3,.8);[[34,58,5,3.4],[60,56,4.4,3],[48,68,6,3.4],[66,68,3.4,2.4]].forEach(([x,y,a,b])=>el(g,x,y,a,b,al(dk,.55)));[[40,62],[56,64],[30,68]].forEach(([x,y])=>{g.lineWidth=.6;el(g,x,y,1.5,1.5,c3,ink)})}});
 [[23,58,-2.2],[28,50,-1.9],[70,50,-1.2],[75,58,-.9]].forEach(([x,y,a])=>S(pC(tr([-2.4,0,'k',0,-6,2.4,0],x,y,a+1.57)),c3,{d:.5,lw:1.2,ol:ink}));
 L([38,50,33,39],c1,2.8);L([60,50,65,39],c1,2.8);eye(32.4,36.4,3.9,{ic:'#2a3a6a',m:3,sk:c1});eye(65.6,36.4,3.9,{ic:'#2a3a6a',m:3,sk:c1});
 S(pC(['k',39,47,'k',37,34,'k',43,40,'k',49,29,'k',55,40,'k',61,34,'k',59,47]),gd,{d:1.4,lw:1.5,ol:'#8a5a10',in:()=>{g.fillStyle='#d8563a';g.fillRect(38,43,22,1.6)}});el(g,49,38,1.6,1.8,'#7ae0ff',ink);el(g,41.6,42,1,1,'#ff7aa8',ink);el(g,56.4,42,1,1,'#ff7aa8',ink);
 L([41,63,46,61.6,52,63,57,61.4],ink,1.3);
 S(pT([25,60,14,51,13,40],[4.8,4.4,4]),c1,{d:1.2,lw:1.6,ol:ink});
 rot(15,22,-.25,()=>{g.save();g.strokeStyle=mt;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.arc(0,-13,3,0,TAU);g.stroke();g.beginPath();g.moveTo(0,-10);g.lineTo(0,3);g.moveTo(-5,-6);g.lineTo(5,-6);g.stroke();g.restore()});
 rot(37,22,.5,()=>{g.save();g.strokeStyle=mt;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(0,-5);g.lineTo(0,6);g.stroke();g.beginPath();g.arc(0,-1,8,PI*.12,PI*.88);g.stroke();g.restore();[[-8,1.6,2.4],[8,1.6,.7]].forEach(([x,y,a])=>S(pC(tr([-2,0,'k',0,-4.4,2,0],x,y,a)),mt,{d:.3,lw:1}))});
 S(pC([5,41,2,23,14,10,23,18,17,31]),c2,{d:2,lw:1.7,ol:ink,in:()=>hl(9,20,4,1.6,-1,.6)});S(pC([17,41,28,35,31,21,25,25,20,33]),c2,{d:1.4,lw:1.6,ol:ink});
 spark(26,20,3.4,'#ffffff');[[30,12,34,8],[22,6,22,1]].forEach(p=>L(p,al('#ffffff',.9),1.1))},[.92,0,0]);

// 121 Sternchen – sitzt im kleinen Krater und studiert die Karte zurück zum Himmel
def(121,({c1,c2,c3})=>{const ink='#6a4a10',sp=[];for(let i=0;i<10;i++){const a=-PI/2+.12+i*PI/5,r=i%2?10.5:22;sp.push(48+cos(a)*r,60+sin(a)*r)}
 dash(106,62,62,PI*1.04,PI*1.42,al('#ffffff',.7),1);
 g.save();g.strokeStyle=al('#ffffff',.85);g.lineWidth=1;g.setLineDash([1.6,2]);g.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?3:7,x=20+cos(a)*r,y=14+sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.stroke();g.restore();
 [[8,30],[36,8],[58,14],[78,6],[90,30],[10,50]].forEach(([x,y],i)=>spark(x,y,1.4+(i%2)*.8,'#ffffff'));
 S(pE(48,85,30,6),'#8a7a6a',{d:1.2,lw:1.5,in:()=>soft(48,84,22,3.4,'#3a3028',.6)});[[18,84,2.4],[80,86,2],[26,89,1.4]].forEach(([x,y,r])=>S(pE(x,y,r,r*.8),'#9a8a7a',{d:.5,lw:1}));
 glow(48,60,28,c1,.5);
 S(pC(sp),c1,{d:3.2,sc:c2,in:()=>soft(46,56,10,10,c3,.8)});
 rot(63,53,.5,()=>{[[-4.6,-1.7,9.2,3.4],[-1.7,-4.6,3.4,9.2]].forEach(([x,y,w,h])=>{rr(g,x,y,w,h,1.4);g.fillStyle='#f6dcb4';g.fill();g.strokeStyle='#a07a50';g.lineWidth=.6;g.stroke()})});
 eye(43,58.6,3.9,{ic:'#8a5a10',m:0,sk:c1,lx:-.25,ly:-.42});eye(53.4,58.6,3.9,{ic:'#8a5a10',m:0,sk:c1,lx:-.25,ly:-.42});
 L([45.4,65.4,47,64.4,48.6,65.6,50.4,64.6],ink,1.1);blush(39,63.6,2.6);blush(57.4,63.6,2.6);wdrop(38.6,60,1.2);
 rot(31,73,-.15,()=>{S(pP([-6,-5,6,-5,6,5,-6,5]),'#fff8e0',{d:.8,lw:1.2,ol:'#8a7a50'});g.save();g.strokeStyle='#c86a3a';g.lineWidth=.7;g.setLineDash([1.2,1.2]);g.beginPath();g.moveTo(-4,3);g.quadraticCurveTo(0,2,3,-2);g.stroke();g.restore();spark(3.4,-2.6,1.6,c2);el(g,-4,3,.8,.8,'#c86a3a')})});

// 122 Astralux – trägt ein Glas voller Wünsche empor; Wunschzettel flattern hinterher
def(122,({c1,c2,c3})=>{const ol='#a8843a',wing=mix(c1,'#ffffff',.6),slip=(x,y,a)=>rot(x,y,a,()=>{S(pP([-4,-2.6,4,-2.6,4,2.6,-4,2.6]),'#fffbe8',{d:.5,lw:1,ol:'#a89868'});L([-2.6,-.8,2.6,-.8],al('#a89868',.8),.5);L([-2.6,.9,1.4,.9],al('#a89868',.8),.5)});
 glow(48,44,40,c3,.42);
 [[10,14,2.4],[24,6,3],[42,3,2],[58,4,3.2],[76,8,2.2],[88,18,2.8]].forEach(([x,y,s])=>spark(x,y,s,'#ffffff'));
 [0,1,2].forEach(i=>{feather(37,46,24-i*4,5.4,-2.75+i*.42,wing,{ol,lw:1.1});feather(59,46,24-i*4,5.4,-.39-i*.42,wing,{ol,lw:1.1})});
 S(pC([36,40,40,26,56,26,60,40,58,56,62,66,'k',57,75,53,66,'k',48,81,45,66,'k',38,73,38,58]),c1,{d:3,sc:c2,ol,in:()=>{soft(48,34,9,8,'#ffffff',.7);[[42,62],[55,60],[50,70],[44,52]].forEach(([x,y])=>spark(x,y,1.3,'#ffffff'))}});
 for(let i=0;i<5;i++){const a=-PI*.85+i/4*PI*.7;spark(48+cos(a)*14,29+sin(a)*10,1.8,c3)}
 shut(43.4,35,2.6,ol,1.3,-1);shut(52.6,35,2.6,ol,1.3,-1);smile(48,39.6,2,ol,1.1);blush(40.6,38.6,2.6);blush(55.4,38.6,2.6);
 glow(48,58,12,c3,.7);
 S(pC([42,49,54,49,57,53,57,65,54,68,42,68,39,65,39,53]),'#eaf8ff',{d:1,lw:1.4,ol:'#7a9ab8',sa:.3,in:()=>{soft(48,60,8,8,c3,.7);[[45,56,2],[51,62,2.4],[47,64,1.4],[52,55,1.4]].forEach(([x,y,s])=>spark(x,y,s,'#ffffff'));hl(42,56,1,4,0,.7)}});
 S(pP([42,45.6,54,45.6,54,49,42,49]),'#c8a060',{d:.5,lw:1.2});
 S(pT([39,46,35,55,39,61],[2.6,2.2,2]),c1,{d:.6,lw:1.4,ol});S(pT([57,46,61,55,57,61],[2.6,2.2,2]),c1,{d:.6,lw:1.4,ol});
 slip(17,62,-.3);slip(80,58,.35);slip(74,80,-.2);slip(24,84,.25);
 [[17,70,17,76],[80,66,80,72],[74,87,74,92]].forEach(p=>L(p,al('#ffffff',.8),.9));
 for(let i=0;i<8;i++)spark(8+R()*80,24+R()*60,.6+R(),R()>.5?c2:'#ffffff')});

// 123 Wurzli – mitten im Schritt ertappt: erstarrt und tut, als wäre es nur ein Baumstumpf
def(123,({c1,c2,c3})=>{const ink='#3a2414',dk=sh(c1,-.25);
 gsh(46,28);
 [[78,88],[86,86],[93,89]].forEach(([x,y])=>el(g,x,y,2.6,1.2,al('#3a2414',.5)));
 S(pT([40,76,34,84,23,88],[4.2,3.2,1.4]),dk,{d:.8,lw:1.5,ol:ink});S(pT([45,78,43,86,38,90],[3.2,2.4,1.1]),c1,{d:.6,lw:1.4,ol:ink});
 S(pT([58,74,68,75,77,66],[4.2,3.2,1.4]),c1,{d:.8,lw:1.5,ol:ink});L([70,74,74,78],c1,1.6);L([74,70,80,71],c1,1.4);
 [[72,82],[76,86],[80,80],[69,87]].forEach(([x,y])=>el(g,x,y,.9,.8,'#5a3a20'));
 S(pT([32,56,22,52,15,43],[2.8,2.3,1.6]),dk,{d:.6,lw:1.4,ol:ink});L([20,50,14,52],dk,1.6);leafS(15,43,6,2.4,-2,c2);
 S(pT([65,56,76,54,83,45],[2.8,2.3,1.6]),c1,{d:.6,lw:1.4,ol:ink});L([78,52,84,54],c1,1.6);leafS(83,45,6,2.4,-.9,c2);
 S(pC([31.5,44,64.5,44,66.5,60,64.5,79,31.5,79,29.5,60]),c1,{d:3,ol:ink,in:()=>{[[36,48,35,62,37,78],[44,50,45,76],[58,48,60,62,58,78]].forEach(p=>L(p,al(ink,.4),.8));el(g,60,70,2.4,3,al(ink,.6))}});
 S(pE(48,44,16.8,5.6),'#e8c898',{d:.8,lw:1.5,ol:ink,in:()=>{g.save();g.lineWidth=.6;[12,8,4].forEach(r=>el(g,48,44,r,r*.32,0,al('#8a5a30',.7)));g.restore()}});
 L([42,43,42,35],'#4fae4a',1.3);leafS(42,35,6,2.4,-2.4,c2);leafS(42,35,6,2.4,-.7,c2);
 L([57,43,57,39],'#f4ead8',2.2);S(pC([52,39,57,33,62,39]),'#d8563a',{d:.8,lw:1.2,in:()=>{el(g,55.4,37,.8,.8,'#ffffff');el(g,58.6,36,.7,.7,'#ffffff')}});
 eye(41,58,4.6,{ic:'#3a5a2a',m:0,sk:c1,lx:-.5});eye(54.4,58,4.6,{ic:'#3a5a2a',m:0,sk:c1,lx:-.5});
 L([43,67,45.4,66,47.8,67.2,50.2,66,52.6,67],ink,1.3);
 S(pC([64,49,'k',66,53,64,55,62,53]),'#8ad0ff',{d:.3,lw:.9,ol:'#2a6aa8'});
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.8;g.lineJoin='round';g.font='bold 15px sans-serif';g.strokeText('!',76,32);g.fillText('!',76,32);g.restore()});

// 124 Altholz – uralter Baum mit Moosbart und Gehstock; in seiner Krone piepst ein Nest
def(124,({c1,c2,c3})=>{const ink='#2a1a0e',dk=sh(c1,-.25),gd=sh(c2,-.28),bird=(x,y,d,c)=>{S(pE(x,y,3.6,3),c,{d:.6,lw:1.1});S(pC([x+d*3,y-1,'k',x+d*6,y-.2,x+d*3,y+1]),'#ffb84a',{d:.2,lw:.8});el(g,x+d*1.4,y-.8,.6,.6,ink);L([x-d*3,y+.6,x-d*6,y-1.6],sh(c,-.2),1.4)};
 gsh(48,36);
 S(pT([36,80,26,86,13,89],[5,3.6,1.4]),dk,{d:1,lw:1.5,ol:ink});S(pT([60,80,70,86,83,89],[5,3.6,1.4]),dk,{d:1,lw:1.5,ol:ink});S(pT([48,82,46,88,40,92],[3.4,2.4,1]),c1,{d:.6,lw:1.4,ol:ink});
 puffs([[48,22,16],[30,28,12],[66,28,12],[21,40,9],[75,40,9],[39,13,10],[58,13,10]],48,27,c2,{n:52,d:3.4,sc:gd,ol:OL(c2),cc:gd,ca:.6,in:()=>{[[30,24],[52,10],[70,34],[40,34],[20,42]].forEach(([x,y])=>el(g,x,y,1.4,1.4,c3))}});
 S(pE(62,31,7.4,3.2),'#b08a50',{d:.8,lw:1.2,in:()=>[[56,30,68,32],[57,32.6,67,30]].forEach(p=>L(p,al('#5a3a20',.6),.5))});
 [[58.6,28],[62,27.4],[65.4,28]].forEach(([x,y])=>{el(g,x,y,1.8,1.8,'#ffe066',OL('#ffe066'));S(pC([x-.8,y-1.6,'k',x,y-3.4,x+.8,y-1.6]),'#ff9a3a',{d:0,e:0,lw:.5,rim:0})});
 bird(84,40,-1,'#8ab8e8');bird(12,20,1,'#f09a8a');L([8,17,5,14],'#f09a8a',1.2);
 L([18,58,18,91],'#6a4a30',2.4);el(g,18,57,2.6,2.6,'#8a6040',ink);
 S(pT([35,58,25,61,19,68],[3.4,2.8,2.2]),dk,{d:.8,lw:1.5,ol:ink});
 S(pT([61,56,73,52,81,45],[3.4,2.8,2]),c1,{d:.8,lw:1.5,ol:ink});
 S(pC([36,40,60,40,62,58,67,83,29,83,34,58]),c1,{d:3.2,ol:ink,in:()=>{[[38,44,37,60,33,82],[58,44,59,60,63,82],[44,76,45,83],[52,76,51,83]].forEach(p=>L(p,al(ink,.4),.8));el(g,59,70,2,2.6,al(ink,.55))}});
 puffs([[41,49.6,3.4],[37.6,50.6,2.4],[44.6,50.6,2.4]],41,50,c2,{n:14,d:.8,lw:1.2,sc:gd});puffs([[55,49.6,3.4],[51.4,50.6,2.4],[58.4,50.6,2.4]],55,50,c2,{n:14,d:.8,lw:1.2,sc:gd});
 eye(41,55.6,3.2,{ic:'#5a8a3a',m:3,sk:c1});eye(55,55.6,3.2,{ic:'#5a8a3a',m:3,sk:c1});
 [[36,59,38.6,60],[60,59,57.4,60]].forEach(p=>L(p,al(ink,.6),.7));
 S(pC([38,64,48,61.6,58,64,57,73,'k',53,83,49,74,'k',45,81,40,72]),sh(c2,.22),{d:1.4,lw:1.4,sc:c2,in:()=>furTex(38,62,58,80,14,gd,.6,4,1.5)});
 S(pE(48,61,2.8,3.6),sh(c1,.14),{d:.8,lw:1.3,ol:ink})});

// 125 Skorpi – im Sand vergraben: nur Stachel, Augen und Scherenspitzen schauen heraus
def(125,({c1,c2,c3})=>{const ink='#4a3418',sand='#f0e0b0',sd='#dcc890',dk=sh(c1,-.2);
 spark(84,12,4,'#fff6c0');
 S(pC([-2,93,-2,81,16,71,40,65,62,68,84,76,98,82,98,93]),sand,{d:1.6,lw:1.5,ol:'#a08a50',in:()=>{[[4,84,24,78,44,80],[50,84,70,80,92,86],[20,90,40,87,60,90]].forEach(p=>L(p,al('#a08a50',.5),.7));for(let i=0;i<40;i++)el(g,R()*96,68+R()*24,.35,.35,al(R()>.5?'#ffffff':'#8a6a30',.6))}});
 [[61,61,5.6],[63.4,51,5.2],[61.6,41,4.8],[55.6,32.6,4.4],[47.6,28,4]].forEach(([x,y,r],i)=>S(pE(x,y,r,r*.92),i%2?c2:c1,{d:r*.36,lw:1.5,ol:ink,in:()=>L([x-r,y,x+r,y],al(ink,.25),.6)}));
 glow(38,32,8,c3,.45);S(pC([36,31,'k',29,40,39,34.6]),sh(c3,-.2),{d:.5,lw:1.3,ol:ink});S(pE(41,29,4.8,4.2),mix(c2,c3,.5),{d:1,lw:1.5,ol:ink});
 S(pC([29.4,41.4,'k',31,44.6,29.4,46,27.8,44.6]),'#c8f040',{d:.3,lw:.8,ol:'#4a6a10'});
 S(pC([48,73,54,65,61,62.6,69,65,75,72,62,70]),sd,{d:1,lw:1.3,ol:'#a08a50'});
 [[29,69.6],[40,67.6]].forEach(([x,y])=>{S(pE(x,y,5,4.6),c1,{d:1.2,lw:1.5,ol:ink});eye(x,y-.6,3.2,{ic:'#6a3a8a',m:0,sk:c1,lx:.4,ly:-.2})});
 S(pC([21,75,29,72.6,40,70.6,48,73.6,49,79,21,80]),sand,{d:0,e:0,lw:0,rim:0});L([21.6,75,29,72.6,40,70.6,48,73.6],'#a08a50',1.1);
 S(pC([9,80,10,71,16,68,20,73,17,79]),c2,{d:1,lw:1.4,ol:ink});S(pC([17,81,23,78,24,72,20,74.6]),c2,{d:.6,lw:1.3,ol:ink});L([7,81,24,82.6],'#a08a50',1.1);
 [[70,56,72,60],[74,52,77,55],[52,58,50,62]].forEach(p=>L(p,al('#d8c088',.9),1));
 [[12,56,18,54,22,57],[76,40,82,38,86,41]].forEach(p=>L(p,al('#ffffff',.6),1))});

// 126 Stachelkönig – thront auf der Düne, die Scheren gespreizt, der Giftstachel hängt über seinem Haupt
def(126,({c1,c2,c3})=>{const ink='#2a1a2e',dk=sh(c1,-.25),lg=p=>S(pT(p,[3,2.4,1.1]),dk,{d:.7,lw:1.4,ol:ink});
 glow(48,26,26,c3,.3);
 S(pC([-2,93,-2,85,20,79,48,75,76,79,98,85,98,93]),'#f0e0b0',{d:1.4,lw:1.5,ol:'#a08a50',in:()=>{for(let i=0;i<36;i++)el(g,R()*96,77+R()*14,.35,.35,al(R()>.5?'#ffffff':'#8a6a30',.6))}});
 const legs=()=>[[34,68,22,63,14,74],[34,72,22,71,15,82],[36,75,26,79,22,88],[40,77,33,84,31,90]].forEach(lg);legs();flip(48,legs);
 [[48,53,7.2],[48,43,6.8],[48,33,6.4],[48,24,5.8]].forEach(([x,y,r],i)=>S(pE(x,y,r*1.15,r*.8),i%2?c2:c1,{d:r*.34,lw:1.5,ol:ink,in:()=>L([x-r,y-1,x,y+1.4,x+r,y-1],al(ink,.3),.7)}));
 S(pE(48,15.6,6.4,5.6),c2,{d:1.4,lw:1.6,ol:ink,in:()=>hl(46,13,2.6,1.2,-.4,.6)});
 g.save();g.shadowColor=c3;g.shadowBlur=6;S(pC([44,18.6,'k',48,31,52,18.6]),'#e8ffb0',{d:.6,lw:1.3,ol:'#4a6a10'});g.restore();
 S(pC([48,33.6,'k',49.6,37,48,38.6,46.4,37]),c3,{d:.3,lw:.8,ol:'#4a6a10'});
 const arm=()=>{S(pT([33,66,21,60,15,50],[4.2,3.8,3.4]),c1,{d:1,lw:1.6,ol:ink});S(pC([9,52,5,38,13,27,21,33,17,44]),c2,{d:1.8,lw:1.6,ol:ink,in:()=>hl(11,36,3,1.4,-1,.5)});S(pC([17,52,25,48,28,37,23,40,19,46]),c2,{d:1.2,lw:1.5,ol:ink})};arm();flip(48,arm);
 S(pC([30,66,36,56,48,53,60,56,66,66,62,76,48,80,34,76]),c1,{d:3,ol:ink,in:()=>{[[34,66,48,62,62,66],[33,72,48,68,63,72]].forEach(p=>L(p,al(ink,.35),.8));soft(48,78,12,3.4,c2,.7)}});
 [[40,55,-.3],[48,52.6,0],[56,55,.3]].forEach(([x,y,a],i)=>S(pC(tr([-2.2,0,'k',0,-6-(i==1)*2,2.2,0],x,y,a)),'#ffd24a',{d:.5,lw:1.2,ol:'#8a5a10'}));
 eye(43,64,3.2,{ic:c3,solid:1,glow:c3,lid:[-.85,-.2],sk:c1,ol:ink});eye(53,64,3.2,{ic:c3,solid:1,glow:c3,lid:[-.2,-.85],sk:c1,ol:ink});
 [[37.6,61],[58.4,61]].forEach(([x,y])=>{glow(x,y,2,c3,.7);el(g,x,y,.9,.9,c3,ink)});
 L([44,71,46.6,73.6],ink,1.4);L([52,71,49.4,73.6],ink,1.4);
 [[30,14],[66,10],[78,30]].forEach(([x,y])=>spark(x,y,1.6,c3))});

// 127 Tintli – zuckt vor einer platzenden Blase zusammen und verschwindet fast in der eigenen Tintenwolke
def(127,({c1,c2,c3})=>{const ink='#3a1e5a',ik='#2a1e4a',tent=(p,w)=>{S(pT(p,w,26),c1,{d:1,lw:1.5,ol:ink});const s=samp(p,6);for(let i=1;i<6;i++)el(g,s[i][0],s[i][1]+.8,.9,.7,c2)};
 puffs([[68,58,14],[80,48,10],[82,67,10],[60,71,9],[72,40,8],[90,58,6]],72,57,ik,{n:40,d:2.4,lw:1.6,ol:'#140a2a',cc:'#6a5a9a',ca:.6});
 [[92,36,2.4],[86,82,2],[56,84,1.6],[96,74,1.4]].forEach(([x,y,r])=>el(g,x,y,r,r*.85,ik,'#140a2a'));
 soft(40,90,14,2.2,'#1a1226',.3);
 tent([52,58,62,62,68,72,64,80],[3.6,3,2.2,1.1]);tent([48,60,54,70,52,82,46,86],[3.6,3,2.2,1.1]);
 tent([30,58,20,60,12,68,14,76],[3.6,3,2.2,1.1]);tent([34,60,28,70,30,82,36,86],[3.6,3,2.2,1.1]);
 tent([40,62,40,72,36,78],[3.4,2.6,1.2]);tent([44,62,46,72,50,76],[3.4,2.6,1.2]);
 S(pC([40,24,54,28,58.6,43,54,58,40,62,26,58,21.4,43,26,28]),c1,{d:3.2,ol:ink,in:()=>{[[30,30,2.2],[50,32,1.8],[40,27,1.4]].forEach(([x,y,r])=>el(g,x,y,r,r*.8,al(c2,.8)));hl(32,32,5,2,-.7,.6)}});
 eye(33,43,5.6,{ic:'#3a2a6a',m:0,sk:c1,ir:.5});eye(47,43,5.6,{ic:'#3a2a6a',m:0,sk:c1,ir:.5});omouth(40,53,2.2,3.6);
 L([27,36,33,35],ink,1.2);L([47,35,53,36],ink,1.2);
 [[26,22,22,16],[40,19,40,12],[54,22,58,16]].forEach(p=>L(p,al('#ffffff',.9),1.3));
 dash(10,38,4.4,0,TAU,al('#ffffff',.9),.9);[[10,31,10,28],[16,34,18.6,32],[4,34,1.4,32],[16,43,18,45]].forEach(p=>L(p,al('#ffffff',.9),.9));
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.8;g.lineJoin='round';g.font='bold 13px sans-serif';g.strokeText('!',60,20);g.fillText('!',60,20);g.restore();
 S(pC([18,50,'k',20,54,18,56,16,54]),'#8ad0ff',{d:.3,lw:.9,ol:'#2a6aa8'})});

// 128 Krakenox – hebt ein Segelschiff aus dem Wasser und beäugt es neugierig
def(128,({c1,c2,c3})=>{const ink='#1e1040',dk=sh(c1,-.25),tent=(p,w,c=c1)=>{S(pT(p,w,30),c,{d:1.2,lw:1.6,ol:ink});const s=samp(p,8);for(let i=1;i<8;i++)el(g,s[i][0]+.8,s[i][1]+.8,1.1,.9,al(c2,.95))};
 tent([82,82,92,70,90,56,82,52],[4.6,3.8,2.8,1.4],dk);tent([10,84,4,72,8,62],[4.4,3.4,1.6],dk);
 S(pC([48,24,62,29,68.6,46,64,64,58,78,38,78,32,64,27.4,46,34,29]),c1,{d:3.6,ol:ink,in:()=>{[[38,32,3],[58,36,2.4],[48,28,1.8],[60,60,2],[36,62,2.2]].forEach(([x,y,r])=>el(g,x,y,r,r*.8,al(c2,.75)));hl(38,34,6,2.4,-.8,.5)}});
 rot(19,25,-.16,()=>{S(pC([-12,0,12,0,8,8,-8,8]),'#8a5a38',{d:1.2,lw:1.4,in:()=>L([-10,3,10,3],al('#3a2414',.5),.6)});L([0,0,0,-18],'#5a3a20',1.3);S(pP([1,-17,10,-9,1,-3]),'#ffffff',{d:.8,lw:1.1,ol:'#8a8aa0'});S(pP([-1,-15,-8,-8,-1,-3]),'#f0f0f8',{d:.6,lw:1.1,ol:'#8a8aa0'});S(pP([0,-18,5,-20,0,-22]),c3,{d:0,e:0,lw:.7,rim:0})});
 [[12,36,1.4],[24,38,1.2],[18,42,1]].forEach(([x,y,s])=>wdrop(x,y,s));
 tent([35,72,23,64,12,50,13,38,22,32],[5.2,4.4,3.6,2.8,1.6]);
 tent([62,74,76,68,80,50,72,36,64,32],[5.2,4.4,3.4,2.4,1.2]);
 eye(41,47,5.8,{ic:c3,m:0,sk:c1,lx:-.5,ly:-.35,ol:ink});eye(56,48.6,4.2,{ic:c3,lid:[-.55,-.8],sk:c1,lx:-.5,ly:-.35,ol:ink});
 L([35,39,43,38],ink,1.3);L([53,41.6,60,43.4],ink,1.3);S(pE(47.6,58.6,1.8,2.2),'#2a1040',{d:0,e:0,lw:1,rim:0});blush(60,56,2.8);
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.8;g.lineJoin='round';g.font='bold 14px sans-serif';g.strokeText('?',76,24);g.fillText('?',76,24);g.restore();
 S(pC([-2,93,-2,81,14,78,30,82,48,78,66,82,82,78,98,81,98,93]),'#5ab0e8',{d:1.6,lw:1.5,ol:'#2a6aa8',in:()=>{[[6,85,16,83,26,86],[40,87,52,84,62,87],[74,85,84,83,92,86]].forEach(p=>L(p,al('#ffffff',.8),1))}})});

// 129 Lunaris – springt bei Neumond über den dunklen Himmelskreis; im Fell stehen Sternbilder
def(129,({c1,c2,c3})=>{const ink='#14143a',dk=sh(c1,-.3);
 glow(62,30,28,c2,.28);el(g,62,30,19,19,'#16163a');g.save();g.shadowColor=c3;g.shadowBlur=6;g.strokeStyle=c3;g.lineWidth=1.3;g.beginPath();g.arc(62,30,19,-PI*.95,PI*.15);g.stroke();g.restore();
 [[92,84,1.2],[84,88,1.6],[76,86,1],[94,74,1.4]].forEach(([x,y,s])=>spark(x,y,s*1.4,c3));
 S(pT([71,56,85,60,95,73],[5,7.4,2]),c1,{d:1.6,ol:ink,in:()=>{const q=g.createLinearGradient(72,56,95,73);q.addColorStop(.2,al(c1,0));q.addColorStop(1,al(c2,1));g.fillStyle=q;g.fillRect(60,44,40,40);for(let i=0;i<6;i++)el(g,74+R()*20,54+R()*18,.5,.5,'#ffffff')}});
 S(pT([70,58,80,66,88,65],[5,3.6,2.6]),dk,{d:1,lw:1.5,ol:ink});el(g,89.6,65,3,2.2,dk,ink);
 S(pT([40,56,30,61,21,58],[4,3.2,2.6]),dk,{d:1,lw:1.5,ol:ink});el(g,19.6,57.6,3,2.2,dk,ink);
 S(pC([34,48,46,40,62,43,75,52,73,62,58,65,44,63,34,58]),c1,{d:3,ol:ink,in:()=>{soft(52,64,14,4,c2,.45);for(let i=0;i<16;i++)el(g,38+R()*34,44+R()*18,.4+R()*.3,.4+R()*.3,'#ffffff');g.save();g.shadowColor=c3;g.shadowBlur=4;const cs=[[44,50],[52,47],[58,53],[66,50],[70,57]];cs.reduce((a,b)=>{L([a[0],a[1],b[0],b[1]],al(c3,.75),.6);return b});cs.forEach(([x,y])=>spark(x,y,1.5,'#ffffff'));g.restore()}});
 S(pT([67,60,75,70,83,72],[5.4,4,3]),c1,{d:1.2,lw:1.5,ol:ink});el(g,85,72.4,3.4,2.4,c2,ink);
 S(pT([44,58,36,67,28,68],[4.4,3.4,2.8]),c1,{d:1.2,lw:1.5,ol:ink});el(g,26.4,68.4,3.4,2.4,c2,ink);
 S(pC([32,44,42,40,46,48,44,58,'k',40,64,38,57,'k',32,60,32,52]),c2,{d:1.2,lw:1.5,ol:ink,in:()=>furTex(30,42,46,62,10,'#ffffff',.5,3.4,1.4)});
 rot(27,40,.28,()=>beastHead(0,0,11,c1,{ol:ink,sn:.5,el:1.6,elean:.4,ec:c1,ei:c2,ic:'#c8a8ff',m:1,mz:c2,cheek:.3,cc:c2,pup:'s',earTuft:1,
  top:()=>{g.save();g.shadowColor=c3;g.shadowBlur=6;S(pC([-3,-9,'k',-1,-20,6,-12,'k',2,-15,0,-9]),c3,{d:.5,lw:1.1,ol:'#a08a30'});g.restore()}}));
 for(let i=0;i<10;i++)spark(4+R()*88,4+R()*40,.5+R(),R()>.5?'#ffffff':c3)});

// 130 Eisenhauer – bricht mit gesenkten Hauern mitten durch die Felswand
def(130,({c1,c2,c3})=>{const ink='#1e1614',st='#8e847c',dk=sh(c1,-.25),hf='#3a3038',rk=(x,y,r,a)=>rot(x,y,a,()=>S(pP([-r,r*.5,-r*.6,-r*.7,r*.3,-r,r,-r*.1,r*.6,r*.8]),st,{d:r*.3,lw:1.3,ol:ink}));
 S(pC(['k',45,-2,'k',99,-2,'k',99,93,'k',51,93,'k',47,72,'k',53,58,'k',45,42,'k',51,24,'k',43,10]),st,{d:2.2,ol:ink,in:()=>{[[60,6,66,22,60,30],[84,8,80,24,86,30],[88,60,94,70],[62,80,58,92],[80,74,84,90],[70,2,72,14]].forEach(p=>L(p,al(ink,.4),.8));[[50,16,98,14],[52,86,98,84]].forEach(p=>L(p,al(ink,.18),.7))}});
 S(pC(['k',50,34,'k',62,25,'k',79,31,'k',86,50,'k',79,70,'k',60,77,'k',50,64,'k',54,50]),'#16100e',{d:0,e:0,lw:1.6,ol:ink,rim:0});
 [[24,18,4,.4],[34,8,3,1.2],[10,34,3.4,2],[22,82,3.6,.8],[36,90,2.6,1.6],[8,70,2.4,.2],[40,22,2.2,2.4]].forEach(a=>rk(...a));
 [[40,30,6],[44,74,7],[36,60,5]].forEach(([x,y,r])=>soft(x,y,r,r*.8,'#e8e0d8',.6));
 gsh(40,22);
 S(pT([52,64,42,72,34,82],[5,4,3]),dk,{d:1,lw:1.6,ol:ink});S(pC(tr([0,-3.2,5,-3.6,5.4,3.6,0,3.2],34,82,2.3)),hf,{d:.6,lw:1.3});
 S(pC([46,40,62,35,75,43,77,62,67,73,48,71,40,58]),c1,{d:3,ol:ink,in:()=>{[[56,36,54,72],[66,37,65,73]].forEach(p=>L(p,c2,3));[[55,44],[55,62],[65.6,46],[65.6,64]].forEach(([x,y])=>el(g,x,y,1,1,c3))}});
 [[50,39,-.5],[56,36,-.3],[62,35,-.1],[68,37,.15]].forEach(([x,y,a])=>S(pC(tr([-2.4,1,'k',-1.4,-7,2.4,1.4],x,y,a)),c2,{d:.5,lw:1.2,ol:ink}));
 S(pT([58,66,52,78,45,86],[5.4,4.2,3.2]),c1,{d:1.2,lw:1.6,ol:ink});S(pC(tr([0,-3.4,5,-3.8,5.4,3.8,0,3.4],45,86,2.2)),hf,{d:.6,lw:1.3});
 beastHead(35,50,13,c1,{ol:ink,sn:.8,el:.5,elean:.5,ec:c1,ei:'#c8a098',ic:'#e84a2a',m:2,pup:'r',mz:sh(c1,.16),cheek:.3,cc:c2,nc:'#2a1a1e',
  pat:()=>{S(pC([30,37,40,36,46,42,40,44,32,43]),c2,{lw:0,d:0,e:0,rim:0});[[34,39],[41,40]].forEach(([x,y])=>el(g,x,y,.9,.9,c3))}});
 S(pE(14.6,52.6,3.6,4.8),sh(c1,.2),{d:.8,lw:1.4,ol:ink});el(g,13.6,51,.8,1.1,ink);el(g,14.6,54.6,.8,1.1,ink);
 horn([24,58,17,57,14,49],2.6,c3,{rs:3});horn([29,59,24,61,20,56],2,sh(c3,-.12),{rs:3});
 [[7,48,2,47,0,50],[8,56,3,58]].forEach(p=>L(p,al('#ffffff',.85),1.1));
 [[2,66,10,66],[4,74,14,73],[0,30,8,31]].forEach(p=>L(p,al('#ffffff',.8),1.1))});

// 131 Aschenschwinge – steigt lodernd aus der Asche; darunter spriesst schon frisches Gras
def(131,({c1,c2,c3})=>{const ink='#5a1408';
 glow(48,40,42,'#ff8a2a',.42);
 S(pC([18,93,25,83,40,79,56,79,71,83,78,93]),'#6e686c',{d:1.6,lw:1.5,in:()=>{for(let i=0;i<34;i++)el(g,22+R()*52,80+R()*12,.5,.5,al(R()>.5?'#ffffff':'#2a2428',.5));[[34,86],[60,88],[48,84]].forEach(([x,y])=>{glow(x,y,2.4,'#ff8a2a',.8);el(g,x,y,.8,.8,'#ffd860')})}});
 [26,33,41,56,63,70].forEach((x,i)=>{const h=5+(i%3)*2.4;S(pC([x-1.3,82+(i%2),'k',x+.8,82-h,x+1.5,82+(i%2)]),'#6ac05a',{d:.4,lw:1,ol:'#2a5a22'});L([x+2,82,x+4,79],'#6ac05a',1)});
 [[48,60,44,72,36,79,27,75],[48,60,52,72,60,79,69,75],[48,60,48,72,49,82,46,88]].forEach((p,i)=>{S(pT(p,[3,3.6,3,1],24),i==2?c1:c2,{d:1,lw:1.4,ol:ink});const n=p.length;fire(p[n-2],p[n-1]+2,3,7,i==0?-.5:i==1?.5:0,{gl:0})});
 fwing(42,46,-2.28,30,22,c1,c2,8,{side:-1,fan:1.2,tilt:.15,ol:ink,cc:c2});fwing(54,46,-.86,30,22,c1,c2,8,{side:1,fan:1.2,tilt:.15,ol:ink,cc:c2});
 fire(22,24,5.4,14,-.35);fire(74,24,5.4,14,.35);fire(12,40,4,9,-.5,{gl:0});fire(84,40,4,9,.5,{gl:0});
 S(pC([48,29,56.5,38,56.5,56,48,67,39.5,56,39.5,38]),c1,{d:2.8,ol:ink,in:()=>{S(pC([43,42,48,39,53,42,54,56,48,65,42,56]),c3,{lw:0,d:0,e:0,rim:0});[48,54,60].forEach(y=>L([44,y,48,y+2.4,52,y],al(c2,.9),1))}});
 birdHead(46.4,25.6,8.4,c1,{ol:ink,m:1,ic:'#fff6c0',bl:.9,bc:'#ffd24a',back:()=>{fire(51,20,4.4,13,.4,{gl:0});fire(47,18,3.4,10,.1,{gl:0})}});
 for(let i=0;i<12;i++)el(g,8+R()*80,4+R()*56,.5+R()*.6,.5+R()*.6,R()>.5?c3:'#ff8a2a')},[.94,0,0]);

// 132 Abyssal – im Dunkel leuchtet nur der Köder; das Fischlein folgt ihm verzückt Richtung Maul
def(132,({c1,c2,c3})=>{const ink='#060a1e',dk=sh(c1,-.45);
 soft(54,52,48,42,'#060a1e',.6);
 S(pC([80,50,'k',95,41,91,56,'k',95,71,80,62]),c2,{d:1,lw:1.5,ol:ink,in:()=>[[82,56,92,46],[82,56,92,56],[82,56,92,66]].forEach(p=>L(p,al(ink,.5),.6))});
 [[56,31,-.3],[63,31.6,-.1],[70,34,.15]].forEach(([x,y,a])=>S(pC(tr([-2.6,1,'k',0,-8,2.6,1.4],x,y,a)),c2,{d:.5,lw:1.3,ol:ink}));
 S(pC([34,40,50,30,70,34,82,48,82,62,70,76,50,80,36,70]),c1,{d:3.6,ol:ink,sc:dk,in:()=>{soft(34,48,14,20,c3,.3);[[62,44,2.2],[70,56,1.8],[60,66,2],[74,44,1.4]].forEach(([x,y,r])=>el(g,x,y,r,r*.85,al(c2,.8)));scales(54,34,84,74,3.4,ink,.3)}});
 S(pC([62,60,'k',74,70,64,72,'k',60,78,56,66]),c2,{d:.8,lw:1.4,ol:ink});
 S(pC([28,49,42,45,54,53,48,70,35,74,27,62]),'#0a0410',{d:0,e:0,lw:1.7,ol:ink,rim:0,in:()=>soft(44,62,8,7,'#5a1a4a',.6)});
 [[31,49.4,.1],[35.4,48.2,.05],[40,47,0],[44.6,48.2,-.1],[49,50.6,-.25]].forEach(([x,y,a],i)=>fang(x,y,6.4-(i%2)*1.6,1,a));
 [[31,70.4,PI-.15],[35.6,72.6,PI-.05],[40.6,72.6,PI+.1],[45.4,70,PI+.25]].forEach(([x,y,a],i)=>fang(x,y,5.6-(i%2)*1.4,1,a));
 eye(54,41,3.2,{ic:c3,solid:1,glow:c3,lid:[-.15,-.8],sk:c1,ol:ink});
 L([58,32,50,13,32,12,21,28],c2,1.7);L([58,32,50,13,32,12,21,28],al(c3,.5),.6);
 glow(20,32,16,c3,.9);glow(20,32,7,'#ffffff',.9);el(g,20,32,3.2,3.2,'#f4fffb',c3);spark(20,32,4.4,'#ffffff');
 flip(9,()=>fishy(9,52,.42,.35,'#ff9a5a','#ffd8a0',{face:()=>{eye(-10,-1.6,3,{ic:'#ff5a8a',m:0,sk:'#ff9a5a'});L([-15,2,-12.4,3.6],'#5a2a10',1.6)}}));
 heart(8,42,1.8,'#ff7aa8');heart(13,38,1.3,'#ff7aa8');
 bub(90,24,1.8);bub(84,14,1.2);bub(66,22,1.4)});

// 133 Moorwisp – winkt Wanderer mit dem Laternchen ins Moor – und kichert schon
def(133,({c1,c2,c3})=>{const ink='#16281e',pal=['#2a5a40','#4a9a58','#8ad060','#c8ff70','#f4ffd0'];
 glow(44,46,36,c3,.42);
 S(pE(48,86.5,45,6),c2,{d:1.2,lw:1.5,ol:ink,in:()=>{soft(40,85,16,2.6,c3,.4);g.save();g.lineWidth=.7;el(g,44,87,12,1.8,0,al('#ffffff',.5));el(g,74,88,6,1.2,0,al('#ffffff',.5));g.restore()}});
 [[6,84,5,58],[11,85,12,64],[92,84,93,62]].forEach(([x,y,a,b])=>{L([x,y,a,b],'#5a8a40',1.3);S(pE(a,b-3,1.7,4.6),'#6a4630',{d:.5,lw:1})});
 L([85,84,86,52],'#8a6a40',2.2);rot(86,56,.14,()=>S(pP([-10,-4,6,-4,10,0,6,4,-10,4]),'#b89060',{d:.8,lw:1.3,in:()=>{L([-6,0,4,0],'#5a3a20',.9);L([1.4,-2,4,0,1.4,2],'#5a3a20',.9)}}));
 rot(72,83,.3,()=>S(pC(['k',-3,-7,'k',3,-7,3,0,8,2.4,7.4,5,-3,5]),'#7a5030',{d:.8,lw:1.2}));bub(77,78,1.3);bub(69,77,1);
 [[62,88],[56,89.6],[50,88]].forEach(([x,y])=>el(g,x,y,1.5,.8,al(ink,.5)));
 soft(44,89,13,2,'#0a1410',.35);
 fire(44,72,18,50,.12,{pal,gl:0});
 S(pT([34,56,25,53,19,45],[2.6,2,1.4]),'#8ad060',{d:.5,lw:1.3,ol:ink});L([19,45,17,41,20,39.6],'#c8ff70',1.5);
 [[13,37,10,34],[15,43,11,43.6]].forEach(p=>L(p,al('#ffffff',.85),.9));
 S(pT([56,58,65,59,70,64],[2.6,2,1.4]),'#8ad060',{d:.5,lw:1.3,ol:ink});L([70,64,70,67],ink,.9);
 glow(70,72,8,'#fff6c0',.9);S(pC([66.6,68,73.4,68,74.4,76,65.6,76]),'#fff6c0',{d:.6,lw:1.2,ol:ink,in:()=>{L([70,68,70,76],ink,.7);soft(70,72,3,3,'#ffffff',.9)}});S(pP([66,66.6,74,66.6,72.6,68.4,67.4,68.4]),'#3a3a30',{d:0,e:0,lw:.9,rim:0});
 S(pC([36,50,'k',43,49,42,54,37,55]),ink,{d:0,e:0,lw:0,rim:0});S(pC([55,50,'k',48,49,49,54,54,55]),ink,{d:0,e:0,lw:0,rim:0});
 [[40,52.4],[51,52.4]].forEach(([x,y])=>{glow(x,y,2.4,'#ffffff',.9);el(g,x,y,1.1,1.3,'#f4ffd0')});
 S(pC(['k',36,59,'k',39,61.6,'k',42,59.6,'k',45.4,62,'k',49,59.6,'k',52,61.6,'k',55,59,'k',52,66,'k',45.4,68,'k',39,66]),ink,{d:0,e:0,lw:0,rim:0,in:()=>el(g,45.4,67,4,2,'#8ad060')});
 g.save();g.fillStyle='#f4ffd0';g.strokeStyle=ink;g.lineWidth=1.4;g.lineJoin='round';[['hi',60,34,8,-.2],['hi',68,25,6.4,-.1]].forEach(([t,x,y,s,a])=>{g.save();g.translate(x,y);g.rotate(a);g.font='bold '+s+'px sans-serif';g.strokeText(t,0,0);g.fillText(t,0,0);g.restore()});g.restore();
 [[24,70,1.6],[16,74,1.2],[10,70,.9]].forEach(([x,y,r])=>{glow(x,y,r*2.6,c3,.8);el(g,x,y,r,r,'#f4ffd0')})});

// 134 Prismion – ein schwebendes Prisma: weisses Licht hinein, ein Regenbogen hinaus
def(134,({c1,c2,c3})=>{const ink='#3a5a8a',rb=['#ff5a5a','#ffa040','#ffe066','#6ae06a','#5ab0ff','#a070f0'];
 g.save();const q=g.createLinearGradient(0,38,40,50);q.addColorStop(0,al('#ffffff',0));q.addColorStop(1,al('#ffffff',.95));g.fillStyle=q;g.beginPath();g.moveTo(0,33);g.lineTo(40,47);g.lineTo(40,52);g.lineTo(0,43);g.closePath();g.fill();g.restore();
 rb.forEach((c,i)=>{const q=g.createLinearGradient(56,50,98,50);q.addColorStop(0,al(c,.95));q.addColorStop(1,al(c,.15));g.fillStyle=q;g.beginPath();g.moveTo(55,47+i*1.2);g.lineTo(98,20+i*10.4);g.lineTo(98,30.4+i*10.4);g.lineTo(55,48.2+i*1.2);g.closePath();g.fill()});
 glow(48,50,28,c3,.5);soft(48,90,14,2.4,'#1a1226',.3);
 crys(20,72,8,2.2,-.4,c2,{gl:1});crys(27,22,6,1.8,.5,c3);crys(74,86,6,1.8,.3,c2);
 S(pC(['k',48,14,'k',67,62,'k',57,80,'k',39,80,'k',29,62]),c1,{d:2.6,ol:ink,in:()=>{g.fillStyle=al('#ffffff',.55);g.beginPath();g.moveTo(48,14);g.lineTo(29,62);g.lineTo(39,80);g.lineTo(48,62);g.fill();g.fillStyle=al(c2,.6);g.beginPath();g.moveTo(48,14);g.lineTo(67,62);g.lineTo(57,80);g.lineTo(48,62);g.fill();
  rb.forEach((c,i)=>{g.fillStyle=al(c,.4);g.beginPath();g.moveTo(40,48);g.lineTo(56,46+i*1.2);g.lineTo(56,47.4+i*1.2);g.fill()});[[48,14,48,62],[48,62,39,80],[48,62,57,80],[29,62,48,62,67,62]].forEach(p=>L(p,al('#ffffff',.8),.8));hl(40,38,1.6,9,.38,.8)}});
 eye(42.6,56,3.2,{ic:'#5ab0ff',m:1,sk:c1,ol:ink});eye(53.4,56,3.2,{ic:'#5ab0ff',m:1,sk:c1,ol:ink});smile(48,62,2.2,ink,1.1);blush(38.6,60.6,2.2);blush(57.4,60.6,2.2);
 crys(22,52,6.4,2,-1.2,c3,{gl:1});crys(74,60,6.4,2,1.2,c3,{gl:1});
 [[18,36,'#ffffff'],[80,18,'#ffe066'],[86,76,'#5ab0ff'],[66,10,'#ff7aa8'],[10,84,'#6ae06a'],[36,8,'#a070f0']].forEach(([x,y,c])=>spark(x,y,2,c))});

// 0 Moosel – runder Moosball mit Keimblatt, verschlafen und zufrieden
def(0,({c1,c2,c3})=>{const fc=mix(c1,'#f6ffd2',.5),ink=OL(c2);
 gsh(48,27);
 [[33,85.5],[63,85.5]].forEach(([x,y])=>S(pE(x,y,7.5,3.8),c2,{d:1,lw:1.8,ol:ink}));
 S(pE(15,66,5.4,4.2,-.5),c1,{d:1.2,lw:1.8,ol:ink});S(pE(81,66,5.4,4.2,.5),c1,{d:1.2,lw:1.8,ol:ink});
 L([48,30,46.4,22,49,16],ink,3.4);L([48,30,46.4,22,49,16],sh(c2,.1),1.8);
 leafS(49,17,13,5.4,-.45,c1,{lw:1.6});leafS(49,17,10,4.6,-2.6,sh(c1,.16),{lw:1.6});
 S(pC([48,29,69,34,80,56,75,79,48,87,21,79,16,56,27,34]),fc,{d:3.4,lw:2.2,ol:ink,in:()=>{
  S(pC(['k',8,18,'k',88,18,'k',88,58,79,52,'k',73,62,66,53,'k',59,63,52,54,'k',45,64,38,54,'k',31,62,24,53,'k',17,60,8,56]),c1,{d:0,e:0,lw:1.5,rim:0,ol:ink,
   in:()=>{[[30,36,4,3],[62,31,3.2,2.4],[71,45,2.6,2],[42,44,2.2,1.8],[21,47,2,1.6],[54,41,1.6,1.2]].forEach(([x,y,a,b])=>el(g,x,y,a,b,sh(c1,.2)));
    [[36,29],[68,38]].forEach(([x,y])=>{for(let i=0;i<5;i++){const a=i/5*TAU;el(g,x+cos(a)*1.7,y+sin(a)*1.7,1.3,1.3,c3)}el(g,x,y,1,1,'#ff9a4a')})}})}});
 eye(37,70,5.4,{sk:fc});eye(59,70,5.4,{sk:fc});
 L([44.6,76.4,48,78.4,51.4,76.4],ink,1.3);blush(29,76.5,3.6);blush(67,76.5,3.6);
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.2;g.font='bold 7px sans-serif';g.strokeText('z',74,24);g.fillText('z',74,24);g.font='bold 5px sans-serif';g.strokeText('z',81,16);g.fillText('z',81,16);g.restore()});

// 1 Farnox – sitzender Farnfuchs, wachsam; der Schweif ist ein eingerollter Farnwedel
def(1,({c1,c2,c3})=>{const cr='#f2fbd8',ink=OL(c2),ei=mix(c2,'#ffd0c0',.25);
 gsh(50,27);
 // Farnschweif
 const tl=[58,80,74,84,88,70,88,50,78,37,67,42,69,53,76,52];
 S(pT(tl,[4,5.6,6.6,6,5,3.6,2.4,1.4],40),c2,{d:1.8,lw:2,ol:ink});
 samp(tl,13).forEach(([x,y],i,a)=>{if(i<1||i>11)return;const n=a[i+1],an=atan2(n[1]-y,n[0]-x);leafS(x,y,7-i*.3,2.4,an-1.3,i%2?c1:sh(c1,.15),{lw:1.2})});
 L(tl,al('#eaffb0',.6),.9);
 // Rumpf sitzend + Hinterpfote
 S(pC([36,56,48,52,60,60,65,74,61,86,40,87,32,78,32,64]),c1,{d:3,lw:2.1,ol:ink,in:()=>el(g,40,76,8,12,cr)});
 S(pC([50,72,60,68,67,76,65,86,52,87,47,80]),c1,{d:2.2,lw:1.9,ol:ink});
 S(pE(54,86,7.4,3.4),c1,{d:1,lw:1.8,ol:ink});
 // Vorderbeine
 [[44,62,45,76,45,85,sh(c1,-.14)],[37,62,36,76,36,85,c1]].forEach(([a,b,c,d,e,f,col])=>{S(pT([a,b,c,d,e,f],[4.2,3.6,3.3]),col,{d:1.2,lw:1.9,ol:ink});S(pE(e-1,f+1,4.6,2.8),cr,{d:.7,lw:1.7,ol:ink})});
 // Brustkragen
 S(pC([28,50,'k',29,64,34,59,'k',37,69,41,60,'k',46,66,47,58,'k',52,60,50,48]),cr,{d:1.4,lw:1.8,ol:ink});
 // Ohren
 [[40,24,52,3,56,27],[22,25,20,4,34,19]].forEach(([a,b,c,d,e,f],i)=>S(pC(['k',a,b,(a+c)/2-2,(b+d)/2,'k',c,d,(c+e)/2+2.4,(d+f)/2,'k',e,f]),c1,{d:1.6,lw:2,ol:ink,in:()=>F(pC(['k',a+3,b,'k',c+(i?1:.4),d+7,'k',e-3,f]),c2)}));
 // Kopf
 S(pC([36,18,50,23,55,36,'k',61,43,53,44,'k',56,52,46,49,36,53,24,50,'k',11,45,15,39,19,27]),c1,{d:2.6,lw:2.1,ol:ink,in:()=>{
  S(pC([8,40,20,41,30,46,38,56,20,58,6,52]),cr,{d:0,e:0,lw:0,rim:0});F(pC([32,17,37,16,39,27,35.5,31,32,27]),sh(c1,.22))}});
 nose(13.4,42.6,2.3);L([14,46,19,49.4,26,47.6,29,45.6],ink,1.3);fang(21,49,2.2,.9);
 eye(26,36.5,4.4,{far:1,sk:c1});eye(40.5,36.5,5.2,{sk:c1});
 // Farnlocke auf der Stirn
 L([36,19,36,12,40,8,44,10,43,14,40.6,13],ink,3);L([36,19,36,12,40,8,44,10,43,14,40.6,13],sh(c1,.25),1.5)});

// 2 Sylvaron – stolzer Waldhirsch mit Blütengeweih
def(2,({c1,c2,c3})=>{const cr='#f4fbdc',ink=OL(c2),bk='#7a5636',hf='#4a3424';
 gsh(52,28);
 // hintere Beine
 hoofLeg([46,62,45,74,44,84],sh(c1,-.18),hf,2.5);hoofLeg([72,62,74,74,73,84],sh(c1,-.18),hf,2.6);
 // Blattschweif
 leafS(79,52,11,4.4,-.5,c2,{lw:1.6});
 // Rumpf
 S(pC([38,50,56,46,74,49,82,58,78,68,60,71,42,69,35,60]),c1,{d:3,lw:2.1,ol:ink,in:()=>{el(g,54,72,22,6,cr);[[62,52],[70,55],[66,60]].forEach(([x,y])=>el(g,x,y,1.6,1.3,c3))}});
 hoofLeg([40,62,38,74,39,84],c1,hf,2.8);hoofLeg([66,64,69,75,68,84],c1,hf,3);
 // Hals + Brust
 S(pT([42,60,36,48,32,36],[8.4,6.4,5.4]),c1,{d:2,lw:2.1,ol:ink});
 S(pC([30,52,'k',33,66,37,60,'k',41,69,44,60,'k',47,64,46,54]),cr,{d:1.2,lw:1.7,ol:ink});
 // Geweih
 [[33,22,36,12,44,6],[36,13,31,7],[40,9,47,11],[27,22,24,12,16,7],[25,13,29,7],[21,10,14,12]].forEach(p=>{L(p,ink,3.6);L(p,bk,2)});
 [[44,6,2.6,'#ffffff'],[31,6,2.2,'#ffd8ec'],[47,11,2,'#ffffff'],[16,7,2.4,'#ffd8ec'],[29,6.4,2,'#ffffff'],[14,12,2,'#ffffff']].forEach(([x,y,r,c])=>flower(x,y,r,c,c3));
 // Ohren
 leafS(38,25,11,4,-.35,c1,{lw:1.6});leafS(22,26,9,3.4,PI+.5,sh(c1,-.12),{lw:1.6});
 // Kopf
 S(pC([30,18,39,22,41,31,35,38,22,41,'k',10,40,9,35,18,28,22,21]),c1,{d:2.2,lw:2.1,ol:ink,in:()=>S(pC([6,36,16,35,24,39,26,44,8,44]),cr,{d:0,e:0,lw:0,rim:0})});
 nose(11,36.6,2);L([12,39.6,17,41,21,39.6],ink,1.1);
 eye(31.5,29.5,4.6,{sk:c1});eye(20.6,29.6,3.4,{far:1,sk:c1});blush(28,36,2.6)});

// 3 Glimmko – verspielter Feuerwelpe mit Flämmchen an der Rute
def(3,({c1,c2,c3})=>{const cr='#fff0d2',ink=OL(c2),dk=sh(c1,-.16);
 gsh(48,26);
 S(pT([64,68,76,65,83,54,80,41],[4,4.6,4,3.2]),c1,{d:1.4,lw:2,ol:ink});fire(80,40,7.5,16,.15);
 [[58,68,59,78,59,85],[41,68,41,78,41,85]].forEach(p=>{S(pT(p,[4.4,4,3.8]),dk,{d:1,lw:1.9,ol:ink});S(pE(p[4]-1,86,5,2.7),dk,{d:.6,lw:1.7,ol:ink})});
 S(pC([34,56,50,52,65,56,71,66,67,77,48,80,35,77,30,66]),c1,{d:3,lw:2.1,ol:ink,in:()=>el(g,46,80,15,7,cr)});
 [[65,68,67,78,66,85],[35,68,34,78,34,85]].forEach(p=>{S(pT(p,[4.8,4.2,4]),c1,{d:1.2,lw:1.9,ol:ink});S(pE(p[4]-1.4,86,5.4,2.9),cr,{d:.6,lw:1.7,ol:ink})});
 // Ohren mit dunklen Spitzen
 [[41,23,55,3,56,31],[17,28,11,6,29,20]].forEach(([a,b,c,d,e,f])=>S(pC(['k',a,b,(a+c)/2-2.4,(b+d)/2,'k',c,d,(c+e)/2+2.6,(d+f)/2,'k',e,f]),c1,{d:1.6,lw:2,ol:ink,in:()=>{F(pE(c,d,9,9),c2);F(pC(['k',a+3.4,b+2,'k',c+.6,d+10,'k',e-3,f]),'#ffc6a0')}}));
 S(pC([34,20,47,23,53,34,'k',60,42,52,45,47,52,34,56,21,53,11,46,12,36,20,25]),c1,{d:2.8,lw:2.1,ol:ink,in:()=>{el(g,21,48,13,8.5,cr);el(g,33,20,4,5,sh(c1,.2))}});
 fire(34.5,23,4.6,12,.1,{gl:0});
 nose(12.6,41,2.5);omouth(21,47,5.4,5.6);
 eye(24.5,35,5,{far:1,sk:c1});eye(40.5,35,6,{sk:c1});blush(47,45,3.2)});

// 4 Brandur – halbstarker Glutwolf, die Mähne brennt den Rücken entlang
def(4,({c1,c2,c3})=>{const cr='#ffe8c8',ink=OL(c2),dk=sh(c1,-.2);
 gsh(50,30);
 S(pT([71,57,82,52,87,39],[4.2,3.8,3]),c1,{d:1.4,lw:2,ol:ink});fire(87,38,9,21,.1);
 [[45,62,44,74,43,85],[71,62,74,74,73,85]].forEach(p=>{S(pT(p,[4.2,3.5,3.1]),dk,{d:1,lw:1.9,ol:ink});S(pE(p[4]-1.4,86,4.6,2.5),dk,{d:.6,lw:1.7,ol:ink})});
 [[42,47,5,12,.25],[50,45,5.4,14,.3],[58,45.4,5,13,.35],[66,47.4,4.4,11,.4]].forEach(a=>fire(...a,{gl:0}));
 S(pC([32,50,50,46,68,48,78,56,74,66,56,70,38,70,29,60]),c1,{d:3,lw:2.1,ol:ink,in:()=>{el(g,52,72,22,6,cr);[[50,52,53,60,50,66],[59,51,62,58,60,65],[67,53,69,59]].forEach(p=>L(p,c3,1.6))}});
 [[36,62,34,74,35,85],[65,62,69,74,68,85]].forEach(p=>{S(pT(p,[4.9,4,3.6]),c1,{d:1.2,lw:1.9,ol:ink});S(pE(p[4]-1.4,86,5,2.7),c1,{d:.6,lw:1.7,ol:ink});[-3,-1,1].forEach(k=>claw(p[4]-2+k*1.2,86.6,PI*.75,1.6))});
 fire(45,24,6,16,.55,{gl:0});fire(50,34,5.4,13,.7,{gl:0});
 S(pC([25,46,'k',25,60,30,55,'k',34,64,38,55,'k',43,59,43,48]),cr,{d:1.3,lw:1.8,ol:ink});
 [[40,21,50,2,53,27],[19,25,15,5,30,19]].forEach(([a,b,c,d,e,f])=>S(pC(['k',a,b,(a+c)/2-2,(b+d)/2,'k',c,d,(c+e)/2+2.2,(d+f)/2,'k',e,f]),c1,{d:1.5,lw:2,ol:ink,in:()=>F(pC(['k',a+3,b+2,'k',c+.6,d+8,'k',e-3,f]),c2)}));
 S(pC([34,17,46,21,50,33,'k',57,40,49,43,43,49,30,50,18,48,'k',5,45,7,40,18,33,22,23]),c1,{d:2.6,lw:2.1,ol:ink,in:()=>{S(pC([2,43,14,43,26,46,34,52,16,54,2,50]),cr,{d:0,e:0,lw:0,rim:0});F(pC([31,16,36,16,37,26,34,29,31,25]),c3)}});
 nose(7.4,41.4,2.3);L([8,45.4,16,47.4,26,46,31,42.4],ink,1.4);fang(15,47,2.6,1);fang(20,47,2,.9);
 eye(24,32.5,4.1,{far:1,sk:c1,m:2});eye(38.5,32.5,5,{sk:c1,m:2})});

// 5 Pyrathos – Vulkanlöwe mit Felspanzer und Hörnern, brüllt
def(5,({c1,c2,c3})=>{const ink=OL(c2),dk=sh(c1,-.24),st=c2,lava='#ffb030';
 gsh(50,34);
 S(pT([72,60,84,58,90,45],[5.4,4.6,3.6]),c1,{d:1.6,lw:2.1,ol:ink});fire(90,43,9.5,21,.05);
 [[41,64,41,76,41,85],[73,64,75,76,75,85]].forEach(p=>{S(pT(p,[5.6,5,4.8]),dk,{d:1.2,lw:2,ol:ink});S(pE(p[4]-1.5,86,6,2.8),dk,{d:.6,lw:1.8,ol:ink})});
 [[44,30,6,15,.45],[52,34,6.4,17,.5],[60,38,5.4,14,.6]].forEach(a=>fire(...a,{gl:0}));
 S(pC([26,50,46,42,68,44,82,54,80,68,62,74,36,74,24,64]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>[[40,62,46,68,44,74],[54,64,58,70],[68,62,72,68,70,74]].forEach(p=>{L(p,'#8a1c10',2.4);L(p,lava,1.1)})});
 [[48,41,60,39,65,50,53,53],[63,42,75,45,78,56,67,54],[76,49,84,54,83,63,78,60]].forEach(p=>S(pC(['k',p[0],p[1],'k',p[2],p[3],'k',p[4],p[5],'k',p[6],p[7]]),st,{d:1.4,lw:1.9,ol:ink}));
 [[55,39,-.2],[69,41,.15],[80,48,.5]].forEach(([x,y,a])=>S(pC(tr([-2.6,1,'k',0,-8,2.6,1],x,y,a)),sh(st,.25),{d:.7,lw:1.6,ol:ink}));
 [[32,64,30,76,31,85],[65,66,69,77,68,85]].forEach(p=>{S(pT(p,[6.8,5.8,5.4]),c1,{d:1.5,lw:2,ol:ink});S(pE(p[4]-2,86,6.8,3),st,{d:.7,lw:1.8,ol:ink});[-3,-.6,1.8].forEach(k=>claw(p[4]-3+k*1.3,86.8,PI*.75,2))});
 S(pE(35,58,8.5,6.6,-.2),st,{d:1.6,lw:1.9,ol:ink});
 horn([37,22,42,10,50,4],3.2,c3,{d:1});horn([20,25,17,13,21,5],2.8,sh(c3,-.1),{d:1});
 S(pC([30,19,44,22,50,34,48,46,36,54,18,55,'k',3,51,5,42,11,36,15,26]),c1,{d:2.8,lw:2.2,ol:ink});
 S(pC([5,45,16,43,28,46,27,54,12,56,4,52]),'#3a0c10',{d:0,e:0,lw:1.6,rim:0,ol:ink,in:()=>el(g,17,55,8,3.4,'#f0607a')});
 [[8,45.2,2.8],[13,44.4,2.2],[19,44.6,2.6]].forEach(([x,y,l])=>fang(x,y,l,1));[[10,55],[17,55.6]].forEach(([x,y])=>fang(x,y,2.2,.9,PI));
 S(pC(['k',12,29,24,24,40,25,'k',47,32,30,31,'k',14,35]),st,{d:1,lw:1.8,ol:ink});
 nose(6.6,41,2.5);eye(22,36.5,3.7,{far:1,sk:c1,m:2});eye(36,36.5,4.6,{sk:c1,m:2})});

// 6 Tropfli – fröhlicher Wassertropfen mit Flossenärmchen
def(6,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.55);
 gsh(48,23);
 S(pC(['k',23,58,'k',5,46,10,58,'k',4,68,21,69]),c2,{d:1.2,lw:1.9,ol:ink,in:()=>[[20,62,8,50],[20,63,8,64]].forEach(p=>L(p,al('#ffffff',.5),.8))});
 S(pC(['k',73,58,'k',91,46,86,58,'k',92,68,75,69]),c2,{d:1.2,lw:1.9,ol:ink,in:()=>[[76,62,88,50],[76,63,88,64]].forEach(p=>L(p,al('#ffffff',.5),.8))});
 S(pE(37,86,6.4,3.2),c2,{d:.8,lw:1.8,ol:ink});S(pE(59,86,6.4,3.2),c2,{d:.8,lw:1.8,ol:ink});
 S(pC([40,25,'k',57,5,59,23,72,42,78,62,69,81,48,87,27,81,18,62,24,42]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{el(g,48,80,19,11,lt);hl(32,42,3.6,8,.45,.8);hl(28,54,1.6,2.4,.3,.8)}});
 eye(37,58,6,{sk:c1});eye(59,58,6,{sk:c1});
 omouth(48,68,5,5.4);blush(27,67,3.6);blush(69,67,3.6);
 bub(82,26,2.8);bub(14,30,1.9);bub(76,14,1.5)});

// 7 Wogar – junge Seeschlange, gutmütig und ein bisschen verpeilt
def(7,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.6);
 gsh(56,28);
 const sp=[36,38,40,54,50,70,66,78,80,70,85,56],w=[7,7.6,7.8,6.6,4.6,2.4],t=tube(sp,w,24);
 S(pC(['k',85,57,'k',96,42,89,54,'k',97,64]),c2,{d:1,lw:1.9,ol:ink,in:()=>[[86,56,94,46],[86,57,94,62]].forEach(p=>L(p,al('#ffffff',.5),.8))});
 [5,9,13,17].forEach(i=>{const[x,y]=t.L[i],[u,v]=t.s[i],a=atan2(y-v,x-u);S(pC(tr(['k',-3,0,'k',1.4,-6.4,'k',3,0],x,y,a+PI/2)),c2,{d:.6,lw:1.6,ol:ink})});
 S(pT(sp,w,30),c1,{d:2.6,lw:2.2,ol:ink,in:()=>{g.save();g.lineCap='round';g.strokeStyle=lt;g.lineWidth=6;g.beginPath();t.R.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();
  for(let i=3;i<22;i+=2){const[x,y]=t.R[i],[u,v]=t.s[i];L([x,y,(x+u)/2,(y+v)/2],al(ink,.35),.7)}}});
 S(pC(['k',40,23,'k',54,13,51,25,'k',57,33,44,35]),c2,{d:1,lw:1.9,ol:ink,in:()=>[[44,28,52,17],[45,30,53,30]].forEach(p=>L(p,al('#ffffff',.5),.8))});
 S(pC([30,17,42,22,45,34,37,44,22,45,10,41,8,32,16,22]),c1,{d:2.6,lw:2.2,ol:ink,in:()=>el(g,22,45,14,6,lt)});
 [[12,40,7,48,9,55],[18,43,15,51,18,57]].forEach(p=>{L(p,ink,2.6);L(p,c2,1.2)});
 L([11,38.4,18,40.6,26,38.6],ink,1.4);fang(21,40,2.2,1);el(g,10.6,33.4,.8,.8,ink);
 eye(20,29,4.5,{far:1,sk:c1});eye(33.5,29,5.4,{sk:c1});
 bub(66,30,2.2);bub(72,22,1.5)},[.93,-2,0]);

// 8 Maelstryx – Herr der Strudel: gehörnter Seedrache, aufgerichtet und herrisch
def(8,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#dff8ff',.62);
 soft(54,60,40,34,c3,.22);gsh(58,30);
 const sp=[36,30,47,44,40,60,52,77,73,76,85,60,79,43],w=[8,9,9.6,9,7.4,5,2.6],t=tube(sp,w,30);
 S(pC(['k',79,44,'k',70,28,80,34,'k',86,20,88,36,'k',96,36,84,46]),c2,{d:1,lw:1.9,ol:ink,in:()=>[[80,43,74,31],[81,42,85,25],[82,43,92,37]].forEach(p=>L(p,al(c3,.7),.8))});
 [4,8,12,16,20,24].forEach(i=>{const[x,y]=t.L[i],[u,v]=t.s[i],a=atan2(y-v,x-u);S(pC(tr(['k',-3.4,0,'k',2,-8,'k',3.4,0],x,y,a+PI/2)),c2,{d:.6,lw:1.7,ol:ink})});
 S(pT(sp,w,36),c1,{d:3,lw:2.2,ol:ink,in:()=>{g.save();g.lineCap='round';g.strokeStyle=lt;g.lineWidth=7.5;g.beginPath();t.R.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();
  for(let i=2;i<29;i+=2){const[x,y]=t.R[i],[u,v]=t.s[i];L([x,y,x+(u-x)*.6,y+(v-y)*.6],al(ink,.4),.8)}
  [8,14,20].forEach(i=>{const[u,v]=t.s[i];glow(u,v,3,c3,.8);el(g,u,v,1,1,'#ffffff')})}});
 horn([37,15,45,7,56,6],2.6,'#f4fbff',{d:.8});horn([28,14,31,4,39,-1],2.3,'#dcecf8',{d:.8});
 S(pC(['k',42,20,'k',56,16,52,25,'k',60,30,46,33]),c2,{d:1,lw:1.9,ol:ink,in:()=>[[46,26,54,19],[47,28,56,29]].forEach(p=>L(p,al(c3,.7),.8))});
 S(pC([30,11,42,15,47,27,41,37,26,40,'k',3,38,5,31,15,25,20,15]),c1,{d:2.6,lw:2.2,ol:ink,in:()=>S(pC([0,35,12,35,26,38,34,44,10,46]),lt,{d:0,e:0,lw:0,rim:0})});
 [[9,36,2,45,7,56],[15,38,12,48,18,56]].forEach(p=>{L(p,ink,2.6);L(p,c3,1.1)});
 L([6,35,14,36.6,24,35.6,30,32.6],ink,1.4);fang(11,36,2.6,1);fang(17,36.4,2.2,.9);el(g,7,30.6,.8,.8,ink);
 S(pC(['k',17,20,28,17,'k',42,21,30,23,'k',19,25]),c2,{d:.6,lw:1.6,ol:ink});
 eye(23,27,3.6,{far:1,sk:c1,m:2});eye(35,27,4.6,{sk:c1,m:2})});

// 9 Knabbs – Nagerknirps mit Riesenohren, hält stolz seine Nuss
def(9,({c1,c2,c3})=>{const cr='#fff4e0',ink=OL(c2),pk='#ffb4b8';
 gsh(48,25);
 S(pT([63,80,77,82,87,70,82,59,74,62,76,68],[2.8,2.8,2.6,2.2,1.8,1.4]),c2,{d:.9,lw:1.9,ol:ink});
 S(pE(36,86,7.4,3.4),c2,{d:.8,lw:1.8,ol:ink});S(pE(60,86,7.4,3.4),c2,{d:.8,lw:1.8,ol:ink});
 S(pC([48,44,62,50,68,66,64,82,48,87,32,82,28,66,34,50]),c1,{d:3,lw:2.1,ol:ink,in:()=>el(g,48,72,13,13,cr)});
 [[26,17],[70,17]].forEach(([x,y])=>S(pE(x,y,10,10),c1,{d:1.8,lw:2.1,ol:ink,in:()=>el(g,x,y+1,6.4,6.4,pk)}));
 S(pC([48,14,64,19,70,34,64,48,48,53,32,48,26,34,32,19]),c1,{d:3,lw:2.1,ol:ink,in:()=>{el(g,48,45,11,8,cr);el(g,48,15,5,6,c2)}});
 S(pE(48,62,6.6,7,0),'#c07a34',{d:1.6,lw:1.8,in:()=>F(pC(['k',40,54,'k',56,54,'k',56,59,48,61,'k',40,59]),'#7a4a20')});L([48,55,48,52.4],'#5a3418',1.6);
 S(pT([33,56,37,61,42,62],[3.2,3,2.8]),c1,{d:.9,lw:1.8,ol:ink});S(pT([63,56,59,61,54,62],[3.2,3,2.8]),c1,{d:.9,lw:1.8,ol:ink});
 S(pP([45,44.6,51,44.6,51,50,45,50]),'#ffffff',{d:.5,e:0,lw:1.3,ol:ink,rim:0});L([48,45,48,50],al(ink,.6),.7);
 S(pC([46,40,50,40,48,42.6]),pk,{d:0,e:0,lw:1.1,ol:ink,rim:0});L([44,44.4,48,43,52,44.4],ink,1.1);
 [[38,42,30,41],[38,44,31,46],[58,42,66,41],[58,44,65,46]].forEach(p=>L(p,al(ink,.6),.7));
 eye(38.5,33,4.6,{sk:c1});eye(57.5,33,4.6,{sk:c1});blush(33,41,3);blush(63,41,3)});

// 10 Knabbrax – stämmiger Biber mit orangen Hauern, Fäuste in die Hüften gestemmt
def(10,({c1,c2,c3})=>{const cr='#f6e6c8',ink=OL(c2);
 gsh(50,30);
 S(pC([64,70,80,60,93,68,92,82,78,87,66,82]),c2,{d:1.8,lw:2.1,ol:ink,in:()=>{g.save();g.strokeStyle=al(ink,.4);g.lineWidth=.8;for(let i=-4;i<8;i++){g.beginPath();g.moveTo(60+i*6,56);g.lineTo(76+i*6,90);g.moveTo(76+i*6,56);g.lineTo(60+i*6,90);g.stroke()}g.restore()}});
 S(pE(33,86,9.4,3.6),c2,{d:.8,lw:1.9,ol:ink});S(pE(60,86,9.4,3.6),c2,{d:.8,lw:1.9,ol:ink});
 S(pC([46,36,64,42,72,60,68,82,46,87,28,82,23,60,30,42]),c1,{d:3.2,lw:2.2,ol:ink,in:()=>{el(g,44,70,14,16,cr);F(pC(['k',60,30,'k',80,40,'k',80,80,66,84,70,62,64,44]),c2)}});
 S(pT([29,52,20,60,27,68],[4.4,4,3.8]),c1,{d:1.2,lw:1.9,ol:ink});S(pT([66,52,74,61,67,68],[4.4,4,3.8]),sh(c1,-.12),{d:1.2,lw:1.9,ol:ink});
 [[26,12],[61,10]].forEach(([x,y])=>S(pE(x,y,5.4,5.4),c2,{d:1,lw:1.9,ol:ink,in:()=>el(g,x,y+1,2.6,2.6,'#e8a8a0')}));
 S(pC([44,9,60,13,66,27,'k',72,34,63,36,'k',66,43,56,41,46,46,30,43,'k',16,40,21,31,24,17]),c1,{d:3,lw:2.2,ol:ink,in:()=>{F(pC(['k',30,4,'k',62,4,64,18,54,22,46,15,38,22,28,18]),c2);el(g,38,38,12,8,cr)}});
 S(pC(['k',40,10,'k',43,2,46,8,'k',50,1,52,10]),c2,{d:.6,lw:1.7,ol:ink});
 S(pP([33,40,42,40,42,49,33,49]),'#ffb030',{d:.8,e:.4,lw:1.4,ol:ink,rim:0});L([37.5,40.4,37.5,49],al(ink,.6),.8);
 nose(37,33.4,2.8);L([30,39.6,37.5,38,45,39.6],ink,1.3);
 eye(31.5,26,3.7,{far:1,sk:c1,m:2});eye(47.5,26,4.3,{sk:c1,m:2});
 [[26,36,18,35],[26,38,19,41]].forEach(p=>L(p,al(ink,.6),.7))});

// 11 Flatterling – kugelrundes Küken, trällert aus voller Brust
def(11,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.65);
 gsh(48,22);
 [[40,84,36,89],[40,84,41,90],[56,84,55,90],[56,84,60,89]].forEach(p=>L(p,OL(c3),2.6));[[40,84,36,89],[40,84,41,90],[56,84,55,90],[56,84,60,89]].forEach(p=>L(p,c3,1.3));
 [[70,66,.5],[72,60,.2],[70,54,-.1]].forEach(([x,y,a])=>feather(x,y,14,4.4,a,c2,{lw:1.6,ol:ink}));
 [[-1,22,50],[1,74,50]].forEach(([s,x,y])=>[.9,.45,0].forEach((a,i)=>feather(x,y,13-i,4.6,s>0?-a-.2:PI+a+.2,i==1?sh(c2,.15):c2,{lw:1.6,ol:ink})));
 [[44,26,-1.9,11],[48,25,-1.5,13],[52,26,-1.1,10]].forEach(([x,y,a,l])=>feather(x,y,l,3.6,a,c2,{lw:1.6,ol:ink}));
 S(pC([48,24,66,29,74,46,72,66,60,80,48,83,36,80,24,66,22,46,30,29]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{el(g,48,72,19,14,lt);[[40,68],[48,72],[56,68]].forEach(([x,y])=>L([x-2,y,x,y+1.6,x+2,y],al(c2,.6),.9))}});
 S(pC(['k',42,52,48,49,'k',54,52,48,55]),c3,{d:.6,lw:1.6,ol:OL(c3)});S(pC(['k',43,53.4,48,55.4,'k',53,53.4,48,61]),sh(c3,-.12),{d:.5,lw:1.6,ol:OL(c3),in:()=>el(g,48,58,2.6,2,'#f0607a')});
 eye(37,45,4.2,{sk:c1});eye(59,45,4.2,{sk:c1});blush(31,53,3.6);blush(65,53,3.6);
 note(80,26,2.2,ink);note(12,30,1.8,ink)});

// 12 Böenfalk – stolzer Falke, Brust raus, Blick wie ein Pfeil
def(12,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.7);
 gsh(48,24);
 [[60,72,1.05,20],[58,74,1.3,18],[62,68,.8,18]].forEach(([x,y,a,l])=>feather(x,y,l,4.6,a,c2,{lw:1.7,ol:ink}));
 [[40,78,39,86],[52,78,53,86]].forEach(([a,b,c,d])=>{L([a,b,c,d],OL(c3),4);L([a,b,c,d],c3,2.2);[-3.4,0,3].forEach(k=>{L([c,d,c+k-1.4,d+3.2],OL(c3),2.6);L([c,d,c+k-1.4,d+3.2],c3,1.3)})});
 S(pC([38,34,54,34,66,48,68,66,58,80,42,82,30,72,28,52]),c1,{d:3,lw:2.2,ol:ink,in:()=>{el(g,38,62,12,19,lt);[[34,56],[40,62],[34,68],[42,72]].forEach(([x,y])=>L([x-2.4,y-1,x,y+1.4,x+2.4,y-1],al(c2,.75),1))}});
 S(pC([49,41,63,47,70,63,69,82,'k',63,73,59,79,'k',55,71,51,75,46,58]),c2,{d:1.8,lw:2,ol:ink,in:()=>{[[52,50,60,56,64,68],[50,58,56,64,58,72]].forEach(p=>L(p,al('#ffffff',.35),.9))}});
 [[49,17,-.35,14],[50,21,-.05,12]].forEach(([x,y,a,l])=>feather(x,y,l,3.6,a,c2,{lw:1.7,ol:ink}));
 S(pC([40,13,52,17,56,29,50,40,36,43,26,38,23,28,29,17]),c1,{d:2.6,lw:2.2,ol:ink,in:()=>{el(g,28,42,10,6,lt);F(pC(['k',36,32,42,33,'k',45,42,40,38]),c2)}});
 S(pC(['k',25,26,17,27,'k',10,34,14,36,'k',17,39,25,36]),c3,{d:.9,lw:1.8,ol:OL(c3),in:()=>L([13,33,19,33,25,32],al(OL(c3),.7),.8)});
 eye(29,27,3.2,{far:1,sk:c1,m:2});eye(42,27,4.6,{sk:c1,m:2});
 [[72,22,84,18,90,22],[76,32,86,30]].forEach(p=>L(p,al('#ffffff',.8),1.2))});

// 13 Sturmaar – Gewitteradler im Sturzflug, Schwingen hochgerissen
def(13,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.7);
 glow(48,44,40,c3,.2);
 fwing(42,44,-2.3,32,23,c1,c2,8,{side:-1,fan:1.2,tilt:.15,ol:ink,cc:c2});fwing(54,44,-.84,32,23,c1,c2,8,{side:1,fan:1.2,tilt:.15,ol:ink,cc:c2});
 [[44,64,1.9,17],[48,65,1.57,20],[52,64,1.25,17]].forEach(([x,y,a,l])=>feather(x,y,l,4.6,a,c2,{lw:1.7,ol:ink,in:()=>el(g,0,0,0,0,c3)}));
 [[42,62,36,72],[54,62,60,72]].forEach(([a,b,c,d])=>{L([a,b,c,d],OL(c3),4.4);L([a,b,c,d],c3,2.4);[-.9,0,.9].forEach(k=>{const an=atan2(d-b,c-a)+k;L([c,d,c+cos(an)*4.6,d+sin(an)*4.6],OL(c3),2.8);L([c,d,c+cos(an)*4.6,d+sin(an)*4.6],c3,1.4)})});
 S(pC([48,30,58,38,58,58,48,68,38,58,38,38]),c1,{d:2.8,lw:2.2,ol:ink,in:()=>{el(g,48,54,7,12,lt);F(pP([50,44,45,53,48.4,53,46,62,52,51,48.6,51]),c3)}});
 S(pP([42,15,44,3,48,10,52,0,55,16]),c3,{d:.8,lw:1.8,ol:OL(c3)});
 S(pC([48,11,58,15,61,26,55,35,41,35,35,26,38,15]),c1,{d:2.4,lw:2.2,ol:ink,in:()=>{F(pC(['k',34,22,48,25,'k',62,22,62,10,34,10]),c2);el(g,48,36,8,4,lt)}});
 S(pC(['k',43.6,28,48,26.4,'k',52.4,28,50.6,35,'k',48,40,45.4,35]),c3,{d:.8,lw:1.8,ol:OL(c3)});
 eye(41.4,24.6,3.6,{sk:c2,dir:-1});eye(54.6,24.6,3.6,{sk:c2,dir:1});
 bolt([16,58,22,64,18,68,25,76],c3,1.6);bolt([80,58,74,64,78,68,71,76],c3,1.6)});

// 14 Raupix – freche Raupe, reckt sich neugierig in die Höhe
def(14,({c1,c2,c3})=>{const ink=OL(mix(c1,c2,.5)),lt=mix(c1,'#ffffff',.5);
 gsh(56,30);
 S(pC(['k',85,72,'k',94,64,90,78]),c2,{d:.6,lw:1.8,ol:OL(c2)});
 [[82,77,6.4],[72,81,7.6],[60,81.4,8.6],[49,76,9.2],[42,64,9.6]].forEach(([x,y,r],i)=>{if(i<4)[[x-3,y+r-.6],[x+3,y+r-.4]].forEach(([u,v])=>S(pE(u,v,2.2,1.9),c2,{d:.4,lw:1.5,ol:OL(c2)}));
  S(pE(x,y,r,r*.96),c1,{d:r*.3,lw:2.1,ol:ink,in:()=>{el(g,x-r*.3,y+r*.5,r*.9,r*.55,lt);el(g,x+r*.25,y-r*.3,r*.34,r*.34,c2);el(g,x+r*.25,y-r*.3,r*.15,r*.15,c3)}})});
 [[30,57,25,60],[33,63,28,67]].forEach(p=>{L(p,OL(c2),3);L(p,c2,1.5)});
 [[27,31,22,22,20,15],[41,30,45,21,49,14]].forEach(p=>{L(p,ink,2.8);L(p,c2,1.3);S(pE(p[4],p[5]-1,3.2,3.2),c3,{d:.9,lw:1.6,ol:OL(c3)})});
 S(pC([34,28,46,31,51,43,46,56,34,59,22,56,17,43,22,31]),c1,{d:3,lw:2.2,ol:ink,in:()=>el(g,30,56,12,6,lt)});
 eye(26,42,5,{sk:c1,lid:[-.75,-.35]});eye(40.5,42,5.6,{sk:c1,lid:[-.35,-.75]});
 L([28,51,33,53.4,39,50.6],ink,1.4);S(pC(['k',31.6,52.6,'k',36.4,52.4,36,56.6,33.4,57.4]),'#ff6a90',{d:.4,e:0,lw:1.2,ol:ink,rim:0});
 blush(20.6,49,2.8);blush(46.4,49,3)});

// 15 Kokonis – fest eingesponnen; aus dem Spalt funkelt ein wacher Blick
def(15,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.55);
 gsh(48,18);glow(48,46,30,c3,.22);
 L([48,14,48,2],al('#ffffff',.9),1.2);
 S(pC([48,11,63,20,70,42,65,66,'k',48,89,31,66,26,42,33,20]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{
  [[22,26,48,20,74,26],[22,58,48,66,74,58],[26,70,48,78,70,70]].forEach(p=>{L(p,al(ink,.4),1);L(p.map((v,i)=>i%2?v+1.6:v),al('#ffffff',.6),.9)});
  [[34,14,30,30],[62,14,66,30],[40,66,44,86],[56,66,52,86]].forEach(p=>L(p,al(c2,.35),.9));el(g,36,28,4,8,al('#ffffff',.45))}});
 S(pC([29,43,40,33,56,33,67,43,57,53,39,53]),'#2a1638',{d:0,e:0,lw:2,ol:ink,rim:0,in:()=>soft(48,44,18,10,c3,.45)});
 eye(40,43.4,4.6,{sk:'#2a1638'});eye(56,43.4,4.6,{sk:'#2a1638'});
 leafS(49,13,11,4.6,-.5,'#7ac060',{lw:1.6});
 L([40,74,43,70,46,75,50,70,53,75,56,71],OL(c3),2.4);L([40,74,43,70,46,75,50,70,53,75,56,71],c3,1.1);
 [[20,36,16,34],[76,36,80,34],[18,52,13,52],[78,52,83,52]].forEach(p=>L(p,al('#ffffff',.8),1))});

// 16 Toxifalter – Giftfalter; die Flügelaugen starren zurück
def(16,({c1,c2,c3})=>{const ink=OL(c1),bd=sh(c1,-.45);
 gsh(48,22,90,3);glow(48,44,40,c2,.16);
 const wing=()=>{S(pC([45,52,30,54,18,64,14,78,'k',10,90,22,82,34,76,44,62]),c2,{d:2,lw:2,ol:ink,in:()=>{el(g,26,70,4.6,4.6,c3);el(g,26,70,2.2,2.2,bd)}});
  S(pC([45,46,36,22,22,8,8,8,'k',2,20,6,36,18,50,34,54]),c1,{d:2.6,lw:2.2,ol:ink,in:()=>{F(pC([44,48,30,30,16,16,10,26,18,42,32,50]),mix(c1,c2,.55));
   [[45,46,22,14],[45,48,10,28],[45,50,16,44]].forEach(p=>L(p,al(ink,.4),.8));el(g,19,26,7.4,7.4,c3);el(g,19,26,5,5,bd);el(g,19,26,2.4,2.4,c2);el(g,17.4,24.4,1.1,1.1,'#ffffff');
   [[8,12],[5,22],[9,38]].forEach(([x,y])=>el(g,x,y,1.6,1.6,c3))}})};
 wing();flip(48,wing);
 S(pC([48,52,52.4,58,51,72,48,80,45,72,43.6,58]),bd,{d:1.2,lw:1.9,ol:OL(bd),in:()=>[60,66,72].forEach(y=>L([42,y,54,y],c3,1.5))});
 S(pE(48,48,5.6,6.6),bd,{d:1.2,lw:1.9,ol:OL(bd),in:()=>el(g,48,50,4,3,mix(bd,'#ffffff',.25))});
 [[45,28,40,18,34,15,33,19],[51,28,56,18,62,15,63,19]].forEach(p=>{L(p,OL(bd),2.6);L(p,bd,1.2)});
 S(pE(48,36,8.4,7.6),bd,{d:1.4,lw:2,ol:OL(bd)});
 eye(43.6,35,3.6,{sk:bd,dir:-1});eye(52.4,35,3.6,{sk:bd,dir:1});
 L([45.6,40.6,48,41.8,50.4,40.6],'#ffd8f0',1);
 [[70,60,1.2],[26,50,1],[76,44,.9],[14,58,1]].forEach(([x,y,r])=>spark(x,y,r*1.6,c3))},[.96,0,0]);

// 17 Funkel – zappeliger Funkenball, immer unter Strom
def(17,({c1,c2,c3})=>{const ink=OL(c2),p=[];for(let i=0;i<20;i++){const a=i/20*TAU-PI/2,r=i%2?20:28.5;if(!(i%2))p.push('k');p.push(48+cos(a)*r,53+sin(a)*r*.98)}
 gsh(48,24);glow(48,52,40,c1,.3);
 S(pE(40,85,6.4,3.2),c2,{d:.8,lw:1.8,ol:ink});S(pE(56,85,6.4,3.2),c2,{d:.8,lw:1.8,ol:ink});
 S(pC(p),c1,{d:3,lw:2.2,ol:ink,in:()=>el(g,46,50,16,15,mix(c1,'#ffffff',.45))});
 [[27,58,19,52,15,44],[69,58,77,52,81,44]].forEach(q=>{S(pT(q,[3,2.8,2.6]),c1,{d:.8,lw:1.8,ol:ink});S(pE(q[4],q[5]-1,4,4),c2,{d:1,lw:1.8,ol:ink})});
 L([48,26,51,17,46,13],ink,2.6);L([48,26,51,17,46,13],c2,1.2);spark(45.4,11,3.4,'#ffffff');
 eye(40,49,5.8,{sk:c1});eye(56,49,5.8,{sk:c1});
 omouth(48,58.4,6,6.4);blush(31.6,58,3.2);blush(64.4,58,3.2);
 bolt([12,66,18,70,14,74,20,80],'#fff6a0',1.5);bolt([84,66,78,70,82,74,76,80],'#fff6a0',1.5)});

// 18 Blitzar – Blitzhund auf dem Sprung, eine Pfote schon in der Luft
def(18,({c1,c2,c3})=>{const ink=OL(c2),dk=sh(c1,-.2),wh='#fffbe8';
 gsh(52,30);
 S(pP([70,58,81,51,77,47,93,31,85,48,89,52,74,65]),c1,{d:1.4,lw:2,ol:ink});
 [[46,62,45,74,44,85],[71,62,75,74,74,85]].forEach(q=>{S(pT(q,[4.2,3.5,3.1]),dk,{d:1,lw:1.9,ol:ink});S(pE(q[4]-1.4,86,4.6,2.5),c2,{d:.6,lw:1.7,ol:ink})});
 S(pC(['k',35,48,'k',38,33,44,43,'k',49,30,53,43,'k',60,34,61,46,'k',69,41,67,50,50,52]),c2,{d:1.4,lw:2,ol:ink});
 S(pC([32,50,50,46,68,48,77,56,73,66,56,69,38,69,29,60]),c1,{d:3,lw:2.1,ol:ink,in:()=>{el(g,52,72,22,6,wh);F(pP([55,50,63,50,59,57,65,57,54,68,57,60,51,60]),c2)}});
 S(pT([65,62,70,74,69,85],[4.9,4,3.6]),c1,{d:1.2,lw:1.9,ol:ink});S(pE(67.4,86,5,2.7),c2,{d:.6,lw:1.7,ol:ink});
 S(pT([37,62,31,70,23,71],[4.9,4,3.5]),c1,{d:1.2,lw:1.9,ol:ink});S(pE(21,71.4,3.6,4,.2),c2,{d:.8,lw:1.7,ol:ink});
 S(pC([26,47,'k',26,60,31,55,'k',35,63,38,55,'k',43,58,43,48]),wh,{d:1.3,lw:1.8,ol:ink});
 [[39,22,45,1,49,12,56,5,53,28],[20,25,12,8,21,14,23,5,31,19]].forEach(q=>S(pP(q),c1,{d:1.4,lw:2,ol:ink,in:()=>F(pE(q[2]+2,q[3]+2,7,9),c2)}));
 S(pC([34,17,46,21,50,33,'k',58,39,50,43,'k',52,51,42,49,30,51,19,49,'k',8,46,9,40,18,33,22,23]),c1,{d:2.6,lw:2.1,ol:ink,in:()=>{S(pC([4,44,15,43,26,46,34,53,16,55,4,50]),wh,{d:0,e:0,lw:0,rim:0});F(pP([31,15,37,15,35,23,39,23,32,32,33.4,25,30,25]),c2)}});
 nose(10.4,41.6,2.3);L([11,45.6,18,47.6,26,46.2,30,43],ink,1.4);fang(17,47.2,2.2,.9);
 eye(24,34,4.2,{far:1,sk:c1,m:2});eye(38.6,34,5.2,{sk:c1,m:2});
 bolt([6,60,12,64,8,68,14,74],'#fff6a0',1.5)});

// 19 Kieselin – gemütlicher Kiesel mit Blümchen; denkt langsam, aber gründlich
def(19,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.3),ms='#7ab860';
 gsh(48,30);
 S(pE(34,86,8.4,3.6),c2,{d:.8,lw:1.9,ol:ink});S(pE(62,86,8.4,3.6),c2,{d:.8,lw:1.9,ol:ink});
 S(pE(16,62,5,6,.3),c2,{d:1,lw:1.9,ol:ink});S(pE(80,62,5,6,-.3),c2,{d:1,lw:1.9,ol:ink});
 L([52,31,53,22],OL(ms),3);L([52,31,53,22],ms,1.5);leafS(53,26,7,2.8,-.2,ms,{lw:1.3});flower(53,19,3.2,c3,'#ff9a4a');
 S(pC([48,30,68,34,80,52,78,72,62,84,36,84,20,72,18,52,30,34]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{
  el(g,38,44,12,8,lt);[[66,70,2.4],[28,68,1.8],[72,58,1.4],[58,78,1.6],[24,56,1.2]].forEach(([x,y,r])=>el(g,x,y,r,r*.8,al(c2,.55)));
  S(pC(['k',52,22,'k',86,22,'k',86,50,80,46,'k',76,52,71,44,'k',66,48,62,40,'k',56,42]),ms,{d:0,e:0,lw:1.4,rim:0,ol:OL(ms)});
  L([26,40,31,46,28,50,33,55],al(ink,.7),1.1)}});
 eye(38,59,5.6,{sk:c1});eye(58,59,5.6,{sk:c1});
 S(pE(48,69.4,2.2,1.8),'#3a1820',{d:0,e:0,lw:1,ol:ink,rim:0});blush(28.6,67,3.4);blush(67.4,67,3.4)});

// 20 Granitor – Panzergürtel aus Granit, lacht über jeden Steinschlag
def(20,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#fff4dc',.45);
 gsh(52,32);
 S(pC(['k',80,62,'k',93,68,82,72]),c1,{d:.8,lw:1.9,ol:ink});
 [[40,74,39,85],[72,74,73,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[5,4.6]),sh(c1,-.2),{d:1,lw:1.9,ol:ink});S(pE(c-1,86,6,2.8),sh(c1,-.2),{d:.6,lw:1.7,ol:ink})});
 [[44,29,-.25],[56,26,0],[68,29,.25]].forEach(([x,y,a])=>S(pC(tr(['k',-3.4,1,'k',0,-8,'k',3.4,1],x,y,a)),c3,{d:.8,lw:1.7,ol:OL(c3)}));
 S(pC([30,52,42,32,56,28,70,32,83,48,85,66,72,78,40,78,28,68]),c2,{d:3.2,lw:2.2,ol:ink,in:()=>{
  [[44,26,36,54,42,82],[57,24,53,52,57,82],[70,26,70,54,72,82]].forEach(p=>{L(p,al(ink,.6),1.4);L(p.map((v,i)=>i%2?v:v+1.6),al('#ffffff',.22),1)});
  [[48,40],[64,44],[78,56],[62,66],[46,62]].forEach(([x,y])=>el(g,x,y,1.4,1.1,al('#ffffff',.25)))}});
 [[30,74,28,85],[62,76,63,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[5.4,5]),c1,{d:1.1,lw:1.9,ol:ink});S(pE(c-1.4,86,6.6,3),c1,{d:.6,lw:1.8,ol:ink});[-3,-.6,1.8].forEach(k=>claw(c-2.4+k*1.3,86.8,PI*.75,1.8))});
 [[31,46,36,34,40,48],[13,50,12,38,22,46]].forEach(([a,b,c,d,e,f])=>S(pC(['k',a,b,'k',c,d,'k',e,f]),c1,{d:1,lw:1.9,ol:ink,in:()=>F(pC(['k',a+2,b,'k',c,d+5,'k',e-2,f]),'#d8a090')}));
 S(pC([24,45,36,46,43,57,39,70,24,74,10,69,5,58,10,48]),c1,{d:2.6,lw:2.2,ol:ink,in:()=>el(g,16,68,14,7,lt)});
 S(pC(['k',9,62,18,64,'k',31,61,27,69,17,72,11,68]),'#3a1418',{d:0,e:0,lw:1.5,ol:ink,rim:0,in:()=>el(g,19,71,6,3,'#f0607a')});fang(13,63,2.4,1);fang(25.6,63,2.4,1);
 nose(7.4,57,2.2);eye(16.6,54,3.6,{far:1,sk:c1});eye(29.6,54,4.3,{sk:c1});blush(35,63,2.8)});

// 21 Monolithos – uralter Felskoloss, in dessen Brust eine Rune glimmt
def(21,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#fff4dc',.3),ms='#6aa850';
 gsh(48,40);
 const side=()=>{S(pC(['k',27,70,'k',45,70,'k',46,88,'k',24,88]),c2,{d:1.6,lw:2.1,ol:ink});
  crys(15,31,11,3.2,-.35,c3,{gl:1});
  S(pE(17,41,10,9),c2,{d:2,lw:2.1,ol:ink});
  S(pT([15,46,10,60,12,72],[7,8,9]),c1,{d:2,lw:2.1,ol:ink});
  S(pC(['k',3,70,'k',21,67,'k',25,80,'k',19,89,'k',4,89]),c1,{d:2,lw:2.1,ol:ink,in:()=>[[9,72,9,88],[15,71,15,88]].forEach(p=>L(p,al(ink,.5),.9))})};
 side();flip(48,side);
 S(pC(['k',26,30,'k',70,30,'k',77,56,'k',65,75,'k',31,75,'k',19,56]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{el(g,38,40,12,8,lt);
  [[26,36,34,44,30,52],[68,34,62,42,66,50],[40,74,44,66]].forEach(p=>L(p,al(ink,.6),1.1));
  glow(48,54,13,c3,.6);g.save();g.strokeStyle=c3;g.lineWidth=2;g.lineCap='round';g.beginPath();for(let t=0;t<=1;t+=.03){const a=t*TAU*1.9,r=1+t*8.4;g.lineTo(48+cos(a)*r,54+sin(a)*r)}g.stroke();g.strokeStyle='#ffffff';g.lineWidth=.7;g.stroke();g.restore()}});
 S(pC(['k',35,13,'k',61,13,'k',64,33,'k',32,33]),c1,{d:2.4,lw:2.2,ol:ink,in:()=>{F(pP([30,20,66,20,66,23,30,23]),al(ink,.35));
  S(pC(['k',30,8,'k',66,8,'k',66,18,60,15,'k',56,20,51,15,'k',46,19,41,15,'k',36,19]),ms,{d:0,e:0,lw:1.3,rim:0,ol:OL(ms)})}});
 eye(42,26.4,3.8,{sk:c1});eye(54,26.4,3.8,{sk:c1})});

// 22 Pfützel – Pfützenkind mit Kulleraugen obendrauf und Seerosenhut
def(22,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.6),lf='#6ac060';
 gsh(48,28);
 S(pC([60,72,76,68,88,54,'k',95,42,90,62,80,78,62,84]),c2,{d:1.4,lw:2,ol:ink,in:()=>L([66,76,80,68,90,52],al('#ffffff',.45),1)});
 S(pE(30,86,6.4,3),c2,{d:.7,lw:1.8,ol:ink});S(pE(56,86,6.4,3),c2,{d:.7,lw:1.8,ol:ink});
 S(pE(30,40,10.6,10.6),c1,{d:2,lw:2.1,ol:ink});S(pE(56,40,10.6,10.6),c1,{d:2,lw:2.1,ol:ink});
 S(pC([43,42,63,47,72,62,66,80,44,86,23,80,15,64,23,47]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{el(g,42,78,20,10,lt);el(g,30,40,9.6,9.6,c1);el(g,56,40,9.6,9.6,c1);[[64,58,2.2],[60,66,1.5],[20,60,1.6]].forEach(([x,y,r])=>el(g,x,y,r,r,al(c2,.5)))}});
 eye(30,40,6.8,{sk:c1});eye(56,40,6.8,{sk:c1});
 S(pC([23,62,43,68,62,62,54,74,43,77,31,74]),'#3a1420',{d:0,e:0,lw:1.6,ol:ink,rim:0,in:()=>el(g,43,77,9,4.4,'#f47a94')});
 blush(19,66,3.2);blush(66,66,3.2);
 S(pC([43,31,'k',47,27,53,25,57,29,52,34,'k',47,31,42,34,34,33,32,28,38,25]),lf,{d:1,lw:1.7,ol:OL(lf)});bub(84,30,2);bub(12,40,1.5)});

// 23 Teichard – träger Ochsenfrosch mit Giftwarzen und praller Schallblase
def(23,({c1,c2,c3})=>{const ink=OL(c1),lt=mix(c1,c3,.7);
 gsh(50,32);
 S(pC([58,62,74,57,86,68,84,82,64,86,55,77]),sh(c1,-.12),{d:2,lw:2.1,ol:ink});S(pC([58,84,70,81,86,84,90,88,60,89]),sh(c1,-.12),{d:.8,lw:1.9,ol:ink});
 S(pE(31,29,9.6,9.6),c1,{d:2,lw:2.1,ol:ink});S(pE(53,27,9.6,9.6),c1,{d:2,lw:2.1,ol:ink});
 S(pC([40,32,62,35,76,52,78,72,64,84,34,84,20,74,17,54,25,39]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{el(g,31,29,8.6,8.6,c1);el(g,53,27,8.6,8.6,c1);
  [[66,46,3.4],[72,58,2.6],[62,58,1.8],[70,70,2],[58,40,1.6]].forEach(([x,y,r])=>{el(g,x,y,r,r,c2);el(g,x-r*.3,y-r*.3,r*.35,r*.35,mix(c2,'#ffffff',.5))})}});
 S(pE(33,66,15.4,13.4),lt,{d:2.6,lw:2,ol:ink,in:()=>{hl(26,60,3,5,.5,.7);[[24,70,42,74],[26,75,40,78]].forEach(p=>L(p,al(ink,.25),.8))}});
 S(pT([47,66,46,77,45,84],[4.4,4,3.6]),c1,{d:1.1,lw:1.9,ol:ink});S(pC([38,84,46,81,52,84,54,88,36,88]),c1,{d:.7,lw:1.8,ol:ink,in:()=>[[42,84,41,88],[47,84,47,88]].forEach(p=>L(p,al(ink,.5),.8))});
 L([18,51,30,55.4,48,54,62,47],ink,1.6);el(g,24,45,.9,.9,ink);el(g,30,45.6,.9,.9,ink);
 eye(31,29,6.2,{sk:c1});eye(53,27,6.2,{sk:c1})});

// 24 Pilzling – schüchterner Pilzknirps, versteckt die roten Backen
def(24,({c1,c2,c3})=>{const ink=OL(c2),sk=OL(c1);
 gsh(48,24);
 S(pE(40,86,6,3),sh(c1,-.15),{d:.7,lw:1.8,ol:sk});S(pE(56,86,6,3),sh(c1,-.15),{d:.7,lw:1.8,ol:sk});
 S(pC([36,50,60,50,65,68,61,84,35,84,31,68]),c1,{d:2.8,lw:2.1,ol:sk});
 S(pC([48,12,70,18,85,38,82,53,'k',74,48,66,55,'k',57,49,48,56,'k',39,49,30,55,'k',22,48,14,53,11,38,26,18]),c2,{d:3.4,lw:2.2,ol:ink,in:()=>{
  [[34,26,6,5],[58,22,5,4],[72,38,5,4.4],[48,38,4,3.4],[22,40,4,3.6],[62,45,2.6,2.2],[36,45,2.4,2]].forEach(([x,y,a,b])=>{el(g,x,y,a,b,c3);el(g,x+a*.2,y+b*.3,a*.7,b*.6,al('#e8d8e8',.6))})}});
 leafS(52,13,9,3.8,-.6,'#7ac060',{lw:1.5});
 eye(41.6,66,3.8,{sk:c1});eye(54.4,66,3.8,{sk:c1});
 L([45.6,72.4,47,73.6,48,72.6,49,73.6,50.4,72.4],sk,1.1);
 soft(36,72,5,3.4,'#ff5a7a',.6);soft(60,72,5,3.4,'#ff5a7a',.6);
 S(pE(33.4,73,3.6,3.2,.4),c1,{d:.8,lw:1.8,ol:sk});S(pE(62.6,73,3.6,3.2,-.4),c1,{d:.8,lw:1.8,ol:sk});
 [[22,66,1.4],[76,62,1.2],[80,72,1]].forEach(([x,y,r])=>el(g,x,y,r,r,al('#ffffff',.8)))});

// 25 Sporagon – Pilzhüne; unter der Hutkrempe kreisen hypnotische Augen
def(25,({c1,c2,c3})=>{const ink=OL(c2),sk=OL(c1),dk=sh(c1,-.14);
 gsh(48,30);
 S(pC(['k',62,74,'k',80,80,64,84]),c1,{d:1,lw:1.9,ol:sk});
 [[36,74,35,85],[58,74,60,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[6.4,5.8]),dk,{d:1.2,lw:2,ol:sk});S(pE(c-1,86,8,3.2),dk,{d:.7,lw:1.8,ol:sk})});
 S(pC([35,44,61,44,70,60,65,80,48,84,31,80,26,60]),c1,{d:3,lw:2.2,ol:sk,in:()=>{el(g,46,70,11,12,mix(c1,'#ffffff',.5));g.save();g.strokeStyle=al(c2,.7);g.lineWidth=1.4;g.beginPath();for(let t=0;t<=1;t+=.04){const a=t*TAU*1.6,r=.6+t*5;g.lineTo(46+cos(a)*r,69+sin(a)*r)}g.stroke();g.restore()}});
 [[29,52,18,58,14,70],[67,52,78,58,82,70]].forEach(q=>{S(pT(q,[5,5.4,5]),c1,{d:1.4,lw:2,ol:sk});S(pE(q[4],q[5]+2,6,5.6),dk,{d:1.4,lw:2,ol:sk})});
 S(pC([30,34,66,34,62,50,48,54,34,50]),c1,{d:2,lw:2.1,ol:sk});
 S(pC([29,50,35,55,41,51,48,56,55,51,61,55,67,50,62,47,34,47]),c3,{d:.8,lw:1.7,ol:sk});
 eye(41,42.6,4.4,{sk:c1});eye(55,42.6,4.4,{sk:c1});L([45,48.4,48,49.6,51,48.4],sk,1.2);g.save();g.translate(0,-5);
 S(pC([48,6,72,11,90,28,88,38,'k',79,34,72,40,'k',64,34,56,40,'k',48,35,40,40,'k',32,34,24,40,'k',17,34,8,38,6,28,24,11]),c2,{d:3.4,lw:2.2,ol:ink,in:()=>{
  [[30,18,6,4.6],[56,14,5,4],[74,24,5,4],[46,26,3.6,3],[16,28,3.6,3],[64,30,2.4,2]].forEach(([x,y,a,b])=>{el(g,x,y,a,b,c3);el(g,x+a*.2,y+b*.3,a*.7,b*.6,al('#f0d0e0',.6))})}});
 g.restore();[[10,50,2.2],[86,48,1.8],[90,60,1.4],[6,62,1.4]].forEach(([x,y,r])=>{glow(x,y,r*2.4,'#ff9ad0',.6);el(g,x,y,r,r,'#ffe0f0')})},[.92,0,0]);

// 26 Aschlin – Aschehäufchen, in dem noch Glut wohnt
def(26,({c1,c2,c3})=>{const ink=OL(c1),em='#ffb040';
 gsh(48,30);glow(48,64,32,c2,.22);
 L([50,16,54,10,50,5],al('#ffffff',.5),1.6);
 fire(48,34,7,17,.1);
 S(pE(18,72,5.4,4.4,.5),c1,{d:1,lw:1.9,ol:ink});S(pE(78,72,5.4,4.4,-.5),c1,{d:1,lw:1.9,ol:ink});
 S(pC([48,29,61,43,73,64,77,80,62,87,34,87,19,80,23,64,35,43]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{el(g,40,52,8,10,mix(c1,'#ffffff',.25));
  [[60,50,64,58,61,64,66,72],[30,62,33,70,29,76],[52,76,58,80,56,86]].forEach(p=>{L(p,'#7a1c0c',2.6);L(p,em,1.2)});
  [[70,78,1.6],[26,82,1.3],[44,40,1.1]].forEach(([x,y,r])=>{glow(x,y,r*2.4,em,.8);el(g,x,y,r,r,c3)})}});
 eye(39,62,5.4,{sk:c1});eye(57,62,5.4,{sk:c1});
 L([44,71.4,48,73.6,52,71.4],ink,1.4);soft(31,70,4.4,3,c2,.6);soft(65,70,4.4,3,c2,.6)});

// 27 Schlackor – Schlackenbrocken mit Lavabauch und Unterbiss
def(27,({c1,c2,c3})=>{const ink=OL(c1),dk=sh(c1,-.25),lava=c2;
 gsh(48,40);glow(48,70,36,c2,.2);
 [[36,31,-.3],[48,27,0],[60,31,.3]].forEach(([x,y,a])=>S(pC(tr(['k',-4.4,2,'k',0,-10,'k',4.4,2],x,y,a)),dk,{d:1,lw:1.9,ol:ink}));
 S(pC([26,40,48,31,70,40,83,60,81,80,60,87,36,87,15,80,13,60]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{
  [[24,44,30,52,26,58],[72,44,66,52,70,58],[48,32,50,38]].forEach(p=>{L(p,'#5a1408',2.8);L(p,lava,1.3)});
  S(pC([30,74,40,68,56,68,66,74,62,90,34,90]),'#7a1c0c',{d:0,e:0,lw:1.6,ol:ink,rim:0,in:()=>{el(g,48,82,17,10,lava);el(g,46,84,10,6,c3);[[40,78],[54,80],[47,75]].forEach(([x,y])=>el(g,x,y,1.4,1.4,'#fff4c0'))}})}});
 const arm=()=>{S(pC([4,60,15,52,25,60,25,78,13,86,2,76]),dk,{d:2.2,lw:2.1,ol:ink,in:()=>{L([8,62,14,68,10,74],'#5a1408',2.4);L([8,62,14,68,10,74],lava,1.1)}})};arm();flip(48,arm);
 S(pC(['k',26,46,38,43,'k',46,48,36,50]),dk,{d:.8,lw:1.8,ol:ink});S(pC(['k',70,46,58,43,'k',50,48,60,50]),dk,{d:.8,lw:1.8,ol:ink});
 eye(37,53,4.6,{sk:c1});eye(59,53,4.6,{sk:c1});
 S(pC(['k',34,62,'k',62,62,'k',59,66,'k',37,66]),'#3a0c08',{d:0,e:0,lw:1.5,ol:ink,rim:0});fang(38.6,62,3.4,1.3,PI);fang(57.4,62,3.4,1.3,PI);fang(45,62,2.2,1,PI);fang(51,62,2.2,1,PI);
 g.save();g.lineWidth=1.2;el(g,66,16,5,2.4,0,al('#ffffff',.5));el(g,72,7,3.4,1.6,0,al('#ffffff',.4));g.restore()});

// 28 Nebelin – kichernder Nebelgeist, kaum mehr als ein Hauch
def(28,({c1,c2,c3})=>{const ink=OL(c2);
 glow(48,48,36,c1,.3);gsh(48,16,90,3);
 S(pT([52,23,58,13,52,8,47,12],[3.4,2.8,2.2,1.4]),c1,{d:1,lw:2,ol:ink});
 S(pC([48,20,64,26,71,45,67,61,'k',71,76,61,70,'k',56,84,50,72,'k',42,82,38,70,'k',27,76,30,61,25,45,32,26]),c1,{d:3.2,lw:2.2,ol:ink,sc:mix(c1,c2,.55),in:()=>{el(g,42,38,13,13,al('#ffffff',.4));soft(48,76,22,10,c2,.35)}});
 S(pE(17,52,4.6,4,.4),c1,{d:1,lw:1.9,ol:ink});S(pE(79,50,4.6,4,-.4),c1,{d:1,lw:1.9,ol:ink});
 eye(40,44,5.2,{sk:c1});eye(56,44,5.2,{sk:c1});
 omouth(48,54,4.6,5.4);blush(31.6,53,3.2);blush(64.4,53,3.2);
 [[82,30,1.6],[14,34,1.3],[78,70,1.2]].forEach(([x,y,r])=>el(g,x,y,r,r,al('#ffffff',.7)))});

// 29 Spukat – Geisterkatze mit Schalk im Blick, schwebt statt zu schleichen
def(29,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.45);
 glow(48,50,36,c1,.25);gsh(50,18,90,3);
 S(pT([62,66,78,68,88,58,86,46,79,44,78,50],[5,4.6,4,3.2,2.2,1.2]),c1,{d:1.4,lw:2,ol:ink,in:()=>[[76,66],[84,60],[86,50]].forEach(([x,y])=>L([x-3,y-3,x+3,y+3],c2,1.6))});
 S(pC([34,50,62,50,69,66,'k',76,85,63,78,'k',55,89,47,78,'k',36,87,31,70]),c1,{d:3,lw:2.2,ol:ink,sc:mix(c1,c2,.5),in:()=>{el(g,46,66,9,12,lt);soft(52,84,20,8,c2,.4)}});
 [[30,29,23,5,43,20],[54,20,73,5,66,29]].forEach(([a,b,c,d,e,f])=>S(pC(['k',a,b,(a+c)/2-1,(b+d)/2,'k',c,d,(c+e)/2+1,(d+f)/2,'k',e,f]),c1,{d:1.6,lw:2.1,ol:ink,in:()=>F(pC(['k',a+3,b,'k',c+(c<48?2:-2),d+7,'k',e-3,f]),c2)}));
 S(pC([48,19,64,23,73,39,'k',79,47,70,48,64,55,48,59,32,55,26,48,'k',17,47,23,39,32,23]),c1,{d:3,lw:2.2,ol:ink,in:()=>{el(g,48,52,12,8,lt);[[44,20,45,27],[48,19,48,27],[52,20,51,27]].forEach(p=>L(p,c2,1.6))}});
 eye(39,40,5.4,{sk:c1,dir:-1});eye(57,40,5.4,{sk:c1,dir:1});
 S(pC([46.4,47,49.6,47,48,49.2]),'#ff9ab8',{d:0,e:0,lw:1,ol:ink,rim:0});L([40,50.4,44,53,48,50.4,52,53,56,50.4],ink,1.4);fang(44.6,52.2,2.2,.9);fang(51.4,52.2,2.2,.9);
 [[34,48,25,46],[34,50.6,26,52],[62,48,71,46],[62,50.6,70,52]].forEach(p=>L(p,al('#ffffff',.8),.8));
 S(pE(27,66,5.2,4.6,.3),c1,{d:1.1,lw:1.9,ol:ink,in:()=>el(g,26,67,2,1.6,'#ff9ab8')});S(pE(70,62,5.2,4.6,-.3),c1,{d:1.1,lw:1.9,ol:ink,in:()=>el(g,71,63,2,1.6,'#ff9ab8')})});

// 30 Umbrazar – Schattenkutte mit Hörnern; im Dunkel der Kapuze nur Augen und Grinsen
def(30,({c1,c2,c3})=>{const ink=OL(c2),dk='#120a24';
 glow(48,46,40,c3,.14);gsh(48,26,90,4);
 horn([38,17,29,9,33,-1],3,c2,{d:1});horn([58,17,67,9,63,-1],3,c2,{d:1});
 const arm=()=>{S(pT([31,42,20,46,13,54],[5.4,5,4.4]),c1,{d:1.6,lw:2.1,ol:ink});[[-.9],[-.2],[.5]].forEach(([k])=>{const a=PI*.75+k;L([11,56,11+cos(a)*7,56+sin(a)*7],ink,3.2);L([11,56,11+cos(a)*7,56+sin(a)*7],c2,1.6)});S(pE(12,55,4,3.6),c2,{d:.9,lw:1.8,ol:ink})};arm();flip(48,arm);
 S(pC([48,11,64,19,70,40,80,70,'k',85,89,72,81,'k',64,91,56,81,'k',48,91,40,81,'k',32,91,24,81,'k',11,89,16,70,26,40,32,19]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{
  F(pC(['k',10,92,24,84,32,93,40,84,48,93,56,84,64,93,72,84,'k',86,92,'k',86,98,'k',10,98]),c3);soft(48,90,36,10,c2,.7);
  [[38,52,34,78],[58,52,62,78]].forEach(p=>L(p,al(c2,.5),1.2));
  S(pP([48,56,53,65,43,65]),c3,{d:0,e:0,lw:1.2,ol:ink,rim:0});el(g,48,62,1.4,1.4,dk)}});
 S(pE(48,33,13.6,14.6),dk,{d:0,e:0,lw:2,ol:ink,rim:0,in:()=>soft(48,36,14,12,c1,.3)});
 eye(41.6,31,4.2,{sk:dk,dir:-1});eye(54.4,31,4.2,{sk:dk,dir:1});
 S(pP([39,39,42,41.4,45,39.4,48,41.8,51,39.4,54,41.4,57,39,55,44,48,46,41,44]),c3,{d:0,e:0,lw:.8,ol:dk,rim:0})});

// 31 Frostel – Schneeball mit Eiskrone und viel zu langem Schal
def(31,({c1,c2,c3})=>{const ink=OL(c2),sc='#e8504a';
 gsh(48,26);
 crys(40,30,12,3.4,-.35,c2,{gl:1});crys(56,30,12,3.4,.35,c2,{gl:1});crys(48,28,16,4,0,mix(c2,'#ffffff',.4),{gl:1});
 S(pE(36,86,7,3.2),c2,{d:.8,lw:1.8,ol:ink});S(pE(60,86,7,3.2),c2,{d:.8,lw:1.8,ol:ink});
 S(pC([48,28,68,33,79,52,76,74,60,85,36,85,20,74,17,52,28,33]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{el(g,38,42,12,9,'#ffffff');[[66,44],[70,56],[26,58]].forEach(([x,y])=>spark(x,y,1.6,'#ffffff'))}});
 S(pC([66,66,78,70,86,82,'k',80,88,76,82,'k',72,86,66,76]),sc,{d:1.2,lw:1.9,ol:OL(sc),in:()=>[[72,72,78,84],[76,72,82,82]].forEach(p=>L(p,'#ffffff',1.2))});
 S(pC([18,62,32,69,48,71,64,69,78,62,79,70,64,78,48,80,32,78,17,70]),sc,{d:1.4,lw:1.9,ol:OL(sc),in:()=>[26,36,46,56,66].forEach(x=>L([x,62,x+3,82],'#ffffff',1.4))});
 S(pE(14,58,4.6,4,.4),c2,{d:1,lw:1.9,ol:ink});S(pE(82,58,4.6,4,-.4),c2,{d:1,lw:1.9,ol:ink});
 eye(38,51,5.4,{sk:c1});eye(58,51,5.4,{sk:c1});
 L([44.6,59,48,61,51.4,59],ink,1.4);blush(29.6,59,3.4);blush(66.4,59,3.4)});

// 32 Glazior – Gletschermammut, trägt einen Eispanzer auf dem Rücken
def(32,({c1,c2,c3})=>{const ink=OL(c2),fur=mix(c2,'#5a6a8a',.45),fi=OL(fur),ice=mix(c1,'#ffffff',.5);
 gsh(52,34);
 [[44,70,44,85],[76,70,77,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[6,5.6]),sh(fur,-.2),{d:1.2,lw:2,ol:fi});S(pE(c,86,6.6,2.8),sh(fur,-.2),{d:.6,lw:1.8,ol:fi})});
 [[52,27,12,3.2,-.2],[64,26,15,3.8,.1],[75,31,11,3,.4]].forEach(([x,y,h,w,a])=>crys(x,y,h,w,a,c3,{gl:1}));
 S(pC([30,42,54,31,76,36,87,54,85,72,70,79,36,79,24,64]),fur,{d:3.4,lw:2.2,ol:fi});
 S(pC([36,38,54,29,76,34,89,52,'k',88,64,83,58,'k',79,68,74,58,'k',68,68,63,58,'k',57,67,52,57,'k',46,65,42,55]),ice,{d:2.4,lw:2,ol:ink,sc:c2,in:()=>{[[50,36,60,48],[64,34,70,50],[78,40,80,54]].forEach(p=>L(p,al('#ffffff',.8),1.1));hl(50,38,6,2.4,-.4,.7)}});
 [[32,70,31,85],[64,72,65,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[6.6,6.2]),fur,{d:1.4,lw:2,ol:fi});S(pE(c,86,7.2,3),fur,{d:.6,lw:1.8,ol:fi,in:()=>[-3,0,3].forEach(k=>el(g,c+k-1,87,1.2,1,'#eef6ff'))})});
 S(pE(39,43,6,9.4,.2),fur,{d:1.4,lw:2,ol:fi,in:()=>el(g,39,44,3,6,'#c8a0b0')});
 S(pC([22,31,36,31,43,45,39,60,25,63,12,56,9,43]),fur,{d:2.6,lw:2.2,ol:fi});
 S(pT([15,53,10,64,11,75,17,78],[5,4.4,3.6,3]),fur,{d:1.4,lw:2.1,ol:fi,in:()=>[[6,62,16,62],[6,68,16,69],[8,74,17,74]].forEach(p=>L(p,al(fi,.5),.8))});
 horn([24,59,20,72,9,74,3,64],2.6,'#fbfbf0',{d:.8});horn([31,60,31,72,24,78],2.2,'#e8e8dc',{d:.8});
 S(pC(['k',16,30,'k',20,22,25,28,'k',30,20,34,28,'k',40,24,39,33,26,35]),ice,{d:.8,lw:1.8,ol:ink});
 eye(19.6,43,3.4,{far:1,sk:fur});eye(30.6,43,4.2,{sk:fur})});

// 33 Schneehupf – Schneehase, Ohren gespitzt, jederzeit sprungbereit
def(33,({c1,c2,c3})=>{const ink=OL(c2);
 gsh(48,26);
 puffs([[70,72,5.4],[75,68,4.4],[74,76,4.4]],72,72,c1,{ol:ink,d:1.4,lw:2});
 [[45,29,50,11,59,-1],[36,29,33,11,36,-3]].forEach((q,i)=>S(pT(q,[3.6,4.8,1.6]),c1,{d:1.4,lw:2.1,ol:ink,in:()=>L([q[0],q[1]-6,q[2],q[3],(q[2]+q[4])/2,(q[3]+q[5])/2+3],c3,2.6)}));
 S(pC([40,46,58,46,69,62,66,82,42,85,31,72]),c1,{d:3,lw:2.2,ol:ink,sc:c2});
 S(pC([46,82,58,78,70,81,74,86,48,88]),c1,{d:.8,lw:2,ol:ink,sc:c2});
 [[40,62,39,76,38,84],[47,64,47,76,47,84]].forEach((q,i)=>{S(pT(q,[3.8,3.4,3.2]),i?sh(c1,-.08):c1,{d:1,lw:1.9,ol:ink,sc:c2});S(pE(q[4]-1,85.6,4.4,2.6),c1,{d:.6,lw:1.8,ol:ink,sc:c2})});
 S(pC([30,48,'k',31,60,35,56,'k',39,63,42,56,'k',47,60,47,50]),c1,{d:1.2,lw:1.8,ol:ink,sc:c2});
 S(pC([38,25,52,27,57,39,'k',62,46,54,47,49,52,36,54,24,50,20,40,27,29]),c1,{d:2.8,lw:2.2,ol:ink,sc:c2});
 S(pC([21,41,24.6,41,22.6,43.6]),c3,{d:0,e:0,lw:1,ol:ink,rim:0});L([19,46,22.6,45,26,47.4],ink,1.2);
 eye(28,37,4.2,{far:1,sk:c1});eye(42,37,5.2,{sk:c1});blush(47,45,3);
 [[14,30,1.3],[80,40,1.5],[76,22,1.1],[12,62,1.2]].forEach(([x,y,r])=>spark(x,y,r*1.6,'#ffffff'))});

// 34 Firnbock – Steinbock der Gletscher, trägt Hörner aus blankem Eis
def(34,({c1,c2,c3})=>{const ink=OL(c2),hf='#4a5a78',hc=mix(c3,c2,.35);
 gsh(54,30);
 hoofLeg([48,64,47,75,46,84],sh(c1,-.14),hf,2.8);hoofLeg([74,64,77,75,76,84],sh(c1,-.14),hf,2.9);
 S(pC(['k',80,52,'k',90,48,84,58]),c1,{d:.8,lw:1.9,ol:ink,sc:c2});
 S(pC([36,48,56,44,74,47,83,57,79,68,58,72,40,70,31,60]),c1,{d:3.2,lw:2.2,ol:ink,sc:c2,in:()=>[[46,70,48,75,51,70,54,76,57,70,60,75,63,70]].forEach(p=>L(p,al(c2,.8),1.2))});
 hoofLeg([40,64,38,75,39,84],c1,hf,3.2);hoofLeg([68,66,72,76,71,84],c1,hf,3.3);
 S(pT([42,60,37,48,33,38],[9,7.4,6.4]),c1,{d:2,lw:2.1,ol:ink,sc:c2});
 S(pC([28,50,'k',28,66,34,60,'k',37,70,41,61,'k',46,66,46,54]),c1,{d:1.4,lw:1.9,ol:ink,sc:c2});
 const hn=(p,w,c)=>{S(pT(p,[w,w*.95,w*.75,w*.4,.4],30),c,{d:w*.45,lw:2,ol:OL(c)});const t=tube(p,[w,w*.95,w*.75,w*.4,.4],14);for(let i=1;i<13;i++)L([t.L[i][0],t.L[i][1],t.R[i][0],t.R[i][1]],al(OL(c),.5),.8)};
 hn([27,25,30,8,44,0,58,6,64,20],3.6,sh(hc,-.12));
 leafS(41,29,10,3.6,-.2,c1,{lw:1.7});
 S(pC([27,23,39,26,43,36,39,45,27,49,'k',13,49,12,43,18,34,21,26]),c1,{d:2.4,lw:2.2,ol:ink,sc:c2,in:()=>el(g,14,47,8,5,mix(c1,c2,.35))});
 S(pC(['k',16,49,'k',19,62,24,50]),c1,{d:.8,lw:1.8,ol:ink,sc:c2});
 hn([34,26,40,8,55,2,68,10,72,25],4.2,hc);
 el(g,14.6,43.6,.9,.9,ink);L([14,46.6,19,47.6,23,46],ink,1.2);
 eye(21.6,35,3.3,{far:1,sk:c1});eye(33,35,4.4,{sk:c1})});

// 35 Lumi – Lichtfünkchen mit Sternenaugen, leuchtet vor Freude
def(35,({c1,c2,c3})=>{const ink=OL(c2);
 glow(48,50,42,c1,.5);
 for(let i=0;i<10;i++){const a=i/10*TAU+.2,r1=32,r2=i%2?37:40;L([48+cos(a)*r1,52+sin(a)*r1,48+cos(a)*r2,52+sin(a)*r2],al('#ffffff',.9),1.4)}
 S(pC(['k',44,27,'k',42,15,47,21,'k',50,10,52,21,'k',57,16,54,27]),c2,{d:1,lw:1.9,ol:ink});
 S(pC([48,25,66,31,75,50,69,68,'k',48,87,27,68,21,50,30,31]),c1,{d:3.2,lw:2.2,ol:ink,sc:c2,in:()=>{el(g,42,42,14,12,'#ffffff');soft(48,78,16,10,c2,.5)}});
 S(pE(17,54,4.6,4,.4),c1,{d:1,lw:1.9,ol:ink,sc:c2});S(pE(79,48,4.6,4,-.4),c1,{d:1,lw:1.9,ol:ink,sc:c2});
 eye(39,50,6,{sk:c1});eye(57,50,6,{sk:c1});
 omouth(48,60,4.4,4.6);blush(30,59,3.4);blush(66,59,3.4);
 spark(82,22,3.4,'#ffffff');spark(14,30,2.4,'#ffffff');spark(80,76,2,'#ffffff')});

// 36 Lumina – Lichtfee im Glockenkleid, schwebt summend durch die Dämmerung
def(36,({c1,c2,c3})=>{const ink=OL(c2),wg='#f4fbff';
 glow(48,48,42,c1,.4);
 const w=()=>{S(pC([41,46,26,20,10,16,5,32,16,48,32,52]),wg,{d:1.4,lw:1.9,ol:mix(ink,'#8ab0d0',.5),fill:al(wg,.8),sc:'#b8d8f0',in:()=>[[40,46,16,22],[40,48,9,34]].forEach(p=>L(p,al('#8ab0d0',.7),.8))});
  S(pC([40,52,26,54,14,64,18,74,32,68]),wg,{d:1.2,lw:1.9,ol:mix(ink,'#8ab0d0',.5),fill:al(wg,.8),sc:'#b8d8f0',in:()=>L([40,54,18,68],al('#8ab0d0',.7),.8)})};w();flip(48,w);
 S(pC([48,40,59,46,66,70,'k',71,83,61,78,'k',54,87,48,79,'k',42,87,35,78,'k',25,83,30,70,37,46]),c1,{d:2.8,lw:2.2,ol:ink,sc:c2,in:()=>{F(pC(['k',20,90,35,80,42,89,48,81,54,89,61,80,'k',76,90,'k',76,96,'k',20,96]),c3);[[42,54,38,76],[54,54,58,76]].forEach(p=>L(p,al(c2,.7),1))}});
 S(pT([39,50,42,56,47,57],[2.4,2.2,2]),c1,{d:.6,lw:1.7,ol:ink,sc:c2});S(pT([57,50,54,56,49,57],[2.4,2.2,2]),c1,{d:.6,lw:1.7,ol:ink,sc:c2});
 heart(48,60,2.6,c3);
 S(pC(['k',38,20,'k',36,7,42,14,'k',48,3,54,14,'k',60,7,58,20]),c2,{d:1.2,lw:2,ol:ink});
 S(pC([48,15,60,19,63,31,57,41,48,43,39,41,33,31,36,19]),c1,{d:2.6,lw:2.2,ol:ink,sc:c2,in:()=>el(g,43,24,8,6,'#ffffff')});
 eye(42,31,4.2,{sk:c1,dir:-1});eye(54,31,4.2,{sk:c1,dir:1});
 L([45.6,37.4,48,38.6,50.4,37.4],ink,1.1);blush(37,36,2.6);blush(59,36,2.6);
 spark(84,30,2.6,'#ffffff');spark(12,60,2,'#ffffff');spark(80,80,1.8,c3)});

// 37 Auroriel – Morgenrotvogel mit Schleppe aus Licht
def(37,({c1,c2,c3})=>{const ink=OL(c2),lt='#fffdf0';
 glow(44,44,40,c1,.3);
 [[60,58,72,68,86,64,93,76,c3],[60,56,74,60,88,52,95,58,c2],[58,60,68,74,80,78,84,90,mix(c3,'#ffffff',.4)]].forEach(([a,b,c,d,e,f,x,y,col])=>{S(pT([a,b,c,d,e,f,x,y],[3.2,3,2.4,1],30),col,{d:1,lw:1.9,ol:OL(col)});S(pE(x,y,3.2,3.2),col,{d:1,lw:1.7,ol:OL(col),in:()=>el(g,x,y,1.2,1.2,'#ffffff')})});
 fwing(46,44,-1.95,30,20,sh(c1,-.1),c2,7,{side:-1,fan:1.1,tilt:.1,ol:ink,cc:c2});
 S(pC([30,42,46,38,60,47,64,58,52,66,36,63,27,53]),c1,{d:2.8,lw:2.2,ol:ink,sc:c2,in:()=>el(g,38,60,12,6,lt)});
 fwing(52,46,-1.0,34,22,c1,c3,8,{side:1,fan:1.2,tilt:.15,ol:ink,cc:c2});
 [[42,64,40,70],[50,65,50,71]].forEach(p=>{L(p,OL(c2),2.8);L(p,c2,1.4)});
 S(pT([34,46,28,38,26,30],[5.4,4.6,4.4]),c1,{d:1.4,lw:2.1,ol:ink,sc:c2});
 [[30,20,36,8,44,8,43,12],[28,20,30,6,37,2,38,6],[26,21,23,9,27,3]].forEach((p,i)=>{L(p,ink,2.6);L(p,i%2?c3:c2,1.3)});
 S(pC([27,18,36,22,37,31,31,37,22,37,16,31,18,22]),c1,{d:2.2,lw:2.2,ol:ink,sc:c2});
 S(pC(['k',17,27,'k',6,31,17,33]),c2,{d:.6,lw:1.7,ol:ink});
 eye(26.6,27.6,4,{sk:c1});blush(29,33,2.2);
 spark(14,56,2.4,'#ffffff');spark(78,24,2,'#ffffff')},[.86,-3,-2]);

// 38 Dornigel – Igelchen mit Blätterstacheln, trägt stolz eine Beere spazieren
def(38,({c1,c2,c3})=>{const ink=OL(c2),cr='#f8f0d4',sk=OL('#c8b890'),p=[];
 for(let i=0;i<=16;i++){const a=PI*1.05+i/16*PI*1.15,r=i%2?32:23;if(i%2)p.push('k');p.push(56+cos(a)*r*1.02,60+sin(a)*r)}p.push('k',76,84,'k',30,84);
 gsh(50,30);
 S(pC(p),c2,{d:2,lw:2.1,ol:ink,in:()=>{for(let i=1;i<16;i+=2){const a=PI*1.05+i/16*PI*1.15;L([56+cos(a)*14,60+sin(a)*14,56+cos(a)*28,60+sin(a)*27],c1,3)}}});
 S(pE(64,30,4.6,5),c3,{d:1.2,lw:1.8,ol:OL(c3),in:()=>[[62.6,29],[65.6,31.6],[64,33]].forEach(([x,y])=>el(g,x,y,.6,.6,'#fff0c0'))});leafS(64,26,5,2.2,-1.2,c1,{lw:1.2});
 [[36,84],[52,85],[66,84]].forEach(([x,y])=>S(pE(x,y+1.4,5.4,2.8),cr,{d:.6,lw:1.8,ol:sk}));
 S(pC([30,50,46,46,62,54,68,70,60,83,34,84,22,78,'k',9,70,18,60]),cr,{d:2.8,lw:2.2,ol:sk,sc:'#d8c8a0'});
 S(pE(42,48,5,5.4,-.3),cr,{d:1,lw:1.9,ol:sk,sc:'#d8c8a0',in:()=>el(g,42,49,2.6,3,'#f0a8a0')});
 S(pE(10.6,69,2.8,2.6),c3,{d:.6,e:0,lw:1.4,ol:OL(c3),rim:0});hl(10,68,.9,.6,0,.9);
 L([14,74,20,76,26,74],sk,1.3);
 eye(27,64,3.2,{far:1,sk:cr});eye(39,63,4.2,{sk:cr});blush(45,71,3.2)});

// 39 Stachelord – Dornenkeiler mit Felsplatten und einem Wald aus Stacheln
def(39,({c1,c2,c3})=>{const ink=OL(c2),tk='#fbf6e0',dk=sh(c1,-.22);
 gsh(52,34);
 for(let i=0;i<11;i++){const t=i/10,a=-PI*.98+t*PI*.95,x=58+cos(a)*20,y=58+sin(a)*16,l=20-abs(t-.45)*10;S(pC(tr(['k',-3,0,'k',0,-l,'k',3,0],x,y,a+PI/2)),i%2?c2:sh(c2,.2),{d:.8,lw:1.8,ol:ink,in:()=>F(pE(x+cos(a)*l,y+sin(a)*l,4,4),tk)})}
 [[46,68,46,85],[76,68,78,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[5.6,5]),dk,{d:1.1,lw:2,ol:ink});S(pE(c-1,86,6,2.8),c2,{d:.6,lw:1.8,ol:ink})});
 S(pC([30,50,50,42,72,46,84,58,82,72,64,78,38,78,26,66]),c1,{d:3.2,lw:2.2,ol:ink,in:()=>{el(g,54,80,24,6,mix(c1,'#fff8d0',.5));[[58,52],[70,56],[64,62]].forEach(([x,y])=>flower(x,y,1.8,c3,'#fff0a0'))}});
 [[34,70,32,85],[66,70,68,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[6.4,5.8]),c1,{d:1.3,lw:2,ol:ink});S(pE(c-1.4,86,7,3),c2,{d:.6,lw:1.8,ol:ink})});
 S(pE(40,58,8,6.4,-.2),c2,{d:1.6,lw:1.9,ol:ink});
 [[37,35,42,24,46,38],[17,38,15,27,25,33]].forEach(([a,b,c,d,e,f])=>S(pC(['k',a,b,'k',c,d,'k',e,f]),c1,{d:1,lw:1.9,ol:ink,in:()=>F(pC(['k',a+2,b,'k',c,d+5,'k',e-2,f]),'#e0a090')}));
 S(pC([29,32,43,35,48,48,44,60,30,65,14,63,'k',3,58,6,49,14,38]),c1,{d:2.8,lw:2.2,ol:ink});
 S(pE(8,54,4.6,5.4,.2),mix(c1,'#ffc8c0',.5),{d:1,lw:1.8,ol:ink});el(g,6.6,52.6,.9,1.3,ink);el(g,9.4,55.4,.9,1.3,ink);
 horn([18,62,12,66,7,58,8,50],2.6,tk,{d:.8});horn([25,64,22,70,16,66],2,sh(tk,-.1),{d:.8});
 S(pC(['k',12,40,24,37,'k',42,41,28,44,'k',14,46]),c2,{d:.8,lw:1.8,ol:ink});
 eye(20,48,3.4,{far:1,sk:c1,m:2});eye(33,48.4,4.3,{sk:c1,m:2})},[.94,2,0]);

// 40 Zischel – kleine Giftnatter, die sich gern selbst verknotet
def(40,({c1,c2,c3})=>{const ink=OL(c2),yl=mix(c3,'#ffffff',.2);
 gsh(52,32);
 S(pT([72,74,84,70,88,58,84,50],[4.4,3.8,3,1.6]),c1,{d:1.2,lw:2,ol:ink});S(pE(84,49,2.6,3),c3,{d:.8,lw:1.6,ol:OL(c3)});
 S(pE(52,77,27,9.6),c1,{d:2.6,lw:2.2,ol:ink,in:()=>{el(g,52,84,24,5,yl);[[34,74],[46,72],[60,72],[72,75]].forEach(([x,y])=>S(pP([x,y-2.4,x+2.6,y,x,y+2.4,x-2.6,y]),c2,{d:0,e:0,lw:0,rim:0}))}});
 S(pE(53,66,20,8),c1,{d:2.4,lw:2.2,ol:ink,in:()=>{el(g,53,72,17,4,yl);[[42,63],[54,62],[66,64]].forEach(([x,y])=>S(pP([x,y-2.2,x+2.4,y,x,y+2.2,x-2.4,y]),c2,{d:0,e:0,lw:0,rim:0}))}});
 S(pT([58,64,59,52,48,42],[7.4,6.6,6.2]),c1,{d:2,lw:2.2,ol:ink,in:()=>{g.save();g.strokeStyle=yl;g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(52,66);g.quadraticCurveTo(53,54,43,45);g.stroke();g.restore()}});
 S(pC([40,21,54,25,59,37,51,48,36,50,24,46,19,36,26,25]),c1,{d:2.8,lw:2.2,ol:ink,in:()=>{el(g,34,50,14,6,yl);S(pP([40,22,44,27,40,32,36,27]),c2,{d:0,e:0,lw:0,rim:0})}});
 L([24,43,32,46,42,44],ink,1.4);L([26,45,20,50,15,49],'#e83a5a',1.8);L([20,50,16,54],'#e83a5a',1.6);
 eye(29,35,5,{sk:c1,lx:.5});eye(44,35,5.6,{sk:c1,lx:-.5});
 g.save();g.fillStyle='#ffffff';g.strokeStyle=ink;g.lineWidth=1.2;g.font='bold 6px sans-serif';[['s',8,40],['s',5,32]].forEach(([t,x,y])=>{g.strokeText(t,x,y);g.fillText(t,x,y)});g.restore()});

// 41 Vipernox – Nachtkobra, spreizt die Haube mit den leuchtenden Giftmalen
def(41,({c1,c2,c3})=>{const ink=OL(c2),bl=mix(c1,'#e8d0ff',.55);
 gsh(50,32);glow(48,36,32,c3,.16);
 S(pT([70,78,84,76,90,64,86,54],[4.4,3.8,3,1.4]),c1,{d:1.2,lw:2,ol:ink});el(g,86,53,2,2.4,c3);
 S(pE(50,79,27,8.6),c1,{d:2.4,lw:2.2,ol:ink,in:()=>el(g,50,85,22,4,bl)});
 S(pE(50,70,19,7),c1,{d:2.2,lw:2.2,ol:ink,in:()=>el(g,50,75,15,3.4,bl)});
 S(pT([50,68,49,58,48,48],[8,7.4,7]),c1,{d:1.6,lw:2.2,ol:ink});
 S(pC([48,10,63,15,76,33,72,53,58,63,38,63,24,53,20,33,33,15]),c1,{d:3,lw:2.2,ol:ink,in:()=>{
  S(pC([48,30,57,36,58,52,54,66,42,66,38,52,39,36]),bl,{d:0,e:0,lw:0,rim:0});[42,48,54,60].forEach(y=>L([39,y,48,y+2,57,y],al(ink,.4),.9));
  [[30,38],[66,38]].forEach(([x,y])=>{glow(x,y,7,c3,.7);g.save();g.lineWidth=2;el(g,x,y,4.4,5.4,0,c3);g.restore();el(g,x,y,1.6,2.2,c3)})}});
 S(pC([48,13,58,18,60,28,54,36,48,39,42,36,36,28,38,18]),c1,{d:2.2,lw:2.1,ol:ink,sc:mix(c1,c2,.5)});
 eye(42.4,25,3.8,{sk:c1,dir:-1});eye(53.6,25,3.8,{sk:c1,dir:1});
 L([43,33.4,48,35.4,53,33.4],ink,1.3);fang(44.6,34,3,1);fang(51.4,34,3,1);
 L([48,36,48,42,45.6,45],'#e83a5a',1.5);L([48,42,50.4,45],'#e83a5a',1.5);
 el(g,44.6,40,.9,1.3,c3);el(g,51.6,41.6,.8,1.2,c3)});

// 42 Wolkuu – Wölkchen mit nah am Wasser gebautem Gemüt
def(42,({c1,c2,c3})=>{const ink=OL(c2);
 gsh(48,22,90,3);
 [[30,72,2.4],[42,78,2.8],[56,76,2.4],[66,72,2.2],[48,86,2]].forEach(([x,y,s])=>wdrop(x,y,s));
 puffs([[30,46,14],[46,36,17],[64,42,15],[72,54,11],[52,56,16],[34,58,12],[22,54,9]],48,48,c1,{ol:ink,d:3.4,lw:2.2,sc:c2,ca:.5,cc:c2});
 S(pE(15,58,4.6,4,.5),c1,{d:1,lw:1.9,ol:ink,sc:c2});S(pE(81,56,4.6,4,-.5),c1,{d:1,lw:1.9,ol:ink,sc:c2});
 eye(40,48,5.8,{sk:c1});eye(57,48,5.8,{sk:c1});
 L([44,58.6,46,57.4,48,58.6,50,57.4,52,58.6],ink,1.3);blush(31,56,3.4);blush(66,56,3.4);
 wdrop(34,56,1.6);wdrop(63,57,1.6)});

// 43 Zyklonar – mürrischer Wirbelwind mit verschränkten Armen
def(43,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.6);
 gsh(48,20);
 [[16,34,-.5],[82,30,.4],[80,66,.9],[14,64,-1]].forEach(([x,y,a])=>crys(x,y,7,2.2,a,c3,{gl:1}));
 S(pC([20,26,34,20,62,20,76,26,71,42,63,57,56,72,'k',50,89,46,72,38,57,27,42]),c1,{d:3.2,lw:2.2,ol:ink,in:()=>{
  [[22,42,48,50,74,40],[30,56,48,62,66,54],[38,70,48,74,60,68],[44,80,50,82,54,79]].forEach(p=>{L(p,al(c2,.9),1.6);L(p.map((v,i)=>i%2?v+2:v),al('#ffffff',.7),1.1)})}});
 S(pE(48,24,28,7.4),lt,{d:1.6,lw:2.1,ol:ink,sc:c1,in:()=>{g.save();g.strokeStyle=al(c2,.8);g.lineWidth=1.2;g.beginPath();for(let t=0;t<=1;t+=.03){const a=t*TAU*1.7,r=t;g.lineTo(48+cos(a)*r*22,24+sin(a)*r*5)}g.stroke();g.restore()}});
 eye(39,39,5,{sk:c1,dir:-1});eye(57,39,5,{sk:c1,dir:1});
 L([43,49,48,47.4,53,49],ink,1.5);
 S(pT([26,50,34,60,46,60],[4.6,4.4,4]),c1,{d:1.2,lw:2,ol:ink});S(pT([70,50,62,58,50,57],[4.6,4.4,4]),lt,{d:1.2,lw:2,ol:ink,sc:c1});
 [[8,46,14,44],[86,46,80,44],[10,80,18,82]].forEach(p=>L(p,al('#ffffff',.85),1.2))});

// 44 Erzling – Erzkäferchen; in seinem Panzer stecken Goldnuggets
def(44,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.4);
 gsh(50,30);
 [[40,74,36,86],[56,76,56,87],[72,74,76,86]].forEach(([a,b,c,d])=>{L([a,b,c,d],ink,5);L([a,b,c,d],c2,2.8);S(pE(c-1,d,3.6,2),c2,{d:.4,lw:1.6,ol:ink})});
 S(pC([30,54,44,38,64,36,81,50,84,68,68,78,38,78,28,68]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{el(g,46,46,12,6,lt);L([56,34,58,56,56,80],al(ink,.6),1.3);
  [[44,56,4],[68,50,4.6],[72,66,3.4],[48,70,3]].forEach(([x,y,r])=>{glow(x,y,r*1.8,c3,.5);S(pP([x,y-r,x+r*.9,y-r*.2,x+r*.5,y+r,x-r*.6,y+r*.8,x-r,y-r*.1]),c3,{d:r*.3,e:r*.3,lw:1.3,ol:OL(c3)})});
  [[36,62],[78,58],[62,72],[62,42]].forEach(([x,y])=>{el(g,x,y,1.2,1.2,al(ink,.6));el(g,x-.3,y-.3,.5,.5,'#ffffff')})}});
 [[22,49,16,38,10,36],[30,47,30,36,26,31]].forEach(p=>{L(p,ink,2.8);L(p,c2,1.4);spark(p[4],p[5],2.2,c3)});
 S(pC([13,58,23,48,35,50,40,62,34,73,20,74]),c2,{d:2.2,lw:2.2,ol:ink,in:()=>el(g,22,54,6,3,mix(c2,'#ffffff',.25))});
 eye(19,61,3.6,{sk:c2});eye(30.6,61,4.2,{sk:c2});
 L([17,69,23,70.4,29,69],'#c8d0e0',1.2)});

// 45 Magnetitan – wandelnder Magnet; alles Metallische klebt an ihm
def(45,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.35),rd='#e0483e',sv='#e8eef4';
 gsh(48,34);glow(48,22,26,c3,.2);
 const side=()=>{S(pC(['k',29,76,'k',43,76,'k',44,88,'k',26,88]),c2,{d:1.4,lw:2.1,ol:ink});
  S(pT([24,48,14,42,12,30],[4.6,4.4,4]),c2,{d:1.2,lw:2,ol:ink});
  S(pC(['k',4,30,'k',9,30,9,20,13,16,17,20,'k',17,30,'k',22,30,22,19,13,10,4,19]),rd,{d:1.2,lw:2,ol:OL(rd),in:()=>{F(pP([2,25,10,25,10,32,2,32]),sv);F(pP([16,25,24,25,24,32,16,32]),sv)}})};
 side();flip(48,side);
 bolt([22,12,32,6,40,12,48,5,56,12,64,6,74,12],c3,1.4);
 L([48,28,48,19],ink,3);L([48,28,48,19],c2,1.4);S(pE(48,17,3,3),c3,{d:.8,lw:1.6,ol:OL(c3)});
 S(pC([48,27,68,31,79,50,75,72,60,82,36,82,21,72,17,50,28,31]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{el(g,38,40,12,8,lt);L([18,58,48,62,78,58],al(ink,.55),1.2);
  [[26,44],[70,44],[30,72],[66,72],[48,32]].forEach(([x,y])=>{el(g,x,y,1.4,1.4,al(ink,.6));el(g,x-.4,y-.4,.6,.6,'#ffffff')});
  S(pE(48,71,7,6),'#f4f8ff',{d:.8,e:0,lw:1.5,ol:ink,rim:0});F(pP([49.6,66.4,45.4,71.6,48,71.6,46.6,76,51,70,48.4,70]),c3)}});
 eye(38.6,47,6,{sk:c1});eye(57.4,47,6,{sk:c1});
 S(pC(['k',40,56,'k',56,56,'k',55,60,'k',41,60]),'#2a3040',{d:0,e:0,lw:1.3,ol:ink,rim:0});[44,48,52].forEach(x=>L([x,56,x,60],'#8a94a8',1))});

// 46 Korallin – Korallenknirps mit Geweih aus Ästchen, tanzt in der Strömung
def(46,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#ffffff',.5);
 gsh(48,26);
 [[38,36,32,22,24,18],[33,24,36,14],[48,34,48,18,44,8],[48,20,54,12],[58,36,64,22,72,18],[63,24,60,14]].forEach(p=>{L(p,ink,6.4);L(p,c2,4);const n=p.length;S(pE(p[n-2],p[n-1],2.8,2.8),c3,{d:.7,lw:1.5,ol:ink})});
 [[26,78],[34,82],[43,84],[53,84],[62,82],[70,78]].forEach(([x,y],i)=>S(pE(x,y,4.6,6,(i-2.5)*.12),c2,{d:1,lw:1.9,ol:ink}));
 S(pC([48,34,66,39,76,56,73,72,60,80,36,80,23,72,20,56,30,39]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{el(g,40,48,12,9,lt);[[66,52,2],[70,62,1.5],[28,66,1.6],[60,44,1.2]].forEach(([x,y,r])=>el(g,x,y,r,r,al(c3,.8)))}});
 S(pE(16,62,4.6,4,.5),c1,{d:1,lw:1.9,ol:ink});S(pE(80,58,4.6,4,-.5),c1,{d:1,lw:1.9,ol:ink});
 eye(39,58,4.8,{sk:c1});eye(57,58,4.8,{sk:c1});
 omouth(48,66,4,4.4);blush(30.6,66,3.4);blush(65.4,66,3.4);
 bub(84,34,2.4);bub(12,40,1.8);bub(86,22,1.4)});

// 47 Riffgard – alte Riffschildkröte; auf ihrem Panzer wächst ein ganzes Korallenbeet
def(47,({c1,c2,c3})=>{const ink=OL(c2),sk=OL(c1),lt=mix(c2,'#ffffff',.55);
 gsh(52,34);
 S(pC(['k',82,62,'k',94,66,84,70]),c2,{d:.8,lw:1.9,ol:ink});
 S(pC([64,66,78,66,84,80,76,87,64,84]),sh(c2,-.15),{d:1.4,lw:2,ol:ink});
 [[50,30,46,18,40,14],[47,20,52,12],[66,30,70,18,76,16],[69,21,64,13]].forEach(p=>{L(p,sk,5.6);L(p,mix(c1,'#ffffff',.3),3.2);const n=p.length;S(pE(p[n-2],p[n-1],2.4,2.4),c3,{d:.6,lw:1.4,ol:sk})});
 S(pC([28,58,34,38,56,27,78,34,88,54,82,68,60,73,36,71]),c1,{d:3.4,lw:2.2,ol:sk,in:()=>{g.save();g.strokeStyle=al(sk,.5);g.lineWidth=1.1;[[58,46,10],[40,54,8],[76,52,8],[58,66,8],[46,36,7],[70,36,7]].forEach(([x,y,r])=>{g.beginPath();for(let i=0;i<=6;i++){const a=i/6*TAU+.5;g.lineTo(x+cos(a)*r,y+sin(a)*r*.85)}g.stroke()});g.restore();el(g,46,38,9,5,al('#ffffff',.3))}});
 S(pC([26,60,40,66,62,69,84,62,86,68,62,76,38,74,25,66]),lt,{d:1,lw:1.9,ol:ink});
 S(pC([30,64,40,66,42,78,34,88,22,87,22,76]),c2,{d:1.8,lw:2.1,ol:ink,in:()=>[[27,82,26,87],[32,83,32,88]].forEach(p=>L(p,al(ink,.5),.9))});
 S(pC([20,37,32,40,37,52,32,63,18,65,8,59,6,48,11,40]),c2,{d:2.6,lw:2.2,ol:ink,in:()=>el(g,16,62,12,5,lt)});
 L([9,57,16,59.4,25,57.4],ink,1.4);el(g,8.6,51,.8,.8,ink);
 eye(15,48,3.6,{far:1,sk:c2});eye(26.6,48,4.4,{sk:c2});blush(31,56,2.6)});

// 48 Irrwisch – Irrlicht mit Flammenschopf, streckt jedem Wanderer die Zunge raus
def(48,({c1,c2,c3})=>{const ink=OL(c1),lt=mix(c1,'#ffffff',.4);
 glow(48,46,40,c2,.26);gsh(48,16,90,3);
 fire(48,36,11,26,.12);
 S(pC([48,30,66,35,74,52,69,68,'k',76,84,62,77,'k',56,88,49,78,38,78,26,68,22,52,30,35]),c1,{d:3.2,lw:2.2,ol:ink,in:()=>{el(g,40,46,13,11,lt);soft(54,82,18,8,c2,.6)}});
 S(pE(15,54,4.6,4,.5),c1,{d:1,lw:1.9,ol:ink});S(pE(81,48,4.6,4,-.5),c1,{d:1,lw:1.9,ol:ink});
 L([33,52,38,48.6,43,52],ink,1.8);eye(57,51,6,{sk:c1});
 S(pC([40,60,48,62.6,56,60,53,66,43,66]),'#3a1020',{d:0,e:0,lw:1.4,ol:ink,rim:0});
 S(pC(['k',45,63.6,'k',51,63.6,51.6,70.4,48,72.4,44.4,70.4]),'#ff6a90',{d:.5,e:0,lw:1.3,ol:ink,rim:0,in:()=>L([48,65,48,70],al(ink,.4),.7)});
 blush(31,60,3.2);blush(66,60,3.2);
 [[82,72,1.8],[12,36,1.5],[84,28,1.3]].forEach(([x,y,r])=>{glow(x,y,r*2.6,c2,.8);el(g,x,y,r,r,c3)})});

// 49 Phantoglut – Glutphantom; in seiner Brust schlägt ein brennendes Herz
def(49,({c1,c2,c3})=>{const ink=OL(c1),dk=sh(c1,-.35);
 glow(48,50,44,c2,.24);gsh(48,28,90,4);
 fire(29,28,7.4,20,-.45);fire(67,28,7.4,20,.45);fire(48,22,9,24,0);
 const arm=()=>{S(pT([24,44,12,52,10,66],[6,5.4,4.6]),c1,{d:1.6,lw:2.1,ol:ink});[-.6,0,.6].forEach(k=>{const a=PI*.55+k;L([10,68,10+cos(a)*7,68+sin(a)*7],ink,3.4);L([10,68,10+cos(a)*7,68+sin(a)*7],c2,1.7)})};arm();flip(48,arm);
 S(pC([48,17,66,23,78,44,84,70,'k',81,89,70,79,'k',62,91,54,79,'k',46,91,38,79,'k',28,91,22,79,'k',11,87,13,66,18,44,30,23]),c1,{d:3.6,lw:2.2,ol:ink,in:()=>{soft(48,90,38,14,c2,.75);
  glow(48,64,13,c2,.9);S(pC([48,71,'k',39,62,42,56,'k',48,60,54,56,57,62]),c3,{d:0,e:0,lw:1.4,ol:'#a03010',rim:0,in:()=>el(g,48,64,3,3,'#ffffff')});
  [[30,56,36,62],[66,56,60,62],[34,74,40,70],[62,74,56,70]].forEach(p=>L(p,al(c2,.8),1.2))}});
 S(pC([32,34,48,29,64,34,62,48,48,52,34,48]),dk,{d:0,e:0,lw:1.8,ol:ink,rim:0});
 eye(40.6,40,4.6,{sk:dk});eye(55.4,40,4.6,{sk:dk});
 L([44.4,48,48,46.6,51.6,48],c3,1.2);
 [[10,30,2.4],[86,30,2.4],[90,54,1.6]].forEach(([x,y,r])=>{glow(x,y,r*2.6,c2,.8);el(g,x,y,r,r,c3)})});

// 50 Sandwühl – Sandfisch mit Glubschaugen, robbt grinsend über die Düne
def(50,({c1,c2,c3})=>{const ink=OL(c2),lt='#fff6dc';
 gsh(48,34);
 S(pC(['k',74,58,'k',92,44,87,60,'k',93,76]),c2,{d:1.2,lw:2,ol:ink,in:()=>[[78,59,88,49],[78,60,89,61],[78,61,88,71]].forEach(p=>L(p,al('#ffffff',.4),.8))});
 S(pC(['k',42,46,'k',52,26,64,34,68,49]),c2,{d:1.2,lw:2,ol:ink,in:()=>[[48,44,54,31],[56,45,61,35]].forEach(p=>L(p,al('#ffffff',.4),.8))});
 S(pE(27,44,8,8),c1,{d:1.6,lw:2.1,ol:ink});S(pE(41,41,8,8),c1,{d:1.6,lw:2.1,ol:ink});
 S(pC([10,62,22,49,44,44,64,48,79,58,70,71,44,78,20,76]),c1,{d:3.2,lw:2.2,ol:ink,in:()=>{el(g,27,44,7,7,c1);el(g,41,41,7,7,c1);el(g,38,78,28,8,lt);
  [[56,54,2.2],[64,60,1.8],[52,62,1.4],[68,52,1.3],[46,54,1.2]].forEach(([x,y,r])=>el(g,x,y,r,r*.8,al(c2,.6)));[[48,50,46,58,48,66]].forEach(p=>L(p,al(ink,.45),1))}});
 S(pC([36,70,48,66,56,74,50,86,38,87,32,80]),c2,{d:1.4,lw:2,ol:ink,in:()=>[[40,74,38,86],[45,73,45,86]].forEach(p=>L(p,al('#ffffff',.4),.8))});
 S(pC([12,62,22,65,34,62,30,70,20,72]),'#3a1420',{d:0,e:0,lw:1.5,ol:ink,rim:0,in:()=>el(g,22,72,7,3,'#f47a94')});
 eye(27,44,5,{sk:c1});eye(41,41,5,{sk:c1});blush(37,60,3);
 [[80,84,1.2],[86,80,.9],[10,82,1]].forEach(([x,y,r])=>el(g,x,y,r,r,c2))});

// 51 Dünenhai – Hai der Wüste; nur seine Finne verrät ihn im Sand
def(51,({c1,c2,c3})=>{const ink=OL(c2),lt='#fff8e4',dk=mix(c1,c2,.55);
 gsh(48,36);
 S(pC(['k',78,50,'k',95,30,90,50,'k',95,68]),dk,{d:1.4,lw:2.1,ol:ink});
 S(pC(['k',42,33,'k',58,9,64,36]),dk,{d:1.4,lw:2.1,ol:ink,in:()=>L([50,30,57,14],al('#ffffff',.35),1)});
 S(pC([6,50,22,36,50,31,72,39,85,51,74,63,50,68,26,67,10,60]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{F(pC(['k',0,24,'k',96,24,'k',96,46,70,44,44,42,24,46,'k',0,52]),dk);el(g,44,70,36,9,lt);
  [[52,48,51,58],[57,48,56,58],[62,49,61,58]].forEach(p=>L(p,al(ink,.6),1.2))}});
 S(pC(['k',46,62,'k',54,82,62,64]),dk,{d:1.2,lw:2,ol:ink});
 S(pC(['k',7,55,20,54,'k',40,58,30,65,16,64]),'#3a0c14',{d:0,e:0,lw:1.6,ol:ink,rim:0,in:()=>el(g,24,66,10,3,'#e8607a')});
 [[11,55,2.6],[16,54.6,3],[21,54.8,3],[26,55.6,2.8],[31,56.6,2.4]].forEach(([x,y,l])=>fang(x,y,l,1.3));[[14,63.6],[20,64.6],[26,64.6]].forEach(([x,y])=>fang(x,y,2.4,1.2,PI));
 el(g,9,48.6,.9,.9,ink);eye(26,45,3.4,{sk:c1});
 S(pC([12,84,26,78,44,80,60,77,80,84,84,89,10,89]),mix(c1,'#ffffff',.25),{d:1,lw:1.9,ol:ink});
 [[8,76,1.2],[86,74,1],[90,80,.8]].forEach(([x,y,r])=>el(g,x,y,r,r,c2))},[.95,-1,0]);

// 52 Zitterling – kugeliger Zitterfisch, knistert vor Aufregung
def(52,({c1,c2,c3})=>{const ink=OL(mix(c1,'#2a6a8a',.6)),yk=OL(c2);
 gsh(48,22,90,3);glow(48,52,38,c2,.2);
 S(pC(['k',66,52,'k',86,38,81,52,'k',87,66]),c2,{d:1.2,lw:2,ol:yk,in:()=>[[70,52,82,42],[70,53,83,53],[70,54,82,63]].forEach(p=>L(p,al('#ffffff',.6),.8))});
 S(pP([34,34,38,20,43,29,48,16,53,29,58,20,62,34]),c2,{d:1,lw:2,ol:yk});
 L([40,32,34,20,26,16],ink,2.8);L([40,32,34,20,26,16],c2,1.3);spark(25,15,3.6,'#fff8c0');
 S(pC([48,30,64,35,72,52,66,69,48,76,30,69,23,52,31,35]),c1,{d:3.4,lw:2.2,ol:ink,in:()=>{el(g,46,72,18,9,'#ffffff');
  [[58,40,64,46,60,50,66,58],[30,44,26,50,30,54]].forEach(p=>{g.save();g.lineJoin='miter';g.strokeStyle=c2;g.lineWidth=2;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();g.restore()})}});
 S(pC(['k',52,62,'k',62,74,48,70]),c2,{d:.8,lw:1.9,ol:yk});
 eye(38,50,5.6,{sk:c1});eye(54,50,5.6,{sk:c1});
 L([42,60,46,62,50,60],ink,1.4);blush(30,59,3);blush(61,59,3);
 bolt([12,56,18,60,14,64,20,70],'#fff6a0',1.4);bub(80,26,2);bub(14,34,1.5)});

// 53 Aalstrom – Zitteraal voller Hochspannung, zuckt wie ein Blitz durchs Wasser
def(53,({c1,c2,c3})=>{const ink=OL(mix(c1,'#1a4a6a',.6)),yk=OL(c2),sp=[34,31,50,43,37,58,55,73,77,71,88,56],w=[7.6,8,8,7,5,2.2],t=tube(sp,w,28);
 gsh(56,30);glow(54,52,40,c2,.2);
 S(pT(sp,w.map(v=>v+3),34),c2,{d:1,lw:2,ol:yk});
 S(pP([86,58,95,46,91,45,97,34,88,44,92,46]),c2,{d:.6,lw:1.8,ol:yk});
 S(pT(sp,w,34),c1,{d:2.8,lw:2.1,ol:ink,in:()=>{g.save();g.lineCap='round';g.strokeStyle=mix(c2,'#ffffff',.5);g.lineWidth=6;g.beginPath();t.L.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();
  [5,9,13,17,21,25].forEach(i=>{const[u,v]=t.s[i],[x,y]=t.R[i],a=(u+x)/2,b=(v+y)/2;glow(a,b,3.4,c2,.8);el(g,a,b,1.5,1.5,c2);el(g,a,b,.6,.6,'#ffffff')})}});
 S(pC(['k',41,23,'k',52,12,51,24,'k',58,28,46,32]),c2,{d:1,lw:1.9,ol:yk});
 S(pC([30,14,43,18,48,30,41,41,26,44,12,40,8,31,16,20]),c1,{d:2.8,lw:2.2,ol:ink,in:()=>el(g,22,43,16,6,mix(c2,'#ffffff',.5))});
 S(pC(['k',10,35,20,36,'k',33,33,28,40,16,41]),'#3a1020',{d:0,e:0,lw:1.5,ol:ink,rim:0});fang(14,35.6,2.4,1);fang(26,35,2.4,1);
 el(g,10.6,29,.8,.8,ink);eye(19,27,4,{far:1,sk:c1,m:2});eye(32.6,27,5,{sk:c1,m:2});
 bolt([66,22,72,28,68,32,74,40],'#fff6a0',1.5);bolt([10,60,16,64,12,68,18,76],'#fff6a0',1.5)},[.95,-2,0]);

// 54 Dämmerfux – Fuchs der Abenddämmerung; seine Schwanzspitze glüht wie die letzte Sonne
def(54,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#e8e0ff',.6);
 gsh(50,28);glow(74,58,20,c3,.4);
 S(pC([58,82,72,84,86,72,88,54,80,40,'k',74,32,74,44,68,54,64,66,56,74]),c1,{d:2.4,lw:2.2,ol:ink,in:()=>{F(pC(['k',66,28,'k',96,28,'k',96,56,84,54,78,58,72,52,66,52]),c3);F(pC(['k',70,30,'k',84,30,82,44,76,46,72,40]),'#fff8d0')}});
 S(pC([36,56,48,52,60,60,65,74,61,86,40,87,32,78,32,64]),c1,{d:3,lw:2.1,ol:ink,in:()=>el(g,40,76,8,12,lt)});
 S(pE(54,86,7.4,3.4),c2,{d:1,lw:1.8,ol:ink});
 [[44,62,45,76,45,85,sh(c1,-.14)],[37,62,36,76,36,85,c1]].forEach(([a,b,c,d,e,f,col])=>{S(pT([a,b,c,d,e,f],[4.2,3.6,3.3]),col,{d:1.2,lw:1.9,ol:ink});S(pE(e-1,f+1,4.6,2.8),c2,{d:.7,lw:1.7,ol:ink})});
 S(pC([28,50,'k',29,64,34,59,'k',37,69,41,60,'k',46,66,47,58,'k',52,60,50,48]),lt,{d:1.4,lw:1.8,ol:ink});
 [[40,24,50,-1,56,27],[22,25,17,1,34,19]].forEach(([a,b,c,d,e,f],i)=>S(pC(['k',a,b,(a+c)/2-2,(b+d)/2,'k',c,d,(c+e)/2+2.4,(d+f)/2,'k',e,f]),c1,{d:1.6,lw:2,ol:ink,in:()=>F(pC(['k',a+3,b,'k',c+(i?1:.4),d+8,'k',e-3,f]),c3)}));
 S(pC([36,18,50,23,55,36,'k',62,42,53,45,'k',55,53,46,50,36,54,24,51,'k',11,46,15,39,19,27]),c1,{d:2.6,lw:2.1,ol:ink,in:()=>{S(pC([8,41,20,42,30,47,38,57,20,59,6,53]),lt,{d:0,e:0,lw:0,rim:0});
  g.save();g.fillStyle=c3;g.beginPath();g.arc(36,24,4,0,TAU);g.fill();g.fillStyle=c1;g.beginPath();g.arc(38,23,3.4,0,TAU);g.fill();g.restore()}});
 nose(13.4,43,2.2);L([15,46.6,20,49,27,47.6],ink,1.3);
 eye(26,37,4.2,{far:1,sk:c1});eye(40.5,37,5,{sk:c1});
 spark(84,26,2.2,c3);spark(12,22,1.8,'#ffffff')});

// 55 Finstervulp – Nachtfuchs mit drei Sternenschweifen und Mähne aus Reif
def(55,({c1,c2,c3})=>{const ink=OL(c1),dk=sh(c1,-.25);
 gsh(50,30);
 [[68,58,82,56,92,44,90,28],[68,56,78,46,82,30,76,16],[68,60,84,64,94,60,96,50]].forEach((p,i)=>{S(pT(p,[4,6,5.4,1.6],26),i==1?c1:dk,{d:1.6,lw:2.1,ol:ink,in:()=>F(pE(p[6],p[7]+2,8,9),c2)});spark(p[6],p[7],2.6,c3)});
 [[46,62,45,74,44,85],[70,62,73,74,72,85]].forEach(q=>{S(pT(q,[3.8,3.2,2.8]),dk,{d:1,lw:1.9,ol:ink});S(pE(q[4]-1.4,86,4.2,2.4),dk,{d:.6,lw:1.7,ol:ink})});
 S(pC([33,50,50,46,66,48,75,56,72,66,56,69,39,69,30,60]),c1,{d:3,lw:2.1,ol:ink,in:()=>[[52,54],[60,58],[66,52],[46,60]].forEach(([x,y])=>el(g,x,y,.8,.8,c3))});
 [[37,62,35,74,36,85],[64,62,67,74,66,85]].forEach(q=>{S(pT(q,[4.4,3.6,3.1]),c1,{d:1.1,lw:1.9,ol:ink});S(pE(q[4]-1.4,86,4.6,2.5),c2,{d:.6,lw:1.7,ol:ink})});
 S(pC(['k',24,44,'k',22,58,28,54,'k',30,66,35,57,'k',39,65,42,56,'k',48,60,46,48,'k',54,44,46,40]),c2,{d:1.6,lw:1.9,ol:OL(c2)});
 [[40,22,49,-2,54,27],[20,25,14,2,31,19]].forEach(([a,b,c,d,e,f],i)=>S(pC(['k',a,b,(a+c)/2-2,(b+d)/2,'k',c,d,(c+e)/2+2.4,(d+f)/2,'k',e,f]),c1,{d:1.6,lw:2,ol:ink,in:()=>F(pC(['k',a+3,b,'k',c+(i?1:.4),d+8,'k',e-3,f]),c2)}));
 S(pC([34,17,46,21,51,33,'k',59,39,50,43,'k',52,51,42,49,30,51,18,49,'k',6,46,8,40,18,33,22,23]),c1,{d:2.6,lw:2.1,ol:ink,in:()=>{S(pC([2,43,14,43,26,47,34,54,16,56,2,50]),c2,{d:0,e:0,lw:0,rim:0});S(pP([34,19,36.6,24,34,29,31.4,24]),c3,{d:0,e:0,lw:0,rim:0})}});
 nose(8.4,42,2.2);L([10,45.6,17,47.6,26,46.2],ink,1.3);
 eye(23.6,34,4,{far:1,sk:c1,m:2});eye(38.4,34,5,{sk:c1,m:2});
 spark(12,20,2,'#ffffff');spark(60,14,1.6,'#ffffff')},[.94,-2,0]);

// 56 Nyxarok – Drache der sternlosen Nacht, die Schwingen wie ein Mantel
def(56,({c1,c2,c3})=>{const ink=OL(c2),lt=mix(c1,'#b8a8ff',.45);
 gsh(48,34);glow(48,44,40,c3,.14);
 const wg=()=>{S(pC([36,40,22,22,6,14,'k',2,34,9,38,'k',6,54,14,54,'k',14,68,24,62,32,56]),c2,{d:1.6,lw:2.1,ol:ink,in:()=>{[[34,40,8,18],[34,42,8,38],[34,46,14,56]].forEach(p=>L(p,al(c3,.5),.9));[[14,28],[20,44],[12,46]].forEach(([x,y])=>el(g,x,y,.8,.8,'#ffffff'))}})};wg();flip(48,wg);
 S(pT([60,76,76,82,88,74,86,62],[5.4,4.6,3.4,1.6]),c1,{d:1.4,lw:2.1,ol:ink});crys(86,60,8,2.6,.2,c3,{gl:1});
 [[36,84],[60,84]].forEach(([x,y])=>{S(pE(x,y+1.6,8.4,3.4),c1,{d:.8,lw:1.9,ol:ink});[-4,-1,2].forEach(k=>claw(x+k-1,y+3,PI*.75,2,c3))});
 S(pC([48,38,63,44,70,62,65,82,48,87,31,82,26,62,33,44]),c1,{d:3.2,lw:2.2,ol:ink,in:()=>{S(pC([48,46,57,52,59,68,54,88,42,88,37,68,39,52]),lt,{d:0,e:0,lw:0,rim:0});[56,64,72,80].forEach(y=>L([38,y,48,y+2,58,y],al(ink,.35),.9));[[44,58],[52,66],[46,74],[51,52]].forEach(([x,y])=>spark(x,y,1.2,'#ffffff'))}});
 [[30,54,24,64,29,70],[66,54,72,64,67,70]].forEach(q=>{S(pT(q,[4,3.6,3.2]),c1,{d:1.1,lw:1.9,ol:ink});[-.5,.2].forEach(k=>claw(q[4],q[5]+1,PI*.5+k,2,c3))});
 horn([38,18,30,9,33,-1],2.8,c3,{d:.9});horn([58,18,66,9,63,-1],2.8,c3,{d:.9});
 S(pC(['k',44,14,'k',48,4,52,14]),c3,{d:.8,lw:1.7,ol:OL(c3)});
 S(pC([48,12,60,16,65,27,61,37,'k',56,46,48,47,'k',40,46,35,37,31,27,36,16]),c1,{d:2.6,lw:2.2,ol:ink,in:()=>el(g,48,44,9,6,lt)});
 eye(41,28,4.6,{sk:c1});eye(55,28,4.6,{sk:c1});
 el(g,45.6,40,.8,.8,ink);el(g,50.4,40,.8,.8,ink);L([43,43,48,44.4,53,43],ink,1.2);fang(44.6,43.4,2,.8);fang(51.4,43.4,2,.8)});

// 57 Aeonir – Lichtdrache aus der Zeit vor der Zeit, sanft und uralt
def(57,({c1,c2,c3})=>{const ink=OL(c2),lt='#fffdf0',sp=[40,36,50,48,40,62,52,76,72,76,84,64,80,52],w=[7,7.6,8,7.4,5.6,3.6,1.6],t=tube(sp,w,28);
 gsh(56,30);glow(48,44,42,c1,.35);
 fwing(46,44,-2.2,28,19,sh(c1,-.08),c3,7,{side:-1,fan:1.1,tilt:.1,ol:ink,cc:c2});fwing(52,44,-.9,30,20,c1,c3,7,{side:1,fan:1.2,tilt:.15,ol:ink,cc:c2});
 [6,10,14,18,22].forEach(i=>{const[x,y]=t.L[i],[u,v]=t.s[i],a=atan2(y-v,x-u);S(pC(tr(['k',-2.6,0,'k',1,-5.6,'k',2.6,0],x,y,a+PI/2)),c3,{d:.5,lw:1.5,ol:OL(c3)})});
 S(pT(sp,w,34),c1,{d:2.8,lw:2.2,ol:ink,sc:c2,in:()=>{g.save();g.lineCap='round';g.strokeStyle=lt;g.lineWidth=6;g.beginPath();t.R.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();for(let i=3;i<27;i+=2){const[x,y]=t.R[i],[u,v]=t.s[i];L([x,y,x+(u-x)*.6,y+(v-y)*.6],al(c2,.6),.8)}}});
 S(pC(['k',80,53,'k',72,40,80,45,'k',84,34,87,46,'k',95,44,84,56]),c3,{d:.9,lw:1.8,ol:OL(c3)});
 [[40,20,46,8,54,6],[44,12,50,14],[33,18,34,6,40,0],[35,8,30,6]].forEach(p=>{L(p,ink,3.4);L(p,c2,1.8)});
 S(pC(['k',44,24,'k',56,20,52,28,'k',60,32,48,34]),c3,{d:.9,lw:1.8,ol:OL(c3)});
 S(pC([34,16,45,20,49,31,43,41,30,44,'k',10,42,12,35,20,29,24,20]),c1,{d:2.6,lw:2.2,ol:ink,sc:c2,in:()=>S(pC([6,39,18,39,30,42,36,48,14,48]),lt,{d:0,e:0,lw:0,rim:0})});
 [[14,40,8,48,12,54],[20,42,18,50,22,55]].forEach(p=>{L(p,ink,2.4);L(p,c2,1.1)});
 el(g,13.6,36,.8,.8,ink);L([13,40,20,41.4,28,40],ink,1.2);
 eye(27,31,3.6,{far:1,sk:c1});eye(38,31,4.6,{sk:c1});blush(40,38,2.4);
 spark(12,20,2.2,'#ffffff');spark(86,26,2,'#ffffff')},[.95,-1,0]);

// 58 Wuschel – Lämmchen wie ein Wattebausch, folgt jedem treuherzig
def(58,({c1,c2,c3})=>{const ink=OL(c3),wk=OL(mix(c2,c3,.5));
 gsh(48,26);
 [[36,74,36,85],[60,74,60,85]].forEach(([a,b,c,d])=>{S(pT([a,b,c,d],[3.4,3.2]),c1,{d:.9,lw:1.9,ol:ink});S(pE(c,86,4,2.4),c3,{d:.5,lw:1.7,ol:ink})});
 puffs([[32,56,13],[48,48,15],[64,56,13],[70,68,10],[48,70,15],[28,68,10],[58,42,9],[38,42,9]],48,58,c2,{ol:wk,d:3,lw:2.2,sc:mix(c2,c3,.35),cc:c3,ca:.45});
 S(pE(30,52,6,3.8,.5),c1,{d:1,lw:1.9,ol:ink,in:()=>el(g,30,53,3.4,2,'#f0b0a8')});S(pE(66,52,6,3.8,-.5),c1,{d:1,lw:1.9,ol:ink,in:()=>el(g,66,53,3.4,2,'#f0b0a8')});
 S(pC([48,46,58,49,61,59,56,69,48,72,40,69,35,59,38,49]),c1,{d:2.4,lw:2.1,ol:ink});
 puffs([[42,46,5],[48,44,5.6],[54,46,5]],48,45,c2,{ol:wk,d:1.2,lw:1.9,sc:mix(c2,c3,.35),n:30});
 eye(42.6,58,3.8,{sk:c1});eye(53.4,58,3.8,{sk:c1});
 S(pC([46.4,63.4,49.6,63.4,48,65.4]),'#e88a90',{d:0,e:0,lw:1,ol:ink,rim:0});L([45.6,67,48,65.6,50.4,67],ink,1.1);
 blush(39,64,2.6);blush(57,64,2.6)});
})();
