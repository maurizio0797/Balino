'use strict';
// ===== Figuren (Draufsicht-Sprites 32x40, Licht von oben links) =====
// Felder: sk Haut, hc Haar, hs Frisur (spiky|pony|bun|long|sharp|short|bob|twin|braid|bald), t Oberteil, t2 Zweitfarbe,
// b Hose, a Akzent, bp Rucksack, hat Hutfarbe, ht Hutart (hood|helmet|cap|straw|explorer|beanie|bucket|headband|beret),
// o Outfit (jacket|lab|apron|mantle|robe|uniform|armor|shirt|vest|dress|puffy|cardigan), len Saum-y, fl Saumweite,
// open offen, in Innenfarbe, col Kragen, sc Schal, bl Guertel, bk Schnalle, cap Kapsel, ec Augenfarbe, ey Augenart,
// mo Mund, gl Brille, gv Handschuhe, ep Epauletten, tr Saumbesatz, sh Schuh, so Sohle, sz Groesse, ms Schnurrbart, bd Bart,
// stb Bartschatten, pr Requisit (cane|rod|basket|book), sht kurze Hose, cape Umhang, slw weite Aermel, bl2 Wangenroete,
// f weiblich (Wimpern), er Ohrring, frk Sommersprossen, old Falten, ci Stirnreif, mk Schoenheitsfleck, sca Narbe, md Orden, pl Pflaster, ss kurze Aermel
const PAL={
 hero:{sk:'#f3cba6',hc:'#3a2620',hs:'spiky',t:'#1f9e9a',t2:'#e6f3ee',b:'#2f3a55',a:'#ff8a3a',bp:'#d39a3a',o:'jacket',len:27,col:'stand',sc:'#ff7a2e',bl:'#3b2a22',bk:'#d8d0c0',cap:1,ec:'#7a4a26',sh:'#eceae4',so:'#3a3440',sa:'#ff7a2e',gv:'#2b2a33',ey:'cool',mo:'smirk',pl:1},
 kira:{sk:'#f6d6b6',hc:'#d23e33',hs:'pony',t:'#f1ece2',t2:'#3a86d8',b:'#2a2c48',a:'#3a86d8',o:'jacket',len:27,open:1,in:'#3a86d8',col:'stand',bl:'#2a2c48',bk:'#e8e0d0',ec:'#2f8a64',sh:'#f2f0ea',so:'#3a86d8',ey:'bold',mo:'grin',bl2:1,f:1,er:'#ffd24a',frk:1},
 linde:{sk:'#e8c09a',hc:'#c4cad2',hs:'bun',t:'#f3f5f7',b:'#4e5a68',a:'#58b848',o:'lab',len:33,open:1,in:'#4f9e44',col:'lapel',ec:'#4a6a58',gl:'#2e2e3a',sh:'#5a4034',so:'#2a2220',ey:'soft',mo:'smile',stb:0,f:1,er:'#f4f0e8',old:1},
 mom:{sk:'#f3cba6',hc:'#6a4030',hs:'bob',t:'#d96f7e',b:'#8a5462',a:'#fff2d6',o:'apron',len:33,fl:1.2,ap:'#fff4dc',col:'round',ec:'#6a4a30',sh:'#7a4a3a',so:'#3a2a24',ey:'soft',mo:'smile',bl2:1,f:1,er:'#f0c860'},
 vael:{sk:'#e6d6cc',hc:'#eceef6',hs:'long',t:'#1d1b33',t2:'#2b2848',b:'#13111f',a:'#7ae0ff',o:'mantle',len:35.6,fl:1.6,col:'high',tr:'#7ae0ff',ec:'#6ac8f0',sh:'#1a1826',so:'#7ae0ff',ey:'calm',mo:'flat',bk:'#d8e8f0',cape:'#2e2a52',ci:'#7ae0ff',er:'#7ae0ff'},
 ord:{sk:'#e6c6a6',hc:'#2a2a3a',hs:'short',t:'#2a2748',b:'#1a1830',a:'#b8b0e8',hat:'#2a2748',ht:'hood',o:'robe',len:35.6,fl:1.8,tr:'#b8b0e8',bl:'#b8b0e8',ec:'#9a90d8',sh:'#1a1828',so:'#2a2838',ey:'calm',mo:'flat',slw:1},
 nera:{sk:'#c99878',hc:'#4a2266',hs:'sharp',t:'#33275c',b:'#1a1830',a:'#ff5a9a',o:'uniform',len:31.5,fl:.6,tr:'#ff5a9a',col:'high',bl:'#1a1426',bk:'#ff5a9a',ec:'#ff4a8e',sh:'#18141f',so:'#2a2232',ey:'sharp',mo:'smirk',ep:'#ff5a9a',gv:'#18141f',f:1,mk:1,er:'#ff5a9a',md:1},
 dorn:{sk:'#eecdae',hc:'#8a8a92',hs:'short',t:'#33275c',b:'#1a1830',a:'#f0c040',o:'uniform',len:31.5,fl:.6,tr:'#f0c040',col:'high',bl:'#1a1426',bk:'#f0c040',ec:'#6a6a7a',sh:'#18141f',so:'#2a2232',ey:'tired',mo:'flat',ep:'#f0c040',stb:1,sca:1,md:1},
 guard:{sk:'#e6be98',hc:'#3a3a3a',hs:'short',t:'#cfa640',b:'#5a4a2a',a:'#b8333a',hat:'#cfa640',ht:'helmet',o:'armor',len:31,in:'#9a2e34',bl:'#4a3220',bk:'#e8d070',ec:'#4a3a2a',sh:'#4a3424',so:'#2a1e16',ey:'cool',mo:'flat',sca:0}};

// ---- Dorfbewohner / Trainer ----
const _CSK=['#f6d2b0','#efc39c','#e0ad84','#c68d62','#9c6844','#f9dcc6'],_CHC=['#2a1e1a','#4a3024','#6e4630','#a8683a','#d8b060','#1e1e28','#8a3a2a'],
 _CGR=['#c8ccd4','#a9adb6','#e2e2e8'],_CTO=['#d9534f','#4a7fd0','#5aa95a','#e0a030','#8a5ad0','#3aa7a0','#d0608a','#e8e0cc','#5a6a8a','#b8563a'],
 _CBO=['#36405a','#4a3a30','#5a5a66','#2e4a3a','#6a5040','#3a3a4a','#7a6a50'];
const _CNT=[
 (k,r)=>({hs:'short',ht:'beanie',hat:k(_CTO),o:'puffy',len:27.4,t:k(_CTO),b:k(_CBO),bp:k(['#8a6a3a','#5a6a3a','#a0503a']),bl:'#3a2a20',sh:'#5a3a24',so:'#2a2018',mo:'smile'}), // Wanderer
 (k,r)=>({hs:'pony',ht:'explorer',hat:'#c8b088',o:'vest',len:28.6,in:'#f0ead8',t:'#8a7a4a',b:'#5a4a36',bl:'#3a2a20',bk:'#d8c070',sh:'#5a3a24',so:'#2a2018',ey:'bold',mo:'smile',f:1}), // Forscherin
 (k,r)=>({hs:'short',ht:'bucket',hat:'#7a8a5a',o:'vest',len:28.6,in:k(['#d8d0c0','#9ab8d8','#e8c8a0']),t:'#6a7a4a',b:'#3a4a5a',sh:'#3a5a3a',so:'#24301f',bd:1,pr:'rod',mo:'flat'}), // Angler
 (k,r)=>({hs:'braid',ht:'straw',hat:'#e8c870',o:'apron',len:33,fl:1.2,t:k(['#7aa0d8','#d87a6a','#8ac08a']),ap:'#f4ecd8',b:'#6a4a3a',a:'#d84a4a',sh:'#6a4a32',so:'#2a2018',pr:'basket',mo:'smile',bl2:1,f:1}), // Baeuerin
 (k,r)=>({hs:'spiky',ht:'cap',hat:k(_CTO),o:'shirt',len:28.4,t:k(_CTO),t2:'#ffffff',b:k(_CBO),sht:1,sz:.84,sh:k(['#d84a3a','#3a6ad8','#f0f0f0']),so:'#f4f0e8',mo:'grin',ey:'bold',bl2:1}), // Junge
 (k,r)=>({hs:'bald',hc:k(_CGR),o:'cardigan',len:29.4,open:1,in:'#ece6d6',t:k(['#8a6a4a','#5a6a7a','#7a4a4a']),b:'#5a5450',ms:1,pr:'cane',gl:r()<.5?'#3a3430':0,sh:'#4a3424',so:'#1e1812',ey:'soft',mo:'smile',old:1}), // alter Mann
 (k,r)=>({hs:'twin',o:'dress',len:31,fl:1.4,t:k(['#f08aa8','#f0c040','#8ac0f0','#a8d878']),a:'#ffffff',b:'#f4e8e0',sht:1,sz:.82,sh:'#c84a5a',so:'#f4f0e8',mo:'grin',ey:'bold',bl2:1,f:1}), // Maedchen
 (k,r)=>({hs:'short',ht:'bucket',hat:'#5a4a3a',o:'vest',len:28.6,in:'#f0e8d8',t:k(['#7a3a3a','#3a5a4a','#4a4a6a']),b:'#3a3230',ms:1,bl:'#3a2a20',bk:'#e8c860',sh:'#3a2a20',so:'#1e1812',mo:'smile'}), // Haendler
 (k,r)=>({hs:'pony',ht:'headband',hat:k(_CTO),o:'jacket',len:27,t:k(_CTO),t2:'#ffffff',col:'stand',b:'#2a2c3a',bl:'#2a2c3a',bk:'#d0d0d0',sh:'#f2f0ea',so:'#d84a4a',ey:'bold',mo:'grin',f:1}), // Sportlerin
 (k,r)=>({hs:'short',o:'lab',len:33,open:1,in:k(['#a8c8e8','#e8d8a8','#c8a8d8']),t:k(['#8a7a5a','#4a5a6a','#6a4a3a']),col:'lapel',b:'#3a3a44',gl:'#2a2a30',pr:'book',sh:'#3a2a20',so:'#1e1812',ey:'soft',mo:'flat'}), // Gelehrter
 (k,r)=>({hs:'bun',hc:k(_CGR),o:'dress',len:34,fl:1.4,t:k(['#7a5a8a','#4a6a8a','#8a5a4a']),a:'#d8c8a0',cape:k(['#c86a5a','#8aa06a','#d8b060']),b:'#3a3036',sh:'#3a2a24',so:'#1e1812',ey:'soft',mo:'smile',old:1,gl:r()<.5?'#6a5040':0}), // alte Frau
 (k,r)=>({hs:'spiky',ht:'headband',hat:'#d8403a',o:'jacket',len:27,t:k(['#3a5ad0','#2a2a3a','#d8603a']),t2:'#f0f0f0',col:'stand',b:'#2a2c3a',bl:'#2a2430',bk:'#d0d0d0',cap:1,gv:'#2a2430',sh:'#d8403a',so:'#f0f0f0',ey:'cool',mo:'grin'}), // junger Trainer
 (k,r)=>({hs:'short',ht:'beanie',hat:k(['#c83a3a','#3a6a4a','#e0a030']),o:'puffy',len:27.4,t:k(['#e0702a','#3a7ac8','#c8c048']),b:'#3a3a48',bp:'#5a6a4a',bd:1,bl:'#2a2a2a',sh:'#5a3a24',so:'#2a2018',mo:'flat'}), // Bergsteiger
 (k,r)=>({hs:'bob',ht:'beret',hat:k(['#c83a4a','#2a2a3a','#3a5a8a']),o:'shirt',len:28.6,t:k(['#f0ead8','#2a2a32','#e8c8b0']),t2:'#2a2a32',b:k(['#3a3a48','#6a4a3a']),a:'#c83a4a',sh:'#2a2228',so:'#e8e0d8',ey:'soft',mo:'smile',f:1}) // Kuenstlerin
];
_CNT.push(
 (k,r)=>({hs:'short',ht:'cap',hat:'#f4f4f0',o:'apron',len:31,ap:'#ffffff',t:k(['#d84a3a','#3a6ad8','#2a2a32']),b:'#3a3a44',a:'#d84a3a',sh:'#2a2228',so:'#1e1812',ms:1,mo:'grin',pt:'check'}), // Koch
 (k,r)=>({hs:'short',ht:'beret',hat:'#2a4a8a',o:'shirt',len:28.4,t:'#f4f4f0',t2:'#2a4a8a',b:'#2a3a6a',a:'#d84a3a',sh:'#2a2228',so:'#e8e0d8',bd:1,mo:'smile',pt:'stripe',pc:'#2a4a8a'}), // Matrose
 (k,r)=>({hs:'long',ht:'straw',hat:'#e8d490',o:'dress',len:33,fl:1.3,t:k(['#8ac08a','#e8b0c8','#f0d070']),a:'#ffffff',b:'#f4e8e0',sh:'#8a5a3a',so:'#2a2018',pr:'basket',mo:'smile',ey:'soft',bl2:1,f:1,pt:'dot'}), // Gaertnerin
 (k,r)=>({hs:'sharp',o:'uniform',len:31.5,fl:.6,t:k(['#8a2a3a','#2a5a4a','#4a3a7a']),tr:'#f0c040',col:'high',b:'#2a2430',bl:'#1a1426',bk:'#f0c040',ep:'#f0c040',sh:'#18141f',so:'#2a2232',ey:'sharp',mo:'smirk'}), // Ass-Trainer
 (k,r)=>({hs:'bun',ht:'headband',hat:'#f0c040',o:'robe',len:35,fl:1.6,t:k(['#e8e0d0','#d8c8e8','#c8e0d8']),tr:'#c8a040',bl:'#c8a040',b:'#3a3036',sh:'#6a4a32',so:'#2a2018',ey:'calm',mo:'smile',slw:1,f:1}), // Priesterin
 (k,r)=>({hs:'spiky',ht:'beanie',hat:'#2a2a32',o:'puffy',len:27.4,t:k(['#7a3ad8','#d83a8a','#3ad8a0']),b:'#2a2a32',bp:'#3a3a48',bl:'#2a2a2a',sh:'#d8d8e0',so:'#2a2a32',ey:'cool',mo:'smirk',pt:'zig',pc:'#ffffff'}), // Skater
 (k,r)=>({hs:'braid',o:'cardigan',len:29.4,open:1,in:'#f4ecd8',t:k(['#c86a5a','#5a8a6a','#6a6ac8']),b:'#5a4a40',gl:'#3a3430',pr:'book',sh:'#4a3424',so:'#1e1812',ey:'soft',mo:'smile',f:1,pt:'vstripe'}), // Lehrerin
 (k,r)=>({hs:'short',ht:'helmet',hat:'#8a8a98',o:'armor',len:31,t:'#8a8a98',in:k(['#3a5a9a','#3a7a4a','#7a3a8a']),b:'#3a3a48',a:'#f0c040',bl:'#3a2a20',bk:'#d8d8e0',sh:'#4a4a58',so:'#2a2a32',ey:'cool',mo:'flat'})); // Ritter
const _cnp=new Map();
function npal(i){i=Math.max(0,i|0);if(_cnp.has(i))return _cnp.get(i);const n=_CNT.length,r=rng(i*7919+31),k=a=>a[Math.floor(r()*a.length)%a.length];
 const p=Object.assign({sk:k(_CSK),hc:k(_CHC),ec:k(['#5a3a24','#3a5a8a','#3a6a4a','#6a4a2a','#2a2a3a']),a:'#ffffff',bl:'#3a2a20',bk:'#d0c090'},_CNT[i%n](k,r));
 if(p.f&&r()<.3)p.hc=k(['#c84a2a','#e0c070','#5a2a1a']);if(!p.pt&&['shirt','dress','puffy','cardigan','jacket','apron'].includes(p.o)&&r()<.75)p.pt=k(['stripe','vstripe','check','dot','zig','band']);
 if((p.sz||1)<.95){p.ss=1;if(r()<.6)p.frk=1}else if(p.f&&r()<.55)p.er=k(['#f0c860','#f4f0e8','#7ae0ff','#e86a8a']);if(p.o=='uniform')p.md=1;if(p.o=='dress'||(p.o=='shirt'&&r()<.5))p.ss=1;_cnp.set(i,p);return p}

// ---- Helfer ----
function _cE(g,x,y,rx,ry,f,s,w,rot){if(!s){rot=w||0;w=0}g.beginPath();g.ellipse(x,y,Math.max(.05,rx),Math.max(.05,ry),rot||0,0,7);if(f){g.fillStyle=f;g.fill()}if(s){g.lineWidth=w||.6;g.strokeStyle=s;g.stroke()}}
function _cP(g,a){g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath()}
function _cS(g,a,open){const n=a.length/2,X=i=>a[(i%n)*2],Y=i=>a[(i%n)*2+1];g.beginPath();g.moveTo((X(0)+X(1))/2,(Y(0)+Y(1))/2);for(let i=1;i<=n;i++)g.quadraticCurveTo(X(i),Y(i),(X(i)+X(i+1))/2,(Y(i)+Y(i+1))/2);g.closePath()}
function _cG(g,c,x0,y0,x1,y1,l=.2,k=-.28){const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,sh(c,l));q.addColorStop(.5,c);q.addColorStop(1,sh(c,k));return q}
function _cO(c){return sh(c,-.62)}
function _cF(g,f,c,w=.7){g.fillStyle=f;g.fill();if(c){g.lineWidth=w;g.strokeStyle=c;g.stroke()}}
function _cK(g,fn){g.save();g.clip();fn();g.restore()}
function _cL(g,c,w,a){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()}
function _cQ(g,c,w,x0,y0,cx,cy,x1,y1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(cx,cy,x1,y1);g.stroke()}
function _cSl(p){return p.o=='armor'?p.in:p.o=='vest'||p.o=='apron'&&0?p.in:p.t}

// ---- Hauptfunktion ----
function paintChar(g,p,d,fr){g.lineJoin='round';g.lineCap='round';
 g.save();g.translate(16,37.2);g.scale(1,.3);const sg=g.createRadialGradient(0,0,0,0,0,9.5);sg.addColorStop(0,'rgba(18,14,28,.45)');sg.addColorStop(.55,'rgba(18,14,28,.26)');sg.addColorStop(1,'rgba(18,14,28,0)');g.fillStyle=sg;g.beginPath();g.arc(0,0,9.5*(p.sz||1),0,7);g.fill();g.restore();
 g.save();if(p.sz){g.translate(16,37);g.scale(p.sz,p.sz);g.translate(-16,-37)}
 if(d==1){g.translate(32,0);g.scale(-1,1)}
 const st=fr==1?1:fr==2?-1:0,by=st?.4:0;
 if(d==1||d==2)_cSide(g,p,st,by);else _cFB(g,p,d==3,st,by);
 g.restore()}

// ---- Front / Ruecken ----
// Kopf- und Körpergruppe: Kinder bleiben kindlich, alle anderen bekommen längere Körper und kleinere Köpfe
function _cGrp(g,p,head,fn){const kid=(p.sz||1)<.95,by=kid?1.08:1.2,hk=kid?.94:.86,ny=37.6-20.3*by;g.save();
 if(head){g.translate(0,ny-17.3);g.translate(16,17.3);g.scale(hk,hk);g.translate(-16,-17.3)}else{g.translate(16,37.6);g.scale(kid?1:.97,by);g.translate(-16,-37.6)}fn();g.restore()}
