'use strict';
// Sichtfläche in Zeichen-Einheiten: füllt immer den ganzen Bildschirm. Der Kampf ist für BW x BH gebaut und sitzt als Bühne bei OX/OY darin.
const BW=416,BH=352;let VW=BW,VH=BH,OX=0,OY=0;
function viewFit(){const w=Math.max(200,innerWidth||BW),h=Math.max(200,innerHeight||BH),s=Math.min(w/BW,h/BH),a=VW,b=VH;VW=Math.max(BW,Math.round(w/s));VH=Math.max(BH,Math.round(h/s));OX=Math.round((VW-BW)/2);OY=Math.round((VH-BH)*.46);return a!=VW||b!=VH}
viewFit();
const S=(()=>{let k=Math.max(2,Math.min(4,Math.ceil(VW&&innerWidth/VW*(window.devicePixelRatio||1))));while(k>2&&VW*VH*k*k>3.5e6)k--;return k})();
function mk(w,h,fn){const c=document.createElement('canvas');c.width=w*S;c.height=h*S;const g=c.getContext('2d');g.scale(S,S);fn(g);return c}
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function hsh(x,y,s=0){let n=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,982451653))|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296}
function noise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=hsh(xi,yi,s),b=hsh(xi+1,yi,s),c=hsh(xi,yi+1,s),d=hsh(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function sh(hex,a){const n=parseInt(hex.slice(1,7),16),f=v=>Math.max(0,Math.min(255,Math.round(a>0?v+(255-v)*a:v*(1+a))));
 return'#'+((1<<24)|(f(n>>16)<<16)|(f(n>>8&255)<<8)|f(n&255)).toString(16).slice(1)}
function el(g,x,y,rx,ry,f,s,rot=0){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,7);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.stroke()}}
function rg(g,x,y,r,c){const q=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r*1.2);q.addColorStop(0,sh(c,.4));q.addColorStop(.5,c);q.addColorStop(1,sh(c,-.35));return q}
function poly(g,p,f,s){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.stroke()}}
function rr(g,x,y,w,h,r){const[a,b,c,d]=typeof r=='number'?[r,r,r,r]:r;g.beginPath();g.moveTo(x+a,y);g.lineTo(x+w-b,y);g.quadraticCurveTo(x+w,y,x+w,y+b);g.lineTo(x+w,y+h-c);g.quadraticCurveTo(x+w,y+h,x+w-c,y+h);g.lineTo(x+d,y+h);g.quadraticCurveTo(x,y+h,x,y+h-d);g.lineTo(x,y+a);g.quadraticCurveTo(x,y,x+a,y);g.closePath()}
function flame(g,x,y,s){const q=g.createLinearGradient(x,y-s*1.7,x,y+s*.7);q.addColorStop(0,'#fff6b0');q.addColorStop(.5,'#ffb02e');q.addColorStop(1,'#f0542a');g.fillStyle=q;g.beginPath();g.moveTo(x,y-s*1.7);g.bezierCurveTo(x+s*1.1,y-s*.5,x+s*.9,y+s*.7,x,y+s*.7);g.bezierCurveTo(x-s*.9,y+s*.7,x-s*1.1,y-s*.3,x-s*.35,y-s*.7);g.bezierCurveTo(x-s*.2,y-s,x-s*.1,y-s*1.3,x,y-s*1.7);g.fill()}
function leaf(g,x,y,s,a,c){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(s*.65,-s*.6,0,-s*1.5);g.quadraticCurveTo(-s*.65,-s*.6,0,0);g.fill();g.strokeStyle=sh(c,-.35);g.lineWidth=.6;g.beginPath();g.moveTo(0,0);g.lineTo(0,-s*1.2);g.stroke();g.restore()}
function crystal(g,x,y,s,a,c){g.save();g.translate(x,y);g.rotate(a);poly(g,[0,-s*1.7,s*.5,-s*.5,0,0,-s*.5,-s*.5],c);poly(g,[0,-s*1.7,0,0,-s*.5,-s*.5],sh(c,.45));g.restore()}
function wing(g,x,y,s,a,c){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.strokeStyle=sh(c,-.45);g.lineWidth=1.2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(s*.4,-s*1.3,s*1.5,-s*1.2);g.quadraticCurveTo(s*1.2,-s*.85,s*1.3,-s*.5);g.quadraticCurveTo(s,-s*.4,s,-s*.1);g.quadraticCurveTo(s*.6,-s*.1,s*.5,s*.2);g.closePath();g.fill();g.stroke();g.restore()}

const _ti={};function timg(k,w,h,fn){return _ti[k]||(_ti[k]=mk(w,h,fn))}
