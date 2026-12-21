'use strict';
// ===== Begehbare Häuser (Innenräume mit Möbeln und Bewohnern) und echte 3D-Häuser =====
BIO.home={...BIO.meadow,g:'#c9a27a',p:'#b88a5c',en:'#8a6a48'};
const houseOpen=b=>b.type=='home'||b.type=='house'&&b.v%3!=1;
function genHouse(c){const ai=c/10|0,bi=c%10,T=AREAS[ai],bl=genArea(ai).blds[bi],home=bl.type=='home',w=9,h=8,g=new Array(w*h).fill('F'),o=new Array(w*h).fill(''),I=(x,y)=>y*w+x,fur={},lay=c%3;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x==0||y<2||x==w-1||y==h-1)o[I(x,y)]='W';
 o[I(4,7)]='X';const put=(x,y,k)=>{o[I(x,y)]='Q';fur[I(x,y)]=k};
 put(1,2,'bed');put(lay==1?6:3,2,'shelf');put(7,2,lay==2?'shelf':'stove');put(lay==0?6:2,4,'table');put(lay==0?7:3,4,'chair');put(1,5,'plant');if(lay!=1)put(7,5,'plant');if(lay==1)put(5,2,'chest');
 const np=lay==0?[3,4]:lay==1?[6,4]:[5,5],key='h'+ai+'_'+bl.v;
 const npcs=[home?{x:np[0],y:np[1],dir:0,pal:npal(2),name:'Papa',fn:async()=>{healAll();sfx('heal');G.heal={a:ai,x:bl.fx,y:bl.fy};save();await talk('Papa',['Na, schon wieder unterwegs? Setz dich kurz, dein Bett ist frei.','Dein Team ist wieder fit. Das Spiel wurde gespeichert.'])}}
  :{x:np[0],y:np[1],dir:0,pal:npal(ai*3+bi*5+1),name:'Bewohner',fn:async()=>{await talk('Bewohner',[HOUSE[(bl.v*7+ai)%HOUSE.length]]);if(bl.v%2==0&&!G.f[key]){G.f[key]=1;await give(badges()>3?1:0,1)}}}];
 return{id:200+c,b:'home',w,h,g,o,fur,npcs,blds:[],doors:{},gates:{},chests:{},path:[[4,6]],house:1,def:{n:home?'Dein Zuhause':'Haus in '+T.n,k:'house'}}}