function _cFB(g,p,bk,st,by){const H=(p.len||28)+by,y=17.3+by;
 if(!bk)_cGrp(g,p,1,()=>{_cHair(g,p,0,'back',st,by);if(p.ht=='hood')_cHoodBack(g,p,by)});
 let hands;_cGrp(g,p,0,()=>{
 
 for(const s of[-1,1])_cLegFB(g,p,16+s*2.05-(st==-s?s*.25:0),28+by,37-(st==-s?2.4:0),bk);
 if(p.cape&&bk)0;
 _cTorsoFB(g,p,bk,y,H,st);
 if(bk&&p.bp)_cPackBack(g,p,y);
 hands=[];for(const s of[-1,1]){const r=-s*.08+st*.3;hands.push(_cArm(g,p,16+s*6.15,y+1.7,r,0,bk,s))}
 if(p.cape)_cCapeFB(g,p,y,bk);
 if(!bk&&p.bp)_cStraps(g,p,y);
 _cCollar(g,p,y,bk);
 if(p.sc)_cScarfFB(g,p,y,st,bk);
 if(p.pr&&!bk)_cProp(g,p,hands[1][0],hands[1][1],0)});
 _cGrp(g,p,1,()=>{if(bk&&p.hs=='long')_cHair(g,p,3,'back',st,by);_cHead(g,p,bk?3:0,by,st)});
 if(p.pr&&bk)_cGrp(g,p,0,()=>_cProp(g,p,hands[0][0],hands[0][1],3))}

function _cShoeFB(g,p,x,sy,y1,bk){const sc=p.sh||'#3a3038',so=p.so||'#e6e0d6';
 g.beginPath();g.moveTo(x-2.3,y1-.6);g.quadraticCurveTo(x-2.35,sy+1.6,x-1.9,sy+.7);g.quadraticCurveTo(x-1.5,sy,x-.8,sy);g.lineTo(x+.8,sy);g.quadraticCurveTo(x+1.5,sy,x+1.9,sy+.7);g.quadraticCurveTo(x+2.35,sy+1.6,x+2.3,y1-.6);g.quadraticCurveTo(x+2.3,y1,x+1.5,y1);g.lineTo(x-1.5,y1);g.quadraticCurveTo(x-2.3,y1,x-2.3,y1-.6);g.closePath();
 _cF(g,_cG(g,sc,x-2,sy,x+2,y1,.3,-.3),_cO(sc));
 _cK(g,()=>{g.fillStyle=so;g.fillRect(x-2.6,y1-.95,5.2,1.2);g.fillStyle=sh(so,-.45);g.fillRect(x-2.6,y1-1.08,5.2,.22);
  if(!bk){_cE(g,x,y1-1.25,1.95,1.05,sh(sc,.2));_cQ(g,sh(sc,-.4),.28,x-1.9,y1-1.5,x,y1-2.6,x+1.9,y1-1.5);
   rr(g,x-.75,sy-.1,1.5,1.5,.3);g.fillStyle=sh(sc,-.22);g.fill();for(const k of[.45,1])_cL(g,'rgba(255,255,255,.75)',.26,[x-.8,sy+k,x+.8,sy+k-.12]);
   _cE(g,x-.75,y1-1.55,.6,.3,'rgba(255,255,255,.5)');for(const k of[-1.2,0,1.2])_cL(g,sh(so,-.3),.2,[x+k,y1-.7,x+k,y1])}
  else{rr(g,x-1.1,sy+.5,2.2,2,.5);g.fillStyle=sh(sc,-.2);g.fill();_cL(g,sh(sc,.35),.3,[x,sy+.1,x,sy+.9]);_cL(g,sh(sc,-.45),.3,[x-1.6,y1-1.35,x+1.6,y1-1.35])}
  if(p.sa)_cQ(g,p.sa,.5,x-2.2,y1-1.45,x,bk?y1-2.1:sy+1.75,x+2.2,y1-1.45)})}
function _cLegFB(g,p,x,y0,y1,bk){const pc=p.b,sc=p.sh||'#3a3038',sy=y1-2.9,s=x<16?-1:1;
 if(p.sht){g.beginPath();g.moveTo(x-2,y0);g.lineTo(x+2,y0);g.lineTo(x+2.1+s*.15,y0+3.7);g.lineTo(x-2.1+s*.15,y0+3.7);g.closePath();_cF(g,_cG(g,pc,x-2,0,x+2,0,.18,-.3),_cO(pc));
  _cK(g,()=>{g.fillStyle='rgba(10,5,30,.16)';g.fillRect(x-s*2.4-(s>0?0:1.3),y0,1.3,4);_cL(g,sh(pc,.3),.3,[x-2.2,y0+3.05,x+2.4,y0+3.05])});
  rr(g,x-1.3,y0+3.55,2.6,sy-y0-3.3,.8);_cF(g,_cG(g,p.sk,x-1.4,0,x+1.4,0,.12,-.22),_cO(p.sk),.55);
  if(!bk){_cE(g,x-.15,y0+4.7,.6,.4,'rgba(255,255,255,.2)');_cQ(g,sh(p.sk,-.3),.28,x-.7,y0+5.2,x,y0+5.5,x+.7,y0+5.2)}else _cL(g,sh(p.sk,-.25),.28,[x,y0+4.4,x,y0+5.4]);
  rr(g,x-1.45,sy-1.35,2.9,1.7,.4);_cF(g,'#f4f0ea',sh('#f4f0ea',-.5),.4);_cL(g,p.sa||sh(sc,.15),.3,[x-1.3,sy-.85,x+1.3,sy-.85])}
 else{const L=()=>{g.beginPath();g.moveTo(x-2,y0);g.lineTo(x+2,y0);g.quadraticCurveTo(x+2.1,y0+3,x+1.8,sy+.6);g.lineTo(x-1.8,sy+.6);g.quadraticCurveTo(x-2.1,y0+3,x-2,y0);g.closePath()};
  L();_cF(g,_cG(g,pc,x-2,0,x+2,0,.18,-.3),_cO(pc));L();
  _cK(g,()=>{g.fillStyle='rgba(10,5,30,.17)';g.fillRect(s>0?x-2.4:x+1.1,y0,1.3,10);
   _cL(g,'rgba(255,255,255,.1)',.55,[x+s*.5,y0+.6,x+s*.4,sy]);_cL(g,sh(pc,-.3),.22,[x+s*1.5,y0,x+s*1.35,sy]);
   if(!bk){_cQ(g,sh(pc,-.34),.38,x-1.2,y0+3.9,x,y0+4.6,x+1.1,y0+3.8);_cQ(g,sh(pc,-.28),.3,x-.9,y0+4.9,x+.1,y0+5.3,x+.9,y0+4.8);_cE(g,x+s*.3,y0+3.3,.9,.5,'rgba(255,255,255,.1)')}
   else{_cQ(g,sh(pc,-.34),.38,x-1.2,y0+4.5,x,y0+3.9,x+1.1,y0+4.5);_cL(g,sh(pc,-.25),.25,[x-.2,y0+4.8,x-.1,sy])}
   g.fillStyle=sh(pc,-.2);g.fillRect(x-2.2,sy-.25,4.4,1);_cL(g,sh(pc,.22),.22,[x-2,sy-.3,x+2,sy-.3])})}
 _cShoeFB(g,p,x,sy,y1,bk)}

function _cBody(g,y,H,f){g.beginPath();g.moveTo(10.1,y+2.4);g.quadraticCurveTo(10.1,y,12.8,y);g.lineTo(19.2,y);g.quadraticCurveTo(21.9,y,21.9,y+2.4);g.lineTo(21.35,y+9.4);g.lineTo(21.4+f,H);g.quadraticCurveTo(16,H+(f>.5?.9:.3),10.6-f,H);g.lineTo(10.65,y+9.4);g.closePath()}
function _cBelt(g,p,yb,bk,x0=10.6,w=10.8){rr(g,x0,yb,w,1.7,.5);_cF(g,_cG(g,p.bl||'#3a2a20',0,yb,0,yb+1.7,.2,-.3),_cO(p.bl||'#3a2a20'),.5);
 if(w>9){g.fillStyle=sh(p.bl||'#3a2a20',.2);g.fillRect(12,yb-.1,.45,1.9);g.fillRect(19.6,yb-.1,.45,1.9);if(!bk)for(const k of[0,.8])_cE(g,13.4+k,yb+.85,.13,.13,'rgba(0,0,0,.55)')}
 if(!bk&&w>9){rr(g,14.9,yb+.05,2.2,1.6,.35);_cF(g,sh(p.bl||'#3a2a20',.1),p.bk||'#d8c070',.55);_cE(g,15.3,yb+.5,.35,.25,'rgba(255,255,255,.6)')}
 if(!bk&&p.cap){_cE(g,19.6,yb+1.1,1.25,1.25,'#5ae0e8',_cO('#5a8a9a'));g.save();g.beginPath();g.rect(17,yb-1,5,2.1);g.clip();_cE(g,19.6,yb+1.1,1.25,1.25,'#dfe4ea');g.restore();_cL(g,'#3a4450',.4,[18.35,yb+1.1,20.85,yb+1.1]);_cE(g,19.6,yb+1.1,.4,.4,'#ffffff','#3a4450');_cE(g,19.2,yb+1.7,.3,.2,'rgba(255,255,255,.8)')}}

// Stoffmuster auf dem Oberteil
function _cPt(g,p,c,y,H){const t=p.pt,d=p.pc||sh(c,-.32),l=sh(c,.3);
 if(t=='stripe')for(let yy=y+2;yy<H;yy+=2.6){g.fillStyle=d;g.fillRect(8,yy,16,1.1)}
 else if(t=='vstripe')for(let x=10.6;x<23;x+=2.2){g.fillStyle=d;g.fillRect(x,y,.9,H-y+2)}
 else if(t=='check'){for(let x=9.8;x<23;x+=2.6){g.fillStyle=d;g.fillRect(x,y,1,H-y+2)}g.globalAlpha=.7;for(let yy=y+1.6;yy<H;yy+=2.6){g.fillStyle=l;g.fillRect(8,yy,16,.9)}g.globalAlpha=1}
 else if(t=='dot')for(let i=0;i<30;i++){const x=10.4+(i%5)*2.5+((i/5|0)%2)*1.2,yy=y+1.8+(i/5|0)*2.4;_cE(g,x,yy,.55,.55,l)}
 else if(t=='zig'){g.strokeStyle=d;g.lineWidth=.9;for(const yy of[y+4,y+7.4]){g.beginPath();for(let x=8;x<=24;x+=1.6)g.lineTo(x,yy+((x/1.6|0)%2?1.2:-1.2));g.stroke()}}
 else if(t=='band'){g.fillStyle=l;g.fillRect(8,y+3.4,16,1.7);g.fillStyle=d;g.fillRect(8,y+5.7,16,.8)}}
// Feinheiten der Kleidung: Nähte, Knöpfe, Abzeichen, Säume
function _cDet(g,p,bk,y,H){const t=p.t,o=p.o,f=p.fl||0,d=sh(t,-.38),l=sh(t,.3),a=p.a||'#ffffff';
 g.fillStyle='rgba(20,10,40,.1)';g.fillRect(9,y+1.6,2.1,H-y);g.fillRect(20.9,y+1.6,2.2,H-y);if(!bk)_cE(g,12.9,y+3.6,1.5,2.4,'rgba(255,255,255,.09)');
 if(bk&&(o=='jacket'||o=='shirt'||o=='uniform'||o=='lab'||o=='cardigan'||o=='puffy'))_cQ(g,d,.3,10.4,y+2.3,16,y+3.6,21.6,y+2.3);
 if(o=='shirt'){if(!bk){if(!p.pt)for(const k of[2.6,4.6,6.6])_cE(g,16,y+k,.28,.28,l,d,.15);rr(g,18,y+3.2,2.2,1.9,.3);g.strokeStyle=d;g.lineWidth=.25;g.stroke();_cL(g,d,.22,[18,y+3.8,20.2,y+3.8])}_cL(g,d,.25,[10.4,H-1.3,21.6,H-1.3])}
 if(o=='dress'){if(!bk){for(const s of[-1,1]){g.beginPath();g.moveTo(16,y+.3);g.quadraticCurveTo(16+s*1,y+2.2,16+s*3,y+1.5);g.quadraticCurveTo(16+s*3.4,y+.4,16+s*2.6,y-.1);g.closePath();_cF(g,a,sh(a,-.4),.3)}
   for(const s of[-1,1]){_cP(g,[16,y+9,16+s*1.7,y+8.2,16+s*1.7,y+9.9]);_cF(g,sh(a,-.08),sh(a,-.45),.25)}_cE(g,16,y+9.05,.45,.45,a,sh(a,-.45),.25)}
  for(let x=10-f;x<22.5+f;x+=1.3)_cE(g,x,H+.1,.65,.6,a,sh(a,-.35),.15)}
 if(o=='apron'&&!bk){const ap=p.ap||'#fff4dc';for(let x=11.4-f*.6;x<21+f*.6;x+=1.15)_cE(g,x,H-.9,.6,.5,ap,sh(ap,-.4),.2);
  g.fillStyle=sh(t,-.05);g.beginPath();g.moveTo(16,y+6.7);g.bezierCurveTo(14.5,y+5.5,15.2,y+4.5,16,y+5.3);g.bezierCurveTo(16.8,y+4.5,17.5,y+5.5,16,y+6.7);g.fill()}
 if(o=='lab'&&!bk){rr(g,11.5,y+3,2.1,1.7,.25);_cF(g,'#fbfbf6','#6a7078',.22);g.fillStyle='#3a86d8';g.fillRect(11.6,y+3.1,1.9,.5);_cL(g,'#8a9098',.18,[11.9,y+4,13.2,y+4]);_cL(g,'#8a9098',.18,[11.9,y+4.35,12.8,y+4.35]);
  for(const k of[10.6,12.6,14.6])_cE(g,13.5,y+k,.28,.28,sh(t,-.12),sh(t,-.45),.18)}
 if(o=='uniform'){if(!bk){if(p.md){const cs=['#e8c040','#d84a4a','#4a8ad8'];for(let i=0;i<3;i++){g.fillStyle=cs[i];g.fillRect(11.1+i*.85,y+3.1,.7,.9)}_cE(g,11.6,y+4.8,.45,.45,'#f0d060','#6a5010',.2);_cE(g,12.9,y+4.8,.45,.45,'#d8dce4','#4a4e58',.2)}
   for(const s of[-1,1])_cQ(g,d,.28,16+s*1.6,y+11.8,16+s*3,y+12.3,16+s*4.6,y+11.8)}else{_cE(g,15,y+9.9,.3,.3,p.tr);_cE(g,17,y+9.9,.3,.3,p.tr)}}
 if(o=='robe'){g.fillStyle=p.tr;g.globalAlpha=.5;for(let x=10.2-f;x<22+f;x+=1.5){_cP(g,[x,H-1.2,x+.75,H-2.4,x+1.5,H-1.2]);g.fill()}g.globalAlpha=1;
  if(!bk){_cQ(g,sh(p.tr,-.2),.25,13.4,y+.6,14.8,y+5,16.6,y+.6);_cE(g,14.9,y+4.6,.85,.85,sh(t,-.3),p.tr,.3);_cE(g,14.9,y+4.6,.3,.3,p.tr)}
  else{_cE(g,16,y+5,1.7,1.7,0,p.tr,.3);_cP(g,[16,y+3.7,17.1,y+5.7,14.9,y+5.7]);g.strokeStyle=p.tr;g.lineWidth=.25;g.stroke()}}
 if(o=='mantle'){for(let i=0;i<11;i++)_cE(g,10.6+hsh(i,2,5)*10.8,y+9+hsh(i,7,3)*(H-y-11),.15+hsh(i,1,1)*.1,.16,'rgba(190,235,255,.8)');
  if(bk){_cE(g,16,y+12,1.7,1.7,0,p.tr,.3);_cP(g,[16,y+10.7,16.6,y+12,16,y+13.3,15.4,y+12]);g.fillStyle=p.tr;g.fill()}}
 if(o=='armor')for(let xx=13;xx<21;xx+=2)_cE(g,xx,H-1.5,.24,.24,p.t);
 if(o=='vest'&&!bk){for(const xx of[12.6,19.4]){_cE(g,xx,y+2.9,.22,.22,'#d8c890','#5a4a20',.12);_cE(g,xx,y+6.3,.22,.22,'#d8c890','#5a4a20',.12)}g.setLineDash([.4,.35]);_cL(g,l,.18,[10.8,y+9.9,15.2,y+9.9]);_cL(g,l,.18,[16.8,y+9.9,21.2,y+9.9]);g.setLineDash([])}
 if(o=='puffy'&&!bk){_cL(g,d,.3,[11.6,y+8,13.4,y+7]);_cL(g,d,.3,[20.4,y+8,18.6,y+7]);rr(g,15.6,y+1.4,.8,1.4,.25);_cF(g,'#d8dde4','#4a525e',.25)}
 if(o=='cardigan'){g.setLineDash([.5,.4]);for(const xx of bk?[13,16,19]:[12.3,19.7])_cL(g,sh(t,-.25),.3,[xx,y+1,xx,H-1.4]);g.setLineDash([])}
 if(o=='jacket'&&!bk&&!p.sc&&!p.bp){rr(g,p.open?18.9:18.5,y+2.5,1.7,1.25,.3);_cF(g,p.a,_cO(p.a),.2);_cE(g,(p.open?18.9:18.5)+.85,y+3.12,.3,.3,'#fff')}}
function _cDetS(g,p,y,H){const t=p.t,o=p.o,f=p.fl||0,a=p.a||'#ffffff';_cE(g,18.4,y+3.6,1.1,2.4,'rgba(255,255,255,.08)');
 if(o=='dress')for(let x=10.6-f;x<22;x+=1.3)_cE(g,x,H+.1,.65,.6,a,sh(a,-.35),.15);
 if(o=='robe'){g.fillStyle=p.tr;g.globalAlpha=.5;for(let x=11-f;x<21+f;x+=1.5){_cP(g,[x,H-1.2,x+.75,H-2.4,x+1.5,H-1.2]);g.fill()}g.globalAlpha=1}
 if(o=='mantle')for(let i=0;i<8;i++)_cE(g,12+hsh(i,2,5)*8,y+9+hsh(i,7,3)*(H-y-11),.18,.16,'rgba(190,235,255,.8)');
 if(o=='cardigan'){g.setLineDash([.5,.4]);_cL(g,sh(t,-.25),.3,[14.4,y+1,14.4,H-1.4]);g.setLineDash([])}
 if(o=='shirt')_cL(g,sh(t,-.38),.25,[11,H-1.3,21,H-1.3]);
 if(o=='armor')for(let xx=14;xx<20.5;xx+=2)_cE(g,xx,H-1.5,.24,.24,p.t)}
