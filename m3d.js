'use strict';
// ===== 3D-Baukasten: weich verschmolzene Körper (Distanzfelder), Gelenke, gemaltes Licht, farbige Konturen =====
const M3=(()=>{if(typeof THREE=='undefined')return{ok:0,D:{},has:()=>false};
const V=(x,y,z)=>new THREE.Vector3(x,y,z),{sqrt,min,max,abs,sin,cos,exp,PI}=Math,mixN=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const U={t:{value:0},o:{value:.0035},fl:{value:0},fogC:{value:new THREE.Color('#fff')},fN:{value:900},fF:{value:1000},pp:{value:new THREE.Vector3(0,-99,0)},sm:{value:null},sd:{value:null},sM:{value:new THREE.Matrix4()},sK:{value:0},a2:{value:0},gT:{value:null},gS:{value:new THREE.Vector4(1,1,0,0)}};
// ---------- Material ----------
const VS=o=>`${o?'attribute vec3 on;':''}
attribute vec4 mk;attribute float ao;varying float vA;varying vec4 vM;varying vec3 vN,vP,vV;varying vec2 vU;
#ifdef VC
attribute vec3 vc;varying vec3 vC;
#endif
uniform float uT,uO,uF,uS,uB;uniform vec3 uP;varying float vK;varying vec3 vW;
#include <skinning_pars_vertex>
void main(){vK=0.;vA=ao;vM=mk;vU=uv;vP=position;vec3 transformed=position;vec3 objectNormal=${o?'on':'normal'};
#ifdef VC
vC=vc;
#endif
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
if(uF>0.){float y=max(0.,uv.y);transformed.x+=sin(uT*7.+y*5.)*y*y*uF;transformed.z+=cos(uT*5.3+y*4.)*y*y*uF*.7;}
#ifdef USE_INSTANCING
objectNormal=mat3(instanceMatrix)*objectNormal;{vec2 q=instanceMatrix[3].xz-uP.xz;vK=smoothstep(1.55,.75,abs(q.x))*smoothstep(.3,.7,q.y)*smoothstep(4.4,3.,q.y)*smoothstep(.35,.7,position.y)*.95;}transformed=(instanceMatrix*vec4(transformed,1.)).xyz;
if(uB>0.){vec2 q=instanceMatrix[3].xz*.0+transformed.xz-uP.xz;float d=length(q),y=max(0.,position.y),k=smoothstep(.85,.12,d)*uB;transformed.xz+=q/max(d,.05)*k*y*.95;transformed.y-=k*y*.5*y;}
if(uS>0.){float q=transformed.x*.83+transformed.z*.61;transformed.x+=(sin(uT*1.7+q)+sin(uT*2.9+q*1.7)*.4)*uS*position.y*position.y;}
#else
if(uS>0.){transformed.x+=(sin(uT*1.3+position.z*2.)+sin(uT*2.3+position.x*3.)*.5)*uS*position.y*position.y;}
#endif
vW=(modelMatrix*vec4(transformed,1.)).xyz;vec4 mv=modelViewMatrix*vec4(transformed,1.);vN=normalize(normalMatrix*objectNormal);
${o?'mv.xyz+=vN*uO*-mv.z;':''}vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`;
// Durchsicht vor der Figur: mit Kantenglättung weich, sonst feines Rauschen. du() liefert die Deckung
const DT=`varying float vK;uniform float a2;float ign(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}float dit(){if(vK<.01)return 1.;float k=1.-vK;if(a2>.5){k+=(ign()-.5)*.24;if(k<.06)discard;return clamp(k,0.,1.);}if(ign()<vK)discard;return 1.;}`;
// Sonnenschatten: sm = Welt (nur bei Bewegung neu), sd = Figuren (jedes Bild)
const SHG=`uniform sampler2D sm,sd;uniform mat4 sM;uniform float sK;
float upk(vec4 c){return dot(c,vec4(1.,.00392156863,1.53787e-5,6.0308629e-8));}
float pcf(sampler2D t,vec2 u,float z,float S){vec2 p=u*S-.5,i=floor(p),f=p-i;i=(i+.5)/S;float e=1./S;vec4 q=vec4(step(z,upk(texture2D(t,i))),step(z,upk(texture2D(t,i+vec2(e,0.)))),step(z,upk(texture2D(t,i+vec2(0.,e)))),step(z,upk(texture2D(t,i+e))));return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
float sEdge(vec2 q){vec2 a=abs(q-.5)*2.;return smoothstep(1.,.88,max(a.x,a.y));}
uniform float uT;const vec3 SHC=vec3(.50,.57,.78);
float sh1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh1(i),sh1(i+vec2(1,0)),f.x),mix(sh1(i+vec2(0,1)),sh1(i+vec2(1,1)),f.x),f.y);}
float sun(vec3 w,vec3 o){vec3 q=(sM*vec4(w+o,1.)).xyz;float s=pcf(sm,q.xy,q.z-.0011,2048.);
#ifndef LEAF
if(s>.01)s=min(s,pcf(sd,q.xy,q.z-.0011,1024.));
#endif
s=mix(1.,s,sEdge(q.xy));float c=sn(w.xz*.16+vec2(uT*.045,uT*.02));s*=1.-.34*smoothstep(.56,.80,c);return mix(1.,s,sK);}`;
const FS=DT+SHG+`varying vec3 vW;uniform sampler2D gT;uniform vec4 gS;uniform float gb,wv,gd;
varying vec4 vM;varying float vA;varying vec3 vN,vP,vV;varying vec2 vU;
#ifdef VC
varying vec3 vC;
#endif
uniform float hu;vec3 ton(vec3 c){float l=sqrt(dot(c,vec3(.3,.59,.11)));if(hu>2.4)return mix(c,vec3(.10,.12,.18)+vec3(.42,.46,.58)*l,clamp(hu-2.5,0.,1.)*.86);vec3 a=hu<1.5?vec3(.34,.14,.03):vec3(.12,.12,.34),b=hu<1.5?vec3(.98,.68,.14):vec3(.56,.64,.95),d=hu<1.5?vec3(1.,.96,.72):vec3(1.);return l<.56?mix(a,b,l/.56):mix(b,d,(l-.56)/.44);}
uniform vec3 c0,c1,c2,c3,c4,fogC;uniform float fu,gl,tx,tf,em,uF,uW,fl,fN,fF,wa,bk,mt,ms;uniform sampler2D map;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Zellen: Abstand zur Mitte, Abstand zur Fuge, Zellnummer
vec3 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);float q=h(i+g+7.),q2=h(i+g+31.7),q3=h(i+g+53.3);vec3 o=g+vec3(q,q2,q3)*.8+.1-f;float d=dot(o,o);if(d<a){b=a;a=d;id=q;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
// Oberfläche je Material: x = Höhe, y = Farbtiefe, z = Tonwert der Zelle
vec3 skin(vec3 p){p*=ms;
if(mt<1.5){float a=n3(vec3(p.x*52.,p.y*10.+p.z*13.,p.z*46.)),b=n3(vec3(p.x*21.,p.y*4.+p.z*6.,p.z*19.));return vec3(a*.55+b*.45,.55,b);}
if(mt<2.5){vec3 v=vor(p*vec3(19.,15.,17.));return vec3(smoothstep(.0,.34,v.y)*(1.-v.x*.55),.62,v.z);}
if(mt<3.5){vec3 v=vor(p*3.6+n3(p*6.)*1.1);float g=n3(p*31.)*.4+n3(p*12.)*.6,k=smoothstep(.35,.6,n3(p*3.1+5.));return vec3(mix(1.,smoothstep(.0,.06,v.y),k)*.42+g*.75,.7,n3(p*5.));}
if(mt<4.5){float a=n3(p*9.),b=n3(p*27.+n3(p*11.)*2.);return vec3(a*.55+smoothstep(.62,.95,b)*.45,.24,a);}
if(mt<5.5){float a=n3(vec3(p.x*70.,p.y*16.,p.z*30.));float b=n3(p*vec3(15.,6.,12.));return vec3(a*.6+b*.4,.5,b);}
if(mt<6.5){float w=n3(p*vec3(5.,2.,5.))*1.6,a=abs(n3(vec3(p.x*17.+w,p.y*2.6,p.z*17.+w))*2.-1.),b=n3(vec3(p.x*46.,p.y*9.,p.z*46.));return vec3(smoothstep(.03,.4,a)*.72+b*.3,.8,n3(p*4.));}
if(mt<7.5){float a=n3(vec3(p.x*8.,p.y*110.,p.z*8.)),b=n3(p*6.);return vec3(a*.18+b*.4+smoothstep(.76,.8,n3(vec3(p.x*30.,p.y*5.,p.z*30.)))*-.35,.45,b);}
if(mt<8.5){vec3 v=vor(p*24.);return vec3(smoothstep(.0,.4,v.x)*.7,.3,n3(p*5.));}
if(mt<9.5){float a=n3(p*6.),b=abs(n3(p*vec3(9.,5.,9.)+3.)*2.-1.);return vec3(smoothstep(.0,.07,b)*.5+a*.4,.3,a);}
if(mt<10.5){float a=n3(vec3(p.x*40.,p.y*6.,p.z*40.)),b=n3(p*8.);return vec3(a*.5+b*.5,.42,b);}
float a=n3(p*4.+vec3(0.,-uT*.35,0.)),b=n3(p*9.+vec3(uT*.2,-uT*.6,0.));return vec3(a*.6+b*.4,.6,a);}
float ed(float m){float a=max(fwidth(m),.0004);return smoothstep(-a,a,m);}
void main(){float cov=dit();vec3 N=normalize(vN),E=normalize(vV);
#if !defined(LEAF)&&!defined(NF)
if(!gl_FrontFacing)N=-N;
#endif
vec3 c=c0;float al=1.;
#ifdef VC
c=vC;
#endif
#ifdef MAP
vec4 tc=texture2D(map,vec2(vU.x*.5+bk,vU.y));if(tc.a<.02)discard;c=tc.rgb/max(tc.a,.001);al=tc.a;
#elif defined(LEAF)
vec4 tc=texture2D(map,vU);float la=(tc.a-.42)/max(fwidth(tc.a),.02)+.5;if(la<(a2>.5?.08:.5))discard;if(a2>.5)cov*=clamp(la,0.,1.);c*=tc.rgb/max(tc.a,.001)*1.55;
#else
c=mix(c,c1,ed(vM.x));c=mix(c,c2,ed(vM.y));c=mix(c,c3,ed(vM.z));c=mix(c,c4,ed(vM.w));if(hu>.5)c=ton(c);
#endif
if(gd>0.){float y=vW.y+(sn(vW.xz*3.)+sn(vec2(vW.x+vW.z,vW.y)*7.)-1.)*.12;c*=mix(vec3(.66,.68,.74),vec3(1.),smoothstep(-.02,gd,y));float q=sn(vec2(vW.x*1.7+vW.z*1.3,vW.y*2.1)+7.)*.6+sn(vec2(vW.x*5.+vW.z*4.,vW.y*6.))*.4;c*=mix(vec3(.93,.92,.95),vec3(1.05,1.04,1.),smoothstep(.3,.7,q));}
float cav=0.;if(mt>.5){float fd=1.-smoothstep(.012,.045,length(fwidth(vP))*ms);vec3 k=skin(vP);k.x=mix(.5,k.x,fd);vec3 X=dFdx(vV),Y=dFdy(vV),r1=cross(Y,N),r2=cross(N,X);float de=dot(X,r1),am=mt<1.5?.012:mt<2.5?.024:mt<3.5?.034:mt<4.5?.0055:mt<5.5?.012:mt<6.5?.034:.011;N=normalize(abs(de)*N-sign(de)*(dFdx(k.x)*r1+dFdy(k.x)*r2)*am/ms);
 c*=1.+(k.x-.62)*k.y*1.1;c=mix(c,c*mix(vec3(.80,.86,1.04),vec3(1.14,1.06,.9),k.z),.6*fd+.2);cav=k.x;
 float g_=dot(c,vec3(.3,.59,.11));c=max(vec3(0.),mix(vec3(g_),c,1.04));}
float n=n3(vP*tf)*.6+n3(vP*tf*2.7+3.)*.4;if(fu>0.){float q=n3(vec3(vP.x*34.,vP.y*7.+vP.z*9.,vP.z*30.));n=mix(n,q,.62*min(1.,fu));}
vec3 L=normalize(vec3(-.5,.78,.62));float d=dot(N,L)+(n-.5)*tx*1.1;
float so=step(.5,mt);
#ifdef LEAF
so=1.;
#endif
float sh_=1.;if(sK>0.){vec3 nw=(vec4(N,0.)*viewMatrix).xyz;sh_=sun(vW,nw*
#ifdef LEAF
.16
#else
.05
#endif
);}
float a=mix(smoothstep(-.34,-.1,d),smoothstep(-.55,.12,d),so),b=mix(smoothstep(.2,.46,d),smoothstep(.12,.8,d),so),top=smoothstep(.72,.98,d);a*=mix(.42,1.,sh_);b*=sh_;top*=sh_;
vec3 sh=c*c*.42+c*vec3(.22,.2,.34);vec3 li=min(vec3(1.),c*1.1+vec3(.045,.035,.0));
vec3 o=mix(sh,c*.9,a);o=mix(o,li,b);o+=top*.055;o*=1.+(n-.5)*tx;{float q=clamp(vA,0.,1.);o*=mix(vec3(1.),vec3(.30,.27,.40),q*.95);}
o+=vec3(.05,.07,.1)*smoothstep(-.2,-.9,N.y)*(.4+c);float fr=1.-max(0.,dot(N,E));o+=vec3(.45,.62,.8)*pow(fr,3.)*smoothstep(-.1,.7,dot(N,normalize(vec3(.8,.25,-.35))))*mix(.5,.72,step(.5,mt))*(.35+c);
if(wa>0.){o=mix(o,min(vec3(1.),c*1.25+.16),smoothstep(.35,.95,fr)*.55*wa);o+=vec3(.25,.4,.45)*smoothstep(.1,-.75,N.y+N.x*.4)*.42*wa;}
if(gl>0.&&so>.5){float s=max(0.,dot(N,normalize(L+E)));o+=(pow(s,42.)*.62+pow(s,9.)*.13)*min(1.2,gl)*mix(vec3(1.),c+.35,.45)*(1.-vA*.8);}else if(gl>0.){float s=dot(N,normalize(L+E));o+=smoothstep(1.-.05*gl-.012,1.-.05*gl+.012,s)*vec3(.8*min(1.,gl*1.4));float s2=dot(N,normalize(vec3(.62,-.35,.6)));o+=smoothstep(.93,.99,s2)*.13*gl;}
if(uF>0.){float k=pow(1.-fr,1.5)-vU.y*.55;o=mix(c1,c0,smoothstep(.0,.24,k));o=mix(o,c2,smoothstep(.3,.42,k));o=mix(o,vec3(1.,.98,.8),smoothstep(.62,.8,k));}
else o=mix(o,c,em);
o=mix(o,vec3(1.),fl);
if(gb<0.){float u=clamp(-vP.y/gb,0.,1.);o=texture2D(gT,vW.xz*gS.xy+gS.zw).rgb*mix(SHC,vec3(1.05,1.03,.96),sh_)*(vec3(1.)+c*mix(-.12,.62,u));}
if(gb>0.){float u=clamp(vP.y/gb,0.,1.);vec3 g_=texture2D(gT,vW.xz*gS.xy+gS.zw).rgb*mix(SHC,vec3(1.05,1.03,.96),sh_);float w=n3(vec3(vW.x*.5-uT*1.5,vW.z*.5+uT*.4,0.));o*=1.+wv*(smoothstep(.5,.78,w)-.25)*u*mix(.4,1.,sh_);o=mix(g_*mix(.8,1.,u),o,smoothstep(.0,1.,u));}
o=mix(o,fogC,smoothstep(fN,fF,vV.z));
gl_FragColor=vec4(o,al*uW*(a2>.5?cov:1.));}`;
// Tiefe für die Schatten
const ZFS=`varying vec2 vU;uniform sampler2D map;void main(){
#ifdef LEAF
if(texture2D(map,vU).a<.4)discard;
#endif
vec4 e=fract(vec4(1.,255.,65025.,16581375.)*min(gl_FragCoord.z,.99999));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
const OFS=DT+`varying vec4 vM;varying vec3 vV;uniform float hu;vec3 ton(vec3 c){float l=sqrt(dot(c,vec3(.3,.59,.11)));if(hu>2.4)return mix(c,vec3(.10,.12,.18)+vec3(.42,.46,.58)*l,clamp(hu-2.5,0.,1.)*.86);vec3 a=hu<1.5?vec3(.34,.14,.03):vec3(.12,.12,.34),b=hu<1.5?vec3(.98,.68,.14):vec3(.56,.64,.95),d=hu<1.5?vec3(1.,.96,.72):vec3(1.);return l<.56?mix(a,b,l/.56):mix(b,d,(l-.56)/.44);}
uniform vec3 c0,c1,c2,c3,c4,fogC,oc;uniform float ok,fl,fN,fF,uW;
#ifdef VC
varying vec3 vC;
#endif
void main(){float cov=dit();vec3 c=c0;
#ifdef VC
c=vC;
#else
c=mix(c,c1,step(0.,vM.x));c=mix(c,c2,step(0.,vM.y));c=mix(c,c3,step(0.,vM.z));c=mix(c,c4,step(0.,vM.w));
#endif
if(hu>.5)c=ton(c);vec3 o=mix(c*c*.26+vec3(.03,.015,.03),oc,ok);o=mix(o,vec3(1.),fl);o=mix(o,fogC,smoothstep(fN,fF,vV.z));gl_FragColor=vec4(o,cov);}`;
const C=c=>new THREE.Color(c||'#000');
function mat(o={}){const un={uP:U.pp,sm:U.sm,sd:U.sd,sM:U.sM,sK:U.sK,a2:U.a2,gT:U.gT,gS:U.gS,gb:{value:o.gb||0},gd:{value:o.gnd||0},wv:{value:o.wv||0},uB:{value:o.bend||0},uT:U.t,uO:U.o,fl:U.fl,fogC:U.fogC,fN:U.fN,fF:U.fF,uF:{value:o.flame||0},uS:{value:o.sway||0},uW:{value:o.op||1},gl:{value:o.gloss||0},fu:{value:o.fur||0},tx:{value:o.tex==null?.1:o.tex},tf:{value:o.tf||9},mt:{value:o.mt||0},ms:{value:o.ms||1},em:{value:o.em||0},wa:{value:o.water||0},bk:{value:0},hu:{value:0},map:{value:o.map||null},oc:{value:C(o.ol)},ok:{value:o.ol?1:0}};
 const cs=[o.c||'#fff',...(o.cs||[])];for(let i=0;i<5;i++)un['c'+i]={value:C(cs[i])};const df={};if(o.leaf){df.LEAF=1;un.map.value=o.leaf}if(o.map)df.MAP=1;if(o.vc)df.VC=1;if(o.nf)df.NF=1;const sk=!!o.skin,ex={derivatives:true};
 const m=new THREE.ShaderMaterial({uniforms:un,vertexShader:VS(0),fragmentShader:FS,defines:df,skinning:sk,extensions:ex,transparent:!!o.map||o.op<1,depthWrite:!o.map&&!(o.op<1),side:o.ds?THREE.DoubleSide:THREE.FrontSide,polygonOffset:!!o.map,polygonOffsetFactor:-2,polygonOffsetUnits:-4,alphaToCoverage:!(o.map||o.op<1)});
 m.opt=o;m.ol=o.noOl||o.map||o.flame?null:new THREE.ShaderMaterial({uniforms:un,vertexShader:VS(1),fragmentShader:OFS,defines:df,skinning:sk,side:THREE.BackSide,alphaToCoverage:true});return m}
// Schattenfassung eines Materials, erst bei Bedarf gebaut
function zmat(m){return m.zm||(m.zm=new THREE.ShaderMaterial({uniforms:m.uniforms,vertexShader:VS(0),fragmentShader:ZFS,defines:m.defines,skinning:m.skinning,side:THREE.DoubleSide,blending:THREE.NoBlending}))}
// ---------- Distanzfelder ----------
const rotM=r=>new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[0],r[1],r[2])).transpose().elements;
// Ellipsoid: Gelenk, Mitte, Radien, Weichheit, Drehung
const E=(b,c,r,k=.06,rot,sub)=>{const q=rot&&rotM(rot),[cx,cy,cz]=c,[a,e,f]=r,mr=min(a,e,f);return{b,k,sub,bb:[c,max(a,e,f)],f:(x,y,z)=>{x-=cx;y-=cy;z-=cz;if(q){const X=q[0]*x+q[4]*y+q[8]*z,Y=q[1]*x+q[5]*y+q[9]*z,Z=q[2]*x+q[6]*y+q[10]*z;x=X;y=Y;z=Z}const k0=sqrt(x*x/a/a+y*y/e/e+z*z/f/f),k1=sqrt(x*x/a/a/a/a+y*y/e/e/e/e+z*z/f/f/f/f);return k1<1e-6?-mr:k0*(k0-1)/k1}}};
// Kegelrumpf mit runden Enden; fl = Abflachung entlang einer Richtung
const R=(b,p,q,ra,rb,k=.05,sub)=>{const[ax,ay,az]=p,dx=q[0]-ax,dy=q[1]-ay,dz=q[2]-az,L=dx*dx+dy*dy+dz*dz||1e-6;return{b,k,sub,bb:[p,ra,q,rb],f:(x,y,z)=>{x-=ax;y-=ay;z-=az;let t=(x*dx+y*dy+z*dz)/L;t=t<0?0:t>1?1:t;const X=x-dx*t,Y=y-dy*t,Z=z-dz*t;return sqrt(X*X+Y*Y+Z*Z)-(ra+(rb-ra)*t)}}};
// Kette entlang einer Kurve: pts=[[x,y,z,r,gelenk]]
const chain=(b,pts,k=.05)=>pts.slice(1).map((q,i)=>R(q[4]||b,pts[i],q,pts[i][3],q[3],k));
// je Raumblock zählen nur die nahen Teile (gleiches Ergebnis, viel weniger Rechenarbeit)
function field(ps){const add=ps.filter(p=>!p.sub),sub=ps.filter(p=>p.sub);let A=add,S=sub;const F=(x,y,z)=>{let d=1e3;for(let i=0;i<A.length;i++){const p=A[i],e=p.f(x,y,z),k=p.k,h=k-abs(d-e);d=min(d,e);if(h>0)d-=h*h/(4*k)}for(let i=0;i<S.length;i++){const p=S[i],e=-p.f(x,y,z),k=p.k,h=k-abs(d-e);d=max(d,e);if(h>0)d+=h*h/(4*k)}return d};
 F.near=(x,y,z,h)=>{const v=add.map(p=>p.f(x,y,z)),m=min(...v),r=add.filter((p,i)=>v[i]<m+p.k+h);return[r,sub.filter(p=>p.f(x,y,z)<h+p.k)]};F.pick=(x,y,z,h)=>[add.filter(p=>p.f(x,y,z)<h+p.k),sub.filter(p=>p.f(x,y,z)<h+p.k)];F.use=l=>{A=l?l[0]:add;S=l?l[1]:sub};return F}
function mesh(F,lo,hi,st,F0){F0=F0||F;const near=F0.near&&new Map(),bk=(x,y,z)=>(x>>2)+512*((y>>2)+512*(z>>2));const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/st)+2),[nx,ny,nz]=n,G=new Float32Array(nx*ny*nz).fill(9),I=(x,y,z)=>x+nx*(y+ny*z),B=4;
 for(let z=0;z<nz;z+=B)for(let y=0;y<ny;y+=B)for(let x=0;x<nx;x+=B){const d=F(lo[0]+(x+1.5)*st,lo[1]+(y+1.5)*st,lo[2]+(z+1.5)*st);if(abs(d)>st*B*1.5){const v=d>0?9:-9;for(let c=z;c<min(nz,z+B);c++)for(let b=y;b<min(ny,y+B);b++)for(let a=x;a<min(nx,x+B);a++)G[I(a,b,c)]=v;continue}if(near){const l=F0.near(lo[0]+(x+1.5)*st,lo[1]+(y+1.5)*st,lo[2]+(z+1.5)*st,st*B*2.8);near.set(bk(x,y,z),l);F0.use(l)}
  for(let c=z;c<min(nz,z+B);c++)for(let b=y;b<min(ny,y+B);b++)for(let a=x;a<min(nx,x+B);a++)G[I(a,b,c)]=F(lo[0]+a*st,lo[1]+b*st,lo[2]+c*st);if(near)F0.use()}
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],Q=[],T=[],v=new Float32Array(8);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0;for(let i=0;i<8;i++){v[i]=G[I(x+(i&1),y+(i>>1&1),z+(i>>2))];if(v[i]<0)m|=1<<i}if(m==0||m==255)continue;let c=0,X=0,Y=0,Z=0;
  for(let i=0;i<8;i++)for(const b of[1,2,4]){if(i&b)continue;const j=i|b;if((v[i]<0)==(v[j]<0))continue;const t=v[i]/(v[i]-v[j]);X+=(i&1)+(b==1?t:0);Y+=(i>>1&1)+(b==2?t:0);Z+=(i>>2)+(b==4?t:0);c++}
  id[I(x,y,z)]=P.length/3;if(near)Q.push(bk(x,y,z));P.push(lo[0]+(x+X/c)*st,lo[1]+(y+Y/c)*st,lo[2]+(z+Z/c)*st)}
 const q=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?T.push(a,b,c,a,c,d):T.push(a,c,b,a,d,c)};
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const s=G[I(x,y,z)]<0;if(s!=(G[I(x+1,y,z)]<0))q(id[I(x,y-1,z-1)],id[I(x,y,z-1)],id[I(x,y,z)],id[I(x,y-1,z)],s);if(s!=(G[I(x,y+1,z)]<0))q(id[I(x-1,y,z-1)],id[I(x-1,y,z)],id[I(x,y,z)],id[I(x,y,z-1)],s);if(s!=(G[I(x,y,z+1)]<0))q(id[I(x-1,y-1,z)],id[I(x,y-1,z)],id[I(x,y,z)],id[I(x-1,y,z)],s)}
 const e=st*.6,N=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){if(near)F0.use(near.get(Q[i/3]));const x=P[i],y=P[i+1],z=P[i+2],a=F(x+e,y,z)-F(x-e,y,z),b=F(x,y+e,z)-F(x,y-e,z),c=F(x,y,z+e)-F(x,y,z-e),l=sqrt(a*a+b*b+c*c)||1;N[i]=a/l;N[i+1]=b/l;N[i+2]=c/l}if(near)F0.use();
 return{P,N,T}}
const attr=(g,n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));
function finish(g,mk,flat){const p=g.attributes.position,n=p.count;if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)attr(g,'uv',new Float32Array(n*2),2);const M=new Float32Array(n*4).fill(-1);if(mk)for(let i=0;i<n;i++)mk.forEach((f,k)=>M[i*4+k]=f(p.getX(i),p.getY(i),p.getZ(i),i));attr(g,'mk',M,4);
 if(!g.attributes.on){if(!flat)g.setAttribute('on',g.attributes.normal);else{const m=new Map(),N=g.attributes.normal,k=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join();for(let i=0;i<n;i++){const a=m.get(k(i))||[0,0,0];a[0]+=N.getX(i);a[1]+=N.getY(i);a[2]+=N.getZ(i);m.set(k(i),a)}const O=[];for(let i=0;i<n;i++){const a=m.get(k(i)),l=Math.hypot(...a)||1;O.push(a[0]/l,a[1]/l,a[2]/l)}attr(g,'on',O,3)}}return g}
// ---------- Flächen und Schläuche ----------
const curve=pts=>new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])));
// Schlauch mit Radius r(t); f = Abflachung
function tube(pts,r,o={}){const c=curve(pts),n=o.n||18,m=o.m||12,fr=c.computeFrenetFrames(n,false),P=[],UV=[],T=[],q=V();let nr=o.up?V(...o.up):null;for(let i=0;i<=n;i++){const t=i/n;c.getPoint(t,q);const tg=fr.tangents[i];let N,B;if(nr){B=V().crossVectors(tg,nr).normalize();N=V().crossVectors(B,tg).normalize()}else{N=fr.normals[i];B=fr.binormals[i]}const rr=max(.0008,r(t)),f=o.f||1;for(let j=0;j<m;j++){const a=j/m*2*PI,x=cos(a)*rr*f,y=sin(a)*rr;P.push(q.x+N.x*x+B.x*y,q.y+N.y*x+B.y*y,q.z+N.z*x+B.z*y);UV.push(j/m,t)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;T.push(a,b,a+m,b,b+m,a+m)}for(const[e,s]of[[0,1],[n,0]]){const k=P.length/3;c.getPoint(e/n,q);P.push(q.x,q.y,q.z);UV.push(.5,e/n);for(let j=0;j<m;j++){const a=e*m+j,b=e*m+(j+1)%m;s?T.push(k,b,a):T.push(k,a,b)}}
 const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'uv',UV,2);g.setIndex(T);g.computeVertexNormals();return g}
// Blatt/Flosse/Feder: Mittellinie, Breite w(t), Normale, Wölbung
function blade(pts,w,nr,o={}){const c=curve(pts),n=o.n||14,m=o.m||8,P=[],UV=[],T=[],th=o.th||.012,q=V(),tg=V(),N=V(),B=V(),n0=V(...nr);
 for(const s of[1,-1])for(let i=0;i<=n;i++){const t=i/n;c.getPoint(t,q);c.getTangent(t,tg);B.crossVectors(tg,n0).normalize();N.crossVectors(B,tg).normalize();const W=max(.0005,w(t));for(let j=0;j<=m;j++){const u=j/m*2-1,ww=(o.asym?W*(u>0?o.asym:1):W)*u,z=s*th*(1-u*u)*min(1,W/th/2)+(o.cup||0)*W*u*u+(o.fold?-abs(u)*W*o.fold:0)+(o.wave?sin(t*o.wave+u)*W*.12*abs(u):0);P.push(q.x+B.x*ww+N.x*z,q.y+B.y*ww+N.y*z,q.z+B.z*ww+N.z*z);UV.push(j/m,t)}}
 const S=(n+1)*(m+1);for(let k=0;k<2;k++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=k*S+i*(m+1)+j,b=a+1,d=a+m+1,e=d+1;k?T.push(a,d,b,b,d,e):T.push(a,b,d,b,e,d)}
 const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'uv',UV,2);g.setIndex(T);g.computeVertexNormals();return g}
// Flughaut zwischen Fingern (Punktlisten), mit durchhängendem Rand
function web(fs,sag=.16){const P=[],T=[],UV=[],n=10,m=8,cs=fs.map(curve);let k=0;const a=V(),b=V(),o=V(...fs[0][0]);for(let f=0;f<cs.length-1;f++){for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const u=j/m,t=i/n;cs[f].getPoint(t,a);cs[f+1].getPoint(t,b);a.lerp(b,u);const s=1-sag*4*u*(1-u)*t*t;a.sub(o).multiplyScalar(s).add(o);P.push(a.x,a.y,a.z-.05*4*u*(1-u)*t);UV.push(u,t)}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=k+i*(m+1)+j;T.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1)}k+=(n+1)*(m+1)}
 const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'uv',UV,2);g.setIndex(T);g.computeVertexNormals();return g}
const ball=(c,r,s=16)=>{const g=new THREE.SphereGeometry(1,s,s*.75|0);const a=typeof r=='number'?[r,r,r]:r;g.scale(...a);g.translate(...c);return g};
const flat=g=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('normal');q.computeVertexNormals();return q};
// Kristall oder Stein mit gebrochenen Flächen
const shard=(p,q,r,s=5)=>{const a=V(...p),b=V(...q),d=b.clone().sub(a),L=d.length(),g=new THREE.CylinderGeometry(r*.75,r,L*.62,s,1);g.translate(0,L*.31,0);const t=new THREE.ConeGeometry(r*.75,L*.38,s,1);t.translate(0,L*.81,0);const m=new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));m.setPosition(a);return[g,t].map(x=>flat(x.applyMatrix4(m)))};
function merge(gs){gs=gs.flat(9);const P=[],N=[],UV=[],T=[];let k=0;for(const g of gs){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));UV.push(u?u.getX(i):0,u?u.getY(i):0)}if(g.index)for(let i=0;i<g.index.count;i++)T.push(g.index.getX(i)+k);else for(let i=0;i<p.count;i++)T.push(i+k);k+=p.count}
 const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);attr(g,'uv',UV,2);g.setIndex(T);return g}
// ---------- Modell ----------
class Mod{constructor(){this.g=new THREE.Group();this.B={};this.rp={};this.list=[];this.eyes=[];this.b('root',null,[0,0,0])}
 b(n,par,p){const b=new THREE.Bone();b.name=n;const q=this.rp[n]=V(...p);if(par!=null){const r=this.rp[par];b.position.set(q.x-r.x,q.y-r.y,q.z-r.z);this.B[par].add(b)}else this.g.add(b);b.userData.p=b.position.clone();this.B[n]=b;this.list.push(b);return this}
 // verschmolzener Körper; paint=[[Farbe,Feldfunktion>0]]
 body(ps,o={}){ps=ps.flat(9);const F0=field(ps),F=o.disp?(x,y,z)=>F0(x,y,z)-o.disp(x,y,z):F0,lo=[9,9,9],hi=[-9,-9,-9];for(const p of ps){if(p.sub)continue;for(let i=0;i<p.bb.length;i+=2)for(let a=0;a<3;a++){lo[a]=min(lo[a],p.bb[i][a]-p.bb[i+1]-.05);hi[a]=max(hi[a],p.bb[i][a]+p.bb[i+1]+.05)}}
  const sp=max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),{P,N,T}=mesh(F,lo,hi,sp/((o.res||64)*(Mod.rf||1)),F0),g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);g.setIndex(T);
  const bn=[...new Set(ps.filter(p=>!p.sub).map(p=>p.b))],ix=bn.map(n=>this.list.indexOf(this.B[n])),SI=[],SW=[],wk=o.wk||22;for(let i=0;i<P.length;i+=3){if(o.wf){const s=o.wf(P[i],P[i+1],P[i+2]).map(([n,v])=>[v,this.list.indexOf(this.B[n])]).sort((a,b)=>b[0]-a[0]).slice(0,4);while(s.length<4)s.push([0,0]);const t=s.reduce((a,b)=>a+b[0],0)||1;s.forEach(q=>{SW.push(q[0]/t);SI.push(q[1])});continue}const w=bn.map(()=>0);for(const p of ps)if(!p.sub)w[bn.indexOf(p.b)]+=exp(-max(-.04,p.f(P[i],P[i+1],P[i+2]))*wk);const s=w.map((v,k)=>[v,ix[k]]).sort((a,b)=>b[0]-a[0]).slice(0,4);while(s.length<4)s.push([0,0]);const t=s.reduce((a,b)=>a+b[0],0)||1;s.forEach(q=>{SW.push(q[0]/t);SI.push(q[1])})}
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));attr(g,'skinWeight',SW,4);const pt=o.paint||[];finish(g,pt.map(p=>p[1]));
  const M=mat({c:o.c,cs:pt.map(p=>p[0]),gloss:o.gloss,tex:o.tex,tf:o.tf,water:o.water,em:o.em,op:o.op,fur:o.fur,mt:o.mt,ms:o.ms,skin:1});(this.sk||(this.sk=[])).push([g,M]);(this.bod||(this.bod=[])).push({g,M,F,pt,c:o.c,o,P,N,SI,SW});for(const m of[M,M.ol])if(m){const s=new THREE.SkinnedMesh(g,m);s.frustumCulled=false;this.g.add(s);(this.sm||(this.sm=[])).push(s)}return F}
 // starres Teil an einem Gelenk (Koordinaten in Ruhelage)
 add(bn,g,o={}){if(Array.isArray(g))g=merge(g);const r=this.rp[bn];g=g.clone();g.translate(-r.x,-r.y,-r.z);const pt=o.paint||[],U_=g.attributes.uv;finish(g,pt.map(p=>(x,y,z,i)=>p[1](x+r.x,y+r.y,z+r.z,U_?U_.getX(i):0,U_?U_.getY(i):0)),o.flat);const M=mat({...o,cs:pt.length?pt.map(p=>p[0]):o.cs});const m=new THREE.Mesh(g,M);m.frustumCulled=false;m.userData.o=o;m.userData.r=r;(this.ad||(this.ad=[])).push(m);if(o.map)m.renderOrder=o.ro||2;this.B[bn].add(m);if(M.ol){const l=new THREE.Mesh(g,M.ol);l.frustumCulled=false;this.B[bn].add(l)}return m}
 // aufgemaltes Detail, legt sich auf die Körperoberfläche
 decal(bn,F,c,dir,w,h,cv,o={}){if(o.eye&&this.ek){w*=this.ek;h*=this.ek}const d=V(...dir).normalize(),up=V(...(o.up||[0,1,0])),rt=V().crossVectors(d,up).normalize(),u2=V().crossVectors(rt,d).normalize(),n=12,P=[],UV=[],T=[],a=o.rot||0,ca=cos(a),sa=sin(a);let last=0;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=(i/n-.5)*w,y=(j/n-.5)*h,X=x*ca-y*sa,Y=x*sa+y*ca,p=V(...c).addScaledVector(rt,X).addScaledVector(u2,Y).addScaledVector(d,-.4);let t=0,k=0;for(;k<50;k++){const e=F(p.x+d.x*t,p.y+d.y*t,p.z+d.z*t);if(e<.0015)break;t+=e*.85;if(t>(o.far||.95))break}if(t>(o.far||.95))t=last||.4;last=t;p.addScaledVector(d,t-(o.off||.006));P.push(p.x,p.y,p.z);UV.push(i/n,j/n)}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;T.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}const g=new THREE.BufferGeometry();attr(g,'position',P,3);attr(g,'uv',UV,2);g.setIndex(T);g.computeVertexNormals();const tx=new THREE.CanvasTexture(cv);tx.anisotropy=4;tx.premultiplyAlpha=true;const m=this.add(bn,g,{map:tx,em:o.em==null?.75:o.em,tex:0,ds:1,ro:o.ro});{const q=(n>>1)*(n+1)+(n>>1),a_=i=>[P[i*3],P[i*3+1],P[i*3+2]];(this.dc||(this.dc=[])).push({p:a_(q),r:max(w,h)*.5,eye:o.eye,w,h,F,bn,top:Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,j)=>a_(j*(n+1)+i))),d,s:cv.eye})}if(o.eye)this.eyes.push(m);return m}
 done(){this.g.updateMatrixWorld(true);const s=new THREE.Skeleton(this.list);(this.sm||[]).forEach(m=>m.bind(s,new THREE.Matrix4()));return this}
 rest(){for(const b of this.list){b.position.copy(b.userData.p);b.rotation.set(0,0,0);b.scale.setScalar(b.userData.s||1)}}
 sc(n,s){this.B[n].userData.s=s;return this}
 blink(v){for(const e of this.eyes)e.material.uniforms.bk.value=v?.5:0}}
// Bild mit zwei Zuständen nebeneinander (offen | geschlossen)
function pic(w,h,f){const c=document.createElement('canvas');c.width=w*2;c.height=h;const g=c.getContext('2d');g.lineCap=g.lineJoin='round';for(let i=0;i<2;i++){g.save();g.beginPath();g.rect(i*w,0,w,h);g.clip();g.translate(i*w+w/2,h/2);f(g,i);g.restore()}return c}
// Auge: ir Farbe, lid 0..1 Oberlid, sl Neigung, lc Lidfarbe, wd Breite, look Blick
function eye(o){const cv=pic(192,192,(g,sh)=>{g.scale(1.5,1.5);const f=o.alm?1:0,W=min(52,(o.wd||44)*(f?1:1.06)),H=min(60,(o.ht||54)*(f?.96:.94)),s=o.s||(o.sl<0&&!f?1:1),ln=o.ln||'#120c12',lid=max((o.lid||0)*.72,f?.13:.09),sl=(o.sl||0)*.6+(f?.22:.03),x0=(o.look||0)*W*.3,y0=(o.ly||0)*H*.15+H*.06;g.scale(s,1);
 // Augenhöhle: weicher Schatten in der Haut
 {const q=g.createRadialGradient(0,0,W*.6,0,0,62);q.addColorStop(0,'rgba(14,6,16,.62)');q.addColorStop(.55,'rgba(14,6,16,.3)');q.addColorStop(1,'rgba(14,6,16,0)');g.fillStyle=q;g.save();g.scale(1,min(1,H/W*1.12));g.beginPath();g.arc(0,0,63,0,7);g.fill();g.restore()}
 const top=-H+2*H*lid*.62;const out=()=>{g.beginPath();g.moveTo(-W,H*.16+sl*-H*.25);g.bezierCurveTo(-W*.62,top*.92+sl*H*.55,W*.3,top*1.12-sl*H*.1,W,-H*.2-sl*H*.5);g.bezierCurveTo(W*.82,H*.55,W*.25,H*.86,-W*.12,H*.8);g.bezierCurveTo(-W*.6,H*.74,-W*.86,H*.45,-W,H*.16+sl*-H*.25)};
 if(sh){g.strokeStyle=ln;g.lineWidth=7;g.beginPath();g.moveTo(-W*.9,H*.2);g.quadraticCurveTo(0,H*.62,W*.95,H*.02);g.stroke();return}
 out();const wc=o.wc||(f?mixc(o.ir,'#17100f',.72):mixc('#efe8dc',o.ir,.14));g.fillStyle=wc;g.fill();g.save();g.clip();
 const r=(o.r||W*.74)*(f?1.02:.98),ry=r*(o.rh||1.08),q=g.createRadialGradient(x0,y0+ry*.35,r*.1,x0,y0,r*1.05);q.addColorStop(0,sh_(o.ir,.66));q.addColorStop(.42,sh_(o.ir,.16));q.addColorStop(.84,sh_(o.ir,-.4));q.addColorStop(1,sh_(o.ir,-.8));g.save();g.beginPath();g.ellipse(x0,y0,r,ry,0,0,7);g.fillStyle=q;g.fill();g.clip();
 for(let i=0;i<46;i++){const a=i/46*PI*2+sin(i*7.3)*.05,l=.62+.3*abs(sin(i*3.7));g.strokeStyle=i%2?sh_(o.ir,.62):sh_(o.ir,-.55);g.globalAlpha=.42;g.lineWidth=1.3;g.beginPath();g.moveTo(x0+cos(a)*r*.34,y0+sin(a)*ry*.4);g.lineTo(x0+cos(a)*r*l,y0+sin(a)*ry*l);g.stroke()}g.restore();g.globalAlpha=1;g.lineWidth=4;g.strokeStyle=sh_(o.ir,-.85);g.beginPath();g.ellipse(x0,y0,r,ry,0,0,7);g.stroke();
 const sp=o.slit||f;g.beginPath();if(sp){const w=r*(o.slit?.17:.24),h=ry*.84;g.moveTo(x0,y0-h);g.quadraticCurveTo(x0+w*2,y0,x0,y0+h);g.quadraticCurveTo(x0-w*2,y0,x0,y0-h)}else g.ellipse(x0,y0,r*.46,ry*.5,0,0,7);g.fillStyle='#07040a';g.fill();
 // Lidschatten und nasser Glanz
 {const y=g.createLinearGradient(0,top-4,0,top+H*.85);y.addColorStop(0,'rgba(6,2,10,.66)');y.addColorStop(.42,'rgba(6,2,10,.2)');y.addColorStop(1,'rgba(6,2,10,0)');g.fillStyle=y;g.fillRect(-64,-64,128,128)}
 g.fillStyle='#fff';g.beginPath();g.ellipse(x0-r*.32,max(top+H*.36,y0-ry*.38),r*.23,r*.27,.4,0,7);g.fill();g.fillStyle='rgba(255,255,255,.42)';g.beginPath();g.ellipse(x0+r*.3,y0+ry*.46,r*.32,r*.14,-.4,0,7);g.fill();g.restore();
 out();g.lineWidth=3.6;g.strokeStyle=ln;g.stroke();
 // Oberlid läuft nach außen spitz aus
 g.fillStyle=ln;g.beginPath();g.moveTo(-W-4,H*.2+sl*-H*.25);g.bezierCurveTo(-W*.66,top*.92+sl*H*.55-7,W*.3,top*1.12-sl*H*.1-10,W+9,-H*.26-sl*H*.6);g.bezierCurveTo(W*.4,top*1.12-sl*H*.1+3,-W*.6,top*.92+sl*H*.55+3,-W-4,H*.2+sl*-H*.25);g.fill();
 if(o.lash)for(const k of[.55,.85]){g.lineWidth=4.5;g.strokeStyle=ln;g.beginPath();g.moveTo(W*k,top*(1.1-k*.7));g.quadraticCurveTo(W*k+10,top*(1.1-k*.7)-3,W*k+16,top*(1.1-k*.7)-13);g.stroke()}});cv.eye=o;return cv}
const mixc=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
const sh_=(c,a)=>sh(c,a);
// ---------- Aufnahme eines Modells ----------
const D={},cache={};let sc,cam;
const T3={V,E,R,chain,field,tube,blade,web,ball,flat,shard,merge,curve,Mod,pic,eye,mat,finish,attr,sst,mixN,mesh,U};
const has=id=>!!D[id]&&api.ok&&typeof GL!='undefined'&&!!GL;
// Klangfarbe: 0 normal, 1 Goldton, 2 Silberton, 2.5–3.5 verstummt
function hue(m,v){if((m.hu||0)==v)return m;m.hu=v;(m.g||m).traverse(o=>{const u=o.material&&o.material.uniforms;if(u&&u.hu)u.hu.value=v});return m}
// Weltfassung: gröberes Netz, eigener Speicher, Doppelgänger teilen sich die Netze
const WC={};
function dup(m){const q=Object.create(Mod.prototype);q.g=m.g.clone();q.B={};q.list=[];q.eyes=[];const A_=[],B_=[];m.g.traverse(o=>A_.push(o));q.g.traverse(o=>B_.push(o));const mp=new Map(A_.map((o,i)=>[o,B_[i]]));m.list.forEach(b=>{const n=mp.get(b);n.userData=b.userData;q.list.push(n);q.B[b.name]=n});q.eyes=m.eyes.map(e=>mp.get(e));A_.forEach((o,i)=>{if(o.isSkinnedMesh)B_[i].bind(new THREE.Skeleton(q.list,o.skeleton.boneInverses),o.bindMatrix)});q.def=m.def;q.bx=m.bx;return q}
function getW(id,hu){const k=id+'|'+(hu||0);let c=WC[k];if(!c){const m=new Mod();Mod.rf=.6;try{D[id].build(m,T3)}finally{Mod.rf=1}m.done();m.def=D[id];m.bx=new THREE.Box3().setFromObject(m.g);hue(m,hu||0);c=WC[k]={l:[m]}}c.use=++getW.n;let m=c.l.find(q=>!q.used);if(!m){m=dup(c.l[0]);c.l.push(m)}m.used=1;
 const ks=Object.keys(WC);if(ks.length>9){let o=null;for(const q of ks)if(!WC[q].l.some(e=>e.used)&&(!o||WC[q].use<WC[o].use))o=q;if(o){free(WC[o].l[0]);delete WC[o]}}return m}getW.n=0;
function get(id,hu){const m=get0(id);return hue(m,hu||0)}
function get0(id){if(!cache[id]){const m=new Mod();D[id].build(m,T3);m.done();m.def=D[id];cache[id]=m;get0.n=(get0.n||0)+1;m.use=get0.n;const ks=Object.keys(cache).filter(k=>!isNaN(k));if(ks.length>14){let o=null;for(const k of ks)if(k!=id&&(!o||cache[k].use<cache[o].use))o=k;free(cache[o]);delete cache[o]}}cache[id].use=++get0.n;return cache[id]}
function free(m){m.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const u=o.material.uniforms;if(u&&u.map.value)u.map.value.dispose();o.material.dispose()}})}
// Pose: act idle|look|move|atk|hit|faint, p 0..1
function pose(m,id,a={}){const t=a.t==null?tick/1000:a.t,p=a.p||0;m.rest();const B=m.B,bl=(t*.31+id*.37)%1;m.blink(a.act=='faint'||a.act=='hit'||(a.act!='atk'&&a.blink!==0&&bl>.965));const an=D[id].anim;
 // Angriff blendet weich aus der Ruhe heraus und wieder zurück, damit nichts springt
 const w=a.act=='atk'?sst(0,.13,p)*(1-sst(.8,1,p)):1;if(an&&w<1){an(B,t,'idle',0,sin);for(const b of m.list){const u=b.userData;(u.q0||(u.q0=new THREE.Quaternion())).copy(b.quaternion);(u.p0||(u.p0=V())).copy(b.position);(u.s0||(u.s0=V())).copy(b.scale)}m.rest()}
 an&&an(B,t,a.act||'idle',p,sin);if(an&&w<1)for(const b of m.list){const u=b.userData;b.quaternion.slerp(u.q0,1-w);b.position.lerp(u.p0,1-w);b.scale.lerp(u.s0,1-w)}
 // Füße bleiben auf dem Boden: gemessene Höhe je Art, 21 Stützstellen
 if(a.act=='atk'&&api.FL&&api.FL[id]&&!a.roh){const l=api.FL[id],x=min(1,max(0,p))*20,i=min(19,x|0);B.root.position.y+=(l[i]+(l[i+1]-l[i])*(x-i))/1000}
 if(a.act=='hit'){const k=sin(min(1,p)*PI);B.root.rotation.x-=k*.3;B.root.position.z-=k*.14}
 if(a.act=='faint'){const k=sst(0,1,p);B.root.rotation.z+=k*(D[id].fz||1.1);B.root.position.y-=k*.05}m.g.updateMatrixWorld(true)}
// zeichnet Modell auf eine 2D-Fläche. vw = sichtbare Höhe in Modelleinheiten, Füße bei foot (0..1 von oben)
function shot(q,m,x,y,px,o){const r=GL.r,cv_=r.domElement,W=min(cv_.width,cv_.height,Math.round(px*(o.dpr||1)));if(!sc){sc=new THREE.Scene();cam=new THREE.PerspectiveCamera(16,1,.5,60)}
 const vw=o.vw,ft=o.foot==null?.9:o.foot,pt=o.pitch==null?.2:o.pitch,ds=vw/2/Math.tan(8*PI/180),cy=(ft-.5)*vw+(o.cy||0);cam.position.set(0,cy+sin(pt)*ds,cos(pt)*ds);cam.lookAt(0,cy,0);cam.updateMatrixWorld();
 const S_=[U.fN.value,U.fF.value,U.o.value],sk_=U.sK.value,a2_=U.a2.value;U.sK.value=0;U.a2.value=0;U.fN.value=900;U.fF.value=1e3;U.o.value=.0029*(o.lw||1)*2*Math.tan(8*PI/180)*2;U.fl.value=o.fl||0;m.g.rotation.y=o.yaw||0;const pr=m.g.parent;sc.add(m.g);
 const ac=r.autoClear;r.setRenderTarget(null);r.setClearColor(0,0);r.setScissorTest(true);r.setViewport(0,0,W,W);r.setScissor(0,0,W,W);r.clear();r.render(sc,cam);r.setScissorTest(false);r.setViewport(0,0,cv_.width,cv_.height);sc.remove(m.g);if(pr&&pr!=sc)pr.add(m.g);
 U.fl.value=0;[U.fN.value,U.fF.value,U.o.value]=S_;U.sK.value=sk_;U.a2.value=a2_;q.imageSmoothingQuality='high';const D_=px/(o.k||1),e_=D_*2/W;q.drawImage(cv_,2,cv_.height-W+2,W-4,W-4,x+e_,y+e_,D_-e_*2,D_-e_*2)}
const api={ok:1,zmat,SHG,D,T:T3,has,get,getW,hue,pose,shot,free,U,cache,V};return api})();
