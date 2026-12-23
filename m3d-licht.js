'use strict';
// ===== Sonne: echte Schatten der Welt, Bodenfläche mit Licht, wandernde Wolkenschatten =====
const LICHT=M3.ok?(()=>{const U=M3.U,{abs,round,min,max}=Math,DIR=new THREE.Vector3(-.60,.80,.10).normalize(),N1=2048,N2=1024;
let S=null,HB=13;
function init(){const r=GL.r,o={minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false},cam=new THREE.OrthographicCamera(-HB,HB,HB,-HB,1,60);
 S={cam,a:new THREE.WebGLRenderTarget(N1,N1,o),b:new THREE.WebGLRenderTarget(N2,N2,o),B:new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),k:''};U.sm.value=S.a.texture;U.sd.value=S.b.texture}
// Szene mit Tiefen-Materialien zeichnen
function pass(roots,rt){const r=GL.r,sw=[],hid=[];for(const g of roots)if(g){g.updateMatrixWorld();g.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(m.opt&&!m.opt.map&&!(m.opt.op<1)&&!m.opt.nosh&&!(m.opt.em>.8)){sw.push(o,m);o.material=M3.zmat(m)}else if(o.visible){hid.push(o);o.visible=false}})}
 const c=r.getClearColor(new THREE.Color()),al=r.getClearAlpha(),ac=r.autoClear;r.setRenderTarget(rt);r.setClearColor('#ffffff',1);r.clear();r.autoClear=false;for(const g of roots)if(g&&g.visible!==false)r.render(g,S.cam);r.autoClear=ac;r.setClearColor(c,al);r.setRenderTarget(null);
 for(let i=0;i<sw.length;i+=2)sw[i].material=sw[i+1];for(const o of hid)o.visible=true}
const ST={cave:.55,volcano:.75,night:.7,snow:.85,sky:.7};
function on(){return !!GL&&!AQ.low&&typeof A!='undefined'&&A&&A.id<100}
function run(){if(!on()){U.sK.value=0;return}if(!S)init();
 const nf=A.cave?0:dayPhase().nf,k=(ST[A.b]||1)*(1-nf*.45)*(raining()?.55:1);U.sK.value=k;
 {const n=XR>9?17:13;if(n!=HB){HB=n;const c=S.cam;c.left=c.bottom=-n;c.right=c.top=n;c.updateProjectionMatrix();S.k=''}}
 const X=round(GL.cx),Z=round(GL.cz),key=A.id+','+X+','+Z+','+GL.gen;
 if(key!=S.k){S.k=key;const c=S.cam,t=new THREE.Vector3(X+.9,0,Z-5.6+CAM_Z*1.5);c.position.copy(t).addScaledVector(DIR,30);c.up.set(0,0,-1);c.lookAt(t);c.updateMatrixWorld();
  // auf ganze Schattenpunkte einrasten, damit nichts flimmert
  const q=2*HB/N1,e=c.matrixWorld.elements,rx=new THREE.Vector3(e[0],e[1],e[2]),ry=new THREE.Vector3(e[4],e[5],e[6]),a=c.position.dot(rx),b=c.position.dot(ry);c.position.addScaledVector(rx,round(a/q)*q-a).addScaledVector(ry,round(b/q)*q-b);c.updateMatrixWorld();c.updateProjectionMatrix();
  U.sM.value.copy(S.B).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse.copy(c.matrixWorld).invert());U.sK.value=0;pass([GL.tg,GL.grp],S.a);U.sK.value=k}
 U.sK.value=0;pass([GL.hg,typeof LEB!='undefined'&&LEB.grp],S.b);U.sK.value=k}
// Boden: gemalte Farbe mal Licht; ohne echte Schatten kommen gemalte Schatten aus bs
const GFS=M3.SHG+`varying vec2 vU;varying vec3 vW;varying float vD;uniform sampler2D map,bs;uniform float fN,fF,hb;uniform vec3 fogC,wm;
void main(){vec3 c=texture2D(map,vU).rgb;float s=1.;if(sK>0.)s=sun(vW,vec3(0.,.04,0.));else if(hb>.5)s=1.-texture2D(bs,vU).a*.8;c*=mix(SHC,wm,s);c=mix(c,fogC,smoothstep(fN,fF,vD));gl_FragColor=vec4(c,1.);}`;
function boden(tx,bs){return new THREE.ShaderMaterial({uniforms:{map:{value:tx},bs:{value:bs||null},hb:{value:bs?1:0},wm:{value:new THREE.Color(1.05,1.03,.96)},sm:U.sm,sd:U.sd,sM:U.sM,sK:U.sK,uT:U.t,fN:U.fN,fF:U.fF,fogC:U.fogC},vertexShader:'varying vec2 vU;varying vec3 vW;varying float vD;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;}',fragmentShader:GFS})}
// feste Szene (Kampfplatz) einmal mit Sonne belegen
function still(G,x,z,h){if(!S)init();const c=S.cam,t=new THREE.Vector3(x,0,z);c.left=c.bottom=-h;c.right=c.top=h;c.position.copy(t).addScaledVector(DIR,30);c.up.set(0,0,-1);c.lookAt(t);c.updateMatrixWorld();c.updateProjectionMatrix();U.sM.value.copy(S.B).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse.copy(c.matrixWorld).invert());U.sK.value=0;pass([G],S.a);pass([],S.b);c.left=c.bottom=-HB;c.right=c.top=HB;c.updateProjectionMatrix();S.k=''}
return{run,boden,on,DIR,still}})():undefined;