function _cTorsoFB(g,p,bk,y,H,st){const t=p.t,o=p.o,f=p.fl||0,ol=_cO(t);
 rr(g,14.5,y-3,3,4.5,1);_cF(g,sh(p.sk,-.2),_cO(p.sk),.5);
 const base=o=='armor'?p.in:o=='vest'?p.in:t;
 _cBody(g,y,H,f);_cF(g,_cG(g,base,10,y,22,H,.18,-.3),_cO(base),.75);if(p.pt){_cBody(g,y,H,f);_cK(g,()=>_cPt(g,p,base,y,H))}
 _cK(g,()=>{g.fillStyle='rgba(20,10,40,.14)';g.beginPath();g.moveTo(19.6,y);g.quadraticCurveTo(21,y+8,20,H+2);g.lineTo(24,H+2);g.lineTo(24,y);g.fill();
  _cE(g,16,y+.2,4.6,1.4,'rgba(20,10,30,.22)');
  _cQ(g,'rgba(20,10,40,.18)',.45,11.6,y+8.6,12.6,y+7.2,13.2,y+8.8);_cQ(g,'rgba(20,10,40,.18)',.45,20.4,y+8.4,19.6,y+7,18.8,y+8.8);
  if(o=='jacket'||o=='puffy'){g.fillStyle=sh(t,-.18);g.fillRect(9,H-1.3,14,1.4)}
  if(o=='jacket'){if(p.open&&!bk){g.fillStyle=_cG(g,p.in,14,y,18,H,.15,-.25);_cP(g,[14.1,y,17.9,y,17.5,H,14.5,H]);g.fill();_cL(g,sh(p.in,-.35),.4,[15,y+5,17,y+5]);_cL(g,p.t2||t,.9,[14.2,y+.5,14.6,H]);_cL(g,p.t2||t,.9,[17.8,y+.5,17.4,H]);_cL(g,ol,.4,[13.7,y+.5,14.1,H]);_cL(g,ol,.4,[18.3,y+.5,17.9,H])}
   else if(!bk){if(p.t2){g.fillStyle=p.t2;g.fillRect(9,y+4.3,14,1.2);g.fillStyle=sh(p.t2,-.25);g.fillRect(9,y+5.3,14,.25);if(p.sa){g.fillStyle=p.sa;g.fillRect(9,y+5.85,14,.45)}}
    _cL(g,sh(t,-.45),.55,[16,y+.4,16,H]);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=.25;for(let yy=y+1;yy<H-.4;yy+=.8){g.beginPath();g.moveTo(15.6,yy);g.lineTo(16.4,yy);g.stroke()}
    rr(g,15.55,y+3,.9,1.7,.3);_cF(g,'#d8dde4','#4a525e',.3);_cL(g,sh(t,-.35),.45,[11.6,y+7.2,13.8,y+7]);_cL(g,sh(t,-.35),.45,[20.4,y+7.2,18.2,y+7])}
   else if(p.t2){g.fillStyle=p.t2;g.fillRect(9,y+4.3,14,1.2);_cL(g,sh(t,-.3),.35,[16,y+1,16,H-1.4])}}
  if(o=='puffy'){for(const k of[3,6]){_cQ(g,sh(t,-.3),.5,10,y+k,16,y+k+.9,22,y+k);_cQ(g,sh(t,.3),.4,10.4,y+k-1.6,16,y+k-.8,21.6,y+k-1.6)}if(!bk)_cL(g,sh(t,-.5),.55,[16,y+.4,16,H])}
  if(o=='lab'){if(!bk){g.fillStyle=_cG(g,p.in,14,y,18,y+9,.15,-.25);_cP(g,[13.6,y,18.4,y,17.2,y+9.4,14.8,y+9.4]);g.fill();
    if(p.a&&p.a!='#ffffff'&&p.hc){}_cL(g,sh(p.in,-.4),.35,[14.4,y+1.6,17.6,y+1.6]);
    _cP(g,[15.4,y+1,16.6,y+1,16.9,y+6.5,16,y+7.4,15.1,y+6.5]);_cF(g,sh(p.in,-.35),0);
    g.fillStyle=_cG(g,p.b,14,0,18,0);_cP(g,[14.8,y+9.4,17.2,y+9.4,17.6,H,14.4,H]);g.fill();
    _cL(g,ol,.5,[14.1,y+.2,14.7,H]);_cL(g,ol,.5,[17.9,y+.2,17.3,H]);
    rr(g,11.2,y+10.6,2.8,2.2,.4);_cF(g,sh(t,-.06),sh(t,-.35),.4);rr(g,18,y+10.6,2.8,2.2,.4);_cF(g,sh(t,-.06),sh(t,-.35),.4);
    rr(g,18.4,y+2.6,2,2.3,.3);_cF(g,sh(t,-.05),sh(t,-.35),.35);_cL(g,'#3a6ad8',.5,[18.9,y+2.3,18.9,y+3.8]);_cL(g,'#d84a3a',.5,[19.7,y+2.3,19.7,y+3.6])}
   else{_cL(g,sh(t,-.3),.45,[16,y+9,16,H]);_cL(g,sh(t,-.3),.45,[12,y+8.4,20,y+8.4]);_cE(g,13,y+8.4,.4,.4,sh(t,-.25));_cE(g,19,y+8.4,.4,.4,sh(t,-.25))}}
  if(o=='apron'||o=='dress'){if(o=='dress'){g.fillStyle=sh(p.a||t,-.05);g.fillRect(9,y+8.4,14,1.3);_cL(g,sh(t,-.3),.4,[13,y+12,12.2,H]);_cL(g,sh(t,-.3),.4,[19,y+12,19.8,H]);if(!bk){for(const yy of[y+2.4,y+4.6])_cE(g,16,yy,.45,.45,sh(p.a||t,.3),sh(t,-.5))}}
   else if(!bk){const ap=p.ap||'#fff4dc';_cL(g,sh(ap,-.2),.8,[13.1,y+3.4,11.4,y+.2]);_cL(g,sh(ap,-.2),.8,[18.9,y+3.4,20.6,y+.2]);
    g.beginPath();g.moveTo(12.8,y+3.2);g.lineTo(19.2,y+3.2);g.lineTo(19.4,y+8.4);g.lineTo(20.8+f*.5,y+8.6);g.lineTo(20.6+f*.6,H-1);g.quadraticCurveTo(16,H+.2,11.4-f*.6,H-1);g.lineTo(11.2-f*.5,y+8.6);g.lineTo(12.6,y+8.4);g.closePath();_cF(g,_cG(g,ap,11,y,21,H,.15,-.18),sh(ap,-.45),.5);
    rr(g,13.8,y+11,4.4,2.6,.6);_cF(g,sh(ap,-.06),sh(ap,-.35),.4);_cL(g,sh(ap,-.3),.35,[16,y+11,16,y+13.6]);g.fillStyle=sh(ap,-.12);g.fillRect(11,y+8.4,10,.6);
    _cL(g,'rgba(120,60,60,.25)',.35,[12.6,y+14,12.2,H-1.2]);_cL(g,'rgba(120,60,60,.25)',.35,[19.4,y+14,19.8,H-1.2])}
   else{const ap=p.ap||'#fff4dc';_cL(g,sh(ap,-.15),.8,[12,y+.2,19.6,y+8.6]);_cL(g,sh(ap,-.15),.8,[20,y+.2,12.4,y+8.6]);g.fillStyle=ap;g.fillRect(10.6,y+8.4,10.8,1);
    _cE(g,14.6,y+9.4,1.6,1,ap,sh(ap,-.45));_cE(g,17.4,y+9.4,1.6,1,ap,sh(ap,-.45));_cL(g,ap,.9,[15.6,y+9.6,14.6,y+13]);_cL(g,ap,.9,[16.4,y+9.6,17.4,y+13]);_cE(g,16,y+9.4,.6,.6,sh(ap,-.1))}}
  if(o=='mantle'){const tr=p.tr;if(!bk){g.fillStyle=_cG(g,p.t2||t,14,y,18,H,.1,-.2);_cP(g,[15.2,y+5,16.8,y+5,17.6,H,14.4,H]);g.fill();_cL(g,tr,.65,[15.2,y+5,14.4,H]);_cL(g,tr,.65,[16.8,y+5,17.6,H]);
    for(const yy of[y+8,y+11,y+14])_cL(g,'rgba(140,220,255,.35)',.35,[14.6,yy,17.4,yy])}else{_cL(g,sh(t,-.4),.45,[16,y+8,16,H]);_cL(g,'rgba(140,220,255,.18)',.35,[13,y+12,12.2,H])}
   _cQ(g,tr,.8,10.6-f,H-.5,16,H+.4,21.4+f,H-.5);_cQ(g,sh(tr,-.4),.35,10.6-f,H-1.4,16,H-.5,21.4+f,H-1.4);
   _cL(g,'rgba(0,0,0,.25)',.4,[12.6,y+9,11.6,H-1.6]);_cL(g,'rgba(0,0,0,.25)',.4,[19.4,y+9,20.4,H-1.6])}
  if(o=='robe'){const tr=p.tr;if(!bk){_cL(g,tr,.6,[13.2,y+.2,18.2,y+8.6]);_cL(g,sh(t,-.4),.35,[13.4,y+.8,18,y+9])}
   _cQ(g,tr,.8,10.6-f,H-.6,16,H+.3,21.4+f,H-.6);_cL(g,'rgba(0,0,0,.28)',.45,[13,y+11,12,H-1.5]);_cL(g,'rgba(0,0,0,.28)',.45,[19,y+11,20,H-1.5]);_cL(g,'rgba(255,255,255,.08)',.6,[16,y+11,16,H-1.5])}
  if(o=='uniform'){const tr=p.tr;if(!bk){_cL(g,tr,.55,[17.4,y+.3,17.4,H]);_cL(g,sh(t,-.5),.35,[17.9,y+.3,17.9,H]);for(const yy of[y+2.2,y+4.6,y+7])for(const xx of[14.6,19.6]){_cE(g,xx,yy,.48,.48,tr,_cO(tr));_cE(g,xx-.15,yy-.15,.15,.15,'#fff')}
    _cL(g,sh(t,-.45),.4,[16,y+10.6,15.4,H])}else{_cL(g,sh(t,-.45),.45,[16,y+10.6,16,H]);_cL(g,tr,.4,[12.4,y+1.4,12.4,y+3.6])}
   _cQ(g,tr,.7,10.6-f,H-.5,16,H+.3,21.4+f,H-.5)}
  if(o=='armor'){g.fillStyle=sh(p.in,.05);_cL(g,p.t,.8,[10.2-f,H-.5,21.8+f,H-.5]);for(let xx=12;xx<21;xx+=2)_cL(g,sh(p.in,-.35),.35,[xx,y+10.6,xx+(xx-16)*.08,H-1])}
  if(o=='shirt'){if(!bk){_cL(g,sh(t,-.35),.4,[16,y+1.6,16,y+8.8]);if(p.t2){g.fillStyle=p.t2;g.fillRect(9,y+3.6,14,.9)}}else if(p.t2){g.fillStyle=p.t2;g.fillRect(9,y+3.6,14,.9)}}
  if(o=='cardigan'){if(!bk){g.fillStyle=_cG(g,p.in,14,y,18,H,.1,-.2);_cP(g,[14.4,y,17.6,y,17,H,15,H]);g.fill();_cL(g,sh(t,-.5),.5,[14.4,y+.2,15,H]);_cL(g,sh(t,-.5),.5,[17.6,y+.2,17,H]);
    for(const yy of[y+3,y+6,y+9])_cE(g,14,yy,.4,.4,sh(t,.35),_cO(t));rr(g,11.2,y+8.2,2.6,2.2,.4);_cF(g,sh(t,-.08),sh(t,-.4),.4);rr(g,18.2,y+8.2,2.6,2.2,.4);_cF(g,sh(t,-.08),sh(t,-.4),.4)}
   for(let xx=11;xx<21.5;xx+=1.2)_cL(g,sh(t,-.2),.25,[xx,H-1.2,xx,H])}
  if(o=='vest'){const v=t;g.fillStyle=_cG(g,v,10,y,22,H,.15,-.25);if(!bk){_cP(g,[10,y+.4,14.4,y,15.4,y+10.8,10.6,y+10.8]);g.fill();_cP(g,[22,y+.4,17.6,y,16.6,y+10.8,21.4,y+10.8]);g.fill();
    _cL(g,_cO(v),.45,[14.4,y,15.4,y+10.8]);_cL(g,_cO(v),.45,[17.6,y,16.6,y+10.8]);for(const xx of[11.4,18.2]){rr(g,xx,y+5.6,2.4,2,.3);_cF(g,sh(v,-.12),sh(v,-.45),.35);rr(g,xx,y+2.4,2.4,1.6,.3);_cF(g,sh(v,-.1),sh(v,-.45),.35)}}
   else{g.fillRect(9,y,14,10.8);_cL(g,sh(v,-.4),.35,[16,y+1,16,y+10.6])}}
  _cDet(g,p,bk,y,H);
 });
 _cBody(g,y,H,f);g.lineWidth=.75;g.strokeStyle=_cO(base);g.stroke();
 if(o=='armor'){g.beginPath();g.moveTo(10.6,y+1.8);g.quadraticCurveTo(10.6,y-.2,13,y-.2);g.lineTo(19,y-.2);g.quadraticCurveTo(21.4,y-.2,21.4,y+1.8);g.lineTo(20.9,y+7.4);g.quadraticCurveTo(16,y+10.4,11.1,y+7.4);g.closePath();_cF(g,_cG(g,p.t,10,y,21,y+9,.35,-.35),_cO(p.t),.6);_cQ(g,sh(p.t,-.3),.3,11.2,y+6.2,16,y+8.6,20.8,y+6.2);for(const s of[-1,1])for(const k of[1.2,3.3,5.2])_cE(g,16+s*4.7,y+k,.22,.22,sh(p.t,.5),sh(p.t,-.5),.15);
  if(!bk){_cL(g,sh(p.t,.45),.5,[16,y+.6,16,y+8.4]);_cQ(g,sh(p.t,-.35),.45,12,y+4,14,y+6,16,y+5.4);_cQ(g,sh(p.t,-.35),.45,20,y+4,18,y+6,16,y+5.4);_cE(g,12.8,y+2,1.2,.6,'rgba(255,255,255,.45)',0,-.4);
   _cP(g,[16,y+1.6,17.1,y+2.8,16,y+4,14.9,y+2.8]);_cF(g,p.a,_cO(p.a),.35)}else _cL(g,sh(p.t,-.3),.45,[16,y+.4,16,y+8.6])}
 const blt=o=='jacket'||o=='shirt'||o=='vest'||o=='puffy'?H-.7:o=='uniform'||o=='armor'?y+9.2:o=='robe'?y+9:o=='cardigan'?H-.6:-1;
 if(blt>0){if(o=='robe'){_cQ(g,p.bl,1,10.8,y+9.4,16,y+10.2,21.2,y+9.4);if(!bk){_cE(g,17.6,y+10,.8,.6,p.bl,_cO(p.bl));_cL(g,p.bl,.6,[17.4,y+10.4,17,y+14.4]);_cL(g,p.bl,.6,[18,y+10.4,18.6,y+13.6]);_cE(g,17,y+14.6,.45,.5,sh(p.bl,-.2));_cE(g,18.6,y+13.8,.45,.5,sh(p.bl,-.2))}}
  else if(o!='cardigan')_cBelt(g,p,blt,bk)}}

function _cArm(g,p,x,y,r,dark,bk,s,bend,side){bend=bend||0;const c0=_cSl(p),c=dark?sh(c0,-.25):c0,w=p.slw?1:0,o=p.o,E=3.8,hy=8.1+w*.4,
  sk=dark?sh(p.sk,-.2):p.sk,hc=p.gv?(dark?sh(p.gv,-.2):p.gv):sk,cuff=o=='jacket'||o=='puffy'||o=='uniform'||o=='lab'||o=='cardigan'||o=='mantle';
 const A=()=>{g.beginPath();g.moveTo(-1.95,.3);g.quadraticCurveTo(-2.15,-1.25,0,-1.35);g.quadraticCurveTo(2.15,-1.25,1.95,.3);g.quadraticCurveTo(2.1,3.8,1.75+w*1.55,7);g.quadraticCurveTo(0,7.7+w*.5,-1.75-w*1.55,7);g.quadraticCurveTo(-2.1,3.8,-1.95,.3);g.closePath()};
 const body=()=>{A();_cF(g,_cG(g,c,-2.2,0,2.2,0,.22,-.3),_cO(c0));A();_cK(g,()=>{
  if(p.ss){g.fillStyle=_cG(g,sk,-2,0,2,0,.12,-.22);g.fillRect(-3,3.3,6,6);g.fillStyle=sh(c,-.2);g.fillRect(-3,2.7,6,.7);_cL(g,sh(c,.25),.22,[-3,2.7,3,2.7])}
  _cL(g,'rgba(255,255,255,.13)',.6,[-1.05,.3,-.95,p.ss?2.4:5.6]);
  if(!p.ss){_cQ(g,'rgba(20,10,40,.24)',.36,-s*1.95,3.1,-s*.5,3.9,s*.5,3.4);_cQ(g,'rgba(20,10,40,.18)',.3,-s*1.95,4.4,-s*.9,4.8,-s*.1,4.5);_cQ(g,'rgba(20,10,40,.14)',.3,s*1.9,1.5,s*1,2,s*.5,1.5)}
  if(o=='puffy')for(const k of[1.9,4.2]){_cQ(g,sh(c,-.3),.45,-2.4,k,0,k+.6,2.4,k);_cQ(g,sh(c,.28),.35,-2,k+.9,0,k+1.4,2,k+.9)}
  if(o=='jacket'&&p.t2&&p.open){g.fillStyle=p.t2;g.fillRect(s>0?1.2:-2.3,-2,1.1,8.1);g.fillStyle=sh(p.t2,-.3);g.fillRect(s>0?1.05:-1.3,-2,.2,8.1)}
  if(cuff){g.fillStyle=sh(c,-.15);g.fillRect(-3.4,6,7,1.8);_cL(g,'rgba(255,255,255,.2)',.22,[-3.4,6.02,3.6,6.02]);
   if(o=='puffy'||o=='cardigan'||o=='jacket')for(let k=-1.6;k<2;k+=.65)_cL(g,sh(c,-.35),.2,[k,6.15,k,7.6]);
   if(o=='lab'||o=='uniform')_cE(g,s*1.1,6.75,.3,.3,o=='uniform'?(p.tr||'#e8d070'):sh(c,-.3))}
  if(p.tr&&(o=='robe'||o=='uniform'||o=='mantle')){g.fillStyle=p.tr;g.fillRect(-3.6,6.2,7.4,.55);if(o!='uniform'){g.fillStyle=sh(p.tr,-.35);g.fillRect(-3.6,5.55,7.4,.2)}}
  if(o=='robe'||o=='mantle')_cQ(g,'rgba(0,0,0,.22)',.4,-s*.6,1,-s*1.2,4,-s*.4,7);
  if(o=='jacket'&&p.t2&&!p.open){g.fillStyle=p.t2;g.fillRect(-3,3.1,6,1);g.fillStyle=sh(p.t2,-.25);g.fillRect(-3,3.95,6,.2);if(p.sa){g.fillStyle=p.sa;g.fillRect(-3,4.4,6,.4)}}})};
 const hand=()=>{const th=side?1:bk?0:-s,tc=p.gv&&p.gv!=p.sk?sk:hc;
  const thumb=()=>{g.save();g.translate(th*1.1,hy-.2);g.rotate(-th*.4);_cE(g,0,0,.6,1,_cG(g,hc,-.6,-1,.6,1,.2,-.25),_cO(hc),.45);g.restore()};
  if(th&&!side)thumb();
  g.beginPath();g.moveTo(-1.35,hy-1.05);g.quadraticCurveTo(0,hy-1.6,1.35,hy-1.05);g.quadraticCurveTo(1.72,hy+.3,1.2,hy+1.3);g.quadraticCurveTo(0,hy+1.95,-1.2,hy+1.3);g.quadraticCurveTo(-1.72,hy+.3,-1.35,hy-1.05);g.closePath();
  _cF(g,_cG(g,hc,-1.5,hy-1.5,1.5,hy+1.5,.2,-.25),_cO(hc),.5);
  _cK(g,()=>{if(tc!=hc){g.fillStyle=tc;g.fillRect(-2,hy+.7,4,2);_cL(g,sh(hc,-.4),.22,[-2,hy+.7,2,hy+.7])}
   for(const k of[-.5,.05,.6])_cL(g,sh(tc,-.4),.24,[k,hy+.75,k*1.05,hy+1.7]);_cE(g,-.35,hy-.25,.65,.4,'rgba(255,255,255,.2)');
   if(p.gv&&p.gv!=p.sk){_cL(g,sh(hc,.4),.35,[-1.6,hy-.75,1.6,hy-.75]);_cE(g,s*.2,hy-.1,.3,.3,sh(hc,.3))}});
  if(th&&side)thumb()};
 const top=()=>{if(o=='armor'){_cE(g,0,.4,2.9,2.4,_cG(g,p.t,-2,-2,2,2,.35,-.35),_cO(p.t));_cQ(g,sh(p.t,-.35),.4,-2.4,1.3,0,2.4,2.4,1.3);_cQ(g,sh(p.t,-.3),.3,-2.7,.2,0,1.3,2.7,.2);_cE(g,-.8,-.3,.9,.5,'rgba(255,255,255,.45)');for(const k of[-1.7,0,1.7])_cE(g,k,1.9-Math.abs(k)*.25,.22,.22,sh(p.t,.5),sh(p.t,-.5),.15)}
  if(p.ep){_cE(g,0,-.3,2.5,1.3,_cG(g,p.t,-2,-1,2,1,.15,-.3),_cO(p.t));_cL(g,p.ep,.45,[-2.2,.1,2.2,.1]);for(let i=-2;i<=2;i++)_cL(g,p.ep,.35,[i*.9,.5,i*.9,1.5]);_cE(g,0,-.5,.45,.35,p.ep,_cO(p.ep),.2)}};
 g.save();g.translate(x,y);g.rotate(r);
 if(!bend){body();top();hand()}
 else{_cE(g,0,E,1.85,1.85,c,_cO(c0),.7);
  g.save();g.translate(0,E);g.rotate(-bend);g.translate(0,-E);g.save();g.beginPath();g.rect(-6,E-.35,12,12);g.clip();body();g.restore();hand();g.restore();
  g.save();g.beginPath();g.rect(-6,-4,12,E+4.35);g.clip();body();g.restore();top()}
 g.restore();const L=hy-E;return[x-Math.sin(r)*E-Math.sin(r-bend)*L,y+Math.cos(r)*E+Math.cos(r-bend)*L]}

