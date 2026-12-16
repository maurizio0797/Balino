'use strict';
// ===== ANIMORA Pixel-Atelier =====
// Ein gemeinsamer Zeichenstil für Figuren, Häuser, Wesen und Welt: jedes gemalte Bild wird auf ein festes Raster gesetzt,
// in wenige Farbstufen je Material geordnet (kühle Schatten, warme Lichter), von Einzelpunkten befreit und mit einer
// farbigen Tintenkontur versehen. Dazu die Leitfarben und das Leitmotiv des Spiels: die offene Klangraute.
const INK='#211C38',PXC={ink:'#211C38',night:'#151832',slate:'#48405D',ivory:'#FFF3D6',gold:'#F4BB55',focus:'#6345C5',fir:'#123F45',jade:'#23785E',leaf:'#A5C85B',coat:'#12898A',path:'#E6B77D',brick:'#BD5236',ember:'#FFAD43'};
const PX=(()=>{
 const IR=0x21,IG=0x1c,IB=0x38;
 // Farbstufen: Helligkeit in festen Stufen, Sättigung in vier Stufen, Farbton in 48 Fächern; Schatten wandern ins Blauviolette, Lichter ins Warme
 const LUT=new Uint32Array(32768),HAS=new Uint8Array(32768);
 function qcol(r,g,b,steps){const key=(r>>3<<10)|(g>>3<<5)|(b>>3),kk=steps==7?key:-1;if(kk>=0&&HAS[kk])return LUT[kk];
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let l=(mx+mn)/510,s=d?(l>.5?d/(510-mx-mn):d/(mx+mn)):0,h=0;
  if(d){h=mx==r?((g-b)/d+(g<b?6:0)):mx==g?(b-r)/d+2:(r-g)/d+4;h/=6}
  const n=steps,ql=Math.min(n-1,Math.floor(l*n+.0001));l=(ql+.62)/n*.96+.015;
  s=s<.07?0:s<.24?.2:s<.48?.42:s<.74?.66:.88;h=Math.round(h*48)/48;
  // Farbtonverschiebung: dunkel -> kühl, hell -> warm
  const t=ql/(n-1);if(s>0){const tgt=t<.5?.72:.14,k=(t<.5?(.5-t)*.16:(t-.5)*.12);let dh=tgt-h;if(dh>.5)dh-=1;if(dh<-.5)dh+=1;h=(h+dh*k+1)%1;if(t<.34)s=Math.min(1,s+.08)}
  const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=x=>{x=(x%1+1)%1;return x<1/6?p+(q-p)*6*x:x<.5?q:x<2/3?p+(q-p)*(2/3-x)*6:p};
  let R=f(h+1/3)*255,G=f(h)*255,B=f(h-1/3)*255;
  if(t<.3){const k=(.3-t)*.9;R+=(IR-R)*k;G+=(IG-G)*k;B+=(IB-B)*k}
  const v=(255<<24)|(Math.round(B)<<16)|(Math.round(G)<<8)|Math.round(R);if(kk>=0){LUT[kk]=v;HAS[kk]=1}return v>>>0}
 function small(src,gw,gh){let c=src,w=src.width,h=src.height;
  while(w>gw*2||h>gh*2){const nw=Math.max(gw,Math.ceil(w/2)),nh=Math.max(gh,Math.ceil(h/2)),t=document.createElement('canvas');t.width=nw;t.height=nh;const q=t.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(c,0,0,w,h,0,0,nw,nh);c=t;w=nw;h=nh}
  const t=document.createElement('canvas');t.width=gw;t.height=gh;const q=t.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(c,0,0,w,h,0,0,gw,gh);return t}
 // Kern: Raster setzen, Stufen ordnen, Einzelpunkte entfernen, Kontur ziehen
 function grid(src,gw,gh,o){o=o||{};const t=small(src,gw,gh),q=t.getContext('2d');let id;try{id=q.getImageData(0,0,gw,gh)}catch(e){return null}
  const d=new Uint32Array(id.data.buffer),n=gw*gh,steps=o.steps||7,cut=o.cut==null?112:o.cut,opq=!!o.opaque;
  for(let i=0;i<n;i++){const v=d[i],a=v>>>24;if(!opq&&a<cut){d[i]=0;continue}let r=v&255,g=v>>8&255,b=v>>16&255;d[i]=o.raw?((255<<24)|(b<<16)|(g<<8)|r)>>>0:qcol(r,g,b,steps)}
  // lose Inseln bis zur Größe o.isl entfernen (Schattenreste, verstreute Punkte); die Figur selbst bleibt unberührt
  if(o.isl&&!opq){const lab=new Int32Array(n),st=[];let L=0;for(let i=0;i<n;i++){if(!d[i]||lab[i])continue;L++;const mem=[i];lab[i]=L;st.push(i);while(st.length){const c=st.pop(),x=c%gw,y=(c/gw)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=gw||yy>=gh)continue;const j=yy*gw+xx;if(d[j]&&!lab[j]){lab[j]=L;st.push(j);mem.push(j)}}}if(mem.length<=o.isl)for(const j of mem)d[j]=0}}
  // Einzelpunkte: ein Punkt ohne gleichfarbigen Nachbarn nimmt die häufigste Nachbarfarbe an
  if(o.clean!==0){const c=new Uint32Array(d),nb=[0,0,0,0,0,0,0,0];for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x,v=c[i];if(!v)continue;let same=0,k=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=gw||yy>=gh)continue;const u=c[yy*gw+xx];if(u==v)same++;else if(u)nb[k++]=u}
    if(same==0&&k>=5){let best=nb[0],bc=0;for(let a=0;a<k;a++){let cn=0;for(let b=0;b<k;b++)if(nb[b]==nb[a])cn++;if(cn>bc){bc=cn;best=nb[a]}}const dl=Math.abs(((v&255)*3+(v>>8&255)*6+(v>>16&255))-((best&255)*3+(best>>8&255)*6+(best>>16&255)))/10;if(dl<34)d[i]=best}}}
  // Kontur: Randpunkte dunkel; an der Lichtseite (oben links) bleibt die Kontur farbig offen
  if(!opq&&o.ol!==0){const c=new Uint32Array(d),at=(x,y)=>x<0||y<0||x>=gw||y>=gh?0:c[y*gw+x];for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x,v=c[i];if(!v)continue;
    const up=!at(x,y-1),lf=!at(x-1,y),dn=!at(x,y+1),rt=!at(x+1,y);if(!(up||lf||dn||rt))continue;
    const r=v&255,g=v>>8&255,b=v>>16&255,lum=(r*3+g*6+b)/2550,lit=(up||lf)&&!dn&&!rt&&lum>.5,k=lit?.42:.8;
    d[i]=((255<<24)|(Math.round(b*.62+(IB-b*.62)*k)<<16)|(Math.round(g*.55+(IG-g*.55)*k)<<8)|Math.round(r*.58+(IR-r*.58)*k))>>>0}}
  q.putImageData(id,0,0);return t}
 function up(t,W,H){const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(t,0,0,t.width,t.height,0,0,W,H);c._px=1;c._g=t;return c}
 // Bild mit Transparenz (Figur, Baum, Haus, Wesen): dens = Rasterpunkte je Zeichen-Einheit
 function sprite(c,o){o=o||{};if(c._px)return c;const dens=o.dens||1,gw=o.gw||Math.max(4,Math.round(c.width/S*dens)),gh=o.gh||Math.max(4,Math.round(c.height/S*dens)),t=grid(c,gw,gh,o);return t?up(t,c.width,c.height):c}
 // deckende Fläche (Boden, Hintergrund): an Ort und Stelle ins Raster setzen
 function flat(c,gw,gh,o){const t=grid(c,gw,gh,Object.assign({opaque:1,clean:0},o));if(!t)return c;const q=c.getContext('2d');q.save();q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='copy';q.imageSmoothingEnabled=false;q.drawImage(t,0,0,gw,gh,0,0,c.width,c.height);q.restore();c._px=1;return c}
 return{sprite,flat,grid,up,qcol}})();
