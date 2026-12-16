'use strict';
// ===== Neu gezeichnete Leitwesen: Sylvaron (Waldhirsch mit offenem Geweih) und Urdrako (Basaltdrache mit zwei Fächerflügeln) =====
// Beide werden als editierbare Formen (Punktlisten) gezeichnet und danach wie alle Arten beleuchtet und ins Raster gesetzt.
// Jede Zeichnung nimmt eine Pose entgegen (Ohr, Goldkorn, Brustfugen), damit Ruhebewegung ohne Verzerren des Bildes möglich ist.
const MONX=(()=>{
 // geschlossene weiche Form durch Punkte
 const bl=(g,p,f,s,lw)=>{const n=p.length/2,P=i=>[p[((i%n+n)%n)*2],p[((i%n+n)%n)*2+1]];g.beginPath();const a=P(0);g.moveTo(a[0],a[1]);for(let i=0;i<n;i++){const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);g.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1])}g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
 // offener Linienzug mit Dicke von w0 nach w1
 const tp=(g,p,c,w0,w1)=>{const n=p.length/2;g.strokeStyle=c;g.lineCap='round';g.lineJoin='round';for(let i=0;i<n-1;i++){const t=i/(n-1);g.lineWidth=w0+(w1-w0)*t;g.beginPath();g.moveTo(p[i*2],p[i*2+1]);g.lineTo(p[i*2+2],p[i*2+3]);g.stroke()}};
 const dot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 // ---------- Sylvaron: Zeichenfläche 112 × 112, Blick nach rechts, Boden bei y 104 ----------
 function sylvaron(g,o){o=o||{};const GD='#1c6146',GM='#36944f',GL_='#74c060',GH='#a5c85b',IV='#fff3d6',IS='#d9c8a0',GO='#f4bb55',IK='#211c38',ear=o.ear||0,sd=o.seed||0;
  // Bodenschatten
  g.fillStyle='rgba(20,16,50,.28)';g.beginPath();g.ellipse(56,104,30,4,0,0,7);g.fill();
  // ferne Beine
  tp(g,[41,72,36,86,38,97],GD,7,4.4);tp(g,[38,96,38,101],IS,4.4,4.2);g.fillStyle=IK;g.fillRect(35.2,100.2,5.8,3.8);
  tp(g,[72,72,79.5,81,74.5,88],GD,6.4,4.2);tp(g,[74.5,88,72.5,91],IS,4.2,4);g.fillStyle=IK;g.fillRect(69.4,90,5.4,3.6);
  // Farnschweif: einmal eingerollt um (21,51)
  {const cx=21,cy=51,N=30,pts=[];for(let i=0;i<=N;i++){const t=i/N,a=.82-t*8.6,r=19.5*(1-t)+2.6*t;pts.push(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}
   tp(g,[36,66].concat(pts.slice(0,6)),GD,9,9);tp(g,pts,GD,9.5,3.4);
   for(let i=2;i<N-6;i+=2){const t=i/N,a=.82-t*8.6,r=19.5*(1-t)+2.6*t+3.6,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;g.fillStyle=i%4?GM:GD;g.beginPath();g.ellipse(x,y,3.2*(1-t*.5),1.9*(1-t*.4),a,0,7);g.fill()}
   tp(g,pts,GM,5.6,1.8);tp(g,pts.slice(0,34),GL_,2,1)}
  // Rumpf
  bl(g,[33,63,43,55.5,60,55,74,57,80,64,78,74,66,78,50,78,38,76,32,70],GM,GD,1.2);
  bl(g,[36,62,46,57,60,56.4,72,58,70,62,56,62,44,64],GL_);
  bl(g,[36,73,50,76,66,76,76,71,77,74,66,78,50,78,38,76],GD);
  // goldene Blattader auf der Flanke
  g.strokeStyle=GO;g.lineWidth=1.5;g.lineCap='round';g.beginPath();g.moveTo(45,68);g.quadraticCurveTo(53,63,62,64);g.moveTo(51,65);g.lineTo(53,61);g.moveTo(56,64);g.lineTo(59,68);g.stroke();
  // nahe Beine: Hinterlauf mit Sprunggelenk, gerader Vorderlauf
  g.fillStyle=GM;g.beginPath();g.ellipse(43,68,9,10,-.2,0,7);g.fill();g.fillStyle=GL_;g.beginPath();g.ellipse(41,64,5.5,5,-.2,0,7);g.fill();
  tp(g,[45,72,51,84,46,92,47.5,98],GD,10,5.8);tp(g,[45,72,51,84,46,92,47.5,98],GM,8.4,4.6);tp(g,[47,96.5,47.5,101],IV,4.8,4.6);g.fillStyle=IK;g.fillRect(44.6,100.2,6.2,3.8);
  tp(g,[69,72,69.5,88,68.5,97],GD,9,5.8);tp(g,[69,72,69.5,88,68.5,97],GM,7.4,4.6);tp(g,[68.5,96,68.5,101],IV,4.8,4.6);g.fillStyle=IK;g.fillRect(65.6,100.2,6.2,3.8);
  // Hals: weicher S-Bogen vom Brustbein zur Stirn
  bl(g,[66,62,70,50,75,41,80,34,90,41,90,50,87.5,58,84,69,74,71],GM,GD,1.2);
  bl(g,[69,58,73,48,78,40,81,37,82.5,44,79.5,52,76,60],GL_);
  // helle Blattkrause an der Brust
  const lf=(x,y,a,s,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(s*.5,-s*.55,0,-s*1.4);g.quadraticCurveTo(-s*.5,-s*.55,0,0);g.fill();g.restore()};
  for(const[x,y,a,s]of[[71,58,2,8.5],[75,59,2.45,10.5],[86,58,3.75,9],[89,55,4.2,7]])lf(x,y,a,s,IS);
  for(const[x,y,a,s]of[[78,60,2.8,12],[82,60.5,3.2,12.5],[80,58,3,9]])lf(x,y,a,s,IV);
  const HS=q=>{g.save();g.translate(85,41);g.scale(1.24,1.24);g.translate(-85,-41);q();g.restore()};
  // fernes Ohr
  HS(()=>bl(g,[83,33,78,27,73,19+ear,78,23+ear*.5,85,30],GD));
  // Geweih: zwei elfenbeinfarbene Äste, dazwischen bleibt der Raum offen
  tp(g,[81.5,30,78,22,73.5,13.5,70.5,4.6],IV,4.6,2.8);tp(g,[77,18.5,70,16.5],IV,3.4,2.4);tp(g,[74,12.5,67,8.6],IV,3.2,2.2);
  tp(g,[87.5,30,91,22,95.5,13.5,97,4.6],IV,4.6,2.8);tp(g,[92.5,18.5,99.5,16.5],IV,3.4,2.4);tp(g,[95,12,102,8.6],IV,3.2,2.2);
  tp(g,[82.8,29,79.6,22,75.4,14.6],IS,1.4,1);tp(g,[88.8,29,92.4,22,96.6,14.6],IS,1.4,1);
  // das Goldkorn im Freiraum
  dot(g,84.5+sd*1.5,14.6,3.5,GO);dot(g,83.5+sd*1.5,13.5,1.2,IV);
  HS(()=>{bl(g,[78,35,83,30.6,90,33,98.4,40,98.2,44,92,46.4,84,45.6,79,42],GM,GD,1);
   bl(g,[80,35,84,32.4,90,34.6,95,39,88,38.4,82,38.6],GL_);
   bl(g,[90,43,98,42.6,97.6,44.6,92,46.4,86,45.8],IV);
   dot(g,97.4,41.4,1.6,IK);
   dot(g,87.2,38.4,2.9,IK);dot(g,87.5,38.4,2,GO);dot(g,88,38.5,1,IK);dot(g,86.6,37.5,.75,'#ffffff');
   bl(g,[80.5,36,72,33.6+ear,63,24.4+ear*3.2,74,27.4+ear,81.6,31.6],GM,GD,1);bl(g,[78.6,34.4,72,32.4+ear,66.4,26.6+ear*2.8,73.6,29.4+ear],GH)})}
 // ---------- Urdrako: Zeichenfläche 128 × 104, Blick nach links, Füße bei y 96 ----------
 function urdrako(g,o){o=o||{};const hot=o.hot||0,BD='#271c32',BM='#5a3b56',BL_='#8a6a8a',SL='#48405d',BR='#b9803c',MB='#dc9638',ML='#f4bb55',MS='#a66a2a',RB='#33223c',IV='#f0dcb8',IK='#211c38',EM=hot?'#ffe69a':'#ffad43';
  const fan=(root,tips,mem,rib,lite)=>{const n=tips.length/2;g.beginPath();g.moveTo(root[0],root[1]);g.lineTo(tips[0],tips[1]);for(let i=1;i<n;i++){const ax=tips[i*2-2],ay=tips[i*2-1],bx=tips[i*2],by=tips[i*2+1],mx=(ax+bx)/2+(root[0]-(ax+bx)/2)*.2,my=(ay+by)/2+(root[1]-(ay+by)/2)*.2;g.quadraticCurveTo(mx,my,bx,by)}g.closePath();g.fillStyle=mem;g.fill();
   if(lite)for(let i=0;i<n-1;i++){const ax=tips[i*2],ay=tips[i*2+1],bx=tips[i*2+2],by=tips[i*2+3];g.beginPath();g.moveTo(root[0]+(ax-root[0])*.28,root[1]+(ay-root[1])*.28);g.lineTo(root[0]+(ax-root[0])*.86,root[1]+(ay-root[1])*.86);g.lineTo(root[0]+(bx-root[0])*.62+(ax-bx)*.1,root[1]+(by-root[1])*.62+(ay-by)*.1);g.closePath();g.fillStyle=lite;g.fill()}
   for(let i=0;i<n;i++)tp(g,[root[0],root[1],tips[i*2],tips[i*2+1]],rib,i==0?3.6:2.6,1.3)};
  g.fillStyle='rgba(20,16,50,.34)';g.beginPath();g.ellipse(66,96.5,44,5,0,0,7);g.fill();
  // hinterer Fächer: dunkler, weiter hinten und tiefer
  fan([70,56],[80,26,90,13,104,22,114,35,104,50,90,57],MS,RB,null);
  // ferne Beine
  bl(g,[46,70,58,70,58,92,60,96,46,96,48,90],BD);bl(g,[88,72,100,74,100,92,102,96,88,96,90,90],BD);
  // Schwanz: dick, sich verjüngend
  bl(g,[86,60,102,61,114,65,121.5,70,121,72.4,112,76,98,80,86,80],BM,BD,1.2);bl(g,[88,61,102,62.4,114,66,120,70,110,69,98,67,88,66],BL_);
  for(const[x,y]of[[98,61],[106,63],[113,65.4]])bl(g,[x-2.6,y+1,x+.4,y-4.6,x+2.6,y+1.4],SL);
  // Rumpf: schwerer Brustkorb, tief zwischen den Füßen
  bl(g,[38,58,52,50,70,50,86,56,94,68,90,80,74,86,54,86,42,80,35,70],BM,BD,1.4);
  // Basaltplatten: helle Oberseiten, dunkle Fugen
  bl(g,[42,56,53,51.4,66,51.6,63,58,48,60],BL_);bl(g,[68,52,84,57,88,64,74,63,66,58.6],BL_);
  bl(g,[44,78,56,84,74,84,88,78,86,82,74,86,54,86],BD);
  g.strokeStyle=BD;g.lineWidth=1.3;g.lineCap='round';g.beginPath();g.moveTo(64,52);g.lineTo(66,60);g.lineTo(60,70);g.moveTo(66,60);g.lineTo(78,64);g.lineTo(82,74);g.moveTo(60,70);g.lineTo(68,78);g.moveTo(78,64);g.lineTo(70,72);g.stroke();
  // vorderer Fächer: hell, drei kräftige Rippen, höchste Spitze bei (64,5)
  fan([62,53],[57,28,64,5,81,11,95,25,91,41,77,51],MB,RB,ML);
  // nahe Beine: breit und tragend
  bl(g,[74,64,90,66,94,78,92,90,96,96,76,96,78,88,72,76],BM,BD,1.6);bl(g,[76,66,88,67.6,90,74,80,74],BL_);
  bl(g,[38,62,52,62,54,76,50,90,52,96,32,96,36,90,36,74],BM,BD,1.6);bl(g,[40,63.6,50,63.6,51,70,41,71],BL_);
  for(const[x0,x1]of[[32,52],[76,96]]){bl(g,[x0-1,96,x0+1,91,x1-1,91,x1+1,96],BD);for(let i=0;i<3;i++){const x=x0+2+i*(x1-x0-4)/3;bl(g,[x,96.4,x+1.4,92.6,x+4.6,96.4],IV)}}
  // zwei glühende Brustfugen
  tp(g,[42,64,44.6,69,43.4,74],EM,hot?2.6:2,1.2);tp(g,[48.6,65,50.6,70,49.6,75],EM,hot?2.6:2,1.2);
  if(hot){tp(g,[42.6,65.6,44.4,69,43.8,72.6],'#fffbe0',1,.6);tp(g,[49.2,66.4,50.4,70,50,73.4],'#fffbe0',1,.6)}
  // Hals und keilförmiger Kopf
  bl(g,[30,46,40,40,50,50,52,62,44,68,34,60],BM,BD,1.2);bl(g,[33,45,40,41.6,47,50,40,52],BL_);
  // zwei nach hinten gezogene Hörner
  tp(g,[35,38,47,31,58,25],BR,5,1.4);tp(g,[32,35,43,24,52,13.6],IV,5.4,1.4);tp(g,[33,33,42,25],BR,1.6,1);
  bl(g,[8,48,13,40.4,24,34.4,34,34,40.4,42,38.4,52,28,56.4,14,54.6],BM,BD,1.4);
  bl(g,[10,46.4,14.4,41.4,24,36.4,33,36.4,36,41,24,42.4,15,45.6],BL_);
  bl(g,[9,50,20,50.6,32,52.6,37,50,37.6,53,28,56.4,14,54.6],BD);
  // bronzene Braue, bernsteinfarbenes Auge
  bl(g,[17.4,37.6,29,32.6,34,36.4,24,39.6],BR);
  dot(g,25.4,41.6,3.7,IK);dot(g,25.4,41.6,2.7,'#ffad43');g.fillStyle=IK;g.fillRect(24.7,39.2,1.5,4.8);dot(g,24,40.4,.9,'#fffbe0');
  dot(g,11.4,45.6,1,IK);for(const x of[13,18,23])bl(g,[x,51,x+1.2,53.6,x+2.6,51.2],IV)}
 const POSE={2:[{},{ear:1,seed:1},{ear:1,seed:-1}],93:[{},{hot:1}]};
 const D={2:(g,fr)=>{g.translate(96,-1.2);g.scale(-96/112,96/112);sylvaron(g,POSE[2][fr||0])},93:(g,fr)=>{g.translate(0,16);g.scale(.75,.75);urdrako(g,POSE[93][fr||0])}};
 // Ruhezyklus: Dauer in ms und Abfolge [Anteil, Bild, Brust gehoben]
 const IDLE={2:{ms:2600,seq:[[.32,0,0],[.5,0,1],[.68,1,1],[.84,2,0],[1,0,0]]},93:{ms:3400,seq:[[.42,0,0],[.74,1,1],[1,0,0]]}};
 return{D,IDLE,sylvaron,urdrako}})();