function _cCollar(g,p,y,bk){const c=p.col,t=p.t;if(p.o=='robe'||p.o=='armor'&&!c){if(p.o=='armor'){rr(g,13.4,y-1.4,5.2,2.4,1);_cF(g,_cG(g,p.t,13,0,19,0,.3,-.3),_cO(p.t),.5)}return}
 if(c=='stand'){const cc=p.o=='jacket'&&!p.open?sh(t,.1):t;if(!bk){_cP(g,[12.1,y-1.6,15.4,y+1.6,13.5,y+2.6,11.2,y+.6]);_cF(g,_cG(g,cc,11,y-2,15,y+2,.25,-.2),_cO(t),.5);_cP(g,[19.9,y-1.6,16.6,y+1.6,18.5,y+2.6,20.8,y+.6]);_cF(g,_cG(g,cc,17,y-2,21,y+2,.1,-.3),_cO(t),.5)}
  else{rr(g,11.4,y-2,9.2,2.8,1.3);_cF(g,_cG(g,cc,11,0,21,0,.2,-.25),_cO(t),.5)}}
 if(c=='high'){rr(g,12.9,y-2.8,6.2,3.6,1.1);_cF(g,_cG(g,t,12.9,0,19.1,0,.2,-.3),_cO(t),.55);if(p.tr)_cL(g,p.tr,.55,[13.2,y-2.3,18.8,y-2.3]);if(!bk){_cL(g,sh(t,-.5),.4,[16,y-2.6,16,y+.8]);if(p.bk&&p.o=='mantle'){_cE(g,16,y+.6,1,.8,_cG(g,p.bk,15,y,17,y+1.4,.4,-.3),_cO(p.bk),.4)}}}
 if(c=='lapel'&&!bk){_cP(g,[13.2,y-.4,15.3,y+5.4,14.3,y+6,11.8,y+.8]);_cF(g,_cG(g,t,11,y,16,y+6,.2,-.2),_cO(t),.45);_cP(g,[18.8,y-.4,16.7,y+5.4,17.7,y+6,20.2,y+.8]);_cF(g,_cG(g,t,16,y,21,y+6,.05,-.3),_cO(t),.45)}
 if(c=='lapel'&&bk){rr(g,11.8,y-1.4,8.4,2.2,1);_cF(g,sh(t,-.05),_cO(t),.45)}
 if(c=='round'&&!bk){_cQ(g,sh(t,-.45),.5,13.4,y-.2,16,y+2.2,18.6,y-.2)}}

function _cCapeFB(g,p,y,bk){_cCapeFB2(g,p,y,bk);if(!bk&&p.o=='mantle'){_cQ(g,'#c8d4e0',.4,12.4,y+2.2,16,y+4.2,19.6,y+2.2);_cE(g,12.4,y+2.2,.7,.7,_cG(g,'#d8e8f0',11.7,y+1.5,13.1,y+2.9,.4,-.3),'#4a5a6a',.35);_cE(g,19.6,y+2.2,.7,.7,_cG(g,'#d8e8f0',18.9,y+1.5,20.3,y+2.9,.4,-.3),'#4a5a6a',.35);_cP(g,[16,y+3.4,16.9,y+4.4,16,y+5.6,15.1,y+4.4]);_cF(g,_cG(g,p.a,15,y+3.4,17,y+5.6,.4,-.3),'#2a4a5a',.35)}}
function _cCapeFB2(g,p,y,bk){const c=p.cape,tr=p.tr||p.a;g.beginPath();g.moveTo(12.4,y-1.4);g.quadraticCurveTo(8.2,y-.6,8.4,y+4.2);g.quadraticCurveTo(8.6,y+6.4,10.4,y+6.2);g.quadraticCurveTo(16,y+(bk?8.4:7.4),21.6,y+6.2);g.quadraticCurveTo(23.4,y+6.4,23.6,y+4.2);g.quadraticCurveTo(23.8,y-.6,19.6,y-1.4);g.closePath();
 _cF(g,_cG(g,c,8,y-2,24,y+7,.18,-.3),_cO(c),.65);_cK(g,()=>{_cQ(g,tr,.75,8.4,y+5.4,16,y+(bk?8.2:7.2),23.6,y+5.4);_cQ(g,'rgba(0,0,0,.22)',.45,12,y+1,11.2,y+3.4,11.8,y+6.6);_cQ(g,'rgba(0,0,0,.22)',.45,20,y+1,20.8,y+3.4,20.2,y+6.6);_cE(g,11,y+.6,1.8,.8,'rgba(255,255,255,.12)')})}

function _cPackFrontBack(g,p,y){const c=p.bp;rr(g,8.6,y+.6,14.8,9,2.4);_cF(g,sh(c,-.25),_cO(c),.6);rr(g,8.2,y-1.8,15.6,2.8,1.4);_cF(g,_cG(g,'#8a4a3a',0,y-2,0,y+1,.2,-.3),_cO('#8a4a3a'),.55)}
function _cStraps(g,p,y){const c=sh(p.bp,-.3);for(const s of[-1,1]){const x=16+s*3.9;g.beginPath();g.moveTo(x-.75,y-.3);g.lineTo(x+.75,y-.3);g.lineTo(x+.6+s*.2,y+7.4);g.lineTo(x-.6+s*.2,y+7.4);g.closePath();_cF(g,_cG(g,c,x-1,0,x+1,0,.2,-.2),_cO(c),.45);rr(g,x-.85+s*.15,y+4.4,1.7,1,.25);_cF(g,'#c8ccd2','#4a4e58',.3)}}
function _cPackBack(g,p,y){const c=p.bp,ol=_cO(c);
 rr(g,8.6,y-1.7,14.8,2.9,1.4);_cF(g,_cG(g,'#8a4a3a',0,y-2,0,y+1.2,.2,-.3),_cO('#8a4a3a'),.55);_cL(g,'rgba(0,0,0,.3)',.35,[10.6,y-1.6,10.6,y+1.1]);_cL(g,'rgba(0,0,0,.3)',.35,[21.4,y-1.6,21.4,y+1.1]);
 rr(g,10,y+.6,12,10.8,2.6);_cF(g,_cG(g,c,10,y,22,y+11,.22,-.3),ol,.65);
 rr(g,10,y+.6,12,4.8,[2.6,2.6,1.6,1.6]);_cF(g,_cG(g,sh(c,.08),10,y,22,y+5,.25,-.15),ol,.55);_cQ(g,sh(c,.4),.4,11.4,y+1.4,16,y+.9,20.6,y+1.4);
 for(const x of[12.8,19.2]){g.fillStyle=sh(c,-.35);g.fillRect(x-.55,y+3.2,1.1,4.4);rr(g,x-.8,y+4.9,1.6,1.1,.25);_cF(g,'#c8ccd2','#4a4e58',.3)}
 rr(g,12.4,y+6.6,7.2,4,1.2);_cF(g,_cG(g,sh(c,-.1),12,y+6,20,y+11,.1,-.25),ol,.5);g.setLineDash([.5,.4]);_cQ(g,sh(c,.35),.3,13,y+7.3,16,y+7.1,19,y+7.3);g.setLineDash([]);
 _cE(g,16,y+8.6,.5,.5,sh(c,-.4))}

function _cScarfFB(g,p,y,st,bk){const c=p.sc;g.beginPath();g.moveTo(11.4,y-1.2);g.quadraticCurveTo(16,y-3,20.6,y-1.2);g.quadraticCurveTo(21.2,y+.6,20,y+1.6);g.quadraticCurveTo(16,y+2.8,12,y+1.6);g.quadraticCurveTo(10.8,y+.6,11.4,y-1.2);g.closePath();
 _cF(g,_cG(g,c,11,y-2,21,y+2,.25,-.3),_cO(c),.6);_cK(g,()=>{_cQ(g,sh(c,-.3),.4,12,y-.2,16,y+1,20,y-.2);_cQ(g,sh(c,.35),.4,12.6,y-1.4,16,y-2.2,19,y-1.4)});
 if(!bk){g.beginPath();g.moveTo(17.6,y+1);g.quadraticCurveTo(19.4,y+1,19.8,y+3.4);g.lineTo(20.2+st*.9,y+6.6-(st?.5:0));g.lineTo(19.5+st*.9,y+6.2-(st?.5:0));g.lineTo(19+st*.6,y+6.9-(st?.5:0));g.lineTo(18.4+st*.8,y+6.4-(st?.5:0));g.quadraticCurveTo(18.2,y+3.4,17.2,y+2.2);g.closePath();_cF(g,_cG(g,c,17,y,21,y+7,.2,-.3),_cO(c),.55);
  _cL(g,sh(c,-.3),.35,[18.4,y+2.6,19,y+5.6]);_cE(g,17.8,y+1.4,1.2,.95,_cG(g,c,16.6,y+.4,19,y+2.4,.3,-.2),_cO(c),.5)}}
function _cScarfTails(g,p,y,st,v){const c=p.sc;for(const s of[-1,1]){const x=16+s*1.4;g.beginPath();g.moveTo(x-.9,y+.6);g.lineTo(x+.9,y+.6);g.quadraticCurveTo(x+1.3+s*.6,y+4,x+1+s*(1.6+st*.5),y+7.6);g.lineTo(x-.4+s*(1.6+st*.5),y+7.2);g.quadraticCurveTo(x-.4+s*.4,y+4,x-.9,y+.6);g.closePath();_cF(g,_cG(g,c,x-2,y,x+2,y+8,.2,-.3),_cO(c),.5)}}

function _cHoodBack(g,p,by){const c=p.hat;_cE(g,16,10.6+by,9.6,9.8,sh(c,-.15),_cO(c))}

function _cProp(g,p,hx,hy,v){const side=v==2;
 if(p.pr=='cane'){const x=side?hx+1.2:hx;_cL(g,'#3a2414',1.1,[x,hy-.6,x+(side?.8:.2),37]);_cL(g,'#8a5a32',.6,[x,hy-.6,x+(side?.8:.2),36.8]);_cQ(g,'#8a5a32',.8,x-1.4,hy-1.6,x,hy-2.4,x,hy-.6)}
 if(p.pr=='rod'){const x=hx+(side?.6:0);const tx=x+(side?9:2.6),ty=side?5:2;_cL(g,'#2a1c12',.9,[x,hy+.8,tx,ty]);_cL(g,'#b08050',.45,[x,hy+.8,tx,ty]);_cL(g,'rgba(240,240,250,.6)',.25,[tx,ty,Math.min(31.5,tx+1.2),15]);_cE(g,x+.3,hy+.2,.9,.9,'#8a8a92','#3a3a42')}
 if(p.pr=='basket'){const x=hx+(side?1:0);rr(g,x-2.6,hy-.4,5.2,3.4,[.6,.6,1.6,1.6]);_cF(g,_cG(g,'#c8904a',x-3,0,x+3,0,.2,-.3),'#5a3a1a',.5);for(let i=-2;i<=2;i++)_cL(g,'#8a5a2a',.3,[x+i,hy,x+i*.85,hy+2.8]);_cQ(g,'#8a5a2a',.6,x-2.4,hy-.2,x,hy-3.4,x+2.4,hy-.2);_cE(g,x-1,hy-.6,1,.8,'#d84a3a','#6a1a1a');_cE(g,x+.9,hy-.6,.9,.7,'#8ad84a','#2a5a1a')}
 if(p.pr=='book'){const x=hx+(side?.4:-.2);rr(g,x-1.5,hy-2.6,3,3.8,.3);_cF(g,_cG(g,'#7a2a2a',x-2,0,x+2,0,.25,-.2),'#2a0e0e',.45);_cL(g,'#e8c860',.35,[x-.8,hy-1.6,x+.8,hy-1.6])}}

// ---- Seite (nach rechts gezeichnet, links gespiegelt) ----
function _cSide(g,p,st,by){const H=(p.len||28)+by,y=17.3+by,o=p.o;
 if(p.hs=='pony'||p.hs=='long'||p.hs=='twin'||p.hs=='braid')0;
 _cGrp(g,p,0,()=>{const farArm=_cArmS(g,p,15.1,y+1.7,-st*.75,1);
 _cLegS(g,p,15.3,28+by,-st*.52,1);
 if(p.bp)_cPackSide(g,p,y);
 if(p.sc)_cScarfSide(g,p,y,st);
 _cLegS(g,p,16.7,28+by,st*.52,0);
 _cTorsoS(g,p,y,H,st);
 if(p.cape)_cCapeS(g,p,y);
 const hand=_cArmS(g,p,16.3,y+1.7,st*.75,0);
 if(p.bp){g.beginPath();g.moveTo(13.4,y-.4);g.quadraticCurveTo(18.6,y+.4,18.6,y+7.2);g.lineTo(17.4,y+7.2);g.quadraticCurveTo(17.4,y+1.6,13,y+.8);g.closePath();_cF(g,sh(p.bp,-.3),_cO(p.bp),.45)}
 if(p.pr)_cProp(g,p,hand[0],hand[1],2)});
 _cGrp(g,p,1,()=>_cHead(g,p,2,by,st))}

function _cLegS(g,p,x,y0,a,dark){const pc=dark?sh(p.b,-.25):p.b,sc0=p.sh||'#3a3038',sc=dark?sh(sc0,-.2):sc0,sk=dark?sh(p.sk,-.2):p.sk,so=dark?sh(p.so||'#e6e0d6',-.25):(p.so||'#e6e0d6'),
  T=3.5,k=a>0?a*.3:-a*.62,ft=a>0?.1:a<0?-.28:0,ol=_cO(p.b);
 const th=()=>{rr(g,-1.9,-.3,3.8,T+1.5,[0,0,1.7,1.7])},cf=()=>{g.beginPath();g.moveTo(-1.85,-1);g.lineTo(1.75,-1);g.lineTo(1.6,3.5);g.lineTo(-1.6,3.5);g.closePath()};
 g.save();g.translate(x,y0);g.rotate(-a);
 g.lineWidth=1.4;g.strokeStyle=ol;g.fillStyle=ol;th();g.stroke();g.save();g.translate(0,T);g.rotate(k);if(p.sht){rr(g,-1.25,-.6,2.5,4,.8);g.strokeStyle=_cO(p.sk);g.lineWidth=1.1}else cf();g.stroke();g.restore();
 g.save();g.translate(0,T);g.rotate(k);
 if(p.sht){rr(g,-1.25,-.6,2.5,4,.8);g.fillStyle=_cG(g,sk,-1.3,0,1.3,0,.12,-.22);g.fill();rr(g,-1.4,1.6,2.8,1.5,.4);_cF(g,dark?'#c8c4be':'#f4f0ea',sh('#f4f0ea',-.5),.4);_cL(g,p.sa||sh(sc,.15),.3,[-1.3,2.1,1.3,2.1])}
 else{cf();g.fillStyle=_cG(g,pc,-2,0,2,0,.15,-.3);g.fill();cf();_cK(g,()=>{_cL(g,'rgba(255,255,255,.1)',.5,[.5,-1,.4,3.4]);g.fillStyle=sh(pc,-.2);g.fillRect(-2.2,2.6,4.4,1);_cL(g,sh(pc,.22),.22,[-2,2.6,2,2.6]);_cQ(g,sh(pc,-.3),.3,-1.6,.6,-.6,.9,-.2,.3)})}
 // Schuh
 g.translate(0,2.75);g.rotate(ft);
 g.beginPath();g.moveTo(-2,2.4);g.lineTo(-2.05,.9);g.quadraticCurveTo(-2,0,-1.2,0);g.lineTo(.9,0);g.quadraticCurveTo(1.5,.2,2,.9);g.quadraticCurveTo(3.7,1.1,3.75,2.1);g.quadraticCurveTo(3.75,2.85,2.9,2.85);g.lineTo(-1.4,2.85);g.quadraticCurveTo(-2,2.85,-2,2.4);g.closePath();
 _cF(g,_cG(g,sc,-2,0,3,2.8,.3,-.3),_cO(sc0));
 _cK(g,()=>{g.fillStyle=so;g.fillRect(-2.4,1.95,6.6,1.2);g.fillStyle=sh(so,-.45);g.fillRect(-2.4,1.83,6.6,.2);g.fillStyle=sh(so,-.25);g.fillRect(-2.4,1.95,1.5,1.2);
  _cE(g,3,1.75,1.25,.95,sh(sc,.2));_cQ(g,sh(sc,-.4),.26,1.85,1.9,2.2,.9,3.3,.95);
  g.fillStyle=sh(sc,-.2);g.fillRect(-2.4,.9,1.4,1);_cL(g,sh(sc,-.4),.25,[-1,.3,-1.05,1.9]);
  for(const q of[.35,.85,1.35])_cL(g,'rgba(255,255,255,.75)',.24,[.3+q*.75,q*.55+.05,1+q*.75,q*.45-.2]);
  _cE(g,2.7,1.35,.6,.25,'rgba(255,255,255,.45)');if(p.sa)_cQ(g,dark?sh(p.sa,-.25):p.sa,.5,-1.5,1.85,.3,.6,1.9,1.85);for(const q of[-1,.4,1.8,3])_cL(g,sh(so,-.3),.2,[q,2.3,q,2.9])});
 g.restore();
 // Oberschenkel zuletzt, damit das Knie sauber schliesst
 th();g.fillStyle=_cG(g,pc,-2,0,2,0,.15,-.3);g.fill();th();_cK(g,()=>{_cL(g,'rgba(255,255,255,.1)',.5,[.6,0,.5,T+1]);if(k>.05)_cQ(g,sh(pc,-.32),.32,-1.7,T-.3,-.7,T+.1,.2,T-.5);_cL(g,sh(pc,-.25),.22,[-.9,0,-1,T+1])});
 g.restore()}
