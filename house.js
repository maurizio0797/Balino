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
function pFurn(g,k,v){g.lineJoin='round';const W='#8a5a34',WD='#4a2e1a',box=(x,y,w,h,c,r=2)=>{rr(g,x,y,w,h,r);const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,sh(c,.18));q.addColorStop(1,sh(c,-.22));g.fillStyle=q;g.fill();g.lineWidth=1.2;g.strokeStyle=sh(c,-.6);g.stroke()};
 el(g,16,31,13,2.6,'rgba(10,8,30,.3)');
 if(k=='bed'){const c=['#d8505a','#4a8ad8','#58b868'][v%3];box(3,8,26,23,W,3);box(5,10,22,8,'#fff8ee',3);box(8,11.5,16,5,'#ffffff',2.5);box(5,17,22,13,c,2);g.fillStyle=sh(c,.3);g.fillRect(6,18,20,2.2);box(3,27,26,4.5,W,1.5)}
 else if(k=='table'){box(4,13,24,5,'#b07a48',2);g.fillStyle=sh('#b07a48',.3);g.fillRect(6,14,20,1.2);box(6,18,3,13,W,1);box(23,18,3,13,W,1);el(g,16,12,4,2,'#f4f0e8','#6a6050');poly(g,[13,11,16,3,19,11],'#58a858','#2a5a2a');el(g,16,5,2,2,['#ff7a9a','#ffd24a','#8ac8ff'][v%3],'#5a2a3a')}
 else if(k=='chair'){box(10,6,12,14,W,2);box(9,18,14,4.5,'#b07a48',1.5);box(10,22,2.6,9,WD,1);box(19.4,22,2.6,9,WD,1)}
 else if(k=='shelf'){box(4,1,24,30,W,2);g.fillStyle=WD;g.fillRect(6,3,20,26);for(let r=0;r<3;r++){const y=4+r*8.6;let x=6.6;for(let i=0;i<7&&x<24;i++){const w=1.8+hsh(i,r,v+3)*1.6,hh=5+hsh(i,r,v+9)*2.2;g.fillStyle=['#d8505a','#4a8ad8','#e8b84a','#58b868','#a060c8','#f4f0e8'][(i*3+r+v)%6];g.fillRect(x,y+7.6-hh,w,hh);x+=w+.5}g.fillStyle=W;g.fillRect(5,y+7.6,22,1.4)}}
 else if(k=='stove'){box(5,12,22,19,'#5a5a68',2);box(8,16,16,9,'#2a2a34',1.5);const q=g.createRadialGradient(16,22,1,16,21,7);q.addColorStop(0,'#fff0a0');q.addColorStop(.5,'#ff8a2a');q.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=q;g.fillRect(8,16,16,9);box(13,1,6,12,'#4a4a58',1);box(4,10.5,24,3,'#6a6a7a',1.2)}
 else if(k=='plant'){box(10,21,12,10,'#c8703a',2);g.fillStyle=sh('#c8703a',.25);g.fillRect(9.4,20.4,13.2,2.4);for(let i=0;i<7;i++){const a=-2.7+i*.38,c=i%2?'#3f9a48':'#58b85a';g.save();g.translate(16,21);g.rotate(a+1.57);rr(g,-2.4,-15-(i%3)*2,4.8,15+(i%3)*2,2.4);g.fillStyle=c;g.fill();g.strokeStyle='#1e4a28';g.lineWidth=.9;g.stroke();g.restore()}}
 else if(k=='chest'){box(4,14,24,17,W,2);for(let i=0;i<3;i++){g.fillStyle=WD;g.fillRect(6,18.4+i*4.4,20,.9);el(g,16,16.6+i*4.4,1.1,1.1,'#e8c860','#5a4010')}box(3,12,26,3.4,'#b07a48',1.4);el(g,10,10,3,2.4,'#8ac8ff','#2a4a6a');rr(g,18,5,6,7.5,1);g.fillStyle='#f4e8c8';g.fill();g.strokeStyle='#5a4a2a';g.lineWidth=.8;g.stroke()}}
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
function pWall(g,k,col){g.lineJoin='round';
 if(k=='banner'){g.fillStyle='#8a6a2a';g.fillRect(6,6,20,2);const q=g.createLinearGradient(0,7,0,30);q.addColorStop(0,sh(col,.2));q.addColorStop(1,sh(col,-.25));poly(g,[8,8,24,8,24,26,16,31,8,26],q,sh(col,-.6));g.strokeStyle='#f0d070';g.lineWidth=1;g.strokeRect(9.5,9.5,13,14.5);const st=[];for(let i=0;i<10;i++){const r=i%2?2:4.6,t=-Math.PI/2+i*Math.PI/5;st.push(16+Math.cos(t)*r,17+Math.sin(t)*r)}poly(g,st,'#fff4c0','#7a5a10')}
 else if(k=='starwin'){g.fillStyle='#211c38';g.beginPath();g.moveTo(7,30);g.lineTo(7,11);g.quadraticCurveTo(16,-3,25,11);g.lineTo(25,30);g.closePath();g.fill();const q=g.createLinearGradient(0,3,0,29);q.addColorStop(0,'#fff3d6');q.addColorStop(.6,sh(col,.55));q.addColorStop(1,sh(col,.2));g.fillStyle=q;g.beginPath();g.moveTo(9,28.5);g.lineTo(9,11.6);g.quadraticCurveTo(16,.4,23,11.6);g.lineTo(23,28.5);g.closePath();g.fill();g.lineWidth=1;star5(g,16,14.5,6,'#f4bb55','#211c38',.45);g.fillStyle='#211c38';g.fillRect(15.4,21,1.2,7.5);g.fillRect(9,22.6,14,1.2)}
 else if(k=='window'){rr(g,7,5,18,21,3);g.fillStyle='#5a3a22';g.fill();const q=g.createLinearGradient(0,6,0,25);q.addColorStop(0,'#fff8d0');q.addColorStop(1,'#a8dcff');rr(g,9,7,14,17,2);g.fillStyle=q;g.fill();g.fillStyle='#5a3a22';g.fillRect(15.3,7,1.4,17);g.fillRect(9,14.6,14,1.4);g.fillStyle='#7a4a2a';g.fillRect(6,25,20,2.4)}
 else if(k=='torch'){g.fillStyle='#4a3a2a';g.fillRect(14.6,14,2.8,13);g.fillStyle='#8a7a5a';g.fillRect(12.5,13,7,2.6);const q=g.createRadialGradient(16,9,.5,16,9,7);q.addColorStop(0,'#fffbe0');q.addColorStop(.4,'#ffc040');q.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=q;g.fillRect(8,1,16,14);poly(g,[13,13,16,3,19,13],'#ff9a2a');poly(g,[14.4,13,16,7,17.6,13],'#fff0a0')}
 else{rr(g,8,7,16,13,1.5);g.fillStyle='#8a6a2a';g.fill();g.fillStyle=col;g.fillRect(10,9,12,9);g.fillStyle='rgba(255,255,255,.5)';poly(g,[10,18,14,12,17,15,19,13,22,18],'#58a858');el(g,19,11.5,1.4,1.4,'#fff4c0')}}