// Möbel (32×34, steht unten auf)
function pFurn(g,k,v){g.lineJoin='round';g.lineCap='round';const W='#8a5a34',WD='#4a2e1a',WL='#b07a48',box=(x,y,w,h,c,r=2)=>{rr(g,x,y,w,h,r);const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,sh(c,.18));q.addColorStop(1,sh(c,-.22));g.fillStyle=q;g.fill();g.lineWidth=1.2;g.strokeStyle=sh(c,-.6);g.stroke()},
  ln=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()},hi=(x,y,w)=>{g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x,y,w,.8)},
  grain=(x,y,w,h,n,s)=>{const R=rng(s);for(let i=0;i<n;i++){const yy=y+1+R()*(h-2),xx=x+1+R()*(w-5);ln([xx,yy,xx+2+R()*3,yy+(R()-.5)*.8],'rgba(60,34,16,.45)',.45)}};
 el(g,16,31,13,2.6,'rgba(10,8,30,.3)');
 if(k=='bed'){const c=['#d8505a','#4a8ad8','#58b868'][v%3];
  box(3,3,26,12,W,3);for(const x of[5.5,16.6]){rr(g,x,5.4,9.9,6.6,1.4);g.fillStyle=sh(W,-.22);g.fill();hi(x+1,10.8,7.9)}hi(5,4,22);for(const x of[4.4,27.6])el(g,x,3.4,1.7,1.7,WL,WD);
  box(3,12,26,19,W,2);box(5,11,22,18,'#fff8ee',2);
  box(7.5,11.6,17,6.2,'#ffffff',3);ln([10,13,13,14.6],'rgba(120,130,170,.5)',.5);ln([21.5,13,19.6,15],'rgba(120,130,170,.5)',.5);el(g,16,16.4,6,1,'rgba(120,130,170,.22)');
  box(5,18,22,11.5,c,2);g.fillStyle=sh(c,.5);g.fillRect(5.7,18.5,20.6,2.6);g.fillStyle=sh(c,-.28);g.fillRect(5.7,21.1,20.6,.6);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=8.5+i*5+(j?2.5:0),y=23.6+j*3;if(x>25)continue;g.save();g.translate(x,y);g.rotate(.785);g.fillStyle=sh(c,.32);g.fillRect(-.9,-.9,1.8,1.8);g.restore()}
  ln([7,22.4,9,25,8.2,28.6],sh(c,-.35),.5);ln([24.6,22.6,23.4,25.4,24.2,28.4],sh(c,-.35),.5);ln([14,22,15,24.4],sh(c,.4),.5);
  box(3,27,26,4.6,W,1.5);hi(4.5,27.8,23);grain(4,27.4,24,4,4,v+3);for(const x of[5.6,26.4])el(g,x,29.4,.6,.6,WD)}
 else if(k=='table'){box(6,18,3,13,W,1);box(23,18,3,13,W,1);g.fillStyle=WD;g.fillRect(9,25,14,1.6);hi(9,25,14);
  box(3,13,26,5,WL,2);hi(5,13.9,22);grain(4,13.4,24,4.2,5,v+11);
  const tc=['#f4e8d0','#e8f0f4','#f4e0e4'][v%3],ts=['#d8505a','#4a8ad8','#58a868'][v%3];g.fillStyle='rgba(0,0,0,.18)';g.fillRect(10.6,13,11.6,7.2);g.fillStyle=tc;g.fillRect(10,12.4,12,7.2);g.fillStyle=ts;g.fillRect(10,17.2,12,.8);g.fillRect(10,13.2,12,.5);for(let x=10.4;x<22;x+=1.5)ln([x,19.6,x,20.8],tc,.5);
  el(g,6.6,13.4,2.4,.9,'#ffffff','#8a8478');el(g,6.6,13.3,1.3,.45,'#e8e2d6');
  rr(g,24,10.6,3.2,3,.6);g.fillStyle='#f4f0e8';g.fill();g.strokeStyle='#6a6050';g.lineWidth=.6;g.stroke();g.beginPath();g.arc(27.4,12,1,-1.2,1.2);g.stroke();ln([24.8,9.6,25.2,8.4,24.8,7.4],'rgba(255,255,255,.7)',.5);
  for(const[dx,h,cc]of[[-2.6,7,'#ff7a9a'],[0,9.4,['#ffd24a','#ff9a5a','#c890ff'][v%3]],[2.6,6.4,'#8ac8ff']]){ln([16,11,16+dx,11-h],'#3a8a3a',.7);const x=16+dx,y=11-h;for(let q=0;q<5;q++)el(g,x+Math.cos(q*1.257)*1.2,y+Math.sin(q*1.257)*1.2,.85,.85,cc);el(g,x,y,.6,.6,'#fff0a0')}
  g.save();g.translate(14.2,8);g.rotate(-.9);g.fillStyle='#58a858';g.beginPath();g.ellipse(0,0,2,.8,0,0,7);g.fill();g.restore();
  g.fillStyle='#8ac8e8';g.beginPath();g.moveTo(13.6,9.6);g.quadraticCurveTo(12.2,12.4,14,13);g.lineTo(18,13);g.quadraticCurveTo(19.8,12.4,18.4,9.6);g.closePath();g.fill();g.strokeStyle='#2a4a6a';g.lineWidth=.7;g.stroke();g.fillStyle='rgba(255,255,255,.6)';g.fillRect(14.2,10.4,.7,1.8)}
 else if(k=='chair'){box(10,22,2.6,9,WD,1);box(19.4,22,2.6,9,WD,1);g.fillStyle=WD;g.fillRect(12,26.4,8,1.2);
  box(10,5,12,15,W,2);for(const x of[12.2,15.1,18]){rr(g,x,7.6,1.8,9.4,.7);g.fillStyle=sh(W,-.5);g.fill()}hi(11.4,5.9,9.2);g.fillStyle=sh(W,.25);g.fillRect(10.8,5.6,10.4,1.3);for(const x of[10.4,21.6])el(g,x,5,1.2,1.2,WL,WD);
  box(9,18,14,4.5,WL,1.5);const cc=['#d8505a','#4a8ad8','#e8b84a'][v%3];rr(g,10,16.8,12,3,1.5);g.fillStyle=cc;g.fill();g.strokeStyle=sh(cc,-.5);g.lineWidth=.7;g.stroke();g.fillStyle=sh(cc,.4);g.fillRect(11.4,17.3,9.2,.8);el(g,16,18.3,.5,.5,sh(cc,-.4))}
 else if(k=='shelf'){box(4,1,24,30,W,2);box(3,0,26,3,WL,1.2);hi(4.5,.7,23);g.fillStyle=WD;g.fillRect(6,3.4,20,25.6);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(6,3.4,20,1.6);
  const BC=['#d8505a','#4a8ad8','#e8b84a','#58b868','#a060c8','#f4f0e8','#e8843a','#3aa8a0'];
  for(let r=0;r<3;r++){const y=4+r*8.6,lim=r==0?26:19.4;let x=6.6;for(let i=0;i<9&&x<lim-1.6;i++){const w=1.7+hsh(i,r,v+3)*1.5,hh=5+hsh(i,r,v+9)*2.2,c=BC[(i*3+r*5+v)%8],lean=hsh(i,r,v+21)<.14&&x+w+2<lim;
    if(lean){g.save();g.translate(x+w,y+7.6);g.rotate(.3);g.fillStyle=c;g.fillRect(-w,-hh,w,hh);g.fillStyle=sh(c,-.35);g.fillRect(-w,-hh+1.2,w,.6);g.restore();x+=w+1.8;continue}
    g.fillStyle=c;g.fillRect(x,y+7.6-hh,w,hh);g.fillStyle=sh(c,.4);g.fillRect(x,y+7.6-hh,.5,hh);g.fillStyle=sh(c,-.4);g.fillRect(x,y+7.6-hh+1,w,.55);g.fillRect(x,y+6.2,w,.55);if(w>2.4){g.fillStyle='#f0d070';g.fillRect(x+w/2-.3,y+7.6-hh+2.4,.6,1.6)}x+=w+.45}
   g.fillStyle=W;g.fillRect(5,y+7.6,22,1.5);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(5,y+7.6,22,.5)}
  el(g,22.6,17.4,2.2,2.2,'#4a8ad8','#1e3a66');g.fillStyle='#58b868';g.beginPath();g.ellipse(22,16.8,1,.8,.4,0,7);g.ellipse(23.4,18.2,.8,.6,0,0,7);g.fill();el(g,21.8,16.6,.5,.4,'rgba(255,255,255,.6)');g.fillStyle='#8a6a2a';g.fillRect(22.2,19.4,.8,.9);g.fillRect(21,20,3.2,.5);
  for(let i=0;i<3;i++){g.fillStyle=BC[(i*3+v+1)%8];g.fillRect(20.2+(i%2)*.5,27.4-i*1.7,5,1.5);g.fillStyle='#f4f0e8';g.fillRect(24.4+(i%2)*.5,27.7-i*1.7,.8,.9)}
  el(g,22.6,21.2,1.5,1.2,'#c8703a','#5a2a14');for(const a of[-.6,0,.6]){g.save();g.translate(22.6,20.4);g.rotate(a);g.fillStyle='#58b85a';g.beginPath();g.ellipse(0,-1.4,.6,1.5,0,0,7);g.fill();g.restore()}}
 else if(k=='stove'){el(g,16,31,11,2.4,'rgba(255,140,40,.28)');box(18,0,5,12,'#4a4a58',1);for(const y of[2.6,7.6]){g.fillStyle='#6e6e7e';g.fillRect(17.6,y,5.8,1.1)}g.fillStyle='rgba(255,255,255,.25)';g.fillRect(19,1,.8,10);
  box(6,28,3,3.4,'#3a3a46',.8);box(23,28,3,3.4,'#3a3a46',.8);box(5,12,22,17.5,'#5a5a68',2);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(6.4,13.4,1,14.4);
  for(const[x,y]of[[6.8,14.6],[25.2,14.6],[6.8,27.6],[25.2,27.6]]){el(g,x,y,.65,.65,'#8a8a9a');el(g,x-.2,y-.2,.25,.25,'#d0d0e0')}
  box(8,15.6,16,9.4,'#2a2a34',1.5);const q=g.createRadialGradient(16,22.6,1,16,21,7.5);q.addColorStop(0,'#fff0a0');q.addColorStop(.5,'#ff8a2a');q.addColorStop(1,'rgba(255,90,20,0)');g.save();rr(g,8.8,16.4,14.4,7.8,1);g.clip();g.fillStyle=q;g.fillRect(8,15,16,10);
  for(const[x,h,cc]of[[12.4,5,'#ff8a2a'],[16,7,'#ffb040'],[19.6,4.6,'#ff8a2a'],[14.4,3.6,'#fff0a0'],[17.6,3.4,'#fff0a0']])poly(g,[x-1.5,24.4,x-.3,24.4-h*.6,x+.3,24.4-h,x+1.5,24.4],cc);el(g,13,24,2.6,.9,'#5a2a14');el(g,18.6,24.2,2.8,.9,'#4a2010');g.restore();
  for(let x=10.6;x<23;x+=2.7)ln([x,16.4,x,24.4],'#1a1a22',.7);ln([8.8,20.2,23.2,20.2],'#1a1a22',.6);el(g,24.6,20.2,.9,.9,'#c8a050','#5a4010');
  rr(g,8,26.2,16,2,.8);g.fillStyle='#2a2a34';g.fill();for(let x=9.6;x<23;x+=2)ln([x,26.7,x,27.7],'#ff8a2a',.6);
  box(4,10.4,24,3,'#6a6a7a',1.2);hi(5.4,11,21);
  box(7,5.4,8.6,5.2,'#b8bcc8',1.2);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(8.2,6.4,.8,3.2);rr(g,6.4,4.6,9.8,1.5,.7);g.fillStyle='#8a8e9c';g.fill();el(g,11.3,4.2,1,.7,'#2a2a34');ln([6.6,7.4,5.4,7.4],'#5a5e6c',1);ln([15.8,7.4,17,7.4],'#5a5e6c',1);
  for(const[x,y]of[[9.6,3],[12.6,2.2]]){g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=.6;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-1.4,y-1.2,x+1.4,y-2,x,y-3.4);g.stroke()}}
 else if(k=='plant'){el(g,16,30.6,7.4,1.5,'#8a4a24','#4a2412');box(10,21,12,9.6,'#c8703a',2);g.fillStyle='#f4e0b0';g.fillRect(10.8,25,10.4,1.1);for(let x=11.6;x<21;x+=2.2){g.save();g.translate(x,27.6);g.rotate(.785);g.fillStyle='#f4e0b0';g.fillRect(-.5,-.5,1,1);g.restore()}
  rr(g,9,19.8,14,2.8,1.2);g.fillStyle=sh('#c8703a',.25);g.fill();g.strokeStyle='#5a2a14';g.lineWidth=.9;g.stroke();el(g,16,20.4,5.6,.9,'#3a2416');g.fillStyle='rgba(255,255,255,.3)';g.fillRect(11,22.6,.9,6);
  for(let i=0;i<9;i++){const a=-2.85+i*.32,c=i%2?'#3f9a48':'#58b85a',L=14+(i%3)*2.6;g.save();g.translate(16,20.6);g.rotate(a+1.57);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(3.2,-L*.35,2.6,-L*.8,0,-L);g.bezierCurveTo(-2.6,-L*.8,-3.2,-L*.35,0,0);g.fillStyle=c;g.fill();g.strokeStyle='#1e4a28';g.lineWidth=.8;g.stroke();
   ln([0,-1,0,-L+1.4],sh(c,.45),.55);for(let q=1;q<4;q++){const y=-L*q/4.4;ln([0,y,1.5,y-1.5],sh(c,-.3),.4);ln([0,y,-1.5,y-1.5],sh(c,-.3),.4)}g.restore()}
  if(v%2==0){for(const[x,y]of[[11,9],[20.6,7.4]]){for(let q=0;q<5;q++)el(g,x+Math.cos(q*1.257)*1.1,y+Math.sin(q*1.257)*1.1,.8,.8,'#ffb0d0');el(g,x,y,.55,.55,'#ffe070')}}}
 else if(k=='chest'){box(5,28,3,3.4,WD,.8);box(24,28,3,3.4,WD,.8);box(4,14,24,15.6,W,2);
  for(let i=0;i<3;i++){const y=15.4+i*4.6;rr(g,6,y,20,3.7,.8);g.fillStyle=sh(W,.12);g.fill();g.strokeStyle=WD;g.lineWidth=.6;g.stroke();hi(7,y+.5,18);for(const x of[11,21]){el(g,x,y+1.9,1,1,'#e8c860','#5a4010');el(g,x-.3,y+1.6,.35,.35,'#fff4c0')}}
  box(3,12,26,3.2,WL,1.4);hi(4.6,12.6,22.8);el(g,16,12.4,8,1,'rgba(255,255,255,.75)');
  g.fillStyle='#8a6a2a';g.fillRect(9.4,8.6,1.2,3.6);el(g,10,12,2.2,.8,'#a8842e','#5a4010');el(g,10,6.4,5,4.4,'rgba(255,230,150,.3)');poly(g,[7,8.6,8.6,3.4,11.4,3.4,13,8.6],'#fff0c0','#8a6a2a');g.fillStyle='#e8b84a';g.fillRect(7.3,7.6,5.4,.8);
  rr(g,18.4,4.6,7,7.6,1);g.fillStyle='#c8a050';g.fill();g.strokeStyle='#5a4010';g.lineWidth=.8;g.stroke();g.fillStyle='#a8d8f0';g.fillRect(19.6,5.8,4.6,5.2);el(g,21.9,7.8,1.1,1.1,'#f0c8a0');g.fillStyle='#d8505a';g.fillRect(20.6,9,2.6,2);
  g.fillStyle='#4a8ad8';g.fillRect(14.2,10.8,3.4,1.3);g.fillStyle='#f4f0e8';g.fillRect(14.5,11,.6,.9)}}
