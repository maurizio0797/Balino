'use strict';
// ===== 3D-Weltansicht (geneigte Kamera, stehende Figuren und Objekte, Nebel in der Tiefe) =====
let GL=null;
let TP=48;const L3=()=>typeof LAND!='undefined'&&!!LAND&&typeof W3!='undefined'&&!!W3;const LEAN=.3;
// Kamera passend zum Format: quer wie gewohnt, hochkant weiter weg und steiler. NR/FR = sichtbare Felder nach vorn/hinten, XR = zur Seite
let CAM_L=13,CAM_P=.64,CAM_H=0,CAM_D=0,CAM_Z=0,NR=6.4,FR=17.5,XR=9;
function camFit(){const a=VW/VH,t=Math.max(0,Math.min(1,(1.18-a)/.7)),L=Math.max(13,Math.min(10,7+3.5*a)/(.65*a)),neu=Math.abs(L-CAM_L)>.4||(a>1.4)!=(XR>9);CAM_L=L;CAM_P=.64+.2*t;CAM_H=L*Math.sin(CAM_P);CAM_D=L*Math.cos(CAM_P);CAM_Z=1.1*t;NR=6.4+5.6*t;FR=17.5+4*t;XR=a>1.4?17:9;return neu}
camFit();
// Blickpunkt: folgt der Figur, bleibt am Kartenrand stehen, damit nicht der Randwald das Bild füllt
function camZiel(px,py){const t=CAM_Z/1.1,hw=VW/VH*.325*CAM_L*.76,c=(v,a,b)=>a>b?(a+b)/2:Math.max(a,Math.min(b,v));return[c(px+.5,hw,A.w-hw),c(py+.5,2+3*t,A.h-1-3.5*t)]}
function glSize(){if(!GL)return;/* schwache Geräte: weniger Bildpunkte */const q=CFG.gq==2?2:CFG.gq||typeof AQ=='undefined'?0:AQ.lv;GL.k=Math.min(S,Math.sqrt([1.9e6,1.9e6,1.2e6,8e5][q]/(VW*VH)));const w=Math.round(VW*GL.k),h=Math.round(VH*GL.k),c=GL.r.domElement;if(c.width!=w||c.height!=h)GL.r.setSize(w,h,false);GL.cam.aspect=VW/VH;GL.cam.updateProjectionMatrix()}
function glInit(){try{if(typeof THREE=='undefined')return;const c=$('gl'),r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,powerPreference:'high-performance'});/* Prüfung der Shader wartet sonst auf die Grafikkarte */if(location.hash!='#pruef')r.debug.checkShaderErrors=false;
 r.setPixelRatio(1);GL={r,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(36,VW/VH,1,90),area:null,tex:new Map(),v:new THREE.Vector3(),cx:0,cz:0};glSize();
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();GL=null;c.style.display='none'})}catch(e){GL=null}}
function glTex(key,cvs){let t=GL.tex.get(key);if(!t){t=new THREE.CanvasTexture(cvs);t.anisotropy=4;GL.tex.set(key,t)}return t}
const GLU={t:{value:0}};
function glMat(key,cvs,sway){const m=new THREE.MeshBasicMaterial({map:glTex(key,cvs),alphaTest:.5,alphaToCoverage:true,transparent:false});
 if(sway){m.onBeforeCompile=s=>{s.uniforms.uT=GLU.t;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.83+instanceMatrix[3].z*.61;transformed.x+=(sin(uT*1.7+ph)+sin(uT*2.9+ph*1.7)*.4)*'+sway.toFixed(4)+'*position.y*position.y;\n#endif')};m.customProgramCacheKey=()=>'sw'+sway}
 return m}
// beleuchtete Fassung eines Bildes (Licht, Textur, farbige Konturen)
function limg(k,w,h,fn,o){return _ti['L'+k]||(_ti['L'+k]=FX.relight(mk(w,h,fn),o))}
const SWAY={oak:.011,pine:.009,palm:.013,dead:.004,cloud:.008},TMAT={rock:'rock',cactus:'wet',pillar:'wall',lamp:'wall',cloud:'soft',dead:'wood'};
const WVS='varying vec2 vU;varying float vD;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}';
const WFS=`precision highp float;uniform sampler2D m;uniform float t,lava,fN,fF;uniform vec3 cA,cB,fogC;uniform vec2 sz;varying vec2 vU;varying float vD;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){float k=texture2D(m,vec2(vU.x,1.-vU.y)).r;if(k<.5)discard;vec2 p=vec2(vU.x*sz.x,(1.-vU.y)*sz.y);float T=t*mix(1.,.3,lava);
 float a=n(p*1.7+vec2(T*.5,T*.23))+n(p*3.3+vec2(-T*.3,T*.4))*.5;
 float b=n(p*1.7+vec2(-T*.42,T*.31)+7.3)+n(p*3.3+vec2(T*.36,-T*.3)+3.1)*.5;
 float ca=pow(clamp(1.-abs(a-b)*1.6,0.,1.),7.);float dp=smoothstep(.5,1.,k);
 vec3 col=mix(cA,cB,clamp(dp*.8+(a-.75)*.3,0.,1.));
 float cr=smoothstep(.5,.72,n(p*1.2+vec2(T*.06,T*.04))+dp*.15)*lava;
 col=mix(col,vec3(.17,.07,.07),cr*.85);
 col+=ca*mix(vec3(.42,.55,.52),vec3(1.,.7,.15),lava)*mix(.6,1.1,lava)*(1.-cr*.7);
 float fo=1.-smoothstep(.5,.8,k);float fw=smoothstep(.3,.9,sin(k*24.-T*2.2+a*3.)*.5+.5);
 col=mix(col,mix(vec3(1.),vec3(1.,.92,.5),lava),clamp(fo*fw*.75+fo*fo*.4,0.,1.));
 col+=pow(n(p*7.+vec2(T*1.3,-T))*n(p*5.-vec2(T,T*.7)),5.)*5.*(1.-lava);
 col=mix(col,fogC,smoothstep(fN,fF,vD));
 gl_FragColor=vec4(col,smoothstep(.5,.6,k)*mix(.84,.97,lava));}`;
function glQuad(w,h){const q=new THREE.PlaneGeometry(w,h);q.translate(0,h/2,0);return q}
function glBuild(){const a=A,w=a.w,h=a.h,b=a.b,B_=BIO[b],sc=GL.scene,out=a.id<100;
 const l3=L3()&&out,r3=!out&&W3&&!!W3.room;(GL.rts||[]).forEach(t=>t.dispose());GL.rts=[];if(GL.wtex){GL.wtex.dispose();GL.wtex=null}TP=l3?32:r3?72:Math.min(64,Math.floor(3072/Math.max(w,h)));if(GL.grp){sc.remove(GL.grp);GL.grp.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map&&o.material.map._own)o.material.map.dispose();o.material.dispose&&o.material.dispose()}})}
 const grp=GL.grp=new THREE.Group();sc.add(grp);GL.area=a;GL.glows=[];
 const fogC=a.cave?'#0d0b1a':B_.glow?'#0e0c2c':out?B_.sky[1]:'#120e1c';sc.background=new THREE.Color(fogC);sc.fog=new THREE.Fog(fogC,CAM_L+(out?6:4.5),CAM_L+(out?18:30));
 // --- Boden als eine große Textur
 const gc=document.createElement('canvas');gc.width=w*TP;gc.height=h*TP;const q=gc.getContext('2d'),same=(x,y,c)=>x<0||y<0||x>=w||y>=h||a.g[y*w+x]==c;
 if(r3)W3.floor3(q,a,TP);else if(!l3)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=a.g[y*w+x],v=(hsh(x,y,a.id)*4)|0;let im;
  if(c=='.')im=timg('g'+b+v,32,32,k=>pGround(k,b,v));else if(c=='F')im=timg('F'+b+((x+y)&1),32,32,k=>pFloor(k,b,(x+y)&1));
  else{const m=(same(x,y-1,c)?1:0)|(same(x+1,y,c)?2:0)|(same(x,y+1,c)?4:0)|(same(x-1,y,c)?8:0)|(same(x+1,y-1,c)?16:0)|(same(x+1,y+1,c)?32:0)|(same(x-1,y+1,c)?64:0)|(same(x-1,y-1,c)?128:0),vv=v&1;im=timg(c+b+vv+'_'+m+'_0',32,32,k=>pMask(k,b,vv,m,c,0))}
  q.drawImage(im,x*TP,y*TP,TP+.5,TP+.5);
  if(c=='.'){const n=noise(x/6,y/6,a.id+31);q.fillStyle=n>.5?`rgba(255,255,190,${(n-.5)*.26})`:`rgba(0,40,30,${(.5-n)*.26})`;q.fillRect(x*TP,y*TP,TP+.5,TP+.5)}
  const o=a.o[y*w+x],ov=(hsh(x,y,a.id+7)*6)|0;
  if(o=='f')q.drawImage(timg('f'+b+ov,32,32,k=>pDeco(k,b,ov)),x*TP,y*TP,TP,TP);
  if(o=='X')q.drawImage(timg('X'+b,32,34,k=>{k.translate(0,2);pMisc(k,'X',b)}),x*TP,y*TP-3,TP,TP*34/32);
  if(o=='W'){q.fillStyle=sh(B_.g,-.62);q.fillRect(x*TP,y*TP,TP+.5,TP+.5)}
  }
 for(const bl of a.blds){const gr=q.createLinearGradient(0,(bl.y+3)*TP,0,(bl.y+3.9)*TP);gr.addColorStop(0,'rgba(0,0,20,.34)');gr.addColorStop(1,'rgba(0,0,20,0)');q.fillStyle=gr;q.fillRect(bl.x*TP-6,(bl.y+3)*TP,5*TP+12,TP*.9)}
 if(!l3&&!r3){const NS=3,nc=document.createElement('canvas');nc.width=w*NS;nc.height=h*NS;const k=nc.getContext('2d'),im=k.createImageData(nc.width,nc.height),dd=im.data;for(let y=0,p=0;y<nc.height;y++)for(let x=0;x<nc.width;x++,p+=4){const v=128+(FX.fbm(x/NS/5,y/NS/5,a.id+3)-.5)*170+(noise(x/NS/1.4,y/NS/1.4,a.id+9)-.5)*56;dd[p]=v+10;dd[p+1]=v+4;dd[p+2]=v-12;dd[p+3]=255}k.putImageData(im,0,0);q.save();q.imageSmoothingQuality='high';q.globalCompositeOperation='soft-light';q.globalAlpha=.8;q.drawImage(nc,0,0,w*TP,h*TP);q.restore()}
 if(!l3){const gt=new THREE.CanvasTexture(gc);gt.anisotropy=Math.min(8,GL.r.capabilities.getMaxAnisotropy());gt._own=1;
 const gm=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:gt}));gm.rotation.x=-Math.PI/2;gm.position.set(w/2,0,h/2);grp.add(gm)}
 const und=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshBasicMaterial({color:out?sh(B_.g,-.12):'#0a0814'}));und.rotation.x=-Math.PI/2;und.position.set(w/2,l3?-.9:-.02,h/2);grp.add(und);
 // --- ziehende Wolkenschatten auf dem Boden
 if(l3&&!a.cave&&!B_.glow){const cm=new THREE.Mesh(new THREE.PlaneGeometry(w+28,h+28),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:GLU.t,k:{value:b=='sky'||B_.snow?.16:.26}},vertexShader:'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'precision highp float;varying vec2 p;uniform float t,k;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=p*.11+vec2(t*.035,t*.018);float a=n(q)*.6+n(q*2.3+3.)*.27+n(q*5.1)*.13;gl_FragColor=vec4(.05,.07,.2,smoothstep(.5,.66,a)*k);}'}));cm.rotation.x=-Math.PI/2;cm.position.set(w/2,.015,h/2);cm.renderOrder=2;grp.add(cm)}
 // --- stehende Objekte (instanziert)
 const GO={u:S*.5,mat:'leaf',tex:.6,rim:'#fff8c0',rimS:.35,form:.6},PO={u:S*.55,mat:'wood',rim:'#fff0c8',rimS:.45},RO={u:S*.55,mat:'rock',rim:'#fff0c8',rimS:.45};const inst={},add=(key,fn,qw,qh,x,z,s)=>{(inst[key]||(inst[key]={fn,qw,qh,list:[]})).list.push(x,z,s||1)};
 const T3D=[];const tree=(x,y)=>{if(l3&&a.id==0&&x>=0&&x<3&&y>13&&y<18)return;const v=(hsh(x,y,a.id+7)*6)|0,ty=B_.tr[v%B_.tr.length],k3=typeof W3!='undefined'&&W3&&W3.kind(ty,b,hsh(x,y,31),a);if(k3){const far=x<-1||y<-1||x>w||y>h;if(far&&l3&&a.g[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))]=='p')return;T3D.push([k3,x+.5+(far?(hsh(x,y,12)-.5)*.6:0),y+.62+(hsh(x,y,13)-.5)*(far?.6:.2),((far?1.05:.9)+hsh(x,y,5)*.34)*({oak:1.24,pine:1.34,palm:1.2,dead:1.15,lamp:1.2,cloud:1.2}[ty]||1),hsh(x,y,6)*6.28,ty=='rock'||ty=='pillar'?0:(hsh(x,y,8)-.5)*.12]);if(ty=='lamp'&&!far)GL.glows.push([x+.5,1.1,y+.9,1]);return}add('T'+b+v,()=>limg('T'+b+v,48,64,k=>pTree(k,b,v),{u:S*.62,mat:TMAT[B_.tr[v%B_.tr.length]]||'tree',rim:'#fff2c0',rimS:.5,seed:v*9}),1.5,2,x+.5,y+.93,.92+hsh(x,y,5)*.22);if(B_.tr[v%B_.tr.length]=='lamp'&&x>=0&&y>=0&&x<w&&y<h)GL.glows.push([x+.5,1.1,y+.9,1])};
 GL.gr=[[],[]];GL.chests=[];GL.water=[];for(let i=0;i<w*h;i++)if(a.g[i]=='w')GL.water.push(i%w,i/w|0);
 if(!r3)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=a.o[y*w+x];if(l3&&(!o||o=='f')&&W3.zier(a,x,y,o,T3D))continue;if(!o||o=='B'||o=='D'||o=='f'||o=='X'||o=='M')continue;const v=(hsh(x,y,a.id+7)*6)|0;
  if(o=='T')tree(x,y);
  else if(l3&&(o=='P'||o=='l'||o=='R'||o=='S')){T3D.push([o=='P'?(a.def.k=='town'?'town|':'wild|')+b+'|'+v:o=='l'?'lat|'+b+'|0':o=='S'?'sign|'+b+'|0':'boulder|'+b+'|'+v%3,x+.5,y+.6,o=='P'?1.02:1,o=='P'||o=='R'?(hsh(x,y,6)-.5)*.5:0,0]);if(o=='l')GL.glows.push([x+.5+(b=='beach'||b=='swamp'?.28:0),1.2,y+.6,0])}
  else if(o=='g'&&W3&&W3.grass(b,x,y,T3D)){}
  else if(o=='g'){const gv=v%4;for(let f=0;f<2;f++){add('G'+f+'|'+b+gv,()=>limg('G'+b+f+gv,32,32,k=>pGrass(k,b,f,gv),GO),1.06,1.06,x+.5,y+.97);add('G'+f+'|'+b+((gv+2)%4)+'b',()=>limg('G'+b+f+((gv+2)%4),32,32,k=>pGrass(k,b,f,(gv+2)%4),GO),1.06,1.06,x+.5+(hsh(x,y,9)-.5)*.3,y+.5,.9)}}
  else if(o=='P'){const tw=a.def.k=='town'?1:0;add('P'+b+v+tw,()=>limg('P'+b+v+tw,32,44,k=>{k.translate(0,12);typeof pProp=='function'?pProp(k,b,v,tw):pMisc(k,'R',b)},PO),1,1.375,x+.5,y+.95,1.1)}
  else if(o=='c')GL.chests.push({i:y*w+x,x,y});
  else if(o=='Q'){const fk=a.fur[y*w+x],fv=fk=='bed'||fk=='table'?v%3:0;add('Q'+fk+fv,()=>limg('Q'+fk+fv,32,34,k=>pFurn(k,fk,fv),PO),1,1.0625,x+.5,y+.93,fk=='shelf'?1.3:fk=='chair'?.95:1.12)}
  else{add(o+b,()=>limg(o+b,32,34,k=>{k.translate(0,2);pMisc(k,o,b)},o=='R'?RO:PO),1,1.0625,x+.5,y+(o=='W'?1:.93),o=='W'?1.02:o=='l'?1.25:1);if(o=='l')GL.glows.push([x+.5,1.25,y+.9,0])}}
 if(r3)W3.room(a,grp);else if(a.id>=100){const WO={u:S*.55,mat:'wood',rim:'#fff0c8',rimS:.4},wd=(k,x,col)=>{add('wd'+k+col,()=>limg('wd'+k+col,32,34,q=>pWall(q,k,col),WO),1,1.0625,x+.5,2.06,1);if(k=='torch'||k=='window')GL.glows.push([x+.5,k=='torch'?.75:.6,2.1,0])};
  if(a.gym!=null){const col=a.gym<8?TC[GYMS[a.gym].t]:'#c8a030';wd('banner',2,col);wd('banner',8,col);wd('torch',1,'');wd('torch',9,'');wd('torch',4,'');wd('torch',6,'')}
  else if(a.house){const fr=x=>a.o[2*w+x]!='Q'||a.fur[2*w+x]=='bed';[2,4,6].forEach((x,i)=>{if(fr(x))wd(i==1?'window':'frame',x,['#8ac8e8','#e8c8a0','#c8e0a8'][(a.id+i)%3])});wd('torch',fr(5)?5:3,'')}}
 if(out)for(let y=-Math.ceil(FR-10.5);y<h+Math.ceil(NR-1.4);y++)for(let x=-XR;x<w+XR;x++)if(x<0||y<0||x>=w||y>=h)tree(x,y);
 if(W3)W3.build(a,grp,T3D,b,sc.fog);for(const bl of a.blds){if(W3&&W3.bld(bl,grp)){GL.glows.push([bl.x+1.03,1.1,bl.y+3,0],[bl.x+3.97,1.1,bl.y+3,0]);continue}const key='B'+bl.type+b+(bl.gym||0)+'_'+bl.v%3,bim=()=>limg(key,160,140,k=>{k.translate(0,4);pBuild(k,bl.type,b,bl.type=='gym'?GYMS[bl.gym].t:0,bl.v)},{u:S*.7,mat:'wall',rim:'#fff0c8',rimS:.45,form:.8});grp.add(bl.type=='gym'||bl.type=='hall'?temple3D(key,bim(),bl,bl.type=='gym'?TC[GYMS[bl.gym].t]:'#d6a32e'):house3D(key,bim(),bl));GL.glows.push([bl.x+1.03,1.5,bl.y+3,0],[bl.x+3.97,1.5,bl.y+3,0])}
 const M=new THREE.Matrix4(),P_=new THREE.Vector3(),Q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-LEAN,0,0)),SC=new THREE.Vector3();
 for(const key in inst){const it=inst[key],n=it.list.length/3,k0=key[0],sw=k0=='G'?.05:k0=='T'?(SWAY[B_.tr[(+key[key.length-1])%B_.tr.length]]||0):0,m=new THREE.InstancedMesh(glQuad(it.qw,it.qh),glMat(key,it.im=it.fn(),sw),n);m.frustumCulled=false;
  for(let i=0;i<n;i++){const s=it.list[i*3+2];P_.set(it.list[i*3],key[0]=='T'?-.1*s:key[0]=='B'?-.08:0,it.list[i*3+1]);SC.set(s,s,s);M.compose(P_,Q,SC);m.setMatrixAt(i,M)}
  grp.add(m);if(key[0]=='G'&&key[2]=='|')GL.gr[+key[1]].push(m)}
 if(!r3&&a.id>=100&&typeof floorDeco=='function')floorDeco(q,a,TP);
 // --- echte Schlagschatten (Sonne von links oben), weich in den Boden gebrannt
 {const SQ=TP/4,sc_=document.createElement('canvas');sc_.width=Math.ceil(w*SQ);sc_.height=Math.ceil(h*SQ);const k=sc_.getContext('2d'),dx=.62,dz=.34;
  for(const key in inst){const it=inst[key],k0=key[0];if(k0=='G'||k0=='W')continue;const im=it.im,iw=im.width,ih=im.height,sq=k0=='B'?.55:k0=='T'?.8:.9;
   for(let i=0;i<it.list.length;i+=3){const x=it.list[i],z=it.list[i+1],s=it.list[i+2],qw=it.qw*s,qh=it.qh*s*sq;if(x<-3||z<-3||x>w+1||z>h+1)continue;
    k.setTransform(qw/iw*SQ,0,-qh*dx/ih*SQ,-qh*dz/ih*SQ,(x-qw/2+qh*dx)*SQ,(z-.04+qh*dz)*SQ);k.drawImage(im,0,0)}}
  k.setTransform(SQ,0,0,SQ,0,0);k.fillStyle='#000';if(W3&&W3.shade)W3.shade(k,T3D,w,h,dx,dz);for(const bl of a.blds){const X0=bl.x+.3,X1=bl.x+4.7,zb=bl.y+.4,zf=bl.y+2.9,ox=3.2*dx,oz=3.2*dz*.6;k.beginPath();k.moveTo(X0,zb);k.lineTo(X1,zb);k.lineTo(X1+ox,zb+oz);k.lineTo(X1+ox,zf+oz);k.lineTo(X0+ox,zf+oz);k.lineTo(X0,zf);k.fill()}
  k.setTransform(1,0,0,1,0,0);k.globalCompositeOperation='source-in';k.fillStyle=B_.glow||a.cave?'#05041a':'#141a4a';k.fillRect(0,0,sc_.width,sc_.height);
  if(l3){GL.bs&&GL.bs.dispose();GL.bs=new THREE.CanvasTexture(sc_);GL.bs.flipY=false;GL.bs.generateMipmaps=false;GL.bs.minFilter=THREE.LinearFilter;W3.fuss(q,T3D,a,TP)}else{q.save();q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.globalAlpha=B_.glow||a.cave?.32:B_.snow?.3:.44;q.drawImage(sc_,0,0,w*TP,h*TP);q.restore()}}
 GL.gen=(GL.gen||0)+1;if(l3)GL.rts=LAND.ground(a,grp,gc,GL.bs);
 // --- lebendiges Wasser / Lava
 {const data=new Uint8Array(w*h);let any=0;for(let i=0;i<w*h;i++)if(a.g[i]=='w'){data[i]=255;any=1}
  if(any){const mt=GL.wtex=l3?LAND.wmask(a):new THREE.DataTexture(data,w,h,THREE.LuminanceFormat);mt.magFilter=mt.minFilter=THREE.LinearFilter;mt.needsUpdate=true;const C=c=>new THREE.Color(c);
   const wm=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({uniforms:{m:{value:mt},t:GLU.t,lava:{value:B_.lava?1:0},fN:{value:sc.fog.near},fF:{value:sc.fog.far},cA:{value:C(B_.lava?'#ffb428':sh(B_.lq,l3?.38:.22))},cB:{value:C(B_.lava?'#e8400c':sh(B_.lq,l3?-.14:-.3))},fogC:{value:C(fogC)},sz:{value:new THREE.Vector2(w,h)},og:{value:new THREE.Vector2()},sky:{value:C(b=='night'?'#6f8fd0':b=='swamp'?'#a8bfa0':b=='cave'?'#6a74b8':'#c4e6f6')},...(l3&&typeof M3!='undefined'?{sm:M3.U.sm,sd:M3.U.sd,sM:M3.U.sM,sK:M3.U.sK,uT:M3.U.t}:{})},vertexShader:l3?'varying vec2 vU;varying float vD;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;}':WVS,fragmentShader:l3?(B_.snow?LAND.ICE:B_.lava?LAND.LAVA:LAND.WASSER):WFS,transparent:true,depthWrite:false}));
   wm.rotation.x=-Math.PI/2;wm.position.set(w/2,l3?-.13:.012,h/2);wm.renderOrder=-1;grp.add(wm)}}
 // --- bewegliche Figuren
 const shT=glTex('chsh',timg('chsh',32,16,k=>{const r=k.createRadialGradient(16,8,1,16,8,15);r.addColorStop(0,'rgba(10,8,40,.55)');r.addColorStop(.6,'rgba(10,8,40,.3)');r.addColorStop(1,'rgba(10,8,40,0)');k.fillStyle=r;k.save();k.translate(0,4);k.scale(1,.5);k.fillRect(0,0,32,16);k.restore()}));
 const ch=n=>{const sm_=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.62),new THREE.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false}));sm_.rotation.x=-Math.PI/2;sm_.renderOrder=-1;grp.add(sm_);const m=new THREE.Mesh(glQuad(1.32,1.815),new THREE.MeshBasicMaterial({map:glTex('h00',charImg(PAL.hero,0,0)),alphaTest:.5,alphaToCoverage:true}));m.rotation.x=-LEAN;m.userData.sh=sm_;grp.add(m);return m};
 GL.pm=ch();GL.nm=a.npcs.map(ch);if(W3)W3.people(a);GL.pg=new THREE.Mesh(glQuad(1.32,1.815),new THREE.MeshBasicMaterial({map:glTex('h00',charImg(PAL.hero,0,0)),transparent:true,opacity:.28,depthTest:false,depthWrite:false,fog:false}));GL.pg.rotation.x=-LEAN;GL.pg.renderOrder=9;grp.add(GL.pg);GL.chests.forEach(c=>{if(W3&&W3.chest){c.m=W3.chest(b);c.m.position.set(c.x+.5,0,c.y+.6);grp.add(c.m);return}c.m=new THREE.Mesh(glQuad(1,1.0625),glMat('c'+b,limg('c'+b,32,34,k=>{k.translate(0,2);pMisc(k,'c',b)},PO)));c.m.rotation.x=-LEAN;c.m.position.set(c.x+.5,0,c.y+.93);grp.add(c.m)});
 [GL.cx,GL.cz]=camZiel(P.x,P.y)}
