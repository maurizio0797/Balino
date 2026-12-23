'use strict';
// ===== Lebendige Welt: Begleiter hinter der Figur, sichtbare wilde Animos, zahme Animos in Städten =====
const LEB=(()=>{const{sin,cos,PI,abs,min,max,hypot,floor}=Math,YAW=[0,-PI/2,PI/2,PI],hat3=()=>!!GL&&M3.ok&&typeof W3!='undefined'&&!!W3;
let L=[],F=null,area=null,grp=null,arten=[],tS=0,tA=0,lastP='',tr=[];
const TAME={0:[58,79,9],2:[0,61,94],4:[119,6,67],7:[113,3,64],9:[97,50,125],11:[24,88,28],13:[73,11,17],15:[76,33,31],18:[107,82,54],21:[85,121,35]};
// Wesensart in der Wildnis: aus den Werten der Art abgeleitet, damit sie erlernbar ist
const art=s=>{const p=SP[s];if(p.t1==8||p.t2==8)return(s%2)?'wild':'neugierig';if(p.def>p.spd*1.25)return'schläft';if(p.spd>p.atk*1.12)return'scheu';if(p.atk>p.def*1.15&&p.st>1||p.st==3)return'wild';return['neugierig','bummelt','scheu','schläft'][s%4]};
const hgt=s=>{const p=SP[s];return p.st>=3?1.3:p.st==2?1.06:p.ev||p.hp<44?.82:.96};
const on=()=>hat3()&&!(G&&G.klas);
function unit(s,hu,x,y,k){const m=M3.getW(s,hu),b=m.bx,h=max(.2,b.max.y-Math.min(0,b.min.y)),w=max(b.max.x-b.min.x,(b.max.z-b.min.z)*.8),H=hgt(s)*(k=='f'?.94:k=='w'?1.16:1),sc=min(H/h,(H*1.4+.14)/w),wr=new THREE.Group(),sh_=new THREE.Mesh(new THREE.PlaneGeometry(1,.5),new THREE.MeshBasicMaterial({map:glTex('chsh',timg('chsh',32,16,()=>{})),transparent:true,depthWrite:false}));
 wr.add(m.g);wr.rotation.x=-.2;m.g.position.set(0,-Math.min(0,b.min.y)*sc,0);m.g.scale.setScalar(sc);sh_.rotation.x=-PI/2;sh_.renderOrder=1;const sw=w*sc*1.25;sh_.scale.set(sw,sw*.9,1);grp.add(wr,sh_);
 return{s,g:hu,k,m,wr,sh:sh_,sc,h:h*sc,x,y,X:x,Y:y,fx:x,fy:y,p:1,d:ri(0,3),yaw:0,act:'idle',ta:0,t0:rnd()*9,in:0,wait:rnd()*1500,spd:380,em:null}}
function weg(u){if(!u)return;grp&&grp.remove(u.wr,u.sh);u.sh.geometry.dispose();u.sh.material.dispose();u.m.g.scale.setScalar(1);u.m.g.position.set(0,0,0);u.wr.remove(u.m.g);u.m.used=0}
const frei=(x,y)=>!solid(x,y)&&A.o[y*A.w+x]!='D'&&A.o[y*A.w+x]!='X'&&!Object.values(A.gates).some(t=>hypot(t.x-x,t.y-y)<2)&&!L.some(u=>u.x==x&&u.y==y);
const gras=(x,y)=>A.cave?A.g[y*A.w+x]!='w':A.o[y*A.w+x]=='g';
const lead=()=>G&&!G.nof&&G.party.find(m=>m.hp>0);
// drei Arten je Besuch; eine Kette zieht dieselbe Art an
// gesuchte Arten offener Aufträge sind immer dabei
const such=s=>qst('nebel')==1&&s==28||qst('wind')==1&&SP[s].t1==7||qst('volt')==1&&SP[s].t1==4;
function wahl(){const e=A.def.enc.slice(),o=[],k=e.findIndex(q=>such(q[0]));if(k>=0)o.push(e.splice(k,1)[0]);while(e.length&&o.length<3){let t=0;e.forEach(q=>t+=q[1]*(G.ch&&chainHas(q[0])?3:1));let r=rnd()*t;for(let i=0;i<e.length;i++){r-=e[i][1]*(G.ch&&chainHas(e[i][0])?3:1);if(r<=0){o.push(e.splice(i,1)[0]);break}}}return o}
const chainHas=s=>G.ch&&(G.ch.s==s||evoAt(s,A.def.lv[1])==G.ch.s);
function reset(){L.forEach(weg);L=[];weg(F);F=null;if(grp)GL.scene.remove(grp);grp=new THREE.Group();GL.scene.add(grp);area=A;tS=0;arten=[];lastP='';
 if(A.def.k=='town'&&TAME[A.id]){const c=[];for(let i=0;i<A.w*A.h;i++){const x=i%A.w,y=i/A.w|0;if(A.reach&&A.reach[i]&&A.g[i]=='.'&&frei(x,y)&&y>4&&y<A.h-4)c.push([x,y])}TAME[A.id].concat(A.id==0?[]:TAME[A.id][0]).forEach((s,i)=>{if(!c.length)return;let q=c[ri(0,c.length-1)];for(let n=0;n<30&&L.some(u=>hypot(u.x-q[0],u.y-q[1])<6);n++)q=c[ri(0,c.length-1)];const u=unit(s,0,q[0],q[1],'t');u.mood='zahm';L.push(u)})}
 else if(A.def.enc&&on())arten=wahl()}
function spawn(){if(!arten.length||!G.party.length)return;const lim=AQ.lv>2?2:4;if(L.length>=lim)return;const c=[];for(let y=max(1,P.y-8);y<=min(A.h-2,P.y+7);y++)for(let x=max(1,P.x-8);x<=min(A.w-2,P.x+8);x++){const d=hypot(x-P.x,y-P.y);if(d<4.2||d>9.5||!gras(x,y)||!frei(x,y)||A.reach&&!A.reach[y*A.w+x]||L.some(u=>hypot(u.x-x,u.y-y)<2.5))continue;c.push([x,y])}if(!c.length)return;
 let t=0;arten.forEach(e=>t+=e[1]);let r=rnd()*t,s=arten[0][0];for(const e of arten){r-=e[1];if(r<=0){s=e[0];break}}
 const m=wildUp(mkMon(s,ri(A.def.lv[0],A.def.lv[1]))),[x,y]=c[ri(0,c.length-1)];if(!M3.has(m.s))return;const u=unit(m.s,m.g||0,x,y,'w');u.mon=m;u.mood=art(m.s);u.hx=x;u.hy=y;if(u.mood=='schläft')u.wait=1e9;L.push(u);if(m.g){sfx('gold');emo(u,'*',4000)}}
function emo(u,k,ms=1300){u.em={k,t:tick,ms}}
function go(u,x,y,sp){u.fx=u.X;u.fy=u.Y;u.x=x;u.y=y;u.p=0;u.spd=sp;u.d=dirOf([x-u.fx>.3?1:x-u.fx<-.3?-1:0,y-u.fy>.3?1:y-u.fy<-.3?-1:0])}
function denk(u,dt){u.wait-=dt;const dx=P.x-u.x,dy=P.y-u.y,d=hypot(dx,dy);
 if(u.k=='t'){if(u.wait>0)return;u.wait=900+rnd()*2600;const k=ri(0,3),x=u.x+DX[k],y=u.y+DY[k];if(rnd()<.6&&frei(x,y)&&A.g[y*A.w+x]!='w'&&!(x==P.x&&y==P.y))go(u,x,y,520);else{u.d=k;if(rnd()<.25){u.act='look';u.ta=900}}return}
 const lauf=P.mv>0&&(!!K.b!=!!CFG.run),r=u.mood=='wild'?4.5:u.mood=='neugierig'?4:u.mood=='scheu'?(lauf?4.6:2.3):0;
 if(r&&d<r&&!u.seen&&!busy){u.seen=1;u.wait=u.mood=='wild'?420:300;emo(u,u.mood=='neugierig'?'?':'!');u.d=abs(dx)>abs(dy)?(dx<0?1:2):(dy<0?3:0);u.act='look';u.ta=420;return}
 if(u.seen&&d>7){u.seen=0}
 if(u.wait>0)return;
 const step=(tx,ty,sp,any)=>{let o=null,bd=1e9;for(let k=0;k<4;k++){const x=u.x+DX[k],y=u.y+DY[k];if(!frei(x,y)||!(any||gras(x,y))||hypot(x-u.hx,y-u.hy)>6)continue;const e=hypot(tx-x,ty-y);if(e<bd){bd=e;o=[x,y]}}if(o)go(u,o[0],o[1],sp);return!!o};
 if(u.seen&&u.mood=='wild'){u.wait=40;if(!step(P.x,P.y,300,1))u.wait=500;return}
 if(u.seen&&u.mood=='neugierig'){u.wait=d<2.2?700:260;if(d>1.5)step(P.x,P.y,520,1);else{u.d=abs(dx)>abs(dy)?(dx<0?1:2):(dy<0?3:0);if(!u.nah){u.nah=1;emo(u,'n')}}return}
 if(u.seen&&u.mood=='scheu'){u.wait=30;if(!step(u.x-dx*3,u.y-dy*3,210,1)||d>6){u.wait=300;if(d>4.5){u.fort=1}}return}
 if(u.mood=='schläft')return;
 u.wait=700+rnd()*2600;const k=ri(0,3),x=u.x+DX[k],y=u.y+DY[k];if(frei(x,y)&&gras(x,y))go(u,x,y,560);else u.d=k}
async function meet(u,sich){const i=L.indexOf(u);if(i<0)return;L.splice(i,1);const hin=u.mood=='schläft'||(!sich&&!u.seen&&u.d==P.dir);let adv=hin?1:sich?-1:0;if(sich&&u.mood!='wild')adv=0;emo(u,'!',900);L.push(u);sfx('al');u.act='look';u.ta=500;await sleep(320);const r=await battle({team:[u.mon],adv});const j=L.indexOf(u);if(j>=0){L.splice(j,1);weg(u)}tS=-2500;return r}
const at=(x,y)=>L.find(u=>u.k=='w'&&u.x==x&&u.y==y&&!u.fort);
// Begleiter folgt genau der Spur der Figur
function folge(dt){const m=lead(),key=m?m.s+'|'+(m.g||0):'';if(!m||!M3.has(m.s)){if(F){weg(F);F=null}return}
 if(!F||F.key!=key){let x=P.x-DX[P.dir],y=P.y-DY[P.dir];if(F){x=F.x;y=F.y;weg(F)}else if(solid(x,y))x=P.x,y=P.y;F=unit(m.s,m.g||0,x,y,'f');F.key=key;F.d=P.dir;F.yaw=YAW[P.dir];F.P=''}
 if(P.mv<=0&&hypot(F.x-P.x,F.y-P.y)>1.6){let x=P.x-DX[P.dir],y=P.y-DY[P.dir];if(solid(x,y))x=P.x,y=P.y;F.x=F.X=x;F.y=F.Y=y}
 F.mon=m;const pk=P.x+','+P.y;if(P.mv>0){if(F.P!=pk+P.tx+P.ty){F.P=pk+P.tx+P.ty;F.fx=F.X;F.fy=F.Y;F.sw=F.x==P.tx&&F.y==P.ty;F.x=P.x;F.y=P.y;if(F.x!=F.fx||F.y!=F.fy)F.d=dirOf([Math.sign(Math.round(F.x-F.fx)),Math.sign(Math.round(F.y-F.fy))])}const k=P.mv,o=F.sw?sin(k*PI)*.42:0;F.X=F.fx+(F.x-F.fx)*k+(F.fx==F.x?o:0);F.Y=F.fy+(F.y-F.fy)*k+(F.fy==F.y?o:0);F.go=1;F.still=0}
 else{F.X=F.x;F.Y=F.y;F.go=0;F.still=(F.still||0)+dt;if(F.still>500){const dx=P.x-F.x,dy=P.y-F.y;if(dx||dy)F.d=abs(dx)>abs(dy)?(dx<0?1:2):(dy<0?3:0)}
  if(F.still>9000&&F.still-dt<=9000){F.act='look';F.ta=900;emo(F,m.fr>50?'h':'n')}}
 F.wr.visible=F.sh.visible=!(F.x==P.x&&F.y==P.y&&!P.mv)}
function tick_(dt){if(!hat3()||!G||mode!='world')return;if(area!==A||grp.parent!==GL.scene)reset();const ruh=busy||UI.length,t=tick/1000;
 folge(dt);
 if(arten.length&&!ruh){tS+=dt;if(tS>(L.length<2?500:1700)){tS=0;spawn()}tA+=dt;if(tA>80000){tA=0;arten=wahl()}}
 for(let i=L.length-1;i>=0;i--){const u=L[i];if(u.p<1){u.p=min(1,u.p+dt/u.spd);u.X=u.fx+(u.x-u.fx)*u.p;u.Y=u.fy+(u.y-u.fy)*u.p}else if(!ruh)denk(u,dt);
  if(u.k=='w'){const d=hypot(u.X-P.x,u.Y-P.y);if(u.fort){u.in-=dt/350;if(u.in<=0){L.splice(i,1);weg(u);continue}}else if(d>13){L.splice(i,1);weg(u);continue}
   if(!ruh&&!P.mv&&alive().length&&d<.55&&!u.fort){run(()=>meet(u,1));break}}}
 for(const u of F?L.concat(F):L){if(!u.fort)u.in=min(1,u.in+dt/300);let dy=(YAW[u.d]-u.yaw)%(2*PI);if(dy>PI)dy-=2*PI;if(dy<-PI)dy+=2*PI;u.yaw+=dy*min(1,dt/110);if(u.ta>0){u.ta-=dt;if(u.ta<=0)u.act='idle'}
  const vis_=abs(u.X+.5-GL.cx)<XR&&u.Y-GL.cz<NR&&GL.cz-u.Y<FR-3;if(u!==F||F.wr.visible){u.wr.visible=u.sh.visible=vis_;if(!vis_)continue}
  const mv=u===F?F.go:u.p<1,ho=mv?abs(sin(t*(u===F&&P.mv?11:8)+u.t0))*.07:0;
  M3.pose(u.m,u.s,{act:u.mood=='schläft'&&!u.seen?'idle':mv?'move':u.act,p:u.ta>0?1-u.ta/900:0,t:(u.mood=='schläft'?.4:1)*t+u.t0});if(u.mood=='schläft')u.m.blink(true);
  u.m.g.rotation.y=u.yaw;const s=u.in*(1+(u.mood=='schläft'?.02*sin(t*1.6+u.t0):0));u.wr.scale.set(u.in,s,u.in);u.wr.position.set(u.X+.5,ho+(u.k=='w'&&!A.cave?.17:0),u.Y+.66);u.sh.position.set(u.X+.56,.075,u.Y+.7);u.sh.material.opacity=u.in}
 // Passanten drehen sich zur Figur
 if(!ruh&&!P.mv&&lastP!=P.x+','+P.y){lastP=P.x+','+P.y;for(const n of A.npcs)if(!n.tr&&vis(n)&&A.def.k=='town'){const dx=P.x-n.x,dy=P.y-n.y,d=abs(dx)+abs(dy);if(d>0&&d<3&&abs(dx)!=abs(dy))n.dir=abs(dx)>abs(dy)?(dx<0?1:2):(dy<0?3:0)}}}
// Gefühle als kleine Zeichen über dem Kopf
const herzP=(x,y,r)=>{g.beginPath();g.moveTo(x,y+r*.9);g.bezierCurveTo(x-r*1.5,y-r*.2,x-r*.8,y-r*1.2,x,y-r*.35);g.bezierCurveTo(x+r*.8,y-r*1.2,x+r*1.5,y-r*.2,x,y+r*.9)};
function note(x,y,r,c){g.fillStyle=c;g.strokeStyle=c;g.lineWidth=r*.28;g.beginPath();g.ellipse(x-r*.3,y+r*.6,r*.5,r*.38,-.4,0,7);g.fill();g.beginPath();g.moveTo(x+r*.12,y+r*.5);g.lineTo(x+r*.12,y-r);g.quadraticCurveTo(x+r*.8,y-r*.7,x+r*.7,y);g.stroke()}
function draw(){if(!hat3()||mode!='world'||!A)return;const all=F&&F.wr.visible?L.concat(F):L;for(const u of all){if(!u.wr.visible)continue;if(u.mood=='schläft'&&!u.em){const k=(tick/1600+u.t0)%1,[x,y]=glProj(u.X+.5+k*.25,u.h+.2+k*.4,u.Y+.6);g.globalAlpha=sin(k*PI);g.font='900 '+(11+k*6)+'px Alegreya Sans,sans-serif';g.lineWidth=3;g.strokeStyle='#14233a';g.fillStyle='#fff';g.strokeText('z',x,y);g.fillText('z',x,y);g.globalAlpha=1}
  if(u.g&&hsh(floor(tick/160),u.s,5)<.8){const n=floor(tick/160),[x,y]=glProj(u.X+.5+(hsh(n,1,7)-.5)*.9,hsh(n,2,7)*u.h,u.Y+.7);star4(x,y,3+hsh(n,3,7)*5,u.g==2?'#dfe8ff':'#ffe88a',0)}
  const e=u.em;if(!e)continue;const k=(tick-e.t)/e.ms;if(k>1){u.em=null;continue}const[x,y0]=glProj(u.X+.5,u.h+.38,u.Y+.6),y=y0-9,q=min(1,k*7)*(k>.85?(1-k)/.15:1);g.save();g.translate(x,y);g.scale(q,q);g.fillStyle='#fffaf0';g.strokeStyle='#17283c';g.lineWidth=1.7;g.beginPath();g.ellipse(0,0,12.5,11.5,0,0,7);g.fill();g.stroke();g.beginPath();g.moveTo(-3,10.5);g.lineTo(0,16);g.lineTo(4,10);g.fillStyle='#fffaf0';g.fill();
  if(e.k=='h'){herzP(0,0,6);g.fillStyle='#e8506a';g.fill()}else if(e.k=='n')note(0,-1,6.5,'#2a7a86');else if(e.k=='*')star4(0,0,8,'#e8a820',0);else{g.fillStyle=e.k=='!'?'#d8402e':'#2a6a8a';g.font='900 17px Alegreya Sans,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(e.k,0,1);g.textAlign='left'}g.restore()}}
const FREU=['schmiegt sich an dich.','summt leise seinen Ton.','stupst deine Hand an.','hüpft vor Freude.','schließt genüsslich die Augen.'],NEU=['schaut dich neugierig an.','ist noch etwas schüchtern.','riecht an deinen Schuhen.'];
async function hand(){const x=P.x+DX[P.dir],y=P.y+DY[P.dir];if(F&&F.wr.visible&&F.x==x&&F.y==y){const m=F.mon;F.d=3-P.dir;F.act='look';F.ta=1000;LAUT(m.s);emo(F,'h',1800);if(!m.pt||(G.pt||0)-m.pt>90000){m.pt=G.pt||1;bond(m,4)}const f=m.fr||0,n=mname(m);
   await say(n+' '+(m.hp<stats(m).hp*.35?'sieht müde aus. Es braucht eine Pause.':f<30?NEU[ri(0,2)]:f<75?FREU[ri(0,4)]:['vertraut dir ganz und gar.','passt seinen Ton deinem Herzschlag an.','würde dir überallhin folgen.'][ri(0,2)])+'\nBindung: '+'♥'.repeat(herz(m))+'♡'.repeat(5-herz(m)));return true}
 const u=L.find(u=>u.k=='t'&&(u.x==x&&u.y==y||hypot(u.X-x,u.Y-y)<.6));if(u){u.d=3-P.dir;u.wait=2500;u.act='look';u.ta=1000;LAUT(u.s);emo(u,'h',1700);dex(u.s,1);await say(SP[u.s].n+' '+FREU[ri(0,4)]);return true}
 const w=at(x,y);if(w){await meet(w,0);return true}return false}
const vorn=()=>{const x=P.x+DX[P.dir],y=P.y+DY[P.dir];return F&&F.wr.visible&&F.x==x&&F.y==y||L.some(u=>u.x==x&&u.y==y)};
return{get grp(){return grp},on,at,meet,tick:tick_,draw,hand,vorn,emo,note,reset:()=>{area=null},get F(){return F},get L(){return L},art}})();
// ===== Einbau in Welt und Ansicht =====
if(typeof W3!='undefined'&&W3){const _f=W3.frame;W3.frame=(dt,px,py)=>{_f(dt,px,py);try{LEB.tick(dt)}catch(e){console.error(e)}}}
{const _d=drawWorldGL;drawWorldGL=dt=>{const t=performance.now();_d(dt);LEB.draw();AQ.tick(dt,performance.now()-t)};
 const _i=interact;interact=async()=>{const x=P.x+DX[P.dir],y=P.y+DY[P.dir];if(!npcAt(x,y)&&await LEB.hand())return;return _i()}}
// ===== Bildqualität passt sich an: erst Leuchten aus, dann weniger Ferne und Animos =====
const AQ={lv:0,n:0,s:0,tick(dt){if(CFG.gq||document.hidden)return;this.s+=dt;if(++this.n<15||this.s<1700&&this.s<47*this.n)return;const m=this.s/this.n;const lv0=this.lv;this.n=this.s=0;if(m>34&&this.lv<3)this.lv=Math.min(3,this.lv+(m>47?2:1));else if(m<19&&this.lv>0&&!this.war)this.lv--,this.war=1;if(this.lv!=lv0)glSize()},get low(){return CFG.gq==2||!CFG.gq&&this.lv>1},get sk(){return !CFG.gq&&this.lv==1?.72:1}};
