'use strict';
// ===== Licht- und Textur-Engine: macht aus flachen Zeichnungen plastisch beleuchtete, texturierte Bilder =====
const FX=(()=>{
const SM=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
function box(a,b,w,h,r){const k=1/(2*r+1);
 for(let y=0;y<h;y++){const o=y*w;let s=0;for(let x=0;x<=r&&x<w;x++)s+=a[o+x];
  for(let x=0;x<w;x++){b[o+x]=s*k;const i=x+r+1,j=x-r;if(i<w)s+=a[o+i];if(j>=0)s-=a[o+j]}}
 for(let x=0;x<w;x++){let s=0;for(let y=0;y<=r&&y<h;y++)s+=b[y*w+x];
  for(let y=0;y<h;y++){a[y*w+x]=s*k;const i=y+r+1,j=y-r;if(i<h)s+=b[i*w+x];if(j>=0)s-=b[j*w+x]}}}
function blur(src,w,h,r,tmp){const o=new Float32Array(src);r=Math.max(1,Math.round(r));box(o,tmp,w,h,r);box(o,tmp,w,h,r);return o}
const fbm=(x,y,s)=>noise(x,y,s)*.55+noise(x*2.1,y*2.1,s+3)*.3+noise(x*4.3,y*4.3,s+7)*.15;
// Oberflächen: liefern -1..1
const TEX={
 soft:(u,v)=>(fbm(u/9,v/9,11)-.5)*2,
 fur:(u,v)=>{const a=u*.5+v*.87,b=-u*.87+v*.5;return(noise(a*.22,b*1.5,7)*.55+noise(a*.5,b*3.4,9)*.45-.5)*2.4},
 feather:(u,v)=>{const a=u*.8+v*.6,b=-u*.6+v*.8;return(noise(a*.16,b*1.1,5)*.6+noise(a*.4,b*2.6,6)*.4-.5)*2.2},
 scale:(u,v)=>{const sv=v/3.1,row=Math.floor(sv),su=u/3.6+(row&1)*.5,fx=su-Math.floor(su),fy=sv-row;return((1-fy)*Math.sin(fx*3.1416)*1.7-.75)+(fbm(u/8,v/8,3)-.5)*.6},
 rock:(u,v)=>{const n=fbm(u/7,v/7,21),c=Math.abs(noise(u/5.5,v/5.5,23)-.5);return(n-.5)*2.6-(c<.022?1.1:0)+(hsh(u*2|0,v*2|0,4)-.5)*.5},
 leaf:(u,v)=>(fbm(u/5,v/5,31)-.5)*2.2+(hsh(u*1.6|0,v*1.6|0,6)>.93?.9:0),
 wet:(u,v)=>(fbm(u/11,v/6,41)-.5)*1.2,
 ice:(u,v)=>{const q=Math.floor(noise(u/6,v/6,51)*5)/5;return(q-.4)*2+(hsh(u*1.5|0,v*1.5|0,8)>.965?1.6:0)},
 ghost:(u,v)=>(noise(u/4+noise(u/9,v/9,61)*3,v/13,63)-.5)*2.2,
 wood:(u,v)=>(noise(u/2.2,v/14,71)*.6+noise(u/.9,v/7,73)*.4-.5)*2.2,
 wall:(u,v)=>(fbm(u/6,v/6,81)-.5)*1.6+(hsh(u*1.3|0,v*1.3|0,9)-.5)*.5};
// Material: [Textur, Stärke, Glanzschärfe, Glanzstärke, Formstärke]
const MAT={soft:['soft',.05,10,.1,1],fur:['fur',.11,8,.07,1],feather:['feather',.1,10,.1,1],scale:['scale',.12,26,.3,1],rock:['rock',.15,12,.08,1.15],leaf:['leaf',.1,10,.1,1],
 wet:['wet',.05,34,.55,1.1],ice:['ice',.1,46,.75,1.1],ghost:['ghost',.09,14,.2,.9],wood:['wood',.09,10,.05,.8],wall:['wall',.07,10,.04,.55],tree:['leaf',.13,8,.05,1.2]};
function hx3(c){const n=parseInt(c.slice(1,7),16);return[n>>16,n>>8&255,n&255]}
function relight(c,o){o=o||{};const w=c.width,h=c.height,n=w*h,g=c.getContext('2d');let id;try{id=g.getImageData(0,0,w,h)}catch(e){return c}
 const d=id.data,U=o.u||w/96,m=MAT[o.mat]||MAT.soft,tex=TEX[m[0]],tA=m[1]*(o.tex==null?1:o.tex),sP=m[2],sS=m[3]*(o.spec==null?1:o.spec),fK=m[4]*(o.form==null?1:o.form),tmp=new Float32Array(n);
 const A=new Float32Array(n),M=new Float32Array(n),CR=new Float32Array(n),CG=new Float32Array(n),CB=new Float32Array(n);
 const gl=o.glow||0,E=gl?new Float32Array(n):null;let any=0;
 for(let i=0,p=0;i<n;i++,p+=4){const a=d[p+3]/255;if(!a)continue;any=1;const r=d[p],q=d[p+1],b=d[p+2],l=(r*.3+q*.59+b*.11)/255;let k=(l-.075)/.11;k=k<0?0:k>1?1:k;A[i]=a;const mm=M[i]=a*k;CR[i]=r*mm;CG[i]=q*mm;CB[i]=b*mm;
  if(E){const mx=Math.max(r,q,b),mn=Math.min(r,q,b);E[i]=a*SM(.8,.97,mx/255)*SM(.3,.6,(mx-mn)/(mx||1))}}
 if(!any)return c;
 const r1=1.1*U,r2=3.2*U,r3=5*U,r4=10*U;
 const H1=blur(M,w,h,r1,tmp),H2=blur(M,w,h,r2,tmp),HA=blur(A,w,h,r3,tmp),HB=blur(A,w,h,r4,tmp);
 const cr=Math.max(1,Math.round(1.7*U));box(CR,tmp,w,h,cr);box(CG,tmp,w,h,cr);box(CB,tmp,w,h,cr);const CW=new Float32Array(M);box(CW,tmp,w,h,cr);
 let ER,EG,EB;if(E){ER=new Float32Array(n);EG=new Float32Array(n);EB=new Float32Array(n);for(let i=0,p=0;i<n;i++,p+=4){const e=E[i];if(e){ER[i]=d[p]*e;EG[i]=d[p+1]*e;EB[i]=d[p+2]*e}}
  const er=Math.max(1,Math.round(3.6*U));for(const a of[ER,EG,EB]){box(a,tmp,w,h,er);box(a,tmp,w,h,er)}}
 // Höhenfeld -> Normale
 const HF=tmp;for(let i=0;i<n;i++)HF[i]=(H1[i]*r1*.55+H2[i]*r2*.8+HA[i]*r3+HB[i]*r4*1.1)*fK;
 const L=[-.42,-.6,.68],HV=[-.23,-.33,.915],rim=hx3(o.rim||'#cfe8ff'),rS=o.rimS==null?.55:o.rimS,inv=1/U,sd=o.seed||0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4,a=A[i];
  if(a<.02){if(E){const er=ER[i],eg=EG[i],eb=EB[i],mx=Math.max(er,eg,eb);if(mx>3){const al=Math.min(1,mx/255*gl*2.2);d[p]=Math.min(255,er/mx*255);d[p+1]=Math.min(255,eg/mx*255);d[p+2]=Math.min(255,eb/mx*255);d[p+3]=Math.max(d[p+3],al*255)}}continue}
  const xl=x>0?i-1:i,xr=x<w-1?i+1:i,yu=y>0?i-w:i,yd=y<h-1?i+w:i;
  let nx=-(HF[xr]-HF[xl])*.5,ny=-(HF[yd]-HF[yu])*.5,nz=1;const il=1/Math.hypot(nx,ny,1);nx*=il;ny*=il;nz*=il;
  const diff=nx*L[0]+ny*L[1]+nz*L[2],t=SM(.05,.98,diff),f=.6+.6*t;
  let R=d[p],Gc=d[p+1],Bc=d[p+2];const mm=M[i]/a,e=E?E[i]:0;
  // farbige Konturen
  if(mm<.98&&CW[i]>.03){const k=(1-mm)*.9,ar=CR[i]/CW[i],ag=CG[i]/CW[i],ab=CB[i]/CW[i],mx=Math.max(ar,ag,ab),mn=Math.min(ar,ag,ab),s=.13+.27*SM(.1,.5,(mx-mn)/(mx||1));
   R+=(ar*s*.95-R)*k;Gc+=(ag*s*.85-Gc)*k;Bc+=(ab*s*1.25+6-Bc)*k}
  // Form, Schatten kühl, Licht warm
  const ao=.74+.26*SM(.2,.85,H1[i]),hi=1-SM(.8,.97,Math.min(R,Gc,Bc)/255)*.8;
  let tx=tA?tex(x*inv+sd,y*inv+sd*.7)*tA*mm*hi:0;
  const lf=(1+(f*ao-1)*(1-e*.9))*(1+tx);
  R*=lf*(.88+.17*t);Gc*=lf*(.9+.12*t);Bc*=lf*(1.13-.19*t);
  // Glanz
  if(sS){const sp=Math.pow(Math.max(0,nx*HV[0]+ny*HV[1]+nz*HV[2]),sP)*sS*255*mm;R+=sp;Gc+=sp;Bc+=sp*.95}
  // Randlicht (Gegenlicht von rechts oben) und warmes Bodenlicht
  const hl=HA[xl],hr=HA[xr],hu=HA[yu],hd=HA[yd];let ex=-(hr-hl),ey=-(hd-hu);const el=Math.hypot(ex,ey);
  if(el>1e-4){ex/=el;ey/=el;const edge=SM(.97,.62,HA[i]),rr_=Math.max(0,ex*.8+ey*-.6),k=edge*rr_*rr_*rS;R+=rim[0]*k;Gc+=rim[1]*k;Bc+=rim[2]*k;
   const bk=edge*Math.max(0,ey*.9-ex*.3)*.1;R+=255*bk;Gc+=200*bk;Bc+=140*bk}
  if(E){R+=ER[i]*gl*.5;Gc+=EG[i]*gl*.5;Bc+=EB[i]*gl*.5}
  d[p]=R>255?255:R;d[p+1]=Gc>255?255:Gc;d[p+2]=Bc>255?255:Bc}
 g.putImageData(id,0,0);return c}
// weicher Schattenwurf einer Figur als eigenes Bild (flach auf den Boden gelegt)
function shadowOf(c,blurPx){const s=document.createElement('canvas');s.width=c.width;s.height=c.height;const q=s.getContext('2d');q.drawImage(c,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#0c0a26';q.fillRect(0,0,s.width,s.height);return s}

// Hintergrund malen: Tiefenunschärfe, Pinsel-Textur, Boden in Perspektive, Leuchten
function paintBG(src,o){const W=src.width,H=src.height,mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},c=mkc(W,H),q=c.getContext('2d');q.drawImage(src,0,0);q.imageSmoothingQuality='high';
 const hz=o.hz*H,sw=Math.ceil(W/4),shh=Math.ceil(H/4),s2=mkc(sw,shh);s2.getContext('2d').drawImage(src,0,0,sw,shh);
 const t=mkc(W,H),k=t.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(s2,0,0,W,H);k.globalCompositeOperation='destination-in';const m=k.createLinearGradient(0,hz*.55,0,hz*.93);m.addColorStop(0,'#000');m.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=m;k.fillRect(0,0,W,H);q.globalAlpha=.8;q.drawImage(t,0,0);q.globalAlpha=1;
 const lw=208,lh=176,hl=o.hz*lh,tx=mkc(lw,lh),tk=tx.getContext('2d'),im=tk.createImageData(lw,lh),d=im.data,sd=o.seed||1;
 for(let y=0,p=0;y<lh;y++)for(let x=0;x<lw;x++,p+=4){let v;
  if(y>hl){const dd=(y-hl+5)/(lh-hl),sc=.22+dd*1.5,u=(x-lw/2)/sc,vv=26/(dd+.07);v=(fbm(u/14,vv/3,sd)-.5)*150*(.5+dd*.5)+(noise(u/2.2,vv*1.6,sd+5)-.5)*70*dd+(hsh(x,y,sd)-.5)*14}
  else v=(fbm(x/26,y/11,sd+9)-.5)*70+(noise(x/5,y/3,sd+2)-.5)*18;
  v+=128;d[p]=v+6;d[p+1]=v+2;d[p+2]=v-8;d[p+3]=255}
 tk.putImageData(im,0,0);q.globalCompositeOperation='soft-light';q.globalAlpha=.9;q.drawImage(tx,0,0,W,H);
 const s8=mkc(Math.ceil(W/10),Math.ceil(H/10));s8.getContext('2d').drawImage(c,0,0,s8.width,s8.height);q.globalCompositeOperation='screen';q.globalAlpha=o.bloom==null?.26:o.bloom;q.drawImage(s8,0,0,W,H);
 q.globalCompositeOperation='soft-light';q.globalAlpha=1;const r=q.createRadialGradient(o.sx*W,o.sy*H,0,o.sx*W,o.sy*H,W*.9);r.addColorStop(0,o.dark?'rgba(190,200,255,.5)':'rgba(255,236,170,.75)');r.addColorStop(.5,'rgba(255,255,255,0)');r.addColorStop(1,'rgba(10,10,70,.45)');q.fillStyle=r;q.fillRect(0,0,W,H);
 q.globalCompositeOperation='source-over';return c}
return{relight,shadowOf,paintBG,SM,fbm,blur}})();