// 3D-Haus: Vorderwand, Dachschräge, Seitenwände mit Giebel, Walmflächen und Rückdach – alles aus dem gemalten Hausbild
function house3D(key,cvs,bl){const x0=bl.x,x1=bl.x+5,zf=bl.y+2.86,zb=bl.y+.45,H=2.3,RY=H+1.25,rz=zf-1.5,ey=H-.12,ez=zf+.24,ezb=zb-.15,xl=x0+.34,xr=x1-.34,rl=x0+.6,rr_=x1-.6,vW=1-60/140,vR=1-66/140;
 const P=[],U=[],C=[],I=[];let n=0;
 const v=(x,y,z,u,w,c)=>{P.push(x,y,z);U.push(u,w);C.push(c[0],c[1],c[2]);return n++},quad=(a,b,c,d)=>I.push(a,b,c,a,c,d),W1=[1,1,1],SD=[.7,.7,.8],RS=[.76,.74,.82],RB=[.8,.8,.9];
 // Vorderwand
 quad(v(x0,0,zf,0,0,W1),v(x1,0,zf,1,0,W1),v(x1,H,zf,1,vW,W1),v(x0,H,zf,0,vW,W1));
 // Seitenwände mit Giebel (Wandstück mit Fenster als Textur)
 for(const[x,u0,u1]of[[xl,.09,.34],[xr,.91,.66]]){const a=v(x,0,zf,u0,.14,SD),b=v(x,0,zb,u1,.14,SD),c=v(x,H,zb,u1,vW,SD),d=v(x,RY-.12,rz,(u0+u1)/2,vW,SD),e=v(x,H,zf,u0,vW,SD);I.push(a,b,c,a,c,e,e,c,d)}
 // Rückdach und Walmflächen (Ziegelstück als Textur)
 for(let i=0;i<6;i++){const a0=i/6,a1=(i+1)/6,L=t=>x0+(x1-x0)*t,T=t=>rl+(rr_-rl)*t;quad(v(L(a0),ey,ezb,.14,.62,RB),v(L(a1),ey,ezb,.27,.62,RB),v(T(a1),RY,rz,.27,.78,RB),v(T(a0),RY,rz,.14,.78,RB))}
 I.push(v(x0,ey,ez,.14,.62,RS),v(x0,ey,ezb,.27,.62,RS),v(rl,RY,rz,.2,.78,RS));I.push(v(x1,ey,ez,.14,.62,RS),v(x1,ey,ezb,.27,.62,RS),v(rr_,RY,rz,.2,.78,RS));
 quad(v(xl,0,zb,.09,.14,SD),v(xr,0,zb,.34,.14,SD),v(xr,H,zb,.34,vW,SD),v(xl,H,zb,.09,vW,SD));
 // vordere Dachschräge mit Gaube, Schornstein und Schild
 quad(v(x0,ey,ez,0,vR,W1),v(x1,ey,ez,1,vR,W1),v(x1,RY+.02,rz,1,1,W1),v(x0,RY+.02,rz,0,1,W1));
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.setIndex(I);
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:glTex(key,cvs),alphaTest:.5,vertexColors:true,side:THREE.DoubleSide}));m.frustumCulled=false;return m}
// 3D-Halle: Tempelfront steht aufrecht, dahinter ein echter Baukörper mit Seitenwänden und Satteldach in der Farbe der Halle
function temple3D(key,cvs,bl,tint){const x0=bl.x,x1=bl.x+5,xm=bl.x+2.5,zf=bl.y+2.86,zb=bl.y+.4,HT=4.02,Hw=HT*(1-50/140),xl=x0+.32,xr=x1-.32,hx=parseInt(tint.slice(1),16),T=[(hx>>16)/255,(hx>>8&255)/255,(hx&255)/255],
  RL=T.map(c=>.35+c*.6),RD=T.map(c=>.25+c*.45),SD=[.72,.72,.82],W1=[1,1,1],P=[],U=[],C=[],I=[];let n=0;
 const v=(x,y,z,u,w,c)=>{P.push(x,y,z);U.push(u,w);C.push(c[0],c[1],c[2]);return n++},quad=(a,b,c,d)=>I.push(a,b,c,a,c,d),u0=.3,u1=.4,v0=.2,v1=.48;
 for(const x of[xl,xr])quad(v(x,0,zf,u0,v0,SD),v(x,0,zb,u1,v0,SD),v(x,Hw,zb,u1,v1,SD),v(x,Hw,zf,u0,v1,SD));
 quad(v(xl,0,zb,u0,v0,SD),v(xr,0,zb,u1,v0,SD),v(xr,Hw,zb,u1,v1,SD),v(xl,Hw,zb,u0,v1,SD));
 I.push(v(xl,Hw,zb,u0,v1,SD),v(xr,Hw,zb,u1,v1,SD),v(xm,HT-.1,zb,(u0+u1)/2,v1,SD));
 if(bl.type=='gym'){quad(v(x0+.05,Hw-.05,zf,u0,v0,RL),v(x0+.05,Hw-.05,zb-.1,u1,v0,RL),v(xm,HT-.04,zb-.1,u1,v1,RL),v(xm,HT-.04,zf,u0,v1,RL));quad(v(x1-.05,Hw-.05,zf,u0,v0,RD),v(x1-.05,Hw-.05,zb-.1,u1,v0,RD),v(xm,HT-.04,zb-.1,u1,v1,RD),v(xm,HT-.04,zf,u0,v1,RD))}
 else quad(v(xl,Hw,zf,u0,v0,RL),v(xr,Hw,zf,u1,v0,RL),v(xr,Hw,zb,u1,v1,RL),v(xl,Hw,zb,u0,v1,RL));
 quad(v(x0,0,zf,0,0,W1),v(x1,0,zf,1,0,W1),v(x1,HT,zf,1,1,W1),v(x0,HT,zf,0,1,W1));
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.setIndex(I);
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:glTex(key,cvs),alphaTest:.5,vertexColors:true,side:THREE.DoubleSide}));m.frustumCulled=false;return m}
// Wandschmuck für Innenräume (32×34, hängt an der Rückwand)
function pWall(g,k,col){g.lineJoin='round';g.lineCap='round';const ln=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()};
 if(k=='banner'){g.fillStyle='rgba(0,0,20,.25)';poly(g,[9,9.5,25.4,9.5,25.4,27,17.2,32,9,27]);g.fill();
  g.fillStyle='#8a6a2a';g.fillRect(5,5.6,22,2.2);g.fillStyle='#f0d070';g.fillRect(5,5.6,22,.7);for(const x of[5,27])el(g,x,6.7,1.7,1.7,'#f0d070','#7a5a10');ln([10,5.6,16,2.4,22,5.6],'#6a5020',.6);el(g,16,2.2,.8,.8,'#4a3a2a');
  const q=g.createLinearGradient(0,7,0,30);q.addColorStop(0,sh(col,.2));q.addColorStop(1,sh(col,-.25));poly(g,[8,8,24,8,24,26,16,31,8,26],q,sh(col,-.6));
  g.fillStyle='rgba(255,255,255,.16)';g.fillRect(10.4,8.4,1.6,17);g.fillStyle='rgba(0,0,20,.16)';g.fillRect(19.6,8.4,1.8,17.4);
  g.strokeStyle='#f0d070';g.lineWidth=1;g.beginPath();g.moveTo(9.5,9.5);g.lineTo(22.5,9.5);g.lineTo(22.5,25.2);g.lineTo(16,29.2);g.lineTo(9.5,25.2);g.closePath();g.stroke();
  const st=[];for(let i=0;i<10;i++){const r=i%2?2:4.6,t=-Math.PI/2+i*Math.PI/5;st.push(16+Math.cos(t)*r,17+Math.sin(t)*r)}poly(g,st,'#fff4c0','#7a5a10');el(g,16,17,1,1,'#f0d070');
  for(const[x,y]of[[12,11.6],[20,11.6],[16,24.6]]){g.save();g.translate(x,y);g.rotate(.785);g.fillStyle='#f0d070';g.fillRect(-.7,-.7,1.4,1.4);g.restore()}
  for(let i=0;i<5;i++){const t=i/4,x=8+t*16,y=26+(1-Math.abs(t-.5)*2)*5;ln([x,y,x,y+2.2],'#f0d070',.7);el(g,x,y+2.6,.6,.6,'#f0d070')}}
 else if(k=='window'){g.fillStyle='rgba(0,0,20,.25)';rr(g,6.6,4.8,20,23.6,3);g.fill();rr(g,6,4,20,23,3);g.fillStyle='#5a3a22';g.fill();g.strokeStyle='#3a2414';g.lineWidth=.8;g.stroke();
  const q=g.createLinearGradient(0,6,0,25);q.addColorStop(0,'#8ac8f4');q.addColorStop(.7,'#d8f0ff');q.addColorStop(1,'#fff8d0');g.save();rr(g,8,6,16,19,2);g.clip();g.fillStyle=q;g.fillRect(8,6,16,19);
  el(g,20.6,9.6,2,2,'#fff4b0');el(g,20.6,9.6,3.4,3.4,'rgba(255,244,176,.3)');for(const[x,y,r]of[[11,10.6,1.6],[12.8,10,1.8],[14.4,10.8,1.4]])el(g,x,y,r,r*.75,'#ffffff');
  g.fillStyle='#8ac078';g.beginPath();g.moveTo(8,22);g.quadraticCurveTo(13,16.6,18,21);g.quadraticCurveTo(21,18.4,24,20.6);g.lineTo(24,25);g.lineTo(8,25);g.fill();g.fillStyle='#5aa058';g.beginPath();g.moveTo(8,24);g.quadraticCurveTo(15,20.4,24,23.4);g.lineTo(24,25);g.lineTo(8,25);g.fill();
  g.fillStyle='rgba(255,255,255,.35)';poly(g,[8,14,14,6,16.4,6,8,17.4]);g.fill();g.restore();
  g.fillStyle='#5a3a22';g.fillRect(15.3,6,1.4,19);g.fillRect(8,14.6,16,1.4);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(15.3,6,.5,19);
  const cc=col&&col[0]=='#'?sh(col,-.1):'#d86a78';for(const s of[-1,1]){g.fillStyle=cc;g.beginPath();g.moveTo(16+s*8.4,5.6);g.lineTo(16+s*3.6,5.6);g.quadraticCurveTo(16+s*4.6,12,16+s*7.4,15.4);g.quadraticCurveTo(16+s*6,19,16+s*6.4,25);g.lineTo(16+s*8.4,25);g.closePath();g.fill();g.strokeStyle=sh(cc,-.45);g.lineWidth=.6;g.stroke();
   ln([16+s*7.4,6.4,16+s*7.2,14],sh(cc,-.3),.5);ln([16+s*5.6,6.4,16+s*6.4,12.4],sh(cc,.4),.5);g.fillStyle='#f0d070';g.fillRect(16+s*7.4-1.1,14.8,2.2,1)}
  g.fillStyle='#8a6a2a';g.fillRect(5,4.2,22,1.5);for(const x of[5,27])el(g,x,4.9,1.2,1.2,'#f0d070','#7a5a10');
  rr(g,5,25,22,2.6,1);g.fillStyle='#7a4a2a';g.fill();g.fillStyle='rgba(255,255,255,.3)';g.fillRect(5.6,25.3,20.8,.6);
  rr(g,18.6,22.4,4,2.8,.6);g.fillStyle='#c8703a';g.fill();g.strokeStyle='#5a2a14';g.lineWidth=.6;g.stroke();for(const[x,y,c2]of[[19.4,20.8,'#ff7a9a'],[20.8,20,'#ffd24a'],[22,21,'#ff9a5a']]){ln([x,22.4,x,y],'#3a8a3a',.5);el(g,x,y,.9,.9,c2)}}
 else if(k=='torch'){const q=g.createRadialGradient(16,9,.5,16,9,9);q.addColorStop(0,'rgba(255,240,180,.7)');q.addColorStop(.5,'rgba(255,170,60,.3)');q.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=q;g.fillRect(6,0,20,20);
  rr(g,13,22,6,7,1);g.fillStyle='#3a3440';g.fill();g.strokeStyle='#1a1620';g.lineWidth=.7;g.stroke();for(const y of[23.6,27.4])el(g,16,y,.6,.6,'#8a8a9a');
  g.strokeStyle='#3a3440';g.lineWidth=1.6;g.beginPath();g.moveTo(16,25.6);g.quadraticCurveTo(16,20,16,17.6);g.stroke();
  poly(g,[12.6,13.4,19.4,13.4,18,18.4,14,18.4],'#6a5a48','#2a2018');g.fillStyle='#a89a7a';g.fillRect(12.2,12.6,7.6,1.6);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(13.4,14.6,.8,3.2);
  poly(g,[12.6,13,13.4,8.6,14.8,10.4,16,2.6,17.4,9.6,18.6,7.6,19.4,13],'#ff7a1a');poly(g,[13.8,13,14.8,9.6,16,5.6,17.2,9.6,18.2,13],'#ffb040');poly(g,[14.8,13,16,8.4,17.2,13],'#fff0a0');
  for(const[x,y]of[[13,5],[19.4,3.6],[17.6,1.2]])el(g,x,y,.45,.45,'#ffd070')}
 else{ln([11,8.4,16,4,21,8.4],'#4a3a2a',.5);el(g,16,3.8,.8,.8,'#8a8a9a','#3a3440');g.fillStyle='rgba(0,0,20,.25)';rr(g,7.6,7.8,18,15,1.5);g.fill();
  rr(g,7,7,18,15,1.5);const q=g.createLinearGradient(7,7,25,22);q.addColorStop(0,'#f0d070');q.addColorStop(.5,'#b08a30');q.addColorStop(1,'#7a5a18');g.fillStyle=q;g.fill();g.strokeStyle='#4a3408';g.lineWidth=.7;g.stroke();
  g.save();g.beginPath();g.rect(9.4,9.4,13.2,10.2);g.clip();g.fillStyle=col;g.fillRect(9,9,14,11);const s=g.createLinearGradient(0,9,0,20);s.addColorStop(0,'rgba(255,255,255,.1)');s.addColorStop(1,'rgba(255,240,200,.55)');g.fillStyle=s;g.fillRect(9,9,14,11);
  el(g,19.4,11.8,1.5,1.5,'#fff4c0');el(g,19.4,11.8,2.6,2.6,'rgba(255,244,192,.3)');poly(g,[9,19.6,13,12.6,15.4,16,17,14.2,22.6,19.6],'#8a9ab8');poly(g,[11.9,14.6,13,12.6,14,14.2,13,14.8],'#ffffff');
  g.fillStyle='#58a858';g.beginPath();g.moveTo(9,19.6);g.quadraticCurveTo(13,16.6,17,18.4);g.quadraticCurveTo(20,17,23,18.6);g.lineTo(23,20);g.lineTo(9,20);g.fill();
  g.fillStyle='#6a4426';g.fillRect(11.2,16.4,.7,2.4);el(g,11.5,15.6,1.4,1.6,'#3f8a48');ln([15,19.4,17,18.2,19,19.6],'#a8d8f0',.6);g.restore();
  g.strokeStyle='#fff0b0';g.lineWidth=.45;g.strokeRect(8.6,8.6,14.8,11.8);g.strokeStyle='rgba(60,40,8,.6)';g.strokeRect(9.4,9.4,13.2,10.2);for(const[x,y]of[[7.8,7.8],[24.2,7.8],[7.8,21.2],[24.2,21.2]])el(g,x,y,.7,.7,'#fff0b0')}}