function glProj(x,y,z){const v=GL.v.set(x,y,z).project(GL.cam);return[(v.x+1)/2*VW,(1-v.y)/2*VH,v.z]}
function drawWorldGL(dt){if(GL.area!==A)glBuild();const l3_=L3(),b=A.b,B_=BIO[b],px=P.mv>0?P.x+(P.tx-P.x)*P.mv:P.x,py=P.mv>0?P.y+(P.ty-P.y)*P.mv:P.y,cam=GL.cam;
 GLU.t.value=tick/1000;const k=Math.min(1,dt/110);{const z=camZiel(px,py);GL.cx+=(z[0]-GL.cx)*k;GL.cz+=(z[1]-GL.cz)*k}{const m=A.mon,d=m?Math.hypot(m.x-P.x,(m.y+1-P.y)*1.1):9,z=m&&P.y>m.y?Math.max(0,Math.min(1,(5.5-d)/2.5)):0;GL.mz=(GL.mz||0)+(z-(GL.mz||0))*Math.min(1,dt/420)}const mz=GL.mz;if(mz>.001||GL.fz||GL.fA!==A){const f=GL.scene.fog;if(GL.fA!==A){GL.fA=A;GL.f0=[f.near,f.far];GL.fu=new Set();GL.scene.traverse(o=>{const u=o.material&&o.material.uniforms;if(u&&u.fN&&u.fF)GL.fu.add(u)});if(typeof M3!='undefined'&&M3.U)GL.fu.add(M3.U)}const e=mz>.001?mz*4.4:0;GL.fz=e;f.near=GL.f0[0]+e;f.far=GL.f0[1]+e;GL.fu.forEach(u=>{u.fN.value=f.near;u.fF.value=f.far})}/* vor einem Wahrzeichen tritt die Kamera zurück */const mq=mz*13/CAM_L;cam.position.set(GL.cx,CAM_H*(1+mq*.12),GL.cz+CAM_Z+CAM_D*(1+mq*.42));cam.lookAt(GL.cx,.55+mz*1.05,GL.cz+CAM_Z-.55-mz*.5);cam.updateMatrixWorld();
 const gf=Math.floor(tick/520)%2;GL.gr[0].forEach(m=>m.visible=!gf);GL.gr[1].forEach(m=>m.visible=!!gf);
 const fr=P.mv>0&&P.mv<.6?(P.stp%2?1:2):0;GL.pm.material.map=glTex('h'+P.dir+fr,charImg(PAL.hero,P.dir,fr));GL.pm.position.set(px+.5,0,py+.8);GL.pm.userData.sh.position.set(px+.55,.02,py+.83);GL.pg.material.map=GL.pm.material.map;GL.pg.position.copy(GL.pm.position);
 A.npcs.forEach((n,i)=>{const m=GL.nm[i];m.userData.sh.visible=m.visible=vis(n);if(!m.visible)return;m.userData.sh.position.set(n.x+.55,.02,n.y+.83);let id=n.pal._gl;if(!id)id=n.pal._gl=++glTex.n;m.material.map=glTex('n'+id+'_'+n.dir,charImg(n.pal,n.dir,0));m.position.set(n.x+.5,0,n.y+.8);m.scale.y=1+Math.sin(tick/640+n.x*1.7)*.012});
 if(W3)W3.frame(dt,px,py);
 GL.chests.forEach(c=>c.m.visible=A.o[c.i]=='c');
 if(typeof LICHT!='undefined'&&LICHT)LICHT.run();
 if(CFG.bloom&&!AQ.low&&glPost())glPostRun(cam);else{const u=typeof M3!='undefined'&&M3.U;if(u)u.a2.value=GL.r.getContextAttributes().antialias?1:0;GL.r.setRenderTarget(null);GL.r.render(GL.scene,cam);if(u)u.a2.value=0}
 // --- 2D-Ebene darüber: Effekte, Licht, Stimmung
 g.setTransform(S,0,0,S,0,0);g.clearRect(0,0,VW,VH);
 for(let i=wfx.length-1;i>=0;i--){const e=wfx[i],kk=(tick-e.t)/(e.k?520:380);if(kk>=1){wfx.splice(i,1);continue}const[sx,sy]=glProj(e.x/32+(e.k?e.vx*kk/32:0),e.k?.25+Math.sin(kk*3.14)*.4:.05,e.y/32+.2);
  g.globalAlpha=e.k?1-kk:.45*(1-kk);if(e.k)el(g,sx,sy,3.4,1.8,e.c,null,kk*6+e.vx);else el(g,sx,sy,8+kk*12,4+kk*6,e.c);g.globalAlpha=1}
 if(alertN){const[x,y]=glProj(alertN.x+.5,1.75,alertN.y+.6);g.fillStyle='#fff';rr(g,x-10,y-13,20,26,6);g.fill();g.strokeStyle='#1b1830';g.lineWidth=1.8;g.stroke();g.fillStyle='#e8556a';g.font='900 19px Alegreya Sans,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('!',x,y+1);g.textAlign='left'}
 if(!l3_&&!B_.lava){const tb=Math.floor(tick/600);for(let i=0;i<GL.water.length;i+=2){const x=GL.water[i],y=GL.water[i+1];if(Math.abs(x+.5-GL.cx)>8||y-GL.cz>4||GL.cz-y>12||hsh(x,y,tb)>.1)continue;const[sx,sy]=glProj(x+.2+hsh(x,y,tb+1)*.6,.02,y+.2+hsh(x,y,tb+2)*.6),k=(tick%600)/600;g.globalAlpha=Math.sin(k*3.14)*.9;star4(sx,sy,2.5+hsh(x,y,3)*3,'#ffffff',0);g.globalAlpha=1}}
 drawParts(dt);
 if(B_.tint){g.fillStyle=B_.tint;g.fillRect(0,0,VW,VH)}
 const dp=dayPhase();drawSkyFx(dp);
 if(A.id<100&&!A.cave&&!B_.glow){if(b=='sky'){g.fillStyle='rgba(74,62,150,.05)';g.fillRect(0,0,VW,VH)}else{if(!GL.li)GL.li=mk(BW,BH,q=>{const r=q.createLinearGradient(0,0,BW,BH);r.addColorStop(0,'rgba(255,238,180,.2)');r.addColorStop(.5,'rgba(255,238,180,0)');r.addColorStop(1,'rgba(30,20,90,.16)');q.fillStyle=r;q.fillRect(0,0,BW,BH);const t=q.createLinearGradient(0,0,0,BH*.3);t.addColorStop(0,'rgba(255,255,255,.1)');t.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=t;q.fillRect(0,0,BW,BH*.3)});g.drawImage(GL.li,0,0,VW,VH)}}
 if(A.id<100&&!A.cave&&!B_.glow&&dp.nf<.4&&!raining()){const ri=rayImg();
  g.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const x=((i*173+tick/70)%(VW+320))-220;g.globalAlpha=(b=='sky'?.5:1)*(.07+.045*Math.sin(tick/1900+i*2.1))*(1-dp.nf*2.5);g.drawImage(ri,x,0,300+i*40,VH)}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 if(B_.glow||A.cave||dp.nf>.25){const ga=B_.glow||A.cave?1:dp.nf;g.globalCompositeOperation='lighter';const gi=timg('glow',96,96,q=>{const r=q.createRadialGradient(48,48,2,48,48,48);r.addColorStop(0,'rgba(255,215,120,.55)');r.addColorStop(1,'rgba(255,200,90,0)');q.fillStyle=r;q.fillRect(0,0,96,96)});
  for(const[x,y,z,t]of GL.glows){if(Math.abs(x-GL.cx)>XR||z-GL.cz>NR||GL.cz-z>FR)continue;const[sx,sy]=glProj(x,y,z),zz=t?80:105;g.globalAlpha=(t?.55:.75)*ga;g.drawImage(gi,sx-zz/2,sy-zz/2,zz,zz)}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 if(A.cave){const[sx,sy]=glProj(px+.5,.7,py+.7),r=g.createRadialGradient(sx,sy,60,sx,sy,250);r.addColorStop(0,'rgba(8,6,22,0)');r.addColorStop(1,'rgba(8,6,22,.9)');g.fillStyle=r;g.fillRect(0,0,VW,VH)}
 if(!_vg)_vg=mk(BW,BH,q=>{const r=q.createRadialGradient(BW/2,BH/2,150,BW/2,BH/2,300);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,'rgba(10,8,30,.26)');q.fillStyle=r;q.fillRect(0,0,VW,VH)});g.drawImage(_vg,0,0,VW,VH)}
glTex.n=0;glInit();

// ===== Nachbearbeitung: Leuchten (Bloom) und Farbabstimmung =====
function glPost(){if(GL.post!==undefined)return GL.post;try{const r=GL.r,W=Math.round(VW*GL.k),H=Math.round(VH*GL.k),ms=r.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget,rt=ms?new THREE.WebGLMultisampleRenderTarget(W,H):new THREE.WebGLRenderTarget(W,H);if(ms)rt.samples=4;
  const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false},b1=new THREE.WebGLRenderTarget(W>>2,H>>2,o),b2=new THREE.WebGLRenderTarget(W>>2,H>>2,o),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));sc.add(quad);quad.frustumCulled=false;
  const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 v;uniform sampler2D t;'+fs,uniforms:Object.assign({t:{value:null}},u),depthTest:false,depthWrite:false});
  GL.post={rt,b1,b2,cam,sc,quad,
   br:mk('void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.6,.96,l),1.);}'),
   bl:mk('uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}',{d:{value:new THREE.Vector2()}}),
   fin:mk('uniform sampler2D b;uniform float k;void main(){vec3 c=texture2D(t,v).rgb,g=texture2D(b,v).rgb;c=1.-(1.-c)*(1.-g*k);c=mix(c,c*c*(3.-2.*c),.34);float l=dot(c,vec3(.3,.59,.11)),gr=clamp((c.g-max(c.r,c.b))*3.,0.,1.);c=mix(c,c*vec3(1.05,.95,.88),gr*.55);c=mix(vec3(l),c,1.05);c*=mix(vec3(.96,.98,1.08),vec3(1.05,1.02,.96),smoothstep(.12,.7,l));gl_FragColor=vec4(c,1.);}',{b:{value:null},k:{value:.6}})}}catch(e){GL.post=null}return GL.post}
