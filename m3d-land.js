'use strict';
// ===== Boden: Gelände mit Böschungen und Ufern, einmal auf der Grafikkarte gemalt =====
const LAND=M3.ok?(()=>{
const S_={meadow:{st:0,ps:0,c:['#6fb84f','#9ad257','#4b9646'],p:['#dfc48c','#b08a54'],w:0},forest:{st:0,ps:0,c:['#4a8f4c','#79b356','#2d6a40'],p:['#c4a672','#8a6a42'],w:0},beach:{st:1,ps:1,c:['#f0dca4','#fbeec6','#d9ba78'],p:['#b98a56','#7a5230'],w:0},
 cave:{st:2,ps:2,c:['#5b5870','#777391','#3b384e'],p:['#9a95b4','#5c5876'],w:0},volcano:{st:3,ps:6,c:['#5c4646','#7c6058','#3b2c30'],p:['#8f7a74','#54444a'],w:1},desert:{st:6,ps:2,c:['#ecc27a','#f9dea0','#cf9450'],p:['#dfb67c','#a87444'],w:0},
 swamp:{st:0,ps:1,c:['#4f7f50','#79a058','#34593f'],p:['#8d6f4a','#55402a'],w:0},mountain:{st:0,ps:7,c:['#84ab6c','#b0cc80','#5d8a5c'],p:['#cbbfa8','#93866f'],w:0},snow:{st:4,ps:4,c:['#eef4fc','#ffffff','#cfdff2'],p:['#c2d3ea','#93aed0'],w:2},
 night:{st:0,ps:3,c:['#2f5a5e','#4a7f78','#1e3f4c'],p:['#83869f','#4d5074'],w:0},sky:{st:5,ps:5,c:['#c3d3f4','#f4f6ff','#93a8e2'],p:['#f3dfb2','#cf9f4c'],w:0}};
const N_=`precision highp float;varying vec2 v;uniform sampler2D m,md,ov;uniform vec2 sz,og,ex;uniform float st,ps,sd,hasO;uniform vec3 c0,c1,c2,p0,p1,ac;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+sd*.017);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.52+n(p*2.03+3.1)*.29+n(p*4.6+7.7)*.19;}
vec4 mk(vec2 p){return texture2D(m,p/sz);}
// Zellen: x=Abstand zur Mitte, y=Abstand zur Fuge, zw=Zellnummer
vec4 vo(vec2 p,float j){vec2 i=floor(p),f=fract(p),b=vec2(0),mr=vec2(0);float d=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=mix(vec2(.5),h2(i+g),j),r=g+o-f;float q=dot(r,r);if(q<d){d=q;b=i+g;mr=r;}}float e=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=mix(vec2(.5),h2(i+g),j),r=g+o-f;if(dot(r-mr,r-mr)>.0001)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec4(sqrt(d),e,b);}
vec4 hx(vec2 p){vec2 r=vec2(1.,1.732),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;vec2 q=abs(g);return vec4(length(g),.5-max(dot(q,normalize(r)),q.x),floor(p-g+.5)+floor((p.y-g.y)*3.));}
float seg(vec2 p,vec2 a,vec2 b,float w){vec2 q=p-a,r=b-a;float t=clamp(dot(q,r)/dot(r,r),0.,1.);return length(q-r*t)-w*(1.-t*.85);}
// Büschel aus drei gemalten Halmen
vec2 tuft(vec2 p,float s,float dens){vec2 q=p*s,i=floor(q);float best=0.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y);if(h1(g+4.4)>dens)continue;vec2 c=g+.2+h2(g)*.6;for(int k=0;k<3;k++){float a=(float(k)-1.)*.42+(h1(g+9.)-.5)*.5;float d=seg(q,c,c+vec2(sin(a),-cos(a))*(.42+.2*h1(g+float(k))),.075);float o=1.-smoothstep(-.015,.03,d);if(o>best){best=o;id=h1(g+2.2);}}}return vec2(best,id);}
vec3 g_h(vec2 p){float H=0.;vec4 k=mk(p+(vec2(n(p*1.3),n(p*1.3+9.))-.5)*(ps==1.?.04:.34));H+=(fb(p*.9)-.5)*.32;return vec3(H,k.r,k.g);}`;
const FS=N_+`
float bump(vec2 p,float kp){if(ps<.5||ps>6.5)return n(p*5.)*.05;if(ps<1.5){vec4 dd=texture2D(md,p/sz);float u=(dd.r>.5?p.x:p.y)*4.;float f=fract(u);return smoothstep(0.,.1,f)*smoothstep(1.,.9,f)*.09;}
 if(ps<2.5){vec4 q=vo(p*1.55,.72);return smoothstep(.02,.16,q.y)*.13+h1(q.zw)*.03;}if(ps<3.5){vec4 q=vo(p*3.1,.55);return smoothstep(.0,.3,q.y)*.13;}if(ps<4.5)return n(p*3.)*.07;if(ps<5.5){vec2 r=abs(fract(p)-.5);float e=min(.5-r.x,.5-r.y);return smoothstep(.0,.06,e)*.05;}
 vec4 q=hx(p*2.05);return smoothstep(.02,.13,q.y)*.13+h1(q.zw)*.06;}
float gb(vec2 p){if(st<.5)return 0.;if(st<1.5)return sin(p.y*13.+sin(p.x*1.7)*1.6+n(p*1.5)*5.)*.018*smoothstep(.3,.7,n(p*.6+5.));if(st<2.5){return fb(p*1.6)*.35+smoothstep(.0,.1,vo(p*.75,.9).y)*.05;}if(st<3.5)return smoothstep(.0,.09,vo(p*1.05,.95).y)*.09+fb(p*3.)*.1;if(st<4.5)return sin(p.y*3.2+p.x*.9+n(p*.7)*5.)*.05+fb(p*1.2)*.2;if(st<5.5)return fb(p*1.3)*.4;
 float s=p.y*1.1+p.x*.55+n(p*.4)*3.2,f=fract(s);return (f<.7?f/.7:(1.-f)/.3)*.1+sin(p.y*15.+p.x*3.+n(p)*4.)*.008;}
float hh(vec2 p){vec3 q=g_h(p);float k=smoothstep(.4,.6,q.y);return q.x*.5*(1.-k)-k*(ps==1.?-.03:.05)-smoothstep(.3,.62,q.z)*.2+(k<.01?gb(p):k>.99?bump(p,q.y):mix(gb(p),bump(p,q.y),k));}
void main(){vec2 p=og+v*ex;float H=hh(p);vec2 gr=vec2(dFdx(H)/dFdx(p.x),dFdy(H)/dFdy(p.y))*.8;vec3 N=normalize(vec3(-gr.x,1.,-gr.y));float L=dot(N,normalize(vec3(-.55,.78,-.35)));
 vec2 wp=p+(vec2(n(p*1.3),n(p*1.3+9.))-.5)*(ps==1.?.04:.34);vec4 M=mk(wp);float fr=(st<.5?(n(p*vec2(13.,5.))-.5)*.2:(n(p*6.)-.5)*.08);float kp=smoothstep(.485,.515,M.r+fr*.55);
 float big=fb(p*.32+2.),md_=fb(p*1.1+6.);vec3 c=mix(c0,c1,smoothstep(.45,.72,big)*.62);c=mix(c,c2,smoothstep(.5,.28,big)*.38);c=mix(c,md_>.5?c1:c2,abs(md_-.5)*.55);
 if(st<.5){float dk=M.b;c=mix(c,c2,dk*.45);float s=n(vec2(p.x*24.+n(p*3.)*3.,p.y*7.));c=mix(c,c2,smoothstep(.62,.8,s)*.22);c=mix(c,c1*1.04,smoothstep(.36,.2,s)*.24);vec2 t=tuft(p,2.6,.42);c=mix(c,mix(c2,c1*1.08,step(.45,t.y)),t.x*.62);t=tuft(p+3.7,3.7,.3);c=mix(c,c1*1.12,t.x*.45);
  vec4 q=vo(p*5.,1.);if(h1(q.zw+3.)>.985)c=mix(c,ac,1.-smoothstep(.1,.16,q.x));}
 else if(st<1.5){float s=n(p*30.);c*=.965+s*.07;vec4 q=vo(p*4.,1.);float r=h1(q.zw);if(r>.93)c=mix(c,mix(vec3(1.),c2*.8,h1(q.zw+5.)),(1.-smoothstep(.07,.13,q.x))*.8);float wet=smoothstep(.1,.45,M.g);c=mix(c,c2*.82,wet*.7);float sp=smoothstep(.03,.0,abs(M.g-.17+(n(p*3.)-.5)*.08));c=mix(c,vec3(1.,.99,.94),sp*.55);}
 else if(st<2.5){float s=sin(p.y*5.+fb(p*.8)*9.);c=mix(c,c2,smoothstep(.55,.95,s)*.4);c=mix(c,c1,smoothstep(-.6,-.98,s)*.28);vec4 q=vo(p*.75,.9);c=mix(c,c2*.7,(1.-smoothstep(.0,.03,q.y))*.5);float pd=smoothstep(.62,.66,fb(p*.7+11.));c=mix(c,ac*.55+c2*.4,pd*.75);c+=smoothstep(.02,.0,abs(fb(p*.7+11.)-.645))*.12;}
 else if(st<3.5){vec4 q=vo(p*1.05,.95);c=mix(c,c2,h1(q.zw)*.45);c*=.93+n(p*26.)*.14;float g=(1.-smoothstep(.0,.028,q.y))*smoothstep(.5,.72,fb(p*.5+4.));c=mix(c,c2*.6,1.-smoothstep(.0,.045,q.y));c=mix(c,vec3(1.,.5,.14),g*.9);c+=vec3(.5,.14,.0)*(1.-smoothstep(.0,.22,q.y))*smoothstep(.5,.72,fb(p*.5+4.))*.28;c=mix(c,c1*1.12,smoothstep(.6,.75,fb(p*2.2+9.))*.4);}
 else if(st<4.5){float s=n(p*22.);c*=.985+s*.03;vec4 q=vo(p*7.,1.);if(h1(q.zw)>.95)c=mix(c,vec3(1.),1.-smoothstep(.04,.1,q.x));c=mix(c,c2*.93,M.b*.35);}
 else if(st<5.5){float s=fb(p*.9+3.);c=mix(c,vec3(1.),smoothstep(.45,.62,s)*.7);c=mix(c,vec3(.98,.86,.92),smoothstep(.55,.4,fb(p*.5+8.))*.4);c=mix(c,vec3(.93,.78,.44),smoothstep(.012,.0,abs(fb(p*.8+1.)-.5))*.35);}
 else{c*=.97+n(p*28.)*.06;float s=p.y*1.1+p.x*.55+n(p*.4)*3.2,f=fract(s);c=mix(c,c1*1.03,smoothstep(.3,.7,f)*.5);c=mix(c,mix(c2,vec3(.62,.5,.62),.28),smoothstep(.72,.76,f)*smoothstep(1.,.86,f)*.75);vec4 q=vo(p*2.6,1.);if(h1(q.zw+1.)>.965)c=mix(c,c2*.75,1.-smoothstep(.1,.18,q.x));}
 // Ufer
 if(st!=5.){float bk=smoothstep(.2,.5,M.g);vec3 mud=st==1.||st==6.?c2*.72:st==4.?vec3(.68,.82,.94):st==3.?vec3(.2,.13,.14):mix(p1,c2,.35)*.82;c=mix(c,mud,bk*smoothstep(.3,.42,M.g+(n(p*7.)-.5)*.14));if(st==3.)c=mix(c,vec3(1.,.42,.1),smoothstep(.36,.5,M.g)*.7);}
 // Weg
 vec3 q0=mix(p0,p1,smoothstep(.42,.8,fb(p*1.7+20.))*.42);float cen=smoothstep(.5,.95,M.r);
 if(ps<.5||ps>6.5){float g=ps>6.5?1.:0.;q0=mix(q0*.94,q0*1.06+.02,cen);q0*=.96+n(p*24.)*.08;float r=n(vec2(p.x*3.,p.y*14.));q0=mix(q0,p1,smoothstep(.72,.86,r)*.16);for(int k=0;k<2;k++){float s=k==0?3.4:6.5+g*2.;vec4 c_=vo(p*s+float(k)*5.,1.);float r_=h1(c_.zw+3.),lim=k==0?.86-g*.2:.8-g*.5;if(r_>lim){float rr=.16+.2*h1(c_.zw+8.);float o=1.-smoothstep(rr-.03,rr+.02,c_.x);vec2 lp=fract(p*s);q0=mix(q0,p1*.78,(1.-smoothstep(rr,rr+.1,c_.x))*.28);vec3 sc=mix(vec3(.68,.64,.6),p0*1.12,h1(c_.zw+1.)*.7);q0=mix(q0,sc*(1.12-c_.x*.9),o);}}}
 else if(ps<1.5){float hz=texture2D(md,p/sz).r;vec2 b=hz>.5?p:p.yx;float u=b.x*4.,i=floor(u),f=fract(u);q0=mix(p0,p1,h1(vec2(i,3.))*.42);q0=mix(q0,p1*.9,smoothstep(.55,.8,n(vec2(u*5.,b.y*2.2+i*7.)))*.42);q0*=.95+.1*n(vec2(u*16.,b.y*3.+i));q0=mix(q0,q0*1.16,smoothstep(.16,.06,abs(f-.16)));q0=mix(q0,p1*.32,smoothstep(.07,.03,min(f,1.-f)));float ed=abs(M.r-.68);if(ed<.05){float nd=length(vec2((f-.5)*.25,(M.r-.68)*.9));q0=mix(q0,vec3(.16,.13,.14),1.-smoothstep(.02,.035,nd));}if(st>0.&&st<2.)q0=mix(q0,c1,smoothstep(.6,.75,fb(p*1.4+30.))*.5);else q0=mix(q0,c2,smoothstep(.62,.78,fb(p*1.6+30.))*.55);}
 else if(ps<2.5||(ps>5.5&&ps<6.5)){vec4 q=ps<2.5?vo(p*1.55,.72):hx(p*2.05);float r=h1(q.zw);q0=mix(p0*1.05,p1,r*.5);q0=mix(q0,p0*1.18,smoothstep(.1,.3,q.y)*.25);q0*=.94+fb(p*6.)*.12;q0=mix(q0,mix(p1,c2,.5)*.5,1.-smoothstep(.02,.06,q.y));if(st==6.)q0=mix(q0,c0,smoothstep(.56,.66,fb(p*1.2+14.)));float cr=n(p*3.+r*9.);q0=mix(q0,p1*.7,smoothstep(.012,.0,abs(cr-.5))*.5*step(.6,r));}
 else if(ps<3.5){vec4 q=vo(p*3.1,.55);float r=h1(q.zw);q0=mix(p0*1.08,p1*1.1,r*.6);q0=mix(q0,p0*1.35,smoothstep(.16,.36,q.y)*.32);q0=mix(q0,p1*.4,1.-smoothstep(.03,.1,q.y));}
 else if(ps<4.5){q0=mix(p0,c1,.22*n(p*2.));q0*=.98+n(p*20.)*.04;float hz=texture2D(md,p/sz).r;vec2 b=hz>.5?p:p.yx;vec2 s=vec2(b.x*2.6,b.y*1.),i=floor(s),f=fract(s)-.5;float o=length(vec2(f.x/2.6*1.,(f.y-(mod(i.x,2.)-.5)*.26))*vec2(1.,1.9))-.085;if(h1(i)>.42)q0=mix(q0,p1*.92,(1.-smoothstep(-.02,.02,o))*.8);}
 else if(ps<5.5){vec2 i=floor(p),r=abs(fract(p)-.5);float ed=min(.5-r.x,.5-r.y);q0=mix(p0,vec3(1.),h1(i)*.3);q0=mix(q0,p1*1.05,smoothstep(.014,.0,abs(fb(p*2.+h1(i)*9.)-.5))*.35);float dm=abs(r.x+r.y-.3);q0=mix(q0,p1,1.-smoothstep(.02,.04,dm));q0=mix(q0,p1*.8,1.-smoothstep(.02,.045,ed));}
 else{q0=mix(p0,p1,fb(p*1.3)*.5);}
 float rim=smoothstep(.36,.5,M.r+fr*.5)*(1.-kp);c=mix(c,c2*.8,rim*.55);c=mix(c,q0,kp);float in_=kp*(1.-smoothstep(.5,.64,M.r));c*=1.-in_*.24;
 float lt=(L-.78)*(st==5.?.34:st==4.||st==6.?.72:1.);lt=lt<0.?-.4*(1.-exp(lt*2.6)):lt;c=c*(1.+min(0.,lt)*1.15)+c*max(0.,lt)*.9;c=mix(c,c*vec3(.86,.88,1.06),clamp(-lt*1.6,0.,.6));
 if(hasO>.5){vec4 o=texture2D(ov,p/sz);c=c*(1.-o.a)+o.rgb;}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
let Q=null;
const col=c=>new THREE.Color(c);
// Ränder von Weg und Wasser schwingen natürlich, statt den Kacheln zu folgen
const h_=(x,y)=>{const q=Math.sin(x*127.1+y*311.7)*43758.5453;return q-Math.floor(q)},vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return(h_(i,j)*(1-f)+h_(i+1,j)*f)*(1-g)+(h_(i,j+1)*(1-f)+h_(i+1,j+1)*f)*g-.5};
const wx=(x,z)=>vn(x*.52+3.1,z*.52)*.62+vn(x*1.35,z*1.35+8)*.26,wz=(x,z)=>vn(x*.52+40,z*.52+7)*.62+vn(x*1.35+21,z*1.35)*.26;
function mats(a){const ec=theme(a).ps==1||theme(a).ps==5;const w=a.w,h=a.h,D=new Uint8Array(w*h*4),E=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,c=a.g[i];D[i*4]=c=='p'?255:0;D[i*4+1]=c=='w'?255:0;D[i*4+2]=a.o[i]=='g'?255:0;D[i*4+3]=255;let hx=0,vy=0;const P=(X,Y)=>X>=0&&Y>=0&&X<w&&Y<h&&a.g[Y*w+X]=='p';for(let k=1;k<5&&P(x+k,y);k++)hx++;for(let k=1;k<5&&P(x-k,y);k++)hx++;for(let k=1;k<5&&P(x,y+k);k++)vy++;for(let k=1;k<5&&P(x,y-k);k++)vy++;E[i*4]=hx>=vy?255:0;E[i*4+3]=255}
 // Maske vierfach fein und weich gerechnet, damit Kurven rund werden
 const n=4,W=w*n,H=h*n,F=new Uint8Array(W*H*4),of=[[0,0,2]];for(let i=0;i<8;i++)of.push([Math.cos(i*.7854)*.3,Math.sin(i*.7854)*.3,1]);const at=(x,y,c)=>D[(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*4+c];
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){const px=(x+.5)/n,py=(y+.5)/n,WK=ec?1-Math.min(1,bil0(a,'p',px,py)*4):1,WX=wx(px,py)*WK,WZ=wz(px,py)*WK;for(let c=0;c<3;c++){let v=0;const q=c==0&&ec?0:1;for(const[ox,oy,g]of of){const X=px+ox-.5+WX*q,Y=py+oy-.5+WZ*q,i=Math.floor(X),j=Math.floor(Y),f=X-i,e=Y-j;v+=g*((at(i,j,c)*(1-f)+at(i+1,j,c)*f)*(1-e)+(at(i,j+1,c)*(1-f)+at(i+1,j+1,c)*f)*e)}F[k+c]=v/10}F[k+3]=255}
 const t=(d,w,h,f)=>{const q=new THREE.DataTexture(d,w,h,THREE.RGBAFormat);q.magFilter=q.minFilter=f;q.needsUpdate=true;return q};return[t(F,W,H,THREE.LinearFilter),t(E,w,h,THREE.NearestFilter)]}
function theme(a){let s=S_[a.b];if(a.def&&a.def.ice)s={...s,c:['#5f7fa8','#8fb4d8','#38507e'],p:['#a9d6ec','#5f96c0'],ps:2};if(a.ar&&s.ps==1)s={...s,ps:0,p:a.b=='beach'?['#dcbd86','#b08c56']:['#94805a','#5f4e34']};return s}
// Farbtextur eines Ausschnitts malen
function bake(a,T,ox,oy,ew,eh,tp,ovc,ex){const r=GL.r,gl2=r.capabilities.isWebGL2;if(!Q){Q={sc:new THREE.Scene(),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1)};Q.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));Q.q.frustumCulled=false;Q.sc.add(Q.q)}
 const s=ex||theme(a),rt=new THREE.WebGLRenderTarget(Math.round(ew*tp),Math.round(eh*tp),{minFilter:gl2?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:gl2,depthBuffer:false});rt.texture.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
 let ot=null;if(ovc){ot=new THREE.CanvasTexture(ovc);ot.flipY=false;ot.premultiplyAlpha=true;ot.minFilter=THREE.LinearFilter;ot.generateMipmaps=false}
 const m=new THREE.ShaderMaterial({vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:s.fs||FS,depthTest:false,depthWrite:false,extensions:{derivatives:true},uniforms:{m:{value:T[0]},md:{value:T[1]},ov:{value:ot},hasO:{value:ot?1:0},sz:{value:new THREE.Vector2(a.w,a.h)},og:{value:new THREE.Vector2(ox,oy)},ex:{value:new THREE.Vector2(ew,eh)},st:{value:s.st},ps:{value:s.ps},sd:{value:a.id%17+1},c0:{value:col(s.c[0])},c1:{value:col(s.c[1])},c2:{value:col(s.c[2])},p0:{value:col(s.p[0])},p1:{value:col(s.p[1])},ac:{value:col(s.a||(a.b=='cave'?'#4a7ab0':a.b=='night'?'#8ae0ff':'#fff6c0'))}}});
 Q.q.material=m;const o=r.getRenderTarget();r.setRenderTarget(rt);r.render(Q.sc,Q.cam);r.setRenderTarget(o);{const K=bake.K||(bake.K={}),f=s.fs?1:0;if(K[f])m.dispose();else{K[f]=m;m.uniforms.m.value=m.uniforms.md.value=m.uniforms.ov.value=null}}ot&&ot.dispose();rt.texture._rt=rt;return rt}
// Höhe des Geländes (gleich für Netz und Figuren)
const smo=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function bil(a,ch,x,z){const ec=theme(a).ps==1||theme(a).ps==5;if(ch!='p'||!ec){const k=ec?1-Math.min(1,bil0(a,'p',x,z)*4):1,X=x+wx(x,z)*k,Z=z+wz(x,z)*k;x=X;z=Z}return bil0(a,ch,x,z)}
function bil0(a,ch,x,z){x-=.5;z-=.5;const X=Math.floor(x),Z=Math.floor(z),f=x-X,g=z-Z,q=(i,j)=>a.g[Math.max(0,Math.min(a.h-1,j))*a.w+Math.max(0,Math.min(a.w-1,i))]==ch?1:0;return(q(X,Z)*(1-f)+q(X+1,Z)*f)*(1-g)+(q(X,Z+1)*(1-f)+q(X+1,Z+1)*f)*g}
function hgt(a,x,z){const p=bil(a,'p',x,z),w=bil(a,'w',x,z),pl=theme(a).ps==1;return(pl?-.05*(1-smo(.35,.6,p)):-.045*smo(.3,.62,p))-.42*smo(.2,.75,w)}
function ground(a,grp,ovc,bs){const w=a.w,h=a.h,T=mats(a),out=[],tp=Math.min(50,Math.floor(2400/Math.max(w,h)));let rt0=null;const mk=(rt,geo)=>{const M=new THREE.Mesh(geo,LICHT.boden(rt.texture,rt==rt0?bs:null));M.frustumCulled=false;grp.add(M);out.push(rt);return M};
 rt0=bake(a,T,0,0,w,h,tp,ovc);const rt=rt0,n=3,nx=w*n+1,nz=h*n+1,P=new Float32Array(nx*nz*3),U=new Float32Array(nx*nz*2),I=new Uint32Array((nx-1)*(nz-1)*6);for(let j=0,k=0;j<nz;j++)for(let i=0;i<nx;i++,k++){const x=i/n,z=j/n;P[k*3]=x;P[k*3+1]=hgt(a,x,z);P[k*3+2]=z;U[k*2]=x/w;U[k*2+1]=z/h}for(let j=0,k=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const q=j*nx+i;I[k++]=q;I[k++]=q+nx;I[k++]=q+1;I[k++]=q+1;I[k++]=q+nx;I[k++]=q+nx+1}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));mk(rt,g);M3.U.gT.value=rt.texture;M3.U.gS.value.set(1/w,1/h,0,0);
 const m=14,r2=bake(a,T,-m,-m,w+2*m,h+2*m,Math.min(26,2000/(Math.max(w,h)+2*m)));const pg=new THREE.PlaneGeometry(w+2*m,h+2*m);pg.rotateX(-Math.PI/2);{const u=pg.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,1-u.getY(i))}pg.translate(w/2,-.62,h/2);
 // Rand außen schließt an das Gelände an
 const fr=new THREE.BufferGeometry(),fp=[],fu=[],fi=[];[[-m,-m,w+m,0],[-m,h,w+m,h+m],[-m,0,0,h],[w,0,w+m,h]].forEach(([x0,z0,x1,z1])=>{const k=fp.length/3;for(const[x,z]of[[x0,z0],[x0,z1],[x1,z0],[x1,z1]]){fp.push(x,0,z);fu.push((x+m)/(w+2*m),(z+m)/(h+2*m))}fi.push(k,k+1,k+2,k+2,k+1,k+3)});fr.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fr.setAttribute('uv',new THREE.Float32BufferAttribute(fu,2));fr.setIndex(fi);mk(r2,fr);pg.dispose();
 T.forEach(t=>t.dispose());return out}
// zugefrorenes Wasser: Schollen, Risse, Blasen, Schneeflecken
const ICE=`precision highp float;uniform sampler2D m;uniform float t,fN,fF;uniform vec3 fogC;uniform vec2 sz;varying vec2 vU;varying float vD;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float cr(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+h2(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){float k=texture2D(m,vec2(vU.x,1.-vU.y)).r;if(k<.37)discard;vec2 p=vec2(vU.x*sz.x,(1.-vU.y)*sz.y);vec3 c=mix(vec3(.55,.79,.93),vec3(.33,.6,.84),smoothstep(.4,.95,k)*.8+(n(p*.9)-.5)*.5);
 float a=cr(p*.62+n(p*1.3)*.3),b=cr(p*1.7+4.);c=mix(c,vec3(.93,.98,1.),smoothstep(.035,.0,a)*.85);c=mix(c,vec3(.86,.95,1.),smoothstep(.02,.0,b)*.4);c+=smoothstep(.62,.72,n(vec2(p.x*1.1+p.y*.9,p.y*.35-p.x*.2)))*.12;
 vec2 q=p*3.,i=floor(q);float o=length(fract(q)-.2-.6*h2(i))-.03-.05*h1(i+3.);if(h1(i+8.)>.72)c=mix(c,vec3(.95,1.,1.),smoothstep(.02,.0,abs(o))*.7);
 c=mix(c,vec3(.97,.985,1.),smoothstep(.6,.36,k+(n(p*4.)-.5)*.22));c=mix(c,vec3(.97,.985,1.),smoothstep(.66,.74,n(p*.8+7.))*.8);
 c+=pow(n(p*6.+vec2(t*.3,-t*.2))*n(p*4.-t*.2),6.)*4.;c=mix(c,fogC,smoothstep(fN,fF,vD));gl_FragColor=vec4(c,1.);}`;
// weiche Wasserform für den Wasserspiegel
function wmask(a){const[t,e]=mats(a),d=t.image.data,n=d.length/4,o=new Uint8Array(n);for(let i=0;i<n;i++)o[i]=d[i*4+1];const q=new THREE.DataTexture(o,t.image.width,t.image.height,THREE.LuminanceFormat);q.unpackAlignment=1;q.magFilter=q.minFilter=THREE.LinearFilter;q.needsUpdate=true;return q}
// Wasser: Tiefe, Spiegelung des Ufers, weiche Pinselwellen, atmender Schaum
const WASSER=`precision highp float;uniform sampler2D m;uniform float t,fN,fF;uniform vec3 fogC,cA,cB,sky;uniform vec2 sz,og;varying vec2 vU;varying float vD;varying vec3 vW;`+M3.SHG+`
float M(vec2 p){return texture2D(m,p/sz).r;}
void main(){vec2 p=vW.xz+og;float k=M(p);if(k<.36)discard;float T=t;
 vec2 wv=vec2(sn(p*1.3+vec2(T*.22,T*.1)),sn(p*1.3+vec2(9.-T*.17,T*.2)))-.5;vec2 q=p+wv*.28;
 float dp=smoothstep(.38,1.,k+(sn(p*.8)-.5)*.12);vec3 c=mix(cA*1.06,mix(cA,cB,.62),smoothstep(0.,.5,dp));c=mix(c,cB*.86,smoothstep(.45,1.,dp));
 // Lichtnetz am flachen Grund
 float ca=abs(sn(q*2.1+vec2(T*.12,0.))-sn(q*2.3+vec2(4.,-T*.14)));c+=cA*.32*smoothstep(.085,.0,ca)*(1.-smoothstep(.15,.75,dp));
 // Ufer und Bäume spiegeln sich als dunkle Säulen nach vorn
 float rf=0.;for(int i=1;i<=3;i++){float d=float(i)*.42;rf+=1.-smoothstep(.3,.44,M(p+vec2(wv.x*.5,-d+wv.y*.3)));}rf*=.333;c=mix(c,vec3(.10,.24,.22)*.7+cB*.42,rf*.55);
 // Himmel: weiter hinten heller
 c=mix(c,sky,smoothstep(8.,24.,vD)*.34*(1.-rf*.6));
 // Pinselwellen
 vec2 s=vec2(q.x*.62+wv.y,q.y*2.5);float a=sn(s*1.15+vec2(T*.16,T*.28)),b=sn(s*2.2+vec2(-T*.2,T*.22)+5.);float w=a*.62+b*.38;c=mix(c,mix(c,sky,.5),smoothstep(.58,.70,w)*.55);c*=1.-.10*smoothstep(.42,.28,w);
 float s_=sun(vW,vec3(0.));c*=mix(vec3(.60,.68,.84),vec3(1.03,1.02,.99),s_);
 // Funkeln nur vereinzelt
 float g=sn(p*7.+vec2(T*.5,-T*.35))*sn(p*6.3-vec2(T*.4,T*.2)+3.);c+=vec3(1.,.98,.9)*smoothstep(.62,.74,g)*smoothstep(.5,.62,w)*.85*s_;
 // Schaum: zarte Linie am Rand, dahinter eine wandernde zweite
 float br=sn(p*3.4+vec2(T*.15,0.)),e=k-.37-(br-.5)*.05-.012*sin(T*1.3+p.x*1.3+p.y);float f1=smoothstep(.055,.02,e)*.72*smoothstep(.2,.45,br+.12);float ph=fract(T*.13+sn(p*.45)*1.2),f2=smoothstep(.03,.0,abs(e-.06-ph*.22))*(1.-ph)*.42*smoothstep(.36,.6,br);c=mix(c,vec3(.95,.99,1.)*mix(.72,1.,s_),clamp(f1+f2,0.,1.));
 float al=mix(.62,.97,smoothstep(.0,.42,dp));al=max(al,f1)*smoothstep(.36,.40,k);c=mix(c,fogC,smoothstep(fN,fF,vD));gl_FragColor=vec4(c,al);}`;
const LAVA=`precision highp float;uniform sampler2D m;uniform float t,fN,fF;uniform vec3 fogC;uniform vec2 sz,og;varying vec2 vU;varying float vD;varying vec3 vW;`+M3.SHG+`
void main(){vec2 p=vW.xz+og;float k=texture2D(m,p/sz).r;if(k<.36)discard;float T=t*.35;vec2 w=vec2(sn(p*.9+T*.3),sn(p*.9+7.-T*.25))-.5,q=p+w*.9+vec2(T*.12,T*.05);
 float a=sn(q*1.1),b=sn(q*2.4+3.),d=abs(a-.5)*2.,r=abs(b-.5)*2.,h=min(d,r*.8+.12);float crust=smoothstep(.10,.34,h)*smoothstep(.40,.72,k);
 vec3 c=mix(vec3(1.,.86,.36),vec3(1.,.42,.06),smoothstep(.0,.16,h));c=mix(c,vec3(.72,.14,.04),smoothstep(.12,.26,h));c=mix(c,vec3(.20,.075,.075)+vec3(.12,.05,.04)*sn(p*6.),crust);
 c=mix(c,vec3(1.,.72,.24),smoothstep(.46,.37,k)*.8);c+=vec3(1.,.5,.1)*smoothstep(.7,.85,sn(p*3.+vec2(0.,t*.6)))*(1.-crust)*.35;c=mix(c,fogC,smoothstep(fN,fF,vD));gl_FragColor=vec4(c,smoothstep(.36,.385,k));}`;
return{WASSER,LAVA,wmask,ICE,ground,bake,hgt,theme,mats,S:S_,N_}})():undefined;
