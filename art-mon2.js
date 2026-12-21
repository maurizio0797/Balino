'use strict';
// ===== Animo-Baukasten: 77 weitere Arten (58–134) aus handgebauten Körperformen und Merkmalen =====
(()=>{
const K=_AM.K,{S,L,F,pE,pC,pT,pP,tr,samp,tube,soft,gsh,glow,spark,hl,eye,claw,fang,paw,hleg,fleg,haunch,horn,crys,fire,leafS,feather,furTex,scales,blush,beastHead,birdHead,dragonHead,serpHead,serpBody,batWing,fwing,foldWing,quills,ghostP,mix,al,OL}=K;
const{sin,cos,PI,abs,atan2}=Math,TAU=PI*2;let g,R;
const mir=(x,fn)=>{g.save();g.translate(2*x,0);g.scale(-1,1);fn();g.restore()};
const cream=c=>mix(c,'#fff8e4',.62);
// ---------- Merkmale ----------
function pat(t,sp,x0,y0,x1,y1){const{c1,c2,c3}=sp;if(!t)return;const w=x1-x0,h=y1-y0;
 if(t=='spots')for(let i=0;i<9;i++){const r=1.5+R()*2.4;el(g,x0+R()*w,y0+R()*h,r,r*.85,al(c2,.85))}
 else if(t=='stripes')for(let i=0;i<6;i++){const x=x0+5+i*(w-8)/5;L([x,y0-2,x+3,y0+h*.3,x+1,y0+h*.55],al(c2,.9),2.3)}
 else if(t=='fur')furTex(x0,y0,x1,y1,34,sh(c1,-.35),.35,3,.5);
 else if(t=='scale')scales(x0,y0,x1,y1,3.4,OL(c1),.3,.5);
 else if(t=='stars')for(let i=0;i<7;i++)spark(x0+R()*w,y0+R()*h,1+R()*1.3,c3);
 else if(t=='crack')for(let i=0;i<6;i++){const x=x0+R()*w,y=y0+R()*h*.8;g.save();g.shadowColor=c3;g.shadowBlur=4;L([x,y,'k',x+3,y+4,'k',x+1,y+7,'k',x+5,y+11],c3,1.3);g.restore();L([x,y,'k',x+3,y+4,'k',x+1,y+7,'k',x+5,y+11],'#fff6c8',.5)}
 else if(t=='rock')for(let i=0;i<9;i++){const x=x0+R()*w,y=y0+R()*h;L([x,y,'k',x+4,y+2,'k',x+6,y+6],al(OL(c1),.45),.7)}
 else if(t=='spines')for(let i=0;i<16;i++){const x=x0+R()*w,y=y0+R()*h;L([x-1.4,y,x+1.4,y],al('#fff8d8',.9),.5);L([x,y-1.4,x,y+1.4],al('#fff8d8',.9),.5)}
 else if(t=='bark')for(let i=0;i<9;i++){const x=x0+R()*w,y=y0+R()*h*.7;L([x,y,x+1,y+5,x-.5,y+10],al(OL(c1),.5),.8)}}
function bk1(t,x,y,a,z,i,sp){const{c2,c3}=sp,q=a+PI/2;
 if(t=='spike')S(pC(tr([-2.4,1,'k',0,-8*z,2.4,1],x,y,q)),c3,{d:.8,lw:1.3});
 else if(t=='leaf')leafS(x,y,8*z,2.4,a,i%2?c2:sh(c2,.15),{lw:1});
 else if(t=='crys')crys(x,y+1,9.5*z,2.5,q,c3,{gl:i==1});
 else if(t=='flame')fire(x,y+2,3.4*z,9.5*z,.15,{gl:0});
 else if(t=='plate')S(pC(tr([-3.6,1,-2.6,-4*z,'k',0,-7.5*z,2.6,-4*z,3.6,1],x,y,q)),c2,{d:1,lw:1.3});
 else if(t=='mane')S(pC(tr([-3,1,'k',-1.5,-7*z,1,-2,'k',4,-6*z,3,1],x,y,q)),c2,{d:.8,lw:1.2});
 else if(t=='puff')S(pE(x,y-1.5,5*z,4.2*z),c2,{d:1.3,lw:1.3})}
function back(t,n,P,sp,o){if(!t)return;for(let i=0;i<n;i++){const u=n>1?i/(n-1):.5,[x,y,a]=P(u);bk1(t,x,y,a,(o.bs||1)*(1-abs(u-.45)*.7),i,sp)}}
function horns(t,x,y,s,sp,o){const{c2,c3}=sp,hc=o.hc||'#f0e6d0';if(!t)return;
 if(t=='one')horn([x-s*.45,y-s*.7,x-s*.9,y-s*1.4,x-s*1.5,y-s*1.9],s*.2,hc);
 else if(t=='two'){horn([x-s*.35,y-s*.8,x-s*.2,y-s*1.4,x+s*.3,y-s*1.75],s*.16,sh(hc,-.2));horn([x+s*.2,y-s*.9,x+s*.55,y-s*1.5,x+s*1.25,y-s*1.75],s*.2,hc)}
 else if(t=='ram')horn([x+s*.3,y-s*.8,x+s*1.15,y-s*1,x+s*1.25,y-s*.1,x+s*.55,y+s*.15,x+s*.4,y-s*.4],s*.27,hc,{rs:1});
 else if(t=='antler'){const br=(p,w,c)=>S(pT(p,[w,w*.7,w*.4]),c,{d:.6,lw:1.3});const d=sh(hc,-.2);br([x-s*.4,y-s*.85,x-s*.5,y-s*1.5,x-s*.2,y-s*2.1],s*.12,d);br([x-s*.48,y-s*1.4,x-s*.95,y-s*1.75],s*.09,d);
  br([x+s*.1,y-s*.9,x+s*.2,y-s*1.6,x+s*.7,y-s*2.3],s*.14,hc);br([x+s*.2,y-s*1.5,x-s*.25,y-s*1.95],s*.1,hc);br([x+s*.45,y-s*1.95,x+s*1.05,y-s*1.95],s*.1,hc);
  if(o.al)[[x+s*.7,y-s*2.3],[x-s*.25,y-s*1.95],[x+s*1.05,y-s*1.95],[x-s*.2,y-s*2.1],[x-s*.95,y-s*1.75]].forEach(([a,b],i)=>leafS(a,b,s*.6,s*.2,-1.6+i*.5,c2,{lw:.9}))}
 else if(t=='crys'){crys(x-s*.1,y-s*.8,s*1.05,s*.22,-.2,c3,{gl:1});crys(x+s*.38,y-s*.75,s*.72,s*.18,.35,c3)}
 else if(t=='flame')fire(x+s*.05,y-s*.65,s*.5,s*1.35,.15);
 else if(t=='leaf'){leafS(x+s*.1,y-s*.8,s*.95,s*.25,-2.3,c2,{lw:1});leafS(x+s*.2,y-s*.75,s*.75,s*.21,-1.6,sh(c2,.15),{lw:1})}
 else if(t=='moon'){glow(x+s*.1,y-s*1.5,s*1,c3,.4);S(pC([x-s*.25,y-s*2,x+s*.55,y-s*1.55,x+s*.1,y-s*.95,'k',x+s*.22,y-s*1.5]),c3,{d:.6,lw:1.2})}
 else if(t=='nub'){S(pE(x-s*.15,y-s*1,s*.16,s*.27,.2),hc,{d:.5,lw:1.2});S(pE(x+s*.4,y-s*.98,s*.17,s*.28,-.2),hc,{d:.5,lw:1.2})}
 else if(t=='bolt')S(pP(tr([0,0,3,-5,1,-5,4,-11,-2,-6,0,-6,-3,0],x+s*.1,y-s*.8,.15,s/8)),c3,{d:.5,lw:1.2})}
function topF(t,x,y,s,sp,o){const{c1,c2,c3}=sp;if(!t)return;
 if(t=='sprout'){L([x,y+2,x+.5,y-s*.5],OL(c2),1.6);leafS(x+.5,y-s*.45,s*.95,s*.27,-2.5,c2,{lw:1.1});leafS(x+.5,y-s*.45,s*.85,s*.25,-.6,sh(c2,.15),{lw:1.1})}
 else if(t=='ant'){L([x-s*.3,y+1,x-s*.6,y-s*.6,x-s*.95,y-s*.9],OL(c1),1.4);L([x+s*.3,y+1,x+s*.5,y-s*.7,x+s*.9,y-s*1],OL(c1),1.4);glow(x+s*.9,y-s*1,s*.7,c3,.6);el(g,x+s*.9,y-s*1,s*.22,s*.22,c3,OL(c3));el(g,x-s*.95,y-s*.9,s*.18,s*.18,c3,OL(c3))}
 else if(t=='cap')S(pC([x-s*1.6,y+s*.25,x-s*1.15,y-s*.7,x,y-s*1.15,x+s*1.15,y-s*.7,x+s*1.6,y+s*.25,x,y+s*.5]),c2,{d:2,in:()=>{for(let i=0;i<7;i++)el(g,x-s+R()*s*2,y-s*.85+R()*s*.9,s*.17,s*.14,'#fff8e8')}});
 else if(t=='puff')[[-.75,0,.6],[.65,-.05,.65],[0,-.5,.8]].forEach(([a,b,r])=>S(pE(x+a*s,y+b*s,r*s,r*s*.85),c2,{d:1.4,lw:1.4}));
 else if(t=='flower'){for(let i=0;i<7;i++){const a=PI+i/6*PI;S(pE(x+cos(a)*s*.8,y+sin(a)*s*.62,s*.44,s*.3,a),i%2?c2:sh(c2,.15),{d:.8,lw:1.2})}el(g,x,y-s*.08,s*.32,s*.26,c3,OL(c3))}
 else if(t=='spikes')quills(x,y+s*.7,s*1.15,s*.95,-2.7,-.45,7,s*.85,c2,{w:1.9,sweep:0});
 else horns(t,x,y+s*.85,s,sp,o)}
function ears(t,x,y,w,s,sp){const{c1,c2}=sp;[-1,1].forEach(d=>{const ex=x+d*w,c=d<0?sh(c1,-.2):c1;
 if(t=='round')S(pE(ex,y,s*.5,s*.5),c,{d:1,lw:1.5,in:()=>el(g,ex,y+s*.05,s*.27,s*.27,c2)});
 else if(t=='cat')S(pC([ex-s*.45,y+s*.4,'k',ex+d*s*.25,y-s*.8,ex+s*.45,y+s*.4]),c,{d:1,lw:1.5,in:()=>F(pC([ex-s*.2,y+s*.4,'k',ex+d*s*.2,y-s*.35,ex+s*.22,y+s*.4]),c2)});
 else if(t=='long')S(pC([ex-s*.3,y+s*.4,ex-s*.35+d*s*.3,y-s*.9,'k',ex+d*s*.5,y-s*1.75,ex+s*.35+d*s*.3,y-s*.8,ex+s*.3,y+s*.4]),c,{d:1,lw:1.5,in:()=>F(pE(ex+d*s*.25,y-s*.7,s*.14,s*.6,d*.2),c2)});
 else if(t=='fin')S(pC([ex,y+s*.5,'k',ex+d*s*1.15,y-s*.5,ex+d*s*.6,y+s*.1,'k',ex+d*s*1.25,y+s*.55,ex+d*s*.2,y+s*.85]),c2,{d:.8,lw:1.4});
 else if(t=='droop')S(pC([ex-s*.3,y,ex+d*s*.5,y-s*.1,ex+d*s*.95,y+s*.9,'k',ex+d*s*.6,y+s*1.5,ex+d*s*.1,y+s*.9]),c,{d:1,lw:1.5})})}
function face(x,y,s,sp,o){const{c1}=sp,ic=o.ic||'#2a3a6a',m=o.m??0,eo={ic,m,sk:o.sk||c1,h:o.eh||1.15,glow:o.eg,solid:o.solid,pup:o.pup};
 eye(x-s*.55,y,s*.42,{...eo,far:1});eye(x+s*.5,y+s*.03,s*.47,eo);const my=y+s*.78,mx=x-s*.08,mo=o.mo||'smile',lc=o.lc||OL(c1);
 if(s>4&&!o.solid){if(m==0){L([x-s*.82,y-s*.66,x-s*.55,y-s*.76,x-s*.3,y-s*.68],al(lc,.45),s*.07);L([x+s*.2,y-s*.7,x+s*.52,y-s*.82,x+s*.84,y-s*.7],al(lc,.45),s*.07)}if(mo!='beak'){el(g,x-s*.14,y+s*.5,s*.05,s*.04,al(lc,.5));el(g,x+s*.06,y+s*.51,s*.05,s*.04,al(lc,.5))}}
 if(mo=='smile'){L([mx-s*.4,my,mx,my+s*.24,mx+s*.4,my],lc,.9);L([mx-s*.46,my-s*.08,mx-s*.38,my+s*.03],lc,.6);L([mx+s*.46,my-s*.08,mx+s*.38,my+s*.03],lc,.6);L([mx-s*.16,my+s*.36,mx,my+s*.4,mx+s*.16,my+s*.36],al(lc,.3),.5)}
 else if(mo=='open')S(pC([mx-s*.42,my-s*.05,mx+s*.42,my,mx,my+s*.52]),'#3a1430',{d:.4,e:0,lw:1,rim:0,in:()=>{el(g,mx,my+s*.46,s*.24,s*.16,'#ff7a9a');L([mx,my+s*.34,mx,my+s*.52],'rgba(160,40,80,.6)',.4);g.fillStyle='#fffdf4';g.fillRect(mx-s*.2,my-s*.1,s*.4,s*.16)}});
 else if(mo=='fang'){L([mx-s*.45,my,mx,my+s*.12,mx+s*.45,my-s*.02],lc,.9);fang(mx-s*.25,my+s*.03,s*.3,s*.1);fang(mx+s*.22,my+s*.05,s*.3,s*.1)}
 else if(mo=='frown')L([mx-s*.4,my+s*.16,mx,my,mx+s*.4,my+s*.16],lc,.9);
 else if(mo=='beak')S(pC([mx-s*.3,my-s*.3,'k',mx-s*.95,my+s*.05,mx-s*.25,my+s*.25]),o.bc||'#ffb84a',{d:.4,lw:1.1});
 else if(mo=='jag')S(pC([mx-s*.6,my-s*.1,'k',mx-s*.3,my+s*.2,'k',mx,my-s*.02,'k',mx+s*.3,my+s*.22,'k',mx+s*.6,my-s*.06,mx,my+s*.55]),'#2a0c22',{d:0,e:0,lw:1,rim:0,in:()=>{fang(mx-s*.3,my,s*.26,s*.09);fang(mx+s*.28,my+.2,s*.26,s*.09)}});
 if(o.nose){K.nose(x-s*.06,y+s*.56,s*.17,'#3a2228');g.save();g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=.45;for(const d of[-1,1])for(let i=0;i<2;i++){g.beginPath();g.moveTo(x+d*s*.5,y+s*(.62+i*.1));g.quadraticCurveTo(x+d*s*1.1,y+s*(.5+i*.2),x+d*s*1.6,y+s*(.52+i*.3));g.stroke()}g.restore()}
 if(o.blush!==0&&m==0){blush(x-s*1.05,y+s*.55,s*.3);blush(x+s*1.1,y+s*.6,s*.34);hl(x+s*1.02,y+s*.52,s*.09,s*.05,-.4,.6);for(let i=0;i<2;i++)L([x+s*(1.02+i*.16),y+s*.7,x+s*(1.1+i*.16),y+s*.56],'rgba(230,70,110,.4)',.4)}}
function tail(t,x,y,sp,o){const{c1,c2,c3}=sp,l=o.tl||1;if(!t)return;
 if(t=='bush'){S(pC([x-2,y-3,x+8*l,y-12*l,x+20*l,y-16*l,'k',x+25*l,y-6*l,x+16*l,y+2,x+4,y+4]),c1,{d:2.2,in:()=>{S(pC([x+13*l,y-19*l,x+27*l,y-19*l,x+27*l,y-1,x+17*l,y-3*l]),o.tip||c2,{lw:0,d:1,e:0,rim:0});furTex(x,y-17*l,x+24*l,y+4,16,sh(c1,-.35),.35,3,-.6)}});return}
 const cu=t=='curl',tc_=ch(x,y,-.05,arc(16,(cu?2.9:2.05)*l,cu?-.27:-.095,f=>cu?1:.4+f*1.4)),tl=tc_.J,ex=tl[tl.length-2],ey=tl[tl.length-1],w=o.tlw||3;
 S(pT(tl,[w*1.35,w,w*.8,w*.5]),o.tc||c1,{d:1.4});
 if(t=='flame')fire(ex,ey+2,5*l,13*l,.1);else if(t=='leaf'){leafS(ex,ey,11*l,3.6*l,-1.2,c2);leafS(ex,ey,9*l,3*l,-.3,sh(c2,.15))}
 else if(t=='club'){S(pE(ex,ey,5*l,5*l),c2,{d:1.6});quills(ex,ey,4*l,4*l,-2.6,.6,6,4.5*l,c3,{w:1.4,sweep:0})}
 else if(t=='crys'){crys(ex,ey+1,11*l,3*l,.25,c3,{gl:1});crys(ex-2,ey+2,7*l,2.2*l,-.5,c3)}
 else if(t=='tuft')S(pC([ex-3.5,ey+2,'k',ex-2,ey-8*l,ex+1.5,ey-3,'k',ex+7,ey-7*l,ex+4,ey+3]),c2,{d:1,lw:1.4});
 else if(t=='puff')S(pE(ex,ey,5*l,4.6*l),c2,{d:1.3,lw:1.4});
 else if(t=='bolt')S(pP([ex-2,ey+2,ex+5,ey-6,ex+1,ey-7,ex+8,ey-16,ex-1,ey-9,ex+3,ey-8,ex-5,ey]),c3,{d:.8,lw:1.4});
 else if(t=='fin')S(pC([ex-2,ey+2,'k',ex+1,ey-13*l,ex+5,ey-4,'k',ex+13*l,ey-2,ex+2,ey+4]),c2,{d:1.2,lw:1.5});
 else if(t=='spike')quills(ex,ey,1,1,-2.2,-.4,3,7*l,c3,{w:1.6,sweep:0})}
function wings(t,x,y,sp,o){const{c1,c2,c3}=sp,z=o.wz||1,dk=sh(c1,-.25);if(!t)return;
 const one=d=>{if(t=='bat')batWing(x+8,y-2,x+24*z,y-22*z,[[x+42*z,y-14*z],[x+38*z,y+2*z],[x+28*z,y+10*z]],d?dk:sh(c1,-.1),d?sh(c2,-.15):c2,{end:[x+12,y+6]});
  else if(t=='feather')fwing(x+8,y-2,-.55,17*z,20*z,d?dk:c1,d?sh(c2,-.15):c2,6,{side:1,fan:1.4});
  else{S(pE(x+19*z,y-15*z,15*z,6.5*z,-.55),'#dff4ff',{fill:t=='fairy'?al(c3,.6):'rgba(222,244,255,.62)',d:0,e:1,lw:1.1});S(pE(x+20*z,y-3*z,11*z,4.6*z,-.15),'#dff4ff',{fill:t=='fairy'?al(c2,.55):'rgba(222,244,255,.5)',d:0,e:1,lw:1.1})}};
 mir(x,()=>one(1));one(0)}
function fx(t,sp){const{c2,c3}=sp;if(!t)return;const bo=p=>{g.save();g.shadowColor=c3;g.shadowBlur=5;L(p,c3,2.1);g.restore();L(p,'#ffffff',.7)};
 if(t=='bubble')[[72,40,2.6],[77,31,1.6],[20,48,1.8]].forEach(([x,y,r])=>{el(g,x,y,r,r,al('#cfefff',.4),al('#ffffff',.9));hl(x-r*.3,y-r*.3,r*.3,r*.2)});
 else if(t=='spark')[[18,40,2.2],[78,32,2.8],[74,62,1.6]].forEach(([x,y,s])=>spark(x,y,s,c3));
 else if(t=='bolt'){bo([84,38,'k',78,45,'k',85,47,'k',79,56]);bo([12,52,'k',18,57,'k',13,60,'k',19,67])}
 else if(t=='snow')[[16,44],[80,36],[76,64],[22,68]].forEach(([x,y])=>spark(x,y,1.7,'#ffffff'));
 else if(t=='ember')[[18,46],[78,40],[70,22],[26,26]].forEach(([x,y])=>{glow(x,y,3.4,'#ff8a2a',.55);el(g,x,y,.9,.9,'#ffe08a')});
 else if(t=='wisp')[[16,50],[80,42],[76,72]].forEach(([x,y])=>{glow(x,y,5.5,c3,.55);el(g,x,y,1.4,1.4,'#ffffff')});
 else if(t=='leafs')[[16,46,.4],[80,40,2],[76,66,1]].forEach(([x,y,a])=>leafS(x,y,5,1.6,a,c2,{lw:.9}));
 else if(t=='wind')for(let i=0;i<3;i++)L([8+i*3,38+i*12,18+i*3,34+i*12,24+i*2,38+i*12,18+i*3,42+i*12,16+i*3,39+i*12],al('#ffffff',.65),.9)}
// ---------- Körperformen ----------
// Körperbau-Vorlagen der Vierbeiner: Länge, Tiefe, Beinhöhe, Beinbreite, Kopf, Hals vor/hoch
const QP={kit:{len:12.5,dep:8,leg:10,lw:4.4,hs:12.5,nf:0,nu:4.5},cat:{len:16,dep:8.5,leg:14,lw:4.6,hs:11.5,nf:2,nu:4},big:{len:20,dep:10.5,leg:16,lw:5.8,hs:12,nf:4,nu:6},
 pup:{len:13,dep:8.5,leg:11,lw:4.8,hs:12,nf:1,nu:5},wolf:{len:18,dep:10,leg:18,lw:5,hs:11,nf:6,nu:8},alpha:{len:20,dep:11.5,leg:19,lw:5.8,hs:11.5,nf:7,nu:9},
 lamb:{len:12.5,dep:9.5,leg:10,lw:3.6,hs:10.5,nf:3,nu:3},sheep:{len:15.5,dep:11.5,leg:12,lw:4,hs:10.5,nf:5,nu:3},ram:{len:18,dep:13,leg:13,lw:4.8,hs:11.5,nf:6,nu:3},
 fawn:{len:12,dep:7,leg:16,lw:3,hs:10,nf:3,nu:9},deer:{len:15,dep:8.5,leg:22,lw:3.4,hs:9.5,nf:5,nu:14},stag:{len:17,dep:10,leg:24,lw:3.8,hs:10,nf:6,nu:16},
 boar:{len:19,dep:13.5,leg:11,lw:5.8,hs:13.5,nf:1,nu:-2},drake:{len:16,dep:10,leg:14,lw:5.4,hs:11,nf:5,nu:11},dragon:{len:19,dep:12,leg:15,lw:6.2,hs:12,nf:6,nu:13}};
function qpat(t,sp,cx,cy,Ln,D){const{c1,c2}=sp,top=cy-D;if(!t)return;
 if(t=='tiger')for(let i=0;i<8;i++){const x=cx-Ln*1.25+i*Ln*.36,k=i%2?.7:1.05,j=i%2?1.6:-1.4;F(pC([x-1.9,top-9,x+2,top-9,x+2.2+j,top+D*k*.6,'k',x+.4+j*1.4,top+D*k*1.2]),c2)}
 else if(t=='rosette'||t=='spots'||t=='dapple')for(let i=0;i<16;i++){const r=i>>3,x=cx-Ln*1.2+(i&7)*Ln*.36+(r?Ln*.17:0),y=top+D*(.38+r*.62)+((i*7)%3-1);
  if(t=='rosette'){g.lineWidth=1.3;el(g,x,y,2.7,2.2,al(mix(c1,c2,.3),.95),c2)}else if(t=='spots')el(g,x,y,2.4-(i%3)*.4,2.1-(i%3)*.4,c2);else if(!r||i%2)el(g,x,y-r*D*.25,1.5,1.25,'#fffdf0')}
 else if(t=='saddle')F(pC([cx-Ln*.75,top-4,cx+Ln*.9,top-4,cx+Ln,top+D*.5,cx+Ln*.2,top+D*.8,cx-Ln*.55,top+D*.55]),c2);
 else if(t=='bands')for(let i=0;i<6;i++){const x=cx-Ln*.95+i*Ln*.4;F(pC([x-2.2,top-9,x+2.2,top-9,x+2.8,cy+D,x-1.6,cy+D]),c2)}
 else pat(t,sp,cx-Ln,top,cx+Ln,cy+D*.5)}
function quad(sp,o){o={...QP[o.plan||'wolf'],...o};const{c1,c2,c3}=sp,dk=sh(c1,-.28),bl=o.belly||cream(c1),Ln=o.len,D=o.dep,G=o.leg,lw=o.lw,cx=o.cx||54,cy=88-G-D*.7,fX=cx-Ln*.6,hx=cx+Ln*.58,hy=cy+D*.1,hs=o.hs,HX0=cx-Ln-o.nf+3,HY0=cy-D*.45-o.nu,hf=o.hoof,pc=o.sock,lo={cl:hf?0:1.2,hoof:hf,pc},lf={hoof:hf&&sh(hf,-.25),pc:pc&&sh(pc,-.2)},top=cy-D,drg=o.head=='dragon';
 const spn=ch(cx+Ln*.82,cy-D*.02,PI+.13,arc(20,Ln*1.64/20,-.013)),PW=[.68,.9,.96,.98,1,.93,.74].map(v=>v*D);
 const nx0=cx-Ln*.72,ny0=cy-D*.2,na=atan2(HY0+hs*.45-ny0,HX0+hs*.3-nx0),nln=Math.hypot(HY0+hs*.45-ny0,HX0+hs*.3-nx0),nk=ch(nx0,ny0,na-.2,arc(7,nln/7,.4/7)),ne=nk.P[7],HX=ne[0]-hs*.3,HY=ne[1]-hs*.45;
 if(o.aura)glow(cx-4,cy-6,Ln*2,c3,.32);gsh(cx-2,Ln+10);
 if(o.wing=='bat')batWing(cx-3,top+3,cx-2,top-26,[[cx-13,top-33],[cx-23,top-29],[cx-30,top-18]],dk,sh(c2,-.25),{end:[cx-11,top+2]});
 else if(o.wing=='feather')fwing(cx-6,top+3,-2.2,18,22,dk,sh(c2,-.15),7,{side:-1,fan:1.2,tilt:.1});
 hleg(hx+4,hy,lw*.92,dk,lf);fleg(fX+4.5,hy+1,lw*.85,dk,lf);
 tail(o.tail,cx+Ln*.92,cy-D*.25,sp,o);
 const bpat=()=>{if(o.under!==0)F(pC([cx-Ln*1.6,cy+D*.3,cx-Ln*.3,cy+D*.5,cx+Ln*.5,cy+D*.45,cx+Ln,cy+D*.3,cx+Ln,cy+D*1.3,cx-Ln*1.6,cy+D*1.3]),al(bl,.92));qpat(o.pat,sp,cx,cy,Ln,D)};
 S(pT(spn.J,PW,40),c1,{d:3,in:()=>{bpat();for(let i=8;i<19;i++){const p=spn.P[i];L([p[0]+1,p[1]-D*.62,p[0]+2,p[1],p[0],p[1]+D*.7],al(OL(c1),.1),.7)}if(o.fur!==0){furTex(cx-Ln,top,cx+Ln,cy+D,34,sh(c1,-.35),.42,3,.3);furTex(cx-Ln,top,cx+Ln,cy,18,mix(c1,'#ffffff',.5),.45,2.6,.3);if(o.under!==0&&!drg)for(let i=0;i<11;i++){const x=cx-Ln*.85+i*Ln*.17;L([x,cy+D*.5,x+1.3,cy+D*.24],al(c1,.95),1)}}
  g.save();g.lineCap='round';g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1.2;g.beginPath();for(let i=5;i<17;i++){const p=spn.P[i];i==5?g.moveTo(p[0],p[1]-D*.72):g.lineTo(p[0],p[1]-D*.72)}g.stroke();g.restore()}});BN+=26+4*13+4;
 if(o.wool){const n=13;for(let i=0;i<n;i++){const a=i/n*TAU+.2;S(pE(cx+1+cos(a)*Ln*.84,cy-D*.12+sin(a)*D*.8,Ln*.3,D*.42),c2,{d:1.5,lw:1.6})}F(pE(cx+1,cy-D*.12,Ln*.86,D*.82),c2);
  for(let i=0;i<9;i++){const x=cx-Ln*.6+(i%5)*Ln*.3+(i>4?Ln*.15:0),y=cy-D*.4+(i>4?D*.5:0);g.save();g.strokeStyle=al(sh(c2,-.3),.55);g.lineWidth=.8;g.beginPath();g.arc(x,y,2.6,PI*.9,PI*2.1);g.stroke();g.restore()}}
 back(o.back,o.bn||6,u=>[cx-Ln*.6+u*Ln*1.45,top+.8-sin(u*3)*1.2,-1.95+u*.7],sp,o);
 hleg(hx,hy,lw*1.08,c1,lo);fleg(fX,hy+1,lw,c1,lo);
 if(!o.wool){haunch(hx+1.5,hy-1,lw*1.5,D*.82,c1,{in:bpat});S(pE(fX+.6,hy-.5,lw*1.15,D*.72,.15),c1,{d:lw*.3,e:lw*.15,lw:1.1,in:bpat})}
 S(pT(nk.J,[D*.9,hs*.68,hs*.58]),c1,{d:2.2,in:()=>{bpat();if(o.fur!==0&&!drg)for(let i=1;i<6;i++){const p=nk.P[i];L([p[0]+2,p[1]-1,p[0]+3.4,p[1]+1.6],al(OL(c1),.45),.6)}}});BN+=2;
 if(o.fur!==0&&!drg&&!o.ruff&&!o.wool){const X=cx-Ln*.86,Y=cy+D*.18;S(pC([X-2.6,Y-3,'k',X-3.6,Y+1.4,X-1.6,Y+.6,'k',X-1.4,Y+3.6,X+.6,Y+1.2,'k',X+2.6,Y+2.6,X+2.4,Y-2.4]),bl,{d:.6,e:.4,lw:1.1})}
 if(o.ruff){const X=cx-Ln*.82,Y=cy-D*.25;S(pC([X-4,Y-7,'k',X-6,Y+3,X-2,Y+1,'k',X-1,Y+8,X+3,Y+2,'k',X+8,Y+6,X+7,Y-5]),o.rc||bl,{d:1,lw:1.4})}
 if(o.wing=='bat')batWing(cx+3,top+2,cx+17,top-28,[[cx+31,top-33],[cx+34,top-18],[cx+31,top-3]],sh(c1,-.1),c2,{end:[cx+14,top+6]});
 else if(o.wing=='feather')fwing(cx+2,top+3,-1,22,26,c1,c2,8,{side:1,fan:1.5,tilt:.1});
 const mane=()=>{if(o.mane=='flame')for(let i=0;i<5;i++){const a=-2+i*.75;fire(HX+hs*.35+cos(a)*hs*.9,HY+sin(a)*hs*.9+3,hs*.3,hs*.85,cos(a)*.5,{gl:0})}else if(o.mane)quills(HX+hs*.3,HY,hs*.85,hs*.9,-2.3,1.7,9,hs*.75,c2,{w:2.8,sweep:0})};
 const hp=o.hp&&(()=>{const s=hs,x=HX,y=HY,t=o.hp;if(t=='mask')F(pE(x-s*.35,y-s*.12,s*1.3,s*.36,.05),c2);else if(t=='blaze')F(pC([x-s*.15,y-s*1.2,x+s*.35,y-s*1.2,x-s*.4,y+s*.1,x-s*1.9,y+s*.6,x-s*1.9,y-s*.05,x-s*.8,y-s*.3]),bl);else if(t=='cap')F(pE(x+s*.2,y-s*.85,s*1.4,s*.62),c2);
  else if(t=='tiger')[[-.15,-1.05,-.1,-.5],[.3,-1,.3,-.55],[1.05,-.2,.55,-.05],[1,.25,.5,.3]].forEach(([a,b,c,d])=>L([x+a*s,y+b*s,x+c*s,y+d*s],c2,s*.17))});
 if(drg)dragonHead(HX+4,HY,hs*.82,c1,{jc:bl,ic:o.ic||'#f0c030',m:o.m,eg:o.eg,back:mane,top:()=>horns(o.horn||'two',HX+5,HY+1,hs*.8,sp,o)});
 else{beastHead(HX,HY,hs,o.hcol||c1,{sn:o.sn??.5,el:o.el??1,elean:o.elean,ec:o.ec||c1,ei:o.ei||c2,ic:o.ic,m:o.m??1,er:o.er,mz:bl,cheek:o.cheek,cc:bl,fang:o.fang,fang2:o.fang2,whisk:o.whisk,earTuft:o.earTuft,pat:hp,back:mane,top:()=>horns(o.horn,HX,HY,hs,sp,o)});
  if(o.tusk){const sn=o.sn??.5,tx=HX-hs*(.45+sn*.6),ty=HY+hs*.5;horn([tx,ty,tx-3,ty+3,tx-6.5,ty-4.5],1.8,'#fff8e8',{rs:9})}}
 fx(o.fx,sp)}
function bird(sp,o){const{c1,c2,c3}=sp,cr=o.belly||'#f2f4ff',rx=o.rx||13,ry=o.ry||11,ll=o.ll||10,bx=o.bx||50,by=88-ll-ry*.75,hs=o.hs||9,nl=o.nl||7,bk=o.beak||'#ffb84a',W=o.sp||0,z=o.wz||1,dk=sh(c1,-.25),tilt=o.tilt??-.12;
 if(o.aura)glow(bx,by-6,42,c3,.3);gsh(bx,rx+9);BN+=8;
 const shd=[bx-rx*.5,by-ry*.5],nk=ch(shd[0],shd[1],-2-(o.na||0),arc(9,nl/9,o.nc??.05)),hj=nk.P[9],hx=hj[0]-hs*.2,hy=hj[1]-hs*.3;
 const tx=bx+rx*.85,ty=by+ry*.1,tn=o.tn||5,tl=o.tl||12,ta=o.ta??.25;
 for(let i=0;i<tn;i++){BN++;feather(tx,ty,tl*(1-abs(i-(tn-1)/2)/tn*.5),o.tw||3.4,ta+(i-(tn-1)/2)*.2,i%2?c2:sh(c2,.12),{lw:1.1})}
 if(o.tail=='flame')for(let i=0;i<3;i++){const c=ch(tx,ty,.05+i*.3,arc(6,3.6,(i-1)*.1-.04));S(pT(c.J,[2.4,2,1.4,.5]),i%2?c3:'#ff8a2a',{d:.6,lw:1.2});const e=c.P[6];fire(e[0],e[1]+2,3.2,8.5,.4)}
 else if(o.tail=='plume')for(let i=0;i<2;i++){const c=ch(tx,ty,.1+i*.32,arc(7,3.6,-.1+i*.05));S(pT(c.J,[2,1.7,1.2,.5]),c3,{d:.6,lw:1.2})}
 const wing=far=>{const c=far?dk:c1,ct=far?sh(c2,-.18):c2,s=1,sx=shd[0]+(far?1:7),sy=shd[1]+(far?1:3);
  if(!W){if(far)return;BN+=8;foldWing(sx-2,sy+1,rx*1.5*z,.72,c1,c2);return}
  const up=W>1?1:.6,arm=ch(sx,sy,far?-1.62:-1.2,[[6*z,0],[(7*up+2)*z,far?.12:.22],[(6*up+1.5)*z,far?.18:.28]]),A=arm.P,fe=[];
  for(let i=0;i<9;i++){const u=i/8,p=A[2],q=A[3];fe.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,(11+u*6)*z*up+2,A[3][2]+s*(1.3-u*1.05)])}
  for(let i=0;i<7;i++){const u=i/7,p=A[1],q=A[2];fe.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,(9+u*2.5)*z*up+2,A[2][2]+s*(1.55-u*.2)])}
  for(let i=0;i<4;i++){const u=i/4,p=A[0],q=A[1];fe.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,(6+u*3)*z*up+2,A[1][2]+s*(1.8-u*.2)])}
  fe.reverse();fe.forEach(([x,y,l,a],i)=>{BN++;feather(x,y,l,3*z,a,i%2?ct:sh(ct,.12),{lw:1.1})});
  fe.forEach(([x,y,l,a],i)=>{if(i%2)feather(x,y,l*.45,2.4*z,a,i%4==1?c:sh(c,.1),{lw:.9})});
  S(pT(arm.J,[3.4*z,2.8*z,2.2*z,1.3*z]),c,{d:1,lw:1.5})};
 wing(1);
 const leg=far=>{const hxp=bx+1+(far?3.5:-1.5),hyp=by+ry*.5,fx=hxp-1.5,a=ll*.5+2.5,b=ll*.7+1.5,dx=fx-hxp,dy=86-hyp,d=Math.min(a+b-.05,Math.hypot(dx,dy)),t=atan2(dy,dx),q=Math.acos(Math.max(-1,Math.min(1,(a*a+d*d-b*b)/(2*a*d)))),kx=hxp+cos(t-q)*a,ky=hyp+sin(t-q)*a,c=far?sh(bk,-.22):bk;BN+=13;
  S(pT([hxp,hyp,kx,ky],[2.7,2]),c,{d:.5,lw:1.3});S(pT([kx,ky,fx,86],[1.9,1.5]),c,{d:.5,lw:1.3});
  for(let j=0;j<3;j++){const ex=fx-5.8+j*1.8;L([fx,86,(fx+ex)/2,86.9,ex,87.3],OL(c),2.1);L([fx,86,(fx+ex)/2,86.9,ex,87.3],c,1);claw(ex-.4,87.4,.6,1.8,'#2a2a40')}L([fx,86,fx+3,87.2],OL(c),2);L([fx,86,fx+3,87.2],c,.9)};
 leg(1);
 if(nl>4)S(pT(nk.J,[ry*.72,ry*.55,hs*.56,hs*.5]),c1,{d:1.6,in:()=>{if(o.collar)F(pE(nk.P[5][0],nk.P[5][1],hs,hs*.28,nk.P[5][2]+1.57),c3)}});
 S(pC(tr([-1,-.1,-.75,-.75,0,-1,.75,-.7,1.05,.05,.7,.8,-.1,1,-.8,.7],bx,by,tilt,rx,ry)),c1,{d:3.2,in:()=>{F(pC(tr([-1.2,-.3,-.5,.05,.1,.5,.25,1.2,-1.2,1.2],bx,by,tilt,rx,ry)),cr);g.save();g.strokeStyle=al(OL(cr),.2);g.lineWidth=.5;for(let r=0;r<4;r++)for(let k=0;k<4;k++){g.beginPath();g.arc(bx-rx*(.78-k*.24)+(r%2)*rx*.12,by+ry*(.12+r*.22),rx*.11,.25,PI-.25);g.stroke()}g.restore();
  if(o.pat=='speck')for(let i=0;i<12;i++){const x=bx-rx*.85+(i%4)*rx*.26+((i>>2)%2)*2,y=by+ry*(.1+(i>>2)*.28);L([x,y,x+1.3,y+1,x+2.6,y],al(c2,.8),.7)}
  else if(o.pat=='bars')for(let i=0;i<4;i++)L([bx-rx,by+ry*(-.05+i*.26),bx-rx*.4,by+ry*(.2+i*.26),bx+rx*.05,by+ry*(.12+i*.26)],al(c2,.85),1.1)}});
 leg(0);S(pE(bx-.5,by+ry*.52,rx*.36,ry*.44),c1,{d:1,lw:1.3});
 wing(0);
 const cr_=o.crest;BN+=3;
 birdHead(hx,hy,hs,o.hcol||c1,{bc:bk,bl:o.bl,ic:o.ic,m:o.m??1,er:o.er,back:()=>{if(cr_=='feather')for(let i=0;i<4;i++)feather(hx+5,hy-4,hs+i*2,2.3,-.85+i*.3,i%2?c2:sh(c2,.2),{lw:1.1});else if(cr_=='plume')for(let i=0;i<3;i++)S(pT([hx+3,hy-6,hx+10+i*3,hy-14-i*2,hx+20+i*2,hy-12+i*3],[1.6,1.3,.5]),i%2?c2:c3,{d:.5,lw:1.1});else if(cr_=='ear'){feather(hx-4,hy-6,hs*.9,2.4,-1.9,c2,{lw:1.1});feather(hx+5,hy-6,hs,2.6,-1.2,c2,{lw:1.1})}},
  mask:o.mask&&(()=>S(pC([hx-10,hy-2,hx-2,hy-4,hx+4,hy,hx,hy+8,hx-8,hy+10]),o.mc||sh(c2,-.1),{lw:0,d:.5,e:0,rim:0})),top:()=>{if(cr_&&!['feather','plume','ear'].includes(cr_))horns(cr_,hx+2,hy+1,hs*.9,sp,o)}});
 fx(o.fx,sp)}