function glPostRun(cam){{const p=GL.post,w=Math.round(VW*GL.k*AQ.sk),h=Math.round(VH*GL.k*AQ.sk);if(p.rt.width!=w||p.rt.height!=h){p.rt.setSize(w,h);p.b1.setSize(w>>2,h>>2);p.b2.setSize(w>>2,h>>2)}}const p=GL.post,r=GL.r,pass=(m,src,dst)=>{m.uniforms.t.value=src;p.quad.material=m;r.setRenderTarget(dst);r.render(p.sc,p.cam)},w=1/p.b1.width,h=1/p.b1.height,B_=BIO[A.b];
 if(typeof M3!='undefined'&&M3.U)M3.U.a2.value=p.rt.samples?1:0;r.setRenderTarget(p.rt);r.render(GL.scene,cam);if(typeof M3!='undefined'&&M3.U)M3.U.a2.value=0;pass(p.br,p.rt.texture,p.b1);
 for(const s of[1,2.2]){p.bl.uniforms.d.value.set(w*s,0);pass(p.bl,p.b1.texture,p.b2);p.bl.uniforms.d.value.set(0,h*s);pass(p.bl,p.b2.texture,p.b1)}
 p.fin.uniforms.b.value=p.b1.texture;p.fin.uniforms.k.value=B_.glow||A.cave||A.id>=100?.9:B_.snow?.3:.45;pass(p.fin,p.rt.texture,null)}
