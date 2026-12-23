'use strict';
// ===== Laub: gemalte Zweige auf Karten statt einzelner Blattflächen. Ein Bild für alles =====
// oben links Laubzweig, oben rechts Tannenzweig, unten links verschneiter Tannenzweig, unten rechts Wolkenlaub + volle Fläche
if(typeof W3!='undefined'&&W3)W3.LX=(()=>{const{V}=M3.T,{sin,cos,PI,abs,max,min,sqrt}=Math,N=1024,H=512;let tex=null;
const g8=v=>{const q=max(0,min(255,v*255|0));return`rgb(${q},${q},${q})`};
function leafP(g,x,y,a,L,W,v,v2){g.save();g.translate(x,y);g.rotate(a);const p=()=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(W*.9,-L*.2,W*.85,-L*.7,0,-L);g.bezierCurveTo(-W*.85,-L*.7,-W*.9,-L*.2,0,0)};p();const q=g.createLinearGradient(-W*.7,-L*.3,W*.7,-L*.6);q.addColorStop(0,g8(v2));q.addColorStop(.49,g8(v2*.97+v*.03));q.addColorStop(.51,g8(v));q.addColorStop(1,g8(v*.94));g.fillStyle=q;g.fill();g.strokeStyle=g8(v*1.16);g.lineWidth=2.2;g.globalAlpha=.6;g.beginPath();g.moveTo(0,-L*.06);g.lineTo(0,-L*.86);g.stroke();g.restore()}
function laub(g,r){g.save();g.translate(H/2,H/2);const L=[];for(let i=0;i<64;i++){const a=i*2.39996,d=sqrt((i+.5)/64)*188;L.push([cos(a)*d,sin(a)*d*.94,d,a])}L.sort((p,q)=>q[2]-p[2]);
 for(const[x,y,d,a]of L){const o=d/188,up=-y/188,v=.44+.17*up+.1*o+(r()-.5)*.17,an=a+PI/2+(r()-.5)*1.1;g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=7;g.shadowOffsetX=2;g.shadowOffsetY=4;const l=58+r()*22;leafP(g,x-cos(an-PI/2)*l*.35,y-sin(an-PI/2)*l*.35,an,l,l*.47,v,v*1.2)}g.restore()}
// Zweig wächst von unten (Stamm) nach oben (Spitze)
function fir(g,r,sn){g.save();g.translate(H/2,H-14);g.lineCap='round';const ln=470,col=(v,s)=>sn?(s>.5?`rgb(${226+v*28|0},${238+v*17|0},255)`:`rgb(${26+v*70|0},${84+v*90|0},${88+v*84|0})`):g8(v);
 const ast=(x,y,a,L,w,dp)=>{const n=L/(dp?7:9)|0;for(let k=0;k<3;k++)for(let i=0;i<n;i++){const t=i/n,X=x+sin(a)*L*t,Y=y-cos(a)*L*t,l=(1-t*.45)*w*(.75+r()*.5);for(const s of[-1,1]){const q=a+s*(1.05-t*.45-k*.2+(r()-.5)*.25),v=(k==0?.3:k==1?.46:.62)+(r()-.5)*.12+t*.1,sw=sn&&k==2&&r()<.93;g.strokeStyle=col(v,sw?1:0);g.lineWidth=(k?5.2:7)-t*1.6+(sw?3:0);g.beginPath();g.moveTo(X,Y);g.lineTo(X+sin(q)*l,Y-cos(q)*l);g.stroke()}}};
 for(let i=0;i<8;i++){const t=.06+i*.112,W=(1-t)*200*(i==0?.72:1);for(const s of[-1,1])ast(0,-ln*t,s*(1.12-t*.35),W,34,1)}
 ast(0,0,0,ln*.98,36,0);g.restore()}
function wolke(g,r){g.save();g.translate(H/2,H/2);for(let i=0;i<46;i++){const a=i*2.39996,d=(1-i/46)*170,R=30+r()*22,x=cos(a)*d,y=sin(a)*d*.9,v=.52+.13*(-y/170)+(r()-.5)*.08,q=g.createRadialGradient(x-R*.3,y-R*.4,2,x,y,R);q.addColorStop(0,g8(v*1.2));q.addColorStop(.8,g8(v));q.addColorStop(1,g8(v*.86));g.fillStyle=q;g.beginPath();g.arc(x,y,R,0,7);g.fill()}g.restore();g.fillStyle=g8(1/1.55);g.fillRect(H-96,H-96,96,96)}
function get(){if(tex)return tex;const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),r=rng(77),q=(x,y,f)=>{g.save();g.translate(x,y);g.beginPath();g.rect(0,0,H,H);g.clip();f();g.restore()};
 q(0,0,()=>laub(g,r));q(H,0,()=>fir(g,r,0));q(0,H,()=>fir(g,r,1));q(H,H,()=>wolke(g,r));tex=new THREE.CanvasTexture(c);tex.premultiplyAlpha=true;tex.anisotropy=4;return tex}
// Eckpunkt der vollen Fläche: einfache Blätter und Halme nutzen dasselbe Material
const VOLL=[1-40/N,40/N],Q={laub:[0,.5],fir:[.5,.5],firs:[0,0],wolke:[.5,0]};
return{get,VOLL,Q}})();