const SPO=[[92,66,84,80,68,85,52,82,44,73,40,61,35,50,30,44],[72,58,86,68,82,82,64,86,46,83,38,72,46,62,58,56,58,44,46,36,32,38],[92,82,76,86,60,82,52,70,60,60,70,52,70,40,58,30,42,30,32,38]];
function serp(sp,o){const{c1,c2,c3}=sp,P=SPO[o.pose||0],w=o.w||[1.6,3.6,6,7.2,7.4,7,6.4,6],hs=o.hs||7,n=P.length,hx=P[n-2]-2,hy=P[n-1]-1,bc=o.belly||cream(c1);
 if(o.aura)glow(50,54,42,c3,.3);gsh(58,30);const t=tube(P,w,44);
 if(o.hood)S(pE(hx+hs*.8,hy+hs*.5,hs*1.6,hs*2,.12),c2,{d:2,in:()=>{el(g,hx+hs*1.3,hy+hs*.5,hs*.45,hs*.75,al(c3,.85));el(g,hx+hs*.2,hy+hs*1.2,hs*.3,hs*.5,al(c3,.6))}});
 if(o.back)for(let k=8,i=0;k<40;k+=o.bstep||5,i++){const s=t.s[k],a=t.L[k],b=t.R[k],u=a[1]<b[1]?a:b;if(abs(a[1]-b[1])<abs(a[0]-b[0]))continue;bk1(o.back,(u[0]+s[0])/2,(u[1]+s[1])/2,atan2(u[1]-s[1],u[0]-s[0]),(o.bs||1)*.95,i,sp)}
 const tx=P[0],ty=P[1],tt=o.tail;if(tt=='flame')fire(tx,ty+2,4.5,12,.5);else if(tt=='crys'){crys(tx,ty+1,10,2.8,.9,c3,{gl:1});crys(tx-1,ty+1,7,2.2,.2,c3)}else if(tt=='rattle')for(let i=0;i<3;i++)S(pE(tx+i*2.6,ty-i*3,2.6-i*.4,2.2-i*.3),c3,{d:.6,lw:1.1});else if(tt=='fin')S(pC([tx-3,ty+2,'k',tx+2,ty-12,tx+3,ty-3,'k',tx+10,ty+4,tx,ty+5]),c2,{d:1,lw:1.4});
 BN+=132;serpBody(P,w,c1,bc,{pat:o.pat&&(t=>{if(o.pat=='bands')for(let i=3;i<41;i+=5)F(pP([t.L[i][0],t.L[i][1],t.L[i+2][0],t.L[i+2][1],t.R[i+2][0],t.R[i+2][1],t.R[i][0],t.R[i][1]]),c2);else if(o.pat=='diamond')for(let i=4;i<41;i+=4){const p=t.s[i],a=t.L[i],b=t.L[i+1];F(pP([p[0]+(a[0]-p[0])*.9,p[1]+(a[1]-p[1])*.9,t.s[i+2][0],t.s[i+2][1],p[0]-(a[0]-p[0])*.5,p[1]-(a[1]-p[1])*.5,t.s[i-2][0],t.s[i-2][1]]),c2);el(g,p[0]+(a[0]-p[0])*.2,p[1]+(a[1]-p[1])*.2,1,1,c3)}else pat(o.pat,sp,30,30,92,88)}),ss:o.ss});
 serpHead(hx,hy,hs,c1,{jc:bc,ic:o.ic,m:o.m,open:o.open,eg:o.eg,pup:o.pup,top:()=>{horns(o.horn,hx+hs*.25,hy+hs*.25,hs*.85,sp,o);if(o.whisk){L([hx-hs*1.4,hy+hs*.1,hx-hs*2.1,hy+hs*.9,hx-hs*1.7,hy+hs*2],c3,1.1);L([hx-hs*1.1,hy+hs*.2,hx-hs*1.3,hy+hs*1.3,hx-hs*.7,hy+hs*2.1],c3,1.1)}}});
 fx(o.fx,sp)}