// Boden-Schmuck für Innenräume: Teppich, Emblem, Lichtflecken (wird in die Bodentextur gemalt)
function floorDeco(q,a,TP){const lp=(x,y,rx,ry)=>{const r=q.createRadialGradient(x*TP,y*TP,2,x*TP,y*TP,rx*TP);r.addColorStop(0,'rgba(255,240,190,.34)');r.addColorStop(1,'rgba(255,240,190,0)');q.save();q.globalCompositeOperation='lighter';q.translate(0,y*TP*(1-ry/rx));q.scale(1,ry/rx);q.fillStyle=r;q.fillRect((x-rx)*TP,(y-rx)*TP,2*rx*TP,2*rx*TP);q.restore()};
 if(a.gym!=null){const col=a.gym<8?TC[GYMS[a.gym].t]:'#c8a030',x0=4.72*TP,w=1.56*TP,y0=4.6*TP,h=(a.h-1-4.6)*TP,gq=q.createLinearGradient(x0,0,x0+w,0);gq.addColorStop(0,sh(col,-.45));gq.addColorStop(.5,sh(col,-.1));gq.addColorStop(1,sh(col,-.45));
  q.fillStyle='rgba(0,0,20,.25)';q.fillRect(x0-2,y0+3,w+6,h);q.fillStyle=gq;q.fillRect(x0,y0,w,h);q.strokeStyle='#f0d070';q.lineWidth=TP*.05;q.strokeRect(x0+TP*.1,y0+TP*.1,w-TP*.2,h-TP*.2);
  for(let y=y0+TP*.7;y<y0+h-TP*.4;y+=TP){q.save();q.translate(x0+w/2,y);q.rotate(Math.PI/4);q.strokeRect(-TP*.16,-TP*.16,TP*.32,TP*.32);q.restore()}
  q.save();q.translate(5.5*TP,3.6*TP);q.scale(1,.62);q.beginPath();q.arc(0,0,TP*1.7,0,7);q.fillStyle=sh(col,-.3);q.fill();q.lineWidth=TP*.09;q.strokeStyle='#f0d070';q.stroke();q.beginPath();q.arc(0,0,TP*1.3,0,7);q.lineWidth=TP*.04;q.stroke();q.beginPath();for(let i=0;i<10;i++){const r=(i%2?.45:1.05)*TP,t=-Math.PI/2+i*Math.PI/5;q.lineTo(Math.cos(t)*r,Math.sin(t)*r)}q.closePath();q.fillStyle='#fff0b0';q.fill();q.restore();
  lp(2.5,3.4,2.2,1.3);lp(8.5,3.4,2.2,1.3)}
 else if(a.house){const c=['#b8424a','#3a6aa8','#4a8a58'][a.id%3],x0=2.6*TP,y0=3.6*TP,w=3.8*TP,h=2.3*TP;q.fillStyle='rgba(0,0,20,.22)';rr(q,x0+3,y0+5,w,h,TP*.3);q.fill();rr(q,x0,y0,w,h,TP*.3);q.fillStyle=c;q.fill();q.strokeStyle='#f4e0b0';q.lineWidth=TP*.06;rr(q,x0+TP*.18,y0+TP*.18,w-TP*.36,h-TP*.36,TP*.2);q.stroke();
  q.save();q.translate(x0+w/2,y0+h/2);q.rotate(Math.PI/4);q.strokeRect(-TP*.42,-TP*.42,TP*.84,TP*.84);q.fillStyle=sh(c,.3);q.fillRect(-TP*.22,-TP*.22,TP*.44,TP*.44);q.restore();
  // Fransen, Webmuster, Eckornamente
  q.strokeStyle='#f4e0b0';q.lineWidth=TP*.035;q.beginPath();for(let y=y0+TP*.12;y<y0+h-TP*.05;y+=TP*.11){q.moveTo(x0,y);q.lineTo(x0-TP*.16,y);q.moveTo(x0+w,y);q.lineTo(x0+w+TP*.16,y)}q.stroke();
  q.strokeStyle=sh(c,-.3);q.lineWidth=TP*.03;rr(q,x0+TP*.32,y0+TP*.32,w-TP*.64,h-TP*.64,TP*.12);q.stroke();
  q.fillStyle=sh(c,.22);for(let x=x0+TP*.6;x<x0+w-TP*.5;x+=TP*.3)for(const y of[y0+TP*.5,y0+h-TP*.5]){q.save();q.translate(x,y);q.rotate(Math.PI/4);q.fillRect(-TP*.045,-TP*.045,TP*.09,TP*.09);q.restore()}
  q.fillStyle='#f4e0b0';for(const[cx,cy]of[[x0+TP*.5,y0+TP*.5],[x0+w-TP*.5,y0+TP*.5],[x0+TP*.5,y0+h-TP*.5],[x0+w-TP*.5,y0+h-TP*.5]]){q.beginPath();for(let i=0;i<8;i++){const r=(i%2?.05:.13)*TP,t=i*Math.PI/4;q.lineTo(cx+Math.cos(t)*r,cy+Math.sin(t)*r)}q.fill()}
  q.strokeStyle='rgba(0,0,20,.12)';q.lineWidth=1;q.beginPath();for(let y=y0+TP*.1;y<y0+h;y+=TP*.09){q.moveTo(x0+TP*.1,y);q.lineTo(x0+w-TP*.1,y)}q.stroke();
  // Fussmatte am Ausgang
  const mx=4.08*TP,my=6.42*TP,mw=.84*TP,mh=.46*TP;q.fillStyle='rgba(0,0,20,.25)';rr(q,mx+2,my+3,mw,mh,TP*.06);q.fill();rr(q,mx,my,mw,mh,TP*.06);q.fillStyle='#a87a4a';q.fill();q.strokeStyle='#5a3a1e';q.lineWidth=TP*.03;q.stroke();q.strokeStyle='#d8b078';q.lineWidth=TP*.025;q.beginPath();for(let x=mx+TP*.1;x<mx+mw-TP*.04;x+=TP*.09){q.moveTo(x,my+TP*.08);q.lineTo(x,my+mh-TP*.08)}q.stroke();
  lp(4.5,3,2.4,1.5)}}

