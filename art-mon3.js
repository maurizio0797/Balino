'use strict';
// ===== Animos 58–134: jedes von Hand gezeichnet (ersetzt die Schablonen aus art-mon2.js) =====
(()=>{
const K=_AM.K,{S,L,F,pE,pC,pT,pP,tr,samp,tube,soft,gsh,glow,spark,hl,eye,claw,fang,paw,hleg,fleg,haunch,horn,crys,fire,leafS,feather,furTex,scales,spots,nose,blush,beastHead,birdHead,dragonHead,serpHead,serpBody,batWing,fwing,foldWing,quills,ghostP,mix,al,OL,LIT}=K;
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
const flip=(x,fn)=>{g.save();g.translate(2*x,0);g.scale(-1,1);fn();g.restore()};

// 58 Wuschel – Wollknäuel mit Heuhalm im Maul, lauscht einem Pfiff
def(58,({c1,c2,c3})=>{const hf='#5a4638',dk=sh(c1,-.2),wo=OL(c3);
 gsh(52,24);
 [[42,1],[49,0],[60,0],[66,1]].forEach(([x,f])=>{S(pT([x,72,x,84],[2.8,2.5]),f?dk:c1,{d:.8,lw:1.5});S(pC([x-3.2,83.5,x+3.2,83.5,x+3.6,88,x-3.8,88]),hf,{d:.6,lw:1.3})});
 puffs([[77,60,4.2],[80,57,3.4],[81,62,3]],79,60,c2,{n:16,d:1.2,lw:1.6,ol:wo});
 const pf=[[54,60,16],[41,58,9],[46,47,9],[58,44,10],[69,51,9.5],[71,65,9],[59,73,9],[44,70,9]];
 puffs(pf,55,60,c2,{d:3.4,sc:mix(c3,c2,.5),ol:wo,cc:c3,ca:.5,in:()=>{[[62,50,.4],[70,60,1.2],[54,70,-.5]].forEach(([x,y,a])=>L(tr([0,0,5,-1,9,0],x,y,a),'#d8b040',.9))}});
 // Hängeohren
 S(pC(tr([0,-2,6,-3.4,12,0,6,3.4,0,2],29,52,2.55)),dk,{d:1,lw:1.5,in:()=>soft(22,58,4,3,'#f0a0a8',.5)});
 S(pC(tr([0,-2,6,-3.4,12,0,6,3.4,0,2],45,52,.6)),c1,{d:1,lw:1.5,in:()=>soft(51,57,4,3,'#f0a0a8',.5)});
 // Kopf
 S(pC([37,43,45,47,47,57,43,66,37,68.5,31,66,27,57,29,47]),c1,{d:2.2,in:()=>soft(37,64,7,4.5,'#fffaf0',.6)});
 puffs([[37,44,5.2],[31.5,46.5,3.8],[42.5,46.5,3.8]],37,45.5,c2,{n:18,d:1.2,lw:1.6,ol:wo});
 eye(32.2,56,3.5,{ic:'#6a4630',m:0,sk:c1});eye(41.8,56,3.5,{ic:'#6a4630',m:0,sk:c1});
 blush(28.6,61.5,3);blush(45.4,61.5,3);
 S(pC([35,61,39,61,37,63.4]),'#e88a9a',{d:0,e:0,lw:.8,rim:0});L([37,63.4,37,65],'#6a4a40',.7);L([34,65.4,37,66.6,40,65.4],'#6a4a40',.8);
 // Heuhalm
 L([39,66,30,71,19,69],'#d8b040',1.2);L([19,69,15,66.5],'#d8b040',.8);L([19,69,14.5,70],'#d8b040',.8);L([22,69.6,18,72.5],'#d8b040',.8);
 note(14,40,2.2,'#ffffff');note(22,30,1.7,c3)});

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
})();