const BSH={round:[28,66,31,52,48,46,65,52,68,66,64,80,48,86,32,80],drop:[52,34,'k',53,40,62,54,66,68,62,80,48,87,34,85,28,74,30,62,40,52],squat:[24,74,28,62,48,56,68,62,72,74,66,84,48,87,30,84],tall:[33,62,36,46,48,38,60,46,63,62,61,80,48,87,35,80],bell:[29,83,31,62,37,48,48,42,59,48,65,62,67,83,48,87]},
 BTY={round:47,drop:40,squat:57,tall:39,bell:43,star:44},BFY={round:63,drop:67,squat:70,tall:57,bell:61,star:64};
function blob(sp,o){const{c1,c2,c3}=sp,sn=o.sh||'round';let shp=BSH[sn];if(sn=='round'){shp=[];for(let i=0;i<12;i++){const a=i/12*TAU;shp.push(48+cos(a)*20.5,66+sin(a)*(sin(a)>0?19.5:20.5))}}if(sn=='star'){shp=[];for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?12.5:23;shp.push(48+cos(a)*r,64+sin(a)*r)}}
 const ty=o.ty??BTY[sn],fy=o.fy??BFY[sn],fs=o.fs||8.5;
 if(o.aura)glow(48,60,36,c3,.35);gsh(48,22);wings(o.wing,48,60,sp,o);tail(o.tail,62,76,sp,o);
 if(o.tent){const n=o.tent,tk=o.tk||1;for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){if((i%2)==pass)continue;const u=i/(n-1)-.5,sg=u<0?-1:1,c=ch(48+u*24,74,PI/2-u*1.7,arc(14,2.3*tk,sg*(i%2?.3:-.24),f=>.2+f*1.5));for(let q=1;q<c.J.length;q+=2)c.J[q]=Math.min(c.J[q],86.2);
   S(pT(c.J,[4.4*tk,3.8*tk,3*tk,2*tk,1],40),pass?c1:sh(c1,-.18),{d:1.2,lw:1.5,post:()=>{for(let q=2;q<13;q+=2){const p=c.P[q];el(g,p[0]+cos(p[2]+sg*1.57)*1.3,Math.min(86,p[1]+sin(p[2]+sg*1.57)*1.3),.85,.85,al(c2,.95))}}})}}
 if(o.ears)ears(o.ears,48,ty+2,o.ew||12,o.es||9.5,sp);
 if(o.arms=='cact'){S(pT([32,66,22,66,21,54],[3.6,3.6,3.2]),c1,{d:1.2,in:()=>pat('spines',sp,16,50,34,70)});S(pT([64,62,75,62,76,48],[3.8,3.8,3.4]),c1,{d:1.2,in:()=>pat('spines',sp,62,44,80,66)})}
 if(o.feet!==0&&!o.tent)for(const fx_ of[38,57]){const fc=o.fc||c2;S(pE(fx_,85.5,5.5,2.8),fc,{d:1,lw:1.4,post:()=>{for(let j=0;j<2;j++)L([fx_-3.4+j*1.9,84.2,fx_-3.7+j*1.9,87.6],al(OL(fc),.55),.55);el(g,fx_-1,84.3,1.6,.6,'rgba(255,255,255,.3)')}})}
 S(pC(shp),c1,{d:3.5,e:2,in:()=>{if(o.belly)soft(46,82,17,10,o.belly,.75);pat(o.pat,sp,28,ty+2,68,84)},post:()=>{soft(40,fy-9,10,7,'#ffffff',.26);el(g,35.5,fy-12.5,2.2,1.3,'rgba(255,255,255,.55)',0,-.6);el(g,32.6,fy-8.6,.8,.6,'rgba(255,255,255,.5)');soft(55,82,13,5,mix(c1,'#ffffff',.6),.26);L([63,fy-6,65.5,fy+2,64.5,fy+10],'rgba(255,255,255,.16)',1)}});
 if(o.arms==1){S(pE(27,72,3.6,5,.5),c1,{d:1,lw:1.5});S(pE(68,73,3.6,5,-.5),c1,{d:1,lw:1.5})}
 if(o.arms=='cact')for(let i=0;i<4;i++){const x=39+i*6;L([x,ty+5,x-1+i*.6,(ty+84)/2,x,83],al(sh(c1,-.45),.35),.8)}
 if(o.arms=='leaf'){leafS(30,70,13,4,2.6,c2,{lw:1.2});leafS(66,70,13,4,.5,sh(c2,.12),{lw:1.2})}
 if(o.slime){el(g,52,fy+9,7,6,al(sh(c1,-.35),.45));[[36,fy+12,2],[58,fy-9,1.6],[60,fy+14,1.3],[40,fy-10,1.2]].forEach(([x,y,r])=>{g.lineWidth=.7;el(g,x,y,r,r,al('#ffffff',.2),al('#ffffff',.7))});[[33,84,2.2,4],[62,85,1.8,3.2],[48,86,1.6,2.6]].slice(0,o.slime+1).forEach(([x,y,a,b])=>S(pC([x-a,y-b,'k',x,y-b*2.4,x+a,y-b,x+a*1.1,y,x,y+a,x-a*1.1,y]),c1,{d:.8,lw:1.4}))}
 topF(o.top,48,ty,o.ts||8,sp,o);face(44,fy,fs,sp,o);fx(o.fx,sp)}
