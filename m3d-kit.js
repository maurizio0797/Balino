'use strict';
// ===== Bausteine für die Arten 028–135 =====
if(M3.ok)(()=>{const T=M3.T,{E,R,V,chain,ball,blade,tube,web,shard,pic}=T,{sin,cos,PI,abs,max,min,hypot,atan2}=Math,{lf,mir,atk,jump,pls}=M3.H,{qb,qlegs}=M3.Q;
// Vierbeiner-Rumpf: Brustkorb, Taille, Becken, Hals und gelenkige Beine
function quad(m,o){const{h,L,w,nk,hd,ch=[.17,.2,.22],hp=[.14,.16,.2],nr=[.12,.1]}=o;qb(m,o);const F=m.body([E('ch',[0,h+.02,L*.62],ch,.1),E('hip',[0,h+.0,-L*.72],hp,.11),R('hip',[0,h+.02,L*.35],[0,h+.02,-L*.5],min(ch[0],ch[1])*.82,min(hp[0],hp[1])*.86,.1),R('nk',nk.map((v,i)=>i==1?v-.02:v),[hd[0],hd[1]-.02,hd[2]-.02],nr[0],nr[1],.09),...qlegs(o),...(o.x||[])],{c:o.c,res:o.res||92,tex:o.tex||.13,fur:o.fur==null?1:o.fur,gloss:o.gloss,paint:o.paint,wk:o.wk,disp:o.disp});return F}
// Kopf: Schädel, Schnauze [dy0,dz0,dy1,dz1,r0,r1], Wangenbüschel, Brauen
function head(m,o){const[X,Y,Z]=o.at,b=o.b||'hd',P=[E(b,o.at,o.r,.05)];if(o.sn){const s=o.sn;P.push(R(b,[X,Y+s[0],Z+s[1]],[X,Y+s[2],Z+s[3]],s[4],s[5],o.sk||.07))}if(o.ck)P.push(...mir(s=>[R(b,[s*o.ck[0]*.55,Y+o.ck[1]+.04,Z+o.ck[2]+.06],[s*o.ck[0],Y+o.ck[1],Z+o.ck[2]],o.ck[3]||.07,.01,.05),R(b,[s*o.ck[0]*.6,Y+o.ck[1]-.02,Z+o.ck[2]+.07],[s*o.ck[0]*.86,Y+o.ck[1]-.09,Z+o.ck[2]+.02],(o.ck[3]||.07)*.85,.008,.05)]).flat());if(o.br)P.push(...mir(s=>E(b,[s*o.br[0],Y+o.br[1],Z+o.br[2]],o.br[3]||[.08,.03,.06],.03,[0,0,s*(o.br[4]||.3)])));
 return m.body([...P,...(o.x||[])],{c:o.c,res:o.res||66,tex:o.tex||.11,fur:o.fur==null?1:o.fur,gloss:o.gloss,water:o.water,paint:o.paint,disp:o.disp})}
// Haarbüschel: [[Ansatz],[Richtung],Länge,Breite]
const tuft=(m,b,L,c,o={})=>m.add(b,L.map(([p,d,l,w])=>lf([p,[p[0]+d[0]*l*.5,p[1]+d[1]*l*.5+(o.up||0),p[2]+d[2]*l*.5],[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l]],w,o.n||[d[1]*.3+.01,.4,1],{th:o.th||.02,n:o.seg||7,m:5})),{c,fur:1,...o.mt});
// Latzkragen aus gestaffelten Büscheln
const bib=(m,b,y,z,rx,c,rows=2,o={})=>{const L=[];for(let r=0;r<rows;r++)for(let i=-2;i<=2;i++){const l=(o.l||.22)*(1-abs(i)*.12),X=i*rx*.42,Y=y-r*(o.st||.1),Z=z-abs(i)*rx*.2-r*(o.sz||.015);L.push(blade([[X,Y,Z],[X*1.3+i*.01,Y-l*.5,Z+l*.14],[X*1.25,Y-l,Z+l*.06]],t=>(o.w||.062)*(1-t)*(.75+t*1.1),[i*.25,.3,1],{th:.026,n:7,m:5}))}m.add(b,L,{c,fur:1})};
// Tuchkörper: hohler, gewellter Saum. bones h0..h3 bewegen den Saum
function cloth(m,o){if(o.x)o.x=o.x.flat(9);const{b='body',top,bot,R:Rf,n=7,am=.08,fold=.05,yh,zs=1,c}=o;for(let i=0;i<4;i++){const a=i*PI/2+PI/4;m.b('h'+i,b,[cos(a)*Rf(bot+.1)*.6,yh,sin(a)*Rf(bot+.1)*.6*zs])}
 const f=(x,y,z)=>{const a=atan2(z,x),u=max(0,min(1,(yh-y)/(yh-bot))),r=max(.001,Rf(y))*(1+fold*sin(a*n+y*2)*u),q=hypot(x,z/zs),hem=bot+am*(1+sin(a*n+1.1))*.5+(o.jag?am*.8*abs(((a*n/PI+9)%2)-1):0);let d=(q-r)*.72;if(y>top)d=hypot(max(0,q-0),y-top)-.0;d=max(d,y-top);const inn=(r-.055-max(0,y-yh)*2.6-q)*.72;d=max(d,inn);return max(d,(hem-y)*.8)};
 const wf=(x,y,z)=>{const u=max(0,min(1,(yh-y)/(yh-bot))),w=[[b,1-u*.85]];const a=atan2(z/zs,x);for(let i=0;i<4;i++){const d=Math.cos(a-(i*PI/2+PI/4));if(d>0)w.push(['h'+i,u*d*d])}for(const p of o.x||[])if(p.b!=b)w.push([p.b,3*Math.exp(-34*max(0,p.f(x,y,z)))]);return w};
 return m.body([{b,k:.05,bb:[[0,(top+bot)/2,0],o.bb||max((top-bot)*.62,Rf(bot+.05)*1.25)],f},...(o.x||[])],{c,res:o.res||84,tex:.14,tf:5,paint:o.paint,wf,op:o.op,water:o.water,em:o.em})}
const hem=(B,t,k=1,s=1.7)=>{for(let i=0;i<4;i++)if(B['h'+i]){B['h'+i].rotation.x=.16*k*sin(t*s+i*1.4);B['h'+i].rotation.z=.16*k*cos(t*s*.9+i*1.7)}};
// Schlange: liegende Schlinge plus aufgerichteter Hals
function serp(m,o){const co=M3.Q.snake(m,o.coil,{}),N=o.neck;N.forEach((p,i)=>m.b('n'+(i+1),i?'n'+i:'root',p.slice(0,3)));const last='n'+N.length;m.b('hd',last,o.hd);const nb=N.map((p,i)=>[...p.slice(0,4),'n'+(i+1)]),c=T.curve(N),L=[];for(let i=0;i<=60;i++){const p=c.getPoint(i/60),t=c.getTangent(i/60);L.push([p,t])}
 const fn=[],q=V(),n=N.length-1;for(let i=0;i<n*4;i++){const a=c.getPoint(i/n/4),b=c.getPoint((i+1)/n/4),u=i/4,j=min(n-1,u|0),ra=N[j][3]+(N[j+1][3]-N[j][3])*(u-j),rb=N[j][3]+(N[j+1][3]-N[j][3])*(u-j+.25);fn.push(R('n'+(1+Math.round(u)),a.toArray(),b.toArray(),ra,rb,.03))}
 // Vorderseite des Halses >0, dazu Lauflänge
 const front=(x,y,z)=>{let b=9,k=0;for(let i=0;i<=60;i++){const p=L[i][0],d=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2;if(d<b){b=d;k=i}}const[p,t]=L[k],l=hypot(t.y,t.z)||1;return[((y-p.y)*-t.z+(z-p.z)*t.y)/l,k/60,Math.sqrt(b)]};
 return{ps:[...co.ps,...fn],near:co.near,front}}
const serpA=(B,t,n,w=1.6,k=1)=>{for(let i=1;i<=n;i++){B['n'+i].rotation.z=.07*k*sin(t*w-i*.7);B['n'+i].rotation.y=.04*k*sin(t*w*.8-i)}for(let i=1;i<9;i++)if(B['s'+i])B['s'+i].rotation.y=.055*k*sin(t*w-i*.8);B.hd.rotation.z=-.12*k*sin(t*w-n*.5)};
const serpAtk=(B,p,n,o={})=>{const k=atk(p),f=max(0,k);for(let i=1;i<=n;i++)B['n'+i].rotation.x=k*(i<3?.36:.12)*(o.k||1);B.hd.rotation.x=-k*.45;B.root.position.z+=f*.22;if(B.jw)B.jw.rotation.x=f*.75};
// Fledermausflügel: Arm und Finger mit Haut; pts je Finger [Spitze]
function batw(m,b,par,s,root,wr,tips,o){const X=p=>[s*p[0],p[1],p[2]],mid=(a,c,k)=>a.map((v,i)=>v+(c[i]-v)*k),fs=tips.map((t,i)=>{const q=mid(wr,t,.5);return[wr,[q[0]+(o.bow||.05),q[1]+(o.bow||.05)*(1-i*.5),q[2]],t].map(X)});m.b(b,par,X(root)).b(b+'2',b,X(wr));m.add(b+'2',web(fs,o.sag||.2),{c:o.m,ds:1,tex:.12,op:o.op,paint:o.paint});
 const inn=[[wr,mid(wr,tips[tips.length-1],.5),tips[tips.length-1]].map(X),[mid(root,wr,.5),mid(mid(root,wr,.5),o.base||[root[0],root[1]-.3,root[2]],.5),mid(tips[tips.length-1],o.base||[root[0],root[1]-.3,root[2]],.5)].map(X),[root,mid(root,o.base||[root[0],root[1]-.3,root[2]],.5),o.base||[root[0],root[1]-.3,root[2]]].map(X)];
 const strip=(A,B_)=>{const g=web([A,B_],0);return g};m.add(b,tube([root,mid(root,wr,.5),wr].map(X),t=>o.a*(1-t*.35),{n:8,m:9}),{c:o.c});
 // Haut zwischen Arm und Körper als Fläche
 const P=[],I=[],U=[],n=8,A=T.curve([root,mid(root,wr,.5),wr].map(X)),C=T.curve([o.base||[root[0],root[1]-.3,root[2]],mid(o.base||[root[0],root[1]-.3,root[2]],tips[tips.length-1],.5).map((v,i)=>i==1?v+.05:v),tips[tips.length-1]].map(X)),a=V(),d=V();for(let i=0;i<=n;i++){A.getPoint(i/n,a);C.getPoint(i/n,d);for(let j=0;j<=5;j++){const k=j/5;P.push(a.x+(d.x-a.x)*k,a.y+(d.y-a.y)*k+.0,a.z+(d.z-a.z)*k-.03*sin(k*PI));U.push(i/n,k);if(i<n&&j<5){const q=i*6+j;I.push(q,q+1,q+6,q+1,q+7,q+6)}}}
 const g=new THREE.BufferGeometry();T.attr(g,'position',P,3);T.attr(g,'uv',U,2);g.setIndex(I);g.computeVertexNormals();m.add(b,g,{c:o.m,ds:1,tex:.12,op:o.op});
 m.add(b+'2',fs.map(f=>tube(f,t=>o.a*.5*(1-t*.7),{n:8,m:7})),{c:o.c});m.add(b+'2',T.ball(X(wr),o.a*.75,10),{c:o.c});if(o.cl)m.add(b+'2',tube([wr,[wr[0]+.01,wr[1]+.08,wr[2]+.02],[wr[0]-.03,wr[1]+.13,wr[2]+.05]].map(X),t=>o.a*.5*(1-t*.9),{n:6,m:6}),{c:o.cl})}
// Käferbein mit zwei Segmenten
const bleg=(m,n,par,p,k,f,r,c)=>{m.b(n,par,p).b(n+'2',n,k);m.add(n,[tube([p,[(p[0]+k[0])/2,(p[1]+k[1])/2+.02,(p[2]+k[2])/2],k],t=>r*(1.15-t*.25),{n:6,m:8}),ball(k,r*.95,9)],{c,gloss:.5});m.add(n+'2',tube([k,[(k[0]*.4+f[0]*.6),(k[1]+f[1])*.5,(k[2]+f[2])/2],f],t=>r*(.9-t*.62),{n:7,m:8}),{c,gloss:.5})};
const dec=(m,b,F,c,w,h,f,o={})=>(o.far=o.far||1.7,m.decal(b,F,c,o.d||[0,0,-1],w,h,pic(o.W||128,o.H||Math.round((o.W||128)*h/w),f),o));
// offener Mund: Breite/Höhe des Bildes, Farben, Zähne
const maw=(m,b,F,c,w,h,o={})=>dec(m,b,F,c,w,h,g=>{const H=64*h/w,q=o.sm==null?.45:o.sm;g.beginPath();g.moveTo(-56,-H*.7);g.quadraticCurveTo(0,-H*.7+H*q*1.1,56,-H*.7);g.quadraticCurveTo(44,H*.78,0,H*.82);g.quadraticCurveTo(-44,H*.78,-56,-H*.7);g.fillStyle=o.c||'#5a1a2c';g.fill();g.save();g.clip();if(o.t!==0){g.fillStyle=o.t||'#ff8090';g.beginPath();g.ellipse(0,H*.8,34,H*.5,0,0,7);g.fill()}if(o.z){g.fillStyle='#fffaf0';for(const x of o.z){g.beginPath();g.moveTo(x-9,-H);g.lineTo(x-7,-H*.25);g.lineTo(x,H*.25);g.lineTo(x+7,-H*.25);g.lineTo(x+9,-H);g.fill()}}if(o.zu){g.fillStyle='#fffaf0';for(const x of o.zu){g.beginPath();g.moveTo(x-9,H);g.lineTo(x,H*.05);g.lineTo(x+9,H);g.fill()}}g.restore();g.lineWidth=6;g.strokeStyle=o.ln||'#2a141c';g.stroke()},o);
const cheek=(m,b,F,x,y,w,c='rgba(240,120,130,.55)')=>mir(s=>dec(m,b,F,[s*x,y,.95],w,w*.6,g=>{g.fillStyle=c;g.beginPath();g.ellipse(0,0,54,32,0,0,7);g.fill()}));
const float=(B,t,a=.05,w=1.8)=>B.root.position.y+=a*sin(t*w);
// Grundangriff: Ausholen, Sprung, Rückkehr
const lunge=(B,b,p,o={})=>{const k=atk(p),f=max(0,k),q=max(0,-k);B.root.position.z+=f*(o.z||.4)-q*.06;B.root.position.y+=jump(p)*(o.y==null?.18:o.y);B[b].rotation.x+=f*(o.r==null?.35:o.r)-q*(o.b==null?.2:o.b);if(o.s!==0){const s=o.s||.12;B[b].scale.set(1+q*s-f*s*.4,1-q*s*1.2+f*s*.8,1+q*s)}return[k,f,q]};
// Leuchtaugen für dunkle Gesichter
const glow=(m,b,F,c,w,h,col,o={})=>mir(s=>dec(m,b,F,[s*c[0],c[1],c[2]],w,h,g=>{g.scale(s,1);const H=64*h/w;g.shadowColor=col;g.shadowBlur=14;g.fillStyle=col;g.beginPath();g.moveTo(-44,H*.1);g.quadraticCurveTo(-6,-H*(.55+(o.up||0)),44,-H*(o.sl==null?.5:o.sl));g.quadraticCurveTo(30,H*.62,-6,H*.55);g.quadraticCurveTo(-34,H*.5,-44,H*.1);g.fill();g.shadowBlur=0;g.fillStyle=o.p||'#fffbe0';g.beginPath();g.ellipse(4,H*.05,11,H*.24,0,0,7);g.fill()},{em:1,...o}));
// Eiskristall: sechskantig mit Spitze
const ice=(p,q,r)=>shard(p,q,r,6);
const ICE={c:'#c9edf9',flat:1,gloss:.9,tex:.06,paint:[]};
// Flosse/Fächer aus Strahlen: root, Spitzen
const fin=(m,b,root,tips,o)=>{const fs=tips.map(t=>[root,root.map((v,i)=>v+(t[i]-v)*.5+(o.bend?o.bend[i]:0)),t]);m.add(b,web(fs,o.sag==null?.12:o.sag),{c:o.c,ds:1,gloss:.35,tex:.08,em:o.em,paint:o.tip?[[o.tip,(x,y,z,u,v)=>v-(o.ta||.76)]]:[]});m.add(b,fs.map(f=>tube(f,t=>(o.r||.016)*(1-t*.75),{n:8,m:6})),{c:o.rc||o.c})};
// Wolle: Kugeln über ein Ellipsoid verteilt
const wool=(b,c,r,n,s,k=.02)=>Array.from({length:n},(_,i)=>{const y=1-(i+.5)/n*2,a=i*2.39996,q=Math.sqrt(1-y*y),w=s*(.88+.24*abs(sin(i*5.7)));return E(b,[c[0]+cos(a)*q*r[0],c[1]+y*r[1],c[2]+sin(a)*q*r[2]],[w,w*.95,w],k)});
// Hufeisenmagnet
const magnet=(m,b,c,s,rot,col)=>{const g=tube([[-.5,.62,0],[-.5,.1,0],[-.34,-.32,0],[0,-.48,0],[.34,-.32,0],[.5,.1,0],[.5,.62,0]].map(p=>p.map(v=>v*s)),t=>.17*s,{n:40,m:14,up:[0,0,1]});for(const x of[-.5,.5])g.index&&0;const caps=[-.5,.5].map(x=>{const q=new THREE.CylinderGeometry(.172*s,.172*s,.24*s,16);q.translate(x*s,.68*s,0);return q}),M=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot));for(const q of[g,...caps]){q.applyMatrix4(M);q.translate(...c)}m.add(b,g,{c:col,gloss:.8,tex:.08});m.add(b,caps,{c:'#eef2f6',gloss:.9,tex:.05})};
// Buschiger Schweif
const brush=(m,b,P,c,o={})=>m.body(chain(b,P,.07),{c,res:o.res||54,tex:.14,fur:1,paint:o.paint,disp:(x,y,z)=>.012*sin(x*38+y*9)*sin(y*30+z*34)});
M3.K={fin,wool,magnet,brush,glow,ice,ICE,quad,head,tuft,bib,cloth,hem,serp,serpA,serpAtk,batw,bleg,dec,maw,cheek,float,lunge};
})();