function _cArmS(g,p,x,y,a,dark){if(dark&&(p.cape))return[x,y+8];
 return _cArm(g,p,x,y,-a,dark,0,1,.14+Math.abs(a)*.55,1)}

function _cTorsoS(g,p,y,H,st){const t=p.t,o=p.o,f=p.fl||0,base=o=='armor'||o=='vest'?p.in:t;
 rr(g,14.4,y-3,3.2,4.5,1);_cF(g,sh(p.sk,-.22),_cO(p.sk),.5);
 const body=()=>{g.beginPath();g.moveTo(13,y);g.quadraticCurveTo(11.4,y+.2,11.5,y+2.4);g.lineTo(11.8,y+9.4);g.lineTo(11.5-f,H);g.quadraticCurveTo(16,H+.5,20.5+f*.6,H);g.lineTo(20.3,y+9.4);g.quadraticCurveTo(21,y+4,20.3,y+1.4);g.quadraticCurveTo(19.7,y,17.8,y);g.closePath()};
 body();_cF(g,_cG(g,base,11,y,21,H,.2,-.3),_cO(base),.75);if(p.pt){body();_cK(g,()=>_cPt(g,p,base,y,H))}
 _cK(g,()=>{g.fillStyle='rgba(20,10,40,.16)';g.fillRect(9,y,4.2,30);_cE(g,16,y+.2,3.4,1.2,'rgba(20,10,30,.2)');
  if(o=='jacket'||o=='puffy'){g.fillStyle=sh(t,-.18);g.fillRect(9,H-1.3,14,1.4)}
  if(o=='jacket'){if(p.open){g.fillStyle=p.in;_cP(g,[19.4,y,22,y,22,H,19.8,H]);g.fill();_cL(g,p.t2||t,.8,[19.3,y+.4,19.7,H])}else{_cL(g,sh(t,-.45),.5,[19.9,y+.4,20.1,H])}if(p.t2&&!p.open){g.fillStyle=p.t2;g.fillRect(9,y+4.3,14,1.2)}}
  if(o=='puffy')for(const k of[3,6]){_cQ(g,sh(t,-.3),.5,11,y+k,16,y+k+.7,21,y+k);_cQ(g,sh(t,.3),.4,11,y+k-1.6,16,y+k-1,21,y+k-1.6)}
  if(o=='lab'){g.fillStyle=p.in;_cP(g,[19,y,22,y,22,y+9.4,19.8,y+9.4]);g.fill();_cL(g,_cO(t),.45,[18.8,y+.2,19.8,H]);rr(g,16.4,y+10.6,2.8,2.2,.4);_cF(g,sh(t,-.06),sh(t,-.35),.4);_cL(g,sh(t,-.3),.4,[12.2,y+11,12,H])}
  if(o=='apron'){const ap=p.ap||'#fff4dc';g.beginPath();g.moveTo(18,y+3);g.lineTo(21,y+3);g.lineTo(21.2+f*.6,H-1);g.lineTo(17.4,H-1);g.lineTo(17.2,y+8.6);g.closePath();_cF(g,_cG(g,ap,17,y,22,H,.15,-.18),sh(ap,-.45),.5);_cL(g,sh(ap,-.15),.8,[18.4,y+3.2,15.2,y-.2]);g.fillStyle=ap;g.fillRect(11,y+8.4,7,.9);_cE(g,11.6,y+9,1.1,.8,ap,sh(ap,-.45));_cL(g,ap,.8,[11.4,y+9.4,10.8,y+12.6])}
  if(o=='dress'){g.fillStyle=sh(p.a||t,-.05);g.fillRect(9,y+8.4,14,1.3);_cL(g,sh(t,-.3),.4,[14,y+12,13,H]);_cL(g,sh(t,-.3),.4,[18,y+12,18.6,H])}
  if(o=='mantle'){_cL(g,p.tr,.7,[20.2,y+5,20.6+f*.6,H]);_cQ(g,p.tr,.8,11.5-f,H-.5,16,H+.2,20.5+f*.6,H-.5);_cL(g,'rgba(0,0,0,.28)',.45,[14,y+10,13.2,H-1.4]);_cL(g,'rgba(0,0,0,.28)',.45,[17.4,y+10,17.8,H-1.4])}
  if(o=='robe'){_cQ(g,p.tr,.8,11.5-f,H-.5,16,H+.2,20.5+f*.6,H-.5);_cL(g,p.tr,.55,[17.6,y+.2,20.2,y+5]);_cL(g,'rgba(0,0,0,.28)',.45,[14,y+11,13,H-1.4]);_cL(g,'rgba(0,0,0,.28)',.45,[18,y+11,18.8,H-1.4])}
  if(o=='uniform'){_cL(g,p.tr,.55,[19.6,y+.3,20,H]);for(const yy of[y+2.2,y+4.6,y+7]){_cE(g,19,yy,.45,.45,p.tr,_cO(p.tr))}_cQ(g,p.tr,.7,11.5-f,H-.5,16,H+.2,20.5+f*.6,H-.5);_cL(g,sh(t,-.45),.4,[12.4,y+10.6,12,H])}
  if(o=='armor'){_cL(g,p.t,.8,[10,H-.5,22,H-.5]);for(let xx=13;xx<20.5;xx+=2)_cL(g,sh(p.in,-.35),.35,[xx,y+10.6,xx,H-1])}
  if(o=='shirt'&&p.t2){g.fillStyle=p.t2;g.fillRect(9,y+3.6,14,.9)}
  if(o=='cardigan'){g.fillStyle=p.in;_cP(g,[19.4,y,22,y,22,H,19.8,H]);g.fill();_cL(g,sh(t,-.5),.5,[19.4,y+.2,19.8,H]);rr(g,16.8,y+8.2,2.4,2.2,.4);_cF(g,sh(t,-.08),sh(t,-.4),.4)}
  if(o=='vest'){g.fillStyle=_cG(g,t,11,y,21,y+11,.15,-.25);_cP(g,[10,y,18.6,y,19.6,y+10.8,10,y+10.8]);g.fill();_cL(g,_cO(t),.45,[18.6,y,19.6,y+10.8]);rr(g,15.6,y+5.6,2.4,2,.3);_cF(g,sh(t,-.12),sh(t,-.45),.35)}
  _cDetS(g,p,y,H)});
 body();g.lineWidth=.75;g.strokeStyle=_cO(base);g.stroke();
 if(o=='armor'){g.beginPath();g.moveTo(12.4,y-.2);g.lineTo(18.6,y-.2);g.quadraticCurveTo(21.4,y+.6,21,y+4);g.quadraticCurveTo(20.6,y+8,18.4,y+8.8);g.lineTo(12.2,y+8.8);g.quadraticCurveTo(11.2,y+4,12.4,y-.2);g.closePath();_cF(g,_cG(g,p.t,11,y,21,y+9,.35,-.35),_cO(p.t),.6);_cE(g,17.6,y+2.2,1.4,.7,'rgba(255,255,255,.45)',0,-.3);_cQ(g,sh(p.t,-.35),.45,13,y+5,17,y+6.4,20.4,y+5)}
 if(o=='high'||p.col=='high'){rr(g,13.6,y-2.8,5.2,3.6,1.1);_cF(g,_cG(g,t,13,0,19,0,.2,-.3),_cO(t),.55);if(p.tr)_cL(g,p.tr,.55,[13.9,y-2.3,18.5,y-2.3])}
 else if(p.col=='stand'){_cP(g,[13.2,y-1.8,18.6,y-1.4,19.4,y+1.2,17.6,y+1.4,13,y+.6]);_cF(g,_cG(g,p.o=='jacket'&&!p.open?sh(t,.1):t,13,y-2,19,y+1,.2,-.25),_cO(t),.5)}
 else if(p.col=='lapel'){_cP(g,[17.4,y-.4,19.8,y+.4,19.6,y+5.6,18.6,y+5]);_cF(g,sh(t,-.05),_cO(t),.45)}
 else if(o=='armor'){rr(g,13.6,y-1.4,5,2.4,1);_cF(g,_cG(g,p.t,13,0,19,0,.3,-.3),_cO(p.t),.5)}
 const blt=o=='jacket'||o=='shirt'||o=='vest'||o=='puffy'?H-.7:o=='uniform'||o=='armor'?y+9.2:o=='robe'?y+9:-1;
 if(blt>0){if(o=='robe'){_cQ(g,p.bl,1,11.8,blt+.3,16,blt+.9,20.4,blt+.3);_cE(g,19.4,blt+.8,.7,.55,p.bl,_cO(p.bl));_cL(g,p.bl,.6,[19.3,blt+1.2,19.6+st*.3,blt+5])}
  else{rr(g,11.6,blt,9,1.7,.5);_cF(g,_cG(g,p.bl||'#3a2a20',0,blt,0,blt+1.7,.2,-.3),_cO(p.bl||'#3a2a20'),.5);rr(g,19.2,blt+.05,1.4,1.6,.3);_cF(g,sh(p.bl||'#3a2a20',.1),p.bk||'#d8c070',.5);
   if(p.cap){_cE(g,13.2,blt+1.2,1.2,1.2,'#5ae0e8',_cO('#5a8a9a'));g.save();g.beginPath();g.rect(11,blt-1,5,2.2);g.clip();_cE(g,13.2,blt+1.2,1.2,1.2,'#dfe4ea');g.restore();_cL(g,'#3a4450',.4,[12,blt+1.2,14.4,blt+1.2])}}}
 if(p.ep){_cE(g,16.2,y+.9,2.4,1.2,_cG(g,t,14,y,18,y+2,.15,-.3),_cO(t));_cL(g,p.ep,.45,[14.1,y+1.3,18.3,y+1.3])}}

function _cPackSide(g,p,y){const c=p.bp,ol=_cO(c);_cE(g,10.4,y-.2,2.6,1.6,_cG(g,'#8a4a3a',8,y-2,13,y+1,.25,-.3),_cO('#8a4a3a'));_cE(g,10.4,y-.2,1.1,.8,0,'rgba(0,0,0,.35)');
 rr(g,7.8,y+.8,5.4,10.4,2);_cF(g,_cG(g,c,8,y,13,y+11,.2,-.3),ol,.65);rr(g,7.8,y+.8,5.4,4.4,[2,2,1,1]);_cF(g,_cG(g,sh(c,.08),8,y,13,y+5,.25,-.15),ol,.5);
 rr(g,6.9,y+5.8,2.6,4.2,1);_cF(g,_cG(g,sh(c,-.1),7,y+6,10,y+10,.15,-.25),ol,.5);g.fillStyle=sh(c,-.35);g.fillRect(9.2,y+3,.9,3.6);rr(g,9,y+4.4,1.3,.9,.2);_cF(g,'#c8ccd2','#4a4e58',.3)}
function _cScarfSide(g,p,y,st){const c=p.sc,w=st*.9-(st?1.1:0);g.beginPath();g.moveTo(14.4,y-1);g.quadraticCurveTo(11,y-.6,9.4,y+1+w*.4);g.quadraticCurveTo(7.6,y+2.6-w,5.8,y+2.4+w);g.lineTo(6.2,y+3.6+w);g.lineTo(5.4,y+4.4+w);g.quadraticCurveTo(8.6,y+4.2-w*.5,10.4,y+2.8);g.quadraticCurveTo(12.4,y+1.6,14.6,y+1.4);g.closePath();_cF(g,_cG(g,c,6,y,15,y+4,.15,-.3),_cO(c),.55);
 _cQ(g,sh(c,-.3),.35,13,y+.4,10,y+1.6,7,y+3.2+w*.6);
 g.beginPath();g.moveTo(13.4,y-1.6);g.quadraticCurveTo(17,y-2.8,19.6,y-1.4);g.quadraticCurveTo(20.4,y+.2,19.4,y+1.4);g.quadraticCurveTo(16,y+2.4,13.2,y+1.4);g.quadraticCurveTo(12.4,y,13.4,y-1.6);g.closePath();_cF(g,_cG(g,c,13,y-2,20,y+2,.25,-.3),_cO(c),.6);_cQ(g,sh(c,-.3),.4,13.6,y-.2,16.4,y+1,19.4,y);_cQ(g,sh(c,.35),.4,14,y-1.4,16.6,y-2.2,19,y-1.2)}
function _cCapeS(g,p,y){const c=p.cape,tr=p.tr||p.a;g.beginPath();g.moveTo(13,y-1.4);g.quadraticCurveTo(10,y-.4,10.2,y+4.6);g.quadraticCurveTo(10.4,y+6.8,12.4,y+6.6);g.quadraticCurveTo(17,y+7.6,20.6,y+6.2);g.quadraticCurveTo(21.8,y+4,21,y+1);g.quadraticCurveTo(19.6,y-1.4,17,y-1.6);g.closePath();
 _cF(g,_cG(g,c,10,y-2,22,y+7,.18,-.3),_cO(c),.65);_cK(g,()=>{_cQ(g,tr,.75,10.2,y+5.8,16,y+7.4,21.4,y+5.4);_cQ(g,'rgba(0,0,0,.22)',.45,14,y+1,13.2,y+3.4,14,y+6.6);_cE(g,12.6,y+.6,1.8,.8,'rgba(255,255,255,.12)')})}