function biped(sp,o){const{c1,c2,c3}=sp,bl=o.belly||cream(c1),dk=sh(c1,-.25),tw=o.tw||12,th=o.th||20,lh=o.lh??4,cx=o.cx||50,bot=88-lh,top=bot-th,hr=o.hr||10,hd=o.head||'face',hx=cx-(o.hf??2),hy=top-hr*(o.hov??.5),shp=o.shape||'pear',lg=o.legs||'stub',ar=o.arms||'stub';
 if(o.aura)glow(cx,top+th*.3,tw*3,c3,.32);gsh(cx,tw+9);
 if(o.wing=='bat'){const w=()=>batWing(cx+2,top+th*.3,cx+15,top-8,[[cx+30,top-12],[cx+33,top+5],[cx+27,top+17]],sh(c1,-.1),c2,{end:[cx+8,top+th*.5]});mir(cx,w);w()}else if(o.wing)wings(o.wing,cx,top+th*.35,sp,o);
 tail(o.tail,cx+tw*.7,bot-th*.2,sp,o);
 back(o.back,o.bn||5,u=>[cx+tw*(.6+sin(u*PI)*.38),top+th*(.12+u*.72),-.5+u*.75],sp,o);
 const sx=cx+tw*.5,sy=top+th*.3,ax=cx-tw*.72,ay=top+th*.32,aw=tw*.27;
 const arm=n=>{const c=n?c1:dk;
  if(ar=='stub'){BN+=12;if(n){S(pT([sx,sy,sx+1.5,sy+th*.22,sx-2.5,sy+th*.4],[aw,aw*.92,aw*.85]),c,{d:1.1});for(let j=0;j<3;j++)claw(sx-4.6+j*1.3,sy+th*.4+aw*.5-j*.5,1.4,1.7,'#fff8f0')}else{S(pT([ax+2,ay,ax-3,ay+th*.14,ax-6,ay+th*.3],[aw,aw*.9,aw*.8]),c,{d:1});for(let j=0;j<3;j++)claw(ax-7.6+j*1.2,ay+th*.3+aw*.3,1.5,1.6,'#fff8f0')}}
  else if(ar=='leaf'){if(n){leafS(sx+2,sy+1,tw*1.25,tw*.36,.55,c2);}else leafS(ax+2,ay+1,tw*1.15,tw*.34,2.5,sh(c2,-.15))}
  else if(ar=='branch'){const bc=o.hc||dk,b=(p,w)=>S(pT(p,[w,w*.75,w*.5]),bc,{d:.8,lw:1.5});if(n){b([sx,sy,sx+tw*.8,sy-2,sx+tw*1.2,sy-th*.45],aw*1.1);b([sx+tw*.8,sy-2,sx+tw*1.45,sy+1],aw*.6);leafS(sx+tw*1.2,sy-th*.45,7,2.2,-1.2,c2,{lw:1});leafS(sx+tw*1.45,sy+1,6,2,.2,sh(c2,.15),{lw:1})}else{b([ax+2,ay,ax-tw*.6,ay-3,ax-tw*.9,ay-th*.4],aw);leafS(ax-tw*.9,ay-th*.4,7,2.2,-2,c2,{lw:1})}}
  else if(ar=='cact'){if(n)S(pT([sx+2,sy+4,sx+tw*.95,sy+4,sx+tw,sy-th*.3],[aw*1.2,aw*1.2,aw*1.05]),c1,{d:1.2,in:()=>pat('spines',sp,sx,sy-th*.4,sx+tw*1.3,sy+8)});else S(pT([ax+3,ay+7,ax-tw*.6,ay+7,ax-tw*.65,ay-th*.12],[aw*1.1,aw*1.1,aw*.95]),dk,{d:1.2})}
  else if(ar=='up'){if(n)S(pT([sx,sy,sx+tw*.7,sy-3,sx+tw*.85,sy-th*.4],[aw,aw*.9,aw*.85]),c,{d:1.1});else S(pT([ax+2,ay,ax-tw*.5,ay-4,ax-tw*.6,ay-th*.42],[aw,aw*.9,aw*.8]),c,{d:1})}};
 const leg=n=>{const c=n?c1:dk,s=n?1:-1,x=cx+s*tw*.42,fc=o.fc||c;
  if(lg=='stub'){BN+=12;S(pE(x-1.5,86,tw*.44,3.3),n?fc:sh(fc,-.2),{d:1,lw:1.5,post:()=>{for(let j=0;j<2;j++)L([x-1.5-tw*.3+j*tw*.2,84.6,x-1.5-tw*.33+j*tw*.2,87.5],al(OL(fc),.6),.6);el(g,x-1.5-tw*.1,84.4,tw*.16,.6,'rgba(255,255,255,.3)');if(n)for(let j=0;j<3;j++)claw(x-1.5-tw*.42+j*tw*.2,87.2,.5,1.2,'#fff8f0')}})}
  else if(lg=='hop'){if(n)S(pE(cx+tw*.4,bot-th*.2,tw*.62,th*.3,-.35),c1,{d:1.6,lw:1.5});S(pE(x-4-(n?1:0),85.6,tw*.72,3.1),n?fc:sh(fc,-.2),{d:1,lw:1.5,post:()=>{for(let j=0;j<2;j++)L([x-4-tw*.5+j*tw*.22,84.2,x-4-tw*.55+j*tw*.22,87.6],al(OL(fc),.55),.55)}});if(n)for(let i=0;i<4;i++)L([cx+tw*(.2+i*.12),bot-th*(.3-i*.03),cx+tw*(.32+i*.12),bot-th*(.2-i*.03)],al(OL(c1),.25),.5)}
  else if(lg=='thin'){S(pT([x,bot-2,x-.5,(bot+86)/2,x-1,86],[2.6,2.1,1.9]),c,{d:.6,lw:1.4});S(pE(x-2.5,86.4,3.6,2),o.fc||c2,{d:.6,lw:1.3})}
  else if(lg=='root')for(let i=0;i<2;i++){const d=s*(i?1.5:.6);S(pT([x,bot-1,x+d*tw*.45,86,x+d*tw*.8,87.5],[3.2,2.4,1.1]),n?c:dk,{d:.8,lw:1.4})}};
 arm(0);leg(0);
 const T={pear:[cx-tw*.6,top+th*.1,cx,top,cx+tw*.6,top+th*.1,cx+tw,top+th*.62,cx+tw*.8,bot+1.5,cx,bot+3,cx-tw*.8,bot+1.5,cx-tw,top+th*.62],
  barrel:[cx-tw*.85,top+th*.08,cx,top,cx+tw*.85,top+th*.08,cx+tw,top+th*.5,cx+tw*.85,bot+1,cx,bot+2.5,cx-tw*.85,bot+1,cx-tw,top+th*.5],
  slim:[cx-tw*.7,top+th*.05,cx,top,cx+tw*.7,top+th*.05,cx+tw*.5,top+th*.5,cx+tw*.75,bot,cx,bot+2,cx-tw*.75,bot,cx-tw*.5,top+th*.5],
  trunk:['k',cx-tw*.8,top,'k',cx+tw*.8,top,cx+tw*.88,top+th*.5,'k',cx+tw*1.15,bot+2,'k',cx-tw*1.15,bot+2,cx-tw*.88,top+th*.5]}[shp];
 const furry=o.ears&&o.ears!='fin'&&hd=='face';
 S(pC(T),c1,{d:3,in:()=>{if(furry)furTex(cx-tw,top,cx+tw,bot,20,sh(c1,-.35),.42,2.6,1.2);if(o.under!==0){F(pE(cx-tw*.25,top+th*.64,tw*.62,th*.42),al(bl,.95));for(let i=0;i<3;i++)L([cx-tw*.72,top+th*(.5+i*.14),cx-tw*.25,top+th*(.56+i*.14),cx+tw*.24,top+th*(.5+i*.14)],al(OL(bl),.4),.6);el(g,cx-tw*.45,top+th*.46,tw*.26,th*.1,'rgba(255,255,255,.3)',0,-.3)}pat(o.pat,sp,cx-tw,top+2,cx+tw,bot);L([cx+tw*.55,top+th*.2,cx+tw*.82,top+th*.5,cx+tw*.7,top+th*.85],'rgba(255,255,255,.13)',1)}});
 if(shp=='trunk'){S(pE(cx,top,tw*.8,tw*.24),mix(c1,'#f0d8a8',.55),{d:.6,lw:1.6,in:()=>{for(let i=1;i<3;i++){g.lineWidth=.6;el(g,cx,top,tw*.26*i,tw*.08*i,null,al(OL(c1),.5))}}})}
 if(o.skirt)for(let i=0;i<6;i++){const u=i/5-.5;S(pE(cx+u*tw*2.1,top+th*.78+abs(u)*-3,tw*.42,th*.3,u*-1.1),i%2?c2:sh(c2,.15),{d:1,lw:1.3})}
 if(furry){const X=cx-tw*.25,Y=top+th*.3;S(pC([X-4,Y-2.4,'k',X-4.6,Y+2.4,X-2.2,Y+1.4,'k',X-1.2,Y+4.6,X+.8,Y+1.8,'k',X+3.4,Y+3.6,X+3.6,Y-2.2]),bl,{d:.7,e:.4,lw:1.2})}
 leg(1);arm(1);
 if(o.ruff)for(let i=0;i<7;i++){const u=i/6-.5;S(pE(cx-1+u*tw*1.7,top+3-abs(u)*4,tw*.26,tw*.4,u*-1.2),i%2?c2:sh(c2,.15),{d:.8,lw:1.2})}
 if(o.crown){[[-1,.1,.8],[1,.05,.85],[-.45,-.75,.8],[.55,-.8,.85],[0,-.2,1]].forEach(([a,b,r],i)=>S(pE(cx+a*tw*1.05,top-tw*.75+b*tw*.8,r*tw*.78,r*tw*.66),i%2?c2:sh(c2,.12),{d:2,lw:1.7,in:()=>{for(let k=0;k<5;k++){const x=cx+a*tw*1.05+(R()-.5)*tw,y=top-tw*.75+b*tw*.8+(R()-.5)*tw*.8;L([x,y,x+1.6,y+1.2,x+3.2,y],al(sh(c2,-.4),.6),.7)}}}))}
 const tp=(x,y,s)=>topF(o.top,x,y,o.ts||s,sp,o);
 if(hd=='none'){tp(cx,top+1,tw*.6);face(cx-2.5,top+th*(o.fyk||.3),o.fs||tw*.56,sp,o)}
 else if(hd=='beast')beastHead(hx-2,hy,hr,c1,{sn:o.sn??.4,el:o.el??1,ec:c1,ei:c2,ic:o.ic,m:o.m??1,mz:bl,cheek:o.cheek,cc:bl,fang:o.fang,top:()=>tp(hx,hy-hr*.85,hr*.75)});
 else if(hd=='dragon')dragonHead(hx+6,hy+2,hr*.74,c1,{jc:bl,ic:o.ic||'#f0c030',m:o.m,top:()=>horns(o.horn||'nub',hx+6,hy+2,hr*.75,sp,o)});
 else{if(o.ears)ears(o.ears,hx,hy-hr*.55,hr*.72,o.es||hr*.8,sp);if(furry)for(const d of[-1,1]){const X=hx+d*hr*1.02,Y=hy+hr*.28;S(pC([X-d*2,Y-3.4,'k',X+d*3,Y-2,X+d*1,Y-.6,'k',X+d*3.2,Y+1.6,X+d*.6,Y+1.8,'k',X+d*1.6,Y+4.4,X-d*2.4,Y+3.2]),d<0?sh(c1,-.12):c1,{d:.8,e:.4,lw:1.4})}S(pE(hx,hy,hr*1.16,hr),c1,{d:2.4,in:()=>{if(furry)furTex(hx-hr,hy-hr,hx+hr,hy-hr*.2,12,sh(c1,-.35),.4,2.4,1.3);if(o.mz)F(pE(hx-3,hy+hr*.62,hr*.85,hr*.55),al(bl,.95));pat(o.hpat,sp,hx-hr,hy-hr,hx+hr*1.3,hy)}});tp(hx,hy-hr*.85,hr*.75);face(hx-2.5,hy-hr*.02,hr*.6,sp,furry?{...o,nose:1}:o)}
 fx(o.fx,sp)}
