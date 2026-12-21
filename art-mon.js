'use strict';
// ===== Animo-Zeichner v2: handgebaute Kreaturen, je Art ein eigenes Rezept =====
const _AM=(()=>{
const TAU=Math.PI*2,{sin,cos,PI,abs,min,max,hypot}=Math;
let g,R;
// ---------- Farben ----------
const hx=c=>{if(c.length==4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const n=parseInt(c.slice(1,7),16);return[n>>16,n>>8&255,n&255]};
const mix=(a,b,t)=>{const A=hx(a),B=hx(b),f=i=>Math.round(A[i]+(B[i]-A[i])*t);return'#'+(0x1000000+(f(0)<<16)+(f(1)<<8)+f(2)).toString(16).slice(1)};
const al=(c,a)=>{const[r,q,b]=hx(c);return`rgba(${r},${q},${b},${a})`};
const OL=c=>sh(mix(c,'#1e1034',.5),-.6),SHD=c=>sh(mix(c,'#3a2470',.3),-.2),LIT=c=>mix(c,'#fff8e4',.42);
// ---------- Pfade ----------
function parse(p){const P=[],F=[];let s=0;for(let i=0;i<p.length;){if(p[i]==='k'){s=1;i++;continue}P.push(p[i],p[i+1]);F.push(s);s=0;i+=2}return[P,F]}
function crv(p,closed=true){const[P,F]=parse(p),n=P.length/2,id=i=>closed?(i%n+n)%n:max(0,min(n-1,i));
 g.moveTo(P[0],P[1]);for(let i=0;i<(closed?n:n-1);i++){const a=id(i-1),b=id(i),c=id(i+1),d=id(i+2),t1=F[b]?0:1/6,t2=F[c]?0:1/6;
  g.bezierCurveTo(P[2*b]+(P[2*c]-P[2*a])*t1,P[2*b+1]+(P[2*c+1]-P[2*a+1])*t1,P[2*c]-(P[2*d]-P[2*b])*t2,P[2*c+1]-(P[2*d+1]-P[2*b+1])*t2,P[2*c],P[2*c+1])}
 if(closed)g.closePath()}
function tr(p,x,y,a=0,sx=1,sy=sx){const o=[],c=cos(a),s=sin(a);for(let i=0;i<p.length;){if(p[i]==='k'){o.push('k');i++;continue}const u=p[i]*sx,v=p[i+1]*sy;o.push(x+u*c-v*s,y+u*s+v*c);i+=2}return o}
function samp(p,N){const n=p.length/2,P=i=>{i=max(0,min(n-1,i));return[p[2*i],p[2*i+1]]},o=[];
 for(let k=0;k<=N;k++){const u=k/N*(n-1),i=min(n-2,Math.floor(u)),t=u-i,a=P(i-1),b=P(i),c=P(i+1),d=P(i+2);
  const f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([f(0),f(1)])}return o}
function tube(sp,w,N=30){const s=samp(sp,N),L=[],Q=[],W=typeof w=='function'?w:t=>{const u=t*(w.length-1),i=min(w.length-2,Math.floor(u));return w[i]+(w[i+1]-w[i])*(u-i)};
 for(let k=0;k<=N;k++){const a=s[max(0,k-1)],b=s[min(N,k+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,ww=W(k/N);
  L.push([s[k][0]+nx*ww,s[k][1]+ny*ww]);Q.push([s[k][0]-nx*ww,s[k][1]-ny*ww])}return{L,R:Q,s,W}}
const pE=(x,y,rx,ry,r=0)=>()=>{g.moveTo(x+rx*cos(r),y+rx*sin(r));g.ellipse(x,y,max(.1,rx),max(.1,ry),r,0,TAU)};
const pC=(p,cl=true)=>()=>crv(p,cl);
const pP=p=>()=>{g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath()};
const pT=(sp,w,N=30)=>()=>{const t=tube(sp,w,N),n=t.L.length-1,an=(P,C)=>Math.atan2(P[1]-C[1],P[0]-C[0]);g.moveTo(t.L[0][0],t.L[0][1]);t.L.forEach(p=>g.lineTo(p[0],p[1]));
 const we=t.W(1),w0=t.W(0);if(we>.3){const a0=an(t.L[n],t.s[n]);g.arc(t.s[n][0],t.s[n][1],we,a0,a0-PI,true)}for(let i=n;i>=0;i--)g.lineTo(t.R[i][0],t.R[i][1]);if(w0>.3){const a0=an(t.R[0],t.s[0]);g.arc(t.s[0][0],t.s[0][1],w0,a0,a0-PI,true)}g.closePath()};
const pM=(...ps)=>()=>ps.forEach(p=>p());
const off=(path,dx,dy,s=1,cx=48,cy=48)=>()=>{g.save();g.translate(dx,dy);if(s!=1){g.translate(cx,cy);g.scale(s,s);g.translate(-cx,-cy)}path();g.restore()};
// ---------- Schattierte Form ----------
// Kontur (variabel, unten rechts dicker), Grundfarbe, Textur, Schattenform, Lichtform, Rim-Light
function S(path,c,o={}){const ol=o.ol||OL(c),lw=o.lw??2;g.save();g.lineJoin=g.lineCap='round';
 if(lw){g.strokeStyle=ol;g.lineWidth=lw;g.beginPath();path();g.stroke();g.lineWidth=lw*.95;g.beginPath();off(path,.35,.5)();g.stroke()}
 g.beginPath();path();g.fillStyle=o.fill||c;g.fill();g.clip();
 if(o.in)o.in();
 const d=o.d??2.4,sc=o.sc||SHD(c);
 if(d){g.beginPath();path();off(path,-d*.55,-d)();g.fillStyle=o.sa?al(sc,o.sa):sc;g.fill('evenodd');
  const d2=d*.4;g.beginPath();path();off(path,-d2*.5,-d2)();g.fillStyle=al(sh(sc,-.3),.45);g.fill('evenodd')}
 if(o.post0)o.post0();
 const e=o.e??d*.75;if(e){g.beginPath();path();off(path,e*.6,e)();g.fillStyle=al(o.lc||LIT(c),o.la??.8);g.fill('evenodd')}
 if(o.rim!==0){g.beginPath();off(path,-.8,-1)();g.strokeStyle=al(o.rc||mix(c,'#d8f0ff',.55),o.rim??.55);g.lineWidth=.9;g.stroke()}
 if(o.post)o.post();g.restore()}
const L=(p,c,w=1,cl=false)=>{g.save();g.lineJoin=g.lineCap='round';g.beginPath();crv(p,cl);g.strokeStyle=c;g.lineWidth=w;g.stroke();g.restore()};
const F=(path,c)=>{g.beginPath();path();g.fillStyle=c;g.fill()};
function soft(x,y,rx,ry,c,a=.5,a2=0){g.save();g.translate(x,y);g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx);q.addColorStop(0,al(c,a));q.addColorStop(1,al(c,a2));g.fillStyle=q;g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore()}
const gsh=(x,rx,y=88,ry)=>{ry=ry||min(rx*.22,5);soft(x,y,rx,ry,'#1a1028',.42);soft(x,y,rx*.6,ry*.6,'#1a1028',.25)};
function glow(x,y,r,c,a=.55){g.save();g.globalCompositeOperation='source-over';soft(x,y,r,r,c,a);g.restore()}
function spark(x,y,s,c='#fff',a=0){g.save();g.translate(x,y);g.rotate(a);soft(0,0,s*1.6,s*1.6,c,.35);g.fillStyle=c;g.beginPath();for(let i=0;i<8;i++){const r=i%2?s*.22:s,t=i*PI/4;g.lineTo(cos(t)*r,sin(t)*r)}g.fill();g.restore()}
function hl(x,y,rx,ry,r=0,a=.85){el(g,x,y,rx,ry,`rgba(255,255,255,${a})`,0,r)}
// ---------- Augen ----------
// m: 0 niedlich, 1 ruhig, 2 grimmig, 3 halb geschlossen/geheimnisvoll; far = abgewandtes Auge
function eyeO(x,y,r,o={}){const far=o.far,h=o.h??1.12,ic=o.ic||'#3a6ad0',m=o.m??0,ry=r*h,olc=o.ol||'#1a1226';
 g.save();g.translate(x,y);if(o.rot)g.rotate(o.rot);g.scale(far?.74:1,1);
 if(o.glow){soft(0,0,r*2.6,r*2.6,o.glow,.5)}
 g.fillStyle=olc;g.beginPath();g.ellipse(0,0,r+r*.2,ry+r*.2,0,0,TAU);g.fill();
 g.save();g.beginPath();g.ellipse(0,0,r,ry,0,0,TAU);g.clip();g.fillStyle=o.sc||'#fbf9ff';g.fill();
 const lx=(o.lx??-.22)*r,ly=(o.ly??.08)*r,ir=r*(o.ir??.74);
 if(o.solid){const q=g.createRadialGradient(lx,ly,0,lx,ly,r*1.2);q.addColorStop(0,'#ffffff');q.addColorStop(.35,mix(ic,'#ffffff',.5));q.addColorStop(1,ic);g.fillStyle=q;g.fillRect(-r*2,-r*2,r*4,r*4)}
 else{const q=g.createRadialGradient(lx,ly+ir*.35,ir*.05,lx,ly,ir);q.addColorStop(0,mix(ic,'#ffffff',.55));q.addColorStop(.5,ic);q.addColorStop(1,sh(ic,-.55));
  g.fillStyle=q;g.beginPath();g.ellipse(lx,ly,ir,ir*1.06,0,0,TAU);g.fill();g.strokeStyle=sh(ic,-.65);g.lineWidth=r*.1;g.stroke();
  g.strokeStyle=al(mix(ic,'#ffffff',.7),.35);g.lineWidth=r*.05;for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(lx+cos(a)*ir*.5,ly+sin(a)*ir*.5);g.lineTo(lx+cos(a)*ir*.88,ly+sin(a)*ir*.88);g.stroke()}
  g.fillStyle=o.pc||'#0c0816';g.beginPath();if(o.pup=='s')g.ellipse(lx,ly,ir*.2,ir*.82,0,0,TAU);else g.ellipse(lx,ly,ir*.46,ir*.5,0,0,TAU);g.fill()}
 g.fillStyle='rgba(25,10,50,.3)';g.beginPath();g.ellipse(0,-ry*1.1,r*1.4,ry*.62,0,0,TAU);g.fill();
 let[a,b]=o.lid||[[-1.1,-1.1],[-.62,-.62],[-.12,-.8],[-.2,-.2]][m];if(far)[a,b]=[b,a];const mid=(a+b)/2-.15;
 if(a>-1||b>-1){g.fillStyle=o.sk||'#666';g.beginPath();g.moveTo(-r*1.3,-ry*1.4);g.lineTo(-r*1.3,a*ry);g.quadraticCurveTo(0,mid*ry,r*1.3,b*ry);g.lineTo(r*1.3,-ry*1.4);g.fill();
  g.strokeStyle=olc;g.lineWidth=r*.3;g.beginPath();g.moveTo(-r*1.3,a*ry);g.quadraticCurveTo(0,mid*ry,r*1.3,b*ry);g.stroke()}
 const hy=max(ly-ir*.42,((a+b)/2)*ry+ir*.42);g.fillStyle='#fff';g.beginPath();g.ellipse(lx-ir*.32,hy,ir*.3,ir*.26,-.4,0,TAU);g.fill();
 g.beginPath();g.arc(lx+ir*.35,ly+ir*.42,ir*.12,0,TAU);g.fill();
 g.restore();if(a<=-1&&b<=-1){g.strokeStyle=olc;g.lineWidth=r*.28;g.beginPath();g.ellipse(0,0,r+r*.05,ry+r*.05,0,PI*1.1,PI*1.9);g.stroke()}
 g.restore()}
// ---------- Augen 2.0: jede Art bekommt ihren eigenen Augentyp (EST[id]) ----------
let ES=null;const EST={};
const ESH={
 o:h=>g.ellipse(0,0,1,h,0,0,TAU),
 tall:h=>g.ellipse(0,0,.8,h*1.24,0,0,TAU),
 wide:h=>g.ellipse(0,0,1.2,h*.78,0,0,TAU),
 alm:h=>{g.moveTo(-1.3,.15*h);g.quadraticCurveTo(-.1,-1.35*h,1.3,-.25*h);g.quadraticCurveTo(.2,1.15*h,-1.3,.15*h)},
 tri:h=>{g.moveTo(-1.25,.1*h);g.lineTo(1.2,-.95*h);g.quadraticCurveTo(1.4,.5*h,.3,.85*h);g.quadraticCurveTo(-.8,.8*h,-1.25,.1*h)},
 half:h=>{g.moveTo(-1.15,-.4*h);g.lineTo(1.15,-.4*h);g.quadraticCurveTo(1.1,.95*h,0,.95*h);g.quadraticCurveTo(-1.1,.95*h,-1.15,-.4*h)},
 dome:h=>{g.moveTo(-1.1,.6*h);g.quadraticCurveTo(-1.15,-1*h,0,-1*h);g.quadraticCurveTo(1.15,-1*h,1.1,.6*h);g.quadraticCurveTo(0,.92*h,-1.1,.6*h)},
 sq:h=>{const a=.95,b=.85*h,q=.3;g.moveTo(-a+q,-b);g.lineTo(a-q,-b);g.quadraticCurveTo(a,-b,a,-b+q);g.lineTo(a,b-q);g.quadraticCurveTo(a,b,a-q,b);g.lineTo(-a+q,b);g.quadraticCurveTo(-a,b,-a,b-q);g.lineTo(-a,-b+q);g.quadraticCurveTo(-a,-b,-a+q,-b)},
 cat:h=>{g.moveTo(-1.2,.35*h);g.quadraticCurveTo(-.6,-1*h,1.4,-.85*h);g.quadraticCurveTo(1.1,.9*h,-.2,.9*h);g.quadraticCurveTo(-.9,.85*h,-1.2,.35*h)},
 dia:h=>{g.moveTo(-1.25,0);g.lineTo(0,-1.05*h);g.lineTo(1.25,0);g.lineTo(0,1.05*h);g.closePath()},
 drop:h=>{g.moveTo(-.2,-1.2*h);g.quadraticCurveTo(1.1,-.2*h,.9,.5*h);g.quadraticCurveTo(.5,1.05*h,-.1,1*h);g.quadraticCurveTo(-1,.9*h,-.95,.2*h);g.quadraticCurveTo(-.9,-.5*h,-.2,-1.2*h)},
 slot:h=>{const a=1.25,b=.42*h;g.moveTo(-a+b,-b);g.lineTo(a-b,-b);g.arc(a-b,0,b,-PI/2,PI/2);g.lineTo(-a+b,b);g.arc(-a+b,0,b,PI/2,PI*1.5)}
};
function epup(k,px,py,s,c){g.fillStyle=c;g.beginPath();
 if(k=='s')g.ellipse(px,py,s*.36,s*1.75,0,0,TAU);
 else if(k=='h'){g.moveTo(px-s*1.7,py-s*.42);g.lineTo(px+s*1.7,py-s*.42);g.quadraticCurveTo(px+s*2.1,py,px+s*1.7,py+s*.42);g.lineTo(px-s*1.7,py+s*.42);g.quadraticCurveTo(px-s*2.1,py,px-s*1.7,py-s*.42)}
 else if(k=='star'){for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,q=i%2?s*.6:s*1.45;g.lineTo(px+cos(a)*q,py+sin(a)*q)}}
 else if(k=='plus'){const a=s*.42,b=s*1.3;g.rect(px-a,py-b,a*2,b*2);g.rect(px-b,py-a,b*2,a*2)}
 else if(k=='dia'){g.moveTo(px,py-s*1.5);g.lineTo(px+s*.8,py);g.lineTo(px,py+s*1.5);g.lineTo(px-s*.8,py)}
 else if(k=='sq')g.rect(px-s*.85,py-s*.85,s*1.7,s*1.7);
 else if(k=='heart'){const q=s*1.2;g.moveTo(px,py+q);g.bezierCurveTo(px-q*1.6,py-q*.2,px-q*.6,py-q*1.3,px,py-q*.4);g.bezierCurveTo(px+q*.6,py-q*1.3,px+q*1.6,py-q*.2,px,py+q)}
 else if(k=='x'){g.save();g.strokeStyle=c;g.lineWidth=s*.6;g.lineCap='round';g.beginPath();g.moveTo(px-s,py-s);g.lineTo(px+s,py+s);g.moveTo(px+s,py-s);g.lineTo(px-s,py+s);g.stroke();g.restore();return}
 else if(k=='w')g.ellipse(px,py,s*1.5,s*.8,0,0,TAU);
 else if(k=='none')return;
 else g.ellipse(px,py,s,s*1.08,0,0,TAU);
 g.fill()}
function eyeN(x,y,r,o,E){const far=o.far,ic=E.ic||o.ic||'#3a6ad0',olc=E.ol||o.ol||'#1a1226',h=E.h??o.h??1.1,k=E.k||'iris',shp=ESH[E.s||'o'],m=E.m??o.m??0;
 let[a,b]=o.lid||E.lid||[[-1.1,-1.1],[-.62,-.62],[-.12,-.8],[-.2,-.2]][m];if(far)[a,b]=[b,a];
 const dir=a>b+.05?1:b>a+.05?-1:far?-1:1,P=()=>{g.beginPath();g.scale(dir,1);shp(h);g.scale(dir,1)};
 const lx=o.lx??E.lx??-.2,ly=o.ly??E.ly??.08,pc=E.pc||o.pc||'#120c1c',pk=E.pup||(o.pup=='s'?'s':'r');
 g.save();g.translate(x,y);if(o.rot)g.rotate(o.rot);r*=E.sz||1;g.scale(r*(far?.76:1),r);g.lineJoin=g.lineCap='round';
 const gl=E.glow||o.glow;if(gl){const q=g.createRadialGradient(0,0,0,0,0,2.8);q.addColorStop(0,al(gl,.6));q.addColorStop(1,al(gl,0));g.fillStyle=q;g.beginPath();g.arc(0,0,2.8,0,TAU);g.fill()}
 g.strokeStyle=olc;g.lineWidth=E.ow??.3;P();g.stroke();
 g.save();P();g.clip();g.fillStyle=E.sc||o.sc||'#ffffff';g.fillRect(-3,-3,6,6);
 let ir=o.ir??E.ir??({iris:.72,big:.98,dot:.36,ring:.92}[k]||1),hi=1;
 if(k=='iris'||k=='big'){g.fillStyle=ic;g.beginPath();g.ellipse(lx,ly,ir,ir*1.06,0,0,TAU);g.fill();
   g.save();g.clip();g.fillStyle=sh(ic,-.38);g.beginPath();g.ellipse(lx,ly-ir*.75,ir*1.3,ir*.9,0,0,TAU);g.fill();g.fillStyle=al(mix(ic,'#ffffff',.55),.9);g.beginPath();g.ellipse(lx,ly+ir*.95,ir*.8,ir*.5,0,0,TAU);g.fill();g.restore();
   g.strokeStyle=sh(ic,-.62);g.lineWidth=.09;g.beginPath();g.ellipse(lx,ly,ir,ir*1.06,0,0,TAU);g.stroke();epup(pk,lx,ly,ir*(E.pr??.48),pc)}
 else if(k=='solid'){g.fillStyle=pc;g.fillRect(-3,-3,6,6);g.fillStyle=ic;g.beginPath();g.ellipse(lx*.5,h*.72,.78,h*.42,0,0,TAU);g.fill();g.fillStyle=al(mix(ic,'#ffffff',.5),.9);g.beginPath();g.ellipse(lx*.5,h*.9,.5,h*.2,0,0,TAU);g.fill()}
 else if(k=='bead'){g.fillStyle=pc;g.fillRect(-3,-3,6,6)}
 else if(k=='dot'){epup(pk,lx*1.6,ly,ir,pc);hi=.5}
 else if(k=='slit'||k=='hbar'||k=='fill'){g.fillStyle=ic;g.fillRect(-3,-3,6,6);g.fillStyle=sh(ic,-.3);g.beginPath();g.ellipse(0,-h*.85,1.5,h*.6,0,0,TAU);g.fill();g.fillStyle=al(mix(ic,'#ffffff',.5),.8);g.beginPath();g.ellipse(0,h*.95,1,h*.4,0,0,TAU);g.fill();
   epup(E.pup||(k=='slit'?'s':k=='hbar'?'h':pk),lx*.7,ly*.5,E.pr??.46,pc)}
 else if(k=='ring'){[[ir,ic],[ir*.68,mix(ic,'#ffffff',.6)],[ir*.44,ic],[ir*.22,pc]].forEach(([q,c])=>{g.fillStyle=c;g.beginPath();g.arc(lx*.5,ly,q,0,TAU);g.fill()})}
 else if(k=='glow'){g.fillStyle=ic;g.fillRect(-3,-3,6,6);const q=g.createRadialGradient(lx,ly,0,lx,ly,1.1);q.addColorStop(0,'#ffffff');q.addColorStop(.45,mix(ic,'#ffffff',.55));q.addColorStop(1,al(ic,0));g.fillStyle=q;g.fillRect(-3,-3,6,6);hi=0}
 else if(k=='facet'){g.fillStyle=ic;g.fillRect(-3,-3,6,6);g.fillStyle=sh(ic,-.35);g.beginPath();g.ellipse(.3,h*.5,1.2,h*.75,0,0,TAU);g.fill();g.fillStyle=al(mix(ic,'#ffffff',.5),.7);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){g.beginPath();g.arc(i*.42+(j&1)*.21,j*.4,.11,0,TAU);g.fill()}}
 else if(k=='spiral'){g.strokeStyle=ic;g.lineWidth=.2;g.beginPath();for(let t=0;t<=1;t+=.04){const q=t*TAU*2.2,d=t*.9;g.lineTo(cos(q)*d,sin(q)*d*h)}g.stroke();hi=0}
 if(!E.flat){g.fillStyle='rgba(25,10,50,.22)';g.beginPath();g.ellipse(0,-h*1.1,1.5,h*.55,0,0,TAU);g.fill()}
 const cut=o.lid||E.lid||!E.nolid||m==3;
 if(cut&&(a>-1||b>-1)){const mid=(a+b)/2-.15;g.fillStyle=o.sk||E.sk||'#666';g.beginPath();g.moveTo(-1.6,-h*1.6);g.lineTo(-1.6,a*h);g.quadraticCurveTo(0,mid*h,1.6,b*h);g.lineTo(1.6,-h*1.6);g.fill();
  g.strokeStyle=olc;g.lineWidth=.3;g.beginPath();g.moveTo(-1.6,a*h);g.quadraticCurveTo(0,mid*h,1.6,b*h);g.stroke()}
 const hk=E.hl??1;if(hk&&hi){const top=cut?(a+b)/2*h:-h,hy=max(ly-ir*.42*(k=='dot'?.6:1),top+.42),hs=(E.hs||1)*hi*(k=='iris'||k=='big'||k=='dot'||k=='ring'?ir:.8),hx=(k=='dot'?lx*1.6:lx)-hs*.34;g.fillStyle='#fff';g.beginPath();
  if(hk=='sq')g.rect(hx-hs*.26,hy-hs*.24,hs*.5,hs*.46);else g.ellipse(hx,hy,hs*.32,hs*.27,-.4,0,TAU);g.fill();
  if(hk==2){g.beginPath();g.arc(hx+hs*.72,ly+hs*.5,hs*.13,0,TAU);g.fill()}}
 g.restore();
 g.strokeStyle=olc;g.lineWidth=E.tw??.3;g.save();g.beginPath();g.rect(-3,-3,6,3-h*.05);g.clip();P();g.stroke();g.restore();
 if(E.lash){g.lineWidth=.22;for(let i=0;i<E.lash;i++){const q=-.5-i*.42;g.beginPath();g.moveTo(dir*cos(q)*.95,sin(q)*h);g.lineTo(dir*cos(q-.15)*(1.55-i*.08),sin(q-.15)*h*1.6);g.stroke()}}
 if(E.brow){const[dy,tilt,len,w,bc]=E.brow,q=(len||1.8)/2;g.strokeStyle=bc||olc;g.lineWidth=w||.34;g.beginPath();g.moveTo(-dir*q,dy+tilt*.5);g.quadraticCurveTo(0,dy-.12,dir*q,dy-tilt*.5);g.stroke()}
 if(E.bag){g.strokeStyle=al(olc,.55);g.lineWidth=.14;g.beginPath();g.moveTo(-.8,h*1.25);g.quadraticCurveTo(0,h*1.5,.8,h*1.25);g.stroke()}
 g.restore()}
function eye(x,y,r,o={}){const E=o.st===0?null:o.st?Object.assign({},ES||{},o.st):ES;return E?eyeN(x,y,r,o,E):eyeO(x,y,r,o)}
// EST-BEGIN
Object.assign(EST,{
0:{s:'wide',k:'big',ic:'#3f8a2c',hl:2,lid:[-.3,-.3],sz:1.05,ow:.28},
1:{s:'cat',k:'iris',ic:'#f0a020',pup:'s',nolid:1,sz:.84,ow:.26,tw:.34},
2:{s:'alm',k:'big',ic:'#7a4a20',lash:2,nolid:1,sz:1.2,ow:.24,hl:2},
3:{s:'o',k:'big',ic:'#3a8ae0',hl:2,sz:1.12,h:1.15},
4:{s:'tri',k:'iris',ic:'#ffb020',nolid:1,sz:1,ow:.28},
5:{s:'tri',k:'dot',sc:'#ffd84a',ir:.3,nolid:1,brow:[-1.35,1,2.6,.5],sz:1.15,hl:0},
6:{s:'tall',k:'solid',ic:'#5ad0ff',hl:2,sz:1.1},
7:{s:'wide',k:'dot',sc:'#f4f0c0',ir:.34,nolid:1,sz:1.1},
8:{s:'alm',k:'slit',ic:'#ffd040',nolid:1,glow:'#ffe890',sz:1.15,brow:[-1.5,.6,2.4,.3]},
9:{s:'o',k:'bead',hl:2,hs:1.2,nolid:1,sz:.95},
10:{s:'o',k:'dot',ir:.5,nolid:1,brow:[-1.45,.5,2.2,.5,'#4a3018'],sz:.9},
11:{s:'tall',k:'bead',hl:1,nolid:1},
12:{s:'tri',k:'dot',sc:'#ffd040',ir:.4,nolid:1,brow:[-1.3,.9,2.6,.5,'#1e2a50']},
13:{s:'tri',k:'fill',ic:'#fff27a',pup:'dia',pr:.3,nolid:1,glow:'#fff080',brow:[-1.3,1,2.6,.45,'#1a2050']},
14:{s:'dome',k:'big',ic:'#a050c0',hl:2,sz:1.1},
15:{s:'slot',k:'glow',ic:'#fff4b0',nolid:1,glow:'#ffe0f0',sz:1.15},
16:{s:'o',k:'facet',ic:'#e04aa0',nolid:1,lash:2,sz:1.2},
17:{s:'o',k:'dot',ir:.3,nolid:1,sz:1.15,hl:0},
18:{s:'cat',k:'iris',ic:'#40c8ff',nolid:1,brow:[-1.5,.7,2.2,.3]},
19:{s:'half',k:'dot',ir:.4,sz:1.05},
20:{s:'sq',k:'dot',ir:.4,nolid:1},
21:{s:'sq',k:'glow',ic:'#60e0ff',glow:'#60e0ff',nolid:1,h:.8},
22:{s:'dome',k:'hbar',ic:'#ffc830',nolid:1,sz:1.1},
23:{s:'dome',k:'hbar',ic:'#e8a020',pr:.4,lid:[-.45,-.45],sz:1.05},
24:{s:'tall',k:'bead',hl:2,nolid:1,sz:.9},
25:{s:'o',k:'spiral',ic:'#e04a90',nolid:1,sz:1.1},
26:{s:'o',k:'glow',ic:'#ff9a20',glow:'#ffb040',nolid:1},
27:{s:'half',k:'glow',ic:'#ffe040',glow:'#ffb020',nolid:1},
28:{s:'tall',k:'solid',ic:'#b090ff',nolid:1},
29:{s:'cat',k:'slit',ic:'#ffe040',nolid:1,lash:1,sz:1.1},
30:{s:'tri',k:'glow',ic:'#ff3050',glow:'#ff3050',nolid:1},
31:{s:'o',k:'iris',ic:'#7ad8ff',pup:'dia',nolid:1,hl:2},
32:{s:'half',k:'iris',ic:'#6a8ab0',bag:1,brow:[-1.2,-.3,2.6,.6,'#f4f8ff'],nolid:1},
33:{s:'tall',k:'solid',ic:'#ff5a8a',hl:2,nolid:1,sz:1.1},
34:{s:'o',k:'hbar',ic:'#e8d080',pr:.34,nolid:1,sz:1.05},
35:{s:'o',k:'big',ic:'#f0a020',pup:'star',pc:'#fff8d0',hl:0,nolid:1,sz:1.1},
36:{s:'alm',k:'big',ic:'#ff80b0',lash:3,nolid:1},
37:{s:'alm',k:'iris',ic:'#e05a90',lash:2,nolid:1,sz:1.3,ow:.24},
38:{s:'o',k:'bead',hl:2,hs:1.1,nolid:1,sz:.9},
39:{s:'tri',k:'dot',sc:'#ffe4d8',pc:'#b01828',ir:.42,nolid:1,brow:[-1.35,.9,2.6,.55,'#2a3a1a']},
40:{s:'o',k:'dot',sc:'#fff4a0',ir:.26,nolid:1,sz:1.15,hl:0},
41:{s:'alm',k:'slit',ic:'#a8ff40',glow:'#a8ff40',nolid:1,sz:1.1},
42:{s:'tall',k:'big',ic:'#5aa8f0',hl:2,nolid:1,sz:1.1},
43:{s:'half',k:'iris',ic:'#4a6a9a',nolid:1,brow:[-.75,1,2.8,.6,'#2a3a5a']},
44:{s:'sq',k:'fill',ic:'#ffe040',pup:'none',glow:'#ffe040',nolid:1,h:.75},
45:{s:'o',k:'ring',ic:'#ffd030',nolid:1,hl:0,sz:1.1},
46:{s:'tall',k:'bead',hl:2,nolid:1},
47:{s:'half',k:'iris',ic:'#e0a030',bag:1,lid:[-.15,-.15]},
48:{s:'o',k:'iris',sc:'#2a1840',ic:'#ffe040',pc:'#2a1840',glow:'#ffe040',nolid:1,hl:0},
49:{s:'half',k:'glow',ic:'#ffb040',glow:'#ff8020',nolid:1},
50:{s:'o',k:'dot',ir:.45,nolid:1,sz:1.05},
51:{s:'o',k:'bead',hl:1,hs:.7,nolid:1,sz:.85,pc:'#200810'},
52:{s:'o',k:'big',ic:'#30d0e0',pup:'plus',pc:'#fff8a0',hl:0,nolid:1,sz:1.1},
53:{s:'wide',k:'slit',ic:'#ffe040',nolid:1,glow:'#fff080'},
54:{s:'alm',k:'iris',ic:'#ffc030',pup:'s',lid:[-.45,-.45],ow:.26},
55:{s:'tri',k:'iris',ic:'#8ad8ff',pup:'s',nolid:1,ow:.26},
56:{s:'slot',k:'glow',ic:'#c8e8ff',glow:'#a0c8ff',nolid:1,sz:1.1},
57:{s:'alm',k:'big',ic:'#e06a9a',lash:3,nolid:1},
58:{s:'o',k:'bead',hl:2,hs:1.2,nolid:1,sz:1.1},
59:{s:'o',k:'hbar',ic:'#e8a838',pr:.36,nolid:1,brow:[-1.45,.9,2.4,.5,'#5a4030']},
60:{s:'half',k:'hbar',ic:'#e8b030',pr:.36,nolid:1,brow:[-.8,.8,2.8,.6,'#4a3424']},
61:{s:'tall',k:'bead',hl:2,nolid:1},
62:{s:'o',k:'big',ic:'#9a50c8',lash:3,hl:2,nolid:1,sz:1.05},
63:{s:'alm',k:'big',ic:'#e0508a',lash:3,nolid:1},
64:{s:'o',k:'big',ic:'#38c070',pup:'s',pr:.5,hl:2,nolid:1,sz:1.12},
65:{s:'cat',k:'slit',ic:'#ffd040',nolid:1,lash:1},
66:{s:'tri',k:'glow',ic:'#ffc020',glow:'#ff8020',nolid:1,sz:1.1},
67:{s:'o',k:'bead',hl:2,hs:1.3,nolid:1,sz:.82},
68:{s:'dome',k:'solid',ic:'#40e0d0',hl:2,nolid:1},
69:{s:'alm',k:'iris',ic:'#ffd030',nolid:1,brow:[-1.4,.5,2.2,.3]},
70:{s:'o',k:'facet',ic:'#c87a20',nolid:1,sz:1.05},
71:{s:'o',k:'ring',ic:'#ffe040',nolid:1,hl:0},
72:{s:'tri',k:'glow',ic:'#60e8ff',glow:'#60e8ff',nolid:1,sz:1.1},
73:{s:'o',k:'spiral',ic:'#6a5a48',nolid:1},
74:{s:'sq',k:'iris',ic:'#30a0a0',nolid:1,brow:[-1.25,0,2.6,.6,'#5a5048'],h:.9},
75:{s:'sq',k:'dot',nolid:1},
76:{s:'o',k:'big',ic:'#50b8f0',hl:2,hs:1.2,nolid:1,sz:1.1,h:1.2},
77:{s:'cat',k:'iris',ic:'#a0e0ff',pup:'s',nolid:1,ow:.26,lash:1},
78:{s:'tri',k:'iris',ic:'#40a0e0',pup:'s',nolid:1,brow:[-1.4,.9,2.6,.5,'#ffffff']},
79:{s:'o',k:'bead',hl:2,hs:1.2,nolid:1,sz:1.05},
80:{s:'o',k:'ring',ic:'#3a80d0',nolid:1,hl:0},
81:{s:'tri',k:'dot',sc:'#ffd040',ir:.4,nolid:1,brow:[-1.3,.9,2.6,.5,'#203060']},
82:{s:'tall',k:'solid',ic:'#d0b0ff',hl:2,nolid:1},
83:{s:'dome',k:'iris',ic:'#ff60a0',nolid:1,brow:[-1.4,.8,2,.36]},
84:{s:'tri',k:'glow',ic:'#ff50c0',glow:'#ff50c0',nolid:1,sz:1.1},
85:{s:'tall',k:'solid',ic:'#a86a30',lash:1,hl:2,nolid:1,sz:1.1},
86:{s:'alm',k:'big',ic:'#c88020',lash:1,nolid:1,hl:2},
87:{s:'half',k:'iris',ic:'#ffd040',glow:'#ffe890',nolid:1,pc:'#6a3a00'},
88:{s:'o',k:'dot',ir:.5,lid:[-.3,-.3]},
89:{s:'dome',k:'iris',ic:'#7a40c0',nolid:1,brow:[-1.5,-.6,2,.34]},
90:{s:'half',k:'fill',ic:'#f0ff60',pr:.28,glow:'#e0ff40',nolid:1},
91:{s:'o',k:'bead',hl:2,nolid:1},
92:{s:'alm',k:'iris',ic:'#ffb030',pup:'s',nolid:1},
93:{s:'tri',k:'slit',ic:'#ffc020',glow:'#ff9020',nolid:1,sz:1.1},
94:{s:'o',k:'big',ic:'#6a8ab8',hl:2,nolid:1,sz:1.08},
95:{s:'alm',k:'iris',ic:'#f0b020',nolid:1,ow:.26},
96:{s:'tri',k:'iris',ic:'#d0ecff',pr:.38,nolid:1,brow:[-1.4,.9,2.4,.4,'#2a2a3a'],ow:.26},
97:{s:'tall',k:'big',ic:'#2a8a3a',hl:2,nolid:1,sz:1.05},
98:{s:'half',k:'iris',ic:'#2a6a2a',nolid:1,bag:1},
99:{s:'dome',k:'dot',ir:.42,nolid:1,brow:[-1.4,.7,2.2,.4,'#1a4a22']},
100:{s:'o',k:'iris',ic:'#3a5a9a',ir:.62,nolid:1,flat:1,sz:1.05},
101:{s:'o',k:'dot',ir:.5,nolid:1,flat:1},
102:{s:'wide',k:'slit',ic:'#ffe040',nolid:1,sz:.85},
103:{s:'tall',k:'iris',ic:'#a04848',ir:.8,hl:2,nolid:1,sz:1.05},
104:{s:'alm',k:'iris',ic:'#8a4a20',nolid:1,brow:[-1.45,.7,2.2,.36,'#5a3a20']},
105:{s:'o',k:'big',ic:'#a0c030',hl:2,nolid:1,sz:1.05},
106:{s:'o',k:'facet',ic:'#c0e040',nolid:1},
107:{s:'tall',k:'bead',hl:1,nolid:1},
108:{s:'cat',k:'fill',ic:'#ff4060',pup:'s',pr:.4,glow:'#ff4060',nolid:1},
109:{s:'o',k:'slit',ic:'#ffe040',pr:.5,nolid:1,sz:1.1},
110:{s:'alm',k:'ring',ic:'#ffe040',ir:1.1,nolid:1,hl:0,glow:'#ffe040'},
111:{s:'o',k:'dot',sc:'#e8f8ff',ir:.4,lid:[-.3,-.3]},
112:{s:'wide',k:'iris',ic:'#3a7ac0',lash:1,nolid:1},
113:{s:'dome',k:'fill',ic:'#ffb030',pr:.4,nolid:1,glow:'#ff9020'},
114:{s:'sq',k:'glow',ic:'#ff9020',glow:'#ff7010',nolid:1,h:.7},
115:{s:'o',k:'big',ic:'#e07a10',hl:2,nolid:1,sz:1.08},
116:{s:'tri',k:'fill',ic:'#ffffff',pup:'none',glow:'#fff8a0',nolid:1},
117:{s:'tall',k:'solid',ic:'#60c040',hl:2,nolid:1},
118:{s:'o',k:'bead',hl:1,nolid:1},
119:{s:'tall',k:'dot',ir:.5,nolid:1},
120:{s:'dome',k:'iris',ic:'#3a6ad0',lid:[-.35,-.35],lash:1},
121:{s:'tall',k:'big',ic:'#c07a10',hl:2,hs:1.2,nolid:1,sz:1.05},
122:{s:'alm',k:'glow',ic:'#fff0a0',nolid:1},
123:{s:'dome',k:'iris',ic:'#3a8a30',nolid:1,brow:[-1.5,-.7,2,.36,'#5a3a20']},
124:{s:'half',k:'iris',ic:'#4a7a2a',bag:1,nolid:1},
125:{s:'o',k:'big',ic:'#7a50c0',hl:2,nolid:1},
126:{s:'tri',k:'fill',ic:'#e8ff40',pup:'s',pr:.4,glow:'#d8ff40',nolid:1},
127:{s:'o',k:'dot',ir:.48,nolid:1,sz:1.1},
128:{s:'o',k:'iris',ic:'#ff5a8a',pup:'h',pr:.34,ir:.82,nolid:1},
129:{s:'alm',k:'glow',ic:'#fff4c0',glow:'#fff0a0',nolid:1},
130:{s:'tri',k:'dot',sc:'#ffd8c8',pc:'#b01818',ir:.42,nolid:1,brow:[-1.35,.9,2.6,.55,'#2a2020']},
131:{s:'alm',k:'iris',ic:'#ffe880',pc:'#8a1800',lash:1,nolid:1},
132:{s:'o',k:'dot',sc:'#8affe0',ir:.28,hl:0,glow:'#8affe0',nolid:1},
134:{s:'dia',k:'big',ic:'#5ab0ff',pup:'dia',hl:2,nolid:1,sz:1.1},
});
// EST-END
// ---------- Bauteile ----------
function claw(x,y,a,l=2.6,c='#f4ecd8'){g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-l*.35,0);g.quadraticCurveTo(0,-l*.2,l,l*.35);g.quadraticCurveTo(l*.1,l*.3,-l*.3,l*.35);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=OL(c);g.lineWidth=.6;g.stroke();g.restore()}
function fang(x,y,l=2.4,w=1.1,a=0){g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(-w*.4,l*.7,0,l);g.quadraticCurveTo(w*.3,l*.5,w,0);g.fillStyle='#fffdf4';g.fill();g.strokeStyle='#3a2a30';g.lineWidth=.5;g.stroke();g.restore()}
// Bein: Hüfte -> Fuß; Pfote mit Zehen und Krallen
function leg(x0,y0,x1,y1,w0,w1,c,o={}){const kx=o.kx??(x0+x1)/2+(o.b??1.5),ky=o.ky??(y0+y1)/2;
 S(pT([x0,y0,kx,ky,x1,y1-w1*.5],[w0,(w0+w1)*.55,w1]),c,{d:o.d??w1*.7,e:w1*.4,lw:o.lw??1.8,ol:o.ol});
 if(o.hoof){S(pC([x1-w1*1.05,y1-w1*.6,x1+w1*1.05,y1-w1*.6,x1+w1*1.15,y1,x1-w1*1.25,y1]),o.hoof,{d:1,lw:1.6});L([x1-w1*.1,y1-w1*.5,x1-w1*.15,y1],OL(o.hoof),.6)}
 else if(o.paw!==0){const px=x1-w1*.3,pw=w1*1.3;S(pE(px,y1-w1*.55,pw,w1*.62),o.pc||c,{d:1,e:.6,lw:1.6,ol:o.ol});
  L([px-pw*.35,y1-w1*.6,px-pw*.3,y1-w1*.05],al(OL(c),.6),.5);L([px+pw*.15,y1-w1*.6,px+pw*.15,y1-w1*.02],al(OL(c),.6),.5);
  if(o.cl)for(let i=0;i<3;i++)claw(px-pw*.85+i*pw*.5,y1-w1*.2,.25,o.cl,o.cc)}}
function paw(px,y1,f,c,o={}){S(pE(px,y1-f*.55,f*1.3,f*.62),o.pc||c,{d:1,e:.6,lw:1.6,ol:o.ol});
 L([px-f*.45,y1-f*.75,px-f*.4,y1-f*.1],al(OL(c),.6),.5);L([px+f*.2,y1-f*.75,px+f*.2,y1-f*.05],al(OL(c),.6),.5);
 if(o.cl)for(let i=0;i<3;i++)claw(px-f*1.15+i*f*.62,y1-f*.25,.25,o.cl,o.cc)}
function hoofF(px,y1,f,c){S(pC([px-f*1.1,y1-f*1.1,px+f*.9,y1-f*1.1,px+f*1.1,y1,px-f*1.35,y1]),c,{d:1,lw:1.6});L([px-f*.15,y1-f*.9,px-f*.2,y1],OL(c),.6)}
// Hinterbein (Knie vorn, Sprunggelenk hinten) und Vorderbein; hip = Ansatz im Körper
function hleg(x,y,w,c,o={}){const gy=o.gy??88,H=gy-y,f=o.f??w*.55,fx=x+w*(o.fx??.1);
 S(pT([x,y,x-w*.5,y+H*.4,x+w*.6,y+H*.74,fx,gy-f*.7],[w,w*.8,w*.42,f*.78]),c,{d:w*.32,e:w*.22,lw:o.lw??1.8,ol:o.ol});
 if(o.hoof)hoofF(fx-f*.2,gy,f,o.hoof);else paw(fx-f*.35,gy,f,c,o)}
function fleg(x,y,w,c,o={}){const gy=o.gy??88,H=gy-y,f=o.f??w*.55,fx=x-w*(o.fx??.25);
 S(pT([x,y,x+w*.15,y+H*.45,x-w*.05,y+H*.8,fx,gy-f*.7],[w,w*.62,w*.46,f*.78]),c,{d:w*.32,e:w*.22,lw:o.lw??1.8,ol:o.ol});
 if(o.hoof)hoofF(fx-f*.2,gy,f,o.hoof);else paw(fx-f*.4,gy,f,c,o)}
function haunch(x,y,rx,ry,c,o={}){S(pE(x,y,rx,ry,o.r??-.3),c,{d:rx*.3,e:rx*.15,lw:o.lw??1.1,ol:o.ol,in:o.in})}
function horn(sp,w,c,o={}){S(pT(sp,[w,w*.7,w*.35,.15]),c,{d:o.d??w*.5,e:w*.35,lw:o.lw??1.6,post:()=>{const t=tube(sp,[w,w*.7,w*.35,.15],20);g.strokeStyle=al(OL(c),.35);g.lineWidth=.5;
 for(let i=2;i<15;i+=o.rs??2){g.beginPath();g.moveTo(t.L[i][0],t.L[i][1]);g.quadraticCurveTo(t.s[i][0]+(t.s[i+1][0]-t.s[i][0])*2,t.s[i][1]+(t.s[i+1][1]-t.s[i][1])*2,t.R[i][0],t.R[i][1]);g.stroke()}}})}
function crys(x,y,h,w,a,c,o={}){g.save();g.translate(x,y);g.rotate(a);const ol=o.ol||OL(c);
 if(o.gl)soft(0,-h*.5,h*.9,h*.9,c,.35);
 poly(g,[-w,0,-w,-h*.62,0,-h,w,-h*.62,w,0],0,0);g.strokeStyle=ol;g.lineWidth=o.lw??1.5;g.lineJoin='round';g.stroke();
 poly(g,[-w,0,-w,-h*.62,0,-h,-w*.1,-h*.58,-w*.1,0],mix(c,'#ffffff',.45));poly(g,[-w*.1,0,-w*.1,-h*.58,0,-h,w*.4,-h*.6,w*.4,0],c);poly(g,[w*.4,0,w*.4,-h*.6,0,-h,w,-h*.62,w,0],sh(c,-.28));
 g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=.6;g.beginPath();g.moveTo(-w*.7,-h*.1);g.lineTo(-w*.7,-h*.6);g.lineTo(-w*.05,-h*.92);g.stroke();
 g.fillStyle='rgba(255,255,255,.5)';g.fillRect(-w*.05,-h*.5,w*.2,h*.35);g.restore()}
function flameP(x,y,w,h,lean=0,s=1){const r=R;const j=()=>(r()-.5)*.18;crv([x,y+w*.25,x-w*.95,y-h*.18,'k',x-w*(.75+j())+lean*h*.35,y-h*(.62+j()),x-w*.3+lean*h*.45,y-h*.45,'k',x+lean*h,y-h,x+w*.35+lean*h*.45,y-h*.48,'k',x+w*(.7+j())+lean*h*.4,y-h*(.68+j()),x+w,y-h*.15])}
function fire(x,y,w,h,lean=0,o={}){const P=o.pal||['#b8241c','#ee5a26','#ff9a2a','#ffd860','#fff8d8'];if(o.gl!==0)soft(x,y-h*.4,max(w,h)*.9,max(w,h)*.9,'#ff8a2a',.3);
 P.forEach((c,i)=>{const k=1-i*.17;g.beginPath();flameP(x+lean*i*.6,y-i*h*.03,w*k,h*k*(1-i*.04),lean,1);g.fillStyle=c;g.fill()})}
function leafS(x,y,l,w,a,c,o={}){const p=tr([0,0,l*.3,-w,l*.75,-w*.75,'k',l,0,l*.75,w*.6,l*.3,w*.85],x,y,a);S(pC(p),c,{d:o.d??w*.45,e:w*.3,lw:o.lw??1.3});
 const m=tr([l*.05,0,l*.5,-w*.05,l*.9,0],x,y,a);L(m,al(OL(c),.6),.55);for(let i=1;i<4;i++){const t=i/4.5;L(tr([l*t,0,l*(t+.15),-w*.55],x,y,a),al(OL(c),.4),.4);L(tr([l*t,0,l*(t+.15),w*.55],x,y,a),al(OL(c),.4),.4)}}
function feather(x,y,l,w,a,c,o={}){const p=tr([0,-w*.4,l*.35,-w,l*.85,-w*.5,'k',l,0,l*.8,w*.75,l*.3,w*.9,0,w*.4],x,y,a);S(pC(p),c,{d:o.d??w*.6,e:w*.35,lw:o.lw??1.2,ol:o.ol,in:o.in});
 if(o.q!==0)L(tr([l*.05,0,l*.6,-w*.05,l*.92,-w*.05],x,y,a),al(o.qc||LIT(c),.7),.5)}
function strands(pts,c,w=.6,a=.5){g.save();g.strokeStyle=al(c,a);g.lineWidth=w;g.lineCap='round';for(let i=0;i<pts.length;i+=4){g.beginPath();g.moveTo(pts[i],pts[i+1]);g.quadraticCurveTo((pts[i]+pts[i+2])/2+1,(pts[i+1]+pts[i+3])/2,pts[i+2],pts[i+3]);g.stroke()}g.restore()}
function furTex(x0,y0,x1,y1,n,c,a=.35,len=3,ang=.6){const s=[];for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0),t=ang+(R()-.5)*.5;s.push(x,y,x+cos(t)*len,y+sin(t)*len)}strands(s,c,.55,a)}
function scales(x0,y0,x1,y1,s,c,a=.45,w=.6){g.save();g.strokeStyle=al(c,a);g.lineWidth=w;for(let y=y0,r=0;y<y1;y+=s*.7,r++)for(let x=x0+(r%2)*s*.5;x<x1;x+=s){g.beginPath();g.arc(x,y,s*.5,.15*PI,.85*PI);g.stroke()}g.restore()}
function spots(list,c,o={}){list.forEach(([x,y,r,r2])=>S(pE(x,y,r,r2??r*.85,o.rot||0),c,{d:r*.35,e:r*.25,lw:o.lw??.9,rim:0}))}
function nose(x,y,s,c='#2a1a22'){S(pC([x-s,y-s*.35,x+s*.8,y-s*.55,x+s*.5,y+s*.45,x-s*.2,y+s*.6]),c,{d:s*.3,e:0,lw:.6,rim:0});hl(x-s*.25,y-s*.2,s*.35,s*.18,-.2,.8)}
function blush(x,y,r){soft(x,y,r,r*.6,'#ff5a7a',.38)}
// Kopf vom Typ Katze/Fuchs/Wolf (3/4 nach links)
function beastHead(x,y,s,c,o={}){const sn=o.sn??.45,ol=o.ol||OL(c),el2=o.el??.9,ec=o.ec||c,ei=o.ei||'#ff9ab0',dark=sh(ec,-.22);
 const ear=(bx,by,tx,ty,w,cc,inner)=>{const p=[bx-w,by+1,'k',tx,ty,bx+w,by+1.5];S(pC(p),cc,{d:w*.35,e:w*.25,lw:1.7,ol});if(inner){const q=[bx-w*.55,by+.5,'k',tx+(bx-tx)*.2,ty+(by-ty)*.18,bx+w*.45,by+1];S(pC(q),inner,{d:w*.3,e:0,lw:0,rim:0});o.earTuft&&furTex(bx-w*.4,by-3,bx+w*.4,by,6,'#ffffff',.6,3,-1.6)}};
 if(o.ears!==0){ear(x-s*.42,y-s*.62,x-s*(.62+(o.elean??.15)),y-s*(.62+el2*1.05),s*.36,dark,o.ei2!==0&&sh(ei,-.2));}
 if(o.back)o.back();
 const sk=[x+s*.1,y-s*1.02,x+s*.82,y-s*.62,x+s*1.02,y+s*.05,x+s*.72,y+s*.62,x+s*.15,y+s*.85,x-s*.45,y+s*.72,x-s*(.55+sn),y+s*.48,x-s*(.82+sn),y+s*.16,x-s*(.7+sn),y-s*.12,x-s*.55,y-s*.5,x-s*.3,y-s*.86];
 if(o.cheek){const ch=o.cheek;S(pC([x+s*.4,y+s*.2,x+s*1.1,y+s*.3,'k',x+s*(1.15+ch),y+s*.62,x+s*.85,y+s*.75,'k',x+s*(.95+ch),y+s*1.02,x+s*.5,y+s*.95,'k',x+s*.4,y+s*1.2,x,y+s*.85]),o.cc||LIT(c),{d:1.4,e:.8,lw:1.6,ol})}
 S(pC(sk),c,{d:s*.22,e:s*.12,ol,in:()=>{if(o.mz)S(pC([x-s*(.8+sn),y+s*.2,x-s*(.6+sn),y-s*.05,x-s*.2,y+s*.12,x+s*.15,y+s*.45,x,y+s*.95,x-s*.6,y+s*.85]),o.mz,{lw:0,d:s*.12,e:0,rim:0});if(o.pat)o.pat()}});
 if(o.ears!==0)ear(x+s*.42,y-s*.66,x+s*(.48+(o.elean??.15)),y-s*(.7+el2*1.15),s*.42,ec,ei);
 if(o.top)o.top();
 const iy=y-s*(o.ey??.12);
 eye(x-s*.62+sn*s*.18,iy,s*(o.er??.22),{far:1,ic:o.ic,m:o.m??1,sk:c,pup:o.pup,lx:-.3});
 eye(x+s*.02,iy-s*.02,s*(o.er??.22)*1.08,{ic:o.ic,m:o.m??1,sk:c,pup:o.pup,lx:-.3});
 nose(x-s*(.78+sn),y+s*.1,s*.15,o.nc);
 const mo=o.mo??[x-s*(.72+sn),y+s*.42,x-s*(.4+sn*.5),y+s*.5,x-s*.05,y+s*.38];L(mo,ol,.9);
 if(o.fang)fang(x-s*(.5+sn*.6),y+s*.46,s*.2,s*.07,.1);if(o.fang2)fang(x-s*(.25+sn*.4),y+s*.45,s*.22,s*.08,-.1);
 if(o.whisk){g.save();g.strokeStyle=al('#ffffff',.55);g.lineWidth=.4;for(let i=0;i<3;i++){g.beginPath();g.moveTo(x-s*(.5+sn),y+s*.3);g.quadraticCurveTo(x-s*(1.1+sn),y+s*(.15+i*.12),x-s*(1.5+sn),y+s*(.05+i*.22));g.stroke()}g.restore()}}

// =================== ARTEN ===================
const D=[];
// 0 Moosel – verschlafenes Moosknäuel: Moos-Pony, Pilze, Tautropfen, Marienkäfer
D[0]=({c1,c2,c3})=>{gsh(48,25);const dk=sh(c1,-.2),cr='#f4ffd0',mo=sh(c2,-.12);
 // Füßchen (hinten dunkel, vorn mit Zehen)
 S(pE(63,84.5,5,3.2),sh(c1,-.32),{d:1});
 [[35,85,6.2],[55,85.5,6.6]].forEach(([x,y,r])=>{S(pE(x,y,r,3.6),dk,{d:1.2});L([x-2.2,y-2.6,x-2.6,y+1.8],OL(c1),.6);L([x+1.2,y-2.8,x+1.2,y+2],OL(c1),.6)});
 // Körper: dicker, leicht nach rechts gesackter Kloß
 S(pC([23,72,25,58,36,49,50,47,64,51,72,62,72,75,65,84,48,87,31,85]),c1,{d:4.5,in:()=>{soft(43,79,17,9,cr,.6);furTex(26,58,72,86,46,sh(c1,-.35),.3,2.2,1.25);
  for(let i=0;i<7;i++)el(g,58+R()*10,66+R()*14,.7,.7,al('#ffffff',.35))}});
 // Stummelärmchen: eins hält ein Kleeblatt
 S(pC([66,70,72,69,75,73,71,77,66,76]),dk,{d:1.2,lw:1.6});
 S(pC([23,71,18,72,17,76,21,78,26,76]),c1,{d:1.2,lw:1.6});L([19,73,17,66],sh(c2,-.25),1);
 [[-1.9],[-.6],[-3.2]].forEach(([a],i)=>leafS(17,66,4.6,2.6,a,i%2?'#8be06a':'#6fd04e',{lw:.9}));
 // Moosdecke: dick, zottelig, hängt als Pony über die Stirn
 const cap=[22,64,'k',24,71,28,64,'k',31,70,35,63,'k',38,68,42,62,'k',45,66,49,61,'k',53,66,57,62,'k',61,68,65,63,'k',69,70,72,64,'k',75,66,74,56,68,45,56,39,42,39,30,45,23,55];
 S(pC(cap),c2,{d:3.6,in:()=>{for(let i=0;i<46;i++){const x=24+R()*50,y=40+R()*26;el(g,x,y,1.5+R()*1.2,1.1+R()*.6,al(sh(c2,R()>.5?.3:-.28),.7),0,R()*3)}
  for(let i=0;i<16;i++){const x=26+R()*46,y=42+R()*20;L([x,y,x+.6,y-2.4],al('#c8f08a',.5),.5)}soft(40,44,14,6,'#d8ff9a',.35)}});
 // Mooszotteln am Rand
 [[27,66,.4],[41,64,.2],[56,64,-.1],[68,66,-.3]].forEach(([x,y,a])=>S(pC(tr([0,0,'k',1.2,5,2.6,0],x,y,a)),mo,{d:.6,e:0,lw:1,rim:0}));
 // Farnspross mit Schnecke, zwei Blätter
 L([47,41,46,33,50,28,55,29,56,33,53,34,52,32],sh(c2,-.2),1.5);L([47,41,46,33,50,28,55,29,56,33,53,34,52,32],'#8be06a',.7);
 leafS(46,37,8,3,-2.6,'#6fd04e');leafS(47,39,7,2.6,-.5,'#8be06a');
 // Fliegenpilze
 [[63,45,4.2,.25],[68.5,49,2.8,.45]].forEach(([x,y,r,a])=>{S(pC(tr([-r*.3,0,-r*.26,r*1.1,r*.26,r*1.1,r*.3,0],x,y,a)),'#fff4e0',{d:.6,lw:1});
  S(pC(tr([-r,0,-r*.8,-r*.75,0,-r*1.1,r*.8,-r*.75,r,0,0,r*.2],x,y,a)),'#e8483a',{d:r*.3,lw:1.2});[[-.4,-.5],[.35,-.6],[0,-.15]].forEach(([u,v])=>{const q=tr([u*r,v*r],x,y,a);el(g,q[0],q[1],r*.17,r*.14,'#fff')})});
 // Blüten
 [[32,49,2.6],[54,43,2],[39,44,1.7]].forEach(([x,y,r])=>{for(let i=0;i<5;i++){const a=i/5*TAU+.2;S(pE(x+cos(a)*r*.8,y+sin(a)*r*.8,r*.62,r*.46,a),c3,{d:.4,e:0,lw:.6,rim:0})}el(g,x,y,r*.42,r*.42,'#ff9a3a')});
 // Marienkäfer
 S(pE(27,53,2.1,1.7,-.5),'#e8403a',{d:.5,lw:.9});el(g,25.6,54.2,.9,.8,'#221a22');L([27.6,51.6,26.4,54.4],'#221a22',.4);el(g,27.6,52.8,.35,.35,'#221a22');el(g,26.3,52.4,.3,.3,'#221a22');
 // Tautropfen
 [[59,57,1.5],[35,58,1.2],[71,60,1.1],[49,52,1]].forEach(([x,y,r])=>{S(pC([x,y-r*1.5,x+r,y,x,y+r,x-r,y]),'#c8f0ff',{d:.3,e:0,lw:.5,ol:'#4a8aa0',rim:0});hl(x-r*.3,y-.1,r*.3,r*.4)});
 // Gesicht: große, schläfrige Augen unter dem Moos-Pony
 const eo={ic:'#3f8f2a',sk:c2,lid:[-.28,-.42],h:1.1};
 eye(36,71,5.6,{...eo,far:1});eye(51,71.5,6.2,eo);
 L([29.5,67,32,64.6,35.5,64.2],sh(c2,-.45),1);L([46,64.2,50.5,63.8,55,65.4],sh(c2,-.45),1.1);
 blush(30,77.5,3.4);blush(58,78.5,3.8);
 el(g,43.2,75.6,1.1,.8,sh(c1,-.45));
 S(pC([40.5,78.6,43.5,79.6,47,78.6,45.6,82.6,42,82.6]),'#7a2a3a',{d:.5,e:0,lw:.9,rim:0,in:()=>el(g,44,82.6,2,1.2,'#ff8aa0')});
 // Schlafblase / Zzz
 g.save();g.font='bold 6px sans-serif';g.fillStyle=al('#ffffff',.85);g.strokeStyle=al(OL(c2),.8);g.lineWidth=1;[[72,38,6],[77,31,4.6],[80,26,3.4]].forEach(([x,y,z])=>{g.font='bold '+z+'px sans-serif';g.strokeText('z',x,y);g.fillText('z',x,y)});g.restore()};
// 1 Farnox – sitzender Farnfuchs: wacher Blick, Farnkamm, großer eingerollter Farnwedel-Schweif
D[1]=({c1,c2,c3})=>{gsh(52,28);const dk=sh(c1,-.28),cr='#eaf8cc',fu=sh(c1,-.35);
 // Schweif: dicker Wedel, zur Schnecke gerollt
 const tl=[62,82,78,80,89,66,88,48,78,38,68,42,68,52,75,54,77,48];
 S(pT(tl,[5,5.4,5,4.4,3.6,3,2.4,1.8,1.3],40),c2,{d:1.8});
 const ts=samp(tl,16);for(let i=1;i<15;i++){const s=ts[i],n=ts[i+1],a=Math.atan2(n[1]-s[1],n[0]-s[0]),z=7.5-i*.38;leafS(s[0],s[1],z,2.3,a-1.25,i%2?c1:sh(c1,.14),{lw:1});if(i<11)leafS(s[0],s[1],z*.7,1.9,a+1.2,sh(c1,-.1),{lw:1})}
 L(tl,al('#d8ff9a',.55),.8);
 // hinteres Vorderbein, Hinterpfote
 fleg(45,64,4,dk,{f:2.6});
 // Rumpf sitzend
 S(pC([33,60,40,51,52,52,63,62,68,76,64,85,50,87,38,84,32,72]),c1,{d:3.4,in:()=>{soft(42,78,10,12,cr,.55);furTex(36,52,68,86,34,fu,.33,3,1.1)}});
 // Farnkamm auf dem Rücken
 for(let i=0;i<6;i++){const t=i/5,x=44+t*21,y=51+t*t*20;leafS(x,y,8.4-abs(i-2)*.7,2.5,-1.15+t*1.0,i%2?c2:sh(c2,.16),{lw:1})}
 // Hinterkeule + Pfote
 haunch(59,76,9.5,10.5,c1,{r:.25,in:()=>furTex(50,66,68,86,12,fu,.33,3,1.2)});
 paw(51,88,3.2,c1,{cl:1.2});
 // Vorderbein vorn
 fleg(37,64,4.8,c1,{cl:1.3,f:3});
 // Brustkragen aus hellen Farnblättchen
 S(pC([29,54,'k',27,64,32,61,'k',32,70,37,64,'k',40,71,43,62,'k',46,64,44,52]),cr,{d:1.2,lw:1.5,in:()=>furTex(28,54,46,68,10,sh(cr,-.25),.4,3,1.5)});
 // Hals
 S(pT([42,58,36,50,33,44],[8,7,6.4]),c1,{d:2,lw:0,rim:0});
 // Kopf: groß, schräg gelegt, keck
 g.save();g.translate(30,40);g.rotate(-.1);g.translate(-30,-40);
 beastHead(30,40,12.6,c1,{sn:.5,el:1.45,elean:.25,ec:c1,ei:c2,ic:'#e8a818',m:1,er:.25,mz:cr,cheek:.42,cc:cr,fang:1,pup:'s',
  mo:[16,45.4,20,48.6,26,47.4,29.5,45.2],
  pat:()=>{S(pC([27,27,31,26,33,35,30,38,27,34]),sh(c1,.22),{lw:0,d:0,e:0,rim:0})},
  top:()=>{L([31,30,32,22,36,18,40,20,40,24,37,24.5,36.6,22.4],sh(c2,-.2),1.7);L([31,30,32,22,36,18,40,20,40,24,37,24.5,36.6,22.4],'#9be06a',.8);
   leafS(29,31,7.5,2.3,-2.5,c2,{lw:1});leafS(31,31,6,2,-.5,sh(c2,.15),{lw:1})}});
 L([18.6,33.4,22,31.2,25.6,32],OL(c1),1.1);L([28,31.4,32.4,29.8,36,32],OL(c1),1.3);
 g.restore();
 // schwebende Sporen
 for(let i=0;i<5;i++){const x=64+R()*26,y=22+R()*18;el(g,x,y,.8,.8,al(c3,.9));soft(x,y,2.4,2.4,c3,.4)}};
// 2 Sylvaron – erhabener Waldhirsch: erhobener Huf, Mooskleid mit Ranken, Baumgeweih voller Lichtblüten
D[2]=({c1,c2,c3})=>{glow(40,26,44,c3,.4);gsh(54,32);const dk=sh(c1,-.3),bark='#7a5a3a',hf='#4a3a2a',cr='#eefbd4',fu=sh(c1,-.35);
 const blossom=(x,y,r,gl=1)=>{if(gl)glow(x,y,r*2.6,c3,.6);for(let i=0;i<5;i++){const a=i/5*TAU+.3;S(pE(x+cos(a)*r*.55,y+sin(a)*r*.55,r*.55,r*.38,a),'#fff8d8',{d:.5,e:0,lw:.7,rim:0})}el(g,x,y,r*.32,r*.32,'#ffc83a')};
 // ferne Beine: Vorderbein angehoben
 hleg(75,56,5,dk,{hoof:hf});leg(41,56,34,73,4.4,2.6,dk,{kx:31,ky:62,hoof:hf});
 // Blattschweif
 [[-.9,9],[-.5,10],[-.1,8.5]].forEach(([a,l],i)=>leafS(81,50,l,3,a,i%2?c1:c2,{lw:1}));
 // Rumpf
 S(pC([30,50,42,43,60,42,76,45,84,53,81,62,68,65,54,62,42,65,33,60]),c1,{d:3.5,in:()=>{soft(50,62,18,5,cr,.4);furTex(30,42,84,64,50,fu,.3,3,.25)}});
 // Mooskleid mit Ranken und Blüten
 S(pC([43,44,58,39,74,42,83,49,80,56,'k',76,52,72,57,'k',68,52,64,58,'k',60,52,56,57,'k',52,51,48,55,'k',45,50]),'#3f8a3e',{d:1.6,lw:1.4,in:()=>{for(let i=0;i<40;i++)el(g,43+R()*40,39+R()*17,1.4,1,al(R()>.5?'#7ad06a':'#2a6a30',.85))}});
 [[50,54,7],[58,56,10],[66,57,6],[74,55,9]].forEach(([x,y,l])=>{L([x,y,x+1.2,y+l*.5,x-.6,y+l],'#2f7a36',1.1);leafS(x-.6,y+l,3.4,1.5,1.2,'#6fd04e',{lw:.8});leafS(x+.8,y+l*.5,3,1.3,2.6,'#58b848',{lw:.8})});
 [[55,42,2.2],[69,43,2.4],[62,40,1.8],[78,47,1.8]].forEach(([x,y,r])=>blossom(x,y,r,0));
 // nahe Beine
 hleg(71,58,6,c1,{hoof:'#5a4836'});fleg(43,58,5.2,c1,{hoof:'#5a4836'});haunch(73,55,8,9.5,c1,{in:()=>furTex(65,47,81,63,10,fu,.35)});
 [[69,80],[42,80]].forEach(([x,y])=>{leafS(x,y,4.5,1.8,-2.2,c2,{lw:.8});leafS(x+1,y,4.5,1.8,-.9,sh(c2,.15),{lw:.8})});
 // langer, stolzer Hals mit Blattmähne
 S(pT([41,54,32,38,28,25],[9,6.6,5.4]),c1,{d:2.2,in:()=>furTex(24,24,44,56,12,fu,.3)});
 const nk=samp([45,52,37,38,32,24],9);for(let i=0;i<9;i++)leafS(nk[i][0],nk[i][1],10-i*.35,3,.55+i*.13,i%2?c2:'#3a7a3a',{lw:1});
 S(pC([27,36,'k',24,49,30,45,'k',30,56,35,49,'k',38,57,40,47,36,38]),cr,{d:1,lw:1.4,in:()=>furTex(24,36,40,56,8,sh(cr,-.25),.4,3,1.5)});
 // Baumgeweih
 const ant=(bx,by,dir,sc,c)=>{const m=[bx,by,bx+dir*3*sc,by-7*sc,bx+dir*0*sc,by-14*sc,bx+dir*5*sc,by-22*sc];horn(m,2*sc,c,{rs:4});const sm=samp(m,10),tips=[sm[10]];
  [[.28,-7,-4],[.5,7,-6],[.72,-6,-5],[.88,5,-3]].forEach(([t,dx,dy])=>{const s=sm[Math.round(t*10)],e=[s[0]+dx*sc,s[1]+dy*sc];horn([s[0],s[1],s[0]+dx*sc*.5,s[1]+dy*sc*.45,e[0],e[1]],1.25*sc,c,{rs:5});tips.push(e)});return tips};
 const t1=ant(20,17,-1,1.05,bark),t2=ant(28,16,1,1.25,sh(bark,.2));
 [...t1.map((p,i)=>[p,i?3:4.6]),...t2.map((p,i)=>[p,i?3.4:5.2])].forEach(([p,r],i)=>{if(i%5==3){leafS(p[0],p[1],5,2,-1.6,c2,{lw:.8});leafS(p[0],p[1],5,2,-.4,'#6fd04e',{lw:.8})}else blossom(p[0],p[1],r)});
 leafS(20,18,6,2,-2.7,c2,{lw:.9});leafS(29,17,6,2,-.3,c2,{lw:.9});
 // Kopf: edel, ruhig, hoch erhoben
 beastHead(22,25,9.4,c1,{sn:.8,el:.62,elean:-.75,ec:c1,ei:'#e8d8a8',ic:'#f0c838',m:1,er:.23,mz:cr,nc:'#2a2a20',
  mo:[8.6,29.6,12,30.6,17,29.2],pat:()=>{S(pC([20,15,24,15,25,22,22,26,19,22]),'#fff4c8',{lw:0,d:0,e:0,rim:0});soft(22,19,3,4,c3,.5)}});
 L([13,21.2,16,19.6,18.6,20.2],OL(c1),.9);L([19.6,20,23.4,18.4,26.4,20.4],OL(c1),1.1);
 // Lichtfunken und fallende Blütenblätter
 for(let i=0;i<8;i++)spark(8+R()*76,-6+R()*52,.8+R()*1.4,'#fff8c0');
 for(let i=0;i<5;i++){const x=6+R()*40,y=30+R()*40;S(pE(x,y,1.5,.9,R()*3),'#fff4c8',{d:.3,e:0,lw:.5,rim:0})}};
// 3 Glimmko – frecher Glutfuchs-Welpe in Spielverbeugung: Po hoch, Zunge raus, Lagerfeuer-Schweif
D[3]=({c1,c2,c3})=>{gsh(48,26);const dk=sh(c1,-.28),cr='#ffe8cc',fu=sh(c1,-.35),sock=sh(c2,-.25);
 // ferne Beine
 hleg(69,64,3.8,dk,{pc:sock});S(pT([46,76,36,82,27,84],[3.6,3,2.4]),dk,{d:1,lw:1.6});paw(25,86.5,2.3,sock);
 // Schweif steil nach oben, wedelnd, mit Lagerfeuer
 const tl=[70,62,80,58,85,46,80,36];S(pT(tl,[4,5,4.6,3.2]),c1,{d:1.7,in:()=>furTex(70,34,88,62,12,fu,.35)});
 S(pC([75,40,'k',76,30,80,33,'k',84,29,85,40]),c3,{lw:1,d:0});fire(80,37,6.5,19,-.12);
 L([90,50,93,46],al('#ffffff',.6),.8);L([91,56,95,54],al('#ffffff',.6),.8);
 // Rumpf: vorn tief, hinten hoch
 S(pC([38,74,46,66,58,58,70,57,76,64,73,72,62,76,50,82,40,82]),c1,{d:2.8,in:()=>{soft(50,80,12,4,cr,.6);furTex(40,58,76,82,24,fu,.3,2.5,.5)}});
 // nahes Hinterbein gestreckt, Vorderpfoten nach vorn
 hleg(66,66,4.4,c1,{cl:1,pc:sock});haunch(67,64,6,6.5,c1,{in:()=>furTex(61,58,73,70,6,fu,.35)});
 S(pT([44,78,34,84,22,85.4],[4.2,3.4,2.8]),c1,{d:1.1,lw:1.6});paw(20,87.6,2.8,sock,{cl:1});
 // Brustflausch
 S(pC([36,70,'k',33,78,39,76,'k',40,83,45,75,'k',48,79,47,70]),cr,{d:.8,lw:1.4});
 // Kopf: groß, schief, ein Ohr geknickt
 g.save();g.translate(33,60);g.rotate(.12);g.translate(-33,-60);
 beastHead(33,60,13,c1,{sn:.26,el:1.2,elean:.3,ec:c1,ei:'#ffc898',ic:'#3a9ad0',m:0,er:.28,mz:cr,cheek:.4,cc:cr,earTuft:1,
  mo:[21,65.4,24,66.6,27,65.4],
  pat:()=>{S(pC([29,47,33,46,34,54,31,57,29,53]),cr,{lw:0,d:0,e:0,rim:0})},
  top:()=>{for(let i=0;i<3;i++)S(pC([28+i*3.6,50,'k',27+i*4,45,31+i*3.6,49.5]),c2,{lw:0,d:0,e:0,rim:0})}});
 // offenes Lachmaul mit Zunge und Zähnchen
 S(pC([22.4,66.2,26,67.4,31,66,30,71.4,25.4,72.4]),'#6a1a2a',{d:.4,e:0,lw:1,rim:0,in:()=>{S(pC([24.6,69.6,27,68.6,29.6,69.8,29.4,74,26,75]),'#ff7a90',{d:.5,e:0,lw:.7,rim:0});L([27.2,69.6,27.2,73.4],'#c8405a',.5)}});
 fang(23.6,66.6,2,.8,.1);
 L([20,52.4,23.4,50.6,26.4,51.6],OL(c1),1);L([29.6,50.6,34,49.2,37.6,51.6],OL(c1),1.2);
 blush(24.5,62.8,2.6);blush(39.5,64,3.2);
 g.restore();
 // Funken
 for(let i=0;i<5;i++)spark(70+R()*20,14+R()*18,.7+R()*.8,R()>.5?'#ffd860':'#ff9a3a')};
// 4 Brandur – gereizter Glutwolf: geduckt knurrend, Flammenkamm vom Nacken bis zum Schweif, Rauch aus den Nüstern
D[4]=({c1,c2,c3})=>{gsh(52,32);const dk=sh(c1,-.3),cr='#ffe0c0',fu=sh(c1,-.4),coal='#4a2a26';
 const ember=p=>{L(p,al('#ff5a10',.6),2.6);L(p,'#ffb040',1.3);L(p,'#fff0a0',.5)};
 // ferne Beine (breit gestemmt)
 hleg(74,60,5,dk,{cl:1.3,pc:coal});leg(36,60,26,88,4.4,2.6,dk,{kx:33,ky:74,pc:coal,cl:1.2});
 // Schweif: peitschend, brennt lichterloh
 const tl=[76,56,86,56,92,46,90,34];S(pT(tl,[4.2,4.8,4,2.2]),c2,{d:1.6});fire(90,40,7,24,-.12);fire(86,48,4,12,.2,{gl:0});
 // Rumpf: Schulter tief, Kruppe hoch
 S(pC([30,58,42,50,60,46,74,49,80,57,75,66,62,66,48,69,36,68]),c1,{d:3.2,in:()=>{soft(46,67,14,5,cr,.45);furTex(34,46,78,68,42,fu,.3,3,.2);
  [[52,50,50,57,54,63],[59,48,57,56,61,63],[66,48,64,55,68,62]].forEach(p=>ember(p))}});
 // nahe Beine, Kohlepfoten
 hleg(69,61,5.6,c1,{cl:1.6,pc:coal,cc:'#ffe0a0'});haunch(71,57,7.5,9,c1,{in:()=>{furTex(63,50,79,66,10,fu,.35);ember([69,52,72,57,70,62])}});
 leg(42,62,37,88,5.4,3.2,c1,{kx:44,ky:76,pc:coal,cl:1.6,cc:'#ffe0a0'});
 // Flammenkamm über Nacken und Rücken
 for(let i=0;i<9;i++){const t=i/8,x=26+t*46,y=50-sin(t*PI)*5+t*-2,h=17-abs(t-.3)*14;fire(x,y,4.4,h,.3,{gl:i%3?0:1})}
 // Hals nach vorn gestreckt + rußige Halskrause
 S(pT([40,58,30,56,24,54],[8.4,7.4,6.4]),c1,{d:2.2,lw:0,rim:0});
 S(pC([27,50,40,47,45,57,41,66,'k',37,71,35,64,'k',31,70,29,62,'k',25,66,24,58]),c2,{d:1.8,in:()=>furTex(24,46,46,68,14,'#ffb060',.5,3,1.4)});
 // Kopf: gesenkt, drohend
 g.save();g.translate(21,50);g.rotate(-.22);g.translate(-21,-50);
 beastHead(21,50,10.6,c1,{sn:.62,el:1.05,elean:.55,ec:c1,ei:'#ffd060',ic:'#ffd030',m:2,mz:cr,cheek:.4,cc:cr,pup:'s',earTuft:1,nc:'#2a1410',
  mo:[7.6,55.6,11,55,16,55.4,20.4,54.2],
  pat:()=>{L([20,41,22,45,20.6,48],al(coal,.7),1.2);L([25,41,26.4,45,25,48],al(coal,.7),1.1)}});
 // gefletschte Zähne
 S(pC([7.6,55.8,12,55.2,20.2,54.6,19,58.6,12,59.4,8.4,58.4]),'#5a1420',{d:.3,e:0,lw:1,rim:0,in:()=>{for(let i=0;i<5;i++)fang(9.6+i*2.3,55.2,1.7,.9,0);for(let i=0;i<4;i++)fang(10.8+i*2.3,59.4,-1.5,.8,0)}});
 fang(9,55.4,3,1.1,.1);fang(17.6,54.8,2.6,1,-.1);
 L([10.6,45.4,14.4,45.6,17,47.4],OL(c1),1.5);L([18.6,45.6,23,44.6,27,47.6],OL(c1),1.7);
 L([13,50.6,15,52.4],al(coal,.8),.7);L([14.4,49.8,16.4,51.6],al(coal,.8),.7);
 g.restore();
 // Rauch aus den Nüstern, Glutfunken
 [[4,49,2.4],[1.6,44,3],[3,38,3.6],[7,33,3]].forEach(([x,y,r],i)=>soft(x+4,y,r*1.6,r*1.4,'#d8d0d8',.5-i*.08));
 for(let i=0;i<7;i++)spark(20+R()*70,10+R()*30,.6+R()*.9,R()>.5?'#ffd860':'#ff8a3a')};
// 5 Pyrathos – brüllender Magmalöwe: Flammenkrone, Felspanzer mit Lavaadern, Pranke auf glühendem Stein
D[5]=({c1,c2,c3})=>{glow(44,44,42,'#ff7a2a',.34);gsh(52,38);const rk=c2,lava='#ffb02a',ol='#1a0e0e',fu=sh(c1,-.4);
 const crack=(p,w=1.6)=>{L(p,al('#ff5a10',.7),w+1.6);L(p,lava,w);L(p,'#fff0a0',w*.35)};
 // Lavalache und glühender Fels unter der Vorderpranke
 soft(34,88,22,3.4,'#ff7a1a',.55);
 S(pP([18,88,20,78,28,74,38,76,42,88]),sh(rk,-.1),{d:2,ol,in:()=>{crack([24,78,28,83,26,88],1);crack([33,77,35,84],.9)}});
 // ferne Beine
 hleg(78,56,6.4,sh(c1,-.3),{cl:2,cc:'#2a1a1a'});fleg(44,58,5.6,sh(c1,-.3),{cl:2,cc:'#2a1a1a'});
 // Schweif mit Felsquaste und Flamme
 const tl=[80,52,90,52,96,40,92,24];S(pT(tl,[4.6,4.2,3.2,2.2]),c1,{d:1.6});S(pC([87,34,93,20,'k',93,14,97,24,95,36]),rk,{d:1,ol});crack([91,24,92,32],.8);fire(93,24,6.5,26,-.05);
 // Rumpf: mächtige Brust
 S(pC([28,50,48,40,70,41,85,49,86,61,74,70,54,68,36,68,27,60]),c1,{d:4,in:()=>{soft(46,68,16,6,'#ffd080',.38);furTex(30,42,84,68,44,fu,.3,3,.2);crack([50,56,56,62,62,59,67,66]);crack([40,60,44,66],1)}});
 // Felspanzer
 [[46,40,57,36,63,43,55,49,46,47],[61,38,72,38,78,45,68,51,63,46],[74,42,85,46,87,57,78,57,74,50]].forEach(p=>{S(pP(p),rk,{d:2,ol});crack([p[0]+3,p[1]+3,p[4]-1,p[5]+1,p[6],p[7]-1],.9)});
 for(let i=0;i<5;i++){const x=49+i*8,y=39-sin(i*.7)*2;S(pC([x-3,y,'k',x+1.6,y-10-i%2*4,x+4,y]),sh(rk,-.1),{d:1,lw:1.5,ol});L([x+.4,y-1,x+1.2,y-6],al(lava,.8),.6)}
 // nahe Beine: Vorderpranke steht erhöht auf dem Fels
 hleg(74,58,7,c1,{cl:2.4,cc:'#2a1a1a'});haunch(76,55,9,10.5,c1,{in:()=>crack([72,51,76,58,74,63],.9)});
 S(pC([72,47,82,46,86,54,76,56]),rk,{d:1.5,ol});
 leg(40,60,30,76,6.6,4,c1,{kx:36,ky:68,cl:2.4,cc:'#2a1a1a'});
 S(pC([33,66,'k',34,60,40,60,41,67]),rk,{d:1,lw:1.4,ol});crack([36,62,37,66],.7);
 // Flammenmähne als Krone
 for(let i=0;i<13;i++){const a=-3.2+i*.42,r=18;fire(27+cos(a)*r*.78,37+sin(a)*r*.92,6.5,20+(i%2)*4,cos(a)*.45+.2,{gl:i%3?0:1})}
 const mn=[];for(let i=0;i<18;i++){const an=i/18*TAU-PI/2,r=i%2?13:18+((i*7)%3);mn.push(...(i%2?[]:['k']),25+cos(an)*r,37+sin(an)*r*1.05)};S(pC(mn),'#c8401e',{d:2.5,in:()=>{furTex(6,16,46,60,40,'#ffc060',.55,4,1.3);soft(25,37,10,10,'#7a1a0a',.4)}});
 horn([19,23,15,12,21,2],2.5,c3,{rs:3});horn([30,22,34,11,42,5],2.9,sh(c3,.1),{rs:3});
 // Kopf: zurückgeworfen, brüllend
 g.save();g.translate(22,33);g.rotate(.2);g.translate(-22,-33);
 beastHead(22,33,11.4,c1,{sn:.34,el:.4,ec:'#c8401e',ei:'#ff8a3a',ic:'#ffe040',m:2,er:.2,mz:'#ffc890',pup:'s',nc:'#3a1410',ey:.3,
  mo:[10,38,13,38.4,16,37.6],pat:()=>{crack([24,23,27,27,25,30],.8)}});
 glow(16,44,8,'#ffb02a',.6);
 S(pC([8.6,38.4,14,37.4,22,38.4,24.4,43,21,49.4,13.4,50,9,45.6]),'#4a0e14',{d:.4,e:0,lw:1.3,rim:0,ol,in:()=>{soft(17,47,7,5,'#ffb02a',.9);S(pC([13,46,17,44.4,21,46.4,20,50,14,50.4]),'#ff6a4a',{d:.5,e:0,lw:.6,rim:0})}});
 [[10.6,38.4,3.2,1.1,.15],[14.4,37.8,2,.9,0],[18,37.8,2,.9,0],[21.6,38.6,3,1.1,-.15]].forEach(a=>fang(...a));
 [[12,48.8,-2.6,1,0],[16.4,49.8,-1.8,.8,0],[20,48.8,-2.6,1,0]].forEach(a=>fang(...a));
 L([11,24.6,15,24.2,17.6,26.2],ol,1.7);L([19.4,24.2,24,22.6,28,25.6],ol,1.9);
 g.restore();
 // Brüllwellen und Funken
 g.save();g.strokeStyle=al('#ffd080',.5);g.lineWidth=.9;[9,13,17].forEach(r=>{g.beginPath();g.arc(12,50,r,2.3,3.5);g.stroke()});g.restore();
 for(let i=0;i<10;i++)spark(6+R()*86,2+R()*42,.8+R()*1.3,R()>.5?'#ffd060':'#ff8a3a')};

// 6 Tropfli – Pfützenhüpfer im Sprung: Zwinkern, Jubelflossen, Spritzkrone und Tropfenlocke
D[6]=({c1,c2,c3})=>{const deep=mix(c2,'#1a2a80',.2);
 // Pfütze mit Ringen und Spritzkrone
 soft(48,88,30,4.5,'#1a1028',.3);S(pE(48,87,27,3.6),al(c1,.75),{d:1,lw:1.2,ol:OL(c2),in:()=>{g.save();g.strokeStyle=al('#ffffff',.6);g.lineWidth=.6;[20,13,7].forEach(r=>{g.beginPath();g.ellipse(48,87,r,r*.13,0,0,TAU);g.stroke()});g.restore()}});
 [[30,84,-.7,9],[38,83,-.3,6],[60,83,.3,7],[68,84,.75,10],[48,84,0,4]].forEach(([x,y,a,h])=>{S(pC(tr([-1.6,0,'k',0,-h,1.6,0],x,y,a)),c1,{d:.6,lw:1.1,ol:OL(c2)});const q=tr([0,-h-2.6],x,y,a);el(g,q[0],q[1],1.2,1.2,al('#cfefff',.7),al('#ffffff',.9))});
 // Schwanzflosse
 S(pC([60,58,72,50,'k',79,46,76,57,74,66,'k',79,72,66,70]),c2,{d:1.2,lw:1.6,post:()=>{L([63,60,74,52],al('#ffffff',.5),.6);L([64,64,75,62],al('#ffffff',.5),.6);L([64,67,74,69],al('#ffffff',.4),.6)}});
 // Füßchen strampeln
 S(pE(36,81,4.6,2.6,.5),c2,{d:1,lw:1.4});S(pE(56,82,4.6,2.6,-.4),c2,{d:1,lw:1.4});
 // Körper: Tropfen, nach links geneigt
 g.save();g.translate(47,62);g.rotate(-.14);g.translate(-47,-62);
 const body=[57,34,'k',57,36,63,50,66,63,62,75,50,81,36,79,29,69,31,57,40,48,52,41];
 S(pC(body),c1,{d:3.5,e:2,sc:deep,in:()=>{const q=g.createLinearGradient(0,38,0,82);q.addColorStop(0,al('#ffffff',.28));q.addColorStop(.6,al(c1,0));q.addColorStop(1,al(c2,.6));g.fillStyle=q;g.fillRect(20,30,60,56);
  L([34,74,40,71,46,74,52,71,58,74],al('#ffffff',.35),.8);L([34,78,41,75,48,78,55,75,61,78],al('#ffffff',.25),.7);
  [[58,58,2.2],[60,66,1.4],[55,70,1],[51,52,1.1],[35,72,.9]].forEach(([x,y,r])=>{el(g,x,y,r,r,al('#ffffff',.15),al('#ffffff',.7));hl(x-r*.35,y-r*.35,r*.3,r*.22)})},post:()=>soft(40,52,10,7,'#ffffff',.35)});
 // Tropfenlocke
 S(pC([54,37,'k',58,30,63,27,66,30,64,34,61,33,61,31]),c1,{d:.8,lw:1.5,sc:deep});
 hl(38,51,4.5,2.4,-.7,.8);hl(44.5,46.5,1.4,1,-.7,.8);hl(62,68,1.2,3,.3,.35);
 // Gesicht: ein Auge zwinkert
 eye(47.5,62.5,5.6,{ic:'#1a5ab8',m:0,sk:c1,h:1.2});
 L([31,63.4,34.6,60.6,38.4,63.2],OL(c1),1.5);L([31.4,59.4,33,58],OL(c1),.8);L([36.6,58.2,38.4,59.4],OL(c1),.8);
 S(pC([35,69.4,40,70.4,45.4,69.6,43.4,76,37.4,75.6]),'#3a1430',{d:.5,e:0,lw:1.1,rim:0,in:()=>el(g,40.6,76,3,2,'#ff7a9a')});
 blush(31,68,2.8);blush(54,70,3.2);
 g.restore();
 // Jubelflossen
 S(pC([27,62,19,55,'k',15,50,21,50,'k',22,45,26,51,31,58]),c2,{d:1,lw:1.5,post:()=>L([21,52,27,59],al('#ffffff',.5),.6)});
 S(pC([64,56,70,47,'k',70,41,74,46,'k',79,45,75,51,69,60]),sh(c2,-.1),{d:1,lw:1.5,post:()=>L([72,48,67,57],al('#ffffff',.5),.6)});
 // Blasen
 [[68,30,2.6],[73,23,1.6],[22,36,1.8],[17,30,1.1]].forEach(([x,y,r])=>{el(g,x,y,r,r,al('#cfefff',.45),al('#ffffff',.9));hl(x-r*.3,y-r*.3,r*.3,r*.22)})};
// Echsen-/Schlangenkopf nach links
function serpHead(x,y,s,c,o={}){const jc=o.jc||LIT(c),ol=o.ol||OL(c);
 if(o.back)o.back();
 if(o.open){S(pC([x-s*1.45,y+s*.25,x-s*.3,y+s*.15,x+s*.3,y+s*.45,x-s*.2,y+s*1,x-s*1.2,y+s*.8]),'#3a1020',{d:0,e:0,lw:1.8,ol,in:()=>{el(g,x-s*.6,y+s*.8,s*.5,s*.2,'#e05a7a')}})}
 S(pC([x+s*.75,y-s*.6,x-s*.1,y-s*.9,x-s*.75,y-s*.62,'k',x-s*1.55,y-s*.25,x-s*1.7,y+s*.05,x-s*1.45,y+s*.3,x-s*.6,y+s*.42,x+s*.4,y+s*.6,x+s*.95,y+s*.1]),c,{d:s*.18,e:s*.1,ol,in:()=>{
  S(pC([x-s*1.5,y+s*.22,x-s*.5,y+s*.32,x+s*.5,y+s*.52,x+s*.3,y+s*.9,x-s*.6,y+s*.9]),jc,{lw:0,d:s*.1,e:0,rim:0});if(o.pat)o.pat();if(o.sc!==0)scales(x-s*.6,y-s*.9,x+s*1,y+s*.1,s*.32,OL(c),.3,.5)}});
 if(o.open){S(pC([x-s*1.3,y+s*.6,x-s*.4,y+s*.75,x+s*.4,y+s*.6,x+s*.2,y+s*1.05,x-s*.8,y+s*1.15]),jc,{d:s*.12,e:0,lw:1.6,ol});
  fang(x-s*1.2,y+s*.27,s*.42,s*.12,.1);fang(x-s*.7,y+s*.34,s*.32,s*.1,.05)}
 else L([x-s*1.5,y+s*.27,x-s*.7,y+s*.35,x+s*.05,y+s*.3],ol,.9);
 el(g,x-s*1.35,y-s*.15,s*.13,s*.07,'#1a1020',0,-.4);
 L([x-s*1.15,y-s*.62,x-s*.5,y-s*.78,x+s*.05,y-s*.6],al(ol,.8),s*.13);
 eye(x-s*.95,y-s*.32,s*.2,{far:1,ic:o.ic||'#f0c030',m:o.m??2,sk:c,pup:o.pup??'s'});eye(x-s*.25,y-s*.3,s*.27,{ic:o.ic||'#f0c030',m:o.m??2,sk:c,pup:o.pup??'s',glow:o.eg});
 if(o.top)o.top()}
// Schlangenkörper: Rückenseite mit Schuppen, Bauchband hell
function serpBody(sp,w,c,bc,o={}){S(pT(sp,w,44),c,{d:o.d??3,in:()=>{const t=tube(sp,w,44);g.save();g.translate(1.6,2.2);F(pT(sp,w.map(v=>v*.62),44),bc);g.restore();
  g.strokeStyle=al(OL(bc),.35);g.lineWidth=.5;for(let i=2;i<44;i+=2){const a=t.R[i],b=t.s[i];g.beginPath();g.moveTo(b[0]+1.6,b[1]+2.2);g.lineTo(a[0]+1.6,a[1]+2.2);g.stroke()}
  if(o.pat)o.pat(t);scales(0,0,96,96,o.ss??3.2,OL(c),.22,.5)}})}
// 7 Wogar – Flussschlange in der Strömung: Segelkamm, Barteln, gelassenes Lächeln, Gischt am Leib
D[7]=({c1,c2,c3})=>{gsh(56,32);const sp=[94,70,86,82,70,86,54,82,46,72,46,60,40,48,32,40],w=[1.2,5,7.5,8.2,7.8,6.8,6,5.6];
 const foam=(x,y,r)=>{g.save();g.strokeStyle=al('#ffffff',.9);g.lineWidth=1.3;g.lineCap='round';[-1,0,1].forEach(k=>{g.beginPath();g.arc(x+k*r*.62,y,r*.36,PI*1.05,PI*1.95);g.stroke()});g.restore();for(let i=0;i<4;i++)el(g,x-r+R()*r*2,y-r*.5-R()*r*.7,.6+R()*.5,.6+R()*.5,al('#ffffff',.85))};
 // Strömungslinien hinten
 [[4,78,26,74,46,78],[52,90,70,87,94,90]].forEach(p=>L(p,al('#c8f0ff',.55),1.2));
 const t=tube(sp,w,44);
 // durchgehender Segelkamm mit Strahlen
 const top=[],base=[];for(let i=6;i<=42;i+=2){const a=t.L[i],b=t.R[i],up=a[1]<b[1]?a:b,s0=t.s[i],nx=up[0]-s0[0],ny=up[1]-s0[1],l=hypot(nx,ny),h=6.5*sin((i-6)/36*PI)**.6+1.5+(i%4?0:1.6);top.push([up[0]+nx/l*h,up[1]+ny/l*h]);base.push(up)}
 const fin=[];base.forEach(p=>fin.push(p[0],p[1]));for(let i=top.length-1;i>=0;i--){fin.push('k',top[i][0],top[i][1])}
 S(pC(fin),al(c3,.9),{d:.8,e:0,lw:1.2,ol:OL(c2),rim:0,post:()=>base.forEach((p,i)=>{if(i%2==0)L([p[0],p[1],top[i][0],top[i][1]],al(c2,.7),.6)})});
 serpBody(sp,w,c1,c3,{pat:t=>{for(let i=5;i<42;i+=4){const p=t.L[i],q=t.s[i],r=t.R[i];L([p[0],p[1],(p[0]+q[0])/2+1.4,(p[1]+q[1])/2,q[0],q[1]],al(c2,.75),1.6)}}});
 // Schwanzflosse
 S(pC([93,68,'k',99,58,96,69,'k',100,78,91,72]),c2,{d:.8,lw:1.4,post:()=>{L([93,69,97,62],al('#fff',.5),.5);L([93,71,97,75],al('#fff',.5),.5)}});
 // Brustflosse
 S(pC([44,62,36,64,'k',30,70,37,70,'k',36,76,42,71,46,66]),al(c3,.92),{d:.8,lw:1.3,ol:OL(c2),post:()=>{L([44,64,34,69],al(c2,.6),.5);L([44,66,38,73],al(c2,.6),.5)}});
 // Kopf mit Ohrenflossen und Barteln
 g.save();g.translate(28,36);g.rotate(.1);g.translate(-28,-36);
 serpHead(28,36,9.4,c1,{jc:c3,ic:'#ffd040',m:1,pup:'r',back:()=>{for(let i=0;i<4;i++)S(pC([32,34,'k',41+i*1.6,20+i*5.4,38+i*.6,37+i*1.6]),al(c3,.92),{d:.8,lw:1.3,ol:OL(c2),post:()=>L([33,34,40+i*1.6,23+i*5.4],al(c2,.6),.5)})},
  pat:()=>{S(pC([30,28,35,28,36,33,31,34]),al(c2,.6),{lw:0,d:0,e:0,rim:0})}});
 L([14.6,38.6,19,40.6,24,40.8,28.4,38.4],OL(c1),1.1);L([28.4,38.4,29.6,37],OL(c1),.9);
 L([15,39,10,44,11,50],OL(c2),1.3);L([15,39,10,44,11,50],c3,.6);L([17,40,14,46,16,52],OL(c2),1.2);L([17,40,14,46,16,52],c3,.5);
 blush(25,39.4,2.2);
 g.restore();
 // Gischt, wo der Leib das Wasser schneidet
 foam(52,86,6);foam(70,89,7);foam(84,86,5);foam(46,74,3);
 for(let i=0;i<6;i++)el(g,10+R()*26,52+R()*26,.8+R(),.8+R(),al('#ffffff',.3),al('#ffffff',.8))};
// 8 Maelstryx – Schlange der Tiefe: steigt brüllend aus dem Strudel, Leuchtrunen, Kiemenkrause, Dreizack-Schweif
D[8]=({c1,c2,c3})=>{glow(50,50,40,c3,.24);const sw=c3,bl=mix(c3,c1,.5),ol=OL(c2);
 const gl=(p,w=1.1)=>{g.save();g.shadowColor=sw;g.shadowBlur=5;L(p,sw,w);g.restore();L(p,'#ffffff',w*.35)};
 // Strudel
 soft(54,85,38,8,c2,.55);
 for(let i=0;i<7;i++){g.save();g.strokeStyle=al(i%2?'#ffffff':sw,.6-i*.06);g.lineWidth=1.8-i*.2;g.beginPath();g.ellipse(54,85,36-i*5,7.4-i*1,0,PI*(.05+i*.17),PI*(1.55+i*.13));g.stroke();g.restore()}
 [[20,82,-.9,8],[30,79,-.4,6],[82,80,.5,7],[90,83,.9,9]].forEach(([x,y,a,h])=>S(pC(tr([-1.8,0,'k',0,-h,1.8,0],x,y,a)),bl,{d:.6,lw:1.1,ol}));
 const sp=[92,52,90,70,76,82,58,86,42,82,32,72,38,61,52,57,63,49,63,37,55,27,43,22],w=[1.5,6,9,10.4,10.4,10.2,9.6,9,8.6,8,7.6,7.2];
 const t=tube(sp,w,44);
 // Rückenstacheln mit Flossenhaut
 for(let i=10;i<42;i+=3){const a=t.L[i],b=t.s[i],nx=(a[0]-b[0]),ny=(a[1]-b[1]),l=hypot(nx,ny),h=8.5-abs(i-28)*.12;S(pC([a[0]-ny/l*3,a[1]+nx/l*3,'k',a[0]+nx/l*h+ny/l*1.5,a[1]+ny/l*h-nx/l*1.5,a[0]+ny/l*3,a[1]-nx/l*3]),c2,{d:1,lw:1.4,post:()=>L([a[0],a[1],a[0]+nx/l*h*.8,a[1]+ny/l*h*.8],al(sw,.7),.6)})}
 serpBody(sp,w,c1,bl,{ss:3.6,pat:t=>{for(let i=5;i<44;i+=4){const p=t.L[i],q=t.s[i];gl([p[0]*.7+q[0]*.3,p[1]*.7+q[1]*.3,(p[0]+q[0])/2+1.4,(p[1]+q[1])/2+.6,p[0]*.35+q[0]*.65,p[1]*.35+q[1]*.65+1.6])}
  for(let i=7;i<44;i+=4){const p=t.L[i],q=t.s[i];el(g,(p[0]*.55+q[0]*.45),(p[1]*.55+q[1]*.45),.9,.9,sw)}}});
 // Dreizack-Schweif
 [[-.75,9],[-.05,12],[.65,9]].forEach(([a,l])=>S(pC(tr([-1.7,0,'k',0,-l,1.7,0],92.5,53,a+.15)),c2,{d:.8,lw:1.4,post:()=>{const q=tr([0,-l*.8],92.5,53,a+.15);L([92.5,53,q[0],q[1]],al(sw,.7),.6)}}));
 // Kopf: Kiemenkrause, Tiefseehörner, offenes Leuchtmaul
 g.save();g.translate(35,23);g.rotate(-.1);g.translate(-35,-23);
 serpHead(35,23,10.6,c1,{jc:bl,ic:sw,m:2,open:1,eg:sw,
  back:()=>{for(let i=0;i<5;i++){const a=-1.25+i*.5,x=42,y=23;S(pC(tr([0,-2.4,'k',15-abs(i-2)*1.6,0,0,2.4],x,y,a)),i%2?c2:sh(c2,.12),{d:.8,lw:1.4,post:()=>{const q=tr([12-abs(i-2)*1.6,0],x,y,a);L([x,y,q[0],q[1]],al(sw,.75),.6)}})}},
  top:()=>{horn([36,15,41,7,50,5],2,'#cfe8f8',{rs:3});horn([28,16,28,7,33,0],1.7,'#e8f4ff',{rs:3});horn([32,15,35,9,40,7],1.1,'#dcecfa',{rs:3});
   gl([23,21,29,19,33,22],.9);el(g,31,16.4,1.5,1.5,sw);hl(30.6,16,.5,.4)}});
 glow(24,32,6,sw,.6);
 L([20.4,24.8,16,31,18,38],ol,1.4);L([20.4,24.8,16,31,18,38],sw,.6);L([23,26,21,33,24,39],ol,1.3);L([23,26,21,33,24,39],sw,.55);
 g.restore();
 // Leuchtblasen und Tiefenfunken
 for(let i=0;i<10;i++){const x=8+R()*80,y=24+R()*56;el(g,x,y,.7+R()*1.2,.7+R()*1.2,al('#ffffff',.2),al('#cfffff',.8))}
 for(let i=0;i<5;i++)spark(6+R()*84,4+R()*30,.7+R(),sw)};
// 9 Knabbs – Nimmersatt-Nager: Hamsterbacken, Kerbe im Ohr, knabbert an einem Wanderschuh
D[9]=({c1,c2,c3})=>{gsh(50,23);const cr='#fff2dc',dk=sh(c1,-.25),fu=sh(c1,-.4),lea='#9a5f34';
 // buschiger Ringelschweif
 const tl=[58,84,72,80,78,66,72,52,62,48,60,56];S(pT(tl,[3,6.5,8,7.6,5.4,3]),c1,{d:2,in:()=>{furTex(54,44,84,86,36,fu,.4,3,-1.4);for(let i=1;i<6;i++){const s=samp(tl,7)[i];L([s[0]-6,s[1]-1,s[0],s[1]+2,s[0]+6,s[1]],al(c2,.7),1.7)}}});
 strands([60,48,57,44,63,48,62,43,66,49,67,44],c2,.8,.8);
 // Körper: kleine Birne
 S(pC([40,72,46,64,57,64,64,73,62,84,50,87,40,85,36,79]),c1,{d:3,in:()=>{S(pC([40,72,47,69,53,75,52,85,44,86,39,81]),cr,{lw:0,d:1.5,e:0,rim:0});furTex(40,64,64,86,24,fu,.35,2.5,1.2)}});
 S(pE(60,85,7.4,3.4),dk,{d:1,lw:1.6});for(let i=0;i<3;i++)L([54.5+i*2.2,84.5,54+i*2.2,87.5],al(OL(c1),.6),.5);
 S(pE(40,86,5,2.6),dk,{d:.8,lw:1.5});
 // Riesenohren, eins mit Bisskerbe
 S(pE(33,38,6,8,-.35),dk,{d:1.5,in:()=>el(g,33,39,3.8,5.8,'#e89a8a',0,-.35)});
 S(pC([47,44,46,34,52,28,60,30,63,38,'k',60,39,61,42,'k',62,45,58,49,50,49]),c1,{d:2,in:()=>{S(pC([49,43,49,35,53,31,58,33,60,38,57,45,51,46]),'#f4aa98',{lw:0,d:1,e:0,rim:0});soft(54,43,4,4,'#c06a6a',.4)}});
 // Kopf: groß, mit vollgestopften Backen
 S(pC([27,56,30,45,40,40,52,42,59,50,59,60,53,67,42,69,31,67,26,62]),c1,{d:2.6,in:()=>{S(pC([24,60,30,56,38,60,40,68,31,68]),cr,{lw:0,d:.8,e:0,rim:0});furTex(32,42,58,62,14,fu,.35,2.5,.3);S(pC([39,41,45,40,46,46,42,48]),c2,{lw:0,d:0,e:0,rim:0})}});
 S(pE(52,62,7.4,6.2,.2),c1,{d:1.6,lw:1.6,in:()=>soft(50,60,4,3,cr,.6)});S(pE(30,63,5.4,5,-.1),LIT(c1),{d:1.2,lw:1.5});
 S(pC([58,54,'k',63,55,59,58,'k',63,61,58,62]),c1,{d:.8,lw:1.2});
 eye(33,52,3.6,{far:1,ic:'#5a3a20',m:0,sk:c1});eye(43,52,4.3,{ic:'#5a3a20',m:0,sk:c1});
 L([29.6,47,33,45.6,36,46.6],OL(c1),.9);L([39.6,45.6,44,44.2,48,46.6],OL(c1),1.1);
 blush(49,60,3.2);blush(28,61,2.2);
 nose(26.4,57,1.7,'#5a2a2a');strands([27,58,18,55,27,59,18,60,28,60,20,64],'#ffffff',.4,.65);
 // Wanderschuh mit Bissloch
 const boot=[14,66,'k',15,58,22,58,'k',24,62,27,66,'k',26,70,30,72,36,73,38,78,36,81,16,81,13,78];
 S(pC(boot),lea,{d:1.6,lw:1.6,in:()=>{F(pP([12,78,40,78,40,82,12,82]),'#3a2a22');for(let i=0;i<5;i++)L([15+i*5,78,15+i*5,82],al('#000',.4),.5);
  [[19,63],[21,67],[24,70]].forEach(([x,y])=>{el(g,x,y,.8,.8,'#e8d8b0');L([x,y,x+5,y-1.6],'#e8d8b0',.6)})}});
 S(pC([27,66,'k',26,70,30,72,'k',33,70,31,66]),'#3a2418',{lw:0,d:0,e:0,rim:0});
 // Nagezähne im Leder
 rr(g,26.6,61.4,4.6,5.4,1);g.fillStyle='#fffaf0';g.fill();g.strokeStyle='#4a3020';g.lineWidth=.6;g.stroke();L([28.9,61.6,28.9,66.6],'#4a3020',.4);
 // Pfötchen halten fest
 S(pE(37,74,3.6,2.6,-.4),c1,{d:1,lw:1.4});S(pE(20,72,2.8,2.3,.4),dk,{d:.8,lw:1.4});
 // Krümel fliegen
 for(let i=0;i<7;i++){const x=6+R()*18,y=50+R()*30;S(pP(tr([-1,-.6,1,-.8,.8,.8,-.8,.6],x,y,R()*3)),R()>.5?lea:'#e8d8b0',{d:.3,e:0,lw:.6,rim:0})}
 L([10,56,7,53],al('#fff',.6),.7);L([8,62,4,61],al('#fff',.6),.7)};
// 10 Knabbrax – aufgerichteter Biberkoloss: Meißelzähne, zernagter Stamm in den Pranken, Kellenschweif
D[10]=({c1,c2,c3})=>{gsh(52,36);const dk=sh(c1,-.3),cr='#f0dcc0',st=c2,fu=sh(c1,-.4),wd='#b07a48',wl='#f0d8a8',ol2='#2a1a10';
 // Kellenschweif als Stütze
 S(pC([64,76,'k',86,66,96,70,'k',98,82,84,88,66,87]),'#6a5040',{d:2,ol:ol2,in:()=>{g.save();g.strokeStyle=al(ol2,.45);g.lineWidth=.5;for(let i=0;i<11;i++){g.beginPath();g.moveTo(62+i*4,62);g.lineTo(56+i*4,92);g.stroke();g.beginPath();g.moveTo(60,64+i*3);g.lineTo(100,60+i*3);g.stroke()}g.restore()}});
 // Hinterpfoten
 S(pE(66,85,9,4),dk,{d:1.2});[0,1,2].forEach(i=>claw(58+i*3.4,87,.3,2.2));
 // Rumpf: aufrecht, bullig
 S(pC([32,52,40,38,56,34,70,42,76,58,74,76,64,86,46,88,34,82,29,66]),c1,{d:4,in:()=>{S(pC([32,58,40,52,50,58,54,74,48,87,38,84,31,70]),cr,{lw:0,d:1.6,e:0,rim:0});furTex(30,36,76,86,64,fu,.35,3.5,1.1);
  for(let i=0;i<5;i++)S(pC([58+i*3.4,40+i*7,64+i*2.6,42+i*7,62+i*2.6,48+i*7,57+i*3,46+i*7]),st,{lw:0,d:1,e:0,rim:0})}});
 for(let i=0;i<7;i++){const t=i/6,x=56+t*19,y=36+t*t*30;S(pC(tr([-2.6,0,'k',0,-5.4-(i%2)*2,2.6,0],x,y,.5+t*.8)),c1,{d:.8,e:0,lw:1.2})}
 S(pE(42,85.6,9,4),c1,{d:1.2});[0,1,2].forEach(i=>claw(34+i*3.4,87.6,.3,2.4));
 // zernagter Stamm quer vor der Brust
 const logp=[6,62,8,56,26,52,'k',33,57,40,52,'k',60,49,62,55,62,61,'k',42,64,34,62,'k',27,66,8,68];
 S(pC(logp),wd,{d:1.8,lw:1.8,ol:ol2,in:()=>{for(let i=0;i<9;i++)L([6+i*7,52+R()*3,10+i*7,66+R()*3],al(ol2,.3),.5);S(pC([27,53,33,57,40,52,41,63,34,62,28,65]),wl,{lw:0,d:.6,e:0,rim:0});for(let i=0;i<5;i++)L([29+i*2.4,55,30+i*2.4,63],al(wd,.6),.4)}});
 S(pE(7,62,2.6,6,.1),wl,{d:.6,lw:1.4,ol:ol2,in:()=>{el(g,7,62,1.6,4,0,al(wd,.8));el(g,7,62,.7,1.8,0,al(wd,.8))}});
 // Pranken packen zu
 S(pT([58,50,62,58,56,62],[5.6,5,4.4]),c1,{d:1.4,lw:1.7});S(pE(54,61,5,4,.3),c1,{d:1.2,lw:1.6});[0,1,2].forEach(i=>claw(50+i*2.6,64.4,1.2,2.2));
 S(pE(20,61,4.4,3.6,-.2),dk,{d:1,lw:1.6});[0,1,2].forEach(i=>claw(17+i*2.4,64.4,1.3,2));
 // Kopf
 S(pE(42,22,4.8,4.4),dk,{d:1.2,in:()=>el(g,42,22.6,2.8,2.5,'#d08a7a')});S(pC([53,26,52,19,57,16,62,19,62,25,'k',60,26,60,29]),c1,{d:1.2,in:()=>el(g,57,22,3,3,'#e09a8a')});
 S(pC([21,36,25,27,36,20,51,20,60,29,59,42,50,49,36,50,24,46]),c1,{d:2.8,in:()=>{S(pC([19,37,27,33,38,38,42,48,31,50,22,45]),cr,{lw:0,d:1,e:0,rim:0});S(pC([36,22,47,20,56,25,51,30,40,28]),st,{lw:0,d:.6,e:0,rim:0});furTex(27,20,59,46,18,fu,.35)}});
 S(pC([50,36,'k',64,36,60,42,'k',65,46,56,46]),cr,{d:.8,lw:1.2});
 S(pC([21,40,24,50,'k',28,55,33,50,33,41]),'#3a1a18',{d:0,e:0,lw:1.6,ol:OL(c1)});
 rr(g,21.4,40,5.2,11,1.4);g.fillStyle='#ffb040';g.fill();g.strokeStyle='#5a3010';g.lineWidth=.8;g.stroke();rr(g,26.8,40,5.2,10.4,1.4);g.fillStyle='#ffc860';g.fill();g.stroke();hl(23.2,43.5,.7,2.6,0,.7);hl(28.6,43.5,.7,2.4,0,.6);
 nose(21.6,34.4,2.3,'#2a1a1a');strands([21,37,10,34,21,38,10,39,22,39,12,44],'#ffffff',.4,.6);
 eye(30,29.4,3.1,{far:1,ic:'#c03a20',m:2,sk:c1});eye(40,28.8,3.7,{ic:'#c03a20',m:2,sk:c1});
 L([25.6,25.8,30,25.4,33,27.4],OL(c1),1.6);L([35.6,25.4,41,23.6,45.4,26.4],OL(c1),1.8);
 // Späne
 for(let i=0;i<9;i++){const x=4+R()*40,y=30+R()*22;S(pP(tr([-1.6,-.5,1.6,-.7,1.2,.7,-1.4,.5],x,y,R()*3)),R()>.4?wl:wd,{d:.3,e:0,lw:.6,rim:0})}};
// Federflügel als geschlossene Silhouette: Schulter (x,y), Armrichtung a, Armlänge len, Federlänge fl
function fwing(x,y,a,len,fl,c,ct,n=7,o={}){const sd=o.side??1,fan=o.fan??1.4,ol=o.ol||OL(c),Fe=[];
 for(let i=0;i<n;i++){const t=i/(n-1),r=len*(.12+.88*t),bx=x+cos(a)*r,by=y+sin(a)*r,fa=a+sd*(fan*(1-t)+(o.tilt??.25)),l=fl*(.5+.6*t*t);Fe.push([bx,by,l,fa,bx+cos(fa)*l,by+sin(fa)*l])}
 const E=[x+cos(a)*len*1.04,y+sin(a)*len*1.04],w=len*.12+1.5,nx=-sin(a)*sd,ny=cos(a)*sd;
 const p=[x-nx*w*.6,y-ny*w*.6,x+cos(a)*len*.5-nx*w,y+sin(a)*len*.5-ny*w,E[0],E[1]];
 for(let i=n-1;i>=0;i--){const f=Fe[i];p.push('k',f[4],f[5]);if(i>0){const q=Fe[i-1],mx=(f[4]+q[4])/2,my=(f[5]+q[5])/2,bx=(f[0]+q[0])/2,by=(f[1]+q[1])/2;p.push('k',mx+(bx-mx)*.16,my+(by-my)*.16)}}
 p.push(x+nx*w*1.2,y+ny*w*1.2);
 S(pC(p),ct,{d:2.2,e:1.4,lw:1.6,ol,in:()=>{
  const q=g.createLinearGradient(x,y,Fe[n-1][4],Fe[n-1][5]);q.addColorStop(0,al(sh(ct,-.2),.6));q.addColorStop(1,al(LIT(ct),.0));g.fillStyle=q;g.fillRect(0,0,96,96);
  Fe.forEach(([bx,by,l,fa,tx,ty],i)=>{g.save();g.strokeStyle=al(ol,.55);g.lineWidth=.6;g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(bx+cos(fa)*l*.6+nx*.8,by+sin(fa)*l*.6+ny*.8,tx,ty);g.stroke();
   g.strokeStyle=al('#ffffff',.35);g.lineWidth=.45;g.beginPath();g.moveTo(bx+cos(fa)*l*.3-nx*.8,by+sin(fa)*l*.3-ny*.8);g.lineTo(tx-cos(fa)*1.5-nx*.6,ty-sin(fa)*1.5-ny*.6);g.stroke();g.restore();if(o.fin)o.fin(bx,by,l,fa)});
  // Deckfedern
  const cp=[x-nx*w,y-ny*w,E[0]-nx*w*.4,E[1]-ny*w*.4];for(let i=n-1;i>=0;i--){const f=Fe[i],u=.42;cp.push('k',f[0]+cos(f[3])*f[2]*u,f[1]+sin(f[3])*f[2]*u);if(i>0){const h=Fe[i-1];cp.push((f[0]+h[0])/2+cos(f[3])*f[2]*u*.75,(f[1]+h[1])/2+sin(f[3])*f[2]*u*.75)}}cp.push(x+nx*w*2,y+ny*w*2);
  S(pC(cp),o.cc||mix(c,ct,.3),{lw:1,ol:al(ol,.7),d:1.2,e:.8,rim:0,in:()=>{for(let r=0;r<2;r++)Fe.forEach((f,i)=>{const u=.12+r*.14,px=f[0]+cos(f[3])*f[2]*u,py=f[1]+sin(f[3])*f[2]*u;g.save();g.strokeStyle=al(ol,.35);g.lineWidth=.5;g.beginPath();g.arc(px,py,1.6+r*.4,f[3]-1.2,f[3]+1.2);g.stroke();g.restore()})}});
  S(pC([x-nx*w*1.2,y-ny*w*1.2,x+cos(a)*len*.55-nx*w*1.05,y+sin(a)*len*.55-ny*w*1.05,E[0]+cos(a)*.5,E[1]+sin(a)*.5,x+cos(a)*len*.6+nx*w*.4,y+sin(a)*len*.6+ny*w*.4,x+nx*w*.8,y+ny*w*.8]),c,{lw:0,d:1,e:.7,rim:0})}})}
function birdHead(x,y,s,c,o={}){const bc=o.bc||'#ffb84a',ol=o.ol||OL(c);
 if(o.back)o.back();
 S(pC([x+s*.95,y,x+s*.6,y-s*.8,x-s*.2,y-s*.95,x-s*.85,y-s*.45,x-s*.95,y+s*.25,x-s*.4,y+s*.85,x+s*.5,y+s*.8]),c,{d:s*.2,e:s*.1,ol,in:()=>{if(o.mask)o.mask()}});
 const bl=o.bl??1;
 S(pC([x-s*.75,y-s*.28,x-s*(1.1+.4*bl),y-s*.08,'k',x-s*(1.25+.55*bl),y+s*(.32+.15*bl),x-s*(1.05+.25*bl),y+s*.2,x-s*.75,y+s*.25]),bc,{d:s*.08,e:s*.06,lw:1.4,post:()=>L([x-s*.8,y-s*.18,x-s*(1.1+.3*bl),y-s*.02],al('#ffffff',.6),.5)});
 S(pC([x-s*.78,y+s*.24,x-s*(1+.2*bl),y+s*.26,x-s*.9,y+s*.42,x-s*.65,y+s*.38]),sh(bc,-.15),{d:.4,e:0,lw:1.1});
 el(g,x-s*.97,y-s*.08,s*.07,s*.045,OL(bc));
 eye(x-s*.62,y-s*.18,s*(o.er??.2),{far:1,ic:o.ic||'#ffb020',m:o.m??1,sk:c});eye(x-s*.05,y-s*.2,s*(o.er??.2)*1.12,{ic:o.ic||'#ffb020',m:o.m??1,sk:c});
 if(o.top)o.top()}
// 11 Flatterling – Windspatz beim Tanz: Flügel hoch, Augen selig zu, Schnabel trällert, Blätter wirbeln
D[11]=({c1,c2,c3})=>{gsh(48,15,88,3);const cr='#f4f8ff',fu=sh(c1,-.35);
 // Windwirbel hinter dem Körper
 g.save();g.strokeStyle=al('#ffffff',.6);g.lineWidth=1;g.lineCap='round';[[48,62,30,9,-.2,.3,1.5],[48,66,36,6,.1,1.1,2.1],[50,56,24,12,-.3,1.5,2.4]].forEach(([x,y,rx,ry,r,a,b])=>{g.beginPath();g.ellipse(x,y,rx,ry,r,PI*a,PI*b);g.stroke()});g.restore();
 // Schwanzfedern flattern
 for(let i=0;i<4;i++)feather(60,70,14-i,3.2,.25+i*.28,i%2?c2:sh(c2,.12),{lw:1.1});
 // ferner Flügel, hochgerissen
 fwing(50,56,-2.1,9,15,sh(c1,-.14),sh(c2,-.15),5,{side:-1,fan:1.1,tilt:.2});
 // Beinchen: eins steht auf der Zehenspitze, eins kickt
 L([50,78,51,84,48,86.6],c3,1.5);L([51,84,53.4,86.4],c3,1.2);L([51,84,51,87],c3,1.2);
 L([42,78,36,82,32,80.6],c3,1.5);L([36,82,33,84.6],c3,1.2);L([36,82,35.6,85.4],c3,1.2);
 // Körper: Federkugel, leicht zurückgelehnt
 g.save();g.translate(47,64);g.rotate(-.12);g.translate(-47,-64);
 S(pC([30,64,33,52,47,46,60,51,65,63,61,75,48,81,36,78]),c1,{d:3,in:()=>{S(pC([30,66,38,62,46,68,48,80,38,79]),cr,{lw:0,d:1.5,e:0,rim:0});furTex(34,50,62,80,30,fu,.35,2.5,1.1);
  for(let i=0;i<10;i++){const x=34+R()*10,y=66+R()*12;L([x,y,x+1.4,y+1.2,x+2.8,y],al(sh(c1,-.25),.5),.5)}}});
 // Federtolle, vom Wind nach hinten geweht
 [[-.3,9],[-.7,10.5],[-1.15,8]].forEach(([a,l],i)=>feather(43,49,l,2.3,a,i%2?sh(c2,.15):c2,{lw:1.1}));
 // Gesicht: glücklich geschlossene Augen, offener Schnabel
 L([30,58.4,33,55.6,36,58.2],OL(c1),1.4);L([38.4,58,42.2,54.8,46,58],OL(c1),1.6);
 S(pC([30.6,61,'k',22,60,30.6,63.6]),c3,{d:.5,e:.3,lw:1.2});S(pC([30.6,64,'k',24.6,67.6,31.6,66.6]),sh(c3,-.15),{d:.4,e:0,lw:1.1});
 F(pC([30,63.4,26,64.6,30.6,65.6]),'#c8405a');
 blush(46,63.4,3);blush(30.5,60,1.4);
 g.restore();
 // naher Flügel, weit ausgebreitet
 fwing(56,60,-.95,10,16,c1,c2,6,{side:1,fan:1.45,tilt:.3});
 // Noten und tanzende Blätter
 g.save();g.fillStyle='#ffffff';g.strokeStyle=OL(c2);g.lineWidth=.8;[[17,50,1],[11,42,.8]].forEach(([x,y,z])=>{g.beginPath();g.ellipse(x,y,1.8*z,1.3*z,-.4,0,TAU);g.fill();g.stroke();g.beginPath();g.moveTo(x+1.6*z,y-.4);g.lineTo(x+1.6*z,y-7*z);g.lineTo(x+4.6*z,y-5.6*z);g.stroke()});g.restore();
 [[78,44,.6],[84,70,2.2],[16,72,1.2],[70,26,-.4]].forEach(([x,y,a],i)=>leafS(x,y,5,2,a,i%2?'#8be06a':'#ffc24a',{lw:.9}))};
// 12 Böenfalk – Späher auf dem Ast: vorgebeugt gegen die Böe, Bartstreif, zerzauste Haube, scharfer Blick
D[12]=({c1,c2,c3})=>{gsh(52,24);const cr='#eef2ff',wd='#7a5a42';
 // Windstreifen
 [[60,14,78,10,92,16],[66,30,84,26,96,32],[70,60,86,57,96,62]].forEach(p=>L(p,al('#ffffff',.6),.9));
 // ferner Flügel halb geöffnet, hält die Balance
 fwing(46,42,-1.35,17,23,sh(c1,-.22),sh(c2,-.18),7,{side:1,fan:1.0,tilt:.15});
 // Schwanzfächer
 for(let i=0;i<5;i++)feather(60,70,18-i,3.6,.35+i*.14,i%2?c2:sh(c2,.12),{lw:1.1});
 // knorriger Ast mit Blatt
 S(pT([6,84,30,80,58,82,92,78],[3,4.2,4,2.6]),wd,{d:1.4,lw:1.7,in:()=>{for(let i=0;i<12;i++)L([8+i*7,78+R()*3,13+i*7,80+R()*4],al('#2a1a10',.35),.5)}});
 S(pT([70,80,78,72,84,70],[2,1.4,.8]),wd,{d:.6,lw:1.3});leafS(84,70,6,2.4,-.5,'#7ac85a',{lw:.9});leafS(80,72,5,2,-1.6,'#5fb04a',{lw:.9});
 // Körper: nach vorn geduckt
 g.save();g.translate(46,60);g.rotate(-.2);g.translate(-46,-60);
 S(pC([28,46,34,36,46,34,58,44,62,60,56,74,44,79,34,73,28,60]),c1,{d:3,in:()=>{S(pC([27,50,34,48,42,58,44,78,36,75,29,62]),cr,{lw:0,d:1.5,e:0,rim:0});for(let i=0;i<18;i++){const x=29+R()*12,y=52+R()*23;L([x,y,x+1.1,y+.9,x+2.2,y],al(c2,.7),.6)}}});
 g.restore();
 // Federhosen und Fänge um den Ast
 [[41,74],[50,75]].forEach(([x,y],i)=>{S(pE(x,y-1,4.2,5),c1,{d:1,lw:1.3,in:()=>furTex(x-4,y-6,x+4,y+3,7,sh(c1,-.35),.4,2,1.3)});S(pT([x,y+2,x-.6,y+6],[1.8,1.5]),i?c3:sh(c3,-.15),{d:.5,lw:1.2});
  for(let j=0;j<3;j++){S(pT([x-.6,y+5,x-4+j*3,y+6.6,x-4.6+j*3.2,y+9.6],[1.3,1.1,.8]),i?c3:sh(c3,-.15),{d:.3,lw:1});claw(x-4.8+j*3.2,y+10,.9,1.8,'#3a3040')}});
 // naher Flügel angelegt
 foldWing(50,44,35,1.05,c1,c2);
 // Kopf: weit vorgestreckt, Bartstreif und Sturmhaube
 birdHead(27,37,9,c1,{bc:c3,ic:'#ffcc20',m:2,er:.22,mask:()=>{S(pC([19,34,25,32,32,36,30,41,'k',28,49,25,42,20,42]),sh(c2,-.28),{lw:0,d:.5,e:0,rim:0})},
  back:()=>{for(let i=0;i<5;i++)feather(31,32,11+i*2.4,2.3,-.25+i*.2,i%2?c2:sh(c2,.15),{lw:1.1})}});
 L([18.6,33.6,22,32.4,24.6,33.6],OL(c1),1.3);L([24.4,33,28.6,31.4,32.4,33.6],OL(c1),1.6);
 // Fokus-Glanz
 spark(13.5,30,1.6,'#fff8c0')};
// 13 Sturmaar – Gewitteradler im Angriff: Schwingen zum V gerissen, Schrei, Blitzbogen zwischen den Flügelspitzen
D[13]=({c1,c2,c3})=>{glow(48,30,50,c3,.26);gsh(50,20,88,3.4);const ct=c3;
 const bolt=(p,w=1.3)=>{g.save();g.shadowColor=ct;g.shadowBlur=6;L(p,ct,w+.9);L(p,'#ffffff',w*.45);g.restore()};
 const tip=(bx,by,l,a)=>{g.save();g.translate(bx,by);g.rotate(a);g.fillStyle=al(ct,.92);g.beginPath();g.moveTo(l*.68,-l*.13);g.lineTo(l*1.05,0);g.lineTo(l*.7,l*.15);g.fill();g.restore()};
 // Gewitterwolken
 [[20,6,12,5],[70,2,16,6],[48,0,14,5]].forEach(([x,y,rx,ry])=>soft(x,y,rx*1.4,ry*1.6,'#2a2a50',.45));
 // ferner Flügel steil nach oben
 fwing(42,40,-1.9,24,28,sh(c1,-.25),sh(c2,-.15),8,{side:-1,fan:1.2,tilt:.1,fin:tip});
 // Schwanzfächer
 for(let i=0;i<6;i++)feather(57,66,21-i*1.4,4,.75+i*.15,i%2?c2:sh(c2,.15),{lw:1.1,fin:tip});
 // Körper im Sturzflug gestreckt
 S(pC([28,44,33,34,46,32,58,40,62,54,56,67,47,73,38,70,31,60]),c1,{d:3.5,in:()=>{S(pC([28,48,35,46,43,56,45,73,37,71,30,60]),'#e8ecff',{lw:0,d:1.5,e:0,rim:0});for(let i=0;i<20;i++){const x=30+R()*13,y=50+R()*21;L([x,y,x+1.2,y+.9,x+2.4,y],al(c2,.7),.6)}}});
 // Fänge nach vorn gestreckt, Krallen offen
 [[40,68,26,80],[49,70,35,84]].forEach(([x,y,tx,ty],i)=>{const cc=i?ct:sh(ct,-.15);S(pE(x,y,4.8,5.4,.5),c1,{d:1,lw:1.3,in:()=>furTex(x-5,y-5,x+5,y+5,8,sh(c1,-.35),.4,2,1.6)});
  S(pT([x-2,y+3,(x+tx)/2-1,(y+ty)/2+1,tx,ty],[2.6,2,1.7]),cc,{d:.6,lw:1.3});
  [[-1.1,5.5],[-.45,6.5],[.25,5.5],[2.6,3.6]].forEach(([a,l])=>{const e=tr([l,0],tx,ty,PI+a*.55-.5);S(pT([tx,ty,e[0],e[1]],[1.4,.9]),cc,{d:.3,lw:1});claw(e[0],e[1],PI+a*.55-.2,2.4,'#2a2a40')})});
 // naher Flügel riesig nach oben
 fwing(53,42,-1.05,27,35,c1,c2,9,{side:1,fan:1.55,tilt:.1,fin:tip});
 // Kopf: Schrei mit offenem Schnabel, Blitzhaube
 birdHead(32,31,9.6,c1,{bc:ct,ic:ct,m:2,er:.19,bl:.5,back:()=>{for(let i=0;i<6;i++)feather(38,27,12+i*2,2.4,-.9+i*.25,i%2?c2:sh(c2,.2),{lw:1.1,fin:tip})},
  mask:()=>{S(pC([22,29,30,27,36,31,33,37,'k',31,44,28,38,24,39]),sh(c2,-.15),{lw:0,d:.5,e:0,rim:0})}});
 S(pC([24.6,33.6,'k',15,40.6,24.4,38.4]),sh(ct,-.18),{d:.4,e:0,lw:1.2});F(pC([24.4,33.6,19,36.4,24.4,37.4]),'#b83a4a');
 L([22.6,26.6,26.4,26,28.6,27.6],OL(c1),1.5);L([28.6,26.4,33,25,37,27.6],OL(c1),1.8);
 // Blitzbogen zwischen den Schwingen und Entladungen
 bolt([24,10,32,4,38,10,46,2,54,9,62,3,72,8],1.5);
 bolt([90,40,84,46,90,48,84,58]);bolt([8,54,14,58,10,62,16,70],1);bolt([18,84,22,78,19,76,24,71],.9);
 for(let i=0;i<6;i++)spark(6+R()*84,4+R()*60,.7+R()*1.1,'#fff8c0')};
// 14 Raupix – aufgebäumte Warnraupe: streckt die Zunge raus, angeknabbertes Blatt, Leuchtfühler, Stiefelfüßchen
D[14]=({c1,c2,c3})=>{gsh(54,26);const ol=OL(c1),lf='#58b848';
 const sg=[[80,81,6.2],[73,80,7.2],[65,79.4,7.8],[57,78.4,8.2],[49,74,8.2],[44,66,8],[41,57,7.8]];
 // angeknabbertes Blatt am Boden
 S(pC([4,84,10,76,22,73,'k',24,76,27,74,'k',29,78,32,77,'k',33,82,28,86,14,88]),lf,{d:1.2,lw:1.4,in:()=>{L([6,84,28,79],al('#2f7a36',.7),.7);[[12,82,14,77],[18,81,21,76],[22,82,26,84]].forEach(p=>L(p,al('#2f7a36',.5),.5))}});
 // Füßchen
 sg.forEach(([x,y,r],i)=>{if(i<4){S(pT([x-1,y+r*.6,x-1.6,85],[1.8,1.3]),sh(c1,-.35),{d:.5,lw:1.1});S(pE(x-2.4,86.4,2.3,1.5),c2,{d:.5,lw:1})}});
 S(pC([84,77,'k',93,71,88,81]),c2,{d:.6,lw:1.2});
 // Segmente mit Warnaugen und Borsten
 sg.forEach(([x,y,r],i)=>{S(pE(x,y,r,r*.94),i%2?c1:sh(c1,-.07),{d:2.2,in:()=>{el(g,x-1.6,y+r*.5,r*.75,r*.36,al('#f8ffd0',.55));
  const sx=x+r*.22,sy=y-r*.2;el(g,sx,sy,r*.42,r*.4,c2,OL(c2));el(g,sx-.3,sy-.2,r*.22,r*.22,c3);el(g,sx-.3,sy-.2,r*.09,r*.09,'#2a1030');hl(sx-.9,sy-1,r*.09,r*.07)}});
  for(let k=0;k<4;k++){const a=(i>4?-.9:-2.3)+k*.42,q=[x+cos(a)*r*.95,y+sin(a)*r*.95,x+cos(a)*(r+3.4),y+sin(a)*(r+3.4)-.8];L(q,al(ol,.75),.55);el(g,q[2],q[3],.5,.5,c3)}});
 // Ärmchen fuchteln
 [[36,62,30,64,27,61],[37,69,31,72,29,69]].forEach(p=>{L(p,ol,2.2);L(p,sh(c1,-.25),1.1)});
 // Kopf
 const hx=35,hy=44;
 L([hx-2,hy-8,hx-7,hy-16,hx-12,hy-18],ol,1.3);L([hx+5,hy-9,hx+8,hy-18,hx+14,hy-21],ol,1.3);
 [[hx-12.4,hy-18.4,2.5],[hx+14.4,hy-21.6,3]].forEach(([x,y,r])=>{glow(x,y,r*2.4,c3,.5);S(pE(x,y,r,r),c3,{d:.7,lw:1});hl(x-r*.3,y-r*.3,r*.3,r*.22)});
 S(pC([hx-12,hy+1,hx-9,hy-9,hx+2,hy-12.5,hx+11,hy-6,hx+11.6,hy+5,hx+3,hy+11,hx-8,hy+9]),sh(c1,.06),{d:2.4,in:()=>{el(g,hx-6,hy+6.4,6.4,3,al('#f8ffd0',.55));[[hx+6,hy-6,1.3],[hx+8.6,hy-1,1],[hx+2,hy-9,.9]].forEach(([x,y,r])=>el(g,x,y,r,r,al(c2,.7)))}});
 eye(hx-6.4,hy-2.4,3.4,{far:1,ic:c2,sk:sh(c1,.06),lid:[-.5,-.2]});eye(hx+1.8,hy-2.4,3.9,{ic:c2,sk:sh(c1,.06),lid:[-.2,-.5]});
 L([hx-10,hy-7,hx-6.6,hy-6.4,hx-4,hy-7.4],ol,1.1);L([hx-1.6,hy-7.4,hx+2.6,hy-7.2,hx+6,hy-9],ol,1.2);
 // Bäh-Maul mit Zunge
 S(pC([hx-9.4,hy+3.6,hx-5,hy+4.6,hx-1,hy+3.6,hx-2.4,hy+7.6,hx-7.6,hy+7.4]),'#4a1a30',{d:.3,e:0,lw:1,rim:0});
 S(pC([hx-8,hy+6,hx-3,hy+6,hx-3.6,hy+12.4,'k',hx-5.6,hy+11,hx-7.6,hy+12.6]),c3,{d:.6,e:.3,lw:.9});L([hx-5.6,hy+7,hx-5.6,hy+10.6],sh(c3,-.3),.5);
 blush(hx+6,hy+3.6,2.6);
 // Warnzeichen
 g.save();g.strokeStyle=al(c3,.9);g.lineWidth=1.1;g.lineCap='round';[[16,36,12,32],[14,44,9,43],[18,29,16,24]].forEach(([a,b,c,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()});g.restore()};
// 15 Kokonis – brodelnder Kokon im Seidenschlafsack: mürrischer Blick durchs Guckloch, Leuchtrisse, Dampf
D[15]=({c1,c2,c3})=>{soft(48,87,14,3,'#1a1028',.3);glow(48,52,28,c3,.34);const br='#6a4a32',sk='#f4eefa',ol=OL(c1);
 // Ast mit Blättern
 S(pT([4,12,30,8,56,11,92,7],[2.8,3.4,3,2]),br,{d:1.2,in:()=>{for(let i=0;i<9;i++)L([8+i*10,9,14+i*10,11],al('#2a1a10',.5),.5)}});
 leafS(74,8,11,3.4,-2.5,'#5a9a4a');leafS(83,8,10,3,-.4,'#7ab85a');leafS(18,10,9,2.8,2.3,'#5a9a4a');
 // Gespinst mit Tautropfen
 for(let i=0;i<9;i++)L([34+i*3.4,11,43+i*1.2+(R()-.5)*4,20,47+i*.3,27],al(sk,.6),.45);
 [[22,10,36,30],[74,9,60,32],[14,12,34,44],[82,10,62,46]].forEach(([a,b,c,d])=>{L([a,b,(a+c)/2,(b+d)/2+3,c,d],al(sk,.5),.4);el(g,(a+c)/2,(b+d)/2+2.4,1,1.2,al('#dff4ff',.9));hl((a+c)/2-.3,(b+d)/2+2,.3,.3)});
 // Kokon
 S(pC([48,22,'k',47,20,59,30,64,46,60,63,51,75,'k',46,84,39,73,32,56,35,38,42,28]),c1,{d:3.6,in:()=>{
  for(let i=0;i<40;i++){const y=24+R()*56,x=34+R()*28;L([x-6,y-2+R()*4,x,y,x+6,y+R()*4-2],al(R()>.5?sk:sh(c1,-.25),.55),.45)}
  for(let i=0;i<7;i++){g.save();g.strokeStyle=al(c2,.6);g.lineWidth=1.5;g.beginPath();g.ellipse(48,28+i*8,14-abs(i-3)*1.6,2.8,-.25+(i%2)*.4,.15,PI-.15);g.stroke();g.restore()}
  soft(48,54,11,16,c3,.5)}});
 // Leuchtrisse: innen brodelt es
 [[36,62,39,67,37,72,41,76],[58,64,56,69,59,73],[44,30,46,34,43,37]].forEach(p=>{g.save();g.shadowColor=c3;g.shadowBlur=5;L(p,c3,1.6);g.restore();L(p,'#fff0fa',.6)});
 // Blatt als Schlafmütze
 leafS(40,27,17,6,-.15,'#6aa85a',{lw:1.3});leafS(42,25,9,3,-.9,'#8ac86a',{lw:1.1});
 // Guckloch mit mürrischem Wesen
 const cp=[37,45,'k',42,41,47,44,'k',53,40,59,46,59,58,'k',54,64,48,61,'k',41,64,36,56];
 S(pC(cp),'#3a0e3a',{d:0,e:0,lw:1.7,ol,in:()=>{const q=g.createRadialGradient(48,53,1,48,53,13);q.addColorStop(0,mix(c3,'#ffffff',.45));q.addColorStop(.6,c3);q.addColorStop(1,'#5a1a50');g.fillStyle=q;g.fillRect(28,36,34,32);
  S(pC([40,58,43,48,50,46,55,50,56,59,48,62]),al(sh(c2,-.2),.6),{lw:0,d:0,e:0,rim:0});
  [[42,60,1.3],[53,61,1],[47,63,1.6]].forEach(([x,y,r])=>el(g,x,y,r,r,al('#ffffff',.2),al('#ffe0f4',.8)))}});
 for(let i=0;i<4;i++)L([38+i*5.6,43-(i%2),37.6+i*5.4,48],al(sk,.6),.5);
 eye(43.4,52,3.1,{far:1,ic:'#ffe24a',sk:'#5a1a50',solid:1,glow:c3,lid:[-.55,.0]});eye(52,51.6,3.6,{ic:'#ffe24a',sk:'#5a1a50',solid:1,glow:c3,lid:[.0,-.55]});
 L([45,58.4,48,57.4,51,58.6],'#2a0a2a',1);
 // Dampfwölkchen und Seidentropfen
 [[63,38,2.2],[67,32,3],[70,25,2.2]].forEach(([x,y,r],i)=>soft(x,y,r*1.7,r*1.5,'#ffe0f4',.6-i*.12));
 L([46,83,46,86,47,88],al(sk,.7),.5);el(g,47,88,1,1.2,al(sk,.8))};
// 16 Toxifalter – hochmütiger Giftfalter: Schwalbenschwanz-Flügel mit Augen, Pelzkragen, Rollrüssel, rieselnder Staub
D[16]=({c1,c2,c3})=>{gsh(50,18,88,4);glow(50,40,46,c2,.28);const dk='#3a1a4a';
 const wingP=(pts,base,tip,o={})=>S(pC(pts),base,{d:2.5,ol:dk,in:()=>{const q=g.createLinearGradient(o.x0,o.y0,o.x1,o.y1);q.addColorStop(0,al(base,0));q.addColorStop(.5,al(tip,.7));q.addColorStop(1,tip);g.fillStyle=q;g.fillRect(-10,-10,116,116);
  if(o.v)o.v.forEach(v=>L(v,al(dk,.55),.7));if(o.sp)o.sp.forEach(([x,y,r])=>{el(g,x,y,r*1.3,r*1.2,al(dk,.85));el(g,x,y,r,r*.9,c3,dk);el(g,x,y,r*.6,r*.56,'#4ad0c8');el(g,x,y,r*.32,r*.3,dk);hl(x-r*.3,y-r*.3,r*.2,r*.15)});
  g.save();g.lineWidth=3;g.strokeStyle=dk;g.beginPath();crv(pts);g.stroke();g.restore();if(o.dots)o.dots.forEach(([x,y])=>el(g,x,y,.9,.9,'#fff8c0'))}});
 // ferne Flügel
 wingP([50,44,40,26,30,10,'k',18,2,13,18,'k',17,22,16,28,'k',21,31,24,38,44,52],sh(c1,-.25),sh(c2,-.25),{x0:46,y0:46,x1:16,y1:6,v:[[46,44,24,14],[46,46,18,26]],sp:[[24,17,3.6]]});
 wingP([50,54,34,60,24,70,'k',14,84,24,80,'k',28,84,34,80,46,66],sh(c1,-.25),sh(c2,-.25),{x0:48,y0:56,x1:20,y1:82});
 // Hinterleib mit Ringen
 S(pC([52,48,60,50,72,58,79,69,'k',82,76,73,73,60,64,52,58]),c1,{d:2,in:()=>{for(let i=0;i<6;i++){g.save();g.strokeStyle=al(i%2?c3:dk,.8);g.lineWidth=1.3;g.beginPath();g.ellipse(57+i*4,53.4+i*3.1,3.5,6,-.9,0,PI);g.stroke();g.restore()}}});
 // Beinchen, elegant angezogen
 [[46,60,41,68,44,74],[52,62,49,71,53,77],[58,62,60,70,57,76]].forEach(p=>L(p,dk,1.1));
 // nahe Flügel: gewellter Rand, langer Schwanzzipfel
 wingP([54,48,61,30,73,13,'k',89,2,95,15,'k',91,20,93,27,'k',87,32,86,38,72,47,58,52],c1,c2,{x0:56,y0:48,x1:90,y1:8,v:[[58,46,80,12],[58,48,90,20],[60,50,86,34]],sp:[[80,19,5.4],[70,36,3]],dots:[[87,9],[92,18],[90,27],[84,35]]});
 wingP([56,54,70,56,82,62,'k',88,70,84,76,'k',92,92,80,82,'k',74,82,66,74,56,62],c1,c2,{x0:56,y0:56,x1:88,y1:84,v:[[58,56,80,74],[60,58,86,86]],sp:[[74,67,3.4]],dots:[[86,70],[84,80]]});
 // Pelzkragen
 S(pE(50,53,8,7.4),c1,{d:2,in:()=>furTex(42,45,58,61,28,'#ffffff',.6,2.6,-1.2)});
 const rf=[];for(let i=0;i<12;i++){const a=.3+i/12*2.6,r=i%2?7:10.4;rf.push(...(i%2?[]:['k']),46+cos(a)*r,52+sin(a)*r*.8)}S(pC(rf),'#fff4fa',{d:1,lw:1.3,ol:dk});
 // Fühler mit Fiedern
 L([38,41,35,28,28,20],dk,1.1);L([45,41,48,28,52,18],dk,1.1);
 for(let i=0;i<7;i++){L([36.4-i*.6,37-i*2.5,32-i*.9,35-i*2.7],dk,.5);L([46+i*.4,37-i*2.8,50.4+i*.4,35-i*2.8],dk,.5)}
 // Kopf: Lider halb gesenkt, lange Wimpern
 S(pC([33,46,37,39,46,39,51,46,49,54,40,56,34,52]),sh(c1,.1),{d:1.8,in:()=>furTex(33,39,51,56,14,'#ffffff',.5,2,-1.3)});
 eye(37.4,46.6,3.3,{far:1,ic:'#f0e040',sk:sh(c2,-.2),solid:1,lid:[-.25,-.05]});eye(44.6,46.6,3.9,{ic:'#f0e040',sk:sh(c2,-.2),solid:1,lid:[-.05,-.25]});
 [[33.6,44.6,31.6,42.6],[34.4,43.4,33,41],[48.4,44,50.6,41.6],[49.4,45.4,52,43.6]].forEach(p=>L(p,dk,.7));
 // Rollrüssel
 L([36.6,53,32,56,31,60,34,61.6,35.6,59.4,34,58.4],dk,1);
 // Giftstaub rieselt
 for(let i=0;i<18;i++){const x=10+R()*80,y=10+R()*76;spark(x,y,.5+R()*1,R()>.5?c3:'#ffb0e0')}
 for(let i=0;i<10;i++){const x=20+R()*60,y=64+R()*22;el(g,x,y,.6,.6,al(c3,.8))}};
// 17 Funkel – lebender Funke: hüpft Seil mit einem Lichtbogen, Zackenfell steht zu Berge, breites Kitzelgrinsen
D[17]=({c1,c2,c3})=>{glow(48,60,36,c1,.5);gsh(48,14,88,3);
 const bolt=(p,w=1.2)=>{g.save();g.shadowColor=c1;g.shadowBlur=6;L(p,c2,w+1);L(p,'#ffffff',w*.5);g.restore()};
 // Lichtbogen als Springseil (hinten)
 bolt([20,58,16,44,24,34,34,22,42,26,50,16,60,24,68,20,74,34,80,44,77,58],1.3);
 // Blitzschweif
 S(pC([60,66,'k',72,60,68,66,'k',80,64,72,71,'k',84,74,66,76]),c2,{d:.8,lw:1.4});
 // Füßchen in der Luft
 S(pE(40,82,4.6,2.6,.5),c2,{d:.8,lw:1.4});S(pE(57,81,4.6,2.6,-.5),c2,{d:.8,lw:1.4});
 // Zackenfell-Körper
 const fur=[];for(let i=0;i<24;i++){const a=PI*.95-i/24*TAU,up=sin(a)<-.2,r=i%2?13.5:(up?21+R()*4:17+R()*2);fur.push(...(i%2?[]:['k']),48+cos(a)*r*1.05,62+sin(a)*r*.96)}
 S(pC(fur),c1,{d:3,in:()=>{soft(44,67,12,10,'#ffffff',.55);for(let i=0;i<14;i++){const a=R()*TAU,r=8+R()*8;L([48+cos(a)*r*.6,62+sin(a)*r*.6,48+cos(a)*r,62+sin(a)*r],al(c2,.6),.6)}}});
 // Ärmchen halten den Lichtbogen
 S(pT([33,64,25,62,20,58],[3,2.4,2.2]),c1,{d:.8,lw:1.5,ol:OL(c2)});S(pT([63,63,71,62,77,58],[3,2.4,2.2]),sh(c1,-.1),{d:.8,lw:1.5,ol:OL(c2)});
 spark(20,58,3.2,'#ffffff');spark(77,58,3.2,'#ffffff');
 // Antennenfunke
 L([50,44,48,37,53,33,50,27],OL(c2),1.3);spark(50,25,4.4,'#ffffff');spark(50,25,2.8,c1,.4);
 // Gesicht
 eye(40,59.4,4.6,{far:1,ic:'#e07a10',m:0,sk:c1});eye(51.4,59.8,5.2,{ic:'#e07a10',m:0,sk:c1});
 L([35.6,53.6,39,51.8,42.4,53],OL(c2),1);L([47.6,52.4,52,51,56,53.4],OL(c2),1.2);
 S(pC([37,67,44.6,68.4,53,67,51,74,45,75.6,39.4,73.6]),'#5a2010',{d:.3,e:0,lw:1.1,rim:0,ol:OL(c2),in:()=>{el(g,45.4,75,4,2.2,'#ff7a6a');F(pP([39,67,51,67,50.4,69,39.6,69]),'#fff8ec')}});
 // Blitzbäckchen
 S(pC([30.6,64,'k',33.6,61,32.6,64,'k',35.6,64,32.6,68]),'#ffffff',{d:0,e:0,lw:.8,ol:c2});S(pC([57,65,'k',60,62,59,65,'k',62,65,59,69]),'#ffffff',{d:0,e:0,lw:.8,ol:c2});
 for(let i=0;i<8;i++)spark(12+R()*72,10+R()*74,.7+R()*1,'#ffffff')};
// 18 Blitzar – Blitzgepard im gestreckten Galopp: alle Viere in der Luft, Blitzschweif, Nachbild und Donnerstaub
D[18]=({c1,c2,c3})=>{glow(48,54,46,c1,.24);gsh(50,26,88,3);const dk=sh(c1,-.3),nv=c2,ol=OL(nv);
 const bolt=(p,w=1.2)=>{g.save();g.shadowColor=c1;g.shadowBlur=6;L(p,c1,w+.9);L(p,'#ffffff',w*.45);g.restore()};
 const stripe=p=>S(pC(p),nv,{lw:0,d:.5,e:0,rim:0});
 // Tempostreifen und Nachbild
 [[58,40,96,36],[62,50,98,49],[60,68,98,70],[66,76,96,79]].forEach(([a,b,c,d])=>L([a,b,c,d],al('#ffffff',.55),1));
 soft(80,58,16,9,c1,.35);
 // Staubwölkchen
 [[84,84,4],[90,81,3],[78,86,2.6]].forEach(([x,y,r])=>soft(x,y,r*1.8,r*1.3,'#f4ecd8',.6));
 // ferne Beine
 leg(68,58,90,70,5,2.4,dk,{kx:80,ky:58,cl:1.3});leg(36,60,13,70,4.4,2.2,dk,{kx:25,ky:60,cl:1.3});
 // Blitzschweif, nach hinten gerissen
 S(pC([74,52,84,46,'k',82,42,90,42,'k',88,36,98,34,'k',92,42,96,44,'k',88,48,90,52,80,58]),c1,{d:1.6,ol});bolt([78,52,85,46,84,44,91,43,90,40,96,36],.9);
 // Rumpf: lang gestreckt, tief
 S(pC([26,56,40,50,58,48,72,49,81,54,78,62,66,64,50,66,36,66,27,62]),c1,{d:3,ol,in:()=>{soft(46,65,16,4,'#ffffff',.5);
  for(let i=0;i<5;i++)stripe(['k',44+i*7.4,48,48+i*7.4,51,'k',44+i*7.4,55,47+i*7.4,59,'k',42+i*7.4,62,43+i*7.4,56,40+i*7.4,53])}});
 // nahe Beine weit ausgreifend
 leg(70,58,86,80,6,2.8,c1,{kx:82,ky:64,cl:1.6,ol});haunch(71,56,7.5,8,c1,{ol,in:()=>stripe(['k',67,50,71,54,'k',67,58,72,62])});
 leg(38,60,18,80,5.2,2.6,c1,{kx:27,ky:66,cl:1.6,ol});
 // Hals flach nach vorn, Nackenkamm
 S(pT([38,56,30,52,24,48],[8,7,6]),c1,{d:2,ol});
 for(let i=0;i<6;i++){const x=28+i*4.4,y=44+i*1.2;S(pC([x-2,y+3,'k',x+6+i,y-4-i%2*2,x+4,y+4]),nv,{d:.6,lw:1.2})}
 // Kopf: Ohren angelegt, Blick starr nach vorn
 g.save();g.translate(19,46);g.rotate(-.12);g.translate(-19,-46);
 beastHead(19,46,10,c1,{sn:.52,el:1.1,elean:-.9,ec:c1,ei:nv,ic:'#40c0ff',m:2,mz:'#ffffff',cheek:.4,cc:'#fff8d8',pup:'s',ol,fang:1,
  mo:[6,51,10,52.4,15,51.4,19,49.6],
  pat:()=>{stripe(['k',19,37,23,40,'k',21,43,24,46]);stripe(['k',27,40,29,44,'k',26,46]);L([13.6,46.6,12.6,51],nv,1.1)}});
 L([9.4,41.4,13,41.4,15.4,43],ol,1.4);L([16.6,41,21,39.6,25,42.4],ol,1.6);
 g.restore();
 // Entladungen
 bolt([8,64,13,69,8,71,13,78],1);bolt([54,26,50,32,56,34,52,40],1);bolt([30,82,36,84,33,87],.8);
 for(let i=0;i<6;i++)spark(6+R()*86,20+R()*20,.6+R()*.9,'#ffffff')};
// 19 Kieselin – der Stein, der heimlich guckt: ein Auge zugekniffen, eins späht zur Seite; Schmetterling und Schnecke fallen drauf rein
D[19]=({c1,c2,c3})=>{gsh(48,23);const dk=sh(c1,-.2),ol=OL(c1);
 // Kiesel ringsum
 [[18,86,2.6],[76,86,2.2],[81,84.6,1.4],[25,87,1.3]].forEach(([x,y,r])=>S(pE(x,y,r*1.3,r),sh(c1,-.1),{d:.6,e:.3,lw:1,rim:0}));
 // eingezogene Füßchen
 S(pE(37,85.8,5,2.5),dk,{d:.8,lw:1.4});S(pE(58,85.8,5,2.5),dk,{d:.8,lw:1.4});
 // Körper: schiefer, abgeschliffener Flusskiesel
 S(pC([24,76,26,62,36,53,50,50,64,54,72,64,73,77,64,86,40,87,28,84]),c1,{d:3.6,in:()=>{
  for(let k=0;k<5;k++)L([22,60+k*5.6,40,57+k*5.8,58,61+k*5.4,76,58+k*5.2],al(k%2?sh(c1,.3):sh(c1,-.18),.6),k%2?1.9:1);
  for(let i=0;i<50;i++)el(g,26+R()*46,52+R()*34,.3+R()*.5,.3+R()*.4,al(R()>.5?'#ffffff':'#3a3020',.4));
  L([63,57,66,63,62,68,65,73],al(ol,.65),.7);L([66,63,70,65],al(ol,.5),.5)},post:()=>hl(38,57,6,2.2,-.3,.5)});
 // Moospolster mit Spross
 S(pC([50,53,58,49,68,54,71,61,'k',68,60,66,63,'k',63,59,60,62,'k',57,58,54,60]),'#6a9a4a',{d:.7,e:0,lw:.9,in:()=>{for(let i=0;i<16;i++)el(g,51+R()*18,50+R()*10,.9,.7,R()>.5?'#8ac05a':'#4a7a3a')}});
 L([60,51,61,45,64,42],'#4a7a3a',.8);leafS(64,42,4,1.4,-.6,'#7ab85a',{lw:.6});leafS(61,45,3.6,1.3,-2.4,'#6aa84a',{lw:.6});
 // Schnecke kriecht hinauf
 S(pC([25,69,29,70,33,73,30,75,25,74]),'#f0dcb0',{d:.4,e:0,lw:.8});S(pE(29.6,70.4,2.6,2.4),'#c88a5a',{d:.6,lw:.9,in:()=>{g.strokeStyle=al('#6a3a1a',.7);g.lineWidth=.5;g.beginPath();g.arc(29.6,70.4,1.3,0,4.6);g.stroke()}});L([25.4,69.6,24,67],'#8a7a5a',.5);L([26.4,69.4,26,66.6],'#8a7a5a',.5);
 // Schmetterling ruht auf dem "Stein"
 [[-1,'#ffd24a'],[1,'#ffb84a']].forEach(([d,c])=>{S(pC(tr([0,0,d*2,-5,d*6,-5.6,d*5,-1,d*2.4,.6],41,50,d*.12)),c,{d:.6,e:.3,lw:.9,ol:'#5a3a10'});el(g,41+d*3.6,46.6,.9,.9,'#fff8e0')});
 L([41,47,41,51.6],'#3a2410',1.1);L([41,47,39.6,44.6],'#3a2410',.4);L([41,47,42.4,44.6],'#3a2410',.4);
 // Gesicht: links zugekniffen, rechts späht es misstrauisch nach rechts oben
 L([33.4,70.6,36.6,72.2,40,70.4],ol,1.5);L([33,68,34.4,69.4],ol,.7);L([39.6,67.8,38.6,69.2],ol,.7);
 eye(50,70,4.4,{ic:'#7a5a20',sk:c1,lid:[-.5,-.2],lx:.25,ly:-.1});
 L([45,64.6,50,63,55,64.4],ol,1.2);
 L([38,79,41.6,79.6,45,78.6],ol,.9);L([45,78.6,46,77.6],ol,.7);
 blush(55,76.4,2.6);
 // Schweißtropfen: bloß nicht auffallen
 S(pC([66.6,60,'k',67.6,63,66.6,65,65.6,63]),'#c8f0ff',{d:.2,e:0,lw:.5,ol:'#4a8aa0',rim:0});
 g.save();g.fillStyle=al('#ffffff',.9);g.strokeStyle=al(ol,.8);g.lineWidth=.9;g.font='bold 7px sans-serif';g.strokeText('?',74,48);g.fillText('?',74,48);g.restore()};
// 20 Granitor – Rollfels in voller Fahrt: kugelt lachend den Hang hinab, Staubfahne, fliegende Brocken
D[20]=({c1,c2,c3})=>{const sp=c2,ol=OL(c1),hc=sh(c1,.12);
 // Hang
 S(pC([-12,95,30,89,62,84,108,74,108,104,-12,104]),'#7a6a52',{d:1.6,lw:1.6,in:()=>{for(let i=0;i<30;i++)el(g,R()*96,84+R()*14,.5+R(),.4+R()*.5,al(R()>.5?'#3a3020':'#c8b898',.5))}});
 soft(50,84,26,4,'#1a1028',.4);
 // Staubfahne und Rollspur
 [[80,60,6],[88,54,5],[84,70,5],[92,64,4],[74,72,4]].forEach(([x,y,r],i)=>soft(x,y,r*1.8,r*1.5,'#e8dcc0',.6-i*.06));
 g.save();g.strokeStyle=al('#ffffff',.6);g.lineWidth=1.1;g.lineCap='round';[[30,0],[35,.25],[40,.5]].forEach(([r,o])=>{g.beginPath();g.arc(46,54,r,-.9+o,-.2+o);g.stroke()});g.restore();
 // gedrehter Körper
 g.save();g.translate(46,56);g.rotate(-.5);g.translate(-54,-64);
 for(let i=0;i<7;i++){const a=-2.9+i*.46,x=54+cos(a)*27,y=64+sin(a)*24;S(pC([x-4,y+4,'k',x+cos(a)*9,y+sin(a)*9,x+4,y+4]),sh(sp,.1),{d:1.2,lw:1.5})}
 S(pE(54,64,27,23),c1,{d:4,in:()=>{for(let i=0;i<5;i++){g.save();g.strokeStyle=al(ol,.6);g.lineWidth=1.3;g.beginPath();g.ellipse(34+i*9+30,64,30,25,0,PI*.62,PI*1.38);g.stroke();g.restore()}
  for(let i=0;i<5;i++)L([36+i*9,43+i*.5,38+i*9,45],al(LIT(c1),.8),1);
  for(let i=0;i<70;i++)el(g,28+R()*54,42+R()*46,.3+R()*.6,.3+R()*.6,al(R()>.6?'#ffffff':R()>.5?'#2a2420':'#c8a898',.45))}});
 // Gesichtsplatte
 S(pC([22,62,28,50,41,48,48,57,48,73,39,80,28,78,22,71]),hc,{d:2.5,in:()=>{for(let i=0;i<20;i++)el(g,22+R()*26,50+R()*28,.3+R()*.4,.3,al('#2a2420',.4))}});
 // zugekniffene Lachaugen
 L([24.6,58.6,28,56,31.6,58.4],ol,1.6);L([34.6,58,38.6,55,43,58],ol,1.8);
 L([23,53.6,27.6,51.6,31,53],ol,1.1);L([34,52.6,39,50.4,44,52.6],ol,1.2);
 // weit offenes Lachmaul
 S(pC([24,63,31,64.4,44,63,43,73,36,77.6,27.6,76,24,70]),'#3a1a1a',{d:.4,e:0,lw:1.4,in:()=>{el(g,35,77,7,3.4,'#d86a6a');F(pP([25,63.4,43,63.4,42.6,66,25.6,66]),'#fff8ec');for(let i=1;i<5;i++)L([25+i*3.6,63.6,25+i*3.6,66],al('#8a7a6a',.6),.4)}});
 blush(45,66,2.8);
 // Stummelarme hochgerissen
 S(pC([20,74,'k',12,70,13,62,19,60,23,66]),hc,{d:1.2,lw:1.5});S(pC([44,46,'k',44,38,51,35,56,40,52,47]),sh(c1,-.05),{d:1,lw:1.4});
 g.restore();
 // Brocken und Lachtränen
 [[14,82,2.6],[8,74,1.8],[22,90,2],[70,90,2.2],[18,40,1.6],[10,50,1.2]].forEach(([x,y,r])=>S(pP(tr([-r,-r*.5,r*.4,-r,r,r*.3,-r*.3,r],x,y,R()*3)),sh(c1,-.1),{d:.5,e:.3,lw:1}));
 [[19,60],[33,35]].forEach(([x,y])=>{S(pC([x,y-2,'k',x+1.2,y,x,y+1.4,x-1.2,y]),'#c8f0ff',{d:.2,e:0,lw:.5,ol:'#4a8aa0',rim:0})});
 g.save();g.fillStyle=al('#ffffff',.9);g.strokeStyle=al(ol,.8);g.lineWidth=.9;g.font='bold 6px sans-serif';[['ha',6,30],['ha',14,22]].forEach(([t,x,y])=>{g.strokeText(t,x,y);g.fillText(t,x,y)});g.restore()};
// 21 Monolithos – uralter Menhir-Riese: Moosbart, Vogelnest auf dem Scheitel, Spiralrunen, Kristallorgel mit Echoringen
D[21]=({c1,c2,c3})=>{glow(52,40,44,c3,.28);gsh(50,38);const rn=c3,ol=OL(c1),ms='#5a8a4a';
 const rune=(p,w=1.2)=>{g.save();g.shadowColor=rn;g.shadowBlur=5;L(p,rn,w);L(p,'#ffffff',w*.35);g.restore()};
 const grit=(x0,y0,w,h,n)=>{for(let i=0;i<n;i++)el(g,x0+R()*w,y0+R()*h,.3+R()*.7,.3+R()*.5,al(R()>.5?'#ffffff':'#1a1410',.35))};
 // Echoringe der Kristalle
 for(let i=0;i<4;i++){g.save();g.strokeStyle=al(rn,.5-i*.1);g.lineWidth=1;g.beginPath();g.arc(72,26,9+i*6,-1.9,.2);g.stroke();g.restore()}
 // hinteres Bein
 S(pC([60,64,66,62,75,64,77,88,62,88,62,72]),sh(c1,-.25),{d:2});
 // Kristallorgel auf der Schulter
 crys(70,30,19,3.8,.3,rn,{gl:1});crys(77,36,13,3,.75,sh(rn,-.1));crys(64,28,14,3.2,-.08,mix(rn,'#ffffff',.2),{gl:1});crys(81,42,8,2.2,1.1,sh(rn,.1));
 // Rumpf: stehender Stein
 S(pC([30,30,'k',36,13,58,11,'k',68,21,73,46,71,68,62,75,40,75,29,66,27,46]),c1,{d:4,in:()=>{grit(26,10,48,66,80);
  L([40,15,42,26,38,34],al(ol,.7),.8);L([63,40,58,50,62,60,59,68],al(ol,.7),.8);L([32,56,36,60,34,66],al(ol,.6),.7);
  for(let k=0;k<3;k++)L([28,44+k*9,46,42+k*9,72,46+k*9],al(sh(c1,-.2),.45),1.1)},post:()=>soft(49,52,10,12,rn,.18)});
 // Spiralrune auf der Brust
 g.save();g.shadowColor=rn;g.shadowBlur=5;g.strokeStyle=rn;g.lineWidth=1.3;g.lineCap='round';g.beginPath();for(let a=0;a<4.6*PI;a+=.2){const r=1+a*.62,x=49+cos(a)*r,y=54+sin(a)*r;a?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();g.restore();
 rune([36,44,34,50,38,54]);rune([63,48,65,56,62,62]);rune([44,68,50,70,56,68],1);
 // Beine
 S(pC([60,70,71,72,73,88,58,88,56,78]),c1,{d:2.4,in:()=>{L([62,74,66,84],al(ol,.5),.6);grit(56,70,18,18,10)}});S(pC([30,70,42,72,44,88,27,88,27,78]),sh(c1,.05),{d:2.4,in:()=>grit(27,70,18,18,10)});
 [[30,86],[62,86]].forEach(([x,y])=>{S(pC([x-3,y+2,x,y-3,x+6,y-4,x+12,y-2,x+13,y+2]),ms,{d:.6,e:0,lw:.9,in:()=>{for(let i=0;i<8;i++)el(g,x-2+R()*14,y-3+R()*5,.8,.6,'#8ac06a')}})});
 // rechter Arm hängt schwer
 S(pC([68,32,79,30,85,46,85,66,77,72,72,58,70,44]),sh(c1,-.15),{d:2.5,in:()=>grit(68,30,18,42,16)});
 S(pC([76,64,89,64,91,75,85,81,74,79]),sh(c1,-.2),{d:1.8,in:()=>{L([80,70,80,79],al(ol,.5),.6);L([85,70,85,79],al(ol,.5),.6)}});
 // linker Arm stützt sich auf einen Runenstein
 S(pC([4,88,5,74,9,66,16,64,21,70,22,88]),sh(c1,-.1),{d:2,in:()=>{grit(4,64,18,24,12);rune([9,72,13,76,10,80,14,84],.9)}});
 S(pC([30,30,20,28,13,40,9,56,12,66,22,68,26,56,30,44]),c1,{d:2.8,in:()=>grit(10,28,20,40,20)});
 S(pC([6,64,14,58,24,60,26,69,20,74,8,72]),sh(c1,.05),{d:2,in:()=>{L([12,65,12,72],al(ol,.5),.6);L([17,65,17,73],al(ol,.5),.6)}});
 crys(17,30,11,2.6,-.5,rn,{gl:1});crys(24,28,8,2.2,-.15,sh(rn,.15));
 // Mooskappe und Vogelnest
 S(pC([40,14,50,10,62,11,69,20,'k',66,20,64,24,'k',60,19,56,22,'k',52,17,48,20,'k',44,16]),ms,{lw:1,d:.6,e:0,in:()=>{for(let i=0;i<18;i++)el(g,42+R()*26,10+R()*12,.9,.7,'#8ac06a')}});
 S(pC([46,11,48,6,58,6,60,11,53,13]),'#8a6a42',{d:.8,lw:1.1,in:()=>{for(let i=0;i<8;i++)L([46+R()*12,7+R()*5,49+R()*12,7+R()*5],al('#3a2410',.6),.4)}});
 S(pE(53,6,3,2.8),'#ffd86a',{d:.7,lw:1});el(g,51.8,5.4,.55,.6,'#1a1226');S(pC([50.4,6,'k',48,6.8,50.4,7.4]),'#ff9a3a',{d:0,e:0,lw:.6});
 // Gesicht: tiefe Augenhöhle, müder uralter Blick, Moosbart
 S(pC([33,24,42,19,56,21,59,30,52,35,38,35]),sh(c1,-.35),{d:0,e:0,lw:0,rim:0});
 L([32,24,42,19.6,48,23],ol,2);L([47,23,54,20.6,60,25],ol,2);
 eye(38.6,28.6,2.8,{far:1,ic:rn,sk:sh(c1,-.35),solid:1,glow:rn,lid:[-.35,-.1]});eye(51.4,28.6,3.2,{ic:rn,sk:sh(c1,-.35),solid:1,glow:rn,lid:[-.1,-.35]});
 L([40,38,46,39.4,52,38],al(ol,.9),1.1);
 S(pC([38,40,'k',39,47,42,42,'k',45,50,47,42,'k',51,47,54,40,46,38]),ms,{d:.6,e:0,lw:1,in:()=>{for(let i=0;i<10;i++)el(g,39+R()*14,39+R()*8,.8,.6,'#8ac06a')}});
 for(let i=0;i<5;i++)spark(56+R()*36,6+R()*36,.7+R()*1,'#e8fbff')};

// 22 Pfützel – Pfützen-Umzügler im Regen: Blatt als Schirm, Bündel am Stock, breites Froschgrinsen
D[22]=({c1,c2,c3})=>{soft(48,86,34,6,c2,.38);const ol=OL(c1),lf='#5ab04a';
 // Regen
 g.save();g.strokeStyle=al('#d8f0ff',.7);g.lineWidth=.8;g.lineCap='round';for(let i=0;i<14;i++){const x=6+R()*84,y=4+R()*60;if(x>24&&x<72&&y>26)continue;g.beginPath();g.moveTo(x,y);g.lineTo(x-1.4,y+5);g.stroke()}g.restore();
 // Pfütze mit Spiegelung und Ringen
 g.save();g.globalAlpha=.25;g.translate(0,87);g.scale(1,-.3);g.translate(0,-87);S(pC([26,82,28,72,36,66,48,64,60,66,68,74,70,82,58,86,38,86]),c1,{d:0,e:0,lw:0,rim:0});g.restore();
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al('#ffffff',.55-i*.14);g.lineWidth=.8;g.beginPath();g.ellipse(48,86,22+i*6,3+i*.9,0,0,TAU);g.stroke();g.restore()}
 [[14,84,3],[82,86,2.4]].forEach(([x,y,r])=>{g.save();g.strokeStyle=al('#ffffff',.6);g.lineWidth=.6;g.beginPath();g.ellipse(x,y,r,r*.3,0,0,TAU);g.stroke();g.restore();L([x,y-1,x,y-3.4],al('#ffffff',.7),.6)});
 // Schwanz mit Flossensaum
 const tl=[64,78,74,76,82,68,84,58,80,52];S(pC([62,76,72,70,'k',80,62,84,54,'k',86,48,82,56,'k',88,60,82,72,70,82]),al(c3,.55),{d:0,lw:1.1,ol:OL(c2),rim:0,in:()=>{for(let i=0;i<5;i++)L([68,76,80+i,52+i*4],al(c2,.35),.4)}});
 S(pT(tl,[4.2,3.8,3,2,1]),c1,{d:1.4});
 // Stock mit Bündel über der Schulter
 L([62,74,76,38],'#3a2410',2.4);L([62,74,76,38],'#8a6a42',1.3);
 S(pC([70,32,76,28,83,31,84,39,78,43,71,40]),'#e85a4a',{d:1.2,lw:1.4,in:()=>{[[74,33],[79,36],[75,39],[81,33]].forEach(([x,y])=>el(g,x,y,.9,.9,'#fff4e0'))}});S(pC([74,40,'k',72,44,76,42,'k',78,45,79,41]),'#c8403a',{d:.4,e:0,lw:1});
 // Körper
 S(pC([26,82,28,70,36,64,48,62,60,64,68,72,70,82,58,87,38,87]),c1,{d:3,in:()=>{const q=g.createLinearGradient(0,62,0,88);q.addColorStop(0,al('#ffffff',.2));q.addColorStop(1,al(c2,.65));g.fillStyle=q;g.fillRect(20,60,56,30);
  S(pC([28,80,36,74,48,76,58,74,66,80,58,86,38,86]),mix(c1,'#ffffff',.45),{lw:0,d:1,e:0,rim:0});
  [[52,68,2.4],[60,72,1.8],[44,66,1.6],[64,76,1.4]].forEach(([x,y,r])=>el(g,x,y,r,r*.8,al(sh(c2,-.2),.6)))}});
 hl(31,71,3.2,1.4,-.4,.7);
 // Augenhügel
 S(pE(36,62,6.6,6),c1,{d:1.6});S(pE(51,61,7.2,6.6),c1,{d:1.8});
 eye(36,61,4.1,{far:1,ic:'#c89a20',m:0,sk:c1,pup:'s',h:1,ly:-.15});eye(51,60.4,4.7,{ic:'#c89a20',m:0,sk:c1,pup:'s',h:1,ly:-.15});
 // breites Grinsen
 S(pC([26,71,34,75.4,44,76.4,55,74.4,62,70,54,80,39,80.4,30,77]),'#2a1830',{d:0,e:0,lw:1.1,rim:0,in:()=>el(g,44,80.6,6,2.6,'#e86a8a')});
 el(g,28.5,67.4,.6,.4,'#1a2a30');el(g,31,67.2,.6,.4,'#1a2a30');blush(59,69,2.8);blush(27.4,72.6,1.8);
 // Blattschirm in der Schwimmhand
 L([32,80,30,60,34,36],'#2f7a36',2.2);L([32,80,30,60,34,36],'#6ac05a',1);
 S(pC([8,40,14,28,28,21,44,22,58,29,64,40,'k',56,37,50,42,'k',43,37,36,43,'k',29,38,22,43,'k',15,39]),lf,{d:2,lw:1.6,in:()=>{[[34,36,12,38],[34,36,20,27],[34,36,34,23],[34,36,48,26],[34,36,60,38]].forEach(p=>L(p,al('#2a6a20',.6),.6));soft(28,28,10,5,'#c8ff9a',.4)}});
 [[20,30,1.2],[46,27,1],[56,35,1.1]].forEach(([x,y,r])=>{el(g,x,y,r,r*.8,al('#dff4ff',.9),'#4a8aa0');hl(x-.3,y-.3,.3,.25)});
 [[10,44],[38,46],[62,44]].forEach(([x,y])=>S(pC([x,y-2.5,'k',x+1.3,y+.5,x,y+1.5,x-1.3,y+.5]),'#bfe8ff',{d:.3,e:0,lw:.6,rim:0}));
 S(pE(31,81,3.6,2.4,.3),sh(c1,-.1),{d:.8,lw:1.2});L([29,80,29.6,82.6],al(ol,.6),.4);L([31.4,79.6,31.6,82.8],al(ol,.6),.4)};
// 23 Teichard – Basskröte beim Quaken: prall geblähter Kehlsack, Seerosenthron, schwere Lider, Giftwarzen glänzen
D[23]=({c1,c2,c3})=>{gsh(50,34);const bl=mix(c1,'#fff8c8',.55),dk=sh(c1,-.28),sac=mix(c3,bl,.6);
 // Seerosenblatt und Blüte
 S(pC([6,84,20,79,48,78,76,79,92,84,'k',80,86,90,89,60,91,30,91,10,89]),'#4a9a54',{d:1.2,lw:1.5,in:()=>{for(let i=0;i<9;i++)L([48,85,6+i*11,79+abs(i-4)*1.2],al('#2a6a30',.5),.5)}});
 [[-1.1,5.6],[-.55,6.4],[0,6.8],[.55,6.4],[1.1,5.6]].forEach(([a,l],i)=>S(pC(tr([-1.8,0,'k',0,-l,1.8,0],84,82,a)),i%2?'#ffd0e4':'#fff0f6',{d:.5,e:.3,lw:.9,ol:'#a05a7a'}));el(g,84,81.4,1.3,1,'#ffd24a');
 // Hinterbein
 S(pC([58,66,74,64,81,76,77,86,62,86]),dk,{d:2.4,in:()=>{for(let i=0;i<6;i++)el(g,62+R()*14,68+R()*14,.9,.7,al(sh(dk,-.3),.7))}});
 S(pC([60,86,'k',55,89.6,64,86.5,'k',68,90,72,86.5,'k',80,89.4,74,83]),dk,{d:.8,lw:1.4});
 // Körper
 S(pC([28,44,34,33,47,27,61,29,71,39,75,58,71,76,59,86,41,86,30,78,26,62]),c1,{d:4.5,in:()=>{
  S(pC([27,60,34,56,45,60,51,72,47,85,35,84,28,76]),bl,{lw:0,d:2,e:0,rim:0,in:()=>{for(let i=0;i<5;i++)L([27,62+i*4.5,49,64+i*4.5],al(OL(bl),.22),.5)}});
  for(let i=0;i<28;i++){const x=45+R()*30,y=31+R()*47;el(g,x,y,.7+R()*1.5,.6+R()*1.2,al(dk,.75))}}});
 // Giftwarzen
 [[55,39,2.8],[64,47,2.4],[61,60,3.2],[69,66,2.4],[51,31,1.8],[70,39,1.9],[59,72,2.1],[66,56,1.5]].forEach(([x,y,r])=>{glow(x,y,r*1.8,c2,.35);S(pE(x,y,r,r*.85),c2,{d:r*.4,e:r*.25,lw:.9,rim:0});hl(x-r*.35,y-r*.35,r*.32,r*.22)});
 // Augenhügel mit schweren Lidern
 S(pE(34,30,6.8,6.2),c1,{d:1.6});S(pE(49,27,7.6,6.8),c1,{d:1.8});
 eye(34,29,4.3,{far:1,ic:'#f0a020',sk:dk,pup:'s',lid:[-.05,-.3]});eye(49,26.4,4.9,{ic:'#f0a020',sk:dk,pup:'s',lid:[-.05,-.3]});
 // Maul: breit, selbstzufrieden
 L([20,42,28,46.5,41,44.5,56,39],OL(c1),1.9);L([24,45,34,46.6,45,43.4],al(LIT(c1),.6),.6);L([56,39,58,36.6],OL(c1),1.2);el(g,25.4,37,.8,.5,'#1a1a1a');el(g,28.6,36.4,.7,.45,'#1a1a1a');
 // prall geblähter Kehlsack
 S(pE(24,58,14.5,13,-.1),al(sac,.94),{d:2.6,e:1.6,lw:1.6,ol:OL(c3),in:()=>{soft(19,52,9,7,'#ffffff',.6);g.save();g.strokeStyle=al(OL(c3),.22);g.lineWidth=.5;for(let i=0;i<6;i++){g.beginPath();g.ellipse(24,58,14.5-i*2.4,13,-.1,-1.4,1.4);g.stroke()}g.restore();soft(30,66,7,5,c1,.3)}});
 hl(16.6,50,3.4,1.7,-.7,.85);hl(13,56,1,1.6,-.2,.7);
 // Arm mit Schwimmhand
 S(pT([60,50,57,62,51,71],[5,4.2,3.4]),c1,{d:1.6,in:()=>{for(let i=0;i<3;i++)el(g,54+R()*6,56+R()*8,.8,.6,al(dk,.8))}});
 S(pC([45,72,'k',42,70,46,68.5,'k',46,65,50,68,'k',53,66,53,71,'k',56,74,50,76]),dk,{d:1,lw:1.3,in:()=>{L([47,71,44,69.5],al(bl,.6),.5);L([49,71,48,66.5],al(bl,.6),.5);L([51,71,53,67],al(bl,.6),.5)}});
 S(pC([30,86,'k',24,89,32,84,'k',34,80,38,84,'k',44,82,44,86,50,88]),dk,{d:.8,lw:1.4});
 // Bass-Schallwellen und Note
 for(let i=0;i<4;i++){g.save();g.strokeStyle=al(c2,.6-i*.12);g.lineWidth=1.1;g.beginPath();g.arc(22,56,17+i*4,PI*.72,PI*1.22);g.stroke();g.restore()}
 g.save();g.fillStyle='#ffffff';g.strokeStyle=OL(c2);g.lineWidth=.9;[[8,34,1.1],[15,24,.85]].forEach(([x,y,z])=>{g.beginPath();g.ellipse(x,y,2*z,1.4*z,-.4,0,TAU);g.fill();g.stroke();g.beginPath();g.moveTo(x+1.8*z,y-.4);g.lineTo(x+1.8*z,y-8*z);g.stroke()});g.restore()};
// 24 Pilzling – der Möchtegern-Pilz: Luft angehalten, Backen dick, schielt unterm Hutrand hervor, echte Pilze als Tarnung daneben
D[24]=({c1,c2,c3})=>{gsh(48,24);const ol=OL(c1),st=sh(c1,-.15);
 const shroom=(x,y,r,a,cc)=>{S(pC(tr([-r*.32,0,-r*.3,r*1.5,r*.3,r*1.5,r*.32,0],x,y,a)),'#f4ead8',{d:.6,lw:1.1});S(pC(tr([-r,0,-r*.8,-r*.8,0,-r*1.15,r*.8,-r*.8,r,0,0,r*.25],x,y,a)),cc,{d:r*.3,lw:1.3,in:()=>[[-.4,-.5],[.35,-.6],[0,-.15]].forEach(([u,v])=>{const q=tr([u*r,v*r],x,y,a);el(g,q[0],q[1],r*.18,r*.14,c3)})})};
 // Gras und echte Pilze
 shroom(74,77,5.6,.12,sh(c2,-.1));shroom(82,81,3.6,.3,c2);shroom(17,80,4.6,-.2,sh(c2,.08));
 for(let i=0;i<16;i++){const x=6+R()*84,h=3+R()*5;L([x,88,x+(R()-.5)*3,88-h],R()>.5?'#4a9a44':'#6ac05a',1)}
 // Füßchen eng beisammen
 S(pE(43,86,4.4,2.5),sh(c1,-.2),{d:.8,lw:1.4});S(pE(53,86,4.4,2.5),sh(c1,-.2),{d:.8,lw:1.4});
 // Stiel-Körper, Ärmchen stramm angelegt
 S(pC([35,64,41,60,56,60,62,64,63,78,56,86,40,86,34,78]),c1,{d:3,in:()=>{furTex(34,62,62,84,14,sh(c1,-.3),.35,3,1.5);soft(44,80,8,5,'#ffffff',.4)}});
 S(pC([34,68,31,70,31,79,34,81,36,76]),c1,{d:.8,lw:1.4});S(pC([62,68,65,70,65,79,62,81,60,76]),st,{d:.8,lw:1.4});
 // Lamellen
 S(pC([25,61,30,55,48,57,66,55,71,61,62,66,48,68,34,66]),st,{d:1,lw:1.2,in:()=>{for(let i=0;i<15;i++)L([29+i*2.9,59,31+i*2.6,66],al(ol,.5),.5)}});
 // Hut: tief ins Gesicht gezogen, schief
 g.save();g.translate(48,58);g.rotate(-.07);g.translate(-48,-58);
 S(pC([21,60,'k',23,51,34,40,48,35,62,40,73,51,'k',75,60,62,63,48,61,34,63]),c2,{d:3.2,in:()=>{[[33,49,3.6],[46,42,3.2],[59,46,3.8],[67,54,2.4],[39,56,2.1],[52,53,2.6],[27,56,1.8]].forEach(([x,y,r])=>S(pE(x,y,r,r*.75,-.2),c3,{d:r*.35,e:0,lw:.6,rim:0}));soft(42,43,10,5,'#ffffff',.28)}});
 // Blatt und Käfer auf dem Hut: die Tarnung sitzt
 leafS(56,37,7,2.6,-.5,'#7ac85a',{lw:.9});
 g.restore();
 // Gesicht: Augen schielen ängstlich zur Seite, Backen gebläht
 eye(42,71,3.5,{far:1,ic:'#8a3a3a',sk:c1,lid:[-.6,-.6],lx:.35,ly:.05});eye(52,71,4,{ic:'#8a3a3a',sk:c1,lid:[-.6,-.6],lx:.35,ly:.05});
 S(pE(37.6,77,3.2,2.8),LIT(c1),{d:.8,lw:1.1});S(pE(57,77,3.6,3),LIT(c1),{d:.8,lw:1.1});blush(37.6,77.4,2.4);blush(57,77.4,2.8);
 L([44,79.4,45.4,78.6,46.8,79.6,48.2,78.6,49.6,79.4],ol,.9);
 // Schweißtropfen und "..."
 S(pC([64.6,66,'k',65.8,69,64.6,71,63.4,69]),'#c8f0ff',{d:.2,e:0,lw:.5,ol:'#4a8aa0',rim:0});
 [0,1,2].forEach(i=>el(g,24+i*3.4,40-i*1.2,1,1,al('#ffffff',.9),al(ol,.6)));
 for(let i=0;i<5;i++)el(g,28+R()*40,26+R()*10,.6,.6,al(c3,.8))};
// 25 Sporagon – Traumschamane: Schleierhut, Spiralaugen, streut Sporen aus der Hand, Traumblasen steigen auf
D[25]=({c1,c2,c3})=>{soft(48,30,44,20,'#ff8ad0',.16);gsh(50,30);const dk=sh(c1,-.28),gl='#ff7ac0',ol=OL(c1);
 const leg2=(x,c)=>{S(pC([x-5,60,x+5,60,x+5,78,x+7,84,'k',x+9,88,x+3,87,'k',x,89,x-3,87,'k',x-8,88,x-5,82]),c,{d:2,in:()=>furTex(x-5,60,x+5,86,8,sh(c1,-.35),.45,3,1.5)})};
 leg2(60,dk);leg2(40,c1);
 // Rumpf
 S(pC([30,46,38,36,52,34,64,38,70,48,68,62,58,70,42,70,32,64]),c1,{d:3.5,in:()=>{furTex(30,36,70,70,34,sh(c1,-.3),.35,3.5,1.5);soft(44,56,10,10,'#ffffff',.3);
  for(let i=0;i<4;i++)L([40+i*6,40,38+i*7,52,42+i*6,66],al(sh(c1,-.2),.5),.6);
  g.save();g.strokeStyle=al(gl,.7);g.lineWidth=1;g.beginPath();for(let a=0;a<3.6*PI;a+=.25){const r=.6+a*.5,x=50+cos(a)*r,y=55+sin(a)*r;a?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();g.restore()}});
 // Baumpilze an den Schultern
 [[66,44,5,.2],[70,52,3.6,.3],[30,48,4,-.2],[63,62,3,.4]].forEach(([x,y,r,a])=>S(pC(tr([-r,0,-r*.6,-r*.55,r*.4,-r*.6,r*1.1,-.2,r*.6,r*.25,-r*.4,r*.3],x,y,a)),c2,{d:r*.3,lw:1.1,in:()=>{el(g,x-r*.2,y-r*.25,r*.25,r*.15,c3);L(tr([-r*.8,.1,r,.1],x,y,a),al(OL(c2),.5),.5)}}));
 // rechter Arm hängt
 S(pT([66,46,74,56,76,66],[5,4.2,3.8]),dk,{d:1.6});S(pC([71,66,79,64,82,70,77,74,71,72]),dk,{d:1,lw:1.4});
 // linker Arm erhoben, streut Sporen
 S(pT([34,46,22,46,13,38],[5.4,4.6,4]),c1,{d:1.6,in:()=>furTex(12,36,34,50,8,sh(c1,-.3),.4)});
 S(pC([8,40,10,33,17,32,19,38,14,42]),c1,{d:1,lw:1.4});for(let i=0;i<3;i++)claw(8+i*3,33,-1.2,2.2,'#d8c8b0');
 soft(10,26,10,9,gl,.45);for(let i=0;i<14;i++){const x=2+R()*18,y=10+R()*22;el(g,x,y,.5+R()*.9,.5+R()*.9,al(R()>.5?'#ffb0e0':'#fff0f8',.9))}
 // Lamellen
 S(pC([20,28,30,32,48,31,66,32,76,28,74,36,62,40,48,40,32,39,22,35]),sh(c1,-.1),{d:1,lw:1.3,in:()=>{for(let i=0;i<22;i++)L([22+i*2.5,32,25+i*2.2,40],al(ol,.5),.45);soft(48,37,24,4,gl,.7)}});
 // Spitzenschleier unter dem Hut
 g.save();g.strokeStyle=al('#fff0f8',.75);g.lineWidth=.5;for(let i=0;i<13;i++){const x=22+i*4.3,y1=37+sin(i*.5)*1,h=7+((i*5)%4);g.beginPath();g.moveTo(x,y1);g.lineTo(x+1,y1+h);g.stroke();if(i<12){g.beginPath();g.moveTo(x,y1+h*.35);g.lineTo(x+4.3,y1+h*.5);g.moveTo(x+1,y1+h*.8);g.lineTo(x+4.3,y1+h*.3);g.stroke()}}g.restore();
 // Hut
 S(pC([12,30,'k',14,22,24,10,48,3,70,9,82,21,'k',86,30,76,27,66,31,48,29,30,31,20,29]),c2,{d:3.5,in:()=>{[[26,16,4],[42,9,4.6],[58,11,4.2],[72,19,3.2],[34,23,2.6],[52,21,3.2],[20,23,2.2],[66,24,2]].forEach(([x,y,r])=>S(pC([x-r,y+r*.3,x-r*.6,y-r*.55,x+r*.3,y-r*.7,x+r,y,x+r*.5,y+r*.55]),c3,{d:r*.3,e:0,lw:.7,rim:0}));
  soft(38,10,18,8,'#ffffff',.25);L([14,28,30,30,48,28,66,30,84,28],al(sh(c2,-.4),.6),1)}});
 for(let i=0;i<5;i++)S(pC([24+i*12,30,26+i*12,34+R()*3,28+i*12,30]),sh(c2,-.1),{d:.5,lw:1});
 // Gesicht im Hutschatten: Spiralaugen
 S(pC([34,34,44,32,56,34,54,44,38,44]),'#1e0e1a',{d:0,e:0,lw:0,rim:0,in:()=>soft(46,40,10,4,gl,.3)});
 [[40,38.4,2.9],[50,38,3.4]].forEach(([x,y,r])=>{glow(x,y,r*2.4,gl,.55);el(g,x,y,r,r,'#fff0f8','#1e0e1a');g.save();g.strokeStyle='#c83a90';g.lineWidth=.6;g.beginPath();for(let a=0;a<3.4*PI;a+=.3){const q=a*r/11;a?g.lineTo(x+cos(a)*q,y+sin(a)*q):g.moveTo(x,y)}g.stroke();g.restore()});
 L([42,43,45,44,48,43],al(gl,.9),.8);
 // Traumblasen
 [[80,44,5,'☾'],[88,34,3.6,'★'],[84,56,2.6,'']].forEach(([x,y,r,t])=>{el(g,x,y,r,r,al('#ffd0f0',.3),al('#ffffff',.85));hl(x-r*.35,y-r*.35,r*.25,r*.18);if(t){g.save();g.fillStyle=al('#fff8c0',.95);g.font=(r*1.3)+'px sans-serif';g.textAlign='center';g.fillText(t,x,y+r*.45);g.restore()}});
 for(let i=0;i<18;i++){const x=6+R()*84,y=4+R()*76;el(g,x,y,.4+R()*.9,.4+R()*.9,al(R()>.5?'#ffb0e0':'#fff0f8',.75))}};
// 26 Aschlin – warmes Aschehäufchen: röstet einen Marshmallow über der eigenen Kopfflamme, Glutbäckchen, riesige Glühaugen
D[26]=({c1,c2,c3})=>{gsh(48,25);soft(48,70,24,18,c2,.22);const ol=OL(c1);
 const crack=(p,w=1)=>{L(p,al(c2,.8),w+1);L(p,c3,w*.5)};
 // Ascheflocken am Boden
 [[20,87,3,1.2],[76,87,3.6,1.3],[83,86,2,1]].forEach(([x,y,rx,ry])=>S(pE(x,y,rx,ry),sh(c1,-.1),{d:.4,e:0,lw:.9,rim:0}));
 // Körper: weicher Aschekegel mit Sackfalte
 S(pC([22,85,25,75,32,65,41,57,'k',49,50,56,57,64,63,71,73,75,85,61,88,37,88]),c1,{d:3.5,in:()=>{
  for(let i=0;i<70;i++)el(g,24+R()*50,50+R()*38,.3+R()*.6,.3+R()*.5,al(R()>.5?'#2a2020':'#c8bcb8',.5));
  soft(48,85,20,5,c2,.5);crack([28,83,34,79,32,75]);crack([64,85,60,79,65,75,62,70]);crack([46,87,48,83,45,81]);crack([70,82,72,77],.8)}});
 // Kopfflamme
 fire(50,52,5,15,.08);
 // Rauchkringel
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al('#d8d0d8',.55-i*.13);g.lineWidth=1.8-i*.3;g.beginPath();g.arc(58+i*5,30-i*7,3+i*1.3,.4,5.2);g.stroke();g.restore()}
 // Ärmchen aus Asche: eins hält den Stock
 S(pT([29,72,22,66,19,60],[3.4,2.8,2.4]),c1,{d:.9,lw:1.5});S(pT([68,74,75,72,79,76],[3.4,2.8,2.4]),sh(c1,-.12),{d:.9,lw:1.5});
 L([17,63,38,37],'#3a2410',2.2);L([17,63,38,37],'#9a7248',1.1);
 // Marshmallow, schon leicht gebräunt
 g.save();g.translate(40,35);g.rotate(-.85);S(()=>rr(g,-4.4,-3.4,8.8,6.8,2.2),'#fff6ea',{d:1,e:.5,lw:1.3,ol:'#6a4a3a',in:()=>{soft(3,2,4,3,'#c8803a',.75);soft(-3,-2,2.4,2,'#ffffff',.8)}});g.restore();
 soft(44,40,7,6,'#ffb040',.35);
 // Gesicht: große warme Glühaugen
 eye(38,71,5,{far:1,ic:'#ff8a2a',m:0,sk:c1,solid:1,glow:c2});eye(51,71,5.7,{ic:'#ff8a2a',m:0,sk:c1,solid:1,glow:c2});
 L([33.4,64.6,37,62.6,41,63.6],ol,1);L([46.6,63.4,51,62,56,64],ol,1.2);
 soft(31.6,77,3.4,2.2,c2,.75);soft(58,78,3.8,2.4,c2,.75);
 S(pC([41,79,44.6,80,48,79,46.6,82.4,42.6,82.4]),'#3a1410',{d:.2,e:0,lw:.9,rim:0,in:()=>soft(44.6,82,2.4,1.4,c3,.9)});
 // Glutfunken
 for(let i=0;i<8;i++){const x=24+R()*48,y=18+R()*34;el(g,x,y,.6,.6,al(c3,.95));soft(x,y,1.8,1.8,c2,.4)}};
// 27 Schlackor – Schlackekoloss im Lavabad: wohlig zugekniffene Augen, Arme auf dem Beckenrand, Schlot pafft Dampfringe
D[27]=({c1,c2,c3})=>{glow(48,62,40,c2,.3);const ol=OL(c1),dkk=sh(c1,-.25);
 const crack=(p,w=1.4)=>{g.save();g.shadowColor=c2;g.shadowBlur=4;L(p,c2,w+1);L(p,c3,w*.5);g.restore()};
 const grit=(x0,y0,w,h,n)=>{for(let i=0;i<n;i++)el(g,x0+R()*w,y0+R()*h,.3+R()*.8,.3+R()*.6,al(R()>.5?'#000000':'#a89090',.35))};
 soft(48,89,44,5,'#1a1028',.45);
 // Beckenrand hinten
 S(pC([4,76,14,68,34,65,62,65,82,68,92,76,82,80,14,80]),dkk,{d:1.6,lw:1.8,in:()=>grit(4,64,88,16,30)});
 // Schlote auf dem Rücken
 [[58,22,8],[72,30,6]].forEach(([x,y,r])=>{S(pC([x-r,y+10,x-r*.6,y,x+r*.6,y,x+r,y+10]),sh(c1,-.1),{d:1.5});el(g,x,y,r*.6,r*.25,'#2a0a0a');soft(x,y,r*.8,r*.4,c2,.7)});
 [[60,12,4],[63,3,5.4],[67,-7,6.6]].forEach(([x,y,r],i)=>{g.save();g.strokeStyle=al('#e8e0e8',.7-i*.15);g.lineWidth=1.8;g.beginPath();g.ellipse(x,y,r,r*.5,-.2,0,TAU);g.stroke();g.restore()});
 soft(73,22,4,5,'#e8e0e8',.5);
 // Rumpf, sitzt tief im Becken
 S(pC([16,56,22,36,40,26,62,28,78,38,86,56,84,80,12,80]),c1,{d:4.5,in:()=>{grit(14,26,72,56,60);
  crack([42,32,46,42,42,50,48,58]);crack([64,38,60,48,66,54,64,66,70,72]);crack([24,60,30,64,28,72]);crack([76,50,80,60],1)}});
 for(let i=0;i<4;i++){const x=36+i*11,y=29-sin(i*.9)*2;S(pC([x-4,y+3,'k',x,y-8-i%2*3,x+4,y+3]),sh(c1,-.2),{d:1,lw:1.5,post:()=>L([x,y-6,x,y+1],al(c2,.6),.8)})}
 // Steinplatte als Handtuch auf dem Kopf
 S(pC([26,30,30,24,46,22,52,27,50,33,30,35]),'#e8dcc8',{d:1.2,lw:1.5,ol:'#5a4a3a',in:()=>{for(let i=0;i<4;i++)L([29+i*5.6,25,30+i*5.6,34],al('#d85a4a',.7),1.2)}});
 // Lava im Becken
 S(pC([8,78,20,73,34,75,48,72,62,75,76,72,90,78,84,90,12,90]),'#ff7a1a',{d:1.6,sc:'#c83a0a',lw:1.5,ol:'#7a1a0a',in:()=>{soft(48,78,36,5,c3,.8);for(let i=0;i<8;i++){const x=12+R()*72,y=78+R()*8;L([x,y,x+4,y-1,x+8,y],al('#fff0a0',.7),.8)}}});
 [[30,76,2.6],[58,78,2],[70,76,1.5],[20,79,1.4]].forEach(([x,y,r])=>{el(g,x,y,r,r*.8,al('#ffd060',.5),'#fff0a0');hl(x-r*.3,y-r*.3,r*.3,r*.2)});
 // Beckenrand vorn
 S(pC([2,82,10,78,22,84,48,86,74,84,86,78,94,82,90,90,6,90]),sh(c1,-.12),{d:1.8,lw:1.8,in:()=>{grit(2,78,92,12,36);crack([16,84,20,88],.8);crack([70,85,74,89],.8)}});
 // Arme lässig auf dem Rand
 S(pC([70,50,82,48,92,58,94,72,86,78,78,70]),sh(c1,-.05),{d:2.5,in:()=>crack([84,56,87,66,84,72],1)});
 S(pC([84,72,95,72,98,79,92,84,83,81]),sh(c1,-.15),{d:1.4,lw:1.6,in:()=>{L([88,75,88,82],al(ol,.5),.6);L([92,75,93,82],al(ol,.5),.6)}});
 S(pC([20,52,10,54,4,64,3,74,12,78,22,68]),sh(c1,.05),{d:2.5,in:()=>crack([12,60,13,70],1)});
 S(pC([-2,74,6,70,14,73,14,81,6,84,-1,81]),sh(c1,.02),{d:1.4,lw:1.6,in:()=>{L([4,75,4,82],al(ol,.5),.6);L([9,75,9,82],al(ol,.5),.6)}});
 // Gesicht: selig
 S(pC([18,44,30,40,46,42,48,50,32,52,18,52]),sh(c1,-.3),{d:0,e:0,lw:0,rim:0});
 L([20.6,47.6,25,45,29.4,47.4],c3,1.8);L([32.6,47,38,44,43.6,47],c3,2);
 L([19,42.6,25,40.4,30,42],ol,1.3);L([32,41.6,39,39.4,46,42],ol,1.4);
 S(pC([20,58,30,60.6,42,58,40,64,30,66,22,63]),'#2a0606',{d:0,e:0,lw:1.5,in:()=>{soft(31,64,10,4,c2,.8);[[24,62.6],[36.6,62.2]].forEach(([x,y])=>poly(g,[x-1.8,y+2.4,x,y-2.2,x+1.8,y+2.4],'#d8c8b0'))}});
 soft(47,57,4,2.6,c2,.6);
 // Wohlfühl-Dampf
 [[10,60,5],[6,50,4],[88,44,4.4],[92,34,3.4]].forEach(([x,y,r],i)=>soft(x,y,r*1.7,r*1.5,'#f4ecf0',.5-i*.06))};
// Geist: Kuppel oben, Nebelschwaden unten nach rechts
function ghostP(x,y,w,h,tail){return[x-w,y,x-w*.85,y-h*.6,x,y-h,x+w*.85,y-h*.65,x+w,y,x+w*.9,y+h*.35,'k',x+w+tail*.6,y+h*.75,x+w*.45,y+h*.5,'k',x+w*.3+tail*.3,y+h*.95,x,y+h*.55,'k',x-w*.25,y+h*.85,x-w*.6,y+h*.45,x-w*.95,y+h*.3]}
// 28 Nebelin – kichernder Nebelfetzen: Händchen vorm Mund, Augen zugekniffen, Nebellocke, wabernde Schwaden
D[28]=({c1,c2,c3})=>{soft(48,87,15,3,'#1a1028',.3);const ol=al(OL(c2),.8);
 for(let i=0;i<7;i++)soft(52+i*6,75+sin(i)*4,8.5-i*.6,5.4-i*.4,'#ffffff',.24);
 for(let i=0;i<4;i++)soft(20-i*4,80-i*2,6-i,3.6-i*.5,'#ffffff',.2);
 // Nachzieh-Schleier
 S(pC(ghostP(49,61,19,22,16)),al(sh(c1,-.1),.42),{d:0,e:0,lw:0,rim:0});
 g.save();g.translate(46,60);g.rotate(-.1);g.translate(-46,-60);
 S(pC(ghostP(46,60,17,21,13)),al(c1,.93),{d:3,sc:al(c2,.55),ol,in:()=>{
  for(let i=0;i<5;i++){g.save();g.strokeStyle=al('#ffffff',.4);g.lineWidth=.9;g.beginPath();g.ellipse(50+i*2,64+i*3.2,11-i*1.6,2.6,-.25,PI*.1,PI*1.5);g.stroke();g.restore()}
  soft(41,49,10,8,'#ffffff',.55);soft(54,74,10,6,c2,.3)}});
 // Nebellocke
 S(pC([44,40,'k',44,33,49,29,54,31,54,36,50,37,49.4,34.6]),al(c1,.93),{d:.8,lw:1.3,ol,sc:al(c2,.5)});
 // zugekniffene Lachaugen, Lachfältchen
 L([34,54.6,37.6,51.6,41,54.4],OL(c2),1.6);L([44.6,54.2,48.6,51,52.6,54.2],OL(c2),1.8);
 L([32.6,50.6,34,52],OL(c2),.7);L([53.4,50.2,52.2,51.8],OL(c2),.7);
 blush(34.4,59.6,2.8);blush(52.6,59.6,3.2);
 // offener Kichermund
 S(pC([38.6,60,43.4,61,48.4,60,47,65.6,43.4,67,40,65.4]),'#3a2050',{d:.3,e:0,lw:1,rim:0,in:()=>el(g,43.4,66.6,2.8,1.6,'#ff8ab0')});
 // Händchen vorm Mund
 S(pC([30,64,'k',26,60,31,58,'k',33,56,37,60,'k',40,62,39,66,33,68]),al(c1,.96),{d:.8,lw:1.3,ol});
 // anderes Ärmchen winkt
 S(pC([60,58,69,50,'k',71,45,73,51,'k',78,51,74,56,'k',77,60,68,63]),al(sh(c1,-.08),.92),{d:.8,lw:1.2,ol});
 g.restore();
 // Kicherlaute und Schwebeteilchen
 g.save();g.fillStyle=al('#ffffff',.92);g.strokeStyle=al(OL(c2),.75);g.lineWidth=.9;[['hi',17,44,6.4],['hi',11,36,5.2],['hi',8,29,4.2]].forEach(([t,x,y,z])=>{g.font='bold '+z+'px sans-serif';g.strokeText(t,x,y);g.fillText(t,x,y)});g.restore();
 for(let i=0;i<7;i++)el(g,22+R()*56,30+R()*48,.5+R()*.7,.5+R()*.7,al('#ffffff',.65))};
// 29 Spukat – Sockendiebin auf Beutezug: schlüpft durch die Wand, Ringelsocke im Maul, zweite im Schweif, listiger Blick
D[29]=({c1,c2,c3})=>{soft(40,87,22,3.6,'#1a1028',.3);const ol=OL(c2),bk='#b06a50';
 const sock=(x,y,a,z=1)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);S(pC([-3,0,3,0,3.4,9,'k',4,13,9,13.6,'k',11,17,5,18,-3,17,-3.6,10]),'#f4f0f0',{d:1.2,lw:1.3,ol:'#4a3a5a',in:()=>{[2.4,6.6,10.6].forEach(v=>L([-5,v,6,v],'#e05a6a',1.3));el(g,6.6,16,3.4,2.2,'#e05a6a')}});g.restore()};
 // Mauerstück
 S(pP([62,6,94,4,96,90,60,90]),bk,{d:2,lw:1.8,ol:'#3a2018',in:()=>{g.save();g.strokeStyle=al('#f0e0d0',.5);g.lineWidth=1;for(let r=0;r<11;r++){const y=6+r*8;g.beginPath();g.moveTo(58,y);g.lineTo(98,y);g.stroke();for(let c=0;c<4;c++){const x=60+c*12+(r%2)*6;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+8);g.stroke()}}g.restore();for(let i=0;i<20;i++)el(g,62+R()*32,6+R()*82,.6+R(),.5+R()*.6,al('#3a2018',.3))}});
 // Spukringe, wo sie durchkommt
 for(let i=0;i<4;i++){g.save();g.strokeStyle=al(i%2?'#ffffff':c3,.7-i*.14);g.lineWidth=1.4-i*.2;g.beginPath();g.ellipse(63,58,5+i*2.6,18+i*4,0,0,TAU);g.stroke();g.restore()}
 soft(63,58,10,22,c3,.3);
 // Schweifspitze guckt weiter oben aus der Mauer, mit Socke
 S(pT([70,24,78,18,82,10],[3.4,2.6,1.6]),al(c1,.92),{d:1,lw:1.5,ol});for(let i=0;i<3;i++){g.save();g.strokeStyle=al('#ffffff',.6-i*.15);g.lineWidth=1;g.beginPath();g.ellipse(70,24,3+i*2,4+i*2.4,.5,0,TAU);g.stroke();g.restore()}
 sock(82,9,-.5,.8);
 // Körper kommt aus der Wand
 S(pC([64,44,52,40,38,44,30,54,30,68,'k',27,80,34,72,'k',38,84,43,73,'k',49,84,53,73,64,72]),c1,{d:3.5,ol,in:()=>{S(pC([31,66,39,62,48,66,48,74,40,76,33,72]),LIT(c1),{lw:0,d:1,e:0,rim:0});for(let i=0;i<3;i++)L([53+i*4,42,51+i*4,50],al(c2,.6),1.6);const q=g.createLinearGradient(54,0,66,0);q.addColorStop(0,al('#ffffff',0));q.addColorStop(1,al('#ffffff',.55));g.fillStyle=q;g.fillRect(50,36,18,50)}});
 // Ohren: eins gezackt
 S(pC([30,46,'k',27,29,40,40]),sh(c1,-.1),{d:1,ol,in:()=>el(g,31,40,2,4,al(c3,.5),0,-.3)});S(pC([47,40,'k',55,31,54,29,'k',57,31,58,25,60,43]),c1,{d:1.4,ol,in:()=>el(g,55,36,2.2,4.6,al(c3,.6),0,.4)});
 // Pfoten tasten sich vor
 S(pE(24,72,4.6,3.2,-.5),c1,{d:.8,lw:1.4,ol});[0,1].forEach(i=>L([22+i*2.4,70.4,21.6+i*2.4,73.6],al(ol,.6),.5));
 S(pE(40,79,4.4,3,.2),sh(c1,-.08),{d:.8,lw:1.4,ol});
 // Gesicht: verschlagen, Seitenblick zurück
 eye(35,52,3.9,{far:1,ic:c3,sk:c1,pup:'s',lid:[-.05,-.45],lx:.2});eye(45.6,51.4,4.5,{ic:c3,sk:c1,pup:'s',lid:[-.45,-.05],lx:.2});
 L([31,47.6,35,47.4,38,49],ol,1.1);L([42,48.6,46,46.6,50.4,47.4],ol,1.2);
 nose(31,57,1.3,'#4a2a5a');strands([30,58,21,55,30,59,21,60,31,60,23,64],'#ffffff',.4,.65);
 // Grinsen mit Socke zwischen den Zähnen
 L([28,60,33,62.6,40,62.4,47,59.6],ol,1.3);
 sock(33,61,.35,.95);
 poly(g,[30.4,60.8,31.6,63.6,32.8,61.6],'#ffffff');poly(g,[40.6,62.2,41.8,65,43,61.8],'#ffffff');
 blush(49,58,2.6);
 // Spuklichter
 for(let i=0;i<6;i++){const x=6+R()*50,y=14+R()*24;el(g,x,y,.6+R()*.8,.6+R()*.8,al('#ffffff',.5));soft(x,y,2.4,2.4,c3,.25)}};

// 30 Umbrazar – Schattenfürst: zerfetzter Mantel voller lauernder Augen, Zackengrinsen, sein Schatten greift mit Klauen über den Boden
D[30]=({c1,c2,c3})=>{glow(48,42,48,c1,.32);const vd='#0c0818',bone='#d8d0e8';
 // überlanger Schatten mit Klauenhand
 S(pC([40,84,20,82,6,86,'k',-4,82,2,87,'k',-6,87,2,90,'k',-3,93,8,91,30,92,60,91,86,88,70,84]),al('#0a0618',.6),{d:0,e:0,lw:0,rim:0});
 for(let i=0;i<6;i++){const x=22+i*11;L([x,86,x+4-i,76,x-2,66],al(c2,.6),3-i*.3)}
 // Mantel: Fetzen wehen, innen Leere
 S(pC([30,30,'k',40,16,60,18,72,34,82,56,'k',94,80,80,72,'k',78,90,66,76,'k',58,92,49,76,'k',40,90,35,74,'k',18,86,23,60]),c1,{d:5,sc:c2,in:()=>{
  const q=g.createLinearGradient(0,20,0,90);q.addColorStop(0,al(c2,0));q.addColorStop(1,al(c2,.85));g.fillStyle=q;g.fillRect(10,10,86,84);
  for(let i=0;i<5;i++)L([38+i*9,30,36+i*9,60,40+i*10,86],al(c2,.7),1.2)}});
 // Mantelöffnung: Leere mit lauernden Augen
 S(pC([40,46,48,43,57,46,60,62,56,76,49,70,42,78,38,62]),vd,{d:0,e:0,lw:1.2,ol:al(c2,.9),rim:0,in:()=>{soft(49,60,9,14,c3,.16);
  [[45,54,1.5],[53,58,1.8],[47,65,1.3],[54,69,1.1],[43,61,1]].forEach(([x,y,r])=>{soft(x,y,r*2.6,r*2.6,c3,.5);S(pC([x-r*1.4,y,x,y-r*.8,x+r*1.4,y,x,y+r*.8]),c3,{d:0,e:0,lw:0,rim:0});el(g,x,y,r*.3,r*.7,vd)})}});
 // Kragen aus Zacken
 for(let i=0;i<7;i++){const x=31+i*5,y=42+abs(i-3)*.9;S(pC([x-2.6,y-2,'k',x,y+5.4,x+2.6,y-2]),sh(c1,-.25),{d:.6,lw:1.1,sc:c2})}
 // Hörner: lang, geschwungen, mit Ringen
 horn([36,24,27,14,29,0,36,-6],2.8,'#2a2040',{rs:3});horn([53,22,62,12,61,-2,54,-8],3,'#3a3058',{rs:3});
 [[29,10],[61.4,8]].forEach(([x,y])=>{g.save();g.strokeStyle=c3;g.lineWidth=1.1;g.beginPath();g.ellipse(x,y,3,1.2,.1,0,TAU);g.stroke();g.restore()});
 // Kapuze
 S(pC([25,34,29,19,44,12,59,19,62,34,53,45,35,45]),sh(c1,-.1),{d:3,sc:c2,in:()=>{L([44,13,45,20],al(c2,.8),1)}});
 S(pC([29,36,33,25,45,21,55,27,56,38,47,43,34,43]),vd,{d:0,e:0,lw:0,rim:0});
 eye(37,32,3,{far:1,ic:c3,m:2,sk:vd,solid:1,glow:c3,h:.8});eye(49,31.6,3.5,{ic:c3,m:2,sk:vd,solid:1,glow:c3,h:.8});
 // Zackengrinsen
 g.save();g.shadowColor=c3;g.shadowBlur=4;S(pC([35,37.6,'k',37,40.4,39,38.2,'k',41,41.4,43,38.6,'k',45,41.6,47,38.6,'k',49,41,51,38,'k',53,36.6,50,42.6,43,43.6,37,42]),c3,{d:0,e:0,lw:0,rim:0});g.restore();
 // Knochenklauen
 const hand=(x,y,s,a,c)=>{S(pC(tr([0,-3,6,-3.5,9,-1,9,2,4,3.5,-1,3],x,y,a,s)),c,{d:1.2,sc:c2});for(let i=0;i<4;i++){const p=tr([8,-3.4+i*2,15,-5.4+i*2.6,'k',19,-4+i*3.4],x,y,a,s);S(pC(p,false),bone,{d:.4,lw:1.1})}};
 S(pT([30,44,19,44,10,36],[5,4,3]),sh(c1,-.1),{d:1.5,sc:c2});hand(10,36,1.05,PI+.75,c1);
 S(pT([62,44,74,50,84,48],[5,4,3]),sh(c1,-.25),{d:1.5,sc:c2});hand(84,48,.95,-.1,sh(c1,-.2));
 // Schattenflamme in der erhobenen Klaue
 fire(4,24,4.6,13,.1,{pal:[sh(c2,-.3),c2,c1,c3,'#ffffff'],gl:0});soft(4,20,8,8,c3,.35);
 for(let i=0;i<10;i++)el(g,10+R()*76,4+R()*76,.5+R()*.8,.5+R()*.8,al(c3,.6))};
// 31 Frostel – bibbernder Eisklumpen mit warmem Herzen: roter Schal, Wollsocken, Zähneklappern, Herz leuchtet durchs Eis
D[31]=({c1,c2,c3})=>{gsh(48,22);const sc=mix(c2,'#3a5aa0',.25),ol=OL(c1),red='#e8504a';
 // Zitterlinien
 g.save();g.strokeStyle=al('#ffffff',.7);g.lineWidth=1;g.lineCap='round';[[22,62,19,66,22,70],[18,72,15,76,18,80],[74,60,77,64,74,68],[78,70,81,74,78,78]].forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(p[4],p[5]);g.stroke()});g.restore();
 // Füße in Ringelsocken
 [[39,85],[57,85]].forEach(([x,y])=>S(pC([x-5,y+2,x-4.4,y-3,x+3.6,y-3.4,x+5.4,y+2]),red,{d:.8,lw:1.3,in:()=>{L([x-5,y-.6,x+5,y-.8],'#fff4ea',1.1);L([x-5,y+1.6,x+5,y+1.4],'#fff4ea',.8)}}));
 // Kristallschopf
 crys(37,60,13,3.2,-.55,c2,{gl:1});crys(50,56,19,4,.02,mix(c2,'#ffffff',.3),{gl:1});crys(61,60,12,3,.55,c2);crys(44,58,9,2.2,-.2,mix(c2,'#ffffff',.5));crys(56,57,7,1.8,.25,mix(c2,'#ffffff',.5));
 // Körper: kantiger Eisblock
 const P=[27,76,'k',29,65,'k',38,59,'k',50,56,'k',62,60,'k',69,69,'k',68,81,'k',58,87,'k',39,87,'k',29,84];
 S(pC(P),c1,{d:3.5,sc,in:()=>{
  // warmes Herz im Inneren
  soft(49,77,12,9,'#ff7a9a',.6);
  [[29,65,38,59,42,69],[50,56,62,60,56,67],[62,60,69,69,60,71],[27,76,29,65,36,73]].forEach(p=>poly(g,p,al('#ffffff',.35)));
  [[69,69,68,81,60,76],[58,87,68,81,58,80]].forEach(p=>poly(g,p,al(sc,.35)));
  L([33,82,39,76,45,78],al('#ffffff',.5),.5);L([58,65,62,73],al('#ffffff',.5),.5);
  S(pC([29,65,38,58,50,55,62,59,65,63,54,62,46,64,38,63]),'#ffffff',{lw:0,d:.8,e:0,rim:0})}});
 g.save();g.translate(52,79);g.scale(.42,.42);S(pC([0,5,'k',-7,-1,-6,-6,-2,-6,0,-3,2,-6,6,-6,7,-1]),'#ff5a80',{d:1,e:0,lw:1.2,ol:'#a82a50',rim:0});g.restore();soft(52,79,5,5,'#ffd0dc',.5);
 // Ärmchen umklammern den Körper
 S(pC([28,72,24,74,25,80,31,81,35,77]),c2,{d:.8,lw:1.4});S(pC([68,72,72,74,71,80,65,81,61,77]),sh(c2,-.1),{d:.8,lw:1.4});
 // Schal mit wehendem Ende
 S(pC([28,74,38,77,50,78,62,77,69,74,69,79,60,82,48,83,36,82,28,79]),red,{d:1.2,lw:1.4,in:()=>{for(let i=0;i<6;i++)L([31+i*7,75,32+i*7,82],al('#fff4ea',.8),1)}});
 S(pC([62,78,70,80,76,88,'k',74,91,72,88,'k',70,91,68,87,63,82]),sh(red,-.1),{d:1,lw:1.3,in:()=>{L([66,80,72,88],al('#fff4ea',.8),1)}});
 // Gesicht: Augen besorgt, Zähne klappern
 eye(38,69,3.9,{far:1,ic:'#2a7ab8',m:0,sk:c1});eye(49,69,4.4,{ic:'#2a7ab8',m:0,sk:c1});
 L([33.6,64.6,37,63,40,64.4],ol,.9);L([46,64.2,50,62.6,54,64.6],ol,1);
 g.save();rr(g,40,73.4,7.6,3.2,1);g.fillStyle='#fffdf8';g.fill();g.strokeStyle=ol;g.lineWidth=.8;g.stroke();g.restore();L([40,75,47.6,75],ol,.5);[42,43.9,45.8].forEach(x=>L([x,73.6,x,76.4],ol,.4));
 blush(55,73.6,2.8);blush(33.4,73.4,2.2);
 // Atemwölkchen und Flocken
 [[30,70,2.6],[24,66,3.4]].forEach(([x,y,r],i)=>soft(x-6,y-6,r*1.8,r*1.4,'#ffffff',.6-i*.15));
 for(let i=0;i<7;i++)spark(18+R()*60,36+R()*40,.5+R()*.6,'#ffffff')};
// 32 Glazior – Gletschermammut: Rüssel, geschwungene Eisstoßzähne, Zottelfell, Tannen und Wegmarke auf dem Rücken, Schmelzwasserfall
D[32]=({c1,c2,c3})=>{gsh(50,40);const sk='#5a6a80',dp=mix(c2,'#2a4a90',.2),fur='#e8f2fa',ol=OL(sk);
 // ferne Säulenbeine
 [[68,64],[34,64]].forEach(([x,y])=>S(pC([x-6,y,x+6,y,x+7,88,x-7,88]),sh(sk,-.2),{d:2}));
 // Gletscherrücken
 S(pC([14,62,'k',18,44,30,32,50,24,70,26,'k',86,38,92,56,'k',90,68,72,70,44,70,24,70]),c1,{d:4,sc:dp,in:()=>{
  for(let i=0;i<6;i++){const x=22+i*12;L([x,36,x+4,50,x+1,68],al(c2,.5),.8)}L([18,52,42,48,68,52,90,50],al(c2,.6),1);L([22,60,46,57,70,61,88,59],al(c2,.45),.8);
  S(pC([20,44,30,32,50,24,72,28,86,40,72,38,58,36,42,38,28,42]),'#ffffff',{lw:0,d:1.4,e:0,rim:0});soft(34,38,16,6,'#ffffff',.35)}});
 // Eiszinnen
 crys(40,29,15,3.4,-.2,c2,{gl:1});crys(74,34,11,2.8,.6,mix(c2,'#ffffff',.15));crys(64,28,13,3.2,.3,c2);
 // Tannen und Steinmännchen auf dem Rücken
 [[50,24,9],[57,25,6.4]].forEach(([x,y,h])=>{L([x,y,x,y-h*.3],'#5a3a22',1.2);[0,1,2].forEach(k=>S(pP([x-h*(.42-k*.1),y-h*(.2+k*.28),x,y-h*(.62+k*.26),x+h*(.42-k*.1),y-h*(.2+k*.28)]),'#3f8a5a',{d:.6,lw:1,in:()=>soft(x-1,y-h*(.5+k*.26),h*.25,h*.12,'#ffffff',.9)}))});
 [[80,36,2.6],[80,32.4,2],[80,29.6,1.4]].forEach(([x,y,r])=>S(pE(x,y,r,r*.7),'#8a8a94',{d:.5,lw:.9}));
 // Schmelzwasserfall hinten
 g.save();g.strokeStyle=al('#bfe8ff',.85);g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(89,62);g.quadraticCurveTo(93,72,91,86);g.stroke();g.strokeStyle=al('#ffffff',.9);g.lineWidth=.7;g.beginPath();g.moveTo(89.6,64);g.quadraticCurveTo(92.6,74,91.4,84);g.stroke();g.restore();soft(91,87,5,2,'#ffffff',.7);
 // Zottelfell-Schürze
 const fr=[16,62];for(let i=0;i<10;i++){fr.push('k',19+i*7.6,74+((i*5)%3)*2.4,23+i*7.6,66)}fr.push(90,60,70,62,40,62);
 S(pC(fr),fur,{d:1.4,lw:1.4,ol:OL(c2),in:()=>furTex(16,60,90,78,40,c2,.55,3.4,1.5)});
 // nahe Säulenbeine mit Eiszehen
 [[64,70],[28,70]].forEach(([x,y])=>S(pC([x-7,y-4,x+7,y-4,x+8,88,x-8,88]),sk,{d:2.4,in:()=>{for(let k=0;k<3;k++)L([x-7,y+4+k*5,x+7,y+3+k*5],al(ol,.4),.6)}}));
 [[64,88],[28,88]].forEach(([x,y])=>{for(let i=0;i<3;i++)el(g,x-5+i*5,y-1,2,1.4,'#d8e8f0',ol)});
 // Kopf: breit, gütig, mit Schneehaube
 S(pC([3,54,6,42,16,36,28,38,34,48,32,60,22,66,10,64]),sk,{d:2.4,in:()=>{for(let i=0;i<14;i++)el(g,5+R()*26,40+R()*24,.4,.3,al('#ffffff',.4))}});
 S(pE(31,47,5,7.4,.25),sh(sk,-.12),{d:1.2,lw:1.5,in:()=>el(g,31,48,2.6,4.6,al('#8aa0c0',.7),0,.25)});
 S(pC([5,42,10,33,22,31,31,38,24,41,12,43]),c1,{d:1,lw:1.4,in:()=>soft(16,36,8,3,'#ffffff',.6)});
 crys(14,33,8,2,-.3,c2,{gl:1});crys(21,32,6,1.7,.2,mix(c2,'#ffffff',.3));
 // Rüssel, hebt sich grüßend
 S(pT([9,58,3,66,3,76,9,80,13,76],[4.6,4,3.4,2.8,2.2]),sk,{d:1.4,lw:1.6,in:()=>{for(let i=0;i<6;i++)L([0,62+i*3,8,61+i*3],al(ol,.35),.5)}});
 // Eisstoßzähne
 horn([13,61,13,74,22,80,31,76],2.4,'#f0f8ff',{rs:3});horn([20,62,22,72,30,76,37,71],2,'#dcecfa',{rs:3});
 // Augen: alt und freundlich
 eye(11.4,48.6,2.7,{far:1,ic:'#5ad0ff',sk,lid:[-.35,-.15]});eye(20.6,48.4,3.2,{ic:'#5ad0ff',sk,lid:[-.15,-.35]});
 L([8,44.6,11.6,43.6,14.4,44.6],ol,1);L([17.4,44.2,21.4,43,25,44.6],ol,1.1);
 blush(24.6,54,2.6);
 for(let i=0;i<12;i++)el(g,6+R()*86,2+R()*30,.5+R()*.7,.5+R()*.7,al('#ffffff',.8))};
// 33 Schneehupf – Schneehase im Riesensatz: gestreckt in der Luft, Löffel fliegen, schwarze Ohrspitzen, unberührter Schnee darunter
D[33]=({c1,c2,c3})=>{const sd=sh(c2,-.1),ol=OL(c2),tip='#3a3a4a';
 // unberührte Schneedecke, kein einziger Abdruck
 S(pC([-6,86,14,82,40,84,66,81,102,85,102,100,-6,100]),'#f4f9ff',{d:1.2,lw:1.4,ol,sc:c2,in:()=>{for(let i=0;i<24;i++)el(g,R()*96,84+R()*10,.5,.4,al('#ffffff',.9))}});
 soft(48,87,18,2.6,'#3a4a7a',.35);
 // Sprungbogen
 g.save();g.strokeStyle=al('#ffffff',.7);g.lineWidth=1.1;g.setLineDash([2.4,3]);g.beginPath();g.moveTo(92,82);g.quadraticCurveTo(76,34,56,44);g.stroke();g.restore();
 g.save();g.translate(48,52);g.rotate(-.3);g.translate(-48,-52);
 // fernes Ohr, Hinterläufe gestreckt
 S(pC([44,44,'k',56,36,70,34,'k',72,38,60,44,50,50]),sd,{d:1.4,in:()=>L([50,44,66,37],al(c3,.6),1.6)});
 S(pC([66,56,78,58,88,64,'k',92,68,86,69,74,66,66,62]),sd,{d:1.4,lw:1.6});
 // Rumpf langgestreckt
 S(pC([36,52,46,46,60,46,70,51,74,58,70,64,58,66,46,65,38,60]),c1,{d:3,sc:c2,in:()=>{furTex(38,46,74,66,34,c2,.5,2.5,.3);soft(50,63,10,4,'#ffffff',.6)}});
 // Blume
 S(pC([70,50,'k',78,47,76,53,'k',81,56,73,58]),'#ffffff',{d:.8,lw:1.3,ol});
 // naher Hinterlauf: langer Fuß
 S(pC([62,58,70,56,80,62,92,70,'k',95,74,88,74,76,70,66,66]),c1,{d:1.6,sc:c2,in:()=>{[0,1].forEach(i=>L([87+i*2.6,70.6,88.6+i*2.6,73.6],al(ol,.5),.5))}});
 // Vorderläufe nach vorn gestreckt
 S(pT([40,60,30,64,20,64],[3.2,2.6,2.2]),sd,{d:.8,lw:1.4});S(pT([42,62,34,68,24,70],[3.6,2.9,2.4]),c1,{d:.9,lw:1.5,sc:c2});
 // Kopf
 S(pC([22,50,25,41,35,37,46,40,50,48,46,57,35,60,25,58]),c1,{d:2.5,sc:c2,in:()=>{furTex(24,38,50,58,14,c2,.5,2.5,.3);S(pC([22,52,27,50,33,54,33,60,25,59]),'#ffffff',{lw:0,d:.6,e:0,rim:0})}});
 // nahes Ohr fliegt nach hinten, schwarze Spitze
 S(pC([42,40,'k',54,30,70,24,'k',74,28,62,36,50,46]),c1,{d:2,sc:c2,in:()=>{L([48,39,66,28],al(c3,.7),2.4);furTex(46,26,72,44,6,c2,.5,2.5,-.3);S(pC([64,26,70,24,74,28,68,31]),tip,{lw:0,d:0,e:0,rim:0})}});
 S(pC([29,39,'k',31,35,35,37,'k',37,33,39,37]),'#ffffff',{d:.5,lw:1.1});
 eye(28.6,47,3.4,{far:1,ic:'#d84a7a',m:0,sk:c1});eye(38,47,3.9,{ic:'#d84a7a',m:0,sk:c1});
 L([25,42.6,28.6,41.4,31.4,42.4],ol,.8);L([35,42,39,40.6,42.6,42.4],ol,.9);
 nose(22.6,52,1.4,c3);S(pC([23,54.4,26,55.6,29,54.4,27.6,58,24.6,58]),'#7a2a4a',{d:.2,e:0,lw:.8,rim:0,in:()=>el(g,26,58,1.6,1,'#ff8ab0')});
 strands([23,53,14,50,23,54,14,55],'#ffffff',.4,.7);blush(41.6,54,2.8);
 g.restore();
 // Pulverschnee am Absprung, Flocken
 [[86,82,4],[92,79,3],[80,84,2.6]].forEach(([x,y,r])=>soft(x,y,r*1.7,r*1.3,'#ffffff',.8));
 for(let i=0;i<12;i++){const x=6+R()*86,y=8+R()*70;spark(x,y,.5+R()*.8,'#ffffff')}};
// 34 Firnbock – Eisbrecher beim Rammstoß: Kopf gesenkt, Wulsthörner voran, die Eisplatte zerspringt wie Zwieback
D[34]=({c1,c2,c3})=>{gsh(54,32);const dk=sh(c1,-.2),hc=mix(c3,'#a8c8e8',.35),ol=OL(c2),ice='#bfe6fa';
 // Eisplatte, mitten im Zerbersten
 [[2,40,10,34,14,52,6,58],[4,60,13,56,15,72,5,76],[2,78,14,75,16,88,2,88]].forEach((p,i)=>S(pP(tr(p,[-2,0,1][i],[-3,0,2][i],[-.12,.06,-.04][i])),ice,{d:1.4,lw:1.5,ol:'#3a6a90',in:()=>{L([p[0]+2,p[1]+3,p[4]-2,p[5]-3],al('#ffffff',.8),.7);soft(p[0]+4,p[1]+4,5,5,'#ffffff',.5)}}));
 [[20,44,2.4],[23,70,2],[19,28,1.8],[25,84,1.6],[9,26,1.4]].forEach(([x,y,r])=>S(pP(tr([-r,-r*.4,r*.2,-r,r,r*.2,-r*.3,r],x,y,R()*3)),ice,{d:.5,lw:1,ol:'#3a6a90'}));
 // Aufprallstern
 g.save();g.strokeStyle='#ffffff';g.lineWidth=1.3;g.lineCap='round';for(let i=0;i<9;i++){const a=PI*.55+i*.24;g.beginPath();g.moveTo(17+cos(a)*5,56+sin(a)*5);g.lineTo(17+cos(a)*(10+i%2*4),56+sin(a)*(10+i%2*4));g.stroke()}g.restore();
 // ferne Beine: stemmen sich nach hinten
 leg(74,60,84,88,5,2.8,sh(c2,.05),{kx:82,ky:74,hoof:'#3a4a5a'});leg(46,62,40,88,4.4,2.6,sh(c2,.05),{kx:46,ky:76,hoof:'#3a4a5a'});
 // Stummelschwanz
 S(pC([78,48,'k',87,42,84,50,'k',90,50,82,56]),'#ffffff',{d:1,ol});
 // Rumpf: nach vorn abfallend
 S(pC([36,56,46,48,64,44,78,46,85,55,80,64,64,66,48,68,38,66]),c1,{d:3.2,sc:c2,in:()=>{furTex(36,44,86,68,46,c2,.5,3,.4);soft(54,66,16,4,c2,.4);S(pC([52,46,66,43,78,46,74,50,62,48,52,50]),sh(c2,-.05),{lw:0,d:.6,e:0,rim:0})}});
 leg(70,60,78,88,5.8,3,c1,{kx:78,ky:74,hoof:'#4a5a6a',ol});haunch(71,56,7.5,9,c1,{ol:al(ol,.6),in:()=>furTex(63,48,79,64,8,c2,.5)});
 leg(48,62,45,88,5,2.8,c1,{kx:50,ky:76,hoof:'#4a5a6a',ol});
 // Zottelmähne
 S(pC([34,44,44,40,54,46,56,58,50,68,'k',46,76,44,66,'k',38,74,37,64,'k',30,68,30,54]),'#ffffff',{d:2,sc:c2,in:()=>furTex(30,40,56,70,30,c2,.6,4,1.3)});
 // Kopf: tief gesenkt, Stirn voran
 g.save();g.translate(30,50);g.rotate(-.75);g.translate(-28,-38);
 const hn=(sp,w,c)=>{S(pT(sp,[w,w*.92,w*.75,w*.5,.3],40),c,{d:w*.5,e:w*.35,lw:1.6,ol,post:()=>{const t=tube(sp,[w,w*.92,w*.75,w*.5,.3],40);g.strokeStyle=al(ol,.5);g.lineWidth=.6;
  for(let i=1;i<34;i+=2){g.beginPath();g.moveTo(t.L[i][0],t.L[i][1]);g.quadraticCurveTo(t.s[i][0]-(t.s[i+1][1]-t.s[i][1])*1.5,t.s[i][1]+(t.s[i+1][0]-t.s[i][0])*1.5,t.R[i][0],t.R[i][1]);g.stroke()}}})};
 hn([28,30,30,18,40,8,54,6,64,14,66,26],3.8,sh(hc,-.18));
 hn([34,30,38,16,50,6,64,6,74,16,74,30],4.4,hc);
 S(pC([20,32,30,25,38,30,38,40,32,46,26,50,19,48,15,42]),c1,{d:2,sc:c2,in:()=>{furTex(18,26,38,48,12,c2,.5,2.5,.4);S(pC([15,42,19,40,24,44,22,48,17,47]),'#e8eef8',{lw:0,d:.5,e:0,rim:0})}});
 S(pC([18,46,'k',19,58,23,51,'k',25,60,28,48]),'#ffffff',{d:1,lw:1.3,ol,in:()=>furTex(18,46,28,58,6,c2,.5,3,1.5)});
 S(pC([31,28,'k',37,24,36,31]),dk,{d:.6,lw:1.2});
 eye(21.5,35,2.5,{far:1,ic:'#4aa8f0',m:2,sk:c1,pup:'s'});eye(28.5,34.5,2.9,{ic:'#4aa8f0',m:2,sk:c1,pup:'s'});
 L([18.6,31.6,22,31.6,24,33],ol,1.2);L([25.4,31.4,29,30.2,32.4,32.4],ol,1.4);
 nose(15.5,42,1.3,'#3a4a5a');L([16,45,19,46,23,44.5],ol,.8);
 g.restore();
 // Schnaubwolke, Eissplitter-Funkeln
 soft(14,74,6,4,'#ffffff',.6);soft(9,78,4,3,'#ffffff',.5);
 for(let i=0;i<9;i++)spark(4+R()*86,8+R()*40,.5+R()*.7,'#ffffff')};
// 35 Lumi – kleiner Heimleuchter: trägt ein Laternchen am Stab, winkt "komm mit", hinter ihm glimmt der Weg nach Hause
D[35]=({c1,c2,c3})=>{glow(46,64,27,c1,.7);soft(46,87,12,2.6,'#1a1028',.25);const ol=OL(c2);
 // Lichtpfad aus Tupfen führt nach hinten
 [[62,86,3],[71,84,2.5],[79,81,2],[86,77,1.6],[91,72,1.2]].forEach(([x,y,r])=>{soft(x,y,r*2.6,r*1.4,c1,.6);el(g,x,y,r,r*.45,al('#fffbe0',.95))});
 // Strahlenkranz
 for(let i=0;i<12;i++){const a=i/12*TAU;g.save();g.strokeStyle=al(c2,.45);g.lineWidth=.9;g.lineCap='round';g.beginPath();g.moveTo(46+cos(a)*19,64+sin(a)*19);g.lineTo(46+cos(a)*(23+(i%2)*3.4),64+sin(a)*(23+(i%2)*3.4));g.stroke();g.restore()}
 // Sternfühler
 L([50,50,54,43,50,36],ol,1.2);glow(50,34,8,c2,.65);spark(50,34,5.2,'#ffffff');
 // Blattflügelchen
 const lw=(x,y,a,s)=>S(pC(tr([0,0,6,-3,'k',12,-1,7,2],x,y,a,s)),al(c2,.9),{d:.8,lw:1.1,in:()=>L(tr([1,0,10,-1],x,y,a,s),al('#ffffff',.6),.5)});
 lw(58,60,-.9,1.15);lw(59,66,-.2,1);
 // Körper: Lichttropfen
 S(pC([30,64,34,54,46,49,58,54,62,64,58,76,52,82,46,84,40,82,34,76]),al(c1,.93),{d:3,sc:c2,in:()=>{soft(46,70,13,13,'#ffffff',.78);soft(46,72,6,6,'#ffffff',.92);
  g.save();g.strokeStyle=al(c2,.45);g.lineWidth=.6;for(let i=0;i<4;i++){g.beginPath();g.ellipse(46,66,14,4+i*3,0,PI*.05,PI*.95);g.stroke()}g.restore()}});
 S(pC([40,82,46,86,'k',46,90,49,86,52,82]),c2,{d:.6,lw:1.1});
 // winkendes Ärmchen
 S(pT([60,68,67,64,70,57],[2.4,2,1.8]),c1,{d:.6,lw:1.3,ol});S(pE(70.4,55.6,2.4,2.2),c1,{d:.5,lw:1.2,ol});
 g.save();g.strokeStyle=al('#ffffff',.8);g.lineWidth=.8;[[74,52,2.4],[75,56,2]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,-1,.8);g.stroke()});g.restore();
 // Ärmchen mit Laternenstab
 S(pT([32,68,25,66,21,62],[2.4,2,1.8]),c1,{d:.6,lw:1.3,ol});
 L([22,70,18,40,12,36,9,40],'#3a2410',2);L([22,70,18,40,12,36,9,40],'#9a7248',1);
 L([9,40,9,44],'#3a2410',.8);
 glow(9,50,11,'#ffe890',.75);
 S(pP([5.4,44,12.6,44,13.6,46,4.4,46]),'#6a4a2a',{d:.4,lw:1});S(pC([5,46,13,46,14,55,4,55]),al('#fff4b0',.95),{d:.6,e:0,lw:1.1,ol:'#5a3a1a',in:()=>{soft(9,51,4,4,'#ffffff',.9);L([9,46,9,55],al('#5a3a1a',.6),.5)}});S(pP([4,55,14,55,12.6,57,5.4,57]),'#6a4a2a',{d:.4,lw:1});
 // Gesicht: freundlich, zuversichtlich
 eye(40,63,3.9,{far:1,ic:'#d0800a',m:0,sk:c1});eye(50,63,4.4,{ic:'#d0800a',m:0,sk:c1});
 S(pC([41.4,70.4,45.4,71.6,49.4,70.4,48,74,43,74]),'#7a3a10',{d:.2,e:0,lw:.9,rim:0,in:()=>el(g,45.6,74,2,1.1,'#ff9a7a')});
 blush(55,69,2.8);blush(36,69,2.4);
 // Sterne der Nacht
 for(let i=0;i<9;i++)spark(16+R()*70,8+R()*40,.5+R()*.9,R()>.5?'#ffffff':c2)};
// 36 Lumina – stumme Sängerin: Augen geschlossen, Hände am Herzen, ihr Lied schwebt als Lichtringe und Herzen davon
D[36]=({c1,c2,c3})=>{glow(48,48,40,c1,.55);soft(48,87,12,2.6,'#1a1028',.25);const ol=OL(c2);
 const heart=(x,y,z,c,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);glow(0,0,7,c,.5);S(pC([0,5,'k',-7,-1,-6,-6,-2,-6,0,-3,2,-6,6,-6,7,-1]),c,{d:.8,e:0,lw:1.3/z*.6,ol:al(ol,.8),rim:0});hl(-3,-3.4,1.4,1,-.5,.8);g.restore()};
 // Liedwellen: konzentrische Lichtringe vom Herzen aus
 for(let i=0;i<4;i++){g.save();g.strokeStyle=al(i%2?'#ffffff':c3,.6-i*.12);g.lineWidth=1.2-i*.15;g.beginPath();g.arc(46,60,14+i*7,PI*.62,PI*1.42);g.stroke();g.restore()}
 // Flügel aus Licht
 const lw=(p,c,v)=>S(pC(p),al(c,.5),{d:1.2,lw:1.1,ol:al(ol,.75),rim:0,in:()=>{soft(p[0],p[1],22,22,'#ffffff',.55);v.forEach(q=>L(q,al('#ffffff',.7),.45));g.save();g.lineWidth=1.6;g.strokeStyle=al(c3,.7);g.beginPath();crv(p);g.stroke();g.restore()}});
 lw([48,44,40,24,'k',24,10,25,29,40,44],sh(c3,-.1),[[46,42,29,15],[44,42,28,29]]);
 lw([52,44,58,20,'k',76,4,78,25,62,42],c3,[[54,42,73,10],[56,42,76,23]]);lw([54,50,71,46,'k',91,43,82,59,62,56],c3,[[56,50,86,48],[56,52,79,57]]);
 // Lichtschleier-Kleid, weht
 S(pC([40,58,50,56,58,62,65,72,'k',73,85,65,80,'k',61,90,55,80,'k',48,88,46,76,'k',36,82,40,70]),al(c1,.9),{d:2,sc:c2,ol,in:()=>{const q=g.createLinearGradient(0,56,0,88);q.addColorStop(0,al('#ffffff',.5));q.addColorStop(1,al(c3,.6));g.fillStyle=q;g.fillRect(30,50,44,42);for(let i=0;i<5;i++)L([45+i*3,60,47+i*4,72,45+i*5.4,86],al('#ffffff',.55),.5);
  [[48,76],[56,72],[60,82],[44,84]].forEach(([x,y])=>spark(x,y,1.1,'#ffffff'))}});
 // Kopf, leicht zurückgeneigt
 g.save();g.translate(47,47);g.rotate(-.12);g.translate(-47,-47);
 S(pC([36,48,40,38,50,35,58,41,59,52,51,60,41,59]),c1,{d:2.5,sc:c2,ol,in:()=>soft(46,46,8,8,'#ffffff',.7)});
 S(pC([38,40,'k',44,33,50,34,'k',56,30,58,38,52,38,44,39]),c2,{d:.8,lw:1.1,ol});
 L([44,35,40,26,33,20],ol,.9);glow(32,19,6,c3,.6);spark(32,19,3.8,'#ffffff');L([52,34,57,24,63,20],ol,.9);glow(64,19,5,c3,.5);spark(64,19,3.2,'#ffffff');
 // geschlossene Augen mit Wimpern, singender Mund
 L([38.4,47,41,48.6,43.8,47],ol,1.3);L([46.2,46.6,49.4,48.4,52.6,46.4],ol,1.5);
 [[38.4,47,37.2,45.6],[52.6,46.4,54,45]].forEach(p=>L(p,ol,.7));
 S(pE(44.6,54,2,2.4),'#7a2a4a',{d:0,e:0,lw:.7,rim:0,in:()=>el(g,44.6,55.4,1.3,1,'#ff9ab8')});blush(53,52,2.6);blush(37.6,52.4,2);
 g.restore();
 // Hände liegen auf dem leuchtenden Herzen
 heart(47,63.6,.62,'#ff8ab0');
 S(pT([41,59,39,63,43.6,65],[1.8,1.5,1.5]),c1,{d:.5,lw:1,ol});S(pT([55,59,56,63.4,51,65.4],[1.8,1.5,1.5]),c1,{d:.5,lw:1,ol});
 // das Lied als schwebende Herzen
 heart(24,48,.5,c3,-.3);heart(15,38,.38,'#ffffff',.2);heart(20,66,.34,c3,.3);heart(9,54,.28,'#ffffff',-.2);
 for(let i=0;i<10;i++)spark(12+R()*72,6+R()*76,.5+R()*.9,R()>.5?'#ffffff':c3)};
// 37 Auroriel – Morgenrotvogel: steigt vor der aufgehenden Sonne, die Schweifbänder malen das Morgenrot wie Pinselstriche an den Himmel
D[37]=({c1,c2,c3})=>{const ol=OL(c2);
 // aufgehende Sonne und gemaltes Morgenrot
 glow(20,76,36,'#ffd27a',.6);soft(20,78,15,15,'#fff4c0',.95);soft(20,78,9,9,'#ffffff',.9);g.save();g.strokeStyle=al('#fff4c0',.6);g.lineWidth=1;g.lineCap='round';for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(20+cos(a)*17,78+sin(a)*17);g.lineTo(20+cos(a)*(22+i%2*4),78+sin(a)*(22+i%2*4));g.stroke()}g.restore();
 [['#ff9ac0',0],['#ffc27a',1],['#fff0a0',2],['#c8a0ff',3]].forEach(([c,i])=>{g.save();g.strokeStyle=al(c,.85);g.lineWidth=5-i*.5;g.lineCap='round';g.beginPath();g.moveTo(64+i*2,62+i*5);g.bezierCurveTo(84,66+i*6,96,46+i*7,100,22+i*9);g.stroke();g.strokeStyle=al('#ffffff',.5);g.lineWidth=.6;g.beginPath();g.moveTo(66+i*2,61+i*5);g.bezierCurveTo(84,64+i*6,95,46+i*7,99,24+i*9);g.stroke();g.restore()});
 glow(48,40,42,c3,.3);soft(50,88,14,3,'#1a1028',.25);
 const rib=(p,w)=>{S(pT(p,[w,w*1.2,w*.95,w*.2]),c1,{d:1.2,lw:1.2,ol,in:()=>{const t=tube(p,[w,w*1.2,w*.95,w*.2],20);const q=g.createLinearGradient(p[0],p[1],p[p.length-2],p[p.length-1]);q.addColorStop(0,al(c2,.3));q.addColorStop(1,al(c3,.95));g.fillStyle=q;g.fillRect(0,0,110,110);L(t.s.flat(),al('#ffffff',.6),.45)}});
  const e=p.slice(-2);spark(e[0],e[1],1.8,'#ffffff')};
 rib([60,58,70,72,84,74,94,88],2.5);rib([62,56,78,62,88,54,96,60],2.2);rib([58,60,60,76,70,86,72,96],2);rib([61,57,74,68,90,66,98,74],1.6);
 // ferner Flügel
 fwing(46,40,-2.2,19,30,sh(c1,-.1),sh(c3,-.12),9,{side:-1,fan:1.2,tilt:.1,ol});
 // Schwanenhals, zum Himmel gereckt
 S(pT([46,46,39,36,37,24],[6.5,5,4.2]),c1,{d:1.6,ol,in:()=>furTex(30,20,48,48,12,c2,.45,2,-1.3)});
 // Leib mit Morgenrot-Verlauf
 S(pC([32,50,38,41,50,38,62,44,68,54,60,62,48,64,38,60]),c1,{d:3,ol,in:()=>{const q=g.createLinearGradient(0,40,0,66);q.addColorStop(0,al(c1,0));q.addColorStop(1,al(c3,.65));g.fillStyle=q;g.fillRect(28,36,44,32);for(let i=0;i<16;i++){const x=34+R()*20,y=48+R()*14;L([x,y,x+1.2,y+.9,x+2.4,y],al(c2,.6),.55)}}});
 // Füße angezogen
 [[42,62],[50,63]].forEach(([x,y])=>{S(pT([x,y,x-2,y+4],[1.4,1.1]),'#c88a4a',{d:.3,lw:1});for(let j=0;j<3;j++)claw(x-3.4+j*1.5,y+5,1.2,1.5,'#8a5a30')});
 // naher Flügel, weit erhoben
 fwing(54,44,-1.05,25,33,c1,c3,10,{side:1,fan:1.55,tilt:.05,ol,cc:mix(c1,c2,.35)});
 // Kopf: Blick nach oben, Strahlenkrone
 g.save();g.translate(35,19);g.rotate(.3);g.translate(-32,-26);
 birdHead(32,26,7.8,c1,{bc:c2,ic:'#d8407a',m:1,ol,bl:.8,er:.22,back:()=>{for(let i=0;i<6;i++){const p=[35,21,40+i*1.2,14-i*.6,45+i*2,9+i*1.6,50+i*2.4,9+i*3];S(pT(p,[1.5,1.3,1,.3]),i%2?c3:c2,{d:.4,lw:.9,ol});spark(p[6],p[7],1.3,'#ffffff')}}});
 blush(33,29.4,2);
 g.restore();
 // Lichtfunken und gemalte Tupfen
 for(let i=0;i<14;i++)spark(8+R()*84,2+R()*70,.5+R()*1.1,R()>.5?'#ffffff':c3)};
// 38 Dornigel – schüchterner Beerensammler: steht auf den Hinterbeinen, schnuppert, Erdbeere und Blätter aufgespießt, Beere in den Pfoten
D[38]=({c1,c2,c3})=>{gsh(52,24);const cr='#f4e8c8',ol=OL(c1),fu=sh(c1,-.35);
 const berry=(x,y,r,a=0)=>{g.save();g.translate(x,y);g.rotate(a);S(pC([-r,-r*.5,0,-r*.95,r,-r*.5,r*.7,r*.5,0,r*1.2,-r*.7,r*.5]),c3,{d:r*.35,e:r*.25,lw:1.1});for(let i=0;i<5;i++)el(g,-r*.5+((i*37)%10)/10*r,-r*.2+((i*53)%10)/10*r*.9,r*.09,r*.12,'#fff0b0');[-1,0,1].forEach(k=>leafS(0,-r*.8,r*.9,r*.34,-PI/2+k*.8,'#4a8a3a',{lw:.6}));hl(-r*.35,-r*.2,r*.22,r*.14);g.restore()};
 // Hinterpfoten
 S(pE(48,86,5,2.6),sh(c1,-.3),{d:.8,lw:1.3});S(pE(63,86,5.4,2.7),sh(c1,-.3),{d:.8,lw:1.3});
 // Stachelkleid
 quills(58,66,18,18,PI*1.05,PI*2.3,15,14,c2,{lv:.4,w:2.6,tip:'#c8e890'});
 quills(58,66,15,15,PI*1.12,PI*2.2,12,11,sh(c2,.15),{lv:.3,w:2.3,tip:'#d8f0a0'});
 // Beute auf den Stacheln
 berry(66,46,5.2,.3);leafS(54,48,8,3,-2.2,'#e8a83a',{lw:.9});leafS(74,58,7,2.6,-.3,'#d8683a',{lw:.9});
 [[60,52],[72,66]].forEach(([x,y])=>{S(pE(x,y,2.2,2.2),'#7a3ab8',{d:.7,lw:.9});hl(x-.7,y-.7,.6,.5)});
 // Körper aufrecht
 S(pC([38,66,42,54,52,50,64,54,71,66,70,80,60,87,46,87,38,80]),c1,{d:3,in:()=>{furTex(40,52,72,86,26,fu,.4,2.5,.9);S(pC([37,66,43,60,50,64,53,76,49,86,41,84,37,76]),cr,{lw:0,d:1,e:0,rim:0})}});
 // Kopf: Schnauze schnuppernd nach oben
 g.save();g.translate(36,56);g.rotate(.28);g.translate(-36,-56);
 S(pC([19,58,'k',16,55,25,50,35,47,45,51,47,60,41,66,30,66]),c1,{d:2,in:()=>{furTex(30,48,47,64,8,fu,.4,2.5,.5);S(pC([17,57,25,52,34,54,37,62,30,66,22,62]),cr,{lw:0,d:.8,e:0,rim:0})}});
 S(pE(43,50,3.4,3.2),sh(c1,-.15),{d:.8,lw:1.2,in:()=>el(g,43,50.4,1.8,1.7,'#e8a898')});
 nose(17.6,55.6,1.7,'#e05a6a');
 eye(28,56,3,{far:1,ic:'#4a2a1a',m:0,sk:c1});eye(36.4,55.4,3.5,{ic:'#4a2a1a',m:0,sk:c1});
 L([25,52,28,50.6,30.6,51.6],ol,.8);L([33.6,51,37,49.6,40.4,51.4],ol,.9);
 L([21,60.6,24.6,62,28.4,61],ol,.8);blush(38.6,61,2.6);
 g.restore();
 // Schnupperlinien
 g.save();g.strokeStyle=al('#ffffff',.75);g.lineWidth=.8;g.lineCap='round';[[14,44,3],[10,40,2.4],[16,38,2]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,PI*.9,PI*1.9);g.stroke()});g.restore();
 // Pfötchen halten eine Beere
 berry(37,74,4.4,-.2);
 S(pE(32.6,74.6,2.6,2.1,.4),cr,{d:.6,lw:1.1,ol});S(pE(41.6,75.6,2.8,2.2,-.3),cr,{d:.6,lw:1.1,ol})};
// 39 Stachelord – Dornenkeiler vor dem Sturmlauf: scharrt, schnaubt Dampf, Kriegsbemalung, Narbe, Hauer wie Säbel
D[39]=({c1,c2,c3})=>{gsh(52,38);const dk=sh(c1,-.3),st=sh(c2,.25),ol=OL(c1),fu=sh(c1,-.35);
 // aufgewühlte Erde, fliegende Brocken
 [[30,86,5],[22,84,4]].forEach(([x,y,r])=>soft(x,y,r*1.8,r*1.2,'#c8b08a',.6));
 [[44,82,1.8],[50,78,1.4],[40,76,1.2],[54,84,1.6]].forEach(([x,y,r])=>S(pP(tr([-r,-r*.4,r*.3,-r,r,r*.3,-r*.2,r],x,y,R()*3)),'#7a5a3a',{d:.4,lw:.9}));
 // ferne Beine
 hleg(74,66,6,dk,{hoof:'#3a2a20'});leg(38,68,31,80,5.4,3,dk,{kx:30,ky:72,hoof:'#3a2a20'});
 // Felsstacheln
 quills(58,60,28,23,PI*1.0,PI*2.14,15,24,st,{lv:.35,w:3.6,lw:1.5,sweep:.45});
 quills(58,60,24,19,PI*1.08,PI*2.06,12,16,sh(st,.15),{lv:.3,w:3.1,lw:1.4,sweep:.4});
 // Rumpf: Schulter tief, Buckel hoch
 S(pC([22,62,32,50,52,43,73,45,86,55,86,70,74,76,52,76,32,75,24,70]),c1,{d:4,in:()=>{furTex(26,44,86,76,50,fu,.4,3,.4);soft(52,74,16,4,'#e8f0c0',.3);
  [[44,50,46,60,43,68],[52,48,54,58,51,66],[60,48,62,58,59,66]].forEach(p=>L(p,al('#f4f0d8',.75),1.6))}});
 // Blüten im Stachelwald
 [[52,43],[66,45],[42,47],[76,49]].forEach(([x,y])=>{for(let i=0;i<5;i++){const a=i/5*TAU;S(pE(x+cos(a)*1.7,y+sin(a)*1.7,1.7,1.2,a),c3,{d:.3,e:0,lw:.5,rim:0})}el(g,x,y,.9,.9,'#ffe27a');leafS(x+2,y+1,4,1.4,.4,'#3a7a3a',{lw:.6})});
 // nahe Beine: Vorderhuf scharrt
 hleg(70,68,6.6,c1,{hoof:'#4a3a2a'});haunch(72,64,9,10,c1,{in:()=>furTex(64,56,82,72,10,fu,.4)});
 leg(40,68,38,88,6.2,3.4,c1,{kx:43,ky:78,hoof:'#4a3a2a'});
 // Kopf: gesenkt, Blick von unten
 g.save();g.translate(24,58);g.rotate(-.22);g.translate(-24,-58);
 S(pC([6,60,10,49,23,42,36,46,41,58,35,69,20,72,9,68]),c1,{d:2.6,in:()=>{furTex(10,44,39,68,14,fu,.4);S(pC([4,62,9,57,18,59,20,68,9,69]),'#d8c8a8',{lw:0,d:.8,e:0,rim:0});
  L([19,45,21,52,18,58],al('#f4f0d8',.8),1.6);L([26,44,28,50],al('#f4f0d8',.8),1.4)}});
 L([29,54,34,60],'#e8a0a0',1);[[30,56,32,54.6],[31.6,58,33.6,56.6]].forEach(p=>L(p,'#e8a0a0',.7));
 S(pE(7,63,4,4.4),'#c8a888',{d:1.2,lw:1.4,in:()=>{el(g,5.8,62,.9,1.2,'#3a2018');el(g,8.6,62.6,.9,1.2,'#3a2018')}});
 horn([16,68,9,64,3,54,4,46],2.5,'#f4ecd8',{rs:3});horn([23,68,19,59,19,49,23,42],2.8,'#fff8e8',{rs:3});
 S(pC([29,44,'k',31,34,38,44]),dk,{d:.6,lw:1.2});S(pC([22,43,'k',22,35,28,41]),sh(dk,-.1),{d:.5,lw:1.1});
 eye(17,52,2.6,{far:1,ic:'#c03030',m:2,sk:c1});eye(26,51.4,3.1,{ic:'#c03030',m:2,sk:c1});
 L([13,48.6,17.6,48.6,20,50.4],ol,1.5);L([21.6,48.4,26.6,47,30.6,50],ol,1.7);
 L([8,69.6,15,70.4,22,68.4],ol,.9);
 g.restore();
 // Schnaubdampf
 [[2,70,3],[-1,64,3.6],[2,76,2.6]].forEach(([x,y,r],i)=>soft(x+2,y,r*1.8,r*1.4,'#f4ecf0',.65-i*.1));
 g.save();g.strokeStyle=al('#ffffff',.7);g.lineWidth=1;g.lineCap='round';[[90,60,96,59],[91,66,97,66],[90,72,96,73]].forEach(([a,b,c,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()});g.restore()};
// 40 Zischel – Angstschlängchen: eng zusammengerollt, versteckt sich hinter der eigenen Schwanzspitze, riesige Schreckaugen, zittert und zischt
D[40]=({c1,c2,c3})=>{gsh(52,26);const bc=mix(c1,'#fff6d8',.55),ol=OL(c1);
 const band=(t,n)=>{for(let i=3;i<n;i+=4){const a=t.L[i],b=t.s[i];S(pC([a[0],a[1],(a[0]+b[0])/2+(t.R[i][0]-b[0])*.2,(a[1]+b[1])/2+(t.R[i][1]-b[1])*.2,t.L[min(n,i+2)][0],t.L[min(n,i+2)][1]]),c2,{lw:0,d:0,e:0,rim:0})}};
 // Zitterlinien
 g.save();g.strokeStyle=al('#ffffff',.75);g.lineWidth=1;g.lineCap='round';[[20,60,17,64,20,68],[16,72,13,76,16,80],[84,58,87,62,84,66],[88,70,91,74,88,78]].forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(p[4],p[5]);g.stroke()});g.restore();
 // untere Windung
 const s1=[28,80,40,87,58,88,74,84,78,76,70,70],w1=[5.6,6,6.2,6,5.6,5.2];
 S(pT(s1,w1,30),c1,{d:2.6,in:()=>{const t=tube(s1,w1,30);g.save();g.translate(1.4,1.8);F(pT(s1,w1.map(v=>v*.55),30),bc);g.restore();band(t,30);scales(20,60,96,96,2.4,ol,.25)}});
 // obere Windung + Hals
 const s2=[72,72,58,66,42,68,30,74,28,80],w2=[5.2,5.4,5.4,5.4,5.6];
 S(pT(s2,w2,30),c1,{d:2.6,in:()=>{const t=tube(s2,w2,30);g.save();g.translate(1.4,1.8);F(pT(s2,w2.map(v=>v*.55),30),bc);g.restore();band(t,30);scales(20,60,96,96,2.4,ol,.25)}});
 const s3=[60,68,56,58,50,50,46,46],w3=[5,4.8,4.6,4.6];
 S(pT(s3,w3,20),c1,{d:2.2,in:()=>{const t=tube(s3,w3,20);band(t,20);scales(40,40,70,72,2.4,ol,.25)}});
 // Kopf: geduckt, Augen riesig
 S(pC([28,46,32,38,42,35,52,38,55,46,50,53,38,54,30,52]),c1,{d:2,in:()=>{S(pC([28,48,36,50,48,50,52,52,40,55,30,53]),bc,{lw:0,d:.6,e:0,rim:0});S(pC([40,36,'k',44,35,48,37,44,39]),c2,{lw:0,d:0,e:0,rim:0})}});
 eye(35.4,44,4.4,{far:1,ic:c3,m:0,sk:c1,pc:'#1a2a10',ir:.6});eye(46,44,5,{ic:c3,m:0,sk:c1,pc:'#1a2a10',ir:.6});
 L([31,38.4,35,39.6,38.6,38.6],ol,.9);L([42.6,38.6,46.4,39.4,50.4,38],ol,1);
 // Zitter-Maul mit Zünglein
 L([32,50.6,33.6,49.6,35.2,50.8,36.8,49.6,38.4,50.8,40,49.6,41.6,50.6],ol,.9);
 L([31,51,26,53,22,51.6],'#e04a6a',.9);L([26,53,22.6,55.4],'#e04a6a',.9);
 // Schwanzspitze als Schutzschild vor dem Gesicht
 const s4=[30,76,22,70,21,58,27,48],w4=[4.4,3.4,2.4,1.2];
 S(pT(s4,w4,20),c1,{d:1.6,in:()=>{const t=tube(s4,w4,20);band(t,20)}});
 // Schweißtropfen
 [[54,34,1.3],[58,40,1.1],[25,38,1]].forEach(([x,y,r])=>S(pC([x,y-r*2,'k',x+r,y,x,y+r,x-r,y]),'#bfe8ff',{d:0,e:0,lw:.6,ol:'#4a7aa0',rim:0}));
 // Zischlaut
 g.save();g.fillStyle=al('#ffffff',.92);g.strokeStyle=al(ol,.75);g.lineWidth=.9;[['s',17,50,7],['s',12,46,5.6],['s',8,43,4.4],['!',60,32,7]].forEach(([t,x,y,z])=>{g.font='bold italic '+z+'px sans-serif';g.strokeText(t,x,y);g.fillText(t,x,y)});g.restore()};
// 41 Vipernox – Kobra der Nacht: hoch aufgerichtet vor der Mondsichel, Haube mit leuchtendem Mondauge, Gift tropft, Sternenrassel
D[41]=({c1,c2,c3})=>{glow(48,38,44,c2,.38);gsh(52,34);const bl=mix(c1,'#e8d8ff',.45),ol=OL(c1);
 // Mondsichel und Sterne
 g.save();g.shadowColor='#fff8c8';g.shadowBlur=8;g.fillStyle='#fff8d8';g.beginPath();g.arc(78,16,11,0,TAU);g.fill();g.restore();g.save();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(73,13,10,0,TAU);g.fill();g.restore();
 for(let i=0;i<8;i++)spark(6+R()*84,2+R()*30,.5+R()*.8,'#fff8d8');
 // Nachtnebel
 for(let i=0;i<5;i++)soft(22+i*14,83,11,4,c2,.38);
 const sp=[88,78,76,86,56,87,38,83,34,74,46,70,58,64,57,50,51,38,47,28],w=[1.4,5,7,7.6,7.6,7.6,7,6.5,6,5.5];
 const t=tube(sp,w,44);
 for(let i=6;i<30;i+=5){const a=t.L[i],b=t.s[i],nx=a[0]-b[0],ny=a[1]-b[1],l=hypot(nx,ny);S(pC([a[0]-ny/l*2,a[1]+nx/l*2,'k',a[0]+nx/l*5.5,a[1]+ny/l*5.5,a[0]+ny/l*2,a[1]-nx/l*2]),c2,{d:.6,lw:1.2})}
 // Haube: weit gespreizt, gezackter Rand
 S(pC([47,16,61,18,72,28,76,44,'k',72,46,68,54,'k',62,54,56,60,'k',50,56,42,58,'k',36,52,30,50,26,36,34,22]),c1,{d:3,in:()=>{S(pC([40,28,52,25,64,34,65,48,56,54,44,52,35,44]),mix(c1,c2,.5),{lw:0,d:1,e:0,rim:0});
  g.save();g.shadowColor=c3;g.shadowBlur=5;g.strokeStyle=c3;g.fillStyle=c3;
  // Mondauge auf der Haube
  g.lineWidth=1.3;g.beginPath();g.moveTo(40,42);g.quadraticCurveTo(51,32,62,42);g.quadraticCurveTo(51,52,40,42);g.stroke();el(g,51,42,3.4,3.4,0,c3);el(g,51,42,1.5,3,c3);
  [[34,38],[68,38],[38,50],[64,50]].forEach(([x,y])=>el(g,x,y,.9,.9,c3));g.restore();scales(26,16,76,60,3,ol,.25)}});
 serpBody(sp,w,c1,bl,{ss:2.8,pat:t=>{for(let i=4;i<44;i+=6){const p=t.L[i],q=t.s[i];el(g,(p[0]+q[0])/2,(p[1]+q[1])/2,1.9,1.2,al(c3,.85))}}});
 // Sternenrassel
 [[89,76,2.4],[92,72,2],[94,68.4,1.6]].forEach(([x,y,r])=>S(pE(x,y,r,r*.9),c3,{d:.5,lw:1}));spark(95,65,2,'#ffffff');
 // Kopf: Fänge, Gifttropfen
 serpHead(42,24,8,c1,{jc:mix(c3,c1,.5),ic:c3,m:2,open:1,eg:c3,top:()=>{L([27,28.6,22,31,18,28.6],'#c83a5a',.9);L([22,31,18.6,33.6],'#c83a5a',.9)}});
 [[32.4,31.6],[36.6,32.4]].forEach(([x,y],i)=>{L([x,y,x,y+3+i],al(c3,.8),.7);S(pC([x,y+3+i,'k',x+1.2,y+6+i,x,y+7.4+i,x-1.2,y+6+i]),c3,{d:0,e:0,lw:.6,rim:0});soft(x,y+6+i,2.6,2.6,c3,.4)});
 // Hypnoseringe
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al(c3,.45-i*.12);g.lineWidth=.9;g.beginPath();g.arc(30,24,10+i*5,PI*.7,PI*1.35);g.stroke();g.restore()}
 for(let i=0;i<6;i++)el(g,14+R()*66,36+R()*44,.5+R()*.7,.5+R()*.7,al(c3,.6))};
// Umriss einer Kreisvereinigung (für Wolken)
function unionP(cs,cx,cy,n){const p=[];for(let i=0;i<n;i++){const a=i/n*TAU,dx=cos(a),dy=sin(a);let best=0;cs.forEach(([x,y,r])=>{const ox=cx-x,oy=cy-y,b=ox*dx+oy*dy,c=ox*ox+oy*oy-r*r,D=b*b-c;if(D>=0){const t=-b+Math.sqrt(D);if(t>best)best=t}});p.push(cx+dx*best,cy+dy*best)}return p}
// Wolkenform
function cloudP(x,y,w,h,n){const p=[];for(let i=0;i<n;i++){const a=PI-i/(n-1)*PI,r=1+(i%2)*.0;p.push(x+cos(a)*w,y-sin(a)*h*1.0-(i%2?h*.1:0))}return p}
// 42 Wolkuu – das Heulwölkchen: dicke Kullertränen, zitternde Unterlippe, schnäuzt ins Taschentuch; darunter freut sich ein Blümchen über den Regen
D[42]=({c1,c2,c3})=>{soft(48,88,18,3,'#1a1028',.25);const ol=OL(c2);
 // Blümchen, das gegossen wird
 L([52,88,52,80,50,76],'#2f7a36',1.6);L([52,88,52,80,50,76],'#6ac05a',.8);leafS(52,84,5,2,-.5,'#6ac05a',{lw:.8});leafS(52,82,4.4,1.8,-2.6,'#58b048',{lw:.8});
 for(let i=0;i<5;i++){const a=i/5*TAU;S(pE(50+cos(a)*2.6,75+sin(a)*2.6,2.2,1.6,a),'#ff9ac0',{d:.4,e:0,lw:.7,rim:0})}el(g,50,75,1.5,1.5,'#ffe066');
 g.save();g.strokeStyle=al('#ffffff',.8);g.lineWidth=.7;[[58,74,61,72],[59,78,62.6,78]].forEach(([a,b,c,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()});g.restore();
 // Regen
 for(let i=0;i<8;i++){const x=28+i*5.6,y=68+((i*7)%4)*4;S(pC([x,y-2.8,'k',x+1.5,y+.6,x,y+1.8,x-1.5,y+.6]),c3,{d:.5,e:0,lw:.8,rim:0});hl(x-.5,y,.35,.7)}
 [[30,87],[40,88],[66,87]].forEach(([x,y])=>{g.save();g.strokeStyle=al('#ffffff',.6);g.lineWidth=.6;g.beginPath();g.ellipse(x,y,3,.8,0,0,TAU);g.stroke();g.restore()});
 // Wolkenkörper
 const puffs=[[28,52,8.5],[39,41,10],[52,37,11],[65,43,9.5],[72,53,7.5],[48,54,13],[35,57,8.5],[62,57,9.5]];
 S(pC(unionP(puffs,48,50,40)),c1,{d:3,sc:c2,in:()=>{puffs.slice(0,5).forEach(([x,y,r])=>soft(x-r*.3,y-r*.4,r*.7,r*.5,'#ffffff',.85));
  for(let i=0;i<5;i++){g.save();g.strokeStyle=al(c2,.55);g.lineWidth=.7;g.beginPath();g.arc(30+i*10,61,4.5,PI*1.1,PI*1.9);g.stroke();g.restore()}soft(50,62,18,5,sh(c2,-.2),.35)}});
 // Gesicht: verheult
 eye(40,49,4.2,{far:1,ic:c3,m:0,sk:c1,lid:[-.4,-.95],ly:.2});eye(51.6,49,4.7,{ic:c3,m:0,sk:c1,lid:[-.95,-.4],ly:.2});
 L([35,43.6,38.6,42,42.6,43.8],ol,1);L([49,43.8,53,42,57,43.6],ol,1.1);
 soft(40,52.6,3,1.4,'#bfe0ff',.8);soft(51.6,52.8,3.4,1.5,'#bfe0ff',.8);
 // Tränenbäche
 [[36.6,53,35.6,60],[55.6,53.4,56.6,61]].forEach(([x,y,x2,y2])=>{L([x,y,(x+x2)/2-.6,(y+y2)/2,x2,y2],al('#bfe0ff',.95),1.6);L([x,y,(x+x2)/2-.6,(y+y2)/2,x2,y2],'#ffffff',.5);S(pC([x2,y2-1,'k',x2+1.7,y2+2.4,x2,y2+3.8,x2-1.7,y2+2.4]),'#bfe0ff',{d:0,e:0,lw:.6,ol:'#4a7ab0',rim:0})});
 // zitternde Unterlippe
 S(pC([43,57,44.6,56,46.2,57.2,47.8,56,49.4,57,48.6,60.4,44,60.4]),'#4a4a7a',{d:.2,e:0,lw:.8,rim:0,in:()=>el(g,46.2,60.6,2,1,'#ff9ab0')});
 blush(58.6,54.6,2.8);blush(34.6,54.6,2.4);
 // Ärmchen mit Taschentuch
 S(pT([70,56,78,54,81,48],[3,2.4,2]),c1,{d:.8,lw:1.4,sc:c2,ol});
 S(pC([78,40,86,42,'k',89,48,85,50,'k',84,55,80,51,'k',75,52,76,46]),'#fffdf4',{d:.8,lw:1.1,ol:'#8a8aa8',in:()=>{L([79,43,85,45],al('#ff9ac0',.8),.6);L([78,46,84,48.4],al('#ff9ac0',.8),.6)}});
 S(pT([24,56,17,60,15,66],[3,2.4,2]),sh(c1,-.06),{d:.8,lw:1.4,sc:c2,ol});
 // Schluchzer
 g.save();g.strokeStyle=al('#ffffff',.7);g.lineWidth=.9;g.lineCap='round';[[20,40,14,37,11,41,15,44],[80,32,86,30,88,34]].forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()});g.restore()};
// 43 Zyklonar – Wirbelsturm mit Stinklaune: Arme verschränkt, Schmollmund, Zornader; Dachziegel, Schirm und Gummiente kreisen hilflos mit
D[43]=({c1,c2,c3})=>{glow(48,40,42,c3,.22);soft(48,87,12,3,'#1a1028',.35);const ol=OL(c2),lt=mix(c2,'#ffffff',.5);
 // Staubring am Boden
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al('#ffffff',.6-i*.15);g.lineWidth=1.1;g.beginPath();g.ellipse(48,86,10+i*6,2+i*.9,0,PI*(.1+i*.2),PI*(1.5+i*.15));g.stroke();g.restore()}
 // Treibgut hinten
 S(pP(tr([-4,-2.4,4,-2.4,4,2.4,-4,2.4],80,30,.5)),'#c8603a',{d:.8,lw:1.1,in:()=>L(tr([-4,0,4,0],80,30,.5),al('#5a2010',.6),.5)});
 g.save();g.translate(14,34);g.rotate(-.7);S(pC([-7,0,'k',-5,-6,0,-7.4,5,-6,7,0,'k',3.6,-1.4,0,0,'k',-3.6,-1.4]),'#e85a8a',{d:1,lw:1.1});L([0,0,0,8,2,9.4],'#3a2a30',1);g.restore();
 // Trichter
 const f=[18,22,29,11,48,7,69,11,80,22,73,35,61,45,59,57,55,67,50,77,'k',47,87,44,77,40,65,34,53,26,41];
 S(pC(f),c1,{d:4,sc:c2,in:()=>{for(let i=0;i<10;i++){const y=13+i*7.6,w=31-i*3.2;g.save();g.strokeStyle=al(i%2?'#ffffff':c2,.7);g.lineWidth=i%2?1:1.7;g.beginPath();g.ellipse(50-i*.4,y,w,3.8-i*.25,-.1,PI*.05,PI*.95);g.stroke();g.restore()}soft(36,20,14,8,'#ffffff',.6)}});
 // Sturmhörner
 horn([29,15,22,8,20,-2],2.2,lt,{rs:3});horn([61,13,68,5,73,-3],2.4,mix(c2,'#ffffff',.6),{rs:3});
 // verschränkte Windarme
 S(pT([27,42,36,50,52,49,62,43],[4,4.4,4,3.4]),sh(c1,-.06),{d:1.2,lw:1.6,sc:c2,ol});S(pE(63.4,42.4,4,3.4,-.5),sh(c1,-.06),{d:1,lw:1.5,sc:c2,ol});
 S(pT([68,40,58,49,42,47,33,41],[4,4.4,4,3.4]),c1,{d:1.2,lw:1.6,sc:c2,ol});S(pE(31.6,40.6,4.2,3.6,.5),c1,{d:1,lw:1.5,sc:c2,ol});
 // Gesicht: finster, Schmollmund
 eye(38,24,3.9,{far:1,ic:'#3a5ab8',sk:c1,lid:[-.75,.05],ly:.15});eye(50,23.6,4.4,{ic:'#3a5ab8',sk:c1,lid:[.05,-.75],ly:.15});
 L([32.6,17.6,38,19,42.6,21.6],ol,1.9);L([45.6,21.4,50.4,18.6,56.4,17.2],ol,2.1);
 S(pC([40,33,44,30.6,48.6,33,46.6,34.6,42,34.6]),sh(c2,-.25),{d:.3,e:0,lw:1,rim:0});blush(57,29,2.6);
 // Zornader
 g.save();g.strokeStyle='#e84a5a';g.lineWidth=1.3;g.lineCap='round';[[62,16,64.4,18],[66.4,16,64.4,18],[62,22,64.4,20],[66.4,22,64.4,20]].forEach(([a,b,c,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo((a+c)/2+(a<64?-.8:.8),(b+d)/2);g.stroke()});g.restore();
 // Treibgut vorn: Gummiente, Blätter, Splitter
 g.save();g.translate(78,58);g.rotate(.4);S(pE(0,0,4.4,3.2),'#ffd23a',{d:.9,lw:1.1});S(pE(-3.4,-3.4,2.6,2.4),'#ffd23a',{d:.6,lw:1.1});S(pC([-5.6,-3.6,'k',-8.4,-3,-5.6,-2.2]),'#ff8a3a',{d:0,e:0,lw:.7});el(g,-3.8,-4,.5,.5,'#1a1226');g.restore();
 leafS(16,62,6,2.4,.8,'#7ac85a',{lw:.9});leafS(70,74,5,2,2.4,'#e8a83a',{lw:.9});
 for(let i=0;i<4;i++)crys(14+R()*70,46+R()*36,4+R()*3,1.3+R()*.6,R()*6,lt);
 for(let i=0;i<4;i++)L([10+i*3,44+i*10,2+i*3,46+i*10],al('#ffffff',.6),.8);
 for(let i=0;i<6;i++)el(g,18+R()*60,30+R()*50,.6,.6,'#ffffff')};
// 44 Erzling – Metallknabberer: nagt an einem Schraubenschlüssel, Erzkristalle im Rücken, Funkenfühler, brummt wie ein Trafo
D[44]=({c1,c2,c3})=>{gsh(52,24);const ol=OL(c1),ms='#b8c0c8',msd='#5a6068';
 // Schrott am Boden: Mutter, Schraube, Zahnrad
 g.save();g.translate(80,85);const hx=[];for(let i=0;i<6;i++)hx.push(cos(i*PI/3)*3.2,sin(i*PI/3)*2);S(pP(hx),ms,{d:.6,lw:1,ol:msd});el(g,0,0,1.3,.8,'#3a4048');g.restore();
 g.save();g.translate(14,85);const gr=[];for(let i=0;i<16;i++){const r=i%2?3.6:2.6;gr.push(cos(i*PI/8)*r,sin(i*PI/8)*r*.6)}S(pP(gr),ms,{d:.6,lw:1,ol:msd});el(g,0,0,1.1,.7,'#3a4048');g.restore();
 L([86,78,90,72],msd,2);L([86,78,90,72],ms,1);el(g,90.4,71.4,1.6,1.2,ms,msd);
 // Brummwellen
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al(c3,.6-i*.15);g.lineWidth=1;g.beginPath();g.arc(52,66,24+i*5,-1.0,-.35);g.stroke();g.beginPath();g.arc(52,66,24+i*5,PI+.35,PI+1.0);g.stroke();g.restore()}
 // Beinchen
 for(let i=0;i<3;i++){L([44+i*8,78,40+i*8,84,37+i*8,87.4],ol,1.9);L([48+i*8,78,50+i*8,84,53+i*8,87.4],ol,1.9)}
 // Erzkristalle auf dem Rücken
 crys(52,54,11,3,-.15,c3,{gl:1});crys(60,57,9,2.6,.4,mix(c3,'#ffffff',.3));crys(46,56,7,2.2,-.6,sh(c3,-.1));crys(67,62,6,2,.8,c3);
 // Panzer
 S(pC([32,72,38,58,54,52,68,56,74,70,68,80,50,82,36,80]),c1,{d:3.5,in:()=>{L([42,56,50,66,48,80],al(ol,.6),1);L([58,54,62,66,60,80],al(ol,.5),.8);
  [[58,64,4,3],[65,73,3,2.4],[45,66,2.6,2.1],[52,74,2.2,1.8]].forEach(([x,y,a,b])=>{poly(g,[x-a,y,x-a*.3,y-b,x+a,y-b*.6,x+a*.6,y+b,x-a*.4,y+b*.8],c3,OL(c3));poly(g,[x-a,y,x-a*.3,y-b,x,y],mix(c3,'#ffffff',.5))});
  for(let i=0;i<34;i++)el(g,34+R()*40,54+R()*28,.3+R()*.4,.3,al('#ffffff',.4));
  [[38,74],[70,66]].forEach(([x,y])=>{el(g,x,y,1.1,1.1,ms,msd);L([x-.6,y,x+.6,y],msd,.4)})}});
 // Kopf
 S(pC([19,70,21,60,30,55,40,59,43,70,37,78,25,78]),c2,{d:2.2,in:()=>{for(let i=0;i<12;i++)el(g,21+R()*20,58+R()*18,.3,.3,al('#ffffff',.5));L([30,56,31,62],al(OL(c2),.5),.6)}});
 // Funkenfühler
 L([28,57,26,48,20,43],OL(c2),1.1);L([35,57,38,48,44,44],OL(c2),1.1);
 glow(19.6,42.4,5,c3,.55);spark(19.6,42.4,3,c3);glow(44.6,43.6,5,c3,.55);spark(44.6,43.6,3,c3);
 g.save();g.shadowColor=c3;g.shadowBlur=5;L([21,41,27,37,31,41,37,37,43,42],c3,.9);g.restore();
 // Augen: genüsslich
 eye(25.4,65,3,{far:1,ic:c3,sk:c2,solid:1,lid:[-.3,-.55]});eye(34.4,65,3.5,{ic:c3,sk:c2,solid:1,lid:[-.55,-.3]});
 // Schraubenschlüssel quer im Maul, mit Bissspuren
 g.save();g.translate(22,73);g.rotate(.25);S(pC([-16,-2,-12,-4.6,'k',-9,-2,-12,-1,'k',-9,1.6,-12,4.6,-16,2.4,-13,0]),ms,{d:.8,lw:1.2,ol:msd});
 S(pC([-12,-1.6,2,-1.6,'k',3.4,-.4,5,-1.6,'k',6.6,-.2,8,-1.6,16,-1.6,16,1.6,-12,1.6]),ms,{d:.8,lw:1.2,ol:msd,post:()=>L([-10,-.6,14,-.6],al('#ffffff',.7),.5)});g.restore();
 // Mandibeln beißen zu
 S(pC([22,71.4,'k',18,73,21,76.4,25,75]),'#3a3a4a',{d:.4,lw:1});S(pC([31,72.6,'k',29,77,33,78,35,74.6]),'#3a3a4a',{d:.4,lw:1});
 blush(39,71,2.4);
 // Knabberfunken
 [[14,66],[10,72],[17,62]].forEach(([x,y])=>spark(x,y,1.3,'#fff0a0'))};
// 45 Magnetitan – Magnetkoloss in Kraftpose: Hufeisenfäuste, Feldlinien, Schrott klebt am Leib, ein Kompass dreht durch
D[45]=({c1,c2,c3})=>{glow(48,46,42,c3,.24);gsh(50,36);const mr='#d83a3a',ms='#c8d0d8',msd='#5a6068',ol=OL(c1);
 const arc=(p,w=1.4)=>{g.save();g.shadowColor=c3;g.shadowBlur=5;L(p,c3,w);L(p,'#ffffff',w*.36);g.restore()};
 const mag=(x,y,s,a)=>{g.save();g.translate(x,y);g.rotate(a);S(pC([-6*s,0,-6*s,-10*s,-3*s,-15*s,3*s,-15*s,6*s,-10*s,6*s,0,2.6*s,0,2.6*s,-9*s,0,-11*s,-2.6*s,-9*s,-2.6*s,0]),mr,{d:1.6,lw:1.6});
  S(pP([-6*s,0,-2.6*s,0,-2.6*s,4*s,-6*s,4*s]),ms,{d:.8,lw:1.4});S(pP([2.6*s,0,6*s,0,6*s,4*s,2.6*s,4*s]),ms,{d:.8,lw:1.4});g.restore()};
 // Feldlinien
 for(let i=0;i<4;i++){g.save();g.strokeStyle=al(c3,.42-i*.08);g.lineWidth=1;g.setLineDash([3,2.4]);g.beginPath();g.ellipse(48,50,30+i*5,38+i*4,0,PI*1.08,PI*1.92);g.stroke();g.restore()}
 // Beine
 [[60,70],[32,70]].forEach(([x,y],i)=>S(pC([x-6,y,x+6,y,x+8,88,x-8,88]),i?c1:sh(c1,-.2),{d:2,in:()=>{L([x-6,y+8,x+6,y+8],al(ol,.5),.8);[x-4,x+4].forEach(q=>el(g,q,y+13,1,1,ms,msd))}}));
 crys(70,34,12,3,.5,'#7ae0ff');crys(26,34,10,2.6,-.5,'#7ae0ff');
 // Rumpf
 S(pC([22,40,34,30,62,30,76,40,78,62,68,74,28,74,18,62]),c1,{d:4,in:()=>{for(let i=0;i<4;i++)L([24,44+i*8,76,44+i*8],al(ol,.4),.6);
  [[30,38],[66,38],[30,66],[66,66],[48,36]].forEach(([x,y])=>{el(g,x,y,1.4,1.4,ms,OL(ms));hl(x-.4,y-.4,.4,.4)});
  S(pC([40,46,56,46,58,58,48,64,38,58]),sh(c2,-.1),{lw:1.2,d:1,in:()=>soft(48,54,8,8,c3,.7)});
  g.save();g.strokeStyle='#ffffff';g.lineWidth=.9;g.beginPath();for(let a=0;a<3.2*PI;a+=.3){const r=a*.48;a?g.lineTo(48+cos(a)*r,54+sin(a)*r):g.moveTo(48,54)}g.stroke();g.restore()}});
 // klebender Schrott: Löffel, Nagel, Zahnrad, Schlüssel
 g.save();g.translate(66,56);g.rotate(.5);S(pE(0,-4,2.2,3),ms,{d:.6,lw:1,ol:msd});L([0,-1,0,7],msd,1.6);L([0,-1,0,7],ms,.8);g.restore();
 L([26,52,34,58],msd,1.6);L([26,52,34,58],ms,.8);el(g,25.6,51.6,1.4,1.4,ms,msd);
 g.save();g.translate(33,48);const gr=[];for(let i=0;i<16;i++){const r=i%2?3.2:2.3;gr.push(cos(i*PI/8)*r,sin(i*PI/8)*r)}S(pP(gr),ms,{d:.6,lw:1,ol:msd});el(g,0,0,1,1,'#3a4048');g.restore();
 g.save();g.translate(60,68);g.rotate(-.4);el(g,0,0,2.2,2.2,0,msd);g.lineWidth=1.4;el(g,0,0,2,2,0,'#e8c860');L([2,0,8,0],'#8a6a20',1.8);L([2,0,8,0],'#e8c860',1);L([6,0,6,2],'#e8c860',1);g.restore();
 // Magnet-Hörner mit Lichtbogen
 mag(31,22,1.1,-.5);mag(63,20,1.2,.4);arc([27,6,36,2,44,8,52,0,60,5,68,3],1.6);
 // Arme in Kraftpose, Hufeisenfäuste
 S(pC([76,42,87,42,93,34,92,22,84,20,82,32,76,34]),sh(c1,-.15),{d:2.4,in:()=>L([80,36,90,34],al(ol,.5),.7)});
 S(pC([18,42,8,42,2,34,3,22,11,20,13,32,19,34]),c1,{d:2.4,in:()=>L([6,34,16,36],al(ol,.5),.7)});
 mag(88,20,.95,.15);mag(7,20,1,-.15);
 arc([82,12,78,8,84,5],1);arc([13,12,17,8,11,5],1);
 // Gesicht: grimmig-stolz
 S(pC([30,30,42,26,56,28,62,34,56,40,36,40]),sh(c1,-.3),{d:0,e:0,lw:0,rim:0});
 eye(38,34,2.8,{far:1,ic:c3,m:2,sk:sh(c1,-.3),solid:1,glow:c3});eye(50,33.5,3.2,{ic:c3,m:2,sk:sh(c1,-.3),solid:1,glow:c3});
 L([40,42.6,46,44,53,42],ol,1.2);[42,45,48,51].forEach(x=>L([x,42.4,x,44.4],al(ol,.7),.5));
 // durchdrehender Kompass
 g.save();g.translate(84,66);S(pE(0,0,6.4,6.4),'#f4ecd8',{d:1,lw:1.4,ol:'#6a4a2a'});g.strokeStyle='#6a4a2a';g.lineWidth=.5;for(let i=0;i<8;i++){const a=i*PI/4;g.beginPath();g.moveTo(cos(a)*4.6,sin(a)*4.6);g.lineTo(cos(a)*5.6,sin(a)*5.6);g.stroke()}
 g.rotate(.9);poly(g,[-1.2,0,0,-4.6,1.2,0],mr);poly(g,[-1.2,0,0,4.6,1.2,0],'#4a5a6a');el(g,0,0,.8,.8,'#3a2a1a');g.restore();
 g.save();g.strokeStyle=al('#ffffff',.8);g.lineWidth=.8;[[84,66,9,-.6,.4],[84,66,9,2.4,3.4],[84,66,11.4,1,1.8]].forEach(([x,y,r,a,b])=>{g.beginPath();g.arc(x,y,r,a,b);g.stroke()});g.restore();
 arc([10,82,6,86,12,88],1);
 for(let i=0;i<5;i++){const x=6+R()*84,y=46+R()*30;poly(g,[x,y,x+2,y-1,x+3,y+1,x+1,y+2],ms,OL(ms))}};

// Korallenzweig
function coral(sp,w,c,o={}){S(pT(sp,[w,w*.8,w*.6]),c,{d:w*.4,e:w*.3,lw:1.3});const n=sp.length/2;el(g,sp[(n-1)*2],sp[(n-1)*2+1],w*.75,w*.75,mix(c,'#ffffff',.4),OL(c));if(o.dots)for(let i=0;i<3;i++){const s=samp(sp,4)[i+1];el(g,s[0],s[1],.5,.5,'#ffffff')}}
// 46 Korallin – kleine Träumerin: Augen selig zu, im Korallengeäst schläft ein Fischlein, eine Traumblase zeigt das große Riff
D[46]=({c1,c2,c3})=>{gsh(46,22);const ol=OL(c1);
 const fish=(x,y,s,c,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);poly(g,[0,0,3,-1.8,6,0,3,1.8],c,OL(c));poly(g,[6,0,8.6,-1.8,8.6,1.8],c,OL(c));el(g,1.6,-.3,.5,.5,'#1a1a2a');g.restore()};
 // Korallengeweih
 coral([38,58,34,48,27,41,22,39],2.4,c2,{dots:1});coral([34,50,38,41,40,35],1.6,c2);coral([31,45,25,48],1.3,c2);
 coral([50,56,53,44,59,35,66,32],2.6,sh(c2,.12),{dots:1});coral([53,46,61,44,67,43],1.6,sh(c2,.12));coral([57,39,55,30],1.4,sh(c2,.12));coral([44,56,44,44,46,36],1.9,c2);
 // schlafendes Fischlein im Geäst
 fish(40,47,.9,'#ffb04a',.15);L([39.6,46.4,40.8,46.8],'#1a1a2a',.6);
 g.save();g.fillStyle=al('#ffffff',.9);g.font='bold 3.6px sans-serif';g.fillText('z',47,43);g.font='bold 2.8px sans-serif';g.fillText('z',50,40);g.restore();
 // Füßchen
 S(pE(38,85.5,4.8,2.6),sh(c1,-.2),{d:.8,lw:1.4});S(pE(55,85.5,4.8,2.6),sh(c1,-.2),{d:.8,lw:1.4});
 // Körper mit Poren
 S(pC([25,76,27,64,38,56,50,55,62,60,68,72,64,83,52,87,38,87,28,84]),c1,{d:3,in:()=>{for(let i=0;i<24;i++){const x=30+R()*36,y=58+R()*26,r=.6+R()*.8;el(g,x,y,r,r*.8,al(sh(c1,-.3),.45));hl(x-.2,y-.2,r*.4,r*.3,0,.5)}soft(40,80,10,5,'#ffffff',.38)}});
 // Polypenkranz
 for(let i=0;i<10;i++){const x=28+i*4.2,y=57.5+abs(i-4.5)*.9;S(pT([x,y+1,x-1+(i%2)*2,y-3,x+(i%3-1),y-5.8],[1.3,1,.5]),mix(c1,'#ffffff',.35),{d:.3,e:0,lw:.8,rim:0});el(g,x+(i%3-1),y-6.1,.9,.9,'#fff4f8',ol)}
 // Stummelärmchen, auf dem Bauch gefaltet
 S(pC([27,74,31,72,37,76,35,80,29,79]),sh(c1,.08),{d:.7,lw:1.3});S(pC([64,74,60,72,54,76,56,80,62,79]),sh(c1,-.08),{d:.7,lw:1.3});
 // Gesicht: träumend
 L([32.4,70,36,72.2,39.6,70],ol,1.5);L([42.4,70.2,46.6,72.6,50.8,70.2],ol,1.7);
 [[32.4,70,31.2,68.6],[50.8,70.2,52.2,68.8]].forEach(p=>L(p,ol,.7));
 S(pC([39,77,42,78.4,45.2,77,44,80,40.4,80]),'#7a2a4a',{d:.2,e:0,lw:.8,rim:0});blush(52.6,76,2.8);blush(31,76,2.4);
 // Seestern als Kuscheltier
 g.save();g.translate(62,82);g.rotate(.3);const st=[];for(let i=0;i<10;i++){const r=i%2?1.9:4.6,a=i*PI/5-PI/2;st.push(cos(a)*r,sin(a)*r)}S(pC(st),'#ffb04a',{d:.6,lw:1,rim:0});el(g,-.8,-.4,.4,.4,'#7a4a10');el(g,.9,-.4,.4,.4,'#7a4a10');g.restore();
 // Traumblase mit dem großen Riff
 [[68,52,1.6],[72,46,2.4]].forEach(([x,y,r])=>el(g,x,y,r,r,al('#eaf8ff',.85),al('#ffffff',.95)));
 S(pE(80,28,14,12.4),al('#d8f2ff',.92),{d:1.4,e:.8,lw:1.3,ol:al('#5a8ab0',.9),in:()=>{F(pC([66,36,70,31,74,35,78,30,82,34,86,29,90,33,94,36,94,42,66,42]),'#3a9ab8');
  [['#ff8a5a',70,36,6],['#c86ad8',76,35,9],['#ffd04a',82,36,7],['#ff9ac0',88,36,8],[c2,79,35,5]].forEach(([c,x,y,h])=>{L([x,y,x-1,y-h*.6,x-2.4,y-h],c,1.8);L([x-1,y-h*.6,x+1.6,y-h*.9],c,1.4)});
  fish(72,21,.5,'#ffd04a');fish(84,19,.5,'#7ad0ff',.1);fish(79,25,.45,c3);hl(73,20,3,1.6,-.6,.6)}});
 // Blasen
 for(let i=0;i<5;i++){const x=8+R()*18,y=30+R()*36;el(g,x,y,.8+R(),.8+R(),al('#ffffff',.2),al('#ffffff',.8))}};
// 47 Riffgard – uralte Riffschildkröte: gütiges Greisengesicht mit Seegrasbart, auf dem Panzer blüht ein Riff, ein Fischschwarm zieht mit
D[47]=({c1,c2,c3})=>{gsh(52,38);const sk=c2,ol=OL(sk),ol1=OL(c1);
 const fish=(x,y,s,c,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);poly(g,[0,0,3,-1.6,6,0,3,1.6],c,OL(c));poly(g,[6,0,8.5,-1.6,8.5,1.6],c,OL(c));el(g,1.6,-.3,.5,.5,'#1a1a2a');g.restore()};
 // Hinterflosse, Schwänzchen
 S(pC([62,74,78,72,89,81,83,89,66,87]),sh(sk,-.2),{d:1.8});S(pC([86,62,'k',94,60,88,68]),sh(sk,-.1),{d:.8,lw:1.4});
 // Panzer mit Wabenplatten
 S(pC([22,64,27,44,42,30,64,28,82,38,90,56,88,68,62,72,34,72]),c1,{d:4,in:()=>{[[38,44],[50,38],[62,40],[74,46],[44,56],[57,52],[70,58],[32,58],[82,60]].forEach(([x,y])=>{poly(g,[x,y-6,x+5.6,y-3,x+5.6,y+3,x,y+6,x-5.6,y+3,x-5.6,y-3],al(sh(c1,.14),.5),al(ol1,.45))});
  for(let i=0;i<40;i++)el(g,26+R()*62,32+R()*38,.4+R()*.5,.4,al('#ffffff',.4));soft(46,38,14,7,'#ffffff',.25)}});
 // das Riff auf dem Rücken
 coral([34,36,30,23,25,16],2.4,'#ff8a5a',{dots:1});coral([32,29,37,20],1.6,'#ff8a5a');coral([29,22,22,22],1.2,'#ff8a5a');
 coral([48,30,48,13,55,3],2.8,'#c86ad8',{dots:1});coral([49,19,41,12],1.8,'#c86ad8');coral([50,14,59,12],1.6,'#c86ad8');coral([52,7,48,0],1.2,'#c86ad8');
 coral([68,32,72,19,81,12],2.4,'#ffd04a',{dots:1});coral([72,23,65,14],1.6,'#ffd04a');
 for(let i=0;i<4;i++)leafS(57+i*3.4,33,12-i,2.2,-1.75+i*.16,i%2?'#3aa070':'#58c088',{lw:.8});
 // Anemone und Seepocken
 for(let i=0;i<7;i++){const a=-2.5+i*.32;S(pT([40,32,40+cos(a)*4,32+sin(a)*4,40+cos(a)*7,32+sin(a)*6.4],[1.3,1,.6]),'#ff9ac0',{d:.3,e:0,lw:.8,rim:0})}S(pE(40,32.6,3,1.8),'#e86aa0',{d:.6,lw:1});
 [[82,46,3],[61,39,2.4],[86,54,2]].forEach(([x,y,r],i)=>{S(pE(x,y,r,r),['#ff6a8a','#f0a0c0','#ff9a6a'][i],{d:.8,lw:1});el(g,x,y,r*.4,r*.4,al('#3a1a2a',.6))});
 // Panzerrand
 S(pC([24,70,28,64,88,66,86,74,44,76]),sh(c1,-.35),{d:1.5,lw:1.4,in:()=>{for(let i=0;i<8;i++)L([30+i*7.4,65,31+i*7.4,75],al(ol1,.4),.5)}});
 // Flossen
 S(pC([32,70,40,72,38,82,28,88,17,88,19,82]),sk,{d:1.8,in:()=>scales(14,70,40,88,2.6,ol,.3)});
 S(pC([70,72,80,74,84,86,74,88,68,84]),sh(sk,.05),{d:1.8});
 // Hals und großer Kopf
 S(pT([32,62,24,58,18,54],[6.6,6,6]),sk,{d:1.6,in:()=>{for(let i=0;i<4;i++)L([20+i*3,50,21+i*3,62],al(ol,.3),.5)}});
 S(pC([0,54,3,44,13,39,24,42,29,50,27,60,16,64,4,62]),sk,{d:2.2,in:()=>{scales(2,40,28,60,2.6,ol,.3);S(pC([0,56,7,56,15,60,9,64,2,62]),LIT(sk),{lw:0,d:.6,e:0,rim:0})}});
 // buschige Brauen, weiser Blick, Lächeln
 eye(8.4,50,2.9,{far:1,ic:'#ffb03a',sk,lid:[-.3,-.05]});eye(17.4,49.6,3.4,{ic:'#ffb03a',sk,lid:[-.05,-.3]});
 S(pC([4,46,8,43.6,12,45.4,8,47]),'#eaf6f0',{d:.3,e:0,lw:.7,ol});S(pC([13.4,45.4,18,42.6,23,45.6,18,46.6]),'#eaf6f0',{d:.3,e:0,lw:.7,ol});
 L([1,56.6,7,58.6,14,57.4,18,55],ol,1);L([18,55,19,53.6],ol,.8);blush(21.6,55.6,2.4);el(g,2.4,51.6,.4,.3,'#1a2a30');
 // Seegrasbart
 [[5,62,4,72,7,76],[9,63,10,74,7,80],[13,63,15,72,13,77]].forEach((p,i)=>{L(p,OL('#3aa070'),2);L(p,i%2?'#58c088':'#3aa070',1.1)});
 // Fischschwarm
 fish(58,6,.8,c3);fish(84,20,.7,'#ffd04a');fish(90,44,.6,c3);fish(32,8,.6,'#7ad0ff');fish(66,16,.55,'#ff9ac0',.1);fish(20,26,.6,'#ffd04a',-.1);fish(92,30,.5,'#7ad0ff');
 for(let i=0;i<6;i++)el(g,6+R()*84,2+R()*30,.6+R()*.6,.6+R()*.6,al('#ffffff',.2),al('#ffffff',.8))};
// 48 Irrwisch – Schelm mit Laterne: zwinkert, streckt die Zunge raus, winkt "hier lang!" – direkt am falsch herum gedrehten Wegweiser
D[48]=({c1,c2,c3})=>{soft(46,87,12,3,'#1a1028',.3);glow(44,56,32,c2,.32);const ol=OL(c1),pal=['#6a4ac0','#a86ad8',c2,c3,'#fff8d8'];
 // schiefer Wegweiser
 g.save();g.translate(76,88);g.rotate(.1);L([0,0,0,-44],'#3a2410',3);L([0,0,0,-44],'#8a6a42',1.8);
 S(pP([-13,-40,6,-40,6,-32,-13,-32,-17,-36]),'#b08a5a',{d:1,lw:1.3,ol:'#3a2410',in:()=>{L([-11,-37.4,2,-37.4],al('#3a2410',.6),.6);L([-11,-34.6,-1,-34.6],al('#3a2410',.6),.6)}});
 S(pP([-6,-28,12,-28,16,-24,12,-20,-6,-20]),'#9a7648',{d:1,lw:1.3,ol:'#3a2410',in:()=>{L([-3,-25.4,9,-25.4],al('#3a2410',.6),.6);L([-3,-22.6,6,-22.6],al('#3a2410',.6),.6)}});g.restore();
 [[70,86],[80,87]].forEach(([x,y])=>{L([x,y+2,x-2,y-3],'#4a9a44',1);L([x+1,y+2,x+3,y-4],'#6ac05a',1)});
 // Irrlichtspur: lockende Flämmchen
 [[14,80,3],[8,70,2.4],[18,90,2]].forEach(([x,y,s])=>fire(x,y,s,s*2.6,.1,{pal,gl:0}));
 // Körper
 g.save();g.translate(46,62);g.rotate(-.12);g.translate(-46,-62);
 S(pC(ghostP(46,62,15,18,11)),c1,{d:3,sc:sh(c1,-.25),in:()=>soft(42,56,8,8,'#ffffff',.38)});
 fire(48,47,9,25,.12,{pal});
 // Zwinkern, Zunge raus
 L([35,60.6,38.4,58,41.6,60.4],ol,1.5);
 eye(49,59.6,4.4,{ic:c3,sk:c1,solid:1,lid:[-.75,-.35]});
 L([33.6,55.6,37.6,55,40.4,56.4],ol,1);L([45,54.6,50,53,54.4,55.6],ol,1.2);
 S(pC([38,66,43,67.4,49.6,66,48,70.6,40,70.6]),'#2a1838',{d:.2,e:0,lw:.9,rim:0});
 S(pC([42,69,47,69,47.4,74,'k',44.6,75.4,42,74]),'#ff7a9a',{d:.5,e:.3,lw:.8});L([44.6,70,44.6,73.4],'#c83a5a',.5);
 blush(54,65,2.8);
 g.restore();
 // winkendes Ärmchen: "komm, komm"
 S(pT([58,62,65,56,64,49],[2.6,2.2,1.9]),c1,{d:.7,lw:1.3,sc:sh(c1,-.25)});S(pE(63.6,47.4,2.6,2.4),c1,{d:.6,lw:1.2});
 g.save();g.strokeStyle=al('#ffffff',.8);g.lineWidth=.8;[[60,44,3,PI,PI*1.6],[58,46,5,PI,PI*1.5]].forEach(([x,y,r,a,b])=>{g.beginPath();g.arc(x,y,r,a,b);g.stroke()});g.restore();
 // Laterne am Stab
 S(pT([32,64,25,62,21,57],[2.6,2.2,1.9]),sh(c1,-.08),{d:.7,lw:1.3});
 L([22,66,20,42,14,37,10,41],'#2a1a30',2);L([22,66,20,42,14,37,10,41],'#6a5a70',1);L([10,41,10,45],'#2a1a30',.9);
 glow(10,53,13,c2,.6);
 poly(g,[5,47,10,43.6,15,47],'#5a4a60',ol);S(pC([5.4,47,14.6,47,15.6,58,4.4,58]),'#3a2a40',{d:.6,lw:1.2,in:()=>{soft(10,53,5.4,5.4,c3,.95);fire(10,57,2.2,6,0,{gl:0})}});L([10,47,10,58],al('#1a1020',.7),.5);S(pP([4,58,16,58,14.6,60.4,5.4,60.4]),'#5a4a60',{d:.4,lw:1});
 for(let i=0;i<7;i++)el(g,6+R()*60,18+R()*30,.6,.6,al(c3,.8))};
// 49 Phantoglut – die Flamme, die nichts vergisst: trägt eine Erinnerungskugel in den Glutklauen, weitere kreisen um sie, wehmütiger Blick
D[49]=({c1,c2,c3})=>{glow(48,44,48,c2,.32);soft(48,87,18,3.6,'#1a1028',.4);const pal=['#3a2a80','#7a4ac0',c2,c3,'#fff8d8'],vd='#120a24',dk=sh(c1,-.35);
 const orb=(x,y,r,k)=>{glow(x,y,r*1.9,c3,.5);S(pE(x,y,r,r),al('#fff4e0',.92),{d:r*.25,e:r*.15,lw:1.1,ol:al(OL(c2),.9),in:()=>{g.save();g.translate(x,y);g.scale(r/5,r/5);g.fillStyle=al(c1,.85);g.strokeStyle=al(c1,.85);g.lineWidth=.9;
   if(k==0){g.beginPath();g.moveTo(-3,3);g.lineTo(-3,-.4);g.lineTo(0,-3);g.lineTo(3,-.4);g.lineTo(3,3);g.fill()}
   if(k==1){g.beginPath();for(let i=0;i<10;i++){const q=i%2?1.4:3.4,a=i*PI/5-PI/2;g.lineTo(cos(a)*q,sin(a)*q)}g.fill()}
   if(k==2){g.beginPath();g.moveTo(0,3);g.bezierCurveTo(-5,-1,-2,-4,0,-1.4);g.bezierCurveTo(2,-4,5,-1,0,3);g.fill()}
   if(k==3){g.beginPath();g.arc(-1.6,-.6,1.5,0,TAU);g.arc(1.8,.2,1.2,0,TAU);g.fill();g.beginPath();g.moveTo(-3.4,3);g.lineTo(3.4,3);g.stroke()}
   g.restore()}});hl(x-r*.4,y-r*.4,r*.25,r*.18)};
 // Flammenkrone
 for(let i=0;i<7;i++)fire(22+i*8.6,32+abs(i-3)*5,7,32-abs(i-3)*4.4,(i-3)*.1,{pal,gl:i%2});
 // Erinnerungen kreisen auf einer Bahn
 g.save();g.strokeStyle=al(c3,.35);g.lineWidth=.7;g.setLineDash([1.6,2.6]);g.beginPath();g.ellipse(48,46,43,15,-.12,0,TAU);g.stroke();g.restore();
 orb(88,38,4.6,0);orb(8,50,4,1);
 // Leib aus Flammen
 S(pC([28,38,40,26,58,26,70,38,74,56,'k',86,78,70,70,'k',72,88,60,72,'k',50,90,44,72,'k',30,86,32,68,'k',14,76,26,56]),c1,{d:5,sc:dk,in:()=>{
  const q=g.createLinearGradient(0,30,0,90);q.addColorStop(0,al(c2,0));q.addColorStop(1,al(c2,.55));g.fillStyle=q;g.fillRect(8,20,84,74);
  for(let i=0;i<4;i++){g.save();g.strokeStyle=al(c3,.4);g.lineWidth=.8;g.beginPath();g.arc(38+i*7,74-i*2,4.6,0,PI*1.5);g.stroke();g.restore()}}});
 horn([36,30,29,18,31,6],2.6,'#2a1a40',{rs:3});horn([56,28,63,16,61,4],2.8,'#3a2a50',{rs:3});
 // Gesicht: nachdenklich, eine Glutträne
 S(pC([34,40,44,36,56,38,58,48,46,52,36,50]),vd,{d:0,e:0,lw:0,rim:0});
 eye(40,43.4,3.2,{far:1,ic:c2,sk:vd,solid:1,glow:c2,lid:[-.1,-.6]});eye(51.4,43,3.7,{ic:c2,sk:vd,solid:1,glow:c2,lid:[-.6,-.1]});
 L([42,49.4,46,48.6,50,49.4],al(c3,.9),.9);
 S(pC([55,47,'k',56.4,50.6,55,52.4,53.6,50.6]),c3,{d:0,e:0,lw:.5,rim:0});soft(55,50,2.6,2.6,c3,.5);
 // Arme halten die hellste Erinnerung vor der Brust
 S(pT([32,52,34,62,42,64],[4.6,3.8,3]),c1,{d:1.4,sc:dk});S(pT([68,52,64,62,56,64],[4.6,3.8,3]),sh(c1,-.15),{d:1.4,sc:dk});
 orb(49,62,6.4,2);
 [[41,60,-2.2],[42,66,-3.4],[57,60,-.9],[56,66,.2]].forEach(([x,y,a])=>claw(x,y,a,2.6,'#fff0c8'));
 orb(76,20,3.4,3);
 for(let i=0;i<10;i++)spark(8+R()*80,4+R()*72,.5+R()*1,R()>.5?c3:c2)};
// Sandhügel mit Spritzern
function dune(x,w,h,c){S(pC([x-w,88,x-w*.6,88-h*.7,x-w*.2,88-h,x+w*.3,88-h*.9,x+w*.7,88-h*.5,x+w,88]),c,{d:1.5,lw:1.6,in:()=>{for(let i=0;i<40;i++)el(g,x-w+R()*w*2,88-R()*h,.3,.3,al(R()>.5?'#ffffff':'#6a4a20',.5))}})}
// 50 Sandwühl – Sandschwimmer im Bogensprung: schnellt wie ein Delfin aus der Düne, Sandfontäne, strahlendes Grinsen
D[50]=({c1,c2,c3})=>{soft(48,88,34,4,'#1a1028',.3);const sd='#e0c080',bl=mix(c1,'#ffffff',.45),ol=OL(c1);
 // hintere Düne mit Windrippeln
 S(pC([-4,90,10,78,30,74,52,78,72,74,100,82,100,96,-4,96]),sh(sd,-.08),{d:1.4,lw:1.5,in:()=>{for(let i=0;i<5;i++)L([4+i*18,80+i%2*2,12+i*18,78+i%2*2,20+i*18,80+i%2*2],al('#fff4d0',.6),.7)}});
 // Sandfontäne am Absprung
 S(pC([58,84,62,70,'k',66,60,68,72,'k',74,58,74,72,'k',82,64,78,76,84,84]),sd,{d:1,lw:1.3,in:()=>{for(let i=0;i<20;i++)el(g,58+R()*26,60+R()*24,.4,.4,al(R()>.5?'#ffffff':'#6a4a20',.5))}});
 for(let i=0;i<12;i++){const a=-PI*.15-i*.16,r=16+R()*14;el(g,70+cos(a)*r,80+sin(a)*r,.7+R()*.9,.7+R()*.9,sh(sd,(R()-.5)*.3),OL(sd))}
 // Sprungbogen
 g.save();g.strokeStyle=al('#ffffff',.6);g.lineWidth=1;g.setLineDash([2.4,3]);g.beginPath();g.moveTo(70,74);g.quadraticCurveTo(52,18,16,66);g.stroke();g.restore();
 g.save();g.translate(44,52);g.rotate(-.38);g.translate(-52,-70);
 // Schwanzflosse
 S(pC([76,72,'k',90,60,86,72,'k',92,82,78,78]),c2,{d:.8,lw:1.4,in:()=>{L([79,73,88,64],al(OL(c2),.5),.5);L([79,75,89,79],al(OL(c2),.5),.5)}});
 // Körper
 S(pC([26,72,30,62,44,56,58,57,70,62,79,73,72,82,56,84,40,84,30,81]),c1,{d:3,in:()=>{S(pC([26,75,36,73,50,78,68,80,74,82,40,85,30,82]),bl,{lw:0,d:1,e:0,rim:0});scales(44,56,80,80,3.2,ol,.3);for(let i=0;i<5;i++)L([48+i*6,59,50+i*6,72],al(c2,.6),1.5)}});
 // Rückensegel
 S(pC([50,58,'k',56,40,68,50,70,62]),c2,{d:1.2,lw:1.4,in:()=>{for(let i=0;i<4;i++)L([54+i*3.4,58,57+i*3,45+i*2.6],al(OL(c2),.5),.6)}});
 // Brustflossen wie ausgebreitete Arme
 S(pC([46,76,'k',40,88,52,90,56,80]),c2,{d:.8,lw:1.4,in:()=>L([47,78,46,87],al(OL(c2),.5),.5)});
 S(pC([40,60,'k',36,48,46,50,48,58]),sh(c2,-.12),{d:.8,lw:1.3});
 // Schnauze, Grabschaufel
 S(pC([20,72,'k',17,68,24,61,33,61,34,74]),sh(c1,-.12),{d:1,lw:1.4,in:()=>{for(let i=0;i<3;i++)L([22+i*2.6,63,21+i*2.6,70],al(ol,.4),.5)}});
 eye(36,64,3.5,{far:1,ic:'#3a2a1a',m:0,sk:c1});eye(45,64,4,{ic:'#3a2a1a',m:0,sk:c1});
 L([32,59.6,36,58.4,39,59.6],ol,.9);L([42,59,46,57.6,50,59.4],ol,1);
 S(pC([22,72.4,28,74,35,72.6,33,77.6,25,77.4]),'#4a1a20',{d:.2,e:0,lw:.9,rim:0,in:()=>el(g,29,77.6,3,1.6,'#ff8a8a')});blush(48,71,2.6);
 g.restore();
 // Sandkörner perlen ab, vordere Düne
 for(let i=0;i<10;i++){const x=14+R()*50,y=30+R()*36;el(g,x,y,.5+R()*.6,.5+R()*.6,sh(sd,(R()-.5)*.3),OL(sd))}
 dune(22,30,8,sd);dune(80,24,7,sh(sd,.06));
 // Kaktus am Rand schaut zu
 S(pC([88,80,88,62,'k',90,58,93,62,93,80]),'#5ab060',{d:.8,lw:1.2,in:()=>L([90.4,62,90.4,80],al('#2a6a30',.5),.5)});S(pC([88,72,'k',84,72,84,66]),'#5ab060',{d:.5,lw:1.1})};
// 51 Dünenhai – der Schrecken der Wüste bricht durch: Flosse mit Kerbe, Narbe, zwei Zahnreihen, Sand stürzt vom Leib, ein Geier flieht
D[51]=({c1,c2,c3})=>{soft(48,88,42,5,'#1a1028',.3);const sd='#d8b878',bl=mix(c1,'#ffffff',.5),ol=OL(c1);
 // aufgeworfener Sand
 for(let i=0;i<20;i++){const a=PI*1.0+i*.09;el(g,50+cos(a)*42+R()*4,74+sin(a)*38+R()*4,.8+R()*1.5,.8+R()*1.5,sh(sd,(R()-.5)*.3),OL(sd))}
 // fliehender Geier
 g.save();g.translate(84,14);S(pC([-9,-2,'k',-4,-7,0,-1,'k',4,-8,9,-3,'k',4,-3,0,2,'k',-4,-2]),'#3a3040',{d:.6,lw:1});el(g,0,1,1.6,1.4,'#e8d8c0','#3a3040');L([-13,3,-16,2],al('#fff',.6),.6);L([-12,6,-15,6],al('#fff',.6),.6);g.restore();
 g.save();g.fillStyle=al('#ffffff',.92);g.strokeStyle=al('#3a3040',.8);g.lineWidth=.9;g.font='bold 7px sans-serif';g.strokeText('!',90,8);g.fillText('!',90,8);g.restore();
 // Rückenflosse mit Kerbe
 S(pC([46,30,'k',52,6,58,14,'k',60,18,63,17,'k',66,22,70,28]),c2,{d:1.6,in:()=>{for(let i=0;i<3;i++)L([50+i*4,28,52+i*3,13+i*4],al(OL(c2),.5),.6)}});
 S(pC([74,52,'k',92,38,85,58]),sh(c2,-.1),{d:1,lw:1.4});
 // Unterkiefer weit aufgerissen
 S(pC([10,54,22,61,40,65,47,74,36,79,20,72,8,61]),bl,{d:1.5,in:()=>soft(30,66,12,6,'#a03040',.5)});
 S(pC([10,50,22,52,36,56,45,66,36,70,19,65,10,58]),'#3a0e14',{d:0,e:0,lw:0,rim:0,in:()=>{soft(30,60,14,7,'#b03848',.75);S(pC([20,62,28,60,37,64,34,68,24,67]),'#e86a7a',{lw:0,d:.6,e:0,rim:0})}});
 for(let i=0;i<7;i++)poly(g,[12+i*4.8,63.4+i*1.2,14.4+i*4.8,57+i*1.2,16.8+i*4.8,64.4+i*1.2],'#fffbf0',OL('#fffbf0'));
 // Oberkörper
 S(pC([6,40,'k',3,44,12,50,26,52,40,58,52,66,64,74,84,72,80,54,68,38,52,28,34,26,18,30]),c1,{d:4,in:()=>{S(pC([6,42,14,50,30,52,48,62,64,74,84,74,84,82,10,82]),bl,{lw:0,d:1.5,e:0,rim:0});
  for(let i=0;i<5;i++)L([44+i*4,37+i*2,42+i*4,48+i*2],al(ol,.65),1.1);scales(20,24,84,70,3.4,ol,.2);for(let i=0;i<6;i++)L([22+i*8,30+i*1.5,26+i*8,36+i*2],al(c2,.55),1.4)}});
 // zwei Reihen Oberzähne
 for(let i=0;i<8;i++)poly(g,[7+i*4.6,46+i*1.5,9.4+i*4.6,52.6+i*1.5,11.8+i*4.6,46.6+i*1.5],'#fffbf0',OL('#fffbf0'));
 for(let i=0;i<6;i++)poly(g,[12+i*4.6,49+i*1.5,13.6+i*4.6,53+i*1.5,15.4+i*4.6,49.4+i*1.5],'#e8dcc8');
 S(pC([46,70,'k',43,84,55,74]),sh(c2,.05),{d:1,lw:1.4});
 // Narbe über dem Auge, Jägerblick
 S(pC([15,34,'k',22,30,31,32,29,37,20,39]),sh(c1,-.35),{d:0,e:0,lw:0,rim:0});
 eye(20,34.6,2.5,{far:1,ic:'#e02a2a',m:2,sk:sh(c1,-.35),pup:'s',glow:'#ff4a3a'});eye(27.6,34,2.9,{ic:'#e02a2a',m:2,sk:sh(c1,-.35),pup:'s',glow:'#ff4a3a'});
 L([30,26,37,36],'#f0c8b8',1.1);[[31,29.6,33.6,28.4],[33,32.4,35.6,31.2]].forEach(p=>L(p,'#f0c8b8',.8));
 el(g,9.6,38,.9,.55,'#2a1a10');
 // Sand rieselt in Strömen vom Rücken
 [[56,40,60,56],[66,46,71,62],[40,32,42,44]].forEach(([x,y,x2,y2])=>{L([x,y,(x+x2)/2+1,(y+y2)/2,x2,y2],al(sd,.95),2.2);L([x,y,(x+x2)/2+1,(y+y2)/2,x2,y2],al('#fff4d0',.8),.7);soft(x2,y2+1,3,2,sd,.7)});
 // Düne vorn, zweite Flosse zieht ihre Bahn
 dune(62,38,14,sd);S(pC([34,88,43,80,56,78,63,84,58,88]),sh(sd,.1),{d:1,lw:1.3});
 S(pC([4,88,'k',8,76,14,88]),sh(c2,-.15),{d:.8,lw:1.3});L([14,87,24,86],al('#fff4d0',.7),.8);
 for(let i=0;i<8;i++)el(g,30+R()*56,74+R()*10,1+R(),.8+R(),sh(sd,-.1),OL(sd))};
// 52 Zitterling – kleiner Kribbelfisch: Leuchtkugel an der Angel, Lichtpunkte entlang der Flanke, kichert, weil es selbst kribbelt
D[52]=({c1,c2,c3})=>{soft(48,87,13,2.6,'#1a1028',.25);glow(34,34,18,c2,.55);glow(50,60,24,c2,.2);const ol=OL(c1),bl=mix(c1,'#ffffff',.5);
 const bolt=(p,w=1)=>{g.save();g.shadowColor=c2;g.shadowBlur=5;L(p,c2,w);L(p,'#ffffff',w*.4);g.restore()};
 // Schleierschwanz
 S(pC([62,60,'k',80,46,74,58,'k',84,62,74,66,'k',80,78,62,66]),c2,{d:1,lw:1.4,in:()=>{for(let i=0;i<5;i++)L([64,62,78,50+i*6],al(OL(c2),.5),.6)}});
 // Rückenflosse wie ein Kamm
 S(pC([42,48,'k',46,36,50,44,'k',54,36,56,45,'k',61,40,60,52]),c2,{d:.8,lw:1.3,in:()=>{[[45,46,46.4,39],[52,45,54,39],[58,48,60,43]].forEach(p=>L(p,al(OL(c2),.5),.5))}});
 // Körper
 S(pC([26,62,32,51,46,46,59,51,66,63,60,74,46,79,33,75]),c1,{d:3,in:()=>{S(pC([26,64,35,65,48,73,46,79,33,75]),bl,{lw:0,d:1,e:0,rim:0});scales(42,46,68,78,3,ol,.25);soft(54,62,8,8,c2,.4);
  // Lichtpunkte der Seitenlinie
  [[40,66,1.2],[46,67.4,1.4],[52,67,1.3],[58,65,1.1]].forEach(([x,y,r])=>{soft(x,y,r*2.8,r*2.8,c2,.7);el(g,x,y,r,r,'#fffbd0')})}});
 // Flossen flattern
 S(pC([46,68,'k',48,80,56,70]),c2,{d:.6,lw:1.2,in:()=>L([47.6,70,49.6,77],al(OL(c2),.5),.5)});
 S(pC([38,72,'k',34,82,43,77]),sh(c2,-.1),{d:.5,lw:1.1});
 // Angel mit Leuchtkugel
 L([40,48,38,38,31,31,27,36],ol,1.2);soft(27,38,9,9,c2,.8);S(pE(27,38,3.2,3.2),'#fffbd0',{d:.5,e:0,lw:1.1});hl(26,37,1,.8);
 for(let i=0;i<8;i++){const a=i/8*TAU;g.save();g.strokeStyle=al(c2,.7);g.lineWidth=.7;g.beginPath();g.moveTo(27+cos(a)*4.6,38+sin(a)*4.6);g.lineTo(27+cos(a)*6.6,38+sin(a)*6.6);g.stroke();g.restore()}
 // Gesicht: kichert
 eye(33,58,3.7,{far:1,ic:'#2a6a9a',m:0,sk:c1});eye(42.4,58,4.4,{ic:'#2a6a9a',m:0,sk:c1});
 L([30,53.6,33,52.4,36,53.4],ol,.8);L([39,53,43,51.6,47,53.2],ol,.9);
 S(pC([27.6,65,31.6,66.4,36,65,34.6,69,29.6,69]),'#2a1830',{d:.2,e:0,lw:.8,rim:0,in:()=>el(g,32,69.2,2,1.1,'#ff8ab0')});blush(47,66,2.8);blush(27,62.6,1.6);
 // Kribbelfunken
 bolt([70,40,66,44,72,46,68,50]);bolt([18,64,22,68,16,70]);bolt([58,82,62,80,60,85],.8);bolt([14,48,18,50,15,53],.8);
 g.save();g.strokeStyle=al('#ffffff',.75);g.lineWidth=.9;g.lineCap='round';[[22,56,19,59,22,62],[70,56,73,59,70,62]].forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(p[4],p[5]);g.stroke()});g.restore();
 for(let i=0;i<6;i++)el(g,14+R()*66,18+R()*62,.7+R()*1,.7+R()*1,al('#ffffff',.2),al('#ffffff',.8))};
// 53 Aalstrom – das lebende Kraftwerk: ringelt sich um eine Glühbirne, die gleißend aufleuchtet; unten geht in einer kleinen Stadt das Licht an
D[53]=({c1,c2,c3})=>{glow(52,46,50,c2,.26);gsh(54,32);const bl=mix(c1,'#ffffff',.5),ol=OL(c1);
 const bolt=(p,w=1.2)=>{g.save();g.shadowColor=c2;g.shadowBlur=6;L(p,c2,w+.8);L(p,'#ffffff',w*.45);g.restore()};
 // Städtchen am Horizont, Fenster leuchten
 [[2,74,7,14],[9,68,6,20],[15,76,8,12],[80,72,6,16],[86,66,7,22]].forEach(([x,y,w,h])=>{F(pP([x,y,x+w,y,x+w,y+h,x,y+h]),'#2a2a48');for(let r=0;r<h-4;r+=4)for(let c=1;c<w-1;c+=2.6)el(g,x+c+.6,y+2.4+r,.7,.9,'#ffe890')});
 soft(12,74,12,8,'#ffe890',.3);soft(86,70,10,8,'#ffe890',.3);
 // Glühbirne: Fassung, Glas, Glühfaden
 glow(54,44,22,'#fff4b0',.8);
 S(pP([49,64,59,64,58,72,50,72]),'#8a8a98',{d:.8,lw:1.3,in:()=>{[66,68,70].forEach(y=>L([49,y,59,y+.6],'#4a4a58',.7))}});S(pE(54,73,3,1.6),'#4a4a58',{d:.4,lw:1});
 S(pC([54,26,66,30,70,42,66,54,59,64,49,64,42,54,38,42,42,30]),al('#fff8c8',.92),{d:1.6,e:1,lw:1.4,ol:'#8a7a3a',sc:'#e8c860',in:()=>{soft(54,44,13,14,'#ffffff',.9);L([50,64,50,52,52,46,54,50,56,46,58,52,58,64],'#c87a1a',1)}});
 hl(46,36,2.4,4.4,.5,.8);
 // Aal: zwei Windungen um die Birne
 const sp=[94,44,92,62,80,76,60,82,42,78,34,66,40,56,56,54,70,50,72,38,64,26,50,20,38,18],w=[1.4,4,6.5,7.5,8,8,7.8,7.5,7.2,7,6.6,6.2,6];
 const t=tube(sp,w,48);
 for(let i=6;i<44;i+=3){const a=t.L[i],b=t.R[i],up=a[1]<b[1]?a:b,s0=t.s[i],nx=up[0]-s0[0],ny=up[1]-s0[1],l=hypot(nx,ny),ux=nx/l,uy=ny/l,h=4+((i/3)%2)*1.6;
  S(pC([up[0]-uy*2.2,up[1]+ux*2.2,'k',up[0]+ux*h-uy*1.5,up[1]+uy*h+ux*1.5,up[0]+uy*2.2,up[1]-ux*2.2]),al(c2,.9),{d:.5,e:0,lw:1,ol,rim:0})}
 serpBody(sp,w,c1,bl,{sc:0,ss:4,pat:t=>{g.save();g.shadowColor=c2;g.shadowBlur=5;for(let i=3;i<44;i+=4){const a=t.L[i],b=t.R[i];L([a[0],a[1],(a[0]+b[0])/2+1,(a[1]+b[1])/2],al(c2,.95),2.1)}g.restore()}});
 // Schwanzspitze als Stecker
 S(pP(tr([-2.6,-2,2.6,-2,2.6,2.4,-2.6,2.4],94.6,41,.1)),'#3a3a48',{d:.5,lw:1});L([93.4,39,93,35.4],'#c8c8d8',1);L([95.8,39,96.2,35.6],'#c8c8d8',1);
 // Kopf: stolz, zufrieden
 serpHead(33,19,8.6,c1,{jc:bl,ic:c2,m:1,eg:c2,sc:0,pup:'r',top:()=>{[0,1,2].forEach(i=>S(pC([37+i*2.4,15,'k',42+i*3,6+i*3,43+i*2,17+i*1.6]),c2,{d:.6,lw:1.2}))}});
 L([20.4,22.4,25,24.4,31,23.6,35,21],ol,1.1);blush(31,22.6,2.2);
 // Entladungen und Strahlen der Birne
 for(let i=0;i<10;i++){const a=i/10*TAU;g.save();g.strokeStyle=al('#fff4b0',.7);g.lineWidth=.9;g.lineCap='round';g.beginPath();g.moveTo(54+cos(a)*24,44+sin(a)*24);g.lineTo(54+cos(a)*(28+i%2*4),44+sin(a)*(28+i%2*4));g.stroke();g.restore()}
 bolt([12,28,16,34,10,36,16,44]);bolt([70,88,76,84,80,90],1);bolt([84,16,80,22,86,24,82,30],1);bolt([12,52,10,60,14,64],.9)};

// 54 Dämmerfux – liegt wie eine Sphinx vor der untergehenden Sonne
D[54]=({c1,c2,c3})=>{const dk=sh(c1,-.3),dusk='#f08a5a',cream='#d8c8f0';
 glow(54,70,44,'#ffb060',.5);
 g.save();g.beginPath();g.rect(0,0,96,85);g.clip();S(pE(54,86,35,35),'#ffc860',{d:2.4,lw:1.2,ol:'#c8603a',in:()=>{soft(54,92,36,22,'#f0607a',.8);soft(44,60,9,6,'#fff6c0',.6)}});g.restore();
 for(let i=0;i<3;i++)L([8+i*5,86.5+i*2,90-i*5,86.5+i*2],al('#ffb878',.75-i*.2),1.3-i*.3);
 // Schweif im Bogen über dem Rücken, Spitze glüht
 const tl=[72,76,84,74,88,60,82,47,70,47];
 S(pT(tl,[4,7,8,6.5,2]),c1,{d:2.4,sc:c2,in:()=>{const q=g.createLinearGradient(80,78,76,44);q.addColorStop(0,al(c1,0));q.addColorStop(.45,al('#c86aa0',.7));q.addColorStop(1,al(dusk,1));g.fillStyle=q;g.fillRect(56,34,40,50);furTex(64,40,94,78,24,c2,.45,3,-1.4);soft(74,47,6,5,'#ffe0a0',.8)}});
 spark(69,45,3.4,c3);
 // liegender Körper
 S(pC([34,68,48,60,64,61,76,68,78,80,66,86,40,86,32,80]),c1,{d:3,sc:c2,in:()=>{soft(52,86,18,5,cream,.55);furTex(36,62,76,84,26,c2,.45,2.6,.3);L([44,64,56,62,68,65],al(dusk,.5),1.2)}});
 haunch(66,76,9,8,c1,{in:()=>furTex(58,70,76,84,8,c2,.4)});
 S(pE(64,85,8,2.8),c1,{d:.8,lw:1.4});
 // gekreuzte Vorderpfoten
 S(pT([42,78,30,83,16,84],[4,3.4,3]),dk,{d:1});S(pE(15,84.5,3.6,2.3),'#2a2440',{d:.5,lw:1.2});
 S(pT([46,80,32,86,20,81],[4.2,3.6,3.2]),c1,{d:1.2});S(pE(19,81.5,3.8,2.4),'#2a2440',{d:.5,lw:1.2});
 // Brustfell
 S(pC([28,62,'k',27,72,33,69,'k',34,77,40,70,'k',44,75,46,62]),cream,{d:.8,lw:1.4});
 beastHead(33,50,12.5,c1,{sn:.42,el:1.5,elean:-.05,ec:c1,ei:dusk,ic:c3,m:1,er:.26,mz:cream,cheek:.45,cc:cream,pup:'s',earTuft:1,fang:1,
  mo:[18,55,24,58,32,55],pat:()=>{S(pC([33,39,'k',37,44,33,47,'k',29,44]),dusk,{lw:0,d:0,e:0,rim:0})}});
 for(let i=0;i<5;i++)spark(8+R()*40,10+R()*24,.6+R()*.7,'#fff0c0')};
// 55 Finstervulp – thront unter der Mondsichel, drei Sternenschweife gefächert
D[55]=({c1,c2,c3})=>{const dk=sh(c1,-.3),ic=c2,wh=mix(ic,'#ffffff',.4);
 glow(56,40,44,c3,.22);gsh(50,28);
 // Mondsichel
 g.save();g.shadowColor=c3;g.shadowBlur=8;F(pC([58,2,'k',68,6,70,16,64,24,'k',56,26,62,20,63,12]),'#f4fbff');g.restore();
 // drei Schweife als Fächer
 const tail=(sp,w)=>{S(pT(sp,w),c1,{d:2.2,in:()=>{const q=g.createLinearGradient(sp[0],sp[1],sp[sp.length-2],sp[sp.length-1]);q.addColorStop(.2,al(c1,0));q.addColorStop(1,al(ic,1));g.fillStyle=q;g.fillRect(0,0,96,96);furTex(50,4,96,84,16,'#ffffff',.4,3,-1.3);for(let i=0;i<6;i++)el(g,54+R()*40,8+R()*60,.6,.6,'#ffffff')}});const n=sp.length;spark(sp[n-2],sp[n-1],3.6,'#ffffff')};
 tail([64,74,78,70,90,56,93,38],[4,7,7,1.6]);tail([62,72,72,58,80,36,76,14],[4,7.5,7.5,1.6]);tail([60,72,62,54,62,34,52,16],[4,6.5,6.5,1.6]);
 // sitzender Körper
 S(pC([40,46,52,46,62,58,66,74,60,86,38,86,32,74,34,58]),c1,{d:3.2,in:()=>{furTex(34,50,64,84,30,'#000000',.28,3,.4);for(let i=0;i<9;i++)el(g,42+R()*20,56+R()*26,.5,.5,'#ffffff');
  [[46,60],[54,64],[50,72],[58,76],[52,80]].reduce((a,b)=>{L([a[0],a[1],b[0],b[1]],al(c3,.7),.5);spark(b[0],b[1],1,'#ffffff');return b})}});
 haunch(56,78,9,8,c1,{in:()=>furTex(48,72,64,84,8,'#000000',.3)});S(pE(54,86,8,2.8),c1,{d:.8,lw:1.4});
 S(pT([38,60,36,74,34,84],[3.6,3.2,3]),dk,{d:1});S(pT([44,60,44,74,42,84],[4,3.6,3.2]),c1,{d:1.2});
 [[33,85.5],[41,85.5]].forEach(([x,y])=>{S(pE(x,y,4,2.4),wh,{d:.5,lw:1.2});for(let k=0;k<3;k++)claw(x-3+k*1.8,y+.6,1.7,1.6,'#e8f8ff')});
 // Eiskragen
 S(pC([28,44,40,40,52,46,54,56,'k',50,66,46,58,'k',42,70,38,60,'k',32,68,32,58,'k',24,60,26,50]),ic,{d:2,in:()=>furTex(24,40,54,68,26,'#ffffff',.6,4,1.4)});
 for(let i=0;i<5;i++)crys(38+i*4,42+i*.6,7+(i%2)*4,1.5,.2+i*.22,mix(ic,'#ffffff',.3),{gl:i==2});
 beastHead(30,32,11.5,c1,{sn:.6,el:1.45,elean:.3,ec:c1,ei:ic,ic:c3,m:2,mz:wh,cheek:.45,cc:ic,pup:'s',earTuft:1,ey:.16,
  pat:()=>{spark(31,23,2.4,c3);L([24,26,31,23,38,26],al(c3,.8),.7)},top:()=>{for(let i=0;i<3;i++)L([10-i*2,36+i*2,5-i*2,35+i*2.6],al('#e8f8ff',.6),.7);soft(6,38,5,3,'#e8f8ff',.45)}});
 for(let i=0;i<10;i++)spark(6+R()*86,4+R()*56,.5+R()*1,R()>.5?'#ffffff':c3)};
// Fledermausflügel: Schulter, Handgelenk, Fingerspitzen
function batWing(sx,sy,wx,wy,tips,c,mc,o={}){const p=[sx,sy,wx,wy];tips.forEach((t,i)=>{p.push('k',t[0],t[1]);const n=tips[i+1]||o.end;if(n){p.push((t[0]+n[0])/2+(o.sc??0)*(wx-((t[0]+n[0])/2))*.25,(t[1]+n[1])/2+(o.sc??0)*(wy-((t[1]+n[1])/2))*.25)}});p.push('k',o.end[0],o.end[1]);
 S(pC(p),mc,{d:2.5,lw:1.6,ol:o.ol,in:()=>{soft(wx,wy,30,30,'#ffffff',.12);if(o.inn)o.inn()}});
 tips.forEach(t=>S(pT([wx,wy,(wx+t[0])/2,(wy+t[1])/2,t[0],t[1]],[1.6,1.1,.4]),c,{d:.6,e:.3,lw:1.2,ol:o.ol}));
 S(pT([sx,sy,(sx+wx)/2,(sy+wy)/2-2,wx,wy],[4,3,2.2]),c,{d:1.2,ol:o.ol});claw(wx-1,wy-1.5,-1.8,2.4,'#e8e0f0')}
// 56 Nyxarok – sitzt reglos, Schwingen wie ein Mantel; über ihm schwebt die Pause
D[56]=({c1,c2,c3})=>{const gl=c3,ol='#07050f',mb=mix(c1,c2,.55),ice='#cfeeff';
 glow(50,46,42,'#5a4ab0',.35);soft(50,88,40,5,'#0a0618',.5);
 const neb=(x0,y0,x1,y1)=>{for(let i=0;i<5;i++)soft(x0+R()*(x1-x0),y0+R()*(y1-y0),6+R()*8,5+R()*6,R()>.5?'#6a4ad0':gl,.25);for(let i=0;i<22;i++)el(g,x0+R()*(x1-x0),y0+R()*(y1-y0),.25+R()*.4,.25+R()*.4,al('#ffffff',.5+R()*.5))};
 const rune=p=>{g.save();g.shadowColor=gl;g.shadowBlur=5;L(p,gl,.9);L(p,'#ffffff',.3);g.restore()};
 // erstarrte Klangwellen
 for(let i=0;i<3;i++){g.save();g.strokeStyle=al(gl,.4-i*.1);g.lineWidth=.8;g.setLineDash([3,3]);g.beginPath();g.arc(50,50,34+i*5,PI*1.1,PI*1.9);g.stroke();g.restore()}
 // Mantel-Schwingen (hängen herab)
 tatWing(46,44,20,34,[[5,52],[8,70],[20,84]],[40,72],sh(c1,-.25),sh(mix(mb,'#7a6ae0',.2),-.25),{ol,inn:()=>neb(4,34,46,86)});
 tatWing(58,42,82,28,[[95,46],[93,66],[82,84]],[62,72],c1,mix(mb,'#7a6ae0',.25),{ol,inn:()=>neb(56,28,96,86)});
 // Schweif vorn herum gelegt
 const tl=[64,80,80,90,60,92,38,90,22,86,12,76];const tw=[6,5.2,4.6,3.6,2.4,1.2];
 S(pT(tl,tw,40),c1,{d:2.2,ol,in:()=>{neb(10,74,82,94);scales(10,74,84,94,2.8,'#000000',.25)}});
 crys(12,76,8,1.7,-.5,ice,{gl:1});
 // aufrechter Körper
 S(pC([42,42,56,40,66,52,68,70,62,84,42,84,36,70,38,52]),c1,{d:4,ol,in:()=>{neb(36,40,68,84);
  S(pC([40,50,48,52,52,66,50,84,40,84,36,68]),mix(c1,gl,.3),{lw:0,d:1,e:0,rim:0,in:()=>{for(let i=0;i<7;i++)L([36,54+i*4.6,52,55+i*4.6],al(ol,.5),.6)}});scales(52,42,70,84,3.2,'#000000',.22)}});
 rune([56,54,60,58,56,62,60,66]);rune([60,72,63,76]);
 // Rückenkristalle
 for(let i=0;i<5;i++)crys(60+i*2,43+i*8,8-(i%2)*2,1.8,.9+i*.12,mix(gl,'#ffffff',.18),{gl:i%2});
 // Hinterlauf + gefaltete Arme
 haunch(58,76,8,8,c1,{ol:al(ol,.7),in:()=>scales(50,68,66,84,2.8,'#000000',.25)});
 S(pE(52,85,8,3),c1,{d:.8,lw:1.4,ol});for(let k=0;k<3;k++)claw(45+k*3,86,1.9,2.6,ice);
 S(pT([48,54,42,64,46,72],[3.6,3,2.6]),sh(c1,-.2),{d:.8,ol});S(pT([54,56,46,68,38,70],[4,3.4,2.8]),c1,{d:1,ol});for(let k=0;k<3;k++)claw(36,68.5+k*1.6,2.9,2.4,ice);
 // Hals, gesenkter Kopf
 const nk=[50,46,44,38,40,30,36,26];
 S(pT(nk,[8,6.6,5.8,5.2]),c1,{d:2.2,ol,in:()=>{neb(30,20,56,50);scales(30,20,56,50,2.6,'#000000',.22)}});
 for(let i=0;i<3;i++){const s=samp(nk,4)[i+1];crys(s[0]+5,s[1]-2,6-i*.4,1.4,.7,mix(gl,'#ffffff',.25))}
 g.save();g.translate(32,25);g.rotate(-.22);
 dragonHead(0,0,9.4,c1,{ol,jc:mix(c1,gl,.3),ic:gl,eg:gl,m:3,solid:1,mc:'#2a4a8a',fc:sh(c1,.1),
  back:()=>{crys(6,-5,13,2,.55,ice,{gl:1});crys(3,-6,15,2.2,.25,mix(gl,'#ffffff',.4),{gl:1});crys(-1,-6,11,1.8,-.05,ice);crys(9,-2,9,1.6,.95,mix(gl,'#ffffff',.3))},
  top:()=>{rune([-10,-2,-6,-4,-2,-3])}});g.restore();
 // die Pause
 g.save();g.shadowColor=gl;g.shadowBlur=9;g.strokeStyle=al(gl,.75);g.lineWidth=1;g.beginPath();g.arc(62,16,11,0,TAU);g.stroke();
 [58,66].forEach(x=>{L([x,10,x,22],gl,3.6);L([x,10,x,22],'#ffffff',1.6)});g.restore();
 for(let i=0;i<12;i++)spark(4+R()*88,2+R()*60,.4+R()*.9,R()>.4?'#ffffff':gl)};
// 57 Aeonir – reckt sich wie ein Notenschlüssel und singt den ersten Ton
D[57]=({c1,c2,c3})=>{const gd=c2,pk=c3,ol=sh(mix(c2,'#4a2010',.65),-.45),cr=c1,lgd=mix(gd,'#fff6c8',.45);
 glow(48,44,44,'#fff0b0',.5);soft(52,90,28,4,'#2a1a10',.3);
 // Notenlinien als Lichtbänder
 for(let i=0;i<5;i++){const y=30+i*9;L([2,y+6,30,y-2,66,y+4,94,y-4],al('#fff6d0',.5),.7)}
 // Flügel
 fwing(50,44,-2.75,24,32,sh(cr,-.12),sh(pk,-.15),9,{side:-1,fan:1.2,tilt:.1,ol,cc:mix(cr,gd,.4)});
 fwing(56,44,-.55,28,38,cr,pk,11,{side:1,fan:1.5,tilt:.06,ol,cc:mix(cr,gd,.45)});
 // Körper: Notenschlüssel-Schwung
 const sp=[40,24,50,32,58,44,56,58,44,66,36,76,44,87,60,86,68,76,60,68];const w=[5,6,7,8,8.2,7.6,6.4,5,3.4,1.8];
 const t=tube(sp,w,46);
 [[60,68,-2.6,16,pk],[60,68,-2.1,18,gd],[60,68,-1.6,15,lgd],[60,68,-3.1,13,pk]].forEach(([x,y,a,l,c])=>feather(x,y,l,3,a,c,{lw:1.1,ol}));
 S(pT(sp,w,46),cr,{d:3.6,ol,in:()=>{g.save();g.translate(-1.6,2);F(pT(sp,w.map(v=>v*.6),46),lgd);g.restore();
  g.strokeStyle=al(ol,.35);g.lineWidth=.5;for(let i=2;i<46;i+=2){const a=t.L?t.L[i]:t.R[i],b=t.s[i];g.beginPath();g.moveTo(b[0]-1.6,b[1]+2);g.lineTo(a[0]-1.6,a[1]+2);g.stroke()}
  scales(0,0,96,96,3,gd,.35);soft(54,46,10,10,'#ffffff',.35)}});
 for(let i=3;i<40;i+=3){const a=t.R[i],b=t.s[i],nx=a[0]-b[0],ny=a[1]-b[1],l=hypot(nx,ny),ux=nx/l,uy=ny/l,h=3.5+((i/3)%2)*2.5;S(pC([a[0]-uy*2-ux,a[1]+ux*2-uy,'k',a[0]+ux*h+uy*2.5,a[1]+uy*h-ux*2.5,a[0]+uy*2-ux,a[1]-ux*2-uy]),(i/3)%2?pk:gd,{d:.6,e:.4,lw:1,ol,rim:0})}
 // Klauen wie zum Dirigieren erhoben
 [[50,46,40,48,34,42],[52,52,42,58,34,56]].forEach((p,i)=>{S(pT(p,[2.6,2,1.6]),i?cr:sh(cr,-.12),{d:.8,lw:1.3,ol});for(let k=0;k<3;k++)claw(p[4]-1,p[5]-1.5+k*1.5,2.9,1.8,gd)});
 // Kopf, zum Himmel gereckt, singend
 g.save();g.translate(36,20);g.rotate(.5);
 dragonHead(0,0,9,cr,{ol,jc:lgd,ic:'#e0508a',m:0,pup:'r',fc:gd,mc:'#ff7aa8',
  back:()=>{for(let i=0;i<5;i++)feather(4,-6,12+i*2.4,2.2,-1.2+i*.32,i%2?pk:gd,{lw:1,ol});horn([2,-6,8,-14,16,-18],1.8,gd,{rs:3});horn([6,-4,14,-10,22,-10],1.5,lgd,{rs:3})}});g.restore();
 // Klangringe + Noten aus dem Maul
 for(let i=0;i<4;i++){g.save();g.strokeStyle=al('#fff6d0',.9-i*.18);g.lineWidth=1.3-i*.2;g.shadowColor='#ffcf60';g.shadowBlur=5;g.beginPath();g.arc(18,12,5+i*4.5,PI*.75,PI*1.75);g.stroke();g.restore()}
 const note=(x,y,s,c)=>{g.save();g.shadowColor='#ffffff';g.shadowBlur=4;el(g,x,y,s,s*.75,c,0,-.4);L([x+s*.85,y,x+s*.85,y-s*3.2,x+s*2.2,y-s*2.4],c,s*.45);g.restore()};
 note(8,30,2.4,pk);note(22,4+3,2,gd);note(4,8,1.8,'#ffffff');
 for(let i=0;i<14;i++)spark(4+R()*88,2+R()*82,.5+R()*1.2,R()>.5?'#ffffff':R()>.5?pk:'#ffe08a')};
// Stachelfeld: Stacheln entlang eines Bogens
function quills(cx,cy,rx,ry,a0,a1,n,len,c,o={}){for(let i=0;i<n;i++){const t=i/(n-1),a=a0+(a1-a0)*t+(R()-.5)*.08,x=cx+cos(a)*rx,y=cy+sin(a)*ry,l=len*(o.lv?(1-o.lv/2+R()*o.lv):1),aa=a+(o.sweep??.35);
 const w=o.w??2.2;S(pC([x+cos(aa+1.57)*w,y+sin(aa+1.57)*w,'k',x+cos(aa)*l,y+sin(aa)*l,x-cos(aa+1.57)*w,y-sin(aa+1.57)*w]),i%2?c:sh(c,.12),{d:w*.5,e:w*.3,lw:o.lw??1.2,ol:o.ol,rim:0,post:o.tip&&(()=>{el(g,x+cos(aa)*l*.92,y+sin(aa)*l*.92,w*.9,w*.9,o.tip)})})}}
// Drachenkopf nach links: langer Schädel, Brauenwulst, leicht offener Kiefer
function dragonHead(x,y,s,c,o={}){const ol=o.ol||OL(c),jc=o.jc||LIT(c);
 if(o.back)o.back();
 // Unterkiefer
 S(pC([x-s*1.55,y+s*.5,x-s*.6,y+s*.52,x+s*.5,y+s*.62,x+s*.2,y+s*.95,x-s*.6,y+s*.98,x-s*1.35,y+s*.8]),jc,{d:s*.15,e:s*.08,ol,lw:1.6});
 S(pC([x-s*1.6,y+s*.42,x-s*.4,y+s*.45,x+s*.2,y+s*.6,x-s*.5,y+s*.78,x-s*1.4,y+s*.66]),'#1a0a1e',{d:0,e:0,lw:0,rim:0,in:()=>soft(x-s*.7,y+s*.62,s*.8,s*.2,o.mc||'#7a2a5a',.8)});
 for(let i=0;i<4;i++)fang(x-s*(1.45-i*.32),y+s*.4,s*.16,s*.06,.05);
 S(pC([x+s*1.05,y-s*.1,x+s*.75,y-s*.6,x+s*.15,y-s*.82,x-s*.35,y-s*.72,'k',x-s*.55,y-s*.55,x-s*1.4,y-s*.32,x-s*1.9,y-s*.08,x-s*2.02,y+s*.15,x-s*1.75,y+s*.44,x-s*.5,y+s*.46,x+s*.4,y+s*.62,x+s*.9,y+s*.35]),c,{d:s*.18,e:s*.1,ol,in:()=>{
  S(pC([x-s*1.95,y+s*.2,x-s*1.2,y+s*.3,x-s*.2,y+s*.34,x+s*.6,y+s*.5,x+s*.4,y+s*.7,x-s*1.6,y+s*.6]),jc,{lw:0,d:s*.06,e:0,rim:0});if(o.pat)o.pat()}});
 // Brauenwulst + Nüster
 S(pC([x-s*1.1,y-s*.42,x-s*.55,y-s*.68,x+s*.1,y-s*.62,x-s*.1,y-s*.4,x-s*.7,y-s*.32]),sh(c,-.12),{d:s*.08,e:s*.06,lw:1.2,ol});
 S(pC([x-s*1.82,y-s*.12,x-s*1.6,y-s*.2,x-s*1.58,y-s*.04]),'#120818',{d:0,e:0,lw:.6,ol,rim:0});
 L([x-s*1.4,y-s*.1,x-s*.9,y-s*.05],al(ol,.5),.6);
 eye(x-s*.98,y-s*.22,s*.15,{far:1,ic:o.ic,m:o.m??2,sk:sh(c,-.12),pup:o.pup??'s',glow:o.eg,solid:o.solid});
 eye(x-s*.35,y-s*.2,s*.2,{ic:o.ic,m:o.m??2,sk:sh(c,-.12),pup:o.pup??'s',glow:o.eg,h:.9,solid:o.solid});
 // Wangen-Stacheln
 for(let i=0;i<3;i++)S(pC([x+s*(.55+i*.08),y+s*(.15+i*.18),'k',x+s*(1.35+i*.1),y+s*(.15+i*.3),x+s*(.5+i*.08),y+s*(.35+i*.18)]),o.fc||sh(c,-.1),{d:.5,lw:1.1,ol});
 if(o.top)o.top()}
// zerrissene Flughautschwinge
function tatWing(sx,sy,wx,wy,tips,end,c,mc,o={}){const p=[sx,sy,wx,wy],ol=o.ol;
 const all=[...tips,end];for(let i=0;i<tips.length;i++){const t=all[i],n=all[i+1];p.push('k',t[0],t[1]);
  const mx=(t[0]+n[0])/2,my=(t[1]+n[1])/2,ix=mx+(wx-mx)*.32,iy=my+(wy-my)*.32;
  for(let k=1;k<=3;k++){const u=k/4,bx=t[0]+(ix-t[0])*u*1.6,by=t[1]+(iy-t[1])*u*1.6,qx=(u<.5?t[0]+(ix-t[0])*u*2:ix+(n[0]-ix)*(u-.5)*2),qy=(u<.5?t[1]+(iy-t[1])*u*2:iy+(n[1]-iy)*(u-.5)*2);
   if(k==2&&R()<.8){p.push('k',qx+(R()-.5)*2,qy+(R()-.5)*2,'k',qx+(wx-qx)*.12,qy+(wy-qy)*.12)}else p.push(qx,qy)}}
 p.push('k',end[0],end[1]);
 S(pC(p),mc,{d:3,lw:1.6,ol,sc:o.sc,in:()=>{const q=g.createRadialGradient(wx,wy,2,wx,wy,46);q.addColorStop(0,al(mc,0));q.addColorStop(1,al(o.edge||'#7ae0ff',.45));g.fillStyle=q;g.fillRect(0,0,96,96);if(o.inn)o.inn()}});
 tips.forEach((t,i)=>S(pT([wx,wy,(wx+t[0])/2+(i-1)*1.2,(wy+t[1])/2,t[0],t[1]],[1.7,1.1,.35]),c,{d:.6,e:.3,lw:1.2,ol}));
 S(pT([sx,sy,(sx+wx)/2+(wy-sy)*.12,(sy+wy)/2-(wx-sx)*.12,wx,wy],[4.2,3,1.8]),c,{d:1.2,ol});claw(wx-.5,wy-1.8,-1.9,2.8,o.cc||'#e8f4ff')}
// angelegter Flügel
function foldWing(x,y,len,a,c,ct,o={}){const w=len*.24;
 for(let i=4;i>=0;i--){const b=a+(i-2)*.07;feather(x+cos(a)*len*.3+cos(a+1.57)*(i-2)*w*.25,y+sin(a)*len*.3+sin(a+1.57)*(i-2)*w*.25,len*(.62+.05*i),w*.45,b,i%2?ct:sh(ct,.1),{lw:1.1,ol:o.ol,in:o.fin&&(()=>o.fin(x+cos(a)*len*.3,y+sin(a)*len*.3,len*(.62+.05*i),b))})}
 S(pC(tr([-w*.3,0,len*.15,-w,len*.5,-w*.75,len*.62,0,len*.45,w*.8,len*.1,w*.9],x,y,a)),c,{d:w*.3,e:w*.2,lw:1.4,ol:o.ol,in:()=>{for(let r=0;r<3;r++)for(let k=0;k<4;k++){const p=tr([len*(.12+r*.14),-w*.6+k*w*.42],x,y,a);g.save();g.strokeStyle=al(OL(c),.4);g.lineWidth=.55;g.beginPath();g.arc(p[0],p[1],w*.28,a+.3,a+2.6);g.stroke();g.restore()}}})}
// Platzhalter für noch nicht gezeichnete Arten
function fallback(sp){gsh(48,20);S(pE(48,66,18,20),sp.c1,{d:3});eye(40,62,4,{far:1});eye(50,62,4.4,{})}
const FIT={2:[0.8,0,0],4:[0.95,0,0],5:[0.86,-2,0],7:[1,-3,0],8:[0.979,-4.9,-3],10:[0.958,-1.0,0],13:[0.8,-1,0],16:[0.9,-2,-1],20:[0.9,3,-5],27:[0.92,0,-2],33:[0.88,-3,-4],36:[0.92,0,0],18:[1,-3,0],30:[0.892,2.2,0],34:[0.979,0,0],37:[0.925,0,0],39:[0.86,3,0],43:[0.92,0,0],45:[0.93,0,0],47:[0.985,0.8,0],51:[0.915,-3.8,0],53:[1,-1.5,0],54:[0.93,0,0],55:[0.95,0,0],56:[0.929,0,0],57:[0.833,0,0]};
function paint(G,sp,id){g=G;R=rng(id*7919+13);ES=EST[id]||null;g.save();g.lineJoin=g.lineCap='round';const f=FIT[id];if(f){g.translate(48+f[1],88+f[2]);g.scale(f[0],f[0]);g.translate(-48,-88)}(D[id]||fallback)(sp,id);g.restore();ES=null}
return{paint,D,FIT,EST,K:{S,L,F,pE,pC,pT,pP,pM,tr,samp,tube,soft,gsh,glow,spark,hl,eye,claw,fang,leg,paw,hleg,fleg,haunch,horn,crys,fire,leafS,feather,strands,furTex,scales,spots,nose,blush,beastHead,birdHead,dragonHead,serpHead,serpBody,batWing,tatWing,fwing,foldWing,quills,ghostP,mix,al,OL,LIT,get g(){return g},get R(){return R}}}})();
function paintMon(g,sp,id){_AM.paint(g,sp,id)}
const _mi={};
const MMAT={blob:'wet',quad:'fur',snake:'scale',bird:'feather',bug:'scale',rock:'rock',biped:'wet',ghost:'ghost',fish:'scale',dragon:'scale'};
const MMT={1:'leaf',5:'rock',6:'ice',8:'ghost'},MGLOW=[0,.12,.6,.1,.55,0,.25,.1,.3,.6,.2];
function monMat(id){const sp=SP[id],k=sp.k;if(k=='quad'||k=='bird')return sp.t1==6?'fur':k=='bird'?'feather':'fur';if(k=='blob'||k=='biped')return MMT[sp.t1]||(sp.t1==2?'rock':sp.t1==7||sp.t1==9||sp.t1==4?'soft':'wet');if(k=='rock')return sp.t1==6?'ice':'rock';return MMAT[k]||'soft'}
function monImg(id){if(_mi[id])return _mi[id];const sp=SP[id],c=mk(96,96,g=>paintMon(g,sp,id));return _mi[id]=FX.relight(c,{mat:monMat(id),tex:.45,rim:sh(TC[sp.t1],.55),rimS:.6,glow:Math.max(MGLOW[sp.t1],sp.t2>=0?MGLOW[sp.t2]*.8:0),seed:id*13})}