// Innenraum-Kacheln fuer Wohnhaeuser: Dielenboden und tapezierte Wand mit Holzsockel
function pHomeFloor(g,v){const base='#b98652';g.fillStyle=sh(base,-.55);g.fillRect(0,0,32,32);g.lineCap='round';
 for(let r=0;r<4;r++){const y=r*8,j=(r*13+v*16+5)%32;for(const[x0,x1,i]of[[j-32,j,0],[j,j+32,1]]){const t=(hsh(r,i+v*2,7)-.5)*.2,c=sh(base,t);const q=g.createLinearGradient(0,y,0,y+8);q.addColorStop(0,sh(c,.16));q.addColorStop(.6,c);q.addColorStop(1,sh(c,-.2));g.fillStyle=q;g.fillRect(x0+.3,y+.35,x1-x0-.6,7.3);
   g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x0+.3,y+.35,x1-x0-.6,.5);
   const R=rng(r*31+i*7+v*5+3);for(let k=0;k<4;k++){const gy=y+1.4+R()*5.2,gx=x0+2+R()*20,L=5+R()*8;g.strokeStyle='rgba(74,44,20,.4)';g.lineWidth=.4;g.beginPath();g.moveTo(gx,gy);g.quadraticCurveTo(gx+L/2,gy+(R()-.5)*1.4,gx+L,gy+(R()-.5)*.6);g.stroke()}
   if(hsh(r,i,v+40)<.45){const kx=x0+6+hsh(r,i,v+41)*18,ky=y+4;el(g,kx,ky,1.3,.9,sh(c,-.3));el(g,kx,ky,.6,.4,sh(c,-.5));g.strokeStyle='rgba(74,44,20,.4)';g.lineWidth=.35;g.beginPath();g.ellipse(kx,ky,2.2,1.5,0,0,7);g.stroke()}
   for(const nx of[x0+1.5,x1-1.5])for(const ny of[y+2.2,y+5.8]){el(g,nx,ny,.4,.4,'#3a2412');el(g,nx-.12,ny-.12,.15,.15,'#c8b090')}}}}