function ghost(sp,o){const{c1,c2,c3}=sp,w=o.gw||18,h=o.gh||24,x=48,y=o.gy||50;
 glow(x,y,w*2.1,o.ac||c3,.33);gsh(48,16,88,3);wings(o.wing,x,y,sp,o);
 if(o.cape)S(pC([x-w*1.2,y-h*.4,x,y-h*1.12,x+w*1.2,y-h*.4,x+w*1.55,y+h*.95,'k',x+w*.9,y+h*.65,'k',x+w*.4,y+h*1.15,'k',x,y+h*.75,'k',x-w*.5,y+h*1.15,'k',x-w,y+h*.65,'k',x-w*1.55,y+h*.95]),c2,{d:2.5});
 if(o.ears)ears(o.ears,x,y-h*.78,w*.55,o.es||7,sp);
 S(pC(ghostP(x,y,w,h,o.gt??8)),c1,{d:3,e:2,in:()=>{const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,al(c1,0));q.addColorStop(1,al(c2,.75));g.fillStyle=q;g.fillRect(0,0,96,96);pat(o.pat,sp,x-w,y-h*.9,x+w,y+h*.5);for(let i=0;i<3;i++)L([x-w*(.5-i*.45),y+h*.05,x-w*(.7-i*.45),y+h*.4,x-w*(.45-i*.45),y+h*.75],'rgba(255,255,255,.16)',.9);el(g,x-w*.5,y-h*.7,w*.22,h*.09,'rgba(255,255,255,.4)',0,-.5)}});
 if(o.arms!==0)for(const s of[-1,1]){const c=ch(x+s*w*.8,y+3,s>0?-.15:PI+.15,[[w*.3,0],[w*.28,s*.55],[w*.22,s*.45]]),e=c.P[3];S(pT(c.J,[3.2,2.3,2.1,3.3]),s<0?sh(c1,-.12):c1,{d:1,lw:1.5});if(o.claws)for(let j=0;j<3;j++){BN+=3;claw(e[0]+cos(e[2]+(j-1)*.6)*2.6,e[1]+sin(e[2]+(j-1)*.6)*2.6,e[2]-1.57+(j-1)*.6,2.6,'#f4ecff')}}
 topF(o.top,x,y-h*.93,o.ts||7,sp,o);
 if(o.halo){g.save();g.shadowColor=c3;g.shadowBlur=6;g.lineWidth=1.8;el(g,x,y-h*1.28,w*.6,w*.15,null,c3);g.restore()}
 face(x-3,y-h*.25,o.fs||8,sp,{ic:o.ic||c3,m:o.m??3,mo:o.mo||'open',eg:o.eg===0?null:(o.eg||c3),solid:o.solid,blush:o.blush??0,sk:c1,lc:'#1a1226'});fx(o.fx,sp)}
// ---------- Skelett-Rig: Knochenketten mit Gelenken; die Haut wird um die Knochen gelegt ----------
let BN=0;
function ch(x,y,a,segs){const J=[x,y],P=[[x,y,a]];let A=a;for(const s of segs){A+=s[1];x+=cos(A)*s[0];y+=sin(A)*s[0];J.push(x,y);P.push([x,y,A]);BN++}return{J,P}}
const arc=(n,l,da,f)=>Array.from({length:n},(_,i)=>[l,f?f(i/n)*da:da]);
function ik(hx,hy,fx,fy,a,b){const dx=fx-hx,dy=fy-hy,d=Math.max(.01,Math.min(a+b-.05,Math.hypot(dx,dy))),t=atan2(dy,dx),q=Math.acos(Math.max(-1,Math.min(1,(a*a+d*d-b*b)/(2*a*d)))),k1=[hx+cos(t+q)*a,hy+sin(t+q)*a],k2=[hx+cos(t-q)*a,hy+sin(t-q)*a];BN+=2;return k1[1]<k2[1]?k1:k2}
// Gliederbein: Hüfte -> Knie -> Fuß (+5 Fußglieder) – sitzt immer am Körper und steht immer am Boden
function aleg(hx,hy,fx,fy,c,w,a,b,dir=-1,tip){const[kx,ky]=ik(hx,hy,fx,fy,a,b);
 S(pT([hx,hy,(hx+kx)/2,(hy+ky)/2-.6,kx,ky],[w*1.3,w*1.15,w*.85]),c,{d:.5,lw:1.3});
 S(pT([kx,ky,(kx+fx)/2,(ky+fy)/2,fx,fy],[w*.85,w*.62,tip?.3:w*.45]),c,{d:.4,lw:1.2});
 g.lineWidth=.8;el(g,kx,ky,w*.62,w*.62,sh(c,.18),OL(c));
 if(!tip){BN+=7;L([fx,fy,fx+dir*2.2,fy+.8,fx+dir*4.4,fy+.5],OL(c),w*.5+.9);L([fx,fy,fx+dir*2.2,fy+.8,fx+dir*4.2,fy+.5],sh(c,.1),w*.5);L([fx+dir*4.2,fy+.5,fx+dir*5.6,fy+1.3],OL(c),.7);L([fx+dir*4.2,fy+.5,fx+dir*5.4,fy-.4],OL(c),.7)}}
function ipat(t,sp,x,y,w,h,sc){const{c3}=sp,d=sh(sc,-.5);if(!t)return;
 if(t=='spots')[[.25,.3,3],[.55,.22,3.4],[.8,.42,2.6],[.4,.6,2.6],[.68,.66,2.2]].forEach(([a,b,r])=>el(g,x+a*w,y+b*h,r,r*.9,d));
 else if(t=='ridge')for(let i=0;i<5;i++)L([x+2,y+h*(.2+i*.13),x+w*.5,y+h*(.05+i*.14),x+w*.97,y+h*(.3+i*.1)],al(d,.7),1);
 else if(t=='bolt')[[.2,.25],[.5,.12],[.72,.32]].forEach(([a,b])=>{const X=x+a*w,Y=y+b*h,p=[X,Y,'k',X+3,Y+4,'k',X+.5,Y+5,'k',X+4,Y+10];g.save();g.shadowColor=c3;g.shadowBlur=4;L(p,c3,1.6);g.restore();L(p,'#ffffff',.5)})}