// ---- Die offene Klangraute: ein Klang, dem eine Note fehlt. Umriss auf einem 16er-Raster, oben eine Lücke, darunter ein Messingtropfen.
// u = Größe einer Rastereinheit; echo = zwei kurze Echobögen (nur in großen Ansichten)
function klang(g,x,y,u,o){o=o||{};const c=o.c||PXC.gold,P=[6,2,1,7,8,14,15,7,10,2],X=i=>x+(P[i*2]-8)*u,Y=i=>y+(P[i*2+1]-8)*u;g.save();g.lineCap='square';g.lineJoin='miter';
 const path=()=>{g.beginPath();g.moveTo(X(0),Y(0));for(let i=1;i<5;i++)g.lineTo(X(i),Y(i))};
 if(o.dark){g.strokeStyle=o.dark;g.lineWidth=u*(o.w||1.5)+u*1.2;path();g.stroke()}
 g.strokeStyle=c;g.lineWidth=u*(o.w||1.5);path();g.stroke();
 if(u>=.5){g.fillStyle=c;g.fillRect(x-u*.3,y-u*5.8,u*.6,u*2.4);g.beginPath();g.moveTo(x,y-u*3.9);g.quadraticCurveTo(x+u*1.7,y-u*1.6,x,y-u*.9);g.quadraticCurveTo(x-u*1.7,y-u*1.6,x,y-u*3.9);g.fillStyle=o.drop||'#C9903A';g.fill();g.fillStyle=PXC.ivory;g.fillRect(x-u*.7,y-u*2.6,u*.5,u*.6)}
 else{g.fillStyle=c;g.fillRect(x-u*.8,y-u*3,u*1.6,u*1.6)}
 if(o.echo){g.lineWidth=u*.8;g.globalAlpha=(o.ea==null?.7:o.ea);for(const s of[-1,1])for(let k=0;k<2;k++){g.beginPath();g.arc(x,y-u*.5,u*(10.5+k*2.6),s<0?Math.PI-.42:-.42,s<0?Math.PI+.42:.42);g.stroke()}}
 g.restore()}
// Fünfzackiger Stern: eine Form für Giebel, Boden und Fenster der Sternhalle
function star5(g,x,y,r,f,s,ri){g.beginPath();for(let i=0;i<10;i++){const rr_=i%2?r*(ri||.44):r,t=-Math.PI/2+i*Math.PI/5;g.lineTo(x+Math.cos(t)*rr_,y+Math.sin(t)*rr_)}g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.stroke()}}