function pHomeWall(g){const pc='#c9ad84',wd='#8a5c36';g.fillStyle=pc;g.fillRect(0,-2,32,34);
 for(let x=0;x<32;x+=8){g.fillStyle='#b4946a';g.fillRect(x+2.6,-2,2.8,22);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+2.6,-2,.5,22)}
 for(let x=0;x<32;x+=8)for(let y=3;y<19;y+=6){g.save();g.translate(x+((y/6|0)%2?0:4)+0.0,y);g.rotate(.785);g.fillStyle='#f0dcae';g.fillRect(-.8,-.8,1.6,1.6);g.restore()}
 g.fillStyle=eLG(g,0,-2,0,2,[sh(wd,.25),sh(wd,-.3)]);g.fillRect(0,-2,32,3.4);g.fillStyle='rgba(255,240,200,.5)';g.fillRect(0,-2,32,.5);g.fillStyle='rgba(0,0,20,.22)';g.fillRect(0,1.4,32,1.2);
 g.fillStyle=eLG(g,0,19,0,32,[sh(wd,.12),sh(wd,-.3)]);g.fillRect(0,19,32,13);g.fillStyle=sh(wd,.3);g.fillRect(0,19,32,1.4);g.fillStyle='rgba(255,240,200,.5)';g.fillRect(0,19,32,.4);g.fillStyle='rgba(0,0,20,.25)';g.fillRect(0,20.4,32,.7);
 for(let x=0;x<32;x+=16){rr(g,x+2,22.4,12,6.4,.8);g.fillStyle=sh(wd,-.14);g.fill();g.strokeStyle=sh(wd,-.5);g.lineWidth=.5;g.stroke();g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x+2.8,27.6,10.4,.5);g.fillStyle=sh(wd,-.45);g.fillRect(x-.3,20.6,.6,11.4)}
 g.fillStyle=sh(wd,-.4);g.fillRect(0,30,32,2);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(0,30,32,.4)}