function insect(sp,o){const{c1,c2,c3}=sp,dk=sh(c1,-.3),sc=o.shell||c2,st=o.st||sh(c1,-.1),fly=o.fly,ty=o.ty||(fly?56:68),tx=o.tx||40,AL=o.al||26,AR=o.ar||11,fy=fly?ty+15:87,n=o.segs||6,hx=tx-12.5,hy=ty+1.5,lw=o.lw||1.7,la=o.la||(fly?6:8),lb=o.lb||(fly?7:11);
 if(o.aura)glow(50,ty,38,c3,.3);gsh(50,fly?18:26,88,fly?3:0);
 const feet=fly?[tx-9,tx-2,tx+6]:[tx-15,tx-2,tx+15],hips=[tx-5,tx,tx+5];
 hips.forEach((h,i)=>aleg(h+2,ty+5,feet[i]+4,fy-1,dk,lw*.9,la,lb));
 const wing=far=>{if(!o.wing)return;const wx=tx+3,wy=ty-7,k=o.wz||1,a=far?-1:-.55;[[21*k,7.5*k,a],[15*k,5.5*k,a+.5]].forEach(([l,w,q])=>{S(pC(tr([0,0,l*.4,-w,l,-w*.5,l*1.05,w*.3,l*.5,w*.9],wx,wy,q)),'#dff4ff',{fill:far?'rgba(200,228,245,.5)':'rgba(226,246,255,.68)',d:0,e:1,lw:1.1,in:()=>{for(let v=0;v<5;v++){BN++;const e=tr([l*(.95-v*.03),-w*.5+v*w*.32],wx,wy,q);L([wx,wy,(wx+e[0])/2,(wy+e[1])/2-1,e[0],e[1]],al('#6a8aa8',.6),.5)}}})})};
 wing(1);
 const ax=u=>tx+6+u*AL,ay=u=>ty+1+u*u*(o.droop||0),arr=u=>AR*Math.pow(sin(PI*(.16+u*.78)),.75);
 if(o.dome){S(pE(ax(.5),ty+3,AL*.5,AR*.7),dk,{d:2});
  if(o.gl)for(let i=0;i<3;i++){const u=.7+i*.13;glow(ax(u),ty+6,10,c3,.5);S(pE(ax(u),ty+4.5+i*.5,AL*.09+1.6,AR*(.66-i*.12)),c3,{d:.8,lw:1.2,lc:'#ffffff'})}
  S(pC([tx+3,ty+2,tx+5,ty-AR*.95,ax(.45),ty-AR*1.12,ax(.9),ty-AR*.7,ax(1.02),ty+1,ax(.7),ty+AR*.42,ax(.25),ty+AR*.5]),sc,{d:3,in:()=>ipat(o.pat,sp,tx+3,ty-AR*1.1,AL+4,AR*1.6,sc),post:()=>{L([tx+5,ty-AR*.55,ax(.5),ty-AR*.78,ax(.98),ty-AR*.2],al(OL(sc),.55),.8);hl(ax(.35),ty-AR*.8,AL*.18,AR*.14,-.15,.5)}});BN+=n}
 else for(let i=n-1;i>=0;i--){BN++;const u=(i+.5)/n,gl=o.gl&&i>=n-o.gl,c=gl?c3:(o.stripe&&i%2?st:sc);if(gl)glow(ax(u),ay(u),arr(u)+6,c3,.55);S(pE(ax(u),ay(u),AL/n*.95+1,arr(u)),c,{d:1.6,lw:1.5,lc:gl?'#ffffff':undefined,in:()=>{if(o.fuzz&&!gl)furTex(ax(u)-5,ay(u)-arr(u),ax(u)+5,ay(u)+arr(u),6,sh(c,-.35),.4,2.5,1.4)}})}
 if(o.sting&&!o.dome)horn([ax(1),ay(1),ax(1.14),ay(1)+1,ax(1.26),ay(1)+3],1.3,c3,{rs:9});
 back(o.back,o.bn||5,u=>[tx+8+u*AL*.8,ty-AR*(.95+sin(u*PI)*.15),-1.9+u*.7],sp,o);
 BN+=3;S(pE(tx,ty,8.5,8.5),c1,{d:2,in:()=>{if(o.fuzz)furTex(tx-8,ty-8,tx+8,ty+8,20,sh(c1,-.4),.4,3,1.2)}});
 if(o.dome)S(pC([tx-7,ty-2,tx-3,ty-8.5,tx+5,ty-8,tx+7,ty-1,tx,ty+1]),sh(sc,-.18),{d:1.4,lw:1.4});
 hips.forEach((h,i)=>aleg(h,ty+6,feet[i],fy,o.lc||dk,lw,la,lb));
 [[hx-3.5,hy-6,-2.35,1],[hx+2,hy-7,-1.9,0]].forEach(([x,y,a,far])=>{const c=ch(x,y,a,arc(11,1.45,far?-.1:.09));L(c.J,OL(c1),1.5);L(c.J,far?dk:sh(c1,.1),.7);const e=c.P[11];if(o.lamp)glow(e[0],e[1],5,c3,.7);g.lineWidth=.8;el(g,e[0],e[1],1.5,1.5,c3,OL(c3))});
 BN+=2;S(pE(hx,hy,7.6,8),c1,{d:2});
 if(o.horn){const c=ch(hx-3,hy-6,-2,arc(7,o.horn>1?4:3,-.12));S(pT(c.J,[2.8,2.5,2,1.4,.7]),c3,{d:1,lw:1.5});if(o.horn>1){const p=c.P[4],f=ch(p[0],p[1],p[2]+.9,arc(3,2.6,.15));S(pT(f.J,[1.6,1.2,.5]),c3,{d:.6,lw:1.3})}}
 if(o.mand){BN+=4;horn([hx-5.5,hy+4,hx-11,hy+6,hx-13.5,hy+1.5],1.4,c3,{rs:9});horn([hx-3,hy+6,hx-8,hy+10,hx-12,hy+7],1.4,c3,{rs:9})}
 for(const d of[0,1]){const q=ch(hx-4+d*2.5,hy+5.5,2.3-d*.3,arc(4,1.3,.22));L(q.J,OL(c1),1.3);L(q.J,sh(c1,.15),.6)}
 eye(hx-4.2,hy-1.2,2.9,{far:1,ic:o.ic||'#2a3a6a',m:o.m??0,sk:c1});eye(hx+2.4,hy-1.2,3.5,{ic:o.ic||'#2a3a6a',m:o.m??0,sk:c1});
 if(!o.mand)L([hx-5,hy+4.2,hx-2,hy+5.6,hx+1,hy+4.2],OL(c1),.8);if((o.m??0)==0)blush(hx+5,hy+3.5,1.6);
 wing(0);fx(o.fx,sp)}
function crab(sp,o){const{c1,c2,c3}=sp,dk=sh(c1,-.3),k=o.k||1,cx=48,cy=o.cy||68,rx=18*k,ry=11*k;
 if(o.aura)glow(cx,cy,40,c3,.3);gsh(cx,rx+14);
 for(let i=3;i>=0;i--)for(const s of[-1,1])aleg(cx+s*rx*(.55+i*.1),cy+ry*.35,cx+s*(rx+5+i*5.5*k),87-i*1.3,i>1?dk:sh(c1,-.12),2.1*k,9*k,11*k,s,1);
 const claw_=(s,z)=>{const c=ch(cx+s*rx*.8,cy-1,s>0?-.5:PI+.5,[[7*k,0],[7*k,s*-.9]]),e=c.P[2];S(pT(c.J,[3*k,2.8*k,2.6*k]),c1,{d:1,lw:1.5});BN+=2;
  g.save();g.translate(e[0],e[1]);g.scale(s*z*k,z*k);S(pC([-2,3,0,-5,7,-9,'k',13,-13,9,-5,'k',6,-2,10,1,'k',13,6,5,6]),c2,{d:1.6,lw:1.6,post:()=>{L([6,-2,2,-1],OL(c2),.8);for(let i=0;i<3;i++)el(g,7.5+i*1.6,-5.5-i*2.2,.5,.5,'#fff6e0')}});g.restore()};
 claw_(-1,1);claw_(1,o.big||1);
 S(pC([cx-rx,cy+1,cx-rx*.85,cy-ry*.7,cx-rx*.35,cy-ry,cx+rx*.35,cy-ry,cx+rx*.85,cy-ry*.7,cx+rx,cy+1,cx+rx*.6,cy+ry*.8,cx,cy+ry,cx-rx*.6,cy+ry*.8]),c1,{d:3,in:()=>{F(pE(cx,cy+ry*.95,rx*.75,ry*.5),al(cream(c1),.9));pat(o.pat||'spots',{...sp,c2:sh(c1,-.3)},cx-rx*.8,cy-ry*.9,cx+rx*.8,cy-ry*.1)},post:()=>hl(cx-rx*.35,cy-ry*.62,rx*.3,ry*.14,-.1,.4)});BN+=6;
 if(o.spk)for(let i=0;i<5;i++){const u=i/4-.5;bk1('spike',cx+u*rx*1.5,cy-ry*(.98-abs(u)*.5),-PI/2+u*.9,.9,i,sp)}
 for(const s of[-1,1]){BN+=2;const x=cx+s*6*k,y=cy-ry*.85;L([x,y,x+s*.8,y-4,x+s*1.2,y-8*k],OL(c1),2.8);L([x,y,x+s*.8,y-4,x+s*1.2,y-8*k],c1,1.4);eye(x+s*1.2,y-8*k-2,3.6*k,{far:s<0,ic:o.ic,m:o.m??0,sk:c1})}
 const my=cy+ry*.15;if((o.m??0)==0){L([cx-4,my,cx,my+2.2,cx+4,my],OL(c1),.9);blush(cx-9,my,2);blush(cx+9,my,2)}else L([cx-5,my+1.5,cx,my,cx+5,my+1.5],OL(c1),1);
 fx(o.fx,sp)}
function scorp(sp,o){const{c1,c2,c3}=sp,dk=sh(c1,-.3),k=o.k||1,by=74,cz=o.cz||1;
 if(o.aura)glow(50,60,40,c3,.3);gsh(46,30);
 const hips=[36,41,46,51],feet=[24,35,50,62];
 hips.forEach((h,i)=>aleg(h+2,by+2,feet[i]+4,86,dk,1.7,8,10,i<2?-1:1));
 const t=ch(60,by-2,-.35,[[7*k,0],[7*k,-.6],[6.6*k,-.62],[6.2*k,-.62],[5.8*k,-.6]]);
 for(let i=0;i<5;i++){const a=t.P[i],b=t.P[i+1];S(pE((a[0]+b[0])/2,(a[1]+b[1])/2,4.3*k,(3.7-i*.25)*k,b[2]),i%2?c1:sh(c1,.1),{d:1.2,lw:1.5})}
 const e=t.P[5],q=e[2]-.55;BN+=2;S(pE(e[0]+cos(e[2])*2.5,e[1]+sin(e[2])*2.5,3.8*k,3.1*k,e[2]),c3,{d:1,lw:1.5});
 horn([e[0]+cos(e[2])*5,e[1]+sin(e[2])*5,e[0]+cos(q)*9*k,e[1]+sin(q)*9*k+1,e[0]+cos(q-.7)*10*k,e[1]+sin(q-.7)*10*k+4],1.5,'#3a2040',{rs:9});
 for(let i=6;i>=0;i--){BN++;const u=i/6,x=40+u*21,y=by-1-sin(u*PI)*1.5;S(pE(x,y,4.6,(7.5-u*2.2)*k),i%2?c1:sh(c1,.08),{d:1.3,lw:1.4,in:()=>{if(o.pat)F(pE(x,y-4.5,2.6,2.4),c2)}})}
 hips.forEach((h,i)=>aleg(h,by+3,feet[i],87,c1,1.9,8,10,i<2?-1:1));
 BN+=2;S(pC([24,by,27,by-7,35,by-8,41,by-5,41,by+4,33,by+6,26,by+4]),c1,{d:2});
 const arm=far=>{const y0=by+(far?-3:1),c=ch(28,y0,PI+.25,[[6.5,0],[6,far?.5:-.2]]),p=c.P[2],cc=far?dk:c1;S(pT(c.J,[2.6,2.4,2.2]),cc,{d:.8,lw:1.4});BN+=2;g.save();g.translate(p[0],p[1]);g.rotate(far?-.5:.15);g.scale(-cz,cz);S(pC([-2,3,0,-4,6,-6,'k',13,-6,8,-2.5,'k',5.5,-.5,9,1.5,'k',13,4,5,5]),far?sh(c2,-.2):c2,{d:1.3,lw:1.5});g.restore()};
 arm(1);arm(0);
 for(const d of[0,1]){const q=ch(25+d*2,by+2.5,2.5-d*.3,arc(3,1.5,.3));L(q.J,OL(c1),1.5);L(q.J,sh(c1,.15),.7)}
 eye(28.5,by-3,2.7,{far:1,ic:o.ic,m:o.m??0,sk:c1});eye(34,by-3.2,3.2,{ic:o.ic,m:o.m??0,sk:c1});
 fx(o.fx,sp)}
function golem(sp,o){const{c1,c2,c3}=sp,dk=sh(c1,-.22),big=o.lv>1,k=big?1:.74,P=o.lava?'crack':'rock',cx=49,hipY=88-21*k,shY=hipY-21*k;
 const st=(x,y,rx,ry,c,n=7)=>{BN++;S(pC(rk(x,y,rx,ry,n)),c,{d:rx*.22,e:rx*.12,in:()=>{pat(P,sp,x-rx,y-ry,x+rx*.6,y+ry*.6);if(o.moss)soft(x,y-ry,rx,ry*.6,c2,.8)}})};
 const limb=(x,y,a,segs,c)=>{const q=ch(x,y,a,segs);BN-=segs.length;segs.forEach((s,i)=>{const p=q.P[i],r=q.P[i+1];st((p[0]+r[0])/2,(p[1]+r[1])/2,s[2],s[2]*(s[3]||1.05),c,6)});return q.P[segs.length]};
 if(o.aura)glow(48,52,44,c3,.32);gsh(50,big?32:27);
 limb(cx-7*k,hipY,1.75,[[10*k,0,6.5*k],[10*k,-.2,6*k],[4*k,1.5,7*k,.55]],dk);
 limb(cx-15*k,shY+4*k,2.3,[[11*k,0,6.5*k],[10*k,-.7,6*k],[6*k,-.1,7*k]],dk);
 st(cx,hipY-2*k,13*k,8*k,dk,7);st(cx,shY+8*k,20*k,15*k,c1,9);
 limb(cx+8*k,hipY,1.45,[[10*k,0,7*k],[10*k,.2,6.5*k],[4*k,1.4,7.5*k,.55]],c1);
 const sx=cx+17*k,sy=shY+4*k;limb(sx,sy,.95,[[11*k,0,7.5*k],[10*k,.7,7*k],[6*k,.15,8.5*k]],c1);
 const hk=big?1:1.3,hx=cx-4*k,hy=shY-5*k*hk;
 if(o.top=='crys'){crys(sx+2,sy-6*k,13*k,3.2,.3,c3,{gl:1});crys(cx-14*k,shY-2*k,10*k,2.6,-.4,c3);crys(cx+7*k,shY-5*k,9*k,2.4,.15,c3)}else if(o.top=='flame'){fire(sx+2,sy-5*k,6*k,15*k,.1);fire(cx-14*k,shY-1*k,4.5*k,11*k,-.1)}
 st(hx,hy,10*k*hk,9*k*hk,c1,7);if(o.top=='flame')fire(hx+2,hy-7*k*hk,5*k,13*k,.1);
 face(hx-2,hy,6.4*k*hk,sp,{m:big?2:1,mo:'frown',...o,eg:c3,solid:1,ic:c3,blush:0});fx(o.fx,sp)}