// ---- Kopf ----
function _cLum(c){const n=parseInt(c.slice(1,7),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255}
function _cBc(p){const l=_cLum(p.hc);return sh(p.hc,l>.6?-.5:l<.25?-.05:-.18)}
function _cBrow(g,c,x0,y0,x1,y1,t){const mx=(x0+x1)/2,my=(y0+y1)/2-.42;g.beginPath();g.moveTo(x0,y0-t);g.quadraticCurveTo(mx,my-t*1.15,x1,y1);g.quadraticCurveTo(mx,my+t*.55,x0,y0+t);g.closePath();g.fillStyle=c;g.fill();g.lineWidth=.18;g.strokeStyle=c;g.stroke()}
function _cHead(g,p,v,by,st){g.save();g.translate(0,by);const sk=p.sk,ol=_cO(sk),hood=p.ht=='hood',wr='rgba(120,60,50,.42)',bc=_cBc(p),ey=p.ey,lip=p.f?'#a8404c':'#6a2a2a';
 if(v==2){if(!hood&&!p.ht||p.ht!='helmet')_cHair(g,p,2,'back',st,0);
  if(hood){g.beginPath();g.moveTo(17.8,3.6);g.bezierCurveTo(10,1.8,5.6,5.6,6.4,12.4);g.quadraticCurveTo(6.6,17.8,9,20);g.lineTo(16.8,19.4);g.quadraticCurveTo(14.6,14,17.8,3.6);g.closePath();_cF(g,sh(p.hat,-.18),_cO(p.hat),.65)}
  g.beginPath();g.moveTo(15,3.4);g.bezierCurveTo(19.6,3.4,22.1,6,22.2,10.2);g.quadraticCurveTo(22.4,11.4,23.5,12.9);g.quadraticCurveTo(23.6,13.6,22.6,13.7);g.quadraticCurveTo(22.9,14.6,22.5,15.1);g.quadraticCurveTo(22.9,15.6,22.3,16.3);g.quadraticCurveTo(21.6,17.6,19.6,17.8);g.quadraticCurveTo(18.4,17.9,17,17.7);g.quadraticCurveTo(9,16.8,8.2,10.8);g.bezierCurveTo(8.2,6,11.2,3.4,15,3.4);g.closePath();
  const fq=g.createRadialGradient(18,8,1,16,11,10);fq.addColorStop(0,sh(sk,.14));fq.addColorStop(.6,sk);fq.addColorStop(1,sh(sk,-.14));_cF(g,fq,ol,.7);
  _cK(g,()=>{_cE(g,15.6,18,6,2,'rgba(120,50,40,.15)');_cE(g,10.6,12.6,3,6,'rgba(120,50,40,.08)');_cE(g,22.9,12.9,.35,.25,'rgba(255,255,255,.55)');_cE(g,17.2,8,2.4,1.2,'rgba(255,240,230,.18)');_cE(g,19.2,13.9,1.5,1,'rgba(255,240,230,.14)');
   if(p.bl2){_cE(g,19.4,14.6,1.5,.8,'rgba(240,110,100,.28)');for(const k of[-.6,0,.6])_cL(g,'rgba(220,80,80,.4)',.2,[19.4+k-.2,14.95,19.4+k+.2,14.25])}
   if(p.frk)for(const[fx,fy]of[[18.4,14.1],[19.3,14.6],[20.2,14],[21.2,13.6],[21.6,14.3]])_cE(g,fx,fy,.2,.18,'rgba(150,80,50,.55)');
   if(p.stb){_cE(g,19.4,15.8,3.4,2.2,'rgba(60,60,80,.13)');for(let i=0;i<18;i++)_cE(g,16.6+hsh(i,1,4)*5.4,14.6+hsh(i,2,6)*2.9,.11,.11,'rgba(40,40,60,.4)')}
   if(p.old){_cL(g,wr,.24,[18.3,11.9,17.5,11.5]);_cL(g,wr,.24,[18.3,12.7,17.5,13]);_cQ(g,wr,.26,21.5,13.9,20.8,14.7,21,15.7);_cQ(g,wr,.24,19.6,14.3,20.4,14.7,21.2,14.3);_cL(g,wr,.22,[18.6,7.4,21,7.6])}});
  if(!hood&&p.ht!='helmet'){_cE(g,13.5,13,1.2,1.68,_cG(g,sk,12,11,15,14,.1,-.15),ol,.55);_cQ(g,sh(sk,-.42),.4,14.1,11.9,12.5,12.5,13.5,13.5);_cQ(g,sh(sk,-.3),.3,13.5,13.5,14.2,13.8,13.5,14.3);
   if(p.er){_cE(g,13.4,15,.55,.6,_cG(g,p.er,12.8,14.4,14,15.6,.5,-.3),_cO(p.er),.25);_cE(g,13.2,14.8,.16,.16,'#fff')}}
  _cEyeS(g,p,20.3,12.3);
  if(ey=='sharp')_cBrow(g,bc,21.7,10,19,9.3,.4);else if(ey=='tired')_cBrow(g,bc,21.6,9.5,19,10,.38);else _cBrow(g,bc,21.7,ey=='cool'?9.8:9.45,19,9.6,p.f?.32:.42);
  _cQ(g,sh(sk,-.4),.35,22.95,13.45,22.4,13.65,22.15,13.2);
  const mo=p.mo;if(mo=='grin'){g.beginPath();g.moveTo(20.5,15);g.quadraticCurveTo(21.8,15.4,22.3,14.85);g.quadraticCurveTo(21.9,16.4,20.7,15.7);g.closePath();_cF(g,'#7a2a2a','#5a1a1a',.25);_cK(g,()=>{g.fillStyle='#fff';g.fillRect(20.4,14.8,2,.6)})}
  else{_cQ(g,lip,.45,20.5,15.3,21.5,mo=='smile'||mo=='smirk'?15.6:15.3,22.25,15.1);if(mo=='smile'||mo=='smirk')_cL(g,sh(sk,-.3),.25,[20.4,15,20.3,15.5])}
  _cQ(g,'rgba(150,70,60,.25)',.3,20.9,16.1,21.5,16.3,22,16);
  if(p.ms){g.beginPath();g.moveTo(22.4,14.2);g.quadraticCurveTo(21,14.3,20.2,15.4);g.quadraticCurveTo(21.6,15,22.6,14.8);g.closePath();_cF(g,p.hc,_cO(p.hc),.4)}
  if(p.bd){g.beginPath();g.moveTo(15,15.6);g.quadraticCurveTo(16.6,18.8,20.6,18.2);g.quadraticCurveTo(22.4,17.2,22.4,15.2);g.quadraticCurveTo(21,16.4,19.4,15.6);g.quadraticCurveTo(17,15.2,16.8,13.8);g.closePath();_cF(g,_cG(g,p.hc,15,14,22,19,.15,-.25),_cO(p.hc),.5);_cK(g,()=>{for(let k=0;k<7;k++)_cL(g,sh(p.hc,k%2?.25:-.3),.22,[16+k*.95,15.4,16.4+k*.85,18.6])})}
  if(p.sca)_cL(g,'rgba(180,80,70,.75)',.32,[21.2,8.6,20.9,10.4]);if(p.mk)_cE(g,20.3,16,.22,.22,'#3a2420');
  if(p.gl){g.lineWidth=.5;g.strokeStyle=p.gl;g.beginPath();g.ellipse(20.6,12.4,1.6,1.7,0,0,7);g.stroke();g.fillStyle='rgba(200,230,255,.15)';g.fill();_cL(g,p.gl,.45,[19,12,15.4,11.6]);_cQ(g,p.gl,.4,15.4,11.6,14.6,11.7,14.3,12.4);_cL(g,'rgba(255,255,255,.7)',.3,[19.9,11.4,20.6,10.9]);_cL(g,'rgba(255,255,255,.4)',.22,[20.4,11.9,21,11.4])}
  _cHair(g,p,2,'front',st,0);_cHat(g,p,2);if(p.ci&&!p.ht){_cQ(g,sh(p.ci,-.3),.75,9.4,8.4,16,6.6,22.3,8.9);_cQ(g,sh(p.ci,.35),.3,9.4,8.2,16,6.4,22.3,8.7);_cP(g,[22.1,7.5,23,8.7,22.1,9.9,21.3,8.7]);_cF(g,_cG(g,p.ci,21,7.5,23,10,.6,-.2),_cO(p.ci),.25)}
  g.restore();return}
 // Front / Ruecken
 for(const s of[-1,1]){_cE(g,16+s*7.5,12.6,1.25,1.8,_cG(g,sk,7,11,25,14,s<0?.15:.05,s<0?-.15:-.25),ol,.55);if(v==0){_cQ(g,sh(sk,-.38),.35,16+s*7.9,11.5,16+s*6.9,12.5,16+s*7.7,13.5);_cL(g,sh(sk,-.25),.25,[16+s*7.7,13.5,16+s*7.3,13.9])}
  if(p.er&&p.ht!='hood'){_cE(g,16+s*7.7,14.7,.55,.6,_cG(g,p.er,16+s*7.7-.6,14.1,16+s*7.7+.6,15.3,.5,-.3),_cO(p.er),.25);if(v==0)_cE(g,16+s*7.7-.18,14.5,.16,.16,'#fff')}}
 g.beginPath();g.moveTo(8.6,10.8);g.bezierCurveTo(8.6,15.2,12.2,17.9,16,18);g.bezierCurveTo(19.8,17.9,23.4,15.2,23.4,10.8);g.bezierCurveTo(23.4,4.6,19.6,3.2,16,3.2);g.bezierCurveTo(12.4,3.2,8.6,4.6,8.6,10.8);g.closePath();
 const fq=g.createRadialGradient(13,8,1,16,11,10.5);fq.addColorStop(0,sh(sk,.16));fq.addColorStop(.6,sk);fq.addColorStop(1,sh(sk,-.16));_cF(g,fq,ol,.7);
 if(v==0){_cK(g,()=>{_cE(g,21.6,13.6,2.2,5,'rgba(120,50,40,.1)');const q=g.createLinearGradient(0,15,0,18.2);q.addColorStop(0,'rgba(150,70,50,0)');q.addColorStop(1,'rgba(150,70,50,.2)');g.fillStyle=q;g.fillRect(8,15,16,4);_cE(g,16,17.1,1.5,.5,'rgba(255,245,235,.16)');
   for(const s of[-1,1])_cE(g,16+s*4.6,14.2,1.7,1.1,'rgba(255,240,230,.12)');
   if(p.bl2)for(const s of[-1,1]){const bx=16+s*4.8;_cE(g,bx,14.6,1.55,.85,'rgba(240,110,100,.28)');for(const k of[-.6,0,.6])_cL(g,'rgba(220,80,80,.4)',.2,[bx+k-.2,14.95,bx+k+.2,14.25])}
   if(p.frk)for(const[fx,fy]of[[-4.9,14.2],[-4,14.7],[-3.1,14.1],[3.1,14.1],[4,14.7],[4.9,14.2],[-.9,13.7],[.9,13.7]])_cE(g,16+fx,fy,.2,.18,'rgba(150,80,50,.55)');
   if(p.stb){_cE(g,16,16.6,5.6,2.2,'rgba(60,60,80,.13)');for(let i=0;i<30;i++){const a=hsh(i,3,7)*3.14,r=hsh(i,5,9);_cE(g,16+Math.cos(a)*(1.6+r*3.6),15+Math.sin(a)*(.5+r*2.2),.11,.11,'rgba(40,40,60,.4)')}}
   if(p.old)for(const s of[-1,1]){_cL(g,wr,.24,[16+s*5.7,12.1,16+s*6.5,11.7]);_cL(g,wr,.24,[16+s*5.7,12.8,16+s*6.5,13.1]);_cQ(g,wr,.26,16+s*1.7,14.3,16+s*2.6,15.2,16+s*2.3,16.2);_cQ(g,wr,.24,16+s*2,14.5,16+s*3.3,14.9,16+s*4.5,14.3)}});
  _cEyeF(g,p,12.7,12.4,-1);_cEyeF(g,p,19.3,12.4,1);
  let b1=9.35,b2=9.45;if(ey=='sharp'){b1=10.1;b2=9.1}else if(ey=='tired'){b1=9.3;b2=9.9}else if(ey=='cool'){b1=9.8;b2=9.3}else if(ey=='calm'){b1=9.5;b2=9.4}if((p.sz||1)<.95){b1-=.4;b2-=.25}
  const bt=p.f?.32:(p.sz||1)<.95?.34:.44;_cBrow(g,bc,14.4,b1,11,b2+.2,bt);_cBrow(g,bc,17.6,b1,21,b2+.2,bt);
  if(p.old)for(const k of[0,1])_cQ(g,wr,.22,13.4,8.2-k*.9,16,7.9-k*.9,18.6,8.2-k*.9);
  // Nase
  _cQ(g,'rgba(150,75,55,.3)',.3,16.55,13,16.9,14,16.75,14.5);_cQ(g,sh(sk,-.42),.36,15.65,14.55,16.2,14.95,16.8,14.55);_cE(g,15.95,13.9,.3,.42,'rgba(255,255,255,.38)');
  const mo=p.mo;if(mo=='grin'){g.beginPath();g.moveTo(14.5,15.5);g.quadraticCurveTo(16,15.9,17.5,15.5);g.quadraticCurveTo(16,17.5,14.5,15.5);g.closePath();_cF(g,'#7a2a2a','#5a1a1a',.35);g.save();g.clip();g.fillStyle='#fff';g.fillRect(14.5,15.4,3,.55);_cE(g,16,17,.9,.5,'#e06a6a');g.restore();_cL(g,sh(sk,-.3),.24,[14.3,15.2,14.5,15.6]);_cL(g,sh(sk,-.3),.24,[17.7,15.2,17.5,15.6])}
  else if(mo=='smirk'){_cQ(g,lip,.5,15,15.9,16.4,16,17.3,15.4);_cL(g,sh(sk,-.3),.24,[17.3,15.1,17.5,15.5])}else if(mo=='smile'){_cQ(g,lip,.5,14.9,15.6,16,16.35,17.1,15.6);_cL(g,sh(sk,-.3),.22,[14.7,15.4,14.9,15.7]);_cL(g,sh(sk,-.3),.22,[17.3,15.4,17.1,15.7])}else _cL(g,p.f?lip:'#6a3434',.45,[15.3,15.9,16.7,15.8]);
  if(!p.bd)_cQ(g,'rgba(150,70,60,.26)',.3,15.4,16.75,16,16.95,16.6,16.75);
  if(p.ms){for(const s of[-1,1]){g.beginPath();g.moveTo(16,14.8);g.quadraticCurveTo(16+s*1.8,14.6,16+s*2.6,15.8);g.quadraticCurveTo(16+s*1.4,15.4,16,15.4);g.closePath();_cF(g,_cG(g,p.hc,13,14.5,19,16,.2,-.2),_cO(p.hc),.4)}}
  if(p.bd){g.beginPath();g.moveTo(10,13.6);g.quadraticCurveTo(10.4,18.4,16,19);g.quadraticCurveTo(21.6,18.4,22,13.6);g.quadraticCurveTo(20.6,15.6,18.4,15.2);g.quadraticCurveTo(16,14.4,13.6,15.2);g.quadraticCurveTo(11.4,15.6,10,13.6);g.closePath();_cF(g,_cG(g,p.hc,10,13,22,19,.15,-.25),_cO(p.hc),.5);
   _cK(g,()=>{for(let k=0;k<11;k++){const x=10.8+k*1.04;_cQ(g,sh(p.hc,k%2?.25:-.3),.22,x,14.6,x+(x-16)*.05,17,16+(x-16)*.8,19)}});_cL(g,'#6a3434',.45,[15.3,16.1,16.7,16])}
  if(p.sca){_cL(g,'rgba(180,80,70,.75)',.32,[20.9,8.6,20.3,10.6]);_cL(g,'rgba(180,80,70,.6)',.3,[20,14.4,19.7,15.4]);_cL(g,'rgba(180,80,70,.5)',.2,[20.3,9.3,20.9,9.5])}
  if(p.mk)_cE(g,19.3,15.7,.22,.22,'#3a2420');
  if(p.pl){g.save();g.translate(11.3,15.3);g.rotate(-.45);rr(g,-1.15,-.48,2.3,.96,.35);_cF(g,'#f0d2ac','#9a6a48',.2);g.fillStyle='#f8e6cc';g.fillRect(-.45,-.48,.9,.96);for(const k of[-.85,.85])_cE(g,k,0,.1,.1,'#b08a66');g.restore()}
  if(p.gl){g.lineWidth=.5;g.strokeStyle=p.gl;for(const x of[12.7,19.3]){g.beginPath();g.ellipse(x,12.5,2.05,1.85,0,0,7);g.fillStyle='rgba(200,230,255,.14)';g.fill();g.stroke();_cL(g,'rgba(255,255,255,.75)',.3,[x-1.1,11.7,x-.4,11.1]);_cL(g,'rgba(255,255,255,.4)',.22,[x-.6,12.1,x+.1,11.4])}_cQ(g,p.gl,.45,14.75,12.2,16,11.6,17.25,12.2);_cL(g,p.gl,.45,[10.65,12.2,8.6,11.8]);_cL(g,p.gl,.45,[21.35,12.2,23.4,11.8])}}
 _cHair(g,p,v,'front',st,0);_cHat(g,p,v);
 if(p.ci&&!p.ht){if(v==0){_cQ(g,sh(p.ci,-.3),.75,8.6,9.6,16,6.2,23.4,9.6);_cQ(g,sh(p.ci,.35),.3,8.6,9.4,16,6,23.4,9.4);_cP(g,[16,6.5,17,7.9,16,9.4,15,7.9]);_cF(g,_cG(g,p.ci,15,6.5,17,9.4,.6,-.2),_cO(p.ci),.25);_cE(g,15.7,7.5,.22,.3,'#fff')}else _cQ(g,sh(p.ci,-.2),.7,7.6,10.4,16,8.2,24.4,10.4)}
 g.restore()}

function _cEyeF(g,p,x,y,s){const ey=p.ey||'std',ec=p.ec||'#4a3a2a',sk=p.sk;let rx=1.32,ry=1.78,k=.95,ki=.95,ko=.95;
 if(ey=='sharp'){ry=1.55;ki=.45;ko=1.05}else if(ey=='calm'){ki=ko=.25}else if(ey=='tired'){ki=.3;ko=.4}else if(ey=='cool'){ki=.7;ko=.95;ry=1.7}else if(ey=='soft'){ry=1.65}else if(ey=='bold'){ry=1.85}
 const cx=x-s*.08,q=g.createLinearGradient(0,y-ry,0,y+ry);q.addColorStop(0,sh(ec,-.62));q.addColorStop(.5,ec);q.addColorStop(1,sh(ec,.45));
 g.save();g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.clip();g.fillStyle='#fbf7f2';g.fillRect(x-2,y-3,4,6);g.fillStyle='rgba(70,60,120,.2)';g.fillRect(x-2,y-ry,4,ry*.62);
 _cE(g,cx,y+.15,rx*.82,ry*.87,q,sh(ec,-.66),.2);for(let i=0;i<7;i++){const a=.5+i*.36;_cL(g,sh(ec,.5),.1,[cx+Math.cos(a)*rx*.34,y+.3+Math.sin(a)*ry*.4,cx+Math.cos(a)*rx*.7,y+.2+Math.sin(a)*ry*.76])}
 _cE(g,cx,y+ry*.52,rx*.5,ry*.2,sh(ec,.6));_cE(g,cx,y+.3,.46,.68,'#120e18');g.restore();
 const ix=x+s*rx,ox=x-s*rx*1.1,ox2=x-s*rx*1.55,iy=y-ry*ki,oy=y-ry*ko,ty=Math.min(iy,oy)-.5;
 g.fillStyle=sk;g.beginPath();g.moveTo(ix+s*.3,iy+.2);g.quadraticCurveTo(x,ty,ox,oy);g.lineTo(ox-s*.3,y-ry-1.2);g.lineTo(ix+s*.4,y-ry-1.2);g.closePath();g.fill();
 g.strokeStyle='#1a1420';g.lineWidth=.85;g.beginPath();g.moveTo(ix+s*.1,iy+.25);g.quadraticCurveTo(x,ty,ox,oy);g.lineTo(ox2,oy-(ey=='sharp'?.7:.35));g.stroke();
 if(p.f){_cL(g,'#1a1420',.3,[ox+s*.25,oy-.1,ox2+s*.1,oy-.95]);_cL(g,'#1a1420',.26,[ox+s*.8,(oy+ty)/2-.05,ox+s*.55,(oy+ty)/2-.75])}
 _cQ(g,ey=='calm'||ey=='tired'?'rgba(60,40,50,.4)':'rgba(120,60,60,.3)',.26,ix,iy-.75,x,ty-.8,ox,oy-.7);
 _cE(g,cx-.42,Math.max(y-.5,iy+.45),.38,.42,'rgba(255,255,255,.96)');_cE(g,cx+.42,y+.88,.18,.18,'rgba(255,255,255,.8)');
 _cQ(g,'rgba(90,40,40,.45)',.35,x+s*.4,y+ry*.95,x-s*.3,y+ry*1.02,ox+s*.1,y+ry*.55);
 if(ey=='tired'||p.old)_cQ(g,'rgba(90,70,90,.4)',.3,x+s*.8,y+ry+.5,x,y+ry+.9,x-s*1,y+ry+.4)}
function _cEyeS(g,p,x,y){const ey=p.ey||'std',ec=p.ec||'#4a3a2a';let ry=1.85,k=.95;if(ey=='sharp'){ry=1.6;k=.8}else if(ey=='calm')k=.25;else if(ey=='tired')k=.35;
 g.save();g.beginPath();g.ellipse(x,y,1.05,ry,0,0,7);g.clip();g.fillStyle='#fbf7f2';g.fill();g.fillStyle='rgba(70,60,120,.2)';g.fillRect(x-2,y-ry,4,ry*.62);const q=g.createLinearGradient(0,y-ry,0,y+ry);q.addColorStop(0,sh(ec,-.62));q.addColorStop(.55,ec);q.addColorStop(1,sh(ec,.4));_cE(g,x+.3,y+.15,.85,ry*.87,q,sh(ec,-.66),.2);_cE(g,x+.35,y+ry*.52,.5,ry*.2,sh(ec,.6));_cE(g,x+.42,y+.3,.38,.64,'#120e18');
 g.fillStyle=p.sk;g.fillRect(x-2,y-ry-1,4,ry*(1-k)*2+1);g.restore();
 const ly=y-ry*k;_cL(g,'#1a1420',.85,[x+.95,ly+.2,x-.6,ly-.05,x-1.1,ly-(ey=='sharp'?.8:.45)]);if(p.f){_cL(g,'#1a1420',.28,[x-.7,ly-.1,x-1.5,ly-.95]);_cL(g,'#1a1420',.26,[x+.9,ly+.15,x+1.5,ly-.4])}
 _cQ(g,'rgba(120,60,60,.3)',.25,x+.9,ly-.6,x,ly-1,x-.9,ly-.8);_cE(g,x+.05,Math.max(y-.45,ly+.45),.32,.38,'rgba(255,255,255,.96)');_cE(g,x+.62,y+.85,.15,.15,'rgba(255,255,255,.8)');
 _cL(g,'rgba(90,40,40,.45)',.3,[x+.6,y+ry*.95,x-.4,y+ry*.8]);if(ey=='tired'||p.old)_cQ(g,'rgba(90,70,90,.4)',.28,x+.8,y+ry+.45,x,y+ry+.8,x-.8,y+ry+.3)}

// ---- Haare ----
const _CH={
 spiky:{f:[24.2,14.6,23.3,11,22.5,12,21.4,8.4,19.9,10.8,18.4,7.6,16.8,10.4,15.2,7.2,13.6,10.2,12.2,7.8,10.8,11.4,9.8,9.4,8.6,12.4,7.8,14.6],
  s:[7.6,15.4,9.6,14.8,10.2,16.6,12,14.8,12.8,12,14.6,10.2,16.6,10.4,16.9,14,18,10.2,19.2,10.8,19.8,8.6,21,10.4,21.7,8.4,23.2,9.4,22.6,7.4],
  b:[24.3,13,24,15.6,22.4,15,21,16.9,19.4,15.4,17.8,17.2,16,15.6,14.2,17.2,12.6,15.4,11,16.9,9.6,15,8,15.6,7.7,13],
  tf:[[8.6,6.4,5.4,4.4,9.6,3.6],[11,3.4,10.4,.4,13.8,2.2],[14.6,2.2,16.8,.3,18.4,2.2],[19,2.4,22.6,1,21.8,4],[22.6,5,26.4,4.4,24,8.2],[23.6,8,26.4,9.6,24,11.2],[7.8,8.2,5.2,9.6,8,11.4]],
  ts:[[9.4,3.6,6.4,1.4,12,2.2],[7.4,6.4,3.8,5.8,7.4,9.4],[7.2,10,4.4,11.8,7.8,13],[13.4,2.2,15.4,.2,18,1.8],[17.6,2,21.4,1.2,20.6,4]]},
 short:{f:[24,13,23.4,9.6,22.2,10.2,21,7.8,19,9,17.2,7.2,15,8.6,13,7.4,11.4,9.2,9.6,8.4,8.6,10.6,8,13],
  s:[8.2,15.2,10.2,16,11.8,15,12.8,12.2,14.6,10.3,16.6,10.4,16.9,13.8,17.9,10,19.4,9.6,20.2,10.9,21,9,21.9,9.8,22.7,8.4],
  b:[24.2,13,23.6,15.4,21.4,15.8,18.8,16.6,16,15.9,13.2,16.6,10.6,15.8,8.4,15.4,7.8,13]},
 pony:{f:[24.3,15.8,23.4,10.6,22,8.4,20.6,10.6,19,7.8,17.2,9.8,15.6,7.6,13.6,9.8,12.2,8.2,10,10.6,8.6,13.2,7.7,15.8],
  s:[8.6,14.2,10.6,15,12.2,14.4,12.8,12,14.6,10.2,16.6,10.4,17,15.6,18,10.2,19.6,9.2,20.4,10.6,21.2,8.6,22.2,9.6,22.8,7.8],
  b:[24.2,13,23.4,15.4,16,16.2,8.6,15.4,7.8,13]},
 bun:{f:[24,12.8,23.4,9.2,21.4,6.8,18.6,6,16,6.6,13.2,5.8,10.4,6.8,8.6,9.2,8,12.8],sm:1,
  s:[8.4,14.6,10.6,15.4,12.4,14.2,13,12,14.6,10,16.6,10.2,16.8,13.2,18,9.8,20,8.4,22.6,8.4],
  b:[24.2,13,23.4,15.2,16,16.2,8.6,15.2,7.8,13]},
 long:{f:[24.8,24.4,24,25.6,23,24.4,22.4,19,23.2,13.4,22.8,9.4,20.4,6.6,16.3,5.2,15.7,5.2,11.6,6.6,9.2,9.4,8.8,13.4,9.6,19,9,24.4,8,25.6,7.2,24.4],
  s:[6.6,24.8,8.4,26,10.2,24.8,12,25.8,13.6,24,14,18,13.2,14.6,13,12,14.6,10,16.8,10.2,17.2,15.6,18.2,10,20.2,8.4,21.4,9.8,22.8,8.2],
  b:[24.6,13,25.2,20,24.4,25.6,22.2,24.6,20.2,26.2,18,24.8,16,26.2,14,24.8,11.8,26.2,9.8,24.6,7.6,25.6,6.8,20,7.4,13],
  bk:[7.4,8,24.6,8,25.6,16,25.4,25.4,23,24.6,20.6,26,18.2,25,16,26.2,13.8,25,11.4,26,9,24.6,6.6,25.4,6.4,16]},
 sharp:{f:[24.8,20.6,24.2,15.6,23.4,12.6,22.2,10.6,21,11.8,20,9,18,10,16.4,7,14.2,8.4,12.2,6.6,10.2,8.6,8.8,11.2,8.6,15.6,7.4,18.2],
  s:[7.2,19.6,9.4,20.8,11.4,19.2,13.2,20.4,13.6,16,13,12.2,14.6,10,16.8,10.2,17.4,16.6,18.6,9.6,20.4,10.8,21.2,8.4,22.4,9.4,23.2,7.6],
  b:[24.4,13,25,18,24.2,20.8,22,19.6,19.6,21.2,17.6,19.8,16,21.2,14.4,19.8,12.2,21.2,10,19.6,7.8,20.8,7,18,7.6,13],
  bk:[7.4,8,24.6,8,25.4,15,24.8,21,22.4,20,20.4,21.4,18,20.2,16,21.4,13.8,20.2,11.6,21.4,9.6,20,7.2,21,6.6,15]},
 bob:{f:[24.6,17.8,24.4,13,23.4,9.6,21.2,8.6,18.6,9.4,16.2,8.2,13.8,9.2,11.2,8.4,9.2,9.6,8,12.6,7.4,17.8],sm:1,
  s:[7,17.6,9.6,19,12.6,18.6,13.6,16.4,13,12.6,14.6,10,16.8,10.2,17.6,16.6,18.8,10.4,20.6,9.4,22.6,9.4],sms:1,
  b:[24.6,13,25.2,17,23.6,19.2,16,19.8,8.4,19.2,6.8,17,7.4,13],smb:1,
  bk:[7.4,8,24.6,8,25.4,16,24.4,19,16,19.6,7.6,19,6.6,16],smk:1},
 braid:{f:[24.2,14,23.6,10,21.6,8.2,19,8.8,16,7.6,13,8.6,10.4,8.2,8.6,10,7.8,14],sm:1,
  s:[8.4,15,10.6,15.6,12.4,14.6,13,12.2,14.6,10.1,16.6,10.3,16.9,13.6,18,9.8,20,8.8,22.6,8.6],
  b:[24.2,13,23.4,15.4,16,16.2,8.6,15.4,7.8,13]},
 twin:{f:[24.2,14.8,23.6,10.6,21.6,8.6,19,9.4,16.2,8.2,13.4,9.4,10.8,8.6,8.8,10.4,7.8,14.8],sm:1,
  s:[8.4,15,10.6,15.6,12.4,14.6,13,12.2,14.6,10.1,16.6,10.3,16.9,13.6,18,9.8,20,9,22.6,8.8],
  b:[24.2,13,23.4,15.4,16,16.2,8.6,15.4,7.8,13]}};

function _cHairFill(g,p,fn,shx,shy,P,cx){const c=p.hc;fn();_cF(g,_cG(g,c,8,1,22,18,.22,-.3),_cO(c),.7);
 _cK(g,()=>{const q=g.createLinearGradient(0,7,0,14);q.addColorStop(0,'rgba(20,8,30,0)');q.addColorStop(1,'rgba(20,8,30,.2)');g.fillStyle=q;g.fillRect(0,7,32,20);
  if(P){const n=P.length/2;for(let i=1;i<n-1;i++){const x=P[i*2],y=P[i*2+1],yp=P[i*2-1],yn=P[i*2+3];if(y>17)continue;const rx=cx+(x-cx)*.28,ry=2.4,mx=x+(x-cx)*.14,my=(y+ry)/2-.4;
    if(y<=yp&&y<=yn)_cQ(g,sh(c,-.36),.34,rx,ry,mx,my,x,y+.3);
    else if(y>yp&&y>yn){g.globalAlpha=.6;_cQ(g,sh(c,.34),.3,(rx+mx)/2-.3,(ry+my)/2,mx-.25,my+1,x-.2,y-1.3);g.globalAlpha=1}
    else{g.globalAlpha=.55;_cQ(g,sh(c,-.34),.26,rx,ry,mx,my,x,y+.2);g.globalAlpha=1}}}
  g.strokeStyle=sh(c,.5);for(let i=0;i<9;i++){const a=3.5+i*.16,r0=5.95-hsh(i,1,3)*.5,r1=4.7+hsh(i,2,5)*.7;g.globalAlpha=.28+.45*Math.sin((i+.5)/9*3.14);g.lineWidth=.55;g.beginPath();g.moveTo(shx+Math.cos(a)*r0,shy+Math.sin(a)*r0);g.lineTo(shx+Math.cos(a)*r1,shy+Math.sin(a)*r1);g.stroke()}g.globalAlpha=1})}

function _cTopF(g,E,sm){const n=E.length;g.beginPath();g.moveTo(E[0],E[1]);if(sm){for(let i=2;i<n-2;i+=2)g.quadraticCurveTo(E[i],E[i+1],(E[i]+E[i+2])/2,(E[i+1]+E[i+3])/2);g.lineTo(E[n-2],E[n-1])}else for(let i=2;i<n;i+=2)g.lineTo(E[i],E[i+1]);
 const lx=E[n-2],ly=E[n-1],rx=E[0],ry=E[1];g.bezierCurveTo(lx-1.4,ly>16?10:4.2,10.8,1.6,16,1.6);g.bezierCurveTo(21.2,1.6,rx+1.4,ry>16?10:4.2,rx,ry);g.closePath()}
function _cTopS(g,S,sm){S=S.map((v,i)=>i%2==0?(v>=11.9&&v<=18.4&&S[i+1]>9.2?v-1.1:v):(S[i-1]>=14.5&&S[i-1]<=18.4&&v>12.3&&v<17?12.3:v));const n=S.length;g.beginPath();g.moveTo(S[0],S[1]);if(sm){for(let i=2;i<n-2;i+=2)g.quadraticCurveTo(S[i],S[i+1],(S[i]+S[i+2])/2,(S[i+1]+S[i+3])/2);g.lineTo(S[n-2],S[n-1])}else for(let i=2;i<n;i+=2)g.lineTo(S[i],S[i+1]);
 g.bezierCurveTo(22.6,2.2,14,.8,9.6,2.6);g.bezierCurveTo(5.8,4.6,S[1]>18?5.2:6.2,S[1]>18?15:9,S[0],S[1]);g.closePath()}

function _cHair(g,p,v,layer,st,by){const hs=p.hs||'short',H=_CH[hs],c=p.hc,ht=p.ht;
 if(hs=='bald'){if(layer!='front'||ht=='hood'||ht=='helmet')return;
  if(v==0){_cE(g,13,5.4,2.6,1.2,'rgba(255,255,255,.35)',0,-.4);for(const s of[-1,1]){g.beginPath();g.moveTo(16+s*7.7,7.6);g.quadraticCurveTo(16+s*8.6,11,16+s*7.6,14);g.quadraticCurveTo(16+s*6.6,11,16+s*6.6,8.4);g.closePath();_cF(g,_cG(g,c,8,7,24,14),_cO(c),.5)}}
  else if(v==3){_cE(g,14,6,3,1.6,'rgba(255,255,255,.3)',0,-.3);g.beginPath();g.moveTo(8.2,10.4);g.quadraticCurveTo(8.6,15.4,16,15.9);g.quadraticCurveTo(23.4,15.4,23.8,10.4);g.quadraticCurveTo(22.6,13.8,16,14.1);g.quadraticCurveTo(9.4,13.8,8.2,10.4);g.closePath();_cF(g,_cG(g,c,8,9,24,16),sh(c,-.4),.45);_cK(g,()=>{for(let x=9;x<23.5;x+=1.1)_cL(g,sh(c,-.25),.3,[x,13,x+(x<16?.5:-.5),16])})}
  else{_cE(g,16.6,4.8,2.6,1.1,'rgba(255,255,255,.35)',0,-.3);g.beginPath();g.moveTo(8.4,9);g.quadraticCurveTo(7.6,14.6,10.6,15.6);g.quadraticCurveTo(12.4,15.4,12.3,13.8);g.quadraticCurveTo(11.2,11.4,12.6,9.6);g.quadraticCurveTo(10.4,8.2,8.4,9);g.closePath();_cF(g,_cG(g,c,8,8,14,16),_cO(c),.5)}return}
 if(layer=='back'){if(v==0){
   if(H.bk&&ht!='hood'){g.save();(H.smk?_cS:_cP)(g,H.bk);_cF(g,_cG(g,sh(c,-.22),7,8,25,26,.1,-.25),_cO(c),.7);g.restore()}
   if(hs=='pony'&&ht!='hood'){const w=st*.6;_cS(g,[22,4,26.4,5.8,28,10.6,27.8+w,16.4,26.4+w*1.4,21.8,25.4+w,17,24.8,12,23.4,8]);_cF(g,_cG(g,sh(c,-.1),22,4,28,22,.15,-.3),_cO(c),.65);_cK(g,()=>{_cQ(g,sh(c,-.35),.35,25,8,26.6,13,26.2+w,19)})}
   if(hs=='twin')for(const s of[-1,1]){const w=st*.5*s;_cS(g,[16+s*7.4,5.4,16+s*10.6,7.4,16+s*11.4,12.4,16+s*(10.8+w),17.4,16+s*(9.2+w),15.6,16+s*8.4,11,16+s*7,8.4]);_cF(g,_cG(g,c,16+s*7,5,16+s*11,17,.15,-.3),_cO(c),.6);_cE(g,16+s*7.8,6.2,1.1,1,p.a=='#ffffff'?'#f05a7a':p.a,_cO('#f05a7a'))}}
  if(v==3&&hs=='long'){}
  if(v==2){if(hs=='pony'&&ht!='hood'){const w=st*.8;_cS(g,[10.4,4.2,6.6,5.4,4.6,10,4.4+w*.5,15.6,5.2-w,21.6,6.8-w*.3,16.4,8.2,11,10.4,8.2]);_cF(g,_cG(g,sh(c,-.05),4,4,11,22,.15,-.3),_cO(c),.65);_cK(g,()=>_cQ(g,sh(c,-.35),.35,7.4,7,5.6,12,5.6-w*.5,18))}
   if(hs=='twin'){const w=st*.6;_cS(g,[10,4.6,6.4,6,5,10.4,5.2-w,15.6,6.8-w,14,7.6,9.6,10,7.4]);_cF(g,_cG(g,c,5,4,11,16,.15,-.3),_cO(c),.6)}
   if(hs=='braid'&&ht!='hood'){for(let i=0;i<5;i++){_cE(g,9.6-i*.25-st*i*.1,15+i*2,1.4-i*.08,1.25,_cG(g,c,8,14+i*2,11,17+i*2,.2,-.25),_cO(c),.5)}_cE(g,9-st*.5,24.6,.9,.6,p.a||'#d84a4a')}}
  return}
 // front layer
 if(ht=='hood'||ht=='helmet'){if(v==0&&ht=='hood'){_cS(g,[10,8.6,16,6.4,22,8.6,21.4,10.4,18,8.8,16,10,14,8.8,10.6,10.4]);_cF(g,_cG(g,c,10,6,22,11,.15,-.3),_cO(c),.5)}return}
 const bangShadow=(fn)=>{g.save();g.translate(.3,.9);fn();g.restore();g.save();g.fillStyle='rgba(60,20,30,.18)';g.fill();g.restore()};
 const noT=ht&&ht!='headband';if(v==0){if(hs=='spiky'&&!noT){for(const t of H.tf){_cP(g,t);_cF(g,_cG(g,c,t[0],t[1]-3,t[4],t[5]+2,.2,-.25),_cO(c),.6)}}
  if(hs=='bun'&&ht!='straw'&&ht!='explorer'){_cE(g,16,2.4,3.6,2.7,_cG(g,c,12,0,20,5,.3,-.25),_cO(c),.65);_cQ(g,sh(c,-.35),.35,13.6,2.8,16,1.2,18.4,2.6);_cQ(g,sh(c,.4),.4,13.8,1.6,15,.6,16.4,.4)}
  g.save();g.beginPath();g.rect(0,0,32,40);g.translate(.25,.85);_cTopF(g,H.f,H.sm);g.restore();g.save();g.beginPath();g.moveTo(8.6,10.8);g.bezierCurveTo(8.6,15.2,12.2,17.9,16,18);g.bezierCurveTo(19.8,17.9,23.4,15.2,23.4,10.8);g.bezierCurveTo(23.4,4.6,19.6,3.2,16,3.2);g.bezierCurveTo(12.4,3.2,8.6,4.6,8.6,10.8);g.clip();g.translate(.25,.85);_cTopF(g,H.f,H.sm);g.fillStyle='rgba(90,40,40,.22)';g.fill();g.restore();
  _cHairFill(g,p,()=>_cTopF(g,H.f,H.sm),14,9.4,H.f,16.4);if(hs=='long'||hs=='sharp'||hs=='bob'){_cTopF(g,H.f,H.sm);_cK(g,()=>{for(const s0 of[-1,1])for(let k=0;k<3;k++){const x=16+s0*(7.2+k*.9);_cQ(g,sh(c,-.35),.35,x+s0*.2,10,x-s0*.3,16,x+s0*.4,26);_cQ(g,sh(c,.35),.3,x-s0*.35,11,x-s0*.7,16,x,24)}})}
  if(hs=='braid'){for(let i=0;i<5;i++)_cE(g,9.2+i*.15,15.4+i*2,1.45-i*.08,1.25,_cG(g,c,8,14+i*2,11,17+i*2,.2,-.25),_cO(c),.5);_cE(g,9.9,25.4,.9,.6,p.a||'#d84a4a',_cO('#d84a4a'))}
  if(hs=='pony'){_cE(g,23.6,6.4,.9,1.1,p.a||'#3a86d8',_cO(p.a||'#3a86d8'),.4)}}
 else if(v==3){if(hs=='spiky'&&!noT){for(const t of H.tf){_cP(g,t);_cF(g,_cG(g,c,t[0],t[1]-3,t[4],t[5]+2,.2,-.25),_cO(c),.6)}}
  const B=H.b;const fn=()=>{g.beginPath();g.moveTo(B[0],B[1]);if(H.smb){for(let i=2;i<B.length-2;i+=2)g.quadraticCurveTo(B[i],B[i+1],(B[i]+B[i+2])/2,(B[i+1]+B[i+3])/2);g.lineTo(B[B.length-2],B[B.length-1])}else for(let i=2;i<B.length;i+=2)g.lineTo(B[i],B[i+1]);g.bezierCurveTo(B[B.length-2]-.6,4,10.8,1.6,16,1.6);g.bezierCurveTo(21.2,1.6,B[0]+.6,4,B[0],B[1]);g.closePath()};
  _cHairFill(g,p,fn,16,10);_cK(g,()=>{const nb=B.reduce((m,v,i)=>i%2?Math.max(m,v):m,0);const q=g.createLinearGradient(0,nb-5,0,nb);q.addColorStop(0,'rgba(10,5,20,0)');q.addColorStop(1,'rgba(10,5,20,.28)');g.fillStyle=q;g.fillRect(0,nb-5,32,6);
   for(let i=0;i<B.length;i+=2){const tx=B[i],ty=B[i+1];if(ty<13.4||tx<7.5&&ty<16)continue;const cx=16+(tx-16)*.15,mx=16+(tx-16)*1.12;_cQ(g,sh(c,-.38),.42,cx,4.6,mx,(4.6+ty)/2,tx,ty-.5);_cQ(g,sh(c,.3),.3,cx-.5,5.2,mx-.7,(5+ty)/2,tx-.7,ty-1.6)}
   if(hs=='long'||hs=='sharp'||hs=='bob')for(let x=9.2;x<23;x+=1.75){_cQ(g,sh(c,-.3),.3,16+(x-16)*.45,5,x+(x-16)*.12,(5+nb)/2,x,nb-1.2);_cQ(g,sh(c,.3),.26,16+(x+.8-16)*.45,6.5,x+.8+(x-16)*.12,(6+nb)/2,x+.75,nb-2.4)}
   g.strokeStyle=sh(c,.45);g.globalAlpha=.55;g.lineWidth=1.1;for(const [a0,a1] of [[3.85,4.35],[4.5,4.95],[5.1,5.5]]){g.beginPath();g.arc(16,12.6,8.2,a0,a1);g.stroke()}g.globalAlpha=1;
   _cQ(g,sh(c,-.45),.4,15.4,3.6,17.4,3.8,17,5.2);_cQ(g,sh(c,-.45),.35,17,5.2,15.8,5.8,15.6,4.6)});
  if(hs=='pony'){const w=st*.7;_cS(g,[13.8,5.6,18.2,5.6,19.4,10.6,18.6,17.6,16.4+w,24.4,14.6+w*.5,19,12.8,12]);_cF(g,_cG(g,c,13,5,19,24,.2,-.3),_cO(c),.65);_cK(g,()=>{_cQ(g,sh(c,-.35),.35,15.6,8,15.2,15,16+w,22);_cQ(g,sh(c,.35),.5,14.4,7,14,11,14.4,14)});rr(g,14.6,5.6,2.8,1.6,.6);_cF(g,p.a||'#3a86d8',_cO(p.a||'#3a86d8'),.4)}
  if(hs=='twin')for(const s of[-1,1]){const w=st*.5*s;_cS(g,[16+s*6.6,6.4,16+s*10.2,7.6,16+s*11,12.4,16+s*(10.4+w),17.2,16+s*(8.8+w),15.4,16+s*8,10.8]);_cF(g,_cG(g,c,16+s*7,5,16+s*11,17,.15,-.3),_cO(c),.6);_cE(g,16+s*7.4,7,1.1,1,'#f05a7a',_cO('#f05a7a'))}
  if(hs=='braid'){for(let i=0;i<5;i++)_cE(g,16+st*i*.12,15.6+i*2,1.5-i*.08,1.3,_cG(g,c,14,14+i*2,18,17+i*2,.2,-.25),_cO(c),.5);_cE(g,16+st*.6,25.6,.9,.6,p.a||'#d84a4a',_cO('#d84a4a'))}
  if(hs=='bun'&&ht!='straw'&&ht!='explorer'){_cL(g,'#5a3a1e',.75,[12.4,8.6,19.8,4.4]);_cL(g,'#b07a44',.35,[12.6,8.4,19.6,4.5]);_cE(g,20,4.3,.5,.5,p.a||'#58b848','#2a4a1a',.3);_cE(g,16,6.8,3.2,2.7,_cG(g,c,13,4,19,9,.3,-.25),_cO(c),.6);_cQ(g,sh(c,-.25),.35,13.4,7.4,16,8.6,18.6,7.4);_cQ(g,sh(c,.4),.5,14,6,15.2,4.9,16.8,4.8)}}
 else{if(hs=='spiky'&&!noT){for(const t of H.ts){_cP(g,t);_cF(g,_cG(g,c,t[0],t[1]-3,t[4],t[5]+2,.2,-.25),_cO(c),.6)}}
  if(hs=='bun'&&ht!='straw'&&ht!='explorer'){_cE(g,9.4,4.6,3.1,3.1,_cG(g,c,6,1,13,8,.3,-.25),_cO(c),.65);_cQ(g,sh(c,-.35),.35,7.4,4.4,9.4,6.6,11.6,4.6);_cL(g,p.a||'#58b848',.5,[7.4,7.2,11,2.2])}
  g.save();g.beginPath();g.moveTo(15,3.4);g.bezierCurveTo(19.6,3.4,22.1,6,22.3,10.4);g.lineTo(23.2,12.8);g.lineTo(22.5,13.5);g.quadraticCurveTo(22.7,15.6,21.6,16.6);g.quadraticCurveTo(20,18,17,17.7);g.quadraticCurveTo(9,16.8,8.2,10.8);g.bezierCurveTo(8.2,6,11.2,3.4,15,3.4);g.clip();g.translate(.35,.8);_cTopS(g,H.s,H.sms);g.fillStyle='rgba(90,40,40,.22)';g.fill();g.restore();
  _cHairFill(g,p,()=>_cTopS(g,H.s,H.sms),16,9,H.s,13.5);
  if(hs=='pony'){_cE(g,9.4,6.2,.9,1.2,p.a||'#3a86d8',_cO(p.a||'#3a86d8'),.4)}}}

// ---- Huete ----
function _cHat(g,p,v){const ht=p.ht;if(!ht)return;_cHat0(g,p,v);const c=p.hat||'#5a4a3a',d=sh(c,-.35),l=sh(c,.35);
 if(ht=='cap'){if(v==2){_cQ(g,d,.25,12,2.2,13,5,12.6,8);_cQ(g,d,.25,17,1.9,18.6,4.6,18.8,7.4);_cE(g,14.8,1.7,.6,.35,sh(c,-.2),_cO(c),.2);g.setLineDash([.4,.3]);_cQ(g,l,.18,20.8,8.3,24,9,26.4,8.7);g.setLineDash([]);_cE(g,12,4,1.8,.8,'rgba(255,255,255,.28)',0,-.4)}
  else{for(const s of[-1,1])_cQ(g,d,.25,16+s*1,2.4,16+s*4.4,4,16+s*5.2,8.3);if(v==0){g.setLineDash([.4,.3]);_cQ(g,l,.18,10.2,9.5,16,10.9,21.8,9.5);g.setLineDash([])}}}
 if(ht=='straw'||ht=='explorer'){const R=ht=='straw'?11.2:9.6,bx=v==2?15.6:16,ry=v==2?2.4:3.4;g.save();g.beginPath();g.rect(0,7.5,32,6);g.clip();for(const k of[.66,.84])_cE(g,bx,6.8,R*k,ry*k,0,sh(c,-.25),.2);_cE(g,bx,6.8,R*.94,ry*.94,0,sh(c,.3),.18);g.restore();
  if(v!=3){if(ht=='straw'){const rc=p.a||'#d84a4a';for(const s of[-1,1]){_cP(g,[bx+4.4,5.7,bx+4.4+s*1.5,4.8,bx+4.4+s*1.5,6.7]);_cF(g,rc,_cO(rc),.22)}_cE(g,bx+4.4,5.7,.4,.4,sh(rc,.2),_cO(rc),.2)}else leaf(g,bx+4.2,5.8,1.5,.45,'#e0603a')}}
 if(ht=='beret'){const bx=v==2?14.4:15;_cQ(g,l,.3,bx-5.6,2.6,bx-2,1.2,bx+2,1.5);_cQ(g,d,.3,bx-6.6,5,bx,7.2,bx+6.6,4.4)}
 if(ht=='beanie'){for(let i=0;i<7;i++){const a=i*.9;_cE(g,16+(v==2?-.4:0)+Math.cos(a)*1.1,1.2+Math.sin(a)*.85,.3,.3,i%2?'#ffffff':'#d8d2c6')}}
 if(ht=='headband')_cQ(g,l,.22,8.8,8.5,16,5.1,23.2,8.5);
 if(ht=='helmet'&&v!=2)for(let i=0;i<6;i++){const k=i/5,x=9.8+12.4*k;_cE(g,x,(v==0?9.2:13.6)-(v==0?3.4:-2.2)*k*(1-k),.24,.24,sh(c,.5),sh(c,-.5),.15)}}
function _cHat0(g,p,v){const ht=p.ht;if(!ht)return;const c=p.hat||'#5a4a3a',ol=_cO(c);
 if(ht=='hood'){if(v==0){g.beginPath();g.moveTo(6.4,19.4);g.bezierCurveTo(5.4,8,9,.6,16,.6);g.bezierCurveTo(23,.6,26.6,8,25.6,19.4);g.lineTo(21.4,19.6);g.bezierCurveTo(24.2,14,23.6,4.6,16,4.4);g.bezierCurveTo(8.4,4.6,7.8,14,10.6,19.6);g.closePath();_cF(g,_cG(g,c,6,0,26,20,.22,-.3),ol,.7);
   _cK(g,()=>{_cQ(g,sh(c,.3),.7,8.6,10,9.6,4,14,2.2);_cQ(g,'rgba(0,0,0,.3)',.5,24,12,23.4,16,21.8,19.4)});_cQ(g,p.tr||p.a,.6,10.6,19.4,7.4,7,16,4.6);_cQ(g,p.tr||p.a,.6,21.4,19.4,24.6,7,16,4.6);
   g.save();g.beginPath();g.moveTo(8.6,10.8);g.bezierCurveTo(8.6,15.2,12.2,17.9,16,18);g.bezierCurveTo(19.8,17.9,23.4,15.2,23.4,10.8);g.bezierCurveTo(23.4,4.6,19.6,3.2,16,3.2);g.bezierCurveTo(12.4,3.2,8.6,4.6,8.6,10.8);g.clip();const q=g.createLinearGradient(0,4,0,13);q.addColorStop(0,'rgba(14,8,28,.85)');q.addColorStop(.55,'rgba(14,8,28,.5)');q.addColorStop(1,'rgba(14,8,28,0)');g.fillStyle=q;g.fillRect(0,0,32,15.5);g.restore();for(const x of[12.7,19.3])_cE(g,x-.3,12,.35,.35,'rgba(210,200,255,.85)')}
  else if(v==3){_cS(g,[16,.6,23.8,3.4,25.6,11,25,18,22,20.2,16,20.8,10,20.2,7,18,6.4,11,8.2,3.4]);_cF(g,_cG(g,c,7,0,25,20,.22,-.3),ol,.7);_cK(g,()=>{_cQ(g,sh(c,-.35),.5,16,1.4,16.4,10,16,20.4);_cQ(g,sh(c,.25),.6,9,9,10,4,14.4,2)});_cQ(g,p.tr||p.a,.6,8,19,16,21.4,24,19)}
  else{g.beginPath();g.moveTo(20.6,3.6);g.bezierCurveTo(12,.4,5.2,4.4,5.6,12.4);g.quadraticCurveTo(5.8,17.6,8.4,20.2);g.lineTo(17.4,19.8);g.quadraticCurveTo(15.6,14,17.4,9);g.quadraticCurveTo(18.4,5.2,20.6,3.6);g.closePath();_cF(g,_cG(g,c,6,1,20,20,.22,-.3),ol,.7);_cQ(g,p.tr||p.a,.6,20.6,3.8,17,8,17.4,19.6);_cK(g,()=>{_cQ(g,sh(c,.3),.6,8,10,9,4.4,14,2.6);_cQ(g,'rgba(0,0,0,.28)',.5,11,7,10,13,12.6,19)});
   g.save();g.beginPath();g.moveTo(15,3.4);g.bezierCurveTo(19.6,3.4,22.1,6,22.3,10.4);g.lineTo(23.2,12.8);g.lineTo(22.5,13.5);g.quadraticCurveTo(22.7,15.6,21.6,16.6);g.quadraticCurveTo(20,18,17,17.7);g.lineTo(17,3);g.closePath();g.clip();const q=g.createLinearGradient(0,4,0,13);q.addColorStop(0,'rgba(14,8,28,.85)');q.addColorStop(.55,'rgba(14,8,28,.5)');q.addColorStop(1,'rgba(14,8,28,0)');g.fillStyle=q;g.fillRect(16,0,10,15.5);g.restore();_cE(g,20.5,12,.3,.3,'rgba(210,200,255,.85)')}return}
 if(ht=='helmet'){if(v==2){g.beginPath();g.moveTo(22.8,9.6);g.bezierCurveTo(23,2.8,17,.6,13,1);g.bezierCurveTo(8,1.4,5.6,5.8,6.4,11.4);g.lineTo(6.8,15.6);g.quadraticCurveTo(9.4,16.6,12,15.6);g.lineTo(12.6,11.6);g.quadraticCurveTo(16,9.4,18.4,10.4);g.lineTo(18.6,14.6);g.lineTo(19.8,14.6);g.lineTo(20.4,10.2);g.closePath();
   _cF(g,_cG(g,c,7,0,22,16,.35,-.35),ol,.7);_cK(g,()=>{_cE(g,11,4.4,2.6,1.2,'rgba(255,255,255,.5)',0,-.5);_cQ(g,sh(c,-.35),.5,6.6,11,14,8.2,22.6,9.4)});
   g.beginPath();g.moveTo(20.4,2.4);g.bezierCurveTo(16,-.6,9,.2,6.2,4.6);g.lineTo(5.2,8);g.quadraticCurveTo(7.2,3.4,12,2.4);g.quadraticCurveTo(17,1.8,20.4,4);g.closePath();_cF(g,_cG(g,p.a,5,0,21,5,.25,-.3),_cO(p.a),.55);for(let i=0;i<5;i++)_cL(g,sh(p.a,-.3),.3,[8+i*2.6,1.6+(i==0?1.4:0),7.6+i*2.6,3+(i==0?1.4:0)]);
   _cE(g,13.4,12.4,.5,.5,sh(c,.4),ol)}
  else{g.beginPath();g.moveTo(7.4,11.2);g.bezierCurveTo(7,2.2,12,.8,16,.8);g.bezierCurveTo(20,.8,25,2.2,24.6,11.2);if(v==0){g.lineTo(24.6,15.2);g.quadraticCurveTo(23.8,16,23,15.4);g.lineTo(22.6,10.2);g.quadraticCurveTo(16,8.4,9.4,10.2);g.lineTo(9,15.4);g.quadraticCurveTo(8.2,16,7.4,15.2)}else{g.lineTo(24.4,15.4);g.quadraticCurveTo(16,17.2,7.6,15.4)}g.closePath();
   _cF(g,_cG(g,c,7,0,25,16,.35,-.35),ol,.7);_cK(g,()=>{_cE(g,11.4,4.6,2.6,1.3,'rgba(255,255,255,.5)',0,-.6);if(v==0)_cQ(g,sh(c,-.4),.6,9.2,9.4,16,7.6,22.8,9.4);else _cQ(g,sh(c,-.35),.5,7.6,12,16,13.4,24.4,12)});
   if(v==0){_cE(g,9.6,13.4,.45,.45,sh(c,.4),ol);_cE(g,22.4,13.4,.45,.45,sh(c,.4),ol);_cP(g,[15.3,8.8,16.7,8.8,16.4,12.4,15.6,12.4]);_cF(g,_cG(g,c,15,8,17,12,.3,-.3),ol,.45)}
   rr(g,14.6,-.2,2.8,v==0?8:10,1.2);_cF(g,_cG(g,p.a,14.6,0,17.4,0,.25,-.3),_cO(p.a),.55);for(let yy=.6;yy<(v==0?7.5:9.5);yy+=1.2)_cL(g,sh(p.a,-.3),.3,[15,yy,17,yy])}return}
 if(ht=='cap'){if(v==2){g.beginPath();g.moveTo(8.4,9.2);g.bezierCurveTo(7.6,2.6,13,1.2,16,1.6);g.bezierCurveTo(20,2,22.6,4.6,22.6,8.4);g.quadraticCurveTo(15,6.6,8.4,9.2);g.closePath();_cF(g,_cG(g,c,8,1,22,9,.25,-.3),ol,.65);
   g.beginPath();g.moveTo(20.2,7.2);g.quadraticCurveTo(24.6,7,27.2,8.8);g.quadraticCurveTo(24,9.8,20.2,8.8);g.closePath();_cF(g,sh(c,-.15),ol,.55);_cK(g,()=>{})}
  else{g.beginPath();g.moveTo(7.6,9.4);g.bezierCurveTo(7.2,1.2,24.8,1.2,24.4,9.4);g.quadraticCurveTo(16,7.2,7.6,9.4);g.closePath();_cF(g,_cG(g,c,8,1,24,9,.25,-.3),ol,.65);_cK(g,()=>{_cL(g,sh(c,-.3),.35,[16,2.2,16,8]);_cE(g,12,4,2.2,.9,'rgba(255,255,255,.3)',0,-.4)});_cE(g,16,2.2,.8,.5,sh(c,-.2),ol);
   if(v==0){g.beginPath();g.moveTo(8.6,8.9);g.quadraticCurveTo(16,7.2,23.4,8.9);g.quadraticCurveTo(16,12.2,8.6,8.9);g.closePath();_cF(g,_cG(g,sh(c,-.1),8,8,24,11,.1,-.3),ol,.55);_cE(g,16,6.2,1.4,1,'#ffffff',ol)}else{rr(g,14,7,4,1.6,.6);_cF(g,sh(c,-.3),ol,.4)}}return}
 if(ht=='straw'||ht=='explorer'){const R=ht=='straw'?11.2:9.6;const bx=v==2?15.6:16,ry=v==2?2.4:3.4;
  _cE(g,bx,6.8,R,ry,_cG(g,c,bx-R,3,bx+R,10,.2,-.3),ol,.65);if(ht=='straw')_cK(g,()=>{for(let a=0;a<6.3;a+=.35)_cL(g,sh(c,-.25),.3,[bx+Math.cos(a)*R*.55,6.8+Math.sin(a)*ry*.55,bx+Math.cos(a)*R,6.8+Math.sin(a)*ry])});
  g.beginPath();g.moveTo(bx-5.6,7);g.bezierCurveTo(bx-6,.4,bx+6,.4,bx+5.6,7);g.quadraticCurveTo(bx,8.6,bx-5.6,7);g.closePath();_cF(g,_cG(g,c,bx-6,1,bx+6,8,.28,-.25),ol,.65);
  _cK(g,()=>{g.fillStyle=ht=='straw'?(p.a||'#d84a4a'):'#4a3a2a';g.fillRect(bx-7,4.8,14,1.6);_cE(g,bx-2.4,2.6,1.8,.8,'rgba(255,255,255,.3)',0,-.3)});return}
 if(ht=='beanie'){const sx=v==2?-.4:0;g.beginPath();g.moveTo(7.6+sx,9);g.bezierCurveTo(7,.6,25,.6,24.4+sx,9);g.closePath();_cF(g,_cG(g,c,8,1,24,9,.25,-.3),ol,.65);_cK(g,()=>{for(let x=8.6;x<24;x+=1.3)_cL(g,sh(c,-.2),.3,[x,2,x+(x-16)*.15,8])});
  rr(g,7.2+sx,6.6,17.6,2.8,1.4);_cF(g,_cG(g,sh(c,-.05),8,6,24,9.4,.2,-.3),ol,.55);_cK(g,()=>{for(let x=8;x<25;x+=1)_cL(g,sh(c,-.3),.3,[x,6.8,x,9.2])});
  _cE(g,16+sx,1.2,2,1.6,_cG(g,'#f4f0e8',14,0,18,3,.2,-.2),'#8a8478',.5);return}
 if(ht=='bucket'){const sx=v==2?-.4:0;g.beginPath();g.moveTo(9.4+sx,6.6);g.bezierCurveTo(9,.8,23,.8,22.6+sx,6.6);g.closePath();_cF(g,_cG(g,c,9,1,23,7,.25,-.3),ol,.65);
  g.beginPath();g.moveTo(9.2+sx,6.2);g.lineTo(22.8+sx,6.2);g.lineTo(25.4+sx,9.4);g.quadraticCurveTo(16,11,6.6+sx,9.4);g.closePath();_cF(g,_cG(g,sh(c,-.08),7,6,25,10,.15,-.3),ol,.6);g.setLineDash([.5,.45]);_cQ(g,sh(c,.3),.3,8,8.8,16,10,24,8.8);g.setLineDash([]);_cL(g,sh(c,-.4),.8,[9.4+sx,6,22.6+sx,6]);
  if(v!=3&&p.pr=='rod'){_cE(g,20+sx,4.6,.9,.6,'#e8c040','#5a4a1a');_cL(g,'#d84a3a',.4,[20.6+sx,4.4,21.6+sx,3.6])}return}
 if(ht=='headband'){g.beginPath();g.moveTo(8,8.6);g.quadraticCurveTo(16,4.8,24,8.6);g.lineTo(24.1,10.2);g.quadraticCurveTo(16,6.6,7.9,10.2);g.closePath();_cF(g,_cG(g,c,8,6,24,10,.25,-.3),ol,.5);
  if(v!=0){const x=v==2?9:16;_cS(g,[x,8.6,x-2.6,10.2,x-3.6,13.6,x-2.4,12,x-.8,10.6]);_cF(g,c,ol,.45);_cS(g,[x,8.8,x-1.2,11.6,x-1.4,15.4,x-.2,13,x+.6,10.6]);_cF(g,sh(c,-.1),ol,.45)}return}
 if(ht=='beret'){_cE(g,v==2?14.4:15,3.6,8.2,3.2,_cG(g,c,7,1,23,7,.25,-.3),ol,.65,-.08);_cE(g,v==2?14.4:15,1,.5,.6,sh(c,-.2),ol);_cK(g,()=>{});return}}

const _ci=new Map();function charImg(p,d,fr){let m=_ci.get(p);if(!m)_ci.set(p,m={});const k=d*3+fr;return m[k]||(m[k]=FX.relight(mk(32,44,g=>{g.translate(0,4);paintChar(g,p,d,fr)}),{u:S*.42,mat:'soft',rim:'#fff3cc',rimS:.5,tex:.5,form:.8}))}
// große, scharfe Fassung für den Kampf
const _chi=new Map();function charImgHi(p){if(_chi.has(p))return _chi.get(p);const K=Math.ceil(S*2.7),c=document.createElement('canvas');c.width=32*K;c.height=44*K;const g=c.getContext('2d');g.scale(K,K);g.translate(0,4);paintChar(g,p,1,0);FX.relight(c,{u:K*.42,mat:'soft',rim:'#fff3cc',rimS:.5,tex:.5,form:.8});_chi.set(p,c);return c}