// Boden-Schmuck für Innenräume: Teppich, Emblem, Lichtflecken (wird in die Bodentextur gemalt)
function floorDeco(q,a,TP){const lp=(x,y,rx,ry)=>{const r=q.createRadialGradient(x*TP,y*TP,2,x*TP,y*TP,rx*TP);r.addColorStop(0,'rgba(255,240,190,.34)');r.addColorStop(1,'rgba(255,240,190,0)');q.save();q.globalCompositeOperation='lighter';q.translate(0,y*TP*(1-ry/rx));q.scale(1,ry/rx);q.fillStyle=r;q.fillRect((x-rx)*TP,(y-rx)*TP,2*rx*TP,2*rx*TP);q.restore()};
 if(a.gym!=null){const col=a.gym<8?TC[GYMS[a.gym].t]:'#c8a030',x0=4.72*TP,w=1.56*TP,y0=4.6*TP,h=(a.h-1-4.6)*TP,gq=q.createLinearGradient(x0,0,x0+w,0);gq.addColorStop(0,sh(col,-.45));gq.addColorStop(.5,sh(col,-.1));gq.addColorStop(1,sh(col,-.45));
  q.fillStyle='rgba(0,0,20,.25)';q.fillRect(x0-2,y0+3,w+6,h);q.fillStyle=gq;q.fillRect(x0,y0,w,h);q.strokeStyle='#f0d070';q.lineWidth=TP*.05;q.strokeRect(x0+TP*.1,y0+TP*.1,w-TP*.2,h-TP*.2);
  for(let y=y0+TP*.7;y<y0+h-TP*.4;y+=TP){q.save();q.translate(x0+w/2,y);q.rotate(Math.PI/4);q.strokeRect(-TP*.16,-TP*.16,TP*.32,TP*.32);q.restore()}
  q.save();q.translate(5.5*TP,3.6*TP);q.scale(1,.62);q.beginPath();q.arc(0,0,TP*1.7,0,7);q.fillStyle=sh(col,-.3);q.fill();q.lineWidth=TP*.09;q.strokeStyle='#f0d070';q.stroke();q.beginPath();q.arc(0,0,TP*1.3,0,7);q.lineWidth=TP*.04;q.stroke();q.beginPath();for(let i=0;i<10;i++){const r=(i%2?.45:1.05)*TP,t=-Math.PI/2+i*Math.PI/5;q.lineTo(Math.cos(t)*r,Math.sin(t)*r)}q.closePath();q.fillStyle='#fff0b0';q.fill();q.restore();
  lp(2.5,3.4,2.2,1.3);lp(8.5,3.4,2.2,1.3)}
 else if(a.house){const c=['#b8424a','#3a6aa8','#4a8a58'][a.id%3],x0=2.6*TP,y0=3.6*TP,w=3.8*TP,h=2.3*TP;q.fillStyle='rgba(0,0,20,.22)';rr(q,x0+3,y0+5,w,h,TP*.3);q.fill();rr(q,x0,y0,w,h,TP*.3);q.fillStyle=c;q.fill();q.strokeStyle='#f4e0b0';q.lineWidth=TP*.06;rr(q,x0+TP*.18,y0+TP*.18,w-TP*.36,h-TP*.36,TP*.2);q.stroke();
  q.save();q.translate(x0+w/2,y0+h/2);q.rotate(Math.PI/4);q.strokeRect(-TP*.42,-TP*.42,TP*.84,TP*.84);q.fillStyle=sh(c,.3);q.fillRect(-TP*.22,-TP*.22,TP*.44,TP*.44);q.restore();lp(4.5,3,2.4,1.5)}}