function bat(sp,o){const{c1,c2,c3}=sp,dk=sh(c1,-.25),k=o.k||1,cx=48,cy=o.cy||60,br=11*k;
 if(o.aura)glow(cx,cy,40,c3,.3);gsh(48,18,88,3);
 const wing=()=>{const s=[cx+6*k,cy-3*k],e=[cx+16*k,cy-12*k],w=[cx+25*k,cy-21*k],tips=[[cx+43*k,cy-19*k],[cx+41*k,cy-3*k],[cx+33*k,cy+9*k],[cx+23*k,cy+15*k]],an=[cx+5*k,cy+10*k],p=[s[0],s[1],e[0],e[1],'k',w[0],w[1]];
  tips.forEach((t,i)=>{p.push('k',t[0],t[1]);const n=tips[i+1]||an,mx=(t[0]+n[0])/2,my=(t[1]+n[1])/2;p.push(mx+(w[0]-mx)*.24,my+(w[1]-my)*.24)});p.push('k',an[0],an[1]);
  S(pC(p),c2,{d:2.5,lw:1.6,in:()=>soft(w[0],w[1],30*k,30*k,'#ffffff',.16)});
  tips.forEach(t=>{BN+=3;S(pT([w[0],w[1],(w[0]+t[0])/2,(w[1]+t[1])/2+1,t[0],t[1]],[1.5,1.1,.4]),dk,{d:.5,lw:1.1})});
  BN+=4;S(pT([s[0],s[1],e[0],e[1],w[0],w[1]],[3.4*k,2.6*k,1.9*k]),c1,{d:1});claw(w[0],w[1]-1.5,-1.6,2.8,'#f0e8ff')};
 mir(cx,wing);wing();
 for(const s of[-1,1]){BN+=4;L([cx+s*4*k,cy+br*.85,cx+s*5*k,cy+br*1.3],OL(c1),2.4);L([cx+s*4*k,cy+br*.85,cx+s*5*k,cy+br*1.3],dk,1.2);for(let j=0;j<3;j++)claw(cx+s*5*k-1.6+j*1.6,cy+br*1.3,.2,2)}
 ears('cat',cx,cy-br*.5,br*.62,br*(o.ear||1.15),sp);
 S(pE(cx,cy,br,br*1.06),c1,{d:3,in:()=>{F(pE(cx-1,cy+br*.6,br*.62,br*.5),al(cream(c1),.9));furTex(cx-br,cy-br,cx+br,cy+br,26,sh(c1,-.4),.35,3,1.4)}});
 if(o.ruff)for(let i=0;i<5;i++){const u=i/4-.5;S(pC(tr([-2.4,0,'k',0,6,2.4,0],cx+u*br*1.3,cy+br*.38-abs(u)*3,u*-.8)),cream(c1),{d:.6,lw:1.2})}
 face(cx-2,cy-br*.12,br*.62,sp,o);fx(o.fx,sp)}
function fish(sp,o){const{c1,c2,c3}=sp,bl=o.belly||mix(c1,'#ffffff',.62),N=26,BL=o.len||42,H=o.h||11,CL=o.cl||13,x0=o.x0||48-(BL+CL)/2+3,cy=o.cy||60,M=52,ct=o.tail||'fork';
 if(o.aura)glow(46,cy,40,c3,.3);gsh(48,20,88,3);
 const spn=ch(x0,cy,0,Array.from({length:N},(_,i)=>[BL/N,sin(i/N*TAU+1.2)*(o.wave??.03)])),pf=o.pf||(u=>u<.3?.42+.58*sin(u/.3*PI/2):.2+.8*Math.pow(cos((u-.3)/.7*PI/2),1.25)),W=Array.from({length:N+1},(_,i)=>H*pf(i/N)),wAt=k=>W[Math.round(k/M*N)],t=tube(spn.J,W,M),
  up=k=>{const a=t.L[k],b=t.R[k];return a[1]<b[1]?a:b},dn=k=>{const a=t.L[k],b=t.R[k];return a[1]<b[1]?b:a};BN+=N*2;
 const fin=(base,ang,len,c)=>{const n=base.length,tips=base.map((p,i)=>{const u=i/(n-1);return[p[0]+cos(ang(u))*len(u),p[1]+sin(ang(u))*len(u)]}),poly=[];base.forEach(p=>poly.push(p[0],p[1]));
  for(let i=n-1;i>=0;i--){poly.push('k',tips[i][0],tips[i][1]);if(i>0){const mx=(tips[i][0]+tips[i-1][0])/2,my=(tips[i][1]+tips[i-1][1])/2,bx=(base[i][0]+base[i-1][0])/2,by=(base[i][1]+base[i-1][1])/2;poly.push(mx+(bx-mx)*.14,my+(by-my)*.14)}}BN+=n;
  S(pC(poly),c,{d:1.2,lw:1.4,post:()=>base.forEach((p,i)=>L([p[0],p[1],tips[i][0],tips[i][1]],al(OL(c),.5),.55))})};
 const rg=(a,b,n,f)=>Array.from({length:n},(_,i)=>f(Math.round(a+(b-a)*i/(n-1)))),e=t.s[M];
 fin(Array.from({length:13},(_,i)=>[e[0]-1.5,e[1]+(i-6)*W[N]*.15]),u=>(u-.5)*(ct=='fan'?2.3:1.9),u=>CL*(ct=='fork'?.5+.5*Math.pow(abs(u*2-1),1.4):ct=='lunate'?.32+.78*Math.pow(abs(u*2-1),2):1-.2*abs(u*2-1)),c2);
 if(o.dors!==0)fin(rg(M*.3,M*.68,9,up),u=>-1.25+u*.5,u=>(o.dl||9)*(.45+.55*sin(PI*(.25+u*.75))),c2);
 fin(rg(M*.6,M*.8,6,dn),u=>1.25-u*.45,u=>(o.dl||9)*.65*(.6+.4*sin(PI*(.3+u*.7))),c2);
 fin(rg(M*.36,M*.44,4,dn),u=>1.6-u*.5,()=>6,sh(c2,-.12));
 if(o.spines)rg(M*.14,M*.88,10,up).forEach(p=>{BN++;S(pC(tr([-1.5,1,'k',0,-6.5,1.5,1],p[0],p[1],.25)),c3,{d:.5,lw:1.1})});
 const kh=Math.round(M*(o.hd||.27));
 S(pT(spn.J,W,M),c1,{d:3,in:()=>{g.beginPath();g.moveTo(t.s[0][0]-H,t.s[0][1]+wAt(0)*.3);for(let k=0;k<=M;k+=2)g.lineTo(t.s[k][0],t.s[k][1]+wAt(k)*.32);g.lineTo(e[0]+4,e[1]+H);g.lineTo(t.s[0][0]-H,t.s[0][1]+H*1.4);g.fillStyle=al(bl,.95);g.fill();
   if(o.sc!==0)scales(t.s[kh][0],cy-H*1.2,e[0]+2,cy+H*1.2,3.2,OL(c1),.26,.5);
   if(o.pat=='bands')for(let k=kh+3;k<M*.92;k+=8){const a=up(k),b=up(k+3),c=t.s[k+3],d=t.s[k],q=wAt(k)*.25;F(pP([a[0],a[1]-3,b[0],b[1]-3,c[0]+1,c[1]+q,d[0]+1,d[1]+q]),c2)}
   else if(o.pat=='spots')for(let k=kh+2;k<M*.9;k+=5)el(g,t.s[k][0],t.s[k][1]-wAt(k)*(k%2?.55:.25),1.9,1.6,c2);
   else if(o.pat=='back')for(let k=0;k<M;k+=2){const a=up(k);el(g,a[0],a[1]+wAt(k)*.2,3,wAt(k)*.4,al(c2,.9))}
   for(let k=kh+2;k<M-2;k+=2){const a=up(k),b=dn(k),s=t.s[k];L([s[0]+(a[0]-s[0])*.75,s[1]+(a[1]-s[1])*.75,s[0]+1,s[1],s[0]+(b[0]-s[0])*.75,s[1]+(b[1]-s[1])*.75],al(OL(c1),.1),.5)}}});
 {const a=up(kh),b=dn(kh),s=t.s[kh];L([a[0]-1,a[1]+2.5,s[0]+2.8,s[1],b[0]-1,b[1]-2.5],al(OL(c1),.7),1)}
 {const s=t.s[kh+4],w=wAt(kh);fin(Array.from({length:6},(_,i)=>[s[0]-1+i*.3,s[1]+w*.15+i*.9]),u=>.25+u*1.05,u=>(o.pl||8)*(1-.3*u),c2)}
 const ek=Math.round(kh*.5),es=t.s[ek];eye(es[0],es[1]-wAt(ek)*.3,o.er||H*.36,{ic:o.ic||'#1a5ab8',m:o.m??0,sk:c1});
 const mx=t.s[0][0]-W[0]*.85,my=t.s[0][1]+W[0]*.3;
 if(o.teeth){BN+=6;S(pC([mx-.5,my-1.5,mx+8,my,mx+7,my+5,mx+1,my+4]),'#3a1020',{lw:1,d:0,e:0,rim:0});for(let i=0;i<3;i++){fang(mx+1+i*2.2,my-.6+i*.25,2.4,.9);}S(pC([mx,my+3.5,mx+7,my+4.5,mx+6.5,my+6.5,mx+1.5,my+6]),c1,{d:.6,lw:1.2})}else{BN+=2;L([mx+.5,my,mx+3,my+1.7,mx+5.5,my+.6],OL(c1),.9);if((o.m??0)==0)blush(es[0]+3,es[1]+wAt(ek)*.35,H*.14)}
 if(o.lamp){const p=up(Math.round(kh*.7)),c=ch(p[0],p[1],-1.75,arc(7,3.2,-.24));L(c.J,OL(c1),1.6);const q=c.P[7];glow(q[0],q[1],9,c3,.7);g.lineWidth=.8;el(g,q[0],q[1],2.4,2.4,c3,OL(c3));hl(q[0]-.7,q[1]-.7,.7,.5)}
 if(o.whisk)for(const d of[0,1]){const c=ch(mx+2+d*2,my+2,2.2-d*.5,arc(6,2.2,-.22+d*.1));L(c.J,c3,1)}
 if(o.horn){BN+=3;horn([mx+1,my-3,mx-7,my-5,mx-14,my-5.5],2,'#f0e6d0')}
 fx(o.fx||'bubble',sp)}
function rk(cx,cy,rx,ry,n=7){const p=[],a0=R()*TAU;for(let i=0;i<n;i++){const a=a0+i/n*TAU+(R()-.5)*.55,q=.8+R()*.32;p.push('k',cx+cos(a)*rx*q,cy+sin(a)*ry*q)}return p}
function rock(sp,o){if(o.lv>0&&!o.float)return golem(sp,o);const{c1,c2,c3}=sp,lv=o.lv||0,dk=sh(c1,-.22),P=o.lava?'crack':'rock';
 const st=(cx,cy,rx,ry,c,n)=>S(pC(rk(cx,cy,rx,ry,n)),c,{d:rx*.22,e:rx*.12,in:()=>{pat(P,sp,cx-rx,cy-ry,cx+rx*.6,cy+ry*.6);if(o.moss)soft(cx,cy-ry,rx,ry*.6,c2,.8)}});
 if(o.aura)glow(48,56,42,c3,.32);
 if(o.float){gsh(48,18,88,3);for(let i=0;i<5;i++){const a=i*1.26+.4;crys(48+cos(a)*30,60+sin(a)*20,9,2.4,a+1.57,c3,{gl:1})}st(48,56,19,18,c1,8);topF(o.top,48,40,8,sp,o);face(45,56,8,sp,{...o,eg:c3,solid:1,ic:c3,blush:0});fx(o.fx,sp);return}
 gsh(50,lv?30:22);
 if(lv==0){st(38,84,6.5,3.6,dk,6);st(58,84,6.5,3.6,dk,6);st(27,70,5,5.5,dk,6);st(48,66,21,20,c1,8);st(69,72,5.5,6,c1,6);topF(o.top,48,48,8,sp,o);face(45,66,8,sp,o)}
 else if(lv==1){st(37,83,8.5,5.5,dk,6);st(60,83,8.5,5.5,dk,6);st(24,66,7,8,dk,6);st(48,60,22,20,c1,9);st(72,68,8,9,c1,6);topF(o.top,50,42,9,sp,o);face(45,58,8.5,sp,{m:1,mo:'frown',...o,blush:0})}
 else{st(36,78,9,10.5,dk,6);st(61,78,9.5,11,c1,6);st(20,50,8,9,dk,6);st(17,68,8,8.5,dk,6);st(48,54,23,19,c1,9);st(76,48,10,10,c1,7);st(80,68,9.5,9.5,c1,7);
  if(o.top=='crys'){crys(76,40,13,3.2,.3,c3,{gl:1});crys(20,43,10,2.6,-.4,c3);crys(58,37,9,2.4,.15,c3)}else if(o.top=='flame'){fire(76,40,6,15,.1);fire(20,43,4.5,11,-.1);}
  st(44,31,11,9.5,c1,7);if(o.top=='flame')fire(46,24,5,13,.1);else if(o.top&&o.top!='crys')topF(o.top,45,22,7,sp,o);
  face(42,31,6.4,sp,{m:2,mo:'frown',...o,eg:c3,solid:1,ic:c3,blush:0})}
 fx(o.fx,sp)}
// ---------- Die Arten ----------
const B={quad,bird,serp,blob,biped,ghost,fish,insect,crab,scorp,bat,rock};
_AM.BN={};const reg=(id,b,o)=>{_AM.D[id]=sp=>{g=K.g;R=K.R;BN=0;let z=o.z||1;if(!o.zx)z=z<.8?z+.22:z<.95?z+.1:z;g.save();g.translate(48+(o.dx||0),88);g.scale(z,z);g.translate(-48,-88);B[b](sp,o);g.restore();_AM.BN[id]=BN}};
const hf='#5a4638';
[['quad',{zx:1,z:1.22,plan:'lamb',wool:1,sn:.3,el:.42,elean:.5,tail:'puff',tl:.35,hoof:hf,m:0,fur:0,under:0}],
 ['quad',{zx:1,z:1.16,plan:'sheep',wool:1,sn:.38,el:.45,elean:.5,tail:'puff',tl:.4,hoof:hf,horn:'nub',fur:0,under:0,hp:'blaze'}],
 ['quad',{zx:1,z:1.14,plan:'ram',wool:1,sn:.45,el:.42,elean:.5,tail:'puff',tl:.45,hoof:hf,horn:'ram',ruff:1,m:2,fur:0,under:0,hp:'blaze',hcol:'#6a5446',ec:'#6a5446'}],
 ['blob',{z:.74,sh:'tall',top:'sprout',fs:8,arms:'leaf',belly:'#e4f8c0'}],
 ['blob',{z:.9,sh:'bell',top:'flower',ts:10,arms:'leaf',belly:'#fff6c8',pat:'stripes'}],
 ['biped',{zx:1,z:1.3,shape:'slim',tw:8.5,th:22,lh:9,legs:'thin',arms:'leaf',skirt:1,ruff:1,hr:9.5,top:'flower',ts:10,aura:1,m:1,fx:'spark',mz:1,under:0}],
 ['quad',{zx:1,z:1.25,plan:'kit',sn:.2,el:1,tail:'flame',tl:.6,cheek:.25,whisk:1,m:0,sock:'#fff0c8',pat:'tiger',hp:'tiger',er:.26}],
 ['quad',{zx:1,z:1.18,dx:-2,plan:'cat',sn:.28,el:1.1,tail:'flame',tl:.7,back:'flame',bn:4,fang:1,cheek:.3,pat:'tiger',hp:'tiger',sock:'#b83a1a'}],
 ['quad',{zx:1,z:1.12,dx:-6,plan:'big',sn:.36,el:1.1,tail:'flame',tl:.78,back:'flame',bn:6,mane:'flame',fang:1,fang2:1,m:2,aura:1,pat:'tiger',hp:'tiger',fx:'ember',ic:'#ffb020',under:0}],
 ['blob',{z:.72,sh:'squat',tail:'fin',feet:0,ears:'fin',ew:21,es:7,ty:69,belly:'#ffe8f0'}],
 ['biped',{zx:1,z:1.22,shape:'pear',tw:11,th:16,lh:3,hr:12,ears:'fin',es:8,tail:'fin',tlw:4.5,mz:1,pat:'spots',m:0,fc:'#ff8ab8'}],
 ['biped',{zx:1,z:1.08,dx:-5,shape:'pear',tw:15,th:23,lh:3,hr:11.5,ears:'fin',es:11,tail:'fin',tlw:5.5,tl:1,back:'plate',bn:5,m:1,mo:'open',fx:'bubble',mz:1,pat:'spots',arms:'up',fc:'#ff7aa8'}],
 ['insect',{zx:1,z:1.2,fly:1,wing:1,stripe:1,fuzz:1,segs:5,al:19,ar:9.5,sting:1,st:'#3a3448',tx:42}],
 ['insect',{zx:1,z:1.15,dome:1,horn:1,pat:'bolt',al:25,ar:11,tx:40}],
 ['insect',{zx:1,z:1.08,dx:6,dome:1,horn:2,mand:1,pat:'bolt',back:'spike',bn:4,al:29,ar:13,fx:'bolt',aura:1,m:2,lw:2.2,la:9,lb:12,tx:38}],
 ['rock',{z:.76,lv:0}],
 ['rock',{z:.9,lv:1,top:'crys'}],
 ['rock',{z:1.02,lv:2,top:'crys',moss:1}],
 ['quad',{zx:1,z:1.25,plan:'kit',sn:.2,el:.75,earTuft:1,tail:'bush',tl:.55,cheek:.35,m:0,ic:'#3ab0e0',pat:'spots',er:.26}],
 ['quad',{zx:1,z:1.18,dx:-2,plan:'cat',sn:.28,el:1.25,earTuft:1,tail:'bush',tl:.5,cheek:.55,back:'crys',bn:3,fang:1,ic:'#3ab0e0',pat:'rosette',sock:'#9accf0'}],
 ['quad',{zx:1,z:1.06,dx:-7,plan:'big',sn:.34,el:1.3,earTuft:1,cheek:.7,back:'crys',bn:6,bs:1.2,horn:'crys',fang:1,fang2:1,tail:'crys',m:2,fx:'snow',ic:'#3ab0e0',aura:1,pat:'rosette',hp:'mask',ruff:1}],
 ['bird',{zx:1,z:1.22,rx:11,ry:10.5,ll:6,nl:2.5,hs:10.5,bl:.3,tl:7,tn:3,m:0,er:.26,pat:'speck'}],
 ['bird',{zx:1,z:1.1,rx:12,ry:10,ll:10,nl:6,hs:8.8,sp:1,tl:12,crest:'feather',pat:'speck'}],
 ['bird',{zx:1,z:1.05,rx:13.5,ry:11,ll:12,nl:9,hs:8.8,sp:2,tl:16,tn:5,crest:'plume',tail:'plume',m:2,fx:'wind',aura:1,mask:1,pat:'bars',bx:44,collar:1}],
 ['ghost',{z:.72,gw:14,gh:18,m:0,mo:'smile',blush:1,gy:54}],
 ['ghost',{z:.88,ears:'cat',mo:'fang',top:'nub',m:3,claws:1,pat:'stripes'}],
 ['ghost',{z:1.03,cape:1,top:'two',mo:'jag',m:2,wing:'bat',wz:.95,fx:'wisp',claws:1,gy:46}],
 ['quad',{zx:1,z:1.2,plan:'fawn',sn:.35,el:1.25,elean:.6,hoof:hf,tail:'tuft',tl:.35,pat:'dapple',m:0,fur:0,er:.27}],
 ['quad',{zx:1,z:1.1,plan:'deer',sn:.45,el:1.2,elean:.6,horn:'antler',hoof:hf,ruff:1,pat:'dapple',tail:'tuft',tl:.4,fur:0}],
 ['quad',{zx:1,z:1.04,plan:'stag',sn:.5,el:1.2,elean:.6,horn:'antler',al:1,hoof:'#e8b84a',ruff:1,aura:1,tail:'tuft',tl:.45,back:'mane',bn:5,fx:'spark',fur:0,m:1,ic:'#e0a818',pat:'dapple',hp:'blaze'}],
 ['blob',{z:.72,sh:'squat',feet:0,top:'ant',ts:7,pat:'spots',slime:1}],
 ['blob',{z:.9,sh:'round',feet:0,arms:1,top:'ant',mo:'open',fx:'bubble',pat:'spots',m:1,slime:2}],
 ['blob',{z:1.05,sh:'bell',feet:0,arms:1,top:'spikes',ts:10,mo:'jag',m:2,pat:'spots',fx:'bubble',aura:1,ic:'#c8f040',slime:2}],
 ['biped',{zx:1,z:1.3,shape:'pear',tw:10.5,th:16,lh:3,head:'dragon',hr:13.5,hov:.35,hf:0,tail:'thin',tlw:4.5,back:'spike',bn:3,m:0,horn:'nub',pat:'scale'}],
 ['quad',{zx:1,z:1.16,plan:'drake',head:'dragon',tail:'spike',tlw:4.5,back:'spike',bn:5,wing:'bat',fur:0,pat:'scale',m:1}],
 ['quad',{zx:1,z:1.04,dx:-5,plan:'dragon',head:'dragon',tl:.82,tail:'club',tlw:5.5,back:'plate',bn:7,bs:1.15,wing:'bat',fur:0,pat:'crack',aura:1,m:2,eg:'#ffb020',fx:'ember'}],
 ['quad',{zx:1,z:1.25,plan:'pup',sn:.4,el:.85,tail:'bush',tl:.5,cheek:.2,m:0,sock:'#f4f0e8',hp:'blaze',er:.26}],
 ['quad',{zx:1,z:1.14,dx:-2,plan:'wolf',sn:.6,el:1.2,tail:'bush',tl:.8,ruff:1,fang:1,cheek:.35,pat:'saddle',hp:'cap',sock:'#f0ece4'}],
 ['quad',{zx:1,z:1.1,dx:-7,plan:'alpha',sn:.66,el:1.3,tail:'bush',ruff:1,back:'mane',bn:7,fang:1,fang2:1,m:2,cheek:.55,ic:'#e8b020',pat:'saddle',hp:'mask',sock:'#e8e4f0'}],
 ['blob',{z:.72,sh:'tall',top:'flower',ts:6,pat:'spines',arms:'cact'}],
 ['blob',{z:.92,sh:'tall',top:'flower',ts:8,pat:'spines',arms:'cact',m:1,mo:'open'}],
 ['biped',{zx:1,z:1.22,shape:'barrel',tw:13.5,th:34,lh:3,head:'none',fyk:.27,arms:'cact',top:'flower',ts:8,pat:'spines',back:'spike',bn:6,tail:'club',tlw:4.5,tl:.8,m:2,mo:'fang',under:0,fc:'#3a7a44'}],
 ['fish',{zx:1,z:1.15,len:30,h:12,tail:'fan',cl:15,dl:8,er:5,m:0,pat:'back'}],
 ['fish',{zx:1,z:1.12,len:38,h:11,pat:'bands',m:1}],
 ['fish',{zx:1,z:1.1,len:48,h:12.5,cl:15,tail:'lunate',teeth:1,horn:1,m:2,whisk:1,spines:1,aura:1,dl:11,pat:'back',x0:22}],
 ['biped',{zx:1,z:1.28,shape:'pear',tw:10,th:15,lh:3,legs:'hop',hr:11,ears:'long',es:10,tail:'puff',tl:.4,mz:1,m:0,fc:'#ffffff'}],
 ['biped',{zx:1,z:1.14,shape:'pear',tw:13,th:24,lh:3,legs:'hop',hr:10.5,ears:'long',es:13,tail:'puff',tl:.5,mz:1,m:1,mo:'open',ruff:1,fc:'#ffffff',cx:48}],
 ['insect',{zx:1,z:1.2,segs:8,al:30,ar:8,gl:3,droop:3,lamp:1,la:6,lb:8,ty:72,tx:36,stripe:1}],
 ['insect',{zx:1,z:1.08,dx:6,fly:1,dome:1,gl:1,wing:1,wz:1.2,lamp:1,aura:1,m:1,pat:'ridge',tx:38}],
 ['bat',{zx:1,z:1,k:.72,mo:'fang',m:0,cy:64}],
 ['bat',{zx:1,z:1,k:1,ear:1.45,m:2,mo:'jag',ic:'#ff5a6a',aura:1,fx:'wisp',ruff:1,cy:56}],
 ['serp',{z:.74,pose:0,m:0,pat:'bands',w:[1.4,3,5,6,6,5.6,5.2,5],pup:'r',ic:'#c8f040'}],
 ['serp',{z:.98,dx:-4,pose:2,hood:1,open:1,tail:'rattle',pat:'diamond',aura:1,ic:'#c8f040'}],
 ['serp',{z:.76,pose:0,back:'crys',bstep:4,horn:'nub',m:0,pup:'r',ic:'#3ab0e0'}],
 ['serp',{z:1.03,pose:1,back:'crys',horn:'crys',whisk:1,tail:'crys',fx:'snow',aura:1,ic:'#3ab0e0',pat:'bands'}],
 ['rock',{z:.76,lv:0,lava:1,top:'flame'}],
 ['rock',{z:1.03,lv:2,lava:1,top:'flame',aura:1,fx:'ember'}],
 ['bird',{zx:1,z:1.22,rx:10.5,ry:10,ll:6,nl:2.5,hs:10,bl:.3,tl:9,tn:3,ta:-.5,m:0,er:.25,crest:'bolt',fx:'bolt'}],
 ['bird',{zx:1,z:1.05,rx:13,ry:11,ll:12,nl:8,hs:8.8,sp:2,tl:14,crest:'bolt',fx:'bolt',m:2,aura:1,mask:1,ic:'#ffe040',bx:44,pat:'bars'}],
 ['blob',{z:.7,sh:'round',top:'puff',ts:11,fx:'wind'}],
 ['blob',{z:1,sh:'round',top:'puff',ts:14,arms:1,m:1,mo:'open',fx:'wind',aura:1,ears:'droop'}],
 ['crab',{zx:1,z:1.05,k:.8,cy:72}],
 ['crab',{zx:1,z:.98,dx:-5,k:1.05,big:1.6,spk:1,m:2,pat:'rock',cy:66}],
 ['blob',{z:.72,sh:'star',fx:'spark',feet:0,fs:7}],
 ['ghost',{z:1,halo:1,pat:'stars',wing:'fairy',wz:.9,m:1,mo:'smile',fx:'spark',blush:1,ic:'#7a5ad0',eg:0,gy:48}],
 ['biped',{zx:1,z:1.4,shape:'trunk',tw:10,th:15,lh:3,head:'none',fyk:.5,fs:6,legs:'root',arms:'branch',top:'sprout',ts:8,pat:'bark',m:0,under:0}],
 ['biped',{zx:1,z:1.2,shape:'trunk',tw:11.5,th:30,lh:3,head:'none',fyk:.38,fs:7,legs:'root',arms:'branch',crown:1,pat:'bark',m:1,mo:'frown',under:0}],
 ['scorp',{zx:1,z:1.05,dx:4,k:.8}],
 ['scorp',{zx:1,z:1.02,dx:8,k:1.05,cz:1.35,m:2,pat:1,aura:1}],
 ['blob',{z:.78,sh:'round',tent:8,tk:1,ty:48}],
 ['blob',{z:1.04,sh:'tall',tent:8,tk:1.15,m:2,mo:'jag',top:'spikes',ts:9,fx:'bubble',aura:1,pat:'spots',ic:'#ff5a6a'}],
 ['quad',{zx:1,z:1.08,dx:-7,plan:'wolf',leg:17,sn:.5,el:1.6,tail:'bush',horn:'moon',aura:1,pat:'stars',ruff:1,m:3,cheek:.3,ic:'#c8a8ff',hp:'blaze',sock:'#c8b8ff'}],
 ['quad',{zx:1,z:1.2,plan:'boar',sn:.8,el:.5,tusk:1,back:'mane',bn:7,bs:1.2,tail:'tuft',tl:.4,hoof:'#3a3038',m:2,pat:'bands',hp:'cap'}],
 ['bird',{zx:1,z:1.02,rx:12,ry:10,ll:13,nl:13,nc:.09,hs:8,sp:2,tl:9,crest:'flame',tail:'flame',aura:1,m:2,fx:'ember',ic:'#ffd040',bx:42,collar:1}],
 ['fish',{zx:1,z:1.12,len:30,h:15,cl:10,tail:'fan',lamp:1,teeth:1,m:2,aura:1,dors:0,spines:1,er:4,pf:u=>u<.4?.62+.38*Math.sin(u/.4*1.5708):.16+.84*Math.pow(Math.cos((u-.4)/.6*1.5708),1.5)}],
 ['ghost',{z:.96,top:'flame',pat:'spots',mo:'jag',fx:'wisp',gt:13,m:2,claws:1}],
 ['rock',{z:.98,float:1,top:'crys',aura:1,fx:'spark'}]
].forEach((r,i)=>reg(58+i,r[0],r[1]));
})();
