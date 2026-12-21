'use strict';
// ===== Umgebungsgrafik: Biome, Boden, Wege, Wasser/Lava, Gras, Baeume, Deko, Gebaeude, Objekte, Halle, Kapsel =====
// Licht kommt einheitlich von oben links. Alles deterministisch (rng/hsh), Bilder werden vom Spiel gecacht.
const BIO={
 meadow:{g:'#78c262',p:'#e3cf9c',lq:'#47a6e6',en:'#3d9c44',tr:['oak','oak','pine'],lf:'#3f9a48',dc:'flower',pt:'petal',tuft:1,sky:['#7cc8ff','#e4f7ff'],roof:'#bb5f3c',mat:'timber',ps:'dirt',gs:'blade'},
 forest:{g:'#4f975a',p:'#c9b385',lq:'#3a8cc8',en:'#2e7b3e',tr:['pine','pine','oak'],lf:'#2c7a45',dc:'shroom',pt:'leaf',tuft:1,tint:'rgba(20,70,40,.14)',sky:['#5aa890','#cfeedd'],roof:'#4f8f6a',mat:'timber',ps:'dirt',gs:'fern'},
 beach:{g:'#f1dfa6',p:'#d8b97e',lq:'#31b4e4',en:'#8fbf5a',tr:['palm'],lf:'#3fae5a',dc:'pebble',pt:'petal',sky:['#4ab8f0','#fff4d0'],roof:'#3a8ac8',mat:'beach',ps:'sand',gs:'dune'},
 cave:{g:'#5f5c71',p:'#8c88a3',lq:'#2f5a96',en:'#57546a',tr:['rock'],lf:'#57546a',dc:'crystal',pt:'dust',dark:1,sky:['#1a1828','#3a3650'],roof:'#555566',mat:'stone',ps:'flag',gs:'crystal'},
 volcano:{g:'#5f4544',p:'#8d6d60',lq:'#ff6c12',lava:1,en:'#a8582d',tr:['dead','rock'],lf:'#4a3a3a',dc:'pebble',pt:'ember',tint:'rgba(255,90,20,.10)',sky:['#5a1a1a','#f0843a'],roof:'#8a3a2a',mat:'stone',ps:'flag',gs:'ember'},
 desert:{g:'#edc27b',p:'#d4a466',lq:'#42bed6',en:'#c9a24a',tr:['cactus','rock','cactus'],lf:'#5aa84a',dc:'pebble',pt:'sand',tint:'rgba(255,200,80,.08)',sky:['#f0a850','#fff0c0'],roof:'#c8683a',mat:'adobe',ps:'flag',gs:'dry'},
 swamp:{g:'#5a8656',p:'#877656',lq:'#47705a',en:'#3d6e3a',tr:['dead','oak'],lf:'#4a7a44',dc:'shroom',pt:'firefly',tint:'rgba(40,80,70,.24)',sky:['#3a5a50','#a8c8a0'],roof:'#6a5a8a',mat:'swamp',ps:'mud',gs:'reed'},
 mountain:{g:'#8cac78',p:'#beb39e',lq:'#58a6dc',en:'#5f9a55',tr:['rock','pine','pine'],lf:'#4a8a5a',dc:'flower',pt:'leaf',sky:['#6a98e0','#e8f0ff'],roof:'#7a6fb0',mat:'timber',ps:'gravel',gs:'alpine'},
 snow:{g:'#edf3fa',p:'#c3d5ec',lq:'#86c8ea',en:'#a8cce0',tr:['pine'],snow:1,lf:'#3f7f6a',dc:'crystal',pt:'snow',tint:'rgba(180,210,255,.10)',sky:['#8ab0e0','#f4f8ff'],roof:'#4a6a9a',mat:'log',ps:'snow',gs:'frost'},
 night:{g:'#335d5f',p:'#6f7290',lq:'#23458f',en:'#2a5a5c',tr:['pine','pine','lamp','pine'],lf:'#25525e',dc:'shroom',pt:'firefly',tint:'rgba(15,15,80,.4)',glow:1,sky:['#0c0a2a','#3a3078'],roof:'#3a3a6a',mat:'brick',ps:'cobble',gs:'glow'},
 sky:{g:'#e0e7f8',p:'#f4e9cb',lq:'#a6c4ff',en:'#b8a6ee',tr:['pillar','cloud','cloud'],lf:'#c4cce4',dc:'crystal',pt:'star',tint:'rgba(255,240,200,.08)',sky:['#5a70d8','#ffe8c8'],roof:'#d8b040',mat:'marble',ps:'marble',gs:'star'}};

// ---------- Hilfen ----------
const E_TAU=6.2831853;
function eRGBA(hex,a){const n=parseInt(hex.slice(1,7),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function eLG(g,x0,y0,x1,y1,st){const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>Array.isArray(s)?q.addColorStop(s[0],s[1]):q.addColorStop(st.length>1?i/(st.length-1):0,s));return q}
function eShadow(g,x,y,rx,ry,a){g.save();g.translate(x,y);g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx);q.addColorStop(0,'rgba(16,12,32,'+a+')');q.addColorStop(.5,'rgba(16,12,32,'+(a*.6)+')');q.addColorStop(1,'rgba(16,12,32,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,rx,0,E_TAU);g.fill();g.restore()}
function eWrap(fn){for(let dx=-32;dx<=32;dx+=32)for(let dy=-32;dy<=32;dy+=32)fn(dx,dy)}
function eBlob(g,x,y,rx,ry,n,R,j,rot){const p=[];for(let i=0;i<n;i++){const a=i/n*E_TAU+(rot||0),q=1-j/2+R()*j;p.push([x+Math.cos(a)*rx*q,y+Math.sin(a)*ry*q])}
 const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];g.beginPath();const s=m(p[0],p[1]);g.moveTo(s[0],s[1]);for(let i=1;i<=n;i++){const c=p[i%n],e=m(c,p[(i+1)%n]);g.quadraticCurveTo(c[0],c[1],e[0],e[1])}g.closePath()}
function eBlade(g,x,y,h,lean,w,c){g.fillStyle=c;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.2+lean*.2,y-h*.55,x+lean,y-h);g.quadraticCurveTo(x+w*.5+lean*.35,y-h*.5,x+w,y);g.closePath();g.fill()}
function eSpark(g,x,y,s,c){g.fillStyle=c;g.beginPath();g.moveTo(x,y-s);g.quadraticCurveTo(x,y,x+s,y);g.quadraticCurveTo(x,y,x,y+s);g.quadraticCurveTo(x,y,x-s,y);g.quadraticCurveTo(x,y,x,y-s);g.fill()}
function eTuft(g,x,y,s,c,R,n){n=n||4;for(let i=0;i<n;i++){const t=i/(n-1)-.5;eBlade(g,x+t*s*1.5,y,s*(1.4+R()*.8)*(1-Math.abs(t)*.5),t*s*1.7+(R()-.5)*s*.5,s*.3,sh(c,i%2?-.24:-.15))}
 for(let i=0;i<2;i++){const t=R()-.5;eBlade(g,x+t*s,y,s*(1.1+R()*.5),t*s*1.3,s*.2,sh(c,.17))}}
// periodische, gejitterte Gitterpunkte (nahtlos kachelbar; Randpunkte unabhaengig von der Variante)
function eCorner(n,seed,j){const c=32/n;return(i,k)=>{const a=((i%n)+n)%n,b=((k%n)+n)%n;return[i*c+(hsh(a,b,seed)-.5)*c*j,k*c+(hsh(a,b,seed+5)-.5)*c*j]}}
function eCells(g,n,seed,j,fn){const C=eCorner(n,seed,j);eWrap((dx,dy)=>{for(let i=-1;i<=n;i++)for(let k=-1;k<=n;k++){const a=C(i,k),b=C(i+1,k),c=C(i+1,k+1),d=C(i,k+1);fn([a[0]+dx,a[1]+dy,b[0]+dx,b[1]+dy,c[0]+dx,c[1]+dy,d[0]+dx,d[1]+dy],((i%n)+n)%n,((k%n)+n)%n)}})}
function eInset(p,d){const cx=(p[0]+p[2]+p[4]+p[6])/4,cy=(p[1]+p[3]+p[5]+p[7])/4,o=[];for(let i=0;i<8;i+=2){const vx=cx-p[i],vy=cy-p[i+1],l=Math.hypot(vx,vy)||1;o.push(p[i]+vx/l*d,p[i+1]+vy/l*d)}return o}
function eRound(g,p,r){const n=p.length/2;g.beginPath();for(let i=0;i<n;i++){const a=[p[i*2],p[i*2+1]],b=[p[((i+1)%n)*2],p[((i+1)%n)*2+1]],c=[p[((i+n-1)%n)*2],p[((i+n-1)%n)*2+1]];
 const t1=Math.min(.45,r/(Math.hypot(a[0]-c[0],a[1]-c[1])||1)),t2=Math.min(.45,r/(Math.hypot(b[0]-a[0],b[1]-a[1])||1));const s=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1],e=[a[0]+(b[0]-a[0])*t2,a[1]+(b[1]-a[1])*t2];
 if(i==0)g.moveTo(s[0],s[1]);else g.lineTo(s[0],s[1]);g.quadraticCurveTo(a[0],a[1],e[0],e[1])}g.closePath()}

// ---------- Boden ----------
const E_GR={
 meadow(g,c,R,v){for(let i=0;i<10;i++)el(g,2+R()*28,2+R()*28,.55,.55,eRGBA(sh(c,.35),.55));
  for(let i=0;i<4+(v&1)*2;i++)eTuft(g,4+R()*24,7+R()*22,1.8+R()*1.2,c,R);
  if(v==2)for(let i=0;i<3;i++){const x=6+R()*20,y=6+R()*20,fc=['#ffffff','#fff2a0','#ffd0e4'][i];el(g,x+.4,y+.6,2,1.4,eRGBA('#1e5a1e',.25));for(let k=0;k<5;k++)el(g,x+Math.cos(k*1.257)*1.15,y+Math.sin(k*1.257)*1.15,.85,.85,fc);el(g,x,y,.6,.6,'#f0b030')}
  if(v==1){const x=10+R()*10,y=10+R()*10;for(let i=0;i<9;i++){const cx=x+(R()-.5)*9,cy=y+(R()-.5)*6;for(let k=0;k<3;k++)el(g,cx+Math.cos(k*2.09-1.57)*.8,cy+Math.sin(k*2.09-1.57)*.8,.75,.75,sh(c,i%2?.12:-.08));el(g,cx,cy,.25,.25,sh(c,-.3))}if(R()<.7){el(g,x+2,y-1,.9,.9,'#ffffff');el(g,x+2,y-1.4,.6,.5,'#ffd0e0')}}
  if(v==3){el(g,19,21.5,2.6,1.4,eRGBA('#1e3a14',.3));el(g,18.5,20.4,2.3,1.5,'#cfc6aa');el(g,18,19.9,1.2,.7,'#ece6d2')}},
 forest(g,c,R,v){for(let i=0;i<4;i++){eBlob(g,5+R()*22,5+R()*22,3+R()*3,2+R()*2,7,R,.4);g.fillStyle=eRGBA(sh(c,-.16),.5);g.fill()}
  for(let i=0;i<3+v;i++)eTuft(g,4+R()*24,7+R()*22,1.6+R(),c,R,3);
  const lc=['#c9843a','#a8642c','#d8a848','#7a8a3a'];for(let i=0;i<1+(v>>1);i++){const x=5+R()*22,y=5+R()*22,a=R()*6,cc=lc[(i+v)%4];el(g,x+.4,y+.6,1.9,1,eRGBA('#14301a',.25),null,a);el(g,x,y,1.9,1,cc,null,a);el(g,x,y,1.4,.18,eRGBA(sh(cc,-.4),.6),null,a)}
  if(v==2){const x=16+R()*4,y=18+R()*4;for(const a of[-.7,0,.7])leaf(g,x,y,2,a,sh(c,.25));el(g,x+4,y+2,1,.8,'#8a5a2a');el(g,x+4,y+1.2,1.05,.5,'#5a3a1a')}
  if(v==3){g.strokeStyle='#6a4a2e';g.lineWidth=.9;g.lineCap='round';g.beginPath();g.moveTo(8,22);g.lineTo(18,19);g.moveTo(13,20.6);g.lineTo(15,17.5);g.stroke()}},
 beach(g,c,R,v,R0){for(let k=0;k<3;k++){const y0=5+k*11+R0()*3,ph=R0()*6;g.lineWidth=1.1;for(const[o,cc]of[[.7,eRGBA(sh(c,-.12),.55)],[-.1,eRGBA(sh(c,.25),.6)]]){g.strokeStyle=cc;g.beginPath();for(let x=-1;x<=33;x++){const y=y0+o+1.3*Math.sin(x*E_TAU/32+ph)+.5*Math.sin(x*E_TAU/16+ph*2);x<0?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}}
  for(let i=0;i<16;i++)el(g,1+R()*30,1+R()*30,.4,.4,R()<.5?eRGBA(sh(c,-.3),.6):eRGBA('#ffffff',.6));
  if(v==1)for(let i=0;i<3;i++){const x=8+i*6,y=24-i*7+(i%2)*3;el(g,x,y,1.1,1.8,eRGBA(sh(c,-.2),.45),null,.5);el(g,x+.9,y-2.2,.5,.5,eRGBA(sh(c,-.2),.4))}
  if(v==2){g.save();g.translate(18,18);g.rotate(.5);el(g,.5,.8,2.6,2,eRGBA('#6a4a20',.2));g.fillStyle='#f6d4c4';g.beginPath();g.moveTo(-2.4,1.2);g.quadraticCurveTo(0,-3.6,2.4,1.2);g.closePath();g.fill();g.strokeStyle='#d8a090';g.lineWidth=.4;for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(0,1);g.lineTo(k*1.6,-1.6);g.stroke()}g.restore()}
  if(v==3)for(let i=0;i<3;i++){const x=8+R()*16,y=8+R()*16;el(g,x+.4,y+.5,1.2,.8,eRGBA('#6a4a20',.25));el(g,x,y,1.1,.75,['#b8aa98','#d8cfc0','#9a8a78'][i])}},
 cave(g,c,R,v,R0){for(let i=0;i<6;i++){const x=R0()*32,y=R0()*32,rx=4+R0()*6,sd=(R0()*1e4)|0,cc=R0()<.5?sh(c,-.12):sh(c,.08);eWrap((dx,dy)=>{eBlob(g,x+dx,y+dy,rx,rx*.65,8,rng(sd),.45);g.fillStyle=eRGBA(cc,.5);g.fill()})}
  for(let i=0;i<3;i++){const x=4+R()*22,y=4+R()*22,s=2+R()*2.5;eBlob(g,x,y,s,s*.7,7,R,.4);g.fillStyle=eRGBA(sh(c,-.2),.6);g.fill();eBlob(g,x-.4,y-.5,s*.85,s*.55,7,R,.4);g.fillStyle=eRGBA(sh(c,.1),.7);g.fill()}
  for(let i=0;i<16;i++)el(g,1+R()*30,1+R()*30,.45,.4,R()<.6?eRGBA('#14121e',.45):eRGBA(sh(c,.35),.5));
  if(v&1){let x=6+R()*6,y=8+R()*10;g.strokeStyle=eRGBA('#14121e',.55);g.lineWidth=.6;g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++){x+=3+R()*3;y+=(R()-.5)*5;g.lineTo(x,y)}g.stroke()}
  if(v==3){el(g,20,20,4,4,'rgba(150,130,255,.16)');crystal(g,19,21,1.6,-.3,'#b6a4ff');crystal(g,21,21.5,1.2,.4,'#d2c4ff')}},
 volcano(g,c,R,v){for(let i=0;i<5;i++){eBlob(g,5+R()*22,5+R()*22,3+R()*4,2+R()*3,8,R,.45);g.fillStyle=eRGBA(R()<.5?sh(c,-.14):sh(c,.08),.55);g.fill()}
  for(let i=0;i<18;i++)el(g,1+R()*30,1+R()*30,.5,.4,R()<.55?eRGBA('#1e1210',.5):eRGBA('#b09890',.4));
  if(v&1){let x=5+R()*8,y=6+R()*8;const pts=[[x,y]];for(let k=0;k<4;k++){x+=3+R()*4;y+=(R()-.3)*5;pts.push([x,y])}for(const[lw,cc]of[[2.4,'rgba(255,110,30,.2)'],[.8,'rgba(30,12,10,.75)'],[.35,'rgba(255,150,60,.7)']]){g.strokeStyle=cc;g.lineWidth=lw;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}}
  if(v==3){el(g,18,20,4,3,'rgba(255,120,30,.22)');el(g,18,20,1.6,1.1,'#3a1c14');el(g,17.6,19.7,.7,.45,'#ffb040')}
  if(v==2)for(let i=0;i<2;i++){const x=8+R()*16,y=8+R()*16;el(g,x+.4,y+.6,1.8,1,'rgba(0,0,0,.3)');el(g,x,y,1.6,1.1,'#3a2a28');el(g,x-.4,y-.4,.7,.4,'#8a7470')}},
 desert(g,c,R,v,R0){for(let k=0;k<3;k++){const y0=3+k*11+R0()*4,ph=R0()*6;for(const[o,cc,lw]of[[.8,eRGBA(sh(c,-.14),.5),1.4],[0,eRGBA(sh(c,.22),.55),.8]]){g.strokeStyle=cc;g.lineWidth=lw;g.beginPath();for(let x=-1;x<=33;x++){const y=y0+o+1.6*Math.sin(x*E_TAU/32+ph)+.6*Math.sin(x*E_TAU/16+ph*1.7);x<0?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}}
  for(let i=0;i<12;i++)el(g,1+R()*30,1+R()*30,.4,.4,R()<.5?eRGBA(sh(c,-.32),.55):eRGBA('#fff8e0',.6));
  if(v==2)for(let i=0;i<2;i++){const x=9+R()*14,y=9+R()*14;el(g,x+.5,y+.6,1.6,1,eRGBA('#7a4a1a',.25));el(g,x,y,1.4,1,['#c89a6a','#a87a52'][i]);el(g,x-.4,y-.3,.6,.4,'#f0d2a8')}
  if(v==3){g.strokeStyle='#9a7448';g.lineWidth=.7;g.lineCap='round';g.beginPath();g.moveTo(11,20);g.quadraticCurveTo(15,17,20,18);g.moveTo(15,18.2);g.lineTo(16.5,15.8);g.stroke()}},
 swamp(g,c,R,v){for(let i=0;i<4;i++){eBlob(g,5+R()*22,5+R()*22,3+R()*4,2+R()*2,7,R,.4);g.fillStyle=eRGBA(sh(c,-.2),.45);g.fill()}
  for(let i=0;i<3+v;i++)eTuft(g,4+R()*24,7+R()*22,1.6+R(),c,R,3);
  if(v==3){const x=10+R()*10,y=12+R()*8;eBlob(g,x,y,5.5,2.8,9,R,.35);g.fillStyle=eRGBA(sh(c,-.32),.8);g.fill();eBlob(g,x+.3,y+.3,4.6,2.2,9,R,.3);g.fillStyle=eLG(g,x,y-2,x,y+2,['#3e5a4c','#2e4438']);g.fill();g.strokeStyle='rgba(200,230,210,.45)';g.lineWidth=.5;g.beginPath();g.moveTo(x-3,y-.6);g.quadraticCurveTo(x-1,y-1.4,x+1,y-1);g.stroke()}
  for(let i=0;i<8;i++)el(g,2+R()*28,2+R()*28,.5,.5,eRGBA('#a8c070',.45))},
 mountain(g,c,R,v){for(let i=0;i<8;i++)el(g,2+R()*28,2+R()*28,.5,.5,eRGBA(sh(c,.3),.55));
  for(let i=0;i<3+(v&1)*2;i++)eTuft(g,4+R()*24,7+R()*22,1.7+R(),c,R);
  if(v>=2)for(let i=0;i<v-1;i++){const x=8+R()*16,y=9+R()*14,s=1.6+R()*1.6;el(g,x+.6,y+.8,s*1.2,s*.6,eRGBA('#1e3020',.3));eBlob(g,x,y,s,s*.7,6,R,.3);g.fillStyle=eLG(g,x-s,y-s,x+s,y+s,['#d6d2cc','#9a968e']);g.fill()}
  if(v==1)for(let i=0;i<3;i++){const x=7+R()*18,y=7+R()*18;el(g,x,y,.8,.8,['#b88ae8','#8aa8f0','#f0f0ff'][i]);el(g,x+1.2,y+.5,.6,.6,'#b88ae8')}},
 snow(g,c,R,v,R0){for(let i=0;i<6;i++){const x=R0()*32,y=R0()*32,rx=5+R0()*7;eWrap((dx,dy)=>el(g,x+dx,y+dy,rx,rx*.55,eRGBA('#a8c4e8',.1)))}
  
  for(let i=0;i<6;i++)el(g,2+R()*28,2+R()*28,.5,.5,eRGBA('#9ec2ee',.7));
  for(let i=0;i<3+v;i++){const x=3+R()*26,y=3+R()*26;eSpark(g,x,y,1+R()*.9,'#ffffff');el(g,x,y,.45,.45,'#e8f6ff')}
  if(v==1){g.strokeStyle=eRGBA('#7e9cc8',.5);g.lineWidth=.45;g.lineCap='round';for(let i=0;i<4;i++){const x=7+i*5,y=22-i*3.5+(i%2)*2;g.beginPath();for(const a of[-.5,0,.5]){g.moveTo(x,y);g.lineTo(x+Math.sin(a)*1.6,y-Math.cos(a)*1.6)}g.moveTo(x,y);g.lineTo(x,y+.8);g.stroke()}}
  if(v==3){el(g,17,19.8,3.6,1.5,eRGBA('#7a9ac8',.3));el(g,16,18,3.4,2.2,'#ffffff');el(g,15,17.2,1.6,.9,'#ffffff')}},
 night(g,c,R,v){for(let i=0;i<4+(v&1);i++)eTuft(g,4+R()*24,7+R()*22,1.8+R(),c,R);
  for(let i=0;i<8;i++)el(g,2+R()*28,2+R()*28,.45,.45,eRGBA(sh(c,.3),.5));
  for(let i=0;i<1+v;i++){const x=4+R()*24,y=4+R()*24,cc=R()<.5?'#8af0ff':'#e8ff9a';el(g,x,y,2,2,eRGBA(cc,.15));el(g,x,y,.55,.55,cc)}},
 sky(g,c,R,v,R0){for(let i=0;i<5;i++){const x=R0()*32,y=R0()*32,rx=6+R0()*6,rot=R0()*3;eWrap((dx,dy)=>el(g,x+dx,y+dy,rx,rx*.45,eRGBA('#ffffff',.5),null,rot))}
  for(let i=0;i<4;i++){const x=R0()*32,y=R0()*32,rx=5+R0()*5;eWrap((dx,dy)=>el(g,x+dx,y+dy,rx,rx*.4,eRGBA('#b8b0e8',.18)))}
  for(let k=0;k<2;k++){const y0=R0()*32,ph=R0()*6,a=1.5+R0()*2;eWrap((dx,dy)=>{g.strokeStyle='rgba(214,170,70,.18)';g.lineWidth=.45;g.beginPath();for(let x=-2;x<=34;x+=1){const y=y0+a*Math.sin(x*E_TAU/32+ph);x<-1?g.moveTo(x+dx,y+dy):g.lineTo(x+dx,y+dy)}g.stroke()})}
  for(let i=0;i<v;i++){const x=5+R()*22,y=5+R()*22;eSpark(g,x,y,1.3,'#fff6d0');el(g,x,y,2.4,2.4,'rgba(255,240,180,.15)')}}};
function pGround0(g,b,v,col){const B=BIO[b],c=col||B.g;g.fillStyle=c;g.fillRect(0,0,32,32);
 const R=rng(v*977+b.length*31+5),R0=rng(b.length*131+7);
 for(let i=0;i<7;i++){const x=R0()*32,y=R0()*32,rx=4+R0()*7,ry=3+R0()*5,cc=sh(c,(R0()-.5)*.12);eWrap((dx,dy)=>el(g,x+dx,y+dy,rx,ry,eRGBA(cc,.55)))}
 if(col)return;g.lineCap='round';(E_GR[b]||E_GR.meadow)(g,c,R,v,R0);g.lineCap='butt'}

// ---------- Autotile-Form (Weg / Fluessigkeit) ----------
function eWave(s){return 1.6+.85*Math.sin(s*.3927+.7)+.5*Math.sin(s*.589+2.1)}
function eShape(m,R,amp){const N=m&1,E=m&2,S_=m&4,W=m&8,P=[],f=s=>amp*eWave(s),A=-1,Z=33,ca=f(0),K=9.5;
 const rTL=!N&&!W,rTR=!N&&!E,rBR=!S_&&!E,rBL=!S_&&!W,cTL=N&&W&&!(m&128),cTR=N&&E&&!(m&16),cBR=S_&&E&&!(m&32),cBL=S_&&W&&!(m&64);
 const arc=(cx,cy,a0,a1,d0,d1)=>{for(let i=0;i<=10;i++){const t=i/10,a=a0+(a1-a0)*t,r=R-(d0+(d1-d0)*t);P.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,1])}};
 const cub=(x0,y0,x1,y1,x2,y2,x3,y3)=>{for(let i=0;i<=14;i++){const t=i/14,u=1-t;P.push([u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3,1])}};
 if(rTL)arc(R,R,Math.PI,1.5*Math.PI,f(R),f(R));else if(cTL)cub(0,ca,K,ca,ca,K,ca,0);
 for(let x=rTL?R:cTL?ca:0;x<=(rTR?32-R:cTR?32-ca:32);x+=1)P.push([x,N?A:f(x),!N]);
 if(rTR)arc(32-R,R,1.5*Math.PI,2*Math.PI,f(32-R),f(R));else if(cTR)cub(32-ca,0,32-ca,K,32-K,ca,32,ca);
 for(let y=rTR?R:cTR?ca:0;y<=(rBR?32-R:cBR?32-ca:32);y+=1)P.push([E?Z:32-f(y),y,!E]);
 if(rBR)arc(32-R,32-R,0,.5*Math.PI,f(32-R),f(32-R));else if(cBR)cub(32,32-ca,32-K,32-ca,32-ca,32-K,32-ca,32);
 for(let x=rBR?32-R:cBR?32-ca:32;x>=(rBL?R:cBL?ca:0);x-=1)P.push([x,S_?Z:32-f(x),!S_]);
 if(rBL)arc(R,32-R,.5*Math.PI,Math.PI,f(R),f(32-R));else if(cBL)cub(ca,32,ca,32-K,K,32-ca,0,32-ca);
 for(let y=rBL?32-R:cBL?32-ca:32;y>=(rTL?R:cTL?ca:0);y-=1)P.push([W?A:f(y),y,!W]);
 return P}
function eTrace(g,P){g.beginPath();g.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)g.lineTo(P[i][0],P[i][1]);g.closePath()}
function eRuns(P){const n=P.length;let st=P.findIndex(p=>!p[2]);if(st<0)return[{pts:P,closed:1}];const out=[];let cur=null;
 for(let k=1;k<=n;k++){const p=P[(st+k)%n];if(p[2]){if(!cur){cur=[];out.push({pts:cur})}cur.push(p)}else cur=null}return out}
function eStrokeRuns(g,runs){g.beginPath();for(const r of runs){const p=r.pts;g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);if(r.closed)g.closePath()}g.stroke()}
function eEdgePts(runs,step,fn){for(const r of runs){const p=r.pts;for(let i=1;i<p.length-1;i+=step){const a=p[i-1],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;fn(p[i][0],p[i][1],-(b[1]-a[1])/l,(b[0]-a[0])/l)}}}
function pMask(g,b,v,m,kind,fr){pGround(g,b,v);if(kind=='p')ePath(g,b,v,m);else eLiquid(g,b,v,m,fr||0)}

// ---------- Wege ----------
function ePath0(g,b,v,m){const B=BIO[b],c=B.p,st=B.ps||'dirt',P=eShape(m,11,1),runs=eRuns(P),R0=rng(b.length*53+9),R=rng(v*53+9+b.length);
 const grassy=B.tuft||st=='gravel'||b=='night'||b=='swamp';
 g.lineJoin='round';g.lineCap='round';
 // Kante: leichter Schatten auf dem Boden
 g.save();g.strokeStyle=eRGBA('#10101e',.16);g.lineWidth=4;g.translate(.6,.9);eStrokeRuns(g,runs);g.restore();
 eTrace(g,P);g.fillStyle=c;g.fill();g.save();eTrace(g,P);g.clip();
 if(st=='sand'){const wd='#d2b083';g.fillStyle=sh(wd,-.55);g.fillRect(0,0,32,32);
  for(let r=0;r<6;r++){const y=r*32/6,h=32/6,j=(r*11+5)%32,t=(hsh(r,1,3)-.5)*.16;for(const[x0,x1]of[[j-32,j],[j,j+32]]){rr(g,x0+.4,y+.45,x1-x0-.8,h-.9,.8);g.fillStyle=eLG(g,0,y,0,y+h,[sh(wd,.2+t),sh(wd,t),sh(wd,-.18+t)]);g.fill();
   g.strokeStyle=eRGBA(sh(wd,-.4),.35);g.lineWidth=.35;g.beginPath();g.moveTo(x0+3,y+h*.42);g.quadraticCurveTo((x0+x1)/2,y+h*.3,x1-4,y+h*.5);g.stroke();for(const x of[x0+1.7,x1-1.7]){el(g,x,y+h*.3,.4,.4,'#4a3a2e');el(g,x,y+h*.7,.4,.4,'#4a3a2e')}}}
  for(let i=0;i<10;i++){const x=R()*32,y=R()*32;el(g,x,y,.5,.35,eRGBA('#f2dfa6',.8))}
  g.strokeStyle='#8a6440';g.lineWidth=4;eStrokeRuns(g,runs);g.strokeStyle='#c89a68';g.lineWidth=1.8;eStrokeRuns(g,runs)}
 else if(st=='dirt'||st=='gravel'||st=='mud'||st=='snow'){
  for(let i=0;i<6;i++){const x=R0()*32,y=R0()*32,rx=4+R0()*6,cc=sh(c,(R0()-.5)*.14),sd=(R0()*1e4)|0;eWrap((dx,dy)=>{eBlob(g,x+dx,y+dy,rx,rx*.6,9,rng(sd),.5);g.fillStyle=eRGBA(cc,.4);g.fill()})}
  if(st=='dirt'||st=='gravel'||st=='mud'){const hz=(m&2)&&(m&8),vt=(m&1)&&(m&4)&&!hz;if(hz||vt)for(const o of[10,22]){for(const[lw,cc,d]of[[2.4,eRGBA(sh(c,-.22),.3),0],[.7,eRGBA(sh(c,.25),.35),1.5]]){g.strokeStyle=cc;g.lineWidth=lw;g.beginPath();for(let t=-1;t<=33;t++){const q=o+d+.6*Math.sin(t*E_TAU/32+o);hz?(t<0?g.moveTo(t,q):g.lineTo(t,q)):(t<0?g.moveTo(q,t):g.lineTo(q,t))}g.stroke()}}
   if(v&1&&st=='dirt')for(let i=0;i<2;i++){const x=9+i*12+R()*3,y=9+R()*13;el(g,x+.4,y+.6,3.6,2.6,'rgba(40,30,20,.22)');eBlob(g,x,y,3.4,2.5,7,R,.25);g.fillStyle=eLG(g,x-3,y-3,x+3,y+3,['#d8d2c4','#a8a090']);g.fill()}}
  if(st=='snow'){for(let i=0;i<8;i++){const x=R0()*32,y=R0()*32;eWrap((dx,dy)=>el(g,x+dx,y+dy,1.6,1,eRGBA('#8aa8d0',.35)))}
   if(v&1){const x=11+R()*8,y=10+R()*10;for(const[ox,oy]of[[0,0],[3,-4.5]]){el(g,x+ox,y+oy,1,1.5,eRGBA('#7e9cc8',.3));el(g,x+ox,y+oy+2.2,.75,.75,eRGBA('#7e9cc8',.28))}}}
  if(st=='mud'){for(let i=0;i<2;i++){const x=7+R()*18,y=7+R()*18;eBlob(g,x,y,3.4,2,8,R,.3);g.fillStyle='#4a4232';g.fill();el(g,x-1,y-.6,1.5,.4,'rgba(200,220,210,.45)')}
   for(let i=0;i<2;i++){const x=6+R()*20,y=6+R()*20;el(g,x+.5,y+.8,3,1.6,'rgba(20,16,10,.3)');el(g,x,y,2.8,1.8,'#8a8270');el(g,x-.6,y-.6,1.4,.7,'#a8a090')}}
  const pc=st=='snow'?['#b8c8dc','#d8e4f2']:st=='mud'?['#5a4a36','#7a6a52']:[sh(c,-.28),sh(c,.2)],np=st=='gravel'?14:st=='snow'?2:7;
  for(let i=0;i<np;i++){const x=2.5+R()*27,y=2.5+R()*27,s=.6+R()*(st=='gravel'?1.1:1);el(g,x+.3,y+.45,s,s*.7,eRGBA('#000000',.18));el(g,x,y,s,s*.72,pc[i%2]);el(g,x-s*.3,y-s*.3,s*.4,s*.25,eRGBA('#ffffff',.35))}
  if(st!='snow'){g.strokeStyle=eRGBA(sh(c,-.2),.25);g.lineWidth=.7;for(let i=0;i<3;i++){const x=4+R()*22,y=4+R()*22;g.beginPath();g.moveTo(x,y);g.lineTo(x+3+R()*3,y+(R()-.5)*2);g.stroke()}}}
 else if(st=='cobble'){g.fillStyle=sh(c,-.42);g.fillRect(0,0,32,32);eCells(g,4,15,.45,(p,i,k)=>{const q=eInset(p,.75);eRound(g,q,2);g.fillStyle=eLG(g,q[0],q[1],q[4],q[5],[sh(c,.14+(hsh(i,k,2)-.5)*.12),sh(c,-.12+(hsh(i,k,2)-.5)*.12)]);g.fill();eRound(g,eInset(p,1.6),1.4);g.strokeStyle=eRGBA('#ffffff',.12);g.lineWidth=.5;g.stroke()});
  
  for(let i=0;i<4;i++){const x=3+R()*26,y=3+R()*26;el(g,x,y,.9,.5,eRGBA('#5a8a6a',.5))}}
 else if(st=='flag'){g.fillStyle=sh(c,-.4);g.fillRect(0,0,32,32);eCells(g,2,b.length*7+3,.5,(p,i,k)=>{const q=eInset(p,.8);eRound(g,q,2.5);const t=(hsh(i,k,4)-.5)*.14;g.fillStyle=eLG(g,q[0],q[1],q[4],q[5],[sh(c,.12+t),sh(c,-.1+t)]);g.fill();g.save();g.clip();g.strokeStyle=eRGBA('#ffffff',.22);g.lineWidth=1;eRound(g,q,2.5);g.translate(.7,.7);g.stroke();g.restore()});
  
  for(let i=0;i<8;i++)el(g,2+R()*28,2+R()*28,.4,.35,eRGBA(sh(c,-.4),.5));
  if(b=='volcano'){g.strokeStyle='rgba(255,120,40,.35)';g.lineWidth=.6;g.beginPath();g.moveTo(8+v*6,10);g.lineTo(11+v*6,14);g.lineTo(10+v*6,18);g.stroke()}
  if(b=='cave'&&v){el(g,22,9,2.5,2.5,'rgba(160,140,255,.15)');el(g,22,9,.6,.6,'#d8ccff')}}
 else if(st=='marble'){g.fillStyle='#d8b860';g.fillRect(0,0,32,32);eCells(g,2,5,0,(p,i,k)=>{const q=eInset(p,.5);g.beginPath();g.rect(q[0],q[1],q[2]-q[0],q[7]-q[1]);g.fillStyle=(i+k)%2?sh(c,.08):sh(c,-.03);g.fill()});
  
  eWrap((dx,dy)=>{g.strokeStyle='rgba(190,170,140,.28)';g.lineWidth=.5;g.beginPath();g.moveTo(2+dx,5+dy);g.quadraticCurveTo(9+dx,9+dy,8+dx,14+dy);g.moveTo(19+dx,20+dy);g.quadraticCurveTo(26+dx,22+dy,30+dx,29+dy);g.stroke()});
  for(let x=0;x<=32;x+=16)for(let y=0;y<=32;y+=16){g.save();g.translate(x,y);g.rotate(.785);g.fillStyle='#e8c860';g.fillRect(-1.5,-1.5,3,3);g.restore()}
  g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(0,12);g.lineTo(12,0);g.lineTo(18,0);g.lineTo(0,18);g.fill()}
 // Innenrand (Weg leicht vertieft)
 g.strokeStyle=eRGBA(sh(c,-.35),.35);g.lineWidth=4.5;eStrokeRuns(g,runs);g.strokeStyle=eRGBA(sh(c,-.45),.4);g.lineWidth=1.6;eStrokeRuns(g,runs);g.restore();
 // Randdeko
 const gc=B.g;eEdgePts(runs,2,(x,y,nx,ny)=>{if(x<2||x>30||y<2||y>30)return;const h=hsh(Math.round(x*3),Math.round(y*3),b.length);
  if(grassy){if(h<.62){const L=2+h*3.4,ax=-ny,ay=nx,lean=(h-.3)*2.2,ex=x+nx*L+ax*lean,ey=y+ny*L+ay*lean;g.fillStyle=sh(gc,h<.3?.14:-.1);g.beginPath();g.moveTo(x-nx*1.2-ax*1.1,y-ny*1.2-ay*1.1);g.quadraticCurveTo(x+nx*L*.5,y+ny*L*.5,ex,ey);g.lineTo(x-nx*1.2+ax*1.1,y-ny*1.2+ay*1.1);g.fill()}}
  else if(st=='snow'){if(h<.5){el(g,x-nx*.4,y-ny*.4+.5,1.8+h*2,1.1+h,eRGBA('#9ab4d8',.35));el(g,x-nx*.4,y-ny*.4,1.6+h*2,1+h,'#ffffff')}}
  else if(st=='marble'){}
  else if(h<.34&&st!='sand'){const s=.7+h*2.2;el(g,x+.3,y+.5,s,s*.7,eRGBA('#000000',.2));el(g,x,y,s,s*.72,st=='flag'?sh(c,-.15):sh(gc,-.2));el(g,x-s*.3,y-s*.3,s*.4,s*.25,eRGBA('#ffffff',.3))}});
 if(st=='marble'){g.strokeStyle='#d6b052';g.lineWidth=1.4;g.save();eTrace(g,P);g.clip();eStrokeRuns(g,runs);g.restore();g.strokeStyle='rgba(255,246,210,.9)';g.lineWidth=.5;g.save();g.translate(-.5,-.5);eTrace(g,P);g.clip();eStrokeRuns(g,runs);g.restore()}
 g.lineCap='butt'}

// ---------- Wasser / Sumpf / Lava ----------
function eLiquid0(g,b,v,m,fr){const B=BIO[b],lq=B.lq,P=eShape(m,13,1),runs=eRuns(P),R0=rng(b.length*71+3),lava=B.lava;
 g.lineJoin='round';g.lineCap='round';
 // Ufer
 const bank=lava?'#24140f':b=='snow'?'#c8daf0':b=='sky'?'#ffffff':b=='beach'||b=='desert'?sh(B.g,-.28):sh(B.g,-.42);
 g.strokeStyle=eRGBA(bank,lava?.9:.55);g.lineWidth=lava?7:6.5;eStrokeRuns(g,runs);
 g.strokeStyle=eRGBA(lava?'#3a2018':sh(bank,-.2),lava?1:.5);g.lineWidth=3.5;eStrokeRuns(g,runs);
 if(lava){g.strokeStyle='rgba(255,120,30,.25)';g.lineWidth=11;eStrokeRuns(g,runs)}
 const deep=lava?'#e4500c':b=='swamp'?sh(lq,-.12):sh(lq,-.1),shallow=lava?'#ffb028':sh(lq,b=='sky'?.3:.24);
 eTrace(g,P);g.fillStyle=deep;g.fill();g.save();eTrace(g,P);g.clip();
 if(lava){ // Kruste + Gluehen
  for(let k=0;k<4;k++){const y0=k*8+R0()*4,ph=R0()*6,amp=1.5+R0()*1.5;for(const[lw,cc]of[[3,'rgba(255,214,90,.35)'],[1,'rgba(255,240,170,.75)']]){g.strokeStyle=cc;g.lineWidth=lw;eWrap((dx,dy)=>{g.beginPath();for(let x=-2;x<=34;x++){const y=y0+amp*Math.sin((x+fr*2)*E_TAU/32+ph)+.8*Math.sin(x*E_TAU/16+ph*2);x<-1?g.moveTo(x+dx,y+dy):g.lineTo(x+dx,y+dy)}g.stroke()})}}
  for(let i=0;i<3;i++){const x=R0()*32,y=R0()*32,rx=2.4+R0()*2.6,ry=1.6+R0()*1.4,sd=(R0()*1e4)|0;eWrap((dx,dy)=>{const X=x+dx+fr*.4;eBlob(g,X+.5,y+dy+.7,rx,ry,8,rng(sd),.4);g.fillStyle='rgba(120,20,0,.45)';g.fill();eBlob(g,X,y+dy,rx,ry,8,rng(sd),.4);g.fillStyle=eLG(g,X-rx,y+dy-ry,X+rx,y+dy+ry,['#7a3a22','#3a160c']);g.fill();g.strokeStyle='rgba(255,150,60,.55)';g.lineWidth=.35;g.beginPath();g.moveTo(X-rx*.6,y+dy+ry*.1);g.lineTo(X+rx*.2,y+dy-ry*.4);g.stroke()})}
  for(let i=0;i<3;i++){const RV=rng(i*31+7),pts=[];let x=RV()*32,y=RV()*32;for(let k=0;k<6;k++){pts.push([x,y]);x+=3+RV()*4;y+=(RV()-.5)*7}eWrap((dx,dy)=>{for(const[lw,cc]of[[3.2,'rgba(255,240,150,'+(.18+fr*.08)+')'],[1,'#fff6c0']]){g.strokeStyle=cc;g.lineWidth=lw;g.beginPath();pts.forEach((p,k)=>k?g.lineTo(p[0]+dx,p[1]+dy):g.moveTo(p[0]+dx,p[1]+dy));g.stroke()}})}
  for(let i=0;i<3;i++){const x=R0()*32,y=R0()*32,rx=6+R0()*4;eWrap((dx,dy)=>el(g,x+dx,y+dy,rx,rx*.5,'rgba(255,230,90,'+(.14+fr*.06)+')'))}
  for(let i=0;i<5;i++){const x=R0()*32,y=R0()*32,s=1+R0()*1.6,ph=(i+fr)%3;eWrap((dx,dy)=>{el(g,x+dx,y+dy,s*2.4,s*2,'rgba(255,240,140,.25)');if(ph<2){el(g,x+dx,y+dy,s*(ph?1:.6),s*(ph?1:.6),'#ffe680');el(g,x+dx-s*.3,y+dy-s*.3,s*.3,s*.3,'#fffbe0')}})}
  g.strokeStyle='#ffd24a';g.globalAlpha=.55+fr*.15;g.lineWidth=5;eStrokeRuns(g,runs);g.globalAlpha=1;g.strokeStyle='#fff0a0';g.lineWidth=1.6;eStrokeRuns(g,runs)}
 else{
  g.strokeStyle=eRGBA(shallow,.42);g.lineWidth=15;eStrokeRuns(g,runs);g.strokeStyle=eRGBA(sh(shallow,.08),.45);g.lineWidth=7;eStrokeRuns(g,runs);
  // weiche Tiefenwolken
  for(let i=0;i<4;i++){const x=R0()*32,y=R0()*32,rx=5+R0()*5;eWrap((dx,dy)=>el(g,x+dx,y+dy,rx,rx*.5,eRGBA(sh(deep,-.12),.3)))}
  if(b=='swamp'){for(let i=0;i<3;i++){const x=R0()*32,y=R0()*32,s=2.4+R0()*1.4,a=R0()*6;eWrap((dx,dy)=>{el(g,x+dx+.6,y+dy+.8,s,s*.75,'rgba(10,30,20,.35)');g.fillStyle='#5f9a4c';g.beginPath();g.ellipse(x+dx,y+dy,s,s*.75,0,a+.35,a+E_TAU-.05);g.lineTo(x+dx,y+dy);g.fill();el(g,x+dx-s*.3,y+dy-s*.25,s*.4,s*.25,'rgba(200,240,170,.35)');if(i==0){el(g,x+dx+s*.2,y+dy-s*.1,1,1,'#f0a8d0');el(g,x+dx+s*.2,y+dy-s*.1,.45,.45,'#fff0a0')}})}
   for(let i=0;i<14;i++){const x=R0()*32,y=R0()*32;eWrap((dx,dy)=>el(g,x+dx,y+dy,.55,.45,'#7ab050'))}}
  if(b=='snow'){for(let i=0;i<3;i++){const x=R0()*32,y=R0()*32,s=2.6+R0()*2.4;eWrap((dx,dy)=>{eBlob(g,x+dx+.5,y+dy+.8,s,s*.7,6,rng(i+9),.35);g.fillStyle='rgba(60,110,160,.3)';g.fill();eBlob(g,x+dx,y+dy,s,s*.7,6,rng(i+9),.35);g.fillStyle=eLG(g,x+dx-s,y+dy-s,x+dx+s,y+dy+s,['#ffffff','#d4ecfa']);g.fill()})}
   g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=.5;eWrap((dx,dy)=>{g.beginPath();g.moveTo(4+dx,26+dy);g.lineTo(10+dx,22+dy);g.lineTo(13+dx,24+dy);g.moveTo(20+dx,8+dy);g.lineTo(26+dx,12+dy);g.stroke()})}
  if(b=='cave'||b=='night'){for(let i=0;i<6;i++){const x=R0()*32,y=R0()*32,on=(i+fr)%3!=0;eWrap((dx,dy)=>{if(on){el(g,x+dx,y+dy,1.8,1.8,b=='cave'?'rgba(160,150,255,.2)':'rgba(255,250,200,.18)');el(g,x+dx,y+dy,.5,.5,b=='cave'?'#c8c0ff':'#fffbe0')}})}}
  if(b=='sky'){for(let i=0;i<3;i++){const x=R0()*32,y=R0()*32;eWrap((dx,dy)=>{const X=x+dx+fr*1.5;el(g,X,y+dy,5,1.8,'rgba(255,255,255,.55)');el(g,X+2,y+dy-.8,3,1.4,'rgba(255,255,255,.6)')})}}
  // Wellenglanz
  const RW=rng(b.length*17+5);for(let i=0;i<5;i++){const x=RW()*32,y=RW()*32,L=2.5+RW()*2.5,ph=((i+fr)%3);eWrap((dx,dy)=>{const X=x+dx+ph*1.2;g.strokeStyle=eRGBA('#ffffff',ph==1?.75:.4);g.lineWidth=.9;g.beginPath();g.moveTo(X-L,y+dy);g.quadraticCurveTo(X-L*.5,y+dy-1.1,X,y+dy);g.quadraticCurveTo(X+L*.5,y+dy+1.1,X+L,y+dy);g.stroke()})}
  for(let i=0;i<4;i++){const x=RW()*32,y=RW()*32;if((i+fr)%2)eWrap((dx,dy)=>eSpark(g,x+dx,y+dy,1.2,'rgba(255,255,255,.85)'))}
  // Lichtnetz (Kaustik), wandert mit der Phase
  if(b!='swamp'){g.strokeStyle='rgba(255,255,255,.09)';g.lineWidth=.6;eWrap((dx,dy)=>{g.beginPath();for(let k=0;k<4;k++){const y0=k*8+fr*1.3;for(let x=-1;x<=33;x+=1){const y=y0+1.4*Math.sin((x+fr*3)*E_TAU/16+k)+dy;x<0?g.moveTo(x+dx,y):g.lineTo(x+dx,y)}}g.stroke()})}
  if(v&1&&(b=='meadow'||b=='forest'||b=='mountain'||b=='night')){const RL=rng(m*7+3);for(let i=0;i<1;i++){const x=9+RL()*14,y=9+RL()*14,s=2.6+RL(),a=RL()*6;el(g,x+.6,y+.8,s,s*.75,'rgba(10,30,50,.3)');g.fillStyle=b=='night'?'#3a7a6a':'#4f9a46';g.beginPath();g.ellipse(x,y,s,s*.75,0,a+.35,a+E_TAU-.05);g.lineTo(x,y);g.fill();el(g,x-s*.3,y-s*.25,s*.4,s*.25,'rgba(220,250,190,.4)');if(i==0){for(let k=0;k<6;k++)leaf(g,x+.6,y-.2,1.1,k*1.05,b=='night'?'#c8b0ff':'#ffc8dc');el(g,x+.6,y-.4,.5,.5,'#ffe070')}}}
  // Schaum an der Uferlinie
  if(b!='swamp'){g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=5;eStrokeRuns(g,runs)}
  g.setLineDash([3.5,2.5]);g.lineDashOffset=fr*2;g.strokeStyle=b=='swamp'?'rgba(200,220,170,.5)':'rgba(255,255,255,.8)';g.lineWidth=1.3;g.save();g.translate(0,0);eStrokeRuns(g,runs);g.restore();g.setLineDash([])}
 g.restore();
 // Schilf am Ufer
 if(b=='meadow'||b=='forest'||b=='swamp'||b=='mountain'){eEdgePts(runs,3,(x,y,nx,ny)=>{const h=hsh(Math.round(x*2),Math.round(y*2),m+b.length);if(h>.16||x<5||x>27||y<13||y>28)return;const bx=x-nx*2.6,by=y-ny*2.6;
   for(let k=0;k<4;k++){const lx=bx+(k-1.5)*1.2,H=6+((k*5+h*40)%5);g.strokeStyle=sh(B.en,k%2?-.15:.05);g.lineWidth=.8;g.beginPath();g.moveTo(lx,by);g.quadraticCurveTo(lx,by-H*.6,lx+(k-1.5)*.8,by-H);g.stroke()}
   if(b!='mountain'){rr(g,bx-.7,by-8.5,1.4,3.4,.7);g.fillStyle='#8a5028';g.fill()}})}
 // Ufer-Glanzkante
 g.strokeStyle=lava?'rgba(120,70,50,.6)':eRGBA(sh(B.g,.15),b=='snow'||b=='sky'?.9:.35);g.lineWidth=.8;g.save();g.translate(-.6,-.8);eStrokeRuns(g,runs);g.restore();
 g.lineCap='butt'}

// ---------- Hohes Gras ----------
function pGrass0(g,b,fr,v){const B=BIO[b],st=B.gs||'blade',R=rng(v*91+17+b.length*7),sw=fr?1.4:-1,c=st=='ember'?'#6e4030':B.en;g.lineCap='round';g.lineJoin='round';
 // Bueschel ueber die ganze Kachel verstreut (keine Reihen), nach Tiefe sortiert
 const n=st=='fern'?5:st=='crystal'?6:9,cl=[];for(let i=0;i<n;i++)cl.push([1.5+(i+R()*.9)*(29/n),11+R()*20.5]);
 for(let i=cl.length-1;i>0;i--){const j=R()*(i+1)|0;const t=cl[i][0];cl[i][0]=cl[j][0];cl[j][0]=t}cl.sort((a,b)=>a[1]-b[1]);
 const tipC=(x,lean)=>Math.max(.8-x,Math.min(31.2-x,lean));
 const shade=by=>-.2+(by-11)/20.5*.24;
 let blade=(x,y,h,lean,w,col)=>{eBlade(g,x,y,h,lean,w,col);eBlade(g,x-w*.2,y-h*.12,h*.8,lean*.84,w*.32,eRGBA(sh(col,.32),.55))};
 if(st=='frost')blade=(x,y,h,lean,w,col)=>{eBlade(g,x,y,h,lean,w,col);eBlade(g,x,y-h*.1,h*.75,lean*.8,w*.3,'rgba(255,255,255,.5)');el(g,x+lean,y-h+.6,1.2,.9,'#ffffff')};
 if(st=='ember')blade=(x,y,h,lean,w,col)=>{eBlade(g,x,y,h,lean,w,col);if(R()<.45){el(g,x+lean,y-h+1,1.9,1.9,'rgba(255,140,40,.28)');eBlade(g,x+lean*.8,y-h*.8,h*.22,lean*.22,w*.45,'#ffa040')}};
 if(st=='star')blade=(x,y,h,lean,w,col)=>{eBlade(g,x,y,h,lean,w,col);eBlade(g,x,y,h*.72,lean*.72,w*.3,'rgba(255,255,255,.55)')};
 const clumpBlades=(cx,by,k,hmin,hmax,wid)=>{for(let j=0;j<k;j++){const t=j/(k-1)-.5,x=Math.max(1,Math.min(31,cx+t*wid+(R()-.5))),h=(hmin+R()*(hmax-hmin))*(1-Math.abs(t)*.4),lean=tipC(x,t*wid*.9+sw*h/12+(R()-.5)*2.2);
   blade(x,by,h,lean,.95+R()*.45,sh(c,shade(by)+(R()-.5)*.16))}};
 if(st=='fern'){for(const[cx,by]of cl){const cc=sh(c,shade(by)+.04);for(let k=0;k<4;k++){const a=(k-1.5)*.5+sw*.05+(R()-.5)*.2,L=10+R()*5;g.save();g.translate(cx,by);g.rotate(a);
   g.strokeStyle=sh(cc,-.35);g.lineWidth=.7;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(L*.15,-L*.6,L*.3,-L);g.stroke();
   for(let q=1;q<9;q++){const t=q/9,px=L*.3*t*t,py=-L*t,s=(1-t)*2.6+.7;leaf(g,px,py,s*.6,-1.25,sh(cc,.06));leaf(g,px,py,s*.6,1.25,sh(cc,-.1))}g.restore()}}
  if(v)for(let i=0;i<2;i++){const x=6+R()*20,y=14+R()*10;el(g,x,y,.9,.9,'#e8f0a0')}}
 else if(st=='reed'){for(const[cx,by]of cl)clumpBlades(cx,by,5,11,19,6);
  for(let i=0;i<2+v;i++){const x=5+R()*22,by=18+R()*13,h=17+R()*7,tx=x+sw*1.2;g.strokeStyle='#557a36';g.lineWidth=.9;g.beginPath();g.moveTo(x,by);g.quadraticCurveTo(x,by-h*.6,tx,by-h);g.stroke();rr(g,tx-1.3,by-h-.5,2.6,6,1.3);g.fillStyle=eLG(g,tx-1.3,0,tx+1.3,0,['#b0703c','#68381a']);g.fill();g.strokeStyle='#8a7a4a';g.lineWidth=.5;g.beginPath();g.moveTo(tx,by-h-.5);g.lineTo(tx,by-h-3);g.stroke()}}
 else if(st=='dune'||st=='dry'){const cc=st=='dry'?'#c8a456':'#a8b85a';for(const[cx,by]of cl){const k=6;for(let j=0;j<k;j++){const t=j/(k-1)-.5,x=cx+t*6,h=(11+R()*9)*(1-Math.abs(t)*.35),lean=tipC(x,t*8+sw*h/11+(R()-.5)*3);g.strokeStyle=sh(cc,shade(by)+(R()-.5)*.2);g.lineWidth=.8+R()*.4;g.beginPath();g.moveTo(x,by);g.quadraticCurveTo(x+lean*.15,by-h*.6,x+lean,by-h);g.stroke()}}
  for(let i=0;i<3;i++){const x=4+R()*24,by=16+R()*15,h=15+R()*6,tx=x+sw+tipC(x,0);g.strokeStyle=sh(cc,-.15);g.lineWidth=.6;g.beginPath();g.moveTo(x,by);g.lineTo(tx,by-h);g.stroke();for(let k=0;k<4;k++){el(g,tx-.9,by-h+k*1.4+.8,.6,1,st=='dry'?'#e8c878':'#e0d898',null,-.5);el(g,tx+.9,by-h+k*1.4+1.4,.6,1,st=='dry'?'#d8b868':'#d0c888',null,.5)}el(g,tx,by-h,.6,1.1,'#f0d890')}}
 else if(st=='crystal'){for(const[cx,by]of cl){for(let k=0;k<3;k++)crystal(g,cx+(k-1)*2.6,by,2+R()*2.4,(k-1)*.35+sw*.03,k%2?'#8a80d8':'#a8d8f0')}}
 else{for(const[cx,by]of cl)clumpBlades(cx,by,6,10,19,7);
  if(st=='glow')for(let i=0;i<4;i++){const x=3+R()*26,y=8+R()*18,cc=i%2?'#8af0ff':'#c8ff8a';el(g,x+sw*.4,y,2.3,2.3,eRGBA(cc,.22));el(g,x+sw*.4,y,.65,.65,cc)}
  if(st=='star')for(let i=0;i<3;i++){const x=4+R()*24,y=6+R()*16;el(g,x,y,2.2,2.2,'rgba(255,240,180,.25)');eSpark(g,x+sw*.3,y,1.4,'#fff6c8')}
  if(st=='frost')for(let i=0;i<4;i++)eSpark(g,3+R()*26,10+R()*18,.9,'#ffffff');
  if(st=='blade'&&b=='meadow'||st=='alpine'){const nf=st=='alpine'?3:1+v;for(let i=0;i<nf;i++){const x=4+R()*24,y=7+R()*12,cc=st=='alpine'?['#b080e8','#7aa0f0','#ffffff'][i%3]:['#ffffff','#ffe070','#ffb0d0'][i%3];g.strokeStyle='#3a7a34';g.lineWidth=.55;g.beginPath();g.moveTo(x,y);g.lineTo(x-sw*.3,y+9);g.stroke();for(let k=0;k<5;k++)el(g,x+sw*.3+Math.cos(k*1.257)*1,y+Math.sin(k*1.257)*1,.75,.75,cc);el(g,x+sw*.3,y,.5,.5,'#f0b030')}}
  if(st=='blade'&&(b=='meadow'||b=='forest')){const x=6+R()*20,by=20+R()*10,h=18+R()*3,tx=x+sw;g.strokeStyle=sh(c,.1);g.lineWidth=.6;g.beginPath();g.moveTo(x,by);g.quadraticCurveTo(x,by-h*.6,tx,by-h);g.stroke();for(let k=0;k<4;k++){el(g,tx-.7,by-h+k*1.3+.8,.5,.9,'#d8d890',null,-.5);el(g,tx+.7,by-h+k*1.3+1.3,.5,.9,'#c8c880',null,.5)}}}
 g.lineCap='butt'}

// ---------- Baeume ----------
function eClump(g,x,y,r,c,R,lt){eBlob(g,x+r*.12,y+r*.2,r,r*.9,11,R,.24);g.fillStyle=eRGBA(sh(c,-.55),.9);g.fill();
 eBlob(g,x,y,r,r*.88,11,R,.22);const q=g.createRadialGradient(x-r*.45,y-r*.5,r*.08,x,y,r*1.15);q.addColorStop(0,sh(c,.3+lt));q.addColorStop(.5,sh(c,lt*.6));q.addColorStop(1,sh(c,-.3+lt*.3));g.fillStyle=q;g.fill();
 for(let i=0;i<6;i++){const a=-2.5+R()*1.7,d=r*(.3+R()*.5);el(g,x+Math.cos(a)*d,y+Math.sin(a)*d,r*.24,r*.15,eRGBA(sh(c,.45+lt),.5),null,a+1.57)}
 for(let i=0;i<3;i++){const a=.3+R()*1.4,d=r*(.45+R()*.35);el(g,x+Math.cos(a)*d,y+Math.sin(a)*d,r*.2,r*.13,eRGBA(sh(c,-.45),.45),null,a+1.57)}}
function eTrunk(g,x,top,bot,w,c,R){g.fillStyle=eLG(g,x-w*1.6,0,x+w*1.6,0,[sh(c,.25),c,sh(c,-.4)]);g.beginPath();g.moveTo(x-w*.8,top);g.lineTo(x+w*.8,top);g.quadraticCurveTo(x+w*.85,bot-5,x+w*1.9,bot);g.quadraticCurveTo(x+w*.6,bot-1.5,x+.4,bot-.4);g.quadraticCurveTo(x-w*.6,bot-1.5,x-w*1.9,bot);g.quadraticCurveTo(x-w*.85,bot-5,x-w*.8,top);g.closePath();g.fill();
 g.strokeStyle=eRGBA(sh(c,-.55),.55);g.lineWidth=.6;g.lineCap='round';for(let i=0;i<4;i++){const xx=x-w*.6+i*w*.4+R()*.6;g.beginPath();g.moveTo(xx,top+2+R()*4);g.quadraticCurveTo(xx+(R()-.5)*1.5,(top+bot)/2,xx+(R()-.5),bot-3-R()*3);g.stroke()}
 g.strokeStyle=eRGBA(sh(c,.35),.4);g.beginPath();g.moveTo(x-w*.55,top+3);g.lineTo(x-w*.6,bot-4);g.stroke()}
function eFacetRock(g,cx,cy,rx,ry,c,R,n){const P=[];for(let i=0;i<n;i++){const a=i/n*E_TAU+R()*.3,q=.78+R()*.3;P.push([cx+Math.cos(a)*rx*q,cy+Math.sin(a)*ry*q*(Math.sin(a)<0?1.25:.75)])}
 const A=[cx-rx*.18,cy-ry*.35];g.lineJoin='round';
 for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n],ex=q[0]-p[0],ey=q[1]-p[1],l=Math.hypot(ex,ey)||1,nx=ey/l,ny=-ex/l,L=-(nx*-.6+ny*-.8);const br=Math.max(-.45,Math.min(.35,-L*.5+.02));poly(g,[A[0],A[1],p[0],p[1],q[0],q[1]],sh(c,br))}
 const pp=[];P.forEach(p=>pp.push(p[0],p[1]));poly(g,pp,null,sh(c,-.6));
 g.strokeStyle=eRGBA(sh(c,.45),.5);g.lineWidth=.7;g.beginPath();for(let i=0;i<n;i++){const p=P[i];if(p[1]<cy){g.moveTo(A[0],A[1]);g.lineTo(p[0],p[1])}}g.stroke();return P}
function pTree0(g,b,v){const B=BIO[b],st=B.tr[v%B.tr.length],R=rng(v*37+b.length*13+1),lf=sh(B.lf,(R()-.5)*.14);g.lineJoin='round';g.lineCap='round';
 if(st!='palm'&&st!='cactus'&&st!='pillar')eShadow(g,26,59,17,5,.42);
 if(st=='oak'||st=='lamp'||st=='cloud'){
  const tc=st=='cloud'?'#e8e2f0':st=='lamp'?'#3a2e3e':b=='swamp'?'#5a4a3a':'#7a5034';eTrunk(g,24,30,60,3.6,tc,R);
  if(st!='cloud'){g.strokeStyle=sh(tc,-.15);g.lineWidth=2.2;g.beginPath();g.moveTo(24,40);g.quadraticCurveTo(18,36,15,31);g.moveTo(24.5,38);g.quadraticCurveTo(30,34,33,30);g.stroke()}
  const sx=[1,.9,1.06,.95,1,.88][v],sy=[1,1.1,.9,1,1.05,.94][v];let CL=[[11,30,9,-.12],[37,30,9,-.15],[17,33,10,-.08],[31,33,10,-.1],[24,35,9,-.06],[13,21,10,-.02],[35,21,10,-.05],[24,24,13,.02],[18,13,10,.06],[30,13,10,.04],[24,9,8,.1]].map(([x,y,r,l])=>[24+(x-24)*sx,40+(y-40)*sy,r*(sx+sy)/2,l]);
  if(st=='cloud'&&v%3==2)CL=[[24,35,9],[16,29,8.5],[32,29,8.5],[24,24,10],[18,15,8],[30,15,8],[24,7,7]].map(a=>[a[0],a[1],a[2],0]);
  if(st=='cloud'&&v==4)CL=[[12,32,7.5],[12,24,7],[17,18,6],[35,30,8],[35,21,7.5],[30,14,6.5],[24,33,7]].map(a=>[a[0],a[1],a[2],0]);
  let cc=st=='cloud'?'#f2eefa':sh(lf,[0,.07,-.07,.03,-.04,.1][v]);if(st=='oak'&&b=='forest'&&v==5)cc='#86973a';if(st=='oak'&&b=='meadow'&&v==4)cc='#5aa850';
  for(const[x,y,r,l]of CL){if(st=='cloud'){eBlob(g,x+1,y+1.6,r,r*.86,11,R,.18);g.fillStyle='rgba(150,140,200,.55)';g.fill();eBlob(g,x,y,r,r*.86,11,R,.18);const q=g.createRadialGradient(x-r*.4,y-r*.5,1,x,y,r*1.1);q.addColorStop(0,'#ffffff');q.addColorStop(.6,'#f2eefa');q.addColorStop(1,'#cfc6ec');g.fillStyle=q;g.fill()}else eClump(g,x,y+.5,r,cc,R,l)}
  if(st=='oak'){for(let i=0;i<14;i++){const a=R()*E_TAU,d=R()*16;const x=24+Math.cos(a)*d,y=22+Math.sin(a)*d*.9;if(x+y<44)el(g,x,y,1.1,.7,eRGBA(sh(lf,.55),.55),null,R()*3)}
   if(b=='swamp')for(let i=0;i<5;i++){const x=10+i*7+R()*2,y=30+R()*5;g.strokeStyle=eRGBA('#8aa070',.85);g.lineWidth=1.1;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+1,y+6,x-.5,y+10+R()*5);g.stroke()}
   if(b=='meadow'&&v==4)for(let i=0;i<16;i++){const x=10+R()*28,y=8+R()*26;el(g,x,y,1.3,1.1,i%3?'#ffc8dc':'#ffffff');el(g,x,y,.4,.4,'#f0a0b8')}
   if(b=='forest'&&v==5)for(let i=0;i<10;i++){const x=10+R()*28,y=8+R()*26;el(g,x,y,1.4,.9,['#e8a040','#d86a2a','#f0c050'][i%3],null,R()*3)}
   if(v%3==1)for(let i=0;i<4;i++){const x=12+R()*24,y=14+R()*20;el(g,x+.3,y+.4,1.5,1.5,'rgba(0,0,0,.25)');el(g,x,y,1.4,1.4,b=='forest'?'#e85a4a':'#f06a5a');el(g,x-.4,y-.5,.45,.45,'#ffd0c0')}}
  if(st=='lamp'){for(let i=0;i<6;i++){const x=11+((i*7+v*3)%26),y=14+((i*11+v*5)%22);g.strokeStyle='#1a1424';g.lineWidth=.6;g.beginPath();g.moveTo(x,y-4);g.lineTo(x,y-2);g.stroke();el(g,x,y,4.5,4.5,'rgba(255,220,120,.22)');rr(g,x-1.7,y-2.2,3.4,4.6,1.4);g.fillStyle=eLG(g,x-2,0,x+2,0,['#fff8c8','#ffd060','#f09a30']);g.fill();g.fillStyle='#3a2a3a';g.fillRect(x-1.9,y-2.6,3.8,.9);g.fillRect(x-1.2,y+2.2,2.4,.8)}}
  if(st=='cloud'){const fc=v==5?'#ffb0d0':'#ffd450';for(let i=0;i<(v==5?9:5);i++){const x=12+R()*24,y=10+R()*24;el(g,x,y,2.6,2.6,eRGBA(fc,.3));el(g,x,y,1.3,1.3,fc);el(g,x-.4,y-.4,.45,.45,'#fffbe0')}if(v==1)for(let i=0;i<3;i++)eSpark(g,12+R()*24,6+R()*20,1.4,'#ffffff')}}
 else if(st=='pine'){eTrunk(g,24,40,60,3,'#6a4430',R);const ws=[1,.84,1.08,.92,1,.8][v],hs=[1,1.04,.92,1,.96,1.06][v];
  const T=[[46,19,16],[35,15.5,14],[24,12,12],[14,8.5,10]].map(([y,w,h])=>[48-(48-y)*hs,w*ws,h*hs]);
  T.forEach(([y,w,h],k)=>{const top=y-h-(k==3?5:0),zig=[];const n=7;for(let i=0;i<=n;i++){const t=i/n;zig.push(24+w-t*2*w,y+(i%2?-1.5:1.6)-Math.sin(t*3.14)*-1.5)}
   // Schatten des oberen Stockwerks
   const pts=[24,top];zig.forEach((q,i)=>i%2==0?pts.push(q):pts.push(q));
   g.save();g.translate(1.5,2.5);poly(g,pts,eRGBA(sh(lf,-.6),.55));g.restore();
   poly(g,pts,eLG(g,24-w,0,24+w,0,[sh(lf,.18),sh(lf,.02),sh(lf,-.32)]),null);
   poly(g,[24,top,24-w,y+1,24-w*.45,y-1,24-w*.1,y+.5,23,y-3],eRGBA(sh(lf,.35),.45));
   g.strokeStyle=eRGBA(sh(lf,-.45),.7);g.lineWidth=.7;g.beginPath();for(let i=0;i<6;i++){const t=.25+i*.13,s=i%2?1:-1;g.moveTo(24+s*w*t*.3,top+h*t*.9);g.lineTo(24+s*w*t*.9,top+h*t+2)}g.stroke();
   g.strokeStyle=eRGBA(sh(lf,.5),.55);g.lineWidth=.6;g.beginPath();for(let i=0;i<5;i++){const t=.3+i*.14;g.moveTo(24-w*t*.4,top+h*t);g.lineTo(24-w*t*.95,top+h*t+2.5)}g.stroke();
   if(B.snow){g.fillStyle='#ffffff';g.beginPath();g.moveTo(24,top-.5);g.lineTo(24+w*.62,y-h*.38);g.quadraticCurveTo(24+w*.4,y-h*.28,24+w*.25,y-h*.42);g.quadraticCurveTo(24,y-h*.3,24-w*.3,y-h*.36);g.quadraticCurveTo(24-w*.5,y-h*.25,24-w*.7,y-h*.34);g.closePath();g.fill();
    g.fillStyle='rgba(150,180,220,.6)';g.beginPath();g.moveTo(24+w*.62,y-h*.38);g.quadraticCurveTo(24+w*.4,y-h*.28,24+w*.25,y-h*.42);g.quadraticCurveTo(24+w*.4,y-h*.33,24+w*.62,y-h*.38);g.fill();el(g,24-w*.75,y,1.6,.9,'#ffffff');el(g,24+w*.5,y+.5,1.4,.8,'#e8f2ff')}});
  if(v==2&&!B.snow)for(let i=0;i<3;i++){const x=16+R()*16,y=24+R()*20;el(g,x,y,1,1.5,'#8a5a32','#4a2a14')}
  if(b=='night'||b=='mountain'&&v%2)for(let i=0;i<3;i++){const x=16+R()*16,y=18+R()*24;el(g,x,y,.9,.9,b=='night'?'#8af0ff':'#a07050')}}
 else if(st=='palm'){const bx=22+(v%2)*2,lean=v%2?-5:6,tx=24+lean*.6,ty=17;
  eShadow(g,30,59,14,4.5,.38);eShadow(g,tx+8,58,9,3,.18);
  const seg=11;for(let i=seg;i>=0;i--){const t=i/seg,x=bx+(tx-bx)*t+Math.sin(t*3.14)*lean*.35,y=60-(60-ty)*t,w=3.4-t*1.1;el(g,x,y,w+.4,2.2,'#5a3e22');el(g,x-.4,y-.5,w,1.8,eLG(g,x-w,0,x+w,0,['#c8a066','#9a7444','#6a4a2a']))}
  const fronds=[[-2.7,13,1],[-.45,13,1],[-1.6,12,1],[-3.3,11,0],[.25,11,0],[-2.15,14,0],[-1.0,14,0]];
  const frond=(a,L,back)=>{const cc=back?sh(lf,-.25):lf;g.save();g.translate(tx,ty);g.rotate(a);const pts=[];for(let k=0;k<=12;k++){const t=k/12;pts.push([L*1.65*t,-6*t+11*t*t])}
   for(let k=1;k<12;k++){const[x,y]=pts[k],t=k/12,s=(1-t*.6)*5.4;for(const sd of[-1,1]){g.fillStyle=sd<0?sh(cc,.12):sh(cc,-.15);g.beginPath();g.moveTo(x-1,y);g.quadraticCurveTo(x+1.5,y+sd*s*.5,x+2.6,y+sd*s+2.2);g.lineTo(x+1.2,y);g.fill()}}
   g.strokeStyle=sh(cc,-.45);g.lineWidth=1;g.beginPath();g.moveTo(0,0);pts.forEach(p=>g.lineTo(p[0],p[1]));g.stroke();g.restore()};
  fronds.filter(f=>f[2]).forEach(f=>frond(f[0],f[1],1));
  for(const[x,y]of[[tx-2,ty+3],[tx+2.2,ty+3.4],[tx,ty+5.2]]){el(g,x,y,2.4,2.4,'#5a3a1e');el(g,x-.7,y-.8,.9,.7,'#9a7448')}
  fronds.filter(f=>!f[2]).forEach(f=>frond(f[0],f[1],0));el(g,tx,ty-1,2.4,1.8,sh(lf,.1))}
 else if(st=='cactus'){eShadow(g,27,59,12,3.8,.38);const c='#4f9e56';
  const tube=(pts,w)=>{g.lineCap='round';g.lineJoin='round';const tr=()=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])};
   tr();g.strokeStyle=sh(c,-.55);g.lineWidth=w+1.4;g.stroke();tr();g.strokeStyle=sh(c,-.15);g.lineWidth=w;g.stroke();g.save();g.translate(-w*.18,0);tr();g.strokeStyle=c;g.lineWidth=w*.62;g.stroke();g.translate(-w*.12,0);tr();g.strokeStyle=sh(c,.25);g.lineWidth=w*.26;g.stroke();g.restore();
   g.save();g.translate(w*.25,0);tr();g.strokeStyle=eRGBA(sh(c,-.4),.6);g.lineWidth=.5;g.stroke();g.restore()};
  const big=v%2==0;if(big){tube([12,40,12,46,18,46],6);tube([12,40,12,28],6);tube([36,36,36,42,30,42],6);tube([36,36,36,24],6)}else{tube([33,42,33,46,28,46],5.5);tube([33,42,33,32],5.5)}
  tube([24,58,24,big?16:24],10);
  g.fillStyle='rgba(255,250,220,.85)';for(let i=0;i<22;i++){const x=20+R()*8,y=(big?18:26)+R()*38;g.fillRect(x,y,.5,.5)}
  for(let i=0;i<8;i++){const x=10+R()*28,y=26+R()*20;g.fillRect(x,y,.45,.45)}
  const fy=big?12:20;for(let k=0;k<6;k++)leaf(g,24,fy+3,2.3,k*1.05,k%2?'#ff6a9a':'#ff9ac0');el(g,24,fy+2.6,1.2,1.2,'#ffe070');if(big){for(let k=0;k<5;k++)leaf(g,12,27,1.6,k*1.25,'#ffb0d0');el(g,12,26.7,.8,.8,'#ffe070')}}
 else if(st=='dead'){const tc=b=='swamp'?'#4a4034':'#3e302c';eTrunk(g,24,30,60,3.2,tc,R);
  const br=(x,y,a,L,w,d)=>{const ex=x+Math.cos(a)*L,ey=y+Math.sin(a)*L;g.strokeStyle=sh(tc,-.2);g.lineWidth=w+.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+ex)/2+Math.sin(a)*2,(y+ey)/2,ex,ey);g.stroke();g.strokeStyle=sh(tc,.15);g.lineWidth=w*.45;g.beginPath();g.moveTo(x-.4,y);g.quadraticCurveTo((x+ex)/2+Math.sin(a)*2-.4,(y+ey)/2,ex-.4,ey);g.stroke();
   if(d>0){br(ex,ey,a-.45-R()*.3,L*.68,w*.62,d-1);br(ex,ey,a+.35+R()*.3,L*.62,w*.6,d-1)}else if(b=='volcano'){el(g,ex,ey,1.6,1.6,'rgba(255,120,40,.35)');el(g,ex,ey,.6,.6,'#ffb040')}};
  br(24,34,-1.57,12,4,2);br(24,40,-2.45,10,2.8,1);br(24,38,-.65,11,2.8,1);
  if(b=='swamp')for(let i=0;i<6;i++){const x=12+i*5+R()*2,y=16+R()*12;g.strokeStyle=eRGBA('#7a9a62',.8);g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+1.2,y+5,x-.4,y+8+R()*6);g.stroke()}
  if(b=='volcano'){g.strokeStyle='rgba(255,110,30,.6)';g.lineWidth=.7;g.beginPath();g.moveTo(23,46);g.lineTo(24.5,50);g.lineTo(23.5,55);g.stroke()}
  if(b=='swamp'){el(g,26,50,2.4,1.6,'#c8d8a0');el(g,26,49.6,2,1.1,'#e8f0c8')}}
 else if(st=='pillar'&&v>=3){eShadow(g,26,59,17,4.5,.32);const c='#f4f0fa';
  rr(g,10,52,26,8,1.5);g.fillStyle=eLG(g,10,0,36,0,['#ffffff','#e2dcf0','#b8b0d0']);g.fill();g.strokeStyle='#9a92b8';g.lineWidth=.8;g.stroke();rr(g,12,49,22,4,1.2);g.fillStyle='#e8c862';g.fill();g.strokeStyle='#a8842e';g.stroke();
  g.fillStyle=eLG(g,15,0,31,0,['#ffffff','#f0ecf8',c,'#cfc8e2','#a8a0c4']);g.beginPath();g.moveTo(15,49);g.lineTo(15,26);g.lineTo(18,22);g.lineTo(21,27);g.lineTo(25,20);g.lineTo(28,25);g.lineTo(31,23);g.lineTo(31,49);g.closePath();g.fill();g.strokeStyle='#9a92b8';g.stroke();
  for(let i=0;i<4;i++){const x=16.6+i*3.9;g.fillStyle='rgba(150,140,190,.3)';g.fillRect(x,28,1.8,20)}
  g.save();g.translate(39,52);g.rotate(1.2);rr(g,-4,-8,8,16,1);g.fillStyle=eLG(g,-4,0,4,0,['#ffffff','#c8c0dc']);g.fill();g.strokeStyle='#9a92b8';g.stroke();g.restore();eStoneBlock(g,3,59,8,5,'#e8e4f4',R);
  g.strokeStyle='#5aa060';g.lineWidth=1;g.beginPath();g.moveTo(16,48);g.bezierCurveTo(26,44,16,36,28,30);g.stroke();for(let k=0;k<6;k++)leaf(g,17+((k*5)%12),47-k*3.4,1.8,k%2?1:-1,'#6ab86a');for(let k=0;k<4;k++){el(g,19+k*3,48,1,1,'#ffd860')}}
 else if(st=='pillar'){eShadow(g,27,59,13,4,.32);const c='#f4f0fa';
  rr(g,12,52,24,8,1.5);g.fillStyle=eLG(g,12,0,36,0,['#ffffff','#e2dcf0','#b8b0d0']);g.fill();g.strokeStyle='#9a92b8';g.lineWidth=.8;g.stroke();rr(g,13.5,49,21,4,1.2);g.fillStyle='#e8c862';g.fill();g.strokeStyle='#a8842e';g.stroke();
  g.fillStyle=eLG(g,16,0,32,0,['#ffffff','#f0ecf8',c,'#cfc8e2','#a8a0c4']);g.fillRect(16,14,16,35);
  for(let i=0;i<4;i++){const x=17.6+i*3.9;g.fillStyle=eLG(g,x,0,x+2.6,0,['rgba(150,140,190,.45)','rgba(255,255,255,.3)','rgba(150,140,190,.1)']);g.fillRect(x,15,2.6,33)}
  g.strokeStyle='#9a92b8';g.lineWidth=.8;g.strokeRect(16,14,16,35);
  if(v%3==1){g.strokeStyle='#5aa060';g.lineWidth=1;g.beginPath();g.moveTo(17,48);g.bezierCurveTo(30,42,15,34,30,26);g.bezierCurveTo(34,22,20,20,24,16);g.stroke();for(let k=0;k<7;k++)leaf(g,17+((k*7)%14),46-k*4.4,1.8,k%2?1:-1,'#6ab86a')}
  rr(g,11,9,26,6,2);g.fillStyle=eLG(g,0,9,0,15,['#fff0a8','#e2b44a','#a87c28']);g.fill();g.strokeStyle='#8a6420';g.stroke();
  for(const s of[-1,1]){el(g,24+s*11.5,13,3,3,'#e8c050','#8a6420');el(g,24+s*11.5,13,1.2,1.2,'#a87c28')}
  rr(g,9,5,30,4.5,1.5);g.fillStyle=eLG(g,0,5,0,9.5,['#ffffff','#e0d8f0']);g.fill();g.strokeStyle='#9a92b8';g.stroke();g.fillStyle='rgba(255,255,255,.7)';g.fillRect(17,15,2,33)}
 else{ // rock / Felsformation
  if(b=='cave'){const c=sh('#4e4a62',(v%3-1)*.06),cc=v%2?'#a890ff':'#6ad8f0';eShadow(g,26,59,19,5,.55);
   const spike=(x,y,w,h,col)=>{const t=y-h;g.fillStyle=eLG(g,x-w,0,x+w,0,[sh(col,.28),col,sh(col,-.45)]);g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.75,y-h*.5,x-1.1,t+2);g.quadraticCurveTo(x,t-1,x+1.1,t+2);g.quadraticCurveTo(x+w*.75,y-h*.5,x+w,y);g.closePath();g.fill();g.strokeStyle=sh(col,-.6);g.lineWidth=.8;g.stroke();
    g.strokeStyle=eRGBA(sh(col,.45),.45);g.lineWidth=.55;g.beginPath();for(let k=1;k<5;k++){const yy=y-h*k/5.2,ww=w*(1-k/5.5);g.moveTo(x-ww*.85,yy);g.quadraticCurveTo(x,yy+1.4,x+ww*.5,yy)}g.stroke();g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x-w*.45,t+6,1,h*.6)};
   const vein=(pts)=>{for(const[lw,col]of[[2.4,eRGBA(cc,.25)],[.8,cc]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}};
   if(v==0){spike(13,58,7,28,c);spike(35,58,7,36,c);spike(24,59,9,54,sh(c,.04));vein([[22,50],[25,40],[23,30]]);crystal(g,21,58,3.6,-.4,cc);crystal(g,25,58,4.8,.1,sh(cc,.2))}
   else if(v==1){eFacetRock(g,14,48,10,11,c,R,7);eFacetRock(g,34,46,10,13,sh(c,.04),R,7);eFacetRock(g,24,38,14,19,sh(c,.07),R,8);vein([[10,44],[16,40],[22,44],[28,36],[34,40]]);vein([[24,24],[22,30],[25,34]]);for(const[x,y,a]of[[16,40,-.3],[28,36,.3]])crystal(g,x,y,2.6,a,cc)}
   else if(v==2){eFacetRock(g,24,50,17,8,c,R,8);el(g,24,36,15,15,eRGBA(cc,.15));const cs=[[12,54,6,-.55],[18,52,9,-.25],[24,52,13,0],[30,52,10,.28],[36,54,6,.55],[21,56,5,-.1],[28,57,5,.2]];for(const[x,y,sz,a]of cs)crystal(g,x,y,sz*.55,a,sz>8?sh(cc,.15):cc);eSpark(g,22,20,2,'#ffffff');eSpark(g,32,34,1.3,'#ffffff')}
   else if(v==3){g.fillStyle=eLG(g,16,0,32,0,[sh(c,.25),c,sh(c,-.45)]);g.beginPath();g.moveTo(14,59);g.quadraticCurveTo(19,44,21,30);g.quadraticCurveTo(22,20,19,4);g.lineTo(29,4);g.quadraticCurveTo(26,20,27,30);g.quadraticCurveTo(29,44,34,59);g.closePath();g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.8;g.stroke();
    g.strokeStyle=eRGBA(sh(c,.45),.45);g.lineWidth=.55;g.beginPath();for(let k=0;k<9;k++){const y=8+k*5.6,w=3+Math.abs(k-4)*.9;g.moveTo(24-w,y);g.quadraticCurveTo(24,y+1.4,24+w*.6,y)}g.stroke();el(g,24,30,3,1.4,eRGBA(cc,.4));for(const x of[21,27]){el(g,x,31,.6,1,'rgba(180,220,255,.85)')}el(g,24,59,6,1.4,'rgba(120,160,220,.35)');spike(10,59,4,12,sh(c,-.05));spike(39,59,4,15,sh(c,-.05))}
   else if(v==4){eFacetRock(g,24,44,16,16,c,R,8);for(const[x,y,sz,mc]of[[14,50,4,'#6ae0ff'],[20,47,5,'#b090ff'],[30,50,4.4,'#6ae0ff'],[35,52,3,'#8af0d0'],[25,52,3.2,'#b090ff']]){el(g,x,y-sz*.3,sz*2.2,sz*1.8,eRGBA(mc,.2));rr(g,x-sz*.28,y-sz*.2,sz*.56,sz*1.2,sz*.25);g.fillStyle='#e8f0ff';g.fill();g.beginPath();g.ellipse(x,y,sz*1.15,sz*.9,0,Math.PI,E_TAU);g.fillStyle=eLG(g,x-sz,y-sz,x+sz,y,[sh(mc,.4),mc]);g.fill()}vein([[18,34],[24,28],[30,34]])}
   else{spike(15,58,8,40,c);spike(31,58,7,26,sh(c,.05));eFacetRock(g,36,54,7,6,sh(c,-.05),R,6);crystal(g,30,48,3,.3,cc);vein([[14,48],[16,40],[14,32]]);el(g,15,20,.8,1.2,'rgba(180,220,255,.85)')}}
  else if(b=='volcano'){const c='#45383a';eShadow(g,26,58,19,5.5,.5);eFacetRock(g,14,48,9,10,sh(c,-.05),R,7);eFacetRock(g,34,47,9,11,c,R,7);eFacetRock(g,24,40,13,17,sh(c,.05),R,8);
   for(const[x0,y0]of[[20,30],[30,40],[13,44]]){g.strokeStyle='rgba(255,110,30,.3)';g.lineWidth=2.2;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+2,y0+5);g.lineTo(x0+1,y0+10);g.stroke();g.strokeStyle='#ffa040';g.lineWidth=.6;g.stroke()}
   el(g,24,24,1.6,1,'rgba(255,190,120,.4)')}
  else if(b=='desert'){const c='#cf8e58';eShadow(g,26,58,19,5.5,.42);g.save();const P1=eFacetRock(g,14,48,9,9,sh(c,-.04),R,7),P2=eFacetRock(g,34,47,10,10,c,R,7),P3=eFacetRock(g,24,39,14,16,sh(c,.04),R,8);
   for(const P of[P1,P2,P3]){g.save();g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip();for(let k=0;k<12;k++){const y=24+k*3.2;g.fillStyle=k%2?'rgba(120,60,30,.16)':'rgba(255,230,190,.12)';g.fillRect(0,y,48,1.4)}g.restore()}g.restore()}
  else{const c=b=='mountain'?'#9a98a2':b=='snow'?'#a8b4c8':b=='swamp'?'#7a806e':'#a89a86';eShadow(g,26,58,18,5.5,.45);
   eFacetRock(g,15,48,9,9,sh(c,-.06),R,7);eFacetRock(g,33,47,10,10,sh(c,-.03),R,7);eFacetRock(g,24,40,14,15,c,R,8);
   if(b=='mountain'||b=='swamp'){for(let i=0;i<5;i++){const x=16+R()*16,y=28+R()*5;el(g,x,y,3.2,1.6,eRGBA(b=='swamp'?'#6a9a4a':'#5f9a4a',.85));el(g,x-.6,y-.6,1.4,.6,'#9ad070')}}
   if(B.snow){g.fillStyle='#ffffff';eBlob(g,23,30,10,4,9,R,.4);g.fill();el(g,22,29,5,1.5,'#ffffff');el(g,30,33,2,.8,'rgba(150,180,220,.6)')}}}
 g.lineCap='butt'}

// ---------- Deko ----------
function pDeco(g,b,v){const B=BIO[b],R=rng(v*29+3+b.length*5);g.lineCap='round';g.lineJoin='round';
 const n=2+(v%3),spots=[];for(let i=0;i<n;i++)spots.push([7+R()*18,10+R()*15]);
 spots.forEach(([x,y],i)=>{
 if(B.dc=='flower'){const pal=b=='mountain'?['#b98af0','#7aa8f0','#ffffff','#f6d860']:['#ff7ab0','#fff07a','#ffffff','#b08af0','#ff9a5a'];const c=pal[(v+i)%pal.length];
  eShadow(g,x+1,y+6,4,1.6,.3);for(const s of[-1,1])leaf(g,x,y+6,2.2,s*.9,'#4a9a42');g.strokeStyle='#3a7a34';g.lineWidth=.8;g.beginPath();g.moveTo(x,y+6);g.quadraticCurveTo(x+.6,y+3,x,y);g.stroke();
  if((v+i)%3==2){for(let k=0;k<3;k++){el(g,x-1+k,y-1.2+k*1.1,1.3,1.1,sh(c,-.1));el(g,x-1.3+k,y-1.5+k*1.1,.5,.4,'#ffffff')}}
  else{for(let k=0;k<5;k++){const a=k*1.257-1.57;el(g,x+Math.cos(a)*1.9,y+Math.sin(a)*1.9,1.6,1.25,eLG(g,x,y-2,x,y+2,[sh(c,.25),sh(c,-.12)]),null,a)}el(g,x,y,1,1,'#f0a830');el(g,x-.3,y-.3,.35,.35,'#fff4c0')}}
 else if(B.dc=='shroom'){const glow=b=='night',cap=glow?(i%2?'#6ae0ff':'#b090ff'):b=='swamp'?(i%2?'#c87a3a':'#a8584a'):'#d84a4a',s=2.2+R()*1.8;
  if(glow)el(g,x,y,s*2.6,s*2.2,eRGBA(cap,.18));eShadow(g,x+1,y+s*1.6,s*1.5,s*.5,.35);
  rr(g,x-s*.32,y,s*.64,s*1.6,s*.3);g.fillStyle=eLG(g,x-s*.3,0,x+s*.3,0,['#fffaf0','#d8ccb4']);g.fill();
  g.beginPath();g.ellipse(x,y+.2,s*1.25,s*1.05,0,Math.PI,E_TAU);g.quadraticCurveTo(x,y+s*.55,x-s*1.25,y+.2);g.fillStyle=eLG(g,x-s,y-s,x+s,y+s*.3,[sh(cap,.35),cap,sh(cap,-.3)]);g.fill();
  if(!glow&&b!='swamp')for(let k=0;k<3;k++)el(g,x-s*.6+k*s*.6,y-s*.45+(k%2)*s*.2,s*.18,s*.14,'#fff6ea');
  else el(g,x-s*.4,y-s*.5,s*.35,s*.18,'rgba(255,255,255,.6)')}
 else if(B.dc=='crystal'){const cc=b=='snow'?'#bfe8ff':b=='sky'?'#ffe08a':(i%2?'#b6a0ff':'#7ad8f0');el(g,x,y+3,6,5,eRGBA(cc,b=='cave'?.22:.15));eShadow(g,x+1,y+4,4.5,1.6,.3);
  crystal(g,x-2,y+4,2.6,-.5,sh(cc,-.08));crystal(g,x+2.2,y+4,2.3,.45,sh(cc,-.15));crystal(g,x,y+4.5,3.6,0,cc);eSpark(g,x-.6,y-1.5,1.3,'#ffffff')}
 else if(b=='beach'){eShadow(g,x+1,y+1.8,3.2,1.2,.28);if((v+i)%3==0){g.save();g.translate(x,y);g.rotate(R()*1.2);g.fillStyle='#ff8a5a';g.beginPath();for(let k=0;k<10;k++){const a=k*.628-1.57,r=k%2?1.2:3.2;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.fillStyle='#ffc8a0';for(let k=0;k<5;k++){const a=k*1.257-1.57;g.fillRect(Math.cos(a)*1.7-.3,Math.sin(a)*1.7-.3,.6,.6)}g.restore()}
  else if((v+i)%3==1){g.save();g.translate(x,y);g.rotate((R()-.5)*1.2);g.fillStyle=eLG(g,0,-3,0,2,['#fff0e4','#f0b8a0']);g.beginPath();g.moveTo(-3,1.4);g.quadraticCurveTo(0,-4.6,3,1.4);g.quadraticCurveTo(0,2.2,-3,1.4);g.fill();g.strokeStyle='#d8907a';g.lineWidth=.45;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(0,1.6);g.lineTo(k*1.2,-2.4+Math.abs(k)*.6);g.stroke()}g.restore()}
  else{el(g,x,y,2.2,1.5,'#c8c0b4');el(g,x-.6,y-.5,.9,.5,'#f0ece4');el(g,x+3,y+1.2,1.3,.9,'#9a8e80')}}
 else if(b=='volcano'){eShadow(g,x+1,y+2,3.4,1.2,.35);if(i%2){poly(g,[x-2.4,y+1.5,x-1,y-3.2,x+1.4,y-2,x+2.6,y+1.5],'#1e1620','#0a0608');poly(g,[x-1,y-3.2,x+.2,y+1.5,x-2.4,y+1.5],'#4a3e58')}else{el(g,x,y,3.4,3.4,'rgba(255,120,30,.22)');el(g,x,y,2.2,1.6,'#3a2420');g.strokeStyle='#ffa040';g.lineWidth=.6;g.beginPath();g.moveTo(x-1.3,y);g.lineTo(x,y-.5);g.lineTo(x+1.2,y+.4);g.stroke()}}
 else if(b=='desert'&&(v+i)%4==0){eShadow(g,x+1,y+2,4.5,1.2,.25);g.fillStyle='#f2ead6';g.strokeStyle='#bfae8a';g.lineWidth=.5;rr(g,x-3.5,y-.6,7,1.4,.7);g.fill();g.stroke();for(const s of[-1,1]){el(g,x+s*3.8,y-.6,1,1,'#f2ead6','#bfae8a');el(g,x+s*3.8,y+.7,1,1,'#f2ead6','#bfae8a')}}
 else{const cc=b=='desert'?'#c08a5a':'#a8a094';for(let k=0;k<3;k++){const xx=x+(k-1)*2.6+R(),yy=y+(k%2)*1.4,s=.9+R()*1.1;el(g,xx+.4,yy+.6,s,s*.6,'rgba(0,0,0,.22)');el(g,xx,yy,s,s*.72,eLG(g,xx-s,yy-s,xx+s,yy+s,[sh(cc,.25),sh(cc,-.2)]));el(g,xx-s*.3,yy-s*.3,s*.35,s*.22,'rgba(255,255,255,.4)')}}});
 g.lineCap='butt'}

// ---------- Gebaeude ----------
function eWin(g,cx,cy,o){const w=24,h=22,x=cx-12,y=cy-11,fc=o.frame;
 if(o.shut)for(const s of[-1,1]){const sx=s<0?x-9:x+w+2;rr(g,sx,y-1,7,h+2,1.2);g.fillStyle=eLG(g,sx,0,sx+7,0,[sh(o.shut,.12),sh(o.shut,-.12)]);g.fill();g.strokeStyle=sh(o.shut,-.5);g.lineWidth=.7;g.stroke();g.strokeStyle=eRGBA(sh(o.shut,-.4),.7);g.lineWidth=.5;g.beginPath();for(let k=1;k<7;k++){g.moveTo(sx+1.2,y-1+k*3.2);g.lineTo(sx+5.8,y-1+k*3.2)}g.stroke()}
 g.fillStyle='rgba(20,14,30,.22)';rr(g,x-1.5,y-1.5,w+5,h+5,o.arch?[13,13,2,2]:2.5);g.fill();
 g.fillStyle=eLG(g,x,y,x+w,y+h,[sh(fc,.25),fc,sh(fc,-.3)]);rr(g,x-2.5,y-2.5,w+5,h+5,o.arch?[13,13,2,2]:2.5);g.fill();
 rr(g,x,y,w,h,o.arch?[11,11,1,1]:1.2);g.fillStyle=o.lit?eLG(g,x,y,x,y+h,['#fff8d0','#ffd47a','#f2a24a']):eLG(g,x,y,x+w*.5,y+h,['#e4f6ff','#98cdf0','#5a8cc4']);g.fill();
 g.save();g.clip();if(!o.lit){g.fillStyle='rgba(40,60,110,.35)';g.fillRect(x,y,w,4)}else{el(g,cx,cy+2,9,8,'rgba(255,255,230,.5)')}
 g.fillStyle=o.lit?'rgba(220,120,80,.55)':'rgba(255,250,240,.8)';g.beginPath();g.moveTo(x,y);g.lineTo(x+7,y);g.quadraticCurveTo(x+3,y+8,x+2,y+h);g.lineTo(x,y+h);g.fill();g.beginPath();g.moveTo(x+w,y);g.lineTo(x+w-7,y);g.quadraticCurveTo(x+w-3,y+8,x+w-2,y+h);g.lineTo(x+w,y+h);g.fill();
 g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.moveTo(x+5,y+h);g.lineTo(x+13,y);g.lineTo(x+17,y);g.lineTo(x+9,y+h);g.fill();g.restore();
 g.fillStyle=fc;g.fillRect(cx-1,y,2,h);g.fillRect(x,cy-1,w,2);g.fillStyle=eRGBA(sh(fc,.4),.6);g.fillRect(cx-1,y,.6,h);
 rr(g,x-4,y+h+2,w+8,3.4,1.2);g.fillStyle=eLG(g,0,y+h+2,0,y+h+5.4,[sh(o.sill||fc,.3),sh(o.sill||fc,-.2)]);g.fill();
 if(o.box){rr(g,x-2,y+h+4.5,w+4,5.5,1.4);g.fillStyle=eLG(g,0,y+h+4,0,y+h+10,['#a8703e','#6a4224']);g.fill();const R=rng(cx|0);for(let k=0;k<9;k++){const fx=x+k*3,fy=y+h+3.6-R()*2.2;el(g,fx,fy+1,2,1.6,k%2?'#3e8a3c':'#56a84a')}for(let k=0;k<6;k++){const fx=x+1+k*4.4+R(),fy=y+h+2+R()*1.4,c=o.box[k%o.box.length];el(g,fx,fy,1.3,1.3,c);el(g,fx-.4,fy-.4,.45,.45,'#ffffff')}}
 if(o.snow){el(g,cx,y+h+2.4,w*.55,2,'#ffffff');el(g,cx,y-3,w*.5,1.6,'#ffffff')}}
function eDoor(g,c,fr,o){g.fillStyle='rgba(20,14,30,.25)';rr(g,62,88,37,46,[17,17,0,0]);g.fill();
 rr(g,62,87,36,46,[17,17,0,0]);g.fillStyle=eLG(g,62,0,98,0,[sh(fr,.2),fr,sh(fr,-.3)]);g.fill();g.strokeStyle=sh(fr,-.5);g.lineWidth=.8;g.stroke();
 if(o.stone){g.strokeStyle=eRGBA(sh(fr,-.45),.6);g.lineWidth=.6;g.beginPath();for(let k=0;k<7;k++){const a=Math.PI+k*Math.PI/6,cx=80,cy=104;g.moveTo(cx+Math.cos(a)*14,cy+Math.sin(a)*14);g.lineTo(cx+Math.cos(a)*18,cy+Math.sin(a)*18)}g.stroke()}
 rr(g,66,91,28,42,[13,13,0,0]);g.fillStyle=sh(c,-.6);g.fill();
 rr(g,67,92,26,41,[12,12,0,0]);g.fillStyle=eLG(g,67,0,93,0,[sh(c,.18),c,sh(c,-.22)]);g.fill();
 g.save();g.clip();g.strokeStyle=eRGBA(sh(c,-.45),.7);g.lineWidth=.7;g.beginPath();for(let k=1;k<4;k++){g.moveTo(67+k*6.5,92);g.lineTo(67+k*6.5,133)}g.stroke();g.strokeStyle=eRGBA(sh(c,.35),.4);g.beginPath();for(let k=1;k<4;k++){g.moveTo(67.7+k*6.5,92);g.lineTo(67.7+k*6.5,133)}g.stroke();
 if(o.win){rr(g,72,97,16,9,[8,8,0,0]);g.fillStyle=o.lit?'#ffd47a':'#a8d4f0';g.fill();g.strokeStyle=sh(c,-.5);g.lineWidth=1.2;g.stroke();g.beginPath();g.moveTo(80,97);g.lineTo(80,106);g.stroke()}
 g.fillStyle='#3a3036';g.fillRect(67,112,9,1.6);g.fillRect(67,124,9,1.6);g.restore();
 el(g,88.5,114,1.6,1.6,'#e8c048','#7a5a1a');el(g,88.1,113.6,.5,.5,'#fff6c0');
 rr(g,58,131,44,4.6,1.5);g.fillStyle=eLG(g,0,131,0,135.6,['#d8d0c4','#a8a094']);g.fill();g.strokeStyle='#7a7266';g.lineWidth=.6;g.stroke();
 rr(g,70,131.5,20,3.2,1);g.fillStyle=o.mat||'#b0503e';g.fill();g.strokeStyle='rgba(255,230,180,.6)';g.lineWidth=.4;rr(g,71,132,18,2.2,.8);g.stroke()}
function eEmblem(g,type,x,y,r,col){eShadow(g,x+1,y+1.5,r+2,r+1,.3);el(g,x,y,r+1.6,r+1.6,eLG(g,x-r,y-r,x+r,y+r,['#fff2a8','#e0b040','#9a7020']));el(g,x,y,r,r,eLG(g,x-r,y-r,x+r,y+r,['#ffffff','#f2eee6']),'#9a7020');
 if(type=='heal'){g.fillStyle=eLG(g,0,y-r*.6,0,y+r*.6,['#ff7a8a','#d83a52']);g.beginPath();g.moveTo(x,y+r*.62);g.bezierCurveTo(x-r*1.05,y-r*.05,x-r*.5,y-r*.85,x,y-r*.3);g.bezierCurveTo(x+r*.5,y-r*.85,x+r*1.05,y-r*.05,x,y+r*.62);g.fill();el(g,x-r*.33,y-r*.3,r*.16,r*.1,'rgba(255,255,255,.7)',null,-.6)}
 else if(type=='shop'){g.fillStyle='#2a9d94';g.beginPath();g.moveTo(x-r*.55,y-r*.2);g.lineTo(x+r*.55,y-r*.2);g.lineTo(x+r*.45,y+r*.6);g.lineTo(x-r*.45,y+r*.6);g.closePath();g.fill();g.strokeStyle='#1e6e68';g.lineWidth=r*.12;g.beginPath();g.arc(x,y-r*.2,r*.3,Math.PI,0);g.stroke();el(g,x,y+r*.18,r*.17,r*.17,'#ffe070')}
 else if(type=='lab'){g.fillStyle='#4a78c0';g.beginPath();g.moveTo(x-r*.18,y-r*.62);g.lineTo(x+r*.18,y-r*.62);g.lineTo(x+r*.18,y-r*.15);g.lineTo(x+r*.55,y+r*.55);g.lineTo(x-r*.55,y+r*.55);g.lineTo(x-r*.18,y-r*.15);g.closePath();g.fill();g.fillStyle='#7ae0c8';g.beginPath();g.moveTo(x-r*.38,y+r*.22);g.lineTo(x+r*.38,y+r*.22);g.lineTo(x+r*.52,y+r*.52);g.lineTo(x-r*.52,y+r*.52);g.fill();el(g,x+r*.1,y+r*.05,r*.07,r*.07,'#ffffff')}
 else if(type=='hall'){poly(g,[x-r*.6,y+r*.45,x-r*.65,y-r*.35,x-r*.3,y,x,y-r*.6,x+r*.3,y,x+r*.65,y-r*.35,x+r*.6,y+r*.45],'#e0a828','#8a6010');for(const k of[-.65,0,.65])el(g,x+r*k,y-r*(k?.4:.65),r*.1,r*.1,'#e8505a')}
 else{const p=[];for(let i=0;i<10;i++){const a=i/10*E_TAU-1.5708,q=i%2?r*.32:r*.72;p.push(x+Math.cos(a)*q,y+Math.sin(a)*q)}poly(g,p,col,sh(col,-.5));poly(g,[x,y-r*.72,x,y,x-r*.7,y-r*.2],eRGBA('#ffffff',.3))}}
function eRoofTiles(g,c,kind,x0,y0,x1,y1){const R=rng(c.length*7+kind.length);
 if(kind=='thatch'){for(let y=y0;y<y1+4;y+=2.2)for(let x=x0;x<x1;x+=1.6){const h=4+R()*3;g.strokeStyle=sh(c,(R()-.5)*.35);g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*1.2,y+h);g.stroke()}
  for(let y=y0+9;y<y1;y+=11){g.fillStyle=eRGBA(sh(c,-.4),.45);g.fillRect(x0,y,x1-x0,1.2);g.fillStyle=eRGBA(sh(c,.3),.35);g.fillRect(x0,y-1,x1-x0,.8)}return}
 const rh=kind=='slate'?6:7.4,tw=kind=='slate'?9:10.5;let row=0;
 for(let y=y0;y<y1+rh;y+=rh,row++){const off=row%2?tw/2:0,rc=sh(c,-.06+(y-y0)/(y1-y0)*-.12);for(let x=x0-tw+off;x<x1+tw;x+=tw){const t=(R()-.5)*.1;
   if(kind=='slate'){rr(g,x+.4,y,tw-.8,rh+1.2,[0,0,1.2,1.2]);g.fillStyle=sh(rc,t);g.fill();g.fillStyle=eRGBA('#000000',.28);g.fillRect(x+.4,y+rh,tw-.8,1.2);g.fillStyle=eRGBA('#ffffff',.14);g.fillRect(x+.4,y,1,rh)}
   else{g.beginPath();g.moveTo(x,y);g.lineTo(x+tw,y);g.lineTo(x+tw,y+rh*.6);g.quadraticCurveTo(x+tw,y+rh+1.6,x+tw/2,y+rh+1.6);g.quadraticCurveTo(x,y+rh+1.6,x,y+rh*.6);g.closePath();g.fillStyle=eLG(g,x,0,x+tw,0,[sh(rc,.18+t),sh(rc,t),sh(rc,-.22+t)]);g.fill();g.strokeStyle=eRGBA(sh(c,-.55),.55);g.lineWidth=.6;g.stroke();el(g,x+tw*.32,y+rh*.55,tw*.12,rh*.3,eRGBA('#ffffff',.18))}}}}
function pBuild0(g,type,b,ti,v){if(type=='gym'||type=='hall')return eTemple(g,type,b,ti,v);const B=BIO[b];v=(v||0)%3;const M=B.mat||'timber',pub=type!='house'&&type!='home',lit=!!(B.glow||B.dark);g.lineJoin='round';g.lineCap='round';
 const roofC={heal:'#d24f62',shop:'#2a9d94',gym:(typeof TC!='undefined'&&TC[ti||0])||'#8a7ab0',house:[B.roof,sh(B.roof,.16),sh(B.roof,-.22)][v],home:'#c85f36',lab:'#4a78c0',hall:'#d6a32e'}[type];
 const plaster={heal:'#fbefe8',shop:'#eef6ef',gym:'#efeaf6',house:['#f6ead2','#f2e4d8','#eef0e2'][v],home:'#fbefd6',lab:'#eef3fa',hall:'#fbf3dc'}[type];
 const wallC={timber:plaster,beach:sh(plaster,-.02),adobe:'#e4b47e',stone:b=='cave'?'#7e7b94':'#8e7c76',log:'#a8703e',brick:'#86708e',marble:'#f7f3fc',swamp:'#7e6c50'}[M];
 const wood=M=='swamp'?'#4e3e2e':M=='log'?'#6a4226':'#6a4630',roofKind=M=='beach'||M=='swamp'?'thatch':M=='stone'||M=='brick'||M=='log'?'slate':'tile';
 const rC=M=='beach'&&!pub?'#d8b46a':M=='swamp'&&!pub?'#8a8a52':roofC;
 // Bodenschatten + Sockel
 eShadow(g,84,134,84,9,.42);g.fillStyle='rgba(16,12,32,.28)';rr(g,6,126,150,9,4);g.fill();
 if(M=='beach'){g.fillStyle='#5a4028';g.fillRect(10,122,140,11);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(10,122,140,11);for(const x of[12,38,64,96,122,146]){g.fillStyle=eLG(g,x-3,0,x+3,0,['#a07850','#6a4a2e']);g.fillRect(x-3,120,6,14)}
  g.strokeStyle='#8a6a44';g.lineWidth=1;g.beginPath();for(let x=12;x<146;x+=26){g.moveTo(x,122);g.lineTo(x+26,132);g.moveTo(x+26,122);g.lineTo(x,132)}g.stroke()}
 else{const sc=M=='marble'?'#e8e2f2':M=='stone'?sh(wallC,-.25):M=='adobe'?'#c89a64':'#a8a096';rr(g,8,120,144,14,2);g.fillStyle=eLG(g,0,120,0,134,[sh(sc,.15),sh(sc,-.2)]);g.fill();g.strokeStyle=sh(sc,-.5);g.lineWidth=.8;g.stroke();
  if(M!='marble'&&M!='adobe'){g.strokeStyle=eRGBA(sh(sc,-.45),.7);g.lineWidth=.6;g.beginPath();g.moveTo(9,127);g.lineTo(151,127);for(let x=14;x<150;x+=12){g.moveTo(x,120);g.lineTo(x,127);g.moveTo(x+6,127);g.lineTo(x+6,134)}g.stroke()}
  else{g.fillStyle=M=='marble'?'#e8c862':'rgba(0,0,0,.1)';g.fillRect(8,120,144,1.6)}}
 // Wand
 const W0=11,W1=149,WT=58,WB=121;g.fillStyle=wallC;g.fillRect(W0,WT,W1-W0,WB-WT);
 g.save();g.beginPath();g.rect(W0,WT,W1-W0,WB-WT);g.clip();const R=rng(v*13+b.length*7+type.length);
 if(M=='timber'){for(let i=0;i<30;i++)el(g,W0+R()*138,WT+R()*63,2+R()*4,1+R()*2,eRGBA(sh(wallC,-.06),.6));
  g.fillStyle=wood;const bm=(x,y,w,h)=>{g.fillStyle=eLG(g,x,y,x+w,y+h,[sh(wood,.2),wood,sh(wood,-.25)]);g.fillRect(x,y,w,h)};
  bm(W0,WT,4.5,63);bm(W1-4.5,WT,4.5,63);bm(56,WT,4,63);bm(100,WT,4,63);bm(W0,70,138,3.5);bm(W0,WB-4,138,4);
  for(const[x0,x1]of[[W0+4,56],[104,W1-4]]){g.save();g.strokeStyle=wood;g.lineWidth=2.6;g.beginPath();g.moveTo(x0,WB-4);g.lineTo(x0+8,WB-13);g.moveTo(x1,WB-4);g.lineTo(x1-8,WB-13);g.stroke();g.restore()}}
 else if(M=='beach'||M=='swamp'){for(let y=WT;y<WB;y+=5.2){g.fillStyle=sh(wallC,(R()-.5)*.08);g.fillRect(W0,y,W1-W0,5.2);g.fillStyle=eRGBA(sh(wallC,-.35),.6);g.fillRect(W0,y+4.4,W1-W0,.8);g.fillStyle=eRGBA('#ffffff',.25);g.fillRect(W0,y,W1-W0,.6)}
  if(M=='swamp')for(let i=0;i<5;i++){const x=W0+R()*130,y=WB-2-R()*6;eBlob(g,x,y,5+R()*4,2.5,8,R,.4);g.fillStyle='rgba(90,130,70,.55)';g.fill()}
  for(const x of[W0+2,W1-6]){g.fillStyle=eLG(g,x,0,x+4,0,[sh(wood,.3),sh(wood,-.1)]);g.fillRect(x,WT,4,63)}}
 else if(M=='adobe'){for(let i=0;i<26;i++){eBlob(g,W0+R()*138,WT+R()*63,3+R()*6,2+R()*3,7,R,.4);g.fillStyle=eRGBA(R()<.5?sh(wallC,-.08):sh(wallC,.08),.6);g.fill()}
  for(let i=0;i<6;i++){const x=W0+8+R()*120,y=WT+10+R()*50;g.strokeStyle=eRGBA(sh(wallC,-.3),.5);g.lineWidth=.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+2,y+3);g.lineTo(x+1,y+6);g.stroke()}}
 else if(M=='stone'||M=='brick'){g.fillStyle=sh(wallC,-.45);g.fillRect(W0,WT,W1-W0,WB-WT);const bh=M=='brick'?5:8.5;let r=0;for(let y=WT;y<WB;y+=bh,r++){let x=W0-(r%2?6:0);while(x<W1){const w=M=='brick'?12:9+R()*9;rr(g,x+.5,y+.5,w-1,bh-1,M=='brick'?.6:2);g.fillStyle=eLG(g,0,y,0,y+bh,[sh(wallC,.1+(R()-.5)*.12),sh(wallC,-.12+(R()-.5)*.1)]);g.fill();x+=w}}

  if(b=='volcano'){g.strokeStyle='rgba(255,110,30,.4)';g.lineWidth=.7;g.beginPath();g.moveTo(140,100);g.lineTo(143,108);g.lineTo(141,116);g.stroke()}}
 else if(M=='log'){for(let y=WT;y<WB;y+=7){g.fillStyle=eLG(g,0,y,0,y+7,[sh(wallC,.22),wallC,sh(wallC,-.32)]);g.fillRect(W0,y,W1-W0,7);g.strokeStyle=eRGBA(sh(wallC,-.5),.6);g.lineWidth=.6;g.beginPath();g.moveTo(W0,y+7);g.lineTo(W1,y+7);for(let k=0;k<4;k++){const x=W0+R()*130;g.moveTo(x,y+3.5);g.lineTo(x+6+R()*8,y+3.5)}g.stroke()}
  for(const x of[W0,W1-6])for(let y=WT;y<WB;y+=7){el(g,x+3,y+3.5,3.6,3.4,'#c89a64','#6a4226');el(g,x+3,y+3.5,1.6,1.5,null,'#9a6a3a')}}
 else if(M=='marble'){g.fillStyle=eLG(g,W0,0,W1,0,['#ffffff','#f4f0fa','#e2dcf0']);g.fillRect(W0,WT,W1-W0,63);g.strokeStyle='rgba(180,170,210,.35)';g.lineWidth=.5;for(let i=0;i<6;i++){g.beginPath();const x=W0+R()*130,y=WT+R()*50;g.moveTo(x,y);g.bezierCurveTo(x+6,y+4,x+2,y+10,x+9,y+14);g.stroke()}
  for(const x of[W0,52,104,W1-4]){g.fillStyle=eLG(g,x,0,x+4,0,['#ffffff','#d8d0e8']);g.fillRect(x,WT,4,63)}g.fillStyle='#e2bc52';g.fillRect(W0,WT+9,W1-W0,1.6);g.fillRect(W0,WB-3,W1-W0,1.4)}
 // Licht & Schatten auf der Fassade
 g.fillStyle=eLG(g,W0,0,W1,0,['rgba(255,250,230,.12)','rgba(0,0,0,0)','rgba(20,10,40,.16)']);g.fillRect(W0,WT,W1-W0,63);
 g.fillStyle=eLG(g,0,WT,0,WT+16,['rgba(20,10,30,.45)','rgba(20,10,30,0)']);g.fillRect(W0,WT,W1-W0,16);g.restore();
 // Dach
 const roofP=[2,66,22,10,138,10,158,66];
 if(M=='adobe'){const RP=[6,64,10,16,150,16,154,64];poly(g,RP,eLG(g,0,16,0,64,['#d9a874','#c8935e']));g.save();poly(g,RP);g.clip();
   for(let i=0;i<14;i++){eBlob(g,14+R()*132,22+R()*38,4+R()*7,2+R()*3,8,R,.4);g.fillStyle=eRGBA(R()<.5?'#b88250':'#e6b886',.45);g.fill()}
   g.fillStyle=eLG(g,0,16,0,30,['rgba(60,30,10,.35)','rgba(60,30,10,0)']);g.fillRect(0,16,160,14);g.fillStyle=eLG(g,10,0,30,0,['rgba(60,30,10,.25)','rgba(60,30,10,0)']);g.fillRect(10,16,20,50);g.restore();
   rr(g,4,10,152,8,3);g.fillStyle=eLG(g,0,10,0,18,['#f6d6a6','#d8a46a']);g.fill();g.strokeStyle='#a8743e';g.lineWidth=.6;g.stroke();
   for(let x=10;x<152;x+=14){rr(g,x,6,7,6,[2,2,0,0]);g.fill();g.stroke()}
   for(const x of[3,150]){rr(g,x,10,7,56,3);g.fillStyle=eLG(g,x,0,x+7,0,['#f6d6a6','#c8945a']);g.fill();g.strokeStyle='#a8743e';g.stroke()}
   rr(g,2,60,156,8,3);g.fillStyle=eLG(g,0,60,0,68,['#f2cc96','#b88452']);g.fill();g.strokeStyle='#a8743e';g.stroke();
   for(let x=18;x<150;x+=16){el(g,x,70.5,2.6,2.2,'#6a4628');el(g,x-.5,70,1.4,1,'#a87a4a')}
   if(!pub&&v==1){eShadow(g,46,44,16,5,.35);g.beginPath();g.moveTo(30,42);g.bezierCurveTo(30,18,62,18,62,42);g.closePath();g.fillStyle=eLG(g,30,0,62,0,['#ffffff','#eae2d6','#b8ac9a']);g.fill();g.strokeStyle='#8a7a66';g.lineWidth=.7;g.stroke();el(g,46,21,2,1.5,'#d8a040','#8a6020');rr(g,42,32,8,10,[4,4,0,0]);g.fillStyle=lit?'#ffd47a':'#5a8ac0';g.fill()}
   if(!pub&&v==2){for(const x of[96,124]){g.fillStyle='#7a5434';g.fillRect(x,20,1.6,22)}g.fillStyle=eLG(g,96,0,126,0,['#e85a4a','#c83a3a']);g.beginPath();g.moveTo(94,20);g.lineTo(128,20);g.lineTo(126,30);g.lineTo(96,30);g.fill();for(let k=0;k<6;k++){g.fillStyle=k%2?'#fff0d0':'#e85a4a';g.beginPath();g.arc(97+k*5.4,30,2.7,0,Math.PI);g.fill()}rr(g,100,34,22,4,1);g.fillStyle='#b88a5a';g.fill()}
   if(!pub&&v==0){const tx=118;eShadow(g,tx+3,38,12,5,.35);rr(g,tx-9,22,18,14,4);g.fillStyle=eLG(g,tx-9,0,tx+9,0,['#e6ded2','#a8a098']);g.fill();g.strokeStyle='#7a746c';g.lineWidth=.6;g.stroke();el(g,tx,22,9,3,'#f2ece2','#8a847c');
    const px=40;for(const[dx,c]of[[0,'#4a9a42'],[9,'#5aa84a']]){rr(g,px+dx-3.5,44,7,7,[1,1,2,2]);g.fillStyle='#b8643e';g.fill();el(g,px+dx,42,4,3.4,c)}}}
 else{poly(g,roofP,rC);g.save();poly(g,roofP);g.clip();eRoofTiles(g,rC,roofKind,0,10,160,66);
  g.fillStyle=eLG(g,0,0,160,0,['rgba(255,250,220,.18)','rgba(0,0,0,0)','rgba(20,10,40,.22)']);g.fillRect(0,0,160,70);
  if(M=='swamp')for(let i=0;i<7;i++){eBlob(g,10+R()*140,18+R()*44,4+R()*6,2+R()*3,8,R,.4);g.fillStyle='rgba(90,140,70,.6)';g.fill()}
  g.restore();
  g.strokeStyle=sh(rC,-.5);g.lineWidth=3.4;g.beginPath();g.moveTo(2,66);g.lineTo(22,10);g.moveTo(158,66);g.lineTo(138,10);g.stroke();g.strokeStyle=sh(rC,.2);g.lineWidth=1.2;g.beginPath();g.moveTo(3.4,65);g.lineTo(22.6,11);g.stroke();
  rr(g,18,6,124,7,3);g.fillStyle=eLG(g,0,6,0,13,[sh(rC,.35),sh(rC,-.3)]);g.fill();g.strokeStyle=sh(rC,-.55);g.lineWidth=.8;g.stroke();
  rr(g,0,63,160,5,2);g.fillStyle=eLG(g,0,63,0,68,[sh(rC,.1),sh(rC,-.45)]);g.fill()}
 g.fillStyle=eLG(g,0,68,0,76,['rgba(20,10,30,.35)','rgba(20,10,30,0)']);g.fillRect(W0,68,W1-W0,8);
 // Schornstein
 const chim=(type=='house'||type=='home'||type=='heal'||type=='lab'&&0)&&M!='adobe',chx=v==1?34:v==2?80:118;
 if(chim){rr(g,chx-7,-2,14,22,1.2);g.fillStyle=eLG(g,chx-7,0,chx+7,0,['#b8705a','#8a4a3a','#5a3028']);g.fill();g.strokeStyle='#3e2018';g.lineWidth=.8;g.stroke();g.strokeStyle='rgba(60,30,20,.6)';g.lineWidth=.5;g.beginPath();for(let y=2;y<20;y+=4){g.moveTo(chx-7,y);g.lineTo(chx+7,y)}g.stroke();rr(g,chx-8.5,-3,17,4,1);g.fillStyle='#6a5a56';g.fill();
  for(let i=0;i<3;i++)el(g,chx+3+i*4,-1-i*.6,3.6-i*.6,2.4-i*.3,'rgba(240,240,250,'+(.5-i*.12)+')');if(B.snow)el(g,chx,-3.4,8,2,'#ffffff')}
 // Querschnitt-Giebel (oeffentliche Gebaeude, Haeuser je Variante)
 const gable=pub||v!=1;
 if(gable&&M!='adobe')for(const cx of(!pub&&v==2?[33,127]:[80])){const hw=!pub&&v==2?25:30,gx0=cx-hw,gx1=cx+hw,gy=!pub&&v==2?32:24,ww=2*hw;poly(g,[gx0,67,cx,gy,gx1,67],wallC);g.save();poly(g,[gx0,67,cx,gy,gx1,67]);g.clip();
   if(M=='timber'){g.fillStyle=wood;g.fillRect(cx-2,gy,4,44);g.fillRect(gx0,58,ww,3)}else if(M=='log'){for(let y=gy;y<68;y+=7){g.fillStyle=eLG(g,0,y,0,y+7,[sh(wallC,.22),sh(wallC,-.3)]);g.fillRect(gx0,y,ww,7)}}else if(M=='beach'||M=='swamp'){for(let y=gy;y<68;y+=5.2){g.fillStyle=eRGBA(sh(wallC,-.35),.6);g.fillRect(gx0,y+4.4,ww,.8)}}else if(M=='stone'||M=='brick'){g.strokeStyle=eRGBA(sh(wallC,-.45),.8);g.lineWidth=.8;for(let y=gy;y<68;y+=6){g.beginPath();g.moveTo(gx0,y);g.lineTo(gx1,y);g.stroke()}}
   g.fillStyle=eLG(g,0,gy,0,68,['rgba(0,0,0,.05)','rgba(0,0,0,.2)']);g.fillRect(gx0,gy,ww,44);g.restore();
   g.strokeStyle=sh(rC,-.5);g.lineWidth=6;g.beginPath();g.moveTo(gx0-6,70);g.lineTo(cx,gy-6);g.lineTo(gx1+6,70);g.stroke();g.strokeStyle=rC;g.lineWidth=4;g.stroke();g.strokeStyle=sh(rC,.35);g.lineWidth=1;g.beginPath();g.moveTo(gx0-6,68.5);g.lineTo(cx,gy-7.6);g.stroke();
   if(B.snow){g.strokeStyle='#ffffff';g.lineWidth=3;g.beginPath();g.moveTo(gx0-4,66);g.lineTo(cx,gy-8);g.lineTo(gx1+4,66);g.stroke()}
   if(pub)eEmblem(g,type,80,52,10.5,roofC);else if(v==2){rr(g,cx-6,44,12,12,[6,6,1,1]);g.fillStyle=sh(wood,-.1);g.fill();rr(g,cx-4.6,45.4,9.2,10,[4.6,4.6,0,0]);g.fillStyle=lit?'#ffd47a':eLG(g,cx-5,44,cx+5,56,['#d8f0ff','#6a9ac8']);g.fill();g.fillStyle=sh(wood,-.1);g.fillRect(cx-.5,45,1,11)}
   else if(v!=2){el(g,80,52,7,7,sh(wood,-.1));el(g,80,52,5.4,5.4,lit?'#ffd47a':eLG(g,75,47,85,57,['#d8f0ff','#6a9ac8']));g.strokeStyle=sh(wood,-.1);g.lineWidth=1;g.beginPath();g.moveTo(74.6,52);g.lineTo(85.4,52);g.moveTo(80,46.6);g.lineTo(80,57.4);g.stroke()}}
 else if(M=='adobe'&&pub){rr(g,54,18,52,52,[24,24,0,0]);g.fillStyle=eLG(g,54,0,106,0,['#f0c690','#e4b47e','#c8945e']);g.fill();g.strokeStyle='#a87444';g.lineWidth=.8;g.stroke();eEmblem(g,type,80,44,10.5,roofC)}
 else if(!gable&&M!='adobe'){for(const dx of[48,112]){poly(g,[dx-11,50,dx,34,dx+11,50],sh(rC,-.2),sh(rC,-.5));rr(g,dx-8,42,16,12,1);g.fillStyle=wallC;g.fill();rr(g,dx-5.5,44,11,9,[5,5,0,0]);g.fillStyle=lit?'#ffd47a':'#9ac8ec';g.fill();g.strokeStyle=sh(wood,-.1);g.lineWidth=.9;g.stroke();g.strokeStyle=sh(rC,-.5);g.lineWidth=2.4;g.beginPath();g.moveTo(dx-12,51);g.lineTo(dx,33);g.lineTo(dx+12,51);g.stroke();if(B.snow)el(g,dx,36,6,2,'#ffffff')}}
 // Schnee auf dem Dach
 if(B.snow&&M!='adobe'){g.save();poly(g,[0,68,21,6,139,6,160,68]);g.clip();g.fillStyle='rgba(255,255,255,.96)';g.beginPath();g.moveTo(0,0);g.lineTo(160,0);g.lineTo(160,30);for(let x=160;x>=0;x-=10)g.quadraticCurveTo(x-5,34+((x/10)%3)*3,x-10,28+((x/10)%2)*3);g.closePath();g.fill();g.fillStyle='rgba(160,190,230,.5)';for(let x=6;x<160;x+=22)el(g,x,31,6,1.2,'rgba(160,190,230,.45)');g.restore();
  g.fillStyle='#ffffff';rr(g,0,62,160,5,2.5);g.fill();for(let x=6;x<156;x+=7+((x*7)%5)){const L=3+((x*13)%7);g.fillStyle=eLG(g,0,66,0,66+L,['#ffffff','#bfe4ff']);g.beginPath();g.moveTo(x-1.3,66);g.lineTo(x+1.3,66);g.lineTo(x,66+L);g.fill()}}
 // Gym / Halle: Saeulen + Banner
 if(type=='gym'||type=='hall'){for(const x of[W0+1,W1-11]){rr(g,x,66,10,56,1);g.fillStyle=eLG(g,x,0,x+10,0,['#ffffff','#e6e0f0','#b0a8c8']);g.fill();g.strokeStyle='#8a82a8';g.lineWidth=.6;g.stroke();g.strokeStyle='rgba(140,130,180,.5)';g.beginPath();g.moveTo(x+3.3,70);g.lineTo(x+3.3,118);g.moveTo(x+6.6,70);g.lineTo(x+6.6,118);g.stroke();rr(g,x-1.5,64,13,4,1);g.fillStyle='#e2bc52';g.fill();rr(g,x-1.5,119,13,3.5,1);g.fill()}
  const bc=type=='hall'?'#c83a4a':roofC;for(const x of[50,104]){g.fillStyle=eLG(g,x,0,x+7,0,[sh(bc,.25),sh(bc,-.2)]);g.beginPath();g.moveTo(x,72);g.lineTo(x+7,72);g.lineTo(x+7,96);g.lineTo(x+3.5,92);g.lineTo(x,96);g.closePath();g.fill();g.fillStyle='#e8c050';g.fillRect(x-.5,71,8,2);el(g,x+3.5,80,1.6,1.6,'#ffe080')}}
 // Fenster
 const fr=M=='marble'?'#e2bc52':M=='log'||M=='swamp'?'#5a3a22':M=='adobe'?'#8a5a32':M=='brick'||M=='stone'?'#4a3e48':'#7a5234';
 const shut=(type=='house'||type=='home')&&(M=='timber'||M=='beach'||M=='log')?['#4a7ab0','#5a9a6a','#b05a4a'][v]:type=='heal'&&M=='timber'?'#d86a78':null;
 const box=(type=='house'||type=='home'||type=='heal')&&!B.snow&&!B.dark?['#ff7ab0','#fff07a','#ffffff','#ff9a5a']:null;
 for(const cx of[33,127])eWin(g,cx,90,{frame:fr,lit,shut,box,arch:M=='adobe'||M=='marble'||type=='gym'||type=='hall',snow:B.snow,sill:M=='marble'?'#ffffff':null});
 if(type=='shop'){for(const cx of[33,127]){const x=cx-17,y=72;g.save();rr(g,x,y,34,8,[1,1,0,0]);g.clip();for(let k=0;k<7;k++){g.fillStyle=k%2?'#ffffff':'#2a9d94';g.fillRect(x+k*5,y,5,8)}g.restore();for(let k=0;k<7;k++){g.fillStyle=k%2?'#f2f2f2':'#238a82';g.beginPath();g.arc(x+k*5+2.5,y+8,2.5,0,Math.PI);g.fill()}g.fillStyle='rgba(20,10,30,.25)';g.fillRect(x,y+10.5,34,2)}
  for(const[x,y,c]of[[104,118,'#a8703e'],[112,121,'#8a5a32']]){rr(g,x,y,9,9,1);g.fillStyle=c;g.fill();g.strokeStyle='#4a2a14';g.lineWidth=.6;g.stroke();g.beginPath();g.moveTo(x,y);g.lineTo(x+9,y+9);g.stroke()}el(g,108.5,117.5,2,1.5,'#ff5a4a');el(g,106,118,1.6,1.3,'#8ad04a')}
 if(type=='lab'){eShadow(g,124,40,22,6,.35);rr(g,104,24,40,18,2);g.fillStyle=eLG(g,104,0,144,0,['#ffffff','#dfe6f0','#a8b4c8']);g.fill();g.strokeStyle='#5a6a80';g.lineWidth=.8;g.stroke();
  g.beginPath();g.moveTo(104,25);g.bezierCurveTo(104,-6,144,-6,144,25);g.closePath();g.fillStyle=eLG(g,104,0,144,0,['#ffffff','#e6ecf4','#aab6ca','#7a88a0']);g.fill();g.stroke();
  g.save();g.clip();g.strokeStyle='rgba(90,106,128,.45)';g.lineWidth=.6;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(124+k*8,25);g.quadraticCurveTo(124+k*4,6,124,1);g.stroke()}g.fillStyle='#2a3448';g.beginPath();g.moveTo(127,1);g.lineTo(134,4);g.lineTo(132,25);g.lineTo(125,25);g.fill();g.restore();
  g.save();g.translate(130,8);g.rotate(-.75);rr(g,-3,-14,6,20,1.5);g.fillStyle=eLG(g,-3,0,3,0,['#e0c060','#a87c28','#6a4a10']);g.fill();g.strokeStyle='#4a3008';g.lineWidth=.7;g.stroke();rr(g,-3.8,-15.5,7.6,3,1);g.fillStyle='#3a3a48';g.fill();el(g,0,-15.5,2.6,.9,'#8ad0ff');g.restore();
  for(let i=0;i<3;i++)el(g,108+i*6,32,1.2,1.2,['#ff5a5a','#5ae05a','#5ab0ff'][i]);
  for(let k=0;k<3;k++){const x=22+k*12;poly(g,[x,40,x+10,40,x+12,54,x+2,54],'#24407a','#c8d8f0');g.strokeStyle='rgba(160,200,255,.6)';g.lineWidth=.4;g.beginPath();g.moveTo(x+5,40);g.lineTo(x+7,54);g.moveTo(x+1,47);g.lineTo(x+11,47);g.stroke()}
  g.strokeStyle='#5a6a80';g.lineWidth=1;g.beginPath();g.moveTo(52,22);g.lineTo(52,6);g.moveTo(48,10);g.lineTo(56,10);g.stroke();el(g,52,5,1.3,1.3,'#ff5a5a')}
 if(type=='shop'){for(const[x0,x1]of[[10,60],[100,150]]){const y=68,n=Math.round((x1-x0)/6),w=(x1-x0)/n;g.fillStyle='rgba(20,10,30,.25)';g.fillRect(x0,y+12,x1-x0,3);
   g.save();g.beginPath();g.moveTo(x0+2,y-3);g.lineTo(x1-2,y-3);g.lineTo(x1,y+9);g.lineTo(x0,y+9);g.closePath();g.clip();for(let k=0;k<n;k++){g.fillStyle=k%2?'#fffaf0':'#2a9d94';g.fillRect(x0+k*w,y-3,w,12)}g.fillStyle=eLG(g,0,y-3,0,y+9,['rgba(255,255,255,.25)','rgba(0,0,0,.15)']);g.fillRect(x0,y-3,x1-x0,12);g.restore();
   for(let k=0;k<n;k++){g.fillStyle=k%2?'#f2eee4':'#238a82';g.beginPath();g.arc(x0+k*w+w/2,y+9,w/2,0,Math.PI);g.fill()}g.strokeStyle='#1e6e68';g.lineWidth=.6;g.beginPath();g.moveTo(x0+2,y-3);g.lineTo(x1-2,y-3);g.stroke()}
  for(const x0 of[12,104]){rr(g,x0,110,44,11,1.5);g.fillStyle=eLG(g,0,110,0,121,['#b8844e','#7a5030']);g.fill();g.strokeStyle='#4a2a14';g.lineWidth=.6;g.stroke();
   const fr=['#e84a3a','#f0a020','#8ad040','#f0d040','#a050c0'];for(let k=0;k<8;k++){const cx=x0+4+k*5.1,cc=fr[(k+x0)%5];for(let j=0;j<3;j++)el(g,cx+(j-1)*1.4,109.2-(j%2)*1.6,1.5,1.4,j%2?sh(cc,.15):cc);el(g,cx-.6,108,.5,.4,'rgba(255,255,255,.6)')}
   g.fillStyle='#f6eed8';rr(g,x0+16,103,12,5,1);g.fill();g.strokeStyle='#8a6a40';g.lineWidth=.5;g.stroke();g.fillStyle='#8a4a2a';g.fillRect(x0+18.5,105,7,1)}}
 if(b=='night'||b=='cave'){for(const x of[56,104]){g.fillStyle='#2a2430';g.fillRect(x-.6,94,1.2,6);rr(g,x-2.6,98,5.2,7,1.5);g.fillStyle='#ffd870';g.fill();g.strokeStyle='#2a2430';g.lineWidth=.8;g.stroke();el(g,x,101.5,5,5,'rgba(255,220,120,.3)')}}
 if(M=='beach'&&!pub){for(const x of[18,138]){g.strokeStyle='#8a6a44';g.lineWidth=1;g.beginPath();g.moveTo(x,118);g.lineTo(x,108);g.stroke()}}
 if(!pub&&!B.snow&&M!='marble'){for(const[x,c]of[[52,'#4a9a42'],[108,'#3e8a3c']]){rr(g,x-4,124,8,7,[0,0,2,2]);g.fillStyle='#b8643e';g.fill();g.strokeStyle='#6a3420';g.lineWidth=.6;g.stroke();for(let k=0;k<5;k++)el(g,x-3+k*1.5,121-(k%2)*2,2.4,2.2,sh(c,(k%3-1)*.15))}}
 if(!pub&&v==2){g.strokeStyle='#4a7a34';g.lineWidth=1.2;for(const[x0,dir]of[[14,1],[146,-1]]){g.beginPath();g.moveTo(x0,122);g.bezierCurveTo(x0+dir*10,108,x0-dir*2,96,x0+dir*8,78);g.bezierCurveTo(x0+dir*12,72,x0+dir*4,68,x0+dir*14,66);g.stroke();
   const RV=rng(x0);for(let k=0;k<16;k++){const t=k/16,x=x0+dir*(2+RV()*10),y=122-t*54;leaf(g,x,y,2.2,(RV()-.5)*2,RV()<.5?'#5aa84a':'#3e8a3c');if(k%4==1&&!B.snow&&!B.dark)el(g,x+dir,y-1,1.3,1.3,'#ff7a9a')}}
  rr(g,60,80,40,5,1.5);g.fillStyle=eLG(g,0,80,0,85,[sh(rC,.2),sh(rC,-.3)]);g.fill();g.strokeStyle=sh(rC,-.55);g.lineWidth=.6;g.stroke();for(const x of[62,98]){g.strokeStyle=wood;g.lineWidth=1.2;g.beginPath();g.moveTo(x,85);g.lineTo(x+(x<80?4:-4),90);g.stroke()}
  if(M!='marble'){for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){const x=128+j*6.4+i*3.2,y=129-i*5;el(g,x,y,3.3,2.6,'#8a5a32','#4a2a14');el(g,x,y,1.8,1.4,'#c8945a');el(g,x,y,.6,.5,'#8a5a32')}}}
 // Tuer
 const dc={heal:'#d24f62',shop:'#2a8a84',gym:sh(roofC,-.25),lab:'#4a6aa8',hall:'#b8862a',house:['#7a4a2a','#4a6a8a','#6a3a3a'][v],home:'#7a4a2a'}[type];
 eDoor(g,dc,M=='marble'?'#f2eefa':M=='log'?'#8a5a32':M=='adobe'?'#c8945e':'#b0a8a0',{stone:M!='log'&&M!='beach'&&M!='swamp',win:pub||v!=2,lit,mat:type=='heal'?'#d24f62':type=='gym'||type=='hall'?'#c8a040':'#a8503e'});
 if(pub&&type!='gym'&&type!='hall'){g.fillStyle='rgba(20,10,30,.3)';rr(g,62.5,84,36,4.5,2);g.fill();rr(g,61,82,38,4.5,2);g.fillStyle=roofC;g.fill();g.strokeStyle=sh(roofC,-.5);g.lineWidth=.6;g.stroke()}
 g.lineCap='butt'}


// Waechterhalle (gym) und goldene Halle (hall): eigene, imposante Tempelarchitektur
function eTemple(g,type,b,ti,v){const B=BIO[b],hall=type=='hall',lit=!!(B.glow||B.dark),tc=hall?'#c83a4a':(typeof TC!='undefined'&&TC[ti||0])||'#8a7ab0',R=rng(b.length*9+(ti||0)*5+(hall?77:1));
 const st=hall?'#f8f4fc':b=='sky'?'#f6f2fc':b=='volcano'?'#8a7a76':b=='desert'?'#e6c08e':b=='snow'?'#e4eaf4':b=='night'?'#9290b0':b=='cave'?'#9894ae':b=='swamp'?'#b8b8a4':'#ece6da',gold='#e2b444',dk=sh(st,-.45);
 g.lineJoin='round';g.lineCap='round';eShadow(g,82,134,86,9,.45);
 // Treppe
 for(let k=0;k<3;k++){const w=78-k*8,y=124+k*4;rr(g,80-w/2-k*0,y,w,5,1.2);g.fillStyle=eLG(g,0,y,0,y+5,[sh(st,.12-k*.04),sh(st,-.22-k*.04)]);g.fill();g.strokeStyle=sh(st,-.55);g.lineWidth=.6;g.stroke()}
 if(hall){g.fillStyle=eLG(g,70,0,90,0,['#a82a3a','#d84a5a','#a82a3a']);g.fillRect(70,118,20,18);g.fillStyle=gold;g.fillRect(70,118,1,18);g.fillRect(89,118,1,18)}
 // Stylobat + Rueckwand
 rr(g,4,114,152,11,1.5);g.fillStyle=eLG(g,0,114,0,125,[sh(st,.15),sh(st,-.25)]);g.fill();g.strokeStyle=dk;g.lineWidth=.8;g.stroke();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(5,114.6,150,.8);
 g.fillStyle=eLG(g,10,0,150,0,[sh(st,-.08),sh(st,-.18),sh(st,-.3)]);g.fillRect(10,50,140,64);
 g.save();g.beginPath();g.rect(10,50,140,64);g.clip();g.strokeStyle=eRGBA(sh(st,-.5),.45);g.lineWidth=.6;for(let y=56;y<114;y+=8){g.beginPath();g.moveTo(10,y);g.lineTo(150,y);g.stroke();for(let x=10+((y/8)%2)*9;x<150;x+=18){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+8);g.stroke()}}
 g.fillStyle=eLG(g,0,50,0,66,['rgba(10,5,20,.45)','rgba(10,5,20,0)']);g.fillRect(10,50,140,16);g.restore();
 // Fenster (hoch, gewoelbt)
 for(const cx of[33,127]){g.fillStyle=sh(st,-.55);rr(g,cx-14,70,28,36,[14,14,1,1]);g.fill();eWin(g,cx,90,{frame:hall?gold:sh(st,-.3),lit,arch:1,sill:st});g.fillStyle=eRGBA(tc,.9);el(g,cx,74,2.4,2.4,gold)}
 // grosses Portal
 rr(g,56,78,48,46,[24,24,0,0]);g.fillStyle=eLG(g,56,0,104,0,[sh(st,.2),st,sh(st,-.3)]);g.fill();g.strokeStyle=dk;g.lineWidth=.8;g.stroke();
 g.strokeStyle=eRGBA(dk,.6);g.lineWidth=.6;g.beginPath();for(let k=0;k<9;k++){const a=Math.PI+k*Math.PI/8;g.moveTo(80+Math.cos(a)*19,102+Math.sin(a)*19);g.lineTo(80+Math.cos(a)*24,102+Math.sin(a)*24)}g.stroke();el(g,80,79.5,3.4,3,gold,'#8a6010');
 rr(g,61,83,38,41,[19,19,0,0]);g.fillStyle='#1e1428';g.fill();const dc=sh(tc,-.3);
 for(const s of[-1,1]){g.save();rr(g,61,83,38,41,[19,19,0,0]);g.clip();const x0=s<0?62:80.6;g.fillStyle=eLG(g,x0,0,x0+17.4,0,[sh(dc,.2),dc,sh(dc,-.25)]);g.fillRect(x0,84,17.4,40);
  g.strokeStyle=eRGBA(sh(dc,-.5),.7);g.lineWidth=.6;g.beginPath();for(let k=1;k<4;k++){g.moveTo(x0+k*4.35,84);g.lineTo(x0+k*4.35,124)}g.stroke();
  g.fillStyle=gold;g.fillRect(x0,100,17.4,1.6);g.fillRect(x0,114,17.4,1.6);for(let k=0;k<4;k++){el(g,x0+2.2+k*4.35,100.8,.7,.7,'#fff0b0');el(g,x0+2.2+k*4.35,114.8,.7,.7,'#fff0b0')}g.restore()}
 el(g,78,108,1.5,1.5,gold,'#6a4a10');el(g,82,108,1.5,1.5,gold,'#6a4a10');g.fillStyle='rgba(0,0,0,.3)';g.fillRect(80,84,.8,40);
 // Saeulen
 const cols=hall?[13,40,120,147]:[13,50,110,147];
 for(const x of cols){rr(g,x-6.5,111,13,4,1);g.fillStyle=hall?gold:sh(st,-.05);g.fill();g.strokeStyle=dk;g.lineWidth=.6;g.stroke();
  g.fillStyle=eLG(g,x-5,0,x+5,0,['#ffffff',sh(st,.05),st,sh(st,-.3)]);g.fillRect(x-5,56,10,56);for(let k=0;k<3;k++){g.fillStyle='rgba(120,110,150,.22)';g.fillRect(x-3.6+k*3,58,1.2,52)}g.strokeStyle=dk;g.lineWidth=.6;g.strokeRect(x-5,56,10,56);
  rr(g,x-7,51,14,5.5,1.2);g.fillStyle=eLG(g,0,51,0,56.5,hall?['#fff2a8',gold,'#a87820']:[sh(st,.25),sh(st,-.2)]);g.fill();g.stroke();for(const s of[-1,1])el(g,x+s*6,54,1.8,1.8,hall?gold:sh(st,.1),dk)}
 // Banner an den Aussensaeulen
 for(const x of[13,147]){g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.moveTo(x-5.5,60);g.lineTo(x+6.5,60);g.lineTo(x+6.5,98);g.lineTo(x+.5,93);g.lineTo(x-5.5,98);g.fill();
  g.fillStyle=eLG(g,x-6,0,x+6,0,[sh(tc,.3),tc,sh(tc,-.3)]);g.beginPath();g.moveTo(x-6,58);g.lineTo(x+6,58);g.lineTo(x+6,96);g.lineTo(x,91);g.lineTo(x-6,96);g.closePath();g.fill();
  g.fillStyle=gold;g.fillRect(x-7,56.5,14,2.2);g.fillRect(x-6,62,12,.8);g.fillRect(x-6,86,12,.8);const p=[];for(let i=0;i<10;i++){const a=i/10*E_TAU-1.5708,r=i%2?1.7:4;p.push(x+Math.cos(a)*r,74+Math.sin(a)*r)}poly(g,p,'#fff2b0',sh(gold,-.4))}
 // Gebaelk
 rr(g,0,40,160,12,1);g.fillStyle=eLG(g,0,40,0,52,[sh(st,.2),sh(st,-.15)]);g.fill();g.strokeStyle=dk;g.lineWidth=.8;g.stroke();
 g.fillStyle=eLG(g,0,44,0,49,[sh(tc,.2),sh(tc,-.25)]);g.fillRect(1,44,158,5);for(let x=6;x<158;x+=10){g.fillStyle=gold;g.fillRect(x,44,2,5)}g.fillStyle='rgba(255,255,255,.4)';g.fillRect(1,40.6,158,.8);
 g.fillStyle=eLG(g,0,52,0,58,['rgba(10,5,20,.4)','rgba(10,5,20,0)']);g.fillRect(10,52,140,6);
 if(hall){ // Kuppel + Tuermchen
  for(const x of[14,146]){rr(g,x-9,14,18,28,1);g.fillStyle=eLG(g,x-9,0,x+9,0,['#ffffff','#e8e2f2','#c0b8d4']);g.fill();g.strokeStyle=dk;g.stroke();rr(g,x-4,20,8,12,[4,4,0,0]);g.fillStyle=lit?'#ffd47a':'#8ac0ea';g.fill();g.strokeStyle=gold;g.stroke();
   poly(g,[x-11,15,x,-3,x+11,15],eLG(g,x-11,0,x+11,0,['#fff2a8',gold,'#9a6a18']),'#7a5010');el(g,x,-3.5,1.6,1.6,'#fff0b0','#7a5010')}
  g.beginPath();g.moveTo(40,40);g.bezierCurveTo(40,-8,120,-8,120,40);g.closePath();g.fillStyle=eLG(g,42,0,118,0,['#fff6c0','#f0c850','#c89020','#8a5a10']);g.fill();g.strokeStyle='#7a5010';g.lineWidth=.9;g.stroke();
  g.save();g.clip();g.strokeStyle='rgba(120,80,10,.55)';g.lineWidth=.8;for(let k=-3;k<=3;k++){g.beginPath();g.moveTo(80+k*12.5,40);g.quadraticCurveTo(80+k*7,16,80,14);g.stroke()}g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(64,24,5,9,-.4,0,E_TAU);g.fill();g.restore();
  poly(g,[75,0,76.5,-3.4,78.5,-1.4,80,-4,81.5,-1.4,83.5,-3.4,85,0],'#ffd84a','#7a5010');for(const x of[77,80,83])el(g,x,-.6,.7,.7,'#e8505a')}
 // Giebel
 const ay=hall?28:2;poly(g,[2,40,80,ay,158,40],eLG(g,0,ay,0,40,[sh(st,-.05),sh(st,-.25)]));
 g.save();poly(g,[2,40,80,ay,158,40]);g.clip();g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,ay,160,40);g.restore();
 g.strokeStyle=sh(tc,-.5);g.lineWidth=6.5;g.beginPath();g.moveTo(-1,42);g.lineTo(80,ay-3);g.lineTo(161,42);g.stroke();g.strokeStyle=hall?gold:tc;g.lineWidth=4.4;g.stroke();g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1;g.beginPath();g.moveTo(1,40);g.lineTo(80,ay-4.6);g.stroke();
 if(B.snow){g.strokeStyle='#ffffff';g.lineWidth=2.6;g.beginPath();g.moveTo(2,38.5);g.lineTo(80,ay-5.4);g.lineTo(158,38.5);g.stroke()}
 if(!hall){eEmblem(g,'gym',80,24,11,tc);for(const[x,y]of[[80,-3],[4,39],[156,39]]){poly(g,[x-3,y+2,x,y-3,x+3,y+2],gold,'#7a5010')}}
 else{eEmblem(g,'hall',80,36.5,4.4,tc)}
 // Feuerschalen
 for(const x of[40,120]){g.fillStyle='#3a3440';g.fillRect(x-1,114,2,10);poly(g,[x-6,112,x+6,112,x+3.5,116.5,x-3.5,116.5],eLG(g,x-6,0,x+6,0,['#8a8a96','#3a3a44']),'#1e1e26');el(g,x,108,7,7,'rgba(255,190,90,.25)');flame(g,x,109,3.4)}
 // Pflanzen / Schnee
 if(B.snow){for(const x of[13,50,110,147])el(g,x,50.5,7,1.6,'#ffffff');el(g,80,114,74,1.4,'#ffffff')}
 else if(b!='volcano'&&b!='cave'&&b!='desert'&&!hall){for(const x of[4,156]){for(let k=0;k<6;k++)eClump(g,x+(k%3-1)*3,110-(k>>1)*4,3.4,B.lf,R,.05)}}
 g.lineCap='butt'}

// ---------- Kleinobjekte ----------
function pMisc0(g,k,b){const B=BIO[b];g.lineJoin='round';g.lineCap='round';
 if(k=='c'){eShadow(g,17,29,13,3.6,.42);
  rr(g,5,13,22,15,2);g.fillStyle=eLG(g,5,0,27,0,['#c8843a','#a8662a','#7a4418']);g.fill();g.strokeStyle='#3e2410';g.lineWidth=.9;g.stroke();
  g.strokeStyle='rgba(60,30,10,.55)';g.lineWidth=.5;g.beginPath();g.moveTo(6,20);g.lineTo(26,20);g.moveTo(6,24.5);g.lineTo(26,24.5);g.stroke();
  rr(g,5,7,22,9,[6,6,1,1]);g.fillStyle=eLG(g,0,7,0,16,['#e8a858','#c07a34','#9a5a22']);g.fill();g.strokeStyle='#3e2410';g.lineWidth=.9;g.stroke();
  g.fillStyle='rgba(255,230,180,.45)';rr(g,7,8,10,2,1);g.fill();
  for(const x of[8.5,21.5]){g.fillStyle=eLG(g,x-1.6,0,x+1.6,0,['#fff0a0','#d8a030','#8a6010']);g.fillRect(x-1.6,7.5,3.2,20.5)}
  g.fillStyle=eLG(g,0,14.5,0,17,['#fff0a0','#c08a20']);g.fillRect(5,14.6,22,2.2);
  rr(g,13.2,13,5.6,7,1.4);g.fillStyle=eLG(g,13,0,19,0,['#fff6c0','#e0b030','#9a7010']);g.fill();g.strokeStyle='#5a3e08';g.lineWidth=.6;g.stroke();el(g,16,16,.9,.9,'#3a2408');g.fillStyle='#3a2408';g.fillRect(15.6,16,.8,2);
  eSpark(g,24,10,1.5,'#ffffff')}
 else if(k=='l'){eShadow(g,17,30.5,7,2.2,.4);const ir='#2e2a3a';
  rr(g,12,27,8,4,1.5);g.fillStyle=eLG(g,12,0,20,0,['#5a5468','#2a2634']);g.fill();
  g.fillStyle=eLG(g,14.6,0,17.4,0,['#6a6478','#2e2a3a','#1a1824']);g.fillRect(14.6,9,2.8,19);g.fillStyle='#4a4458';g.fillRect(13.6,17,4.8,1.4);
  g.strokeStyle=ir;g.lineWidth=.9;g.beginPath();g.moveTo(16,13);g.quadraticCurveTo(20.5,13,20.5,9.5);g.moveTo(16,13);g.quadraticCurveTo(11.5,13,11.5,9.5);g.stroke();
  el(g,16,4,9,9,'rgba(255,220,120,.28)');
  poly(g,[11.2,1,20.8,1,19.6,9,12.4,9],eLG(g,12,0,20,0,['#fffbe0','#ffe08a','#f8b84a']),ir);g.strokeStyle=ir;g.lineWidth=.6;g.beginPath();g.moveTo(16,1);g.lineTo(16,9);g.stroke();
  el(g,16,4.5,2.4,2.8,'#fffef0');poly(g,[10,1.4,16,-2,22,1.4],'#3a3448',ir);el(g,16,-2,1,1,'#5a5468');g.fillStyle=ir;g.fillRect(12,8.6,8,1.4);
  if(B.snow){el(g,16,-1.4,5,1.2,'#ffffff');el(g,16,27,4.4,1,'#ffffff')}}
 else if(k=='S'){eShadow(g,17,30,8,2.4,.38);g.fillStyle=eLG(g,14,0,18,0,['#a87a4e','#6a4426']);g.fillRect(14.2,15,3.6,15);
  rr(g,3.5,4,25,13,2);g.fillStyle='#4a2c16';g.fill();rr(g,4.5,5,23,11,1.5);g.fillStyle=eLG(g,0,5,0,16,['#e8c08a','#c89a62']);g.fill();
  g.strokeStyle='rgba(120,80,40,.35)';g.lineWidth=.5;g.beginPath();g.moveTo(5,8.5);g.lineTo(27,8.5);g.moveTo(5,12.5);g.lineTo(27,12.5);g.stroke();
  g.fillStyle='#5a3418';rr(g,8,7.4,14,1.6,.8);g.fill();rr(g,8,11,10,1.6,.8);g.fill();poly(g,[22,10.4,25,11.8,22,13.2],'#5a3418');
  for(const[x,y]of[[6,6.4],[26,6.4],[6,14.6],[26,14.6]])el(g,x,y,.6,.6,'#8a8a96');if(B.snow)el(g,16,4.2,12,1.4,'#ffffff')}
 else if(k=='W'){const c=sh(B.g,b=='snow'||b=='sky'?-.2:-.32),tr=b=='sky'||b=='night'?'#e2bc52':'#c8a050';g.fillStyle=sh(c,-.5);g.fillRect(0,-2,32,34);
  const blk=(x,y,w,h,t)=>{rr(g,x+.5,y+.5,w-1,h-1,1.6);g.fillStyle=eLG(g,x,y,x+w*.6,y+h,[sh(c,.22+t),sh(c,t),sh(c,-.16+t)]);g.fill();g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x+1.4,y+.9,w-2.8,.9);g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x+.9,y+1.4,.9,h-2.8);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x+1.4,y+h-1.6,w-2.8,.9)};
  blk(0,-2,16,12,.02);blk(16,-2,16,12,-.03);blk(-8,10,16,13,-.02);blk(8,10,16,13,.03);blk(24,10,16,13,-.01);
  const R=rng(b.length*3+7);for(let i=0;i<4;i++){const x=2+R()*28,y=R()*20;g.strokeStyle=eRGBA(sh(c,-.4),.5);g.lineWidth=.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+1.5,y+2.4);g.lineTo(x+.8,y+4);g.stroke()}
  rr(g,-1,23,34,9,1);g.fillStyle=eLG(g,0,23,0,32,[sh(c,-.05),sh(c,-.38)]);g.fill();g.fillStyle=tr;g.fillRect(0,23,32,1.3);g.fillStyle='rgba(255,250,210,.6)';g.fillRect(0,23,32,.4);
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,24.3,32,.8);for(const x of[8,24]){g.fillStyle=eRGBA(sh(c,-.5),.6);g.fillRect(x,25,.6,7)}
  g.fillStyle=eLG(g,0,28,0,32,['rgba(0,0,0,0)','rgba(0,0,0,.3)']);g.fillRect(0,28,32,4)}
 else if(k=='X'){eShadow(g,16,31,15,2.4,.3);rr(g,3,9,26,22,3);g.fillStyle=eLG(g,0,9,0,31,['#d85a68','#a8344a']);g.fill();g.strokeStyle='#6a1a2a';g.lineWidth=.8;g.stroke();
  g.strokeStyle='#ffd870';g.lineWidth=1.2;rr(g,5.5,11.5,21,17,2);g.stroke();g.strokeStyle='rgba(255,216,112,.5)';g.lineWidth=.5;rr(g,7.5,13.5,17,13,1.5);g.stroke();
  g.fillStyle='#ffe8a0';poly(g,[16,26,11,20,14,20,14,15,18,15,18,20,21,20],'#ffe08a','#a87a20');
  g.strokeStyle='#f0d8b0';g.lineWidth=.6;g.beginPath();for(let x=4;x<29;x+=2){g.moveTo(x,31);g.lineTo(x,33)}g.stroke()}
 else if(k=='R'){const c=b=='snow'?'#b4c2d6':b=='volcano'?'#5a4a4a':b=='desert'?'#c8986a':b=='cave'?'#6e6a84':b=='sky'?'#e8e4f4':'#a09a90',R=rng(b.length*5+1);eShadow(g,17,28,14,4,.45);
  eFacetRock(g,16,20,12,10,c,R,7);if(B.snow){eBlob(g,15,12.5,8,3,8,R,.4);g.fillStyle='#ffffff';g.fill()}else if(b=='meadow'||b=='forest'||b=='mountain'||b=='swamp'){for(let i=0;i<3;i++){el(g,9+i*3,13+i,2.6,1.3,'#5f9a4a');el(g,8.6+i*3,12.6+i,1.2,.6,'#9ad070')}}
  if(b=='volcano'){g.strokeStyle='rgba(255,120,30,.75)';g.lineWidth=.7;g.beginPath();g.moveTo(14,16);g.lineTo(17,21);g.lineTo(15,25);g.stroke()}if(b=='cave'){crystal(g,22,22,2.2,.3,'#a890ff')}}
 g.lineCap='butt'}

// ---------- Hallenboden ----------
function pFloor0(g,b,v){const B=BIO[b],base=sh(B.p,.06),c=v%2?sh(base,-.1):sh(base,.1),gold='#d8b050',R=rng(v*7+b.length*3+1);
 g.fillStyle=sh(c,-.45);g.fillRect(0,0,32,32);rr(g,.6,.6,30.8,30.8,1.6);g.fillStyle=eLG(g,0,0,32,32,[sh(c,.14),c,sh(c,-.1)]);g.fill();
 g.save();rr(g,.6,.6,30.8,30.8,1.6);g.clip();
 for(let i=0;i<3;i++){let x=R()*32,y=-2,cx=x;g.strokeStyle=eRGBA(i?sh(c,-.22):'#ffffff',i?.32:.35);g.lineWidth=i?.45:.6;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){const nx=cx+(R()-.5)*14,ny=y+7+R()*3;g.quadraticCurveTo((x+nx)/2+(R()-.5)*6,(y+ny)/2,nx,ny);x=nx;y=ny;cx=nx}g.stroke()}
 if(v%2){rr(g,4,4,24,24,1.5);g.strokeStyle=eRGBA(gold,.75);g.lineWidth=.8;g.stroke();rr(g,5.4,5.4,21.2,21.2,1);g.strokeStyle=eRGBA(sh(c,-.35),.5);g.lineWidth=.5;g.stroke();
  const p=[];for(let i=0;i<16;i++){const a=i/16*E_TAU-1.5708,r=i%2?2.2:6;p.push(16+Math.cos(a)*r,16+Math.sin(a)*r)}poly(g,p,eRGBA(gold,.55),eRGBA(sh(gold,-.4),.6));el(g,16,16,1.6,1.6,sh(B.p,.3),gold)}
 else{for(const[x,y]of[[16,0],[0,16],[32,16],[16,32]]){g.save();g.translate(x,y);g.rotate(.785);g.strokeStyle=eRGBA(gold,.45);g.lineWidth=.6;g.strokeRect(-3.5,-3.5,7,7);g.restore()}}
 g.fillStyle='rgba(255,255,255,.14)';g.beginPath();g.moveTo(0,12);g.lineTo(12,0);g.lineTo(17,0);g.lineTo(0,17);g.fill();g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.moveTo(0,22);g.lineTo(22,0);g.lineTo(24,0);g.lineTo(0,24);g.fill();g.restore();
 g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=.7;g.beginPath();g.moveTo(1.3,30);g.lineTo(1.3,1.3);g.lineTo(30,1.3);g.stroke();g.strokeStyle='rgba(0,0,0,.22)';g.beginPath();g.moveTo(30.7,2);g.lineTo(30.7,30.7);g.lineTo(2,30.7);g.stroke();
 for(const[x,y]of[[0,0],[32,0],[0,32],[32,32]]){g.save();g.translate(x,y);g.rotate(.785);g.fillStyle=eLG(g,-2,-2,2,2,['#fff0a8','#b08a30']);g.fillRect(-2,-2,4,4);g.restore()}}

// ---------- Fangkapsel (geschliffener Kristall in goldener Fassung mit Orbitring) ----------
function capsule(g,x,y,r,sup){g.save();g.translate(x,y);g.lineJoin='round';const cr=sup?'#7a5cf0':'#1fb5ac',cl=sup?'#d4c8ff':'#a6f4e8',cd=sh(cr,-.45),ol='#1b1830',gold=eLG(g,-r,-r,r,r,['#fff4b0','#e8b838','#a87418']);
 const ring=(front)=>{g.save();g.rotate(-.32);g.beginPath();g.ellipse(0,r*.05,r*1.02,r*.3,0,front?0:Math.PI,front?Math.PI:E_TAU);g.strokeStyle=ol;g.lineWidth=r*.2;g.stroke();g.strokeStyle=eLG(g,-r,0,r,0,['#fff0a0','#d8a030','#fff0a0','#a87418']);g.lineWidth=r*.11;g.stroke();g.restore()};
 ring(0);
 const P=[0,-r*.98,r*.6,-r*.5,r*.6,r*.32,0,r*.92,-r*.6,r*.32,-r*.6,-r*.5];
 poly(g,P,cr);g.save();poly(g,P);g.clip();
 poly(g,[-r*.6,-r*.5,0,-r*.98,0,r*.92,-r*.6,r*.32],eLG(g,-r*.6,0,0,0,[cl,sh(cr,.25)]));
 poly(g,[-r*.22,-r*.62,0,-r*.98,r*.22,-r*.62,r*.22,r*.5,0,r*.92,-r*.22,r*.5],eRGBA(sh(cr,.15),.85));
 poly(g,[r*.6,-r*.5,r*.22,-r*.62,r*.22,r*.5,r*.6,r*.32],cd);
 const q=g.createRadialGradient(0,r*.05,0,0,r*.05,r*.55);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);
 g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.moveTo(-r*.48,-r*.42);g.lineTo(-r*.3,-r*.62);g.lineTo(-r*.3,r*.1);g.lineTo(-r*.48,r*.2);g.fill();
 g.fillStyle=gold;g.fillRect(-r,-r*.12,2*r,r*.22);g.fillStyle='rgba(90,50,0,.5)';g.fillRect(-r,r*.1,2*r,r*.05);g.restore();
 poly(g,P,null,ol);g.lineWidth=r*.09;g.strokeStyle=ol;g.stroke();
 poly(g,[-r*.26,-r*.84,-r*.14,-r*1.08,0,-r*.9,r*.14,-r*1.08,r*.26,-r*.84,0,-r*.72],gold,ol);
 poly(g,[-r*.2,r*.78,0,r*1.02,r*.2,r*.78,0,r*.66],gold,ol);
 g.save();g.translate(0,0);g.rotate(.785);rr(g,-r*.17,-r*.17,r*.34,r*.34,r*.05);g.fillStyle=gold;g.fill();g.lineWidth=r*.06;g.strokeStyle=ol;g.stroke();rr(g,-r*.09,-r*.09,r*.18,r*.18,r*.03);g.fillStyle=sup?'#ff6a8a':'#ff5a5a';g.fill();g.restore();
 ring(1);eSpark(g,-r*.38,-r*.6,r*.18,'#ffffff');
 g.restore()}

// ---------- Requisiten (blockierend; 32 breit, y -12..32, Fuss bei (16,28)) ----------
const E_SC={meadow:'#a8a294',forest:'#8e9488',beach:'#c8bca8',cave:'#6e6a84',volcano:'#4a3e40',desert:'#d09a64',swamp:'#7a806e',mountain:'#9a98a2',snow:'#b4c2d6',night:'#6a6c88',sky:'#ece8f6'};
function eBarrel(g,x,y,w,h,c){rr(g,x-w/2,y-h,w,h,w*.3);g.fillStyle=eLG(g,x-w/2,0,x+w/2,0,[sh(c,.25),c,sh(c,-.4)]);g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.7;g.stroke();
 g.strokeStyle=eRGBA(sh(c,-.5),.6);g.lineWidth=.5;g.beginPath();for(let k=1;k<4;k++){const xx=x-w/2+k*w/4;g.moveTo(xx,y-h+1);g.quadraticCurveTo(xx+(xx-x)*.12,y-h/2,xx,y-1)}g.stroke();
 for(const t of[.2,.78]){g.fillStyle=eLG(g,x-w/2,0,x+w/2,0,['#9aa0aa','#5a606a','#3a3e46']);g.fillRect(x-w/2-.3,y-h*t-1,w+.6,1.8)}el(g,x,y-h+.8,w*.42,1.1,sh(c,-.1),sh(c,-.6))}
function eCrate(g,x,y,s,c){rr(g,x,y-s,s,s,1);g.fillStyle=eLG(g,x,y-s,x+s,y,[sh(c,.2),sh(c,-.2)]);g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.7;g.stroke();
 g.strokeStyle=sh(c,-.35);g.lineWidth=1.4;rr(g,x+1.2,y-s+1.2,s-2.4,s-2.4,.6);g.stroke();g.beginPath();g.moveTo(x+1.6,y-1.6);g.lineTo(x+s-1.6,y-s+1.6);g.stroke();g.fillStyle='rgba(255,240,210,.25)';g.fillRect(x+1,y-s+.6,s-2,.8)}
function eStoneBlock(g,x,y,w,h,c,R){const P=[x,y,x+w*.08,y-h*.85,x+w*.3,y-h,x+w*.78,y-h*.96,x+w,y-h*.7,x+w*.96,y];eRound(g,P,2);g.fillStyle=eLG(g,x,y-h,x+w,y,[sh(c,.25),c,sh(c,-.35)]);g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.7;g.stroke();
 g.strokeStyle=eRGBA(sh(c,-.5),.55);g.lineWidth=.5;g.beginPath();g.moveTo(x+w*.4,y-h*.9);g.lineTo(x+w*.5,y-h*.6);g.lineTo(x+w*.42,y-h*.3);g.stroke()}
function eMoss(g,x,y,w,R,c){for(let i=0;i<5;i++){const xx=x+R()*w,yy=y+R()*2;el(g,xx,yy,2+R()*1.6,1.1,eRGBA(c||'#5f9a4a',.9));el(g,xx-.5,yy-.4,1,.5,'#a6d878')}}
function pProp0(g,b,v,town){const B=BIO[b],R=rng(v*61+b.length*17+(town?999:3)),sc=E_SC[b]||'#a8a294',snow=B.snow;g.lineJoin='round';g.lineCap='round';v=v%6;
 const capSnow=(x,y,w)=>{if(snow){eBlob(g,x,y,w,w*.32,9,R,.3);g.fillStyle='#ffffff';g.fill();el(g,x+w*.3,y+w*.15,w*.4,.6,'rgba(150,180,220,.5)')}};
 if(town){
  if(v==0){if(b=='desert'){eShadow(g,17,29,14,3.5,.42);for(const[x,h,c]of[[9,17,'#c8743e'],[22,21,'#b0602e'],[15.5,13,'#d88a4e']]){g.fillStyle=eLG(g,x-6,0,x+6,0,[sh(c,.3),c,sh(c,-.35)]);g.beginPath();g.moveTo(x-2,28-h);g.quadraticCurveTo(x-7,28-h*.55,x-3,28);g.lineTo(x+3,28);g.quadraticCurveTo(x+7,28-h*.55,x+2,28-h);g.closePath();g.fill();g.strokeStyle=sh(c,-.55);g.lineWidth=.6;g.stroke();rr(g,x-2.6,26.5-h,5.2,2.2,1);g.fill();g.stroke();g.strokeStyle='rgba(255,240,200,.6)';g.lineWidth=.6;g.beginPath();g.moveTo(x-4,28-h*.45);g.lineTo(x+4,28-h*.45);g.stroke()}}
   else{const sky=b=='sky',st=sky?'#f4f0fa':sc;eShadow(g,17,29,15,4,.42);el(g,16,24,14.5,6,sh(st,-.45));g.fillStyle=eLG(g,1.5,0,30.5,0,[sh(st,.25),st,sh(st,-.35)]);g.beginPath();g.ellipse(16,22,14.5,6,0,0,Math.PI);g.lineTo(1.5,18);g.ellipse(16,18,14.5,6,0,Math.PI,0,true);g.closePath();g.fill();
    el(g,16,18,14.5,6,sky?'#e8c862':sh(st,.15),sh(st,-.5));el(g,16,18.4,12,4.6,sky?'#ffd870':eLG(g,4,14,28,22,[sh(B.lq,.3),sh(B.lq,-.15)]));
    if(sky){el(g,16,18,6,3,'rgba(255,240,170,.6)');flame(g,16,15,3.2)}else{g.fillStyle=eLG(g,14,0,18,0,[sh(st,.2),sh(st,-.3)]);g.fillRect(14.3,6,3.4,12);el(g,16,6,4,1.6,sh(st,.1),sh(st,-.5));g.strokeStyle='rgba(220,245,255,.85)';g.lineWidth=.9;g.beginPath();g.moveTo(16,4);g.quadraticCurveTo(12,-2,9,14);g.moveTo(16,4);g.quadraticCurveTo(20,-2,23,14);g.stroke();el(g,16,3.5,1.6,1.3,'rgba(230,248,255,.9)');for(const x of[9,23])el(g,x,15.5,2,.8,'rgba(255,255,255,.7)')}
    capSnow(9,13.5,4)}}
  else if(v==1){if(snow){eShadow(g,17,29,10,3,.35);el(g,16,22.5,9,7.5,eLG(g,7,15,25,30,['#ffffff','#d8e6f6']));el(g,16,11,6.5,6,eLG(g,10,5,22,17,['#ffffff','#d6e4f4']));el(g,16,1,4.8,4.4,eLG(g,11,-3,21,5,['#ffffff','#dae6f4']));
     g.fillStyle='#c83a3a';rr(g,10,4.2,12,2.6,1.2);g.fill();g.fillRect(18,5,2.6,7);el(g,14.4,0,.7,.7,'#1b1830');el(g,17.6,0,.7,.7,'#1b1830');poly(g,[16,1.6,21,2.4,16,2.8],'#f08a2a');for(const y of[9,12,15])el(g,16,y,.8,.8,'#2a2430');
     rr(g,11,-7,10,4,1);g.fillStyle='#2a2430';g.fill();rr(g,9.5,-3.6,13,1.6,.8);g.fill();g.strokeStyle='#6a4a2e';g.lineWidth=.9;g.beginPath();g.moveTo(9,11);g.lineTo(3,6);g.moveTo(23,11);g.lineTo(29,7);g.stroke()}
   else if(b=='beach'){eShadow(g,18,29,12,3,.35);g.strokeStyle='#e8e2d8';g.lineWidth=1.2;g.beginPath();g.moveTo(16,28);g.lineTo(17,0);g.stroke();
     for(let k=0;k<6;k++){g.fillStyle=k%2?'#ffffff':'#e84a5a';g.beginPath();g.moveTo(17,-9);g.quadraticCurveTo(17+Math.cos(Math.PI+k*Math.PI/6+.26)*12,-5,17+Math.cos(Math.PI+(k+1)*Math.PI/6)*15.5*1,1+Math.sin((k+1)*Math.PI/6)*0);g.lineTo(17+Math.cos(Math.PI+k*Math.PI/6)*15.5,1);g.closePath();g.fill()}
     g.strokeStyle='rgba(120,30,40,.5)';g.lineWidth=.6;g.beginPath();g.moveTo(1.5,1);g.quadraticCurveTo(17,-3,32.5,1);g.stroke();el(g,17,-9,1,1,'#e8e2d8');rr(g,3,22,14,5,1.5);g.fillStyle='#38a8d8';g.fill();g.fillStyle='#ffffff';g.fillRect(3,23.6,14,1)}
   else{eShadow(g,16,29,15,3,.38);const wd=b=='sky'?'#f2eefa':b=='night'?'#5a4a60':'#a8703e',ir=b=='sky'?'#e2bc52':'#2e2a34';
     for(const x of[5,27]){g.fillStyle=ir;g.fillRect(x-1,17,2,11);g.fillRect(x-1.5,27,3,1.2)}g.strokeStyle=ir;g.lineWidth=1;g.beginPath();g.moveTo(4,11);g.quadraticCurveTo(4,20,6,23);g.moveTo(28,11);g.quadraticCurveTo(28,20,26,23);g.stroke();
     for(let k=0;k<3;k++){rr(g,2,9+k*3.2,28,2.6,1);g.fillStyle=eLG(g,0,9+k*3.2,0,11.6+k*3.2,[sh(wd,.2),sh(wd,-.2)]);g.fill();g.strokeStyle=sh(wd,-.55);g.lineWidth=.5;g.stroke()}
     for(let k=0;k<2;k++){rr(g,1,19+k*2.8,30,2.4,1);g.fillStyle=eLG(g,0,19+k*2.8,0,21.4+k*2.8,[sh(wd,.3),sh(wd,-.1)]);g.fill();g.strokeStyle=sh(wd,-.55);g.stroke()}
     capSnow(16,18.5,10)}}
  else if(v==2){if(b=='volcano'){eShadow(g,17,29,13,3.4,.45);eBarrel(g,16,28,13,9,'#5a3e2e');poly(g,[6,19,26,19,28,15,20,14,19,10,13,10,12,14,3,15],'#5a5a66','#1e1e26');poly(g,[13,10,19,10,20,14,12,14],'#7a7a86');g.fillStyle='rgba(255,140,60,.8)';g.fillRect(7,18.2,18,.8);
     g.strokeStyle='#6a4a2e';g.lineWidth=1.4;g.beginPath();g.moveTo(22,8);g.lineTo(28,-4);g.stroke();rr(g,24,-8,8,4,1);g.fillStyle='#4a4a56';g.fill();el(g,9,22,3,3,'rgba(255,150,60,.3)');el(g,9,22,1,1,'#ffc060')}
   else{eShadow(g,17,29,14,3.6,.42);const c=b=='night'?'#6a4a5a':b=='sky'?'#c8a8e0':'#9a6232';eBarrel(g,9.5,28,11,15,c);eBarrel(g,22.5,28,11,13,sh(c,-.08));eBarrel(g,16,14.5,10,11,sh(c,.06));
     if(b=='beach'||b=='swamp'){g.strokeStyle='#c8b080';g.lineWidth=.8;g.beginPath();g.moveTo(3,22);g.quadraticCurveTo(16,26,29,20);g.stroke()}capSnow(16,4,5)}}
  else if(v==3){if(b=='beach'){eShadow(g,16,29,16,3.6,.4);g.save();g.translate(16,22);g.rotate(-.12);g.beginPath();g.moveTo(-15,-3);g.quadraticCurveTo(0,-6,15,-4);g.quadraticCurveTo(13,6,0,6);g.quadraticCurveTo(-13,6,-15,-3);g.fillStyle=eLG(g,0,-6,0,6,['#58a8d8','#2a6a9a']);g.fill();g.strokeStyle='#183a5a';g.lineWidth=.8;g.stroke();
      g.beginPath();g.moveTo(-13,-2.6);g.quadraticCurveTo(0,-5,13,-3.6);g.quadraticCurveTo(0,-1,-13,-2.6);g.fillStyle='#8a5a32';g.fill();g.fillStyle='#ffffff';g.fillRect(-14,0,28,1);g.strokeStyle='#c8a060';g.lineWidth=1.1;g.beginPath();g.moveTo(-4,-4);g.lineTo(8,-14);g.stroke();g.restore();
      g.strokeStyle='rgba(220,200,150,.8)';g.lineWidth=.4;for(let i=0;i<6;i++){g.beginPath();g.moveTo(18+i*2,26);g.lineTo(22+i*1.6,15);g.stroke();g.beginPath();g.moveTo(17,18+i*1.6);g.lineTo(31,17+i*1.8);g.stroke()}}
   else if(b=='cave'){eShadow(g,16,29,14,3,.45);g.strokeStyle='#4a4048';g.lineWidth=1.2;g.beginPath();g.moveTo(0,28.5);g.lineTo(32,28.5);g.stroke();poly(g,[3,14,29,14,26,26,6,26],eLG(g,3,0,29,0,['#8a8a96','#5a5a66','#3a3a44']),'#1e1e26');for(const x of[9,23]){el(g,x,27,3,3,'#3a3a44','#1e1e26');el(g,x,27,1,1,'#8a8a96')}
      for(let i=0;i<6;i++){const x=7+i*3.5,y=13-(i%3)*1.5;eFacetRock(g,x,y,2.4,2,i%2?'#7a7690':'#6a8ab8',R,5)}crystal(g,15,11,2.6,.2,'#a890ff');el(g,15,8,4,4,'rgba(170,150,255,.25)')}
   else{eShadow(g,17,29,15,3.6,.42);const c=b=='sky'?'#e8dcf4':b=='night'?'#7a6a6a':'#b88a52';eCrate(g,2,28,14,c);eCrate(g,15,28,12,sh(c,-.06));eCrate(g,6,15,11,sh(c,.05));
     g.fillStyle=eLG(g,24,0,32,0,['#e8d8b0','#b8a070']);g.beginPath();g.moveTo(22,28);g.quadraticCurveTo(21,19,24,16);g.lineTo(29,16);g.quadraticCurveTo(32,19,31,28);g.closePath();g.fill();g.strokeStyle='#8a7040';g.lineWidth=.6;g.stroke();g.beginPath();g.moveTo(23.5,17.5);g.lineTo(29.5,17.5);g.stroke();
     if(!snow&&b!='sky')for(let i=0;i<4;i++)el(g,9+i*2.2,4.6-(i%2),1.6,1.5,['#e84a3a','#f0a020','#8ad040','#e84a3a'][i]);capSnow(11,4.5,6)}}
  else if(v==4){if(b=='night'){eShadow(g,16,29,6,2,.4);for(const x of[3,29]){g.fillStyle='#2e2a3a';g.fillRect(x-1,-8,2,36);el(g,x,-8.5,1.6,1.6,'#4a4458')}g.strokeStyle='#2a2430';g.lineWidth=.5;g.beginPath();g.moveTo(3,-6);g.quadraticCurveTo(16,6,29,-6);g.stroke();
     for(let i=1;i<8;i++){const t=i/8,x=3+26*t,y=-6+12*4*t*(1-t)*1+1.4;el(g,x,y,3.4,3.4,'rgba(255,210,120,.25)');rr(g,x-1.2,y-1,2.4,3.2,1);g.fillStyle=['#ffd060','#ff8aa0','#8ae0ff'][i%3];g.fill()}}
   else{eShadow(g,16,29,11,3,.42);const pot=b=='sky'?'#f4f0fa':b=='desert'?'#c8743e':b=='snow'?'#8a9ab0':sc,tr=b=='sky'?'#e2bc52':sh(pot,-.3);
     g.fillStyle=eLG(g,5,0,27,0,[sh(pot,.3),pot,sh(pot,-.35)]);g.beginPath();g.moveTo(5,18);g.lineTo(27,18);g.lineTo(24.5,28);g.lineTo(7.5,28);g.closePath();g.fill();g.strokeStyle=sh(pot,-.6);g.lineWidth=.7;g.stroke();rr(g,4,16.5,24,3.2,1);g.fillStyle=tr;g.fill();g.stroke();
     if(b=='desert'){const c='#4f9e56';for(const[x,h]of[[12,12],[19,9]]){rr(g,x-3,17-h,6,h+1,3);g.fillStyle=eLG(g,x-3,0,x+3,0,[sh(c,.3),c,sh(c,-.4)]);g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.5;g.stroke()}leaf(g,12,6,1.6,0,'#ff7ab0')}
     else{const lc=snow?'#3f7f6a':b=='sky'?'#9ad0a0':B.lf;for(let i=0;i<9;i++){const a=Math.PI+i/8*Math.PI,x=16+Math.cos(a)*8,y=13+Math.sin(a)*7;eClump(g,x,y+3,4.2,lc,R,.05)}eClump(g,16,10,6,lc,R,.1);
      if(!snow)for(let i=0;i<7;i++){const x=8+R()*16,y=4+R()*11,c=b=='sky'?'#ffd860':['#ff7ab0','#fff07a','#ffffff','#ff9a5a'][i%4];for(let k=0;k<5;k++)el(g,x+Math.cos(k*1.26)*.9,y+Math.sin(k*1.26)*.9,.75,.75,c);el(g,x,y,.45,.45,'#f0a020')}capSnow(16,6,8)}}}
  else{if(b=='sky'||b=='meadow'||b=='night'||b=='mountain'){eShadow(g,17,29,10,3,.42);const st=b=='sky'?'#f4f0fa':b=='night'?'#8a8ca8':'#b8b2a4';
     rr(g,6,19,20,9,1.5);g.fillStyle=eLG(g,6,0,26,0,[sh(st,.25),sh(st,-.3)]);g.fill();g.strokeStyle=sh(st,-.6);g.lineWidth=.6;g.stroke();rr(g,5,18,22,2.4,1);g.fillStyle=b=='sky'?'#e2bc52':sh(st,.15);g.fill();g.stroke();
     const sc2=b=='sky'?'#e8c860':b=='night'?'#7ab0c0':'#8aa8a0';g.fillStyle=eLG(g,8,0,24,0,[sh(sc2,.35),sc2,sh(sc2,-.4)]);el(g,16,13,6,5.5,g.fillStyle);el(g,16,4.5,4.6,4.2,g.fillStyle);poly(g,[12.5,2,11.5,-3.5,14.6,1],sh(sc2,-.1));poly(g,[19.5,2,20.5,-3.5,17.4,1],sh(sc2,-.2));
     g.save();g.translate(10,10);g.rotate(-.6);el(g,0,0,4,1.8,sh(sc2,.1));g.restore();el(g,14.5,4,.7,.7,sh(sc2,-.5));el(g,17.5,4,.7,.7,sh(sc2,-.5));el(g,13.5,10,1.4,2.4,'rgba(255,255,255,.25)');g.fillStyle=sh(st,-.4);g.fillRect(10,22.5,12,1);capSnow(16,1,4)}
   else{eShadow(g,16,29,6,2,.4);g.fillStyle=eLG(g,14,0,18,0,['#a87a4e','#6a4426']);g.fillRect(14.4,12,3.2,17);const mc=b=='swamp'?'#5a7a5a':b=='volcano'?'#5a5a66':'#3a6ab0';
     rr(g,8.5,3,15,10,[5,5,1,1]);g.fillStyle=eLG(g,8,0,24,0,[sh(mc,.3),mc,sh(mc,-.35)]);g.fill();g.strokeStyle=sh(mc,-.6);g.lineWidth=.7;g.stroke();el(g,10.5,8,1,4,sh(mc,-.4));
     g.fillStyle='#e84a4a';g.fillRect(22.5,2,1,7);g.fillRect(22.5,2,4,2.6);g.fillStyle='#fff';rr(g,13,7,7,1.2,.5);g.fill();capSnow(16,3,8)}}}
 else{
  if(v==0){if(b=='desert'){eShadow(g,16,28,11,3,.35);g.fillStyle=eLG(g,8,0,24,0,['#fffaf0','#e6dcc6','#b8aa8a']);g.beginPath();g.moveTo(10,17);g.quadraticCurveTo(9,9,16,8);g.quadraticCurveTo(23,9,22,17);g.quadraticCurveTo(20,25,16,27);g.quadraticCurveTo(12,25,10,17);g.fill();g.strokeStyle='#8a7a5a';g.lineWidth=.6;g.stroke();
     for(const s of[-1,1]){g.strokeStyle='#e8dcc4';g.lineWidth=2.6;g.beginPath();g.moveTo(16+s*5,11);g.quadraticCurveTo(16+s*13,8,16+s*14,1);g.stroke();g.strokeStyle='#8a7a5a';g.lineWidth=.5;g.stroke();el(g,16+s*3.2,15,2,2.4,'#3a2a20')}el(g,14.8,22,.7,1,'#3a2a20');el(g,17.2,22,.7,1,'#3a2a20')}
   else if(b=='cave'){eShadow(g,16,29,12,3.2,.5);for(const[x,h,w]of[[9,22,5],[22,30,6.5],[15,15,4]]){g.fillStyle=eLG(g,x-w,0,x+w,0,['#8a86a0','#5a566e','#36344a']);g.beginPath();g.moveTo(x-w,28);g.quadraticCurveTo(x-w*.6,28-h*.5,x,28-h);g.quadraticCurveTo(x+w*.6,28-h*.5,x+w,28);g.closePath();g.fill();g.strokeStyle='#24222e';g.lineWidth=.6;g.stroke();g.strokeStyle='rgba(200,190,240,.35)';g.beginPath();for(let k=1;k<4;k++){const y=28-h*k/4;g.moveTo(x-w*(1-k/4)*.8,y);g.quadraticCurveTo(x,y+1,x+w*(1-k/4)*.5,y)}g.stroke()}el(g,22,-2,.8,1.2,'rgba(160,200,255,.8)')}
   else if(b=='beach'){eShadow(g,16,29,13,3,.35);eFacetRock(g,16,23,11,6,'#c8bca8',R,7);g.save();g.translate(14,15);g.rotate(-.35);g.fillStyle=eLG(g,-6,-4,6,5,['#fff2e8','#f0b8a0','#c88068']);g.beginPath();g.moveTo(-7,1);g.quadraticCurveTo(-4,-7,5,-4);g.quadraticCurveTo(9,0,4,4);g.quadraticCurveTo(-2,6,-7,1);g.fill();g.strokeStyle='#a86a58';g.lineWidth=.5;g.stroke();for(let k=0;k<4;k++){g.beginPath();g.arc(5,-1,1.5+k*1.6,2.2,4.2);g.stroke()}el(g,-3,1.5,2.4,1.1,'#ffd8c8');g.restore();
     g.save();g.translate(24,19);g.fillStyle='#ff8a5a';g.beginPath();for(let k=0;k<10;k++){const a=k*.628-1.57,r=k%2?1.2:3.4;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.restore()}
   else if(b=='sky'){eShadow(g,16,29,12,3,.32);rr(g,5,22,22,6,1);g.fillStyle=eLG(g,5,0,27,0,['#ffffff','#c8c0dc']);g.fill();g.strokeStyle='#9a92b8';g.lineWidth=.6;g.stroke();g.fillStyle=eLG(g,8,0,24,0,['#ffffff','#e6e0f2','#b0a8cc']);g.beginPath();g.moveTo(8,22);g.lineTo(8,6);g.lineTo(11,3);g.lineTo(14,7);g.lineTo(17,1);g.lineTo(20,6);g.lineTo(24,4);g.lineTo(24,22);g.closePath();g.fill();g.stroke();
     for(let k=0;k<3;k++){g.fillStyle='rgba(150,140,190,.35)';g.fillRect(10+k*5,7,2,15)}g.fillStyle='#e2bc52';g.fillRect(7,20,18,2);for(let i=0;i<5;i++)leaf(g,8+i*4,22-(i%2)*6,1.8,(i%2?1:-1)*.8,'#6ab86a')}
   else{const c=b=='volcano'?'#3a2a26':b=='swamp'?'#5a4a3a':b=='snow'?'#7a5a3a':'#8a5a36';eShadow(g,17,29,13,3.4,.42);
     g.fillStyle=eLG(g,4,0,28,0,[sh(c,.25),c,sh(c,-.4)]);g.beginPath();g.moveTo(5,17);g.lineTo(5,25);g.quadraticCurveTo(2,28,0.5,29);g.lineTo(8,28);g.quadraticCurveTo(16,30,24,28);g.lineTo(31,29);g.quadraticCurveTo(28,27,27,24);g.lineTo(27,17);g.closePath();g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.7;g.stroke();
     g.strokeStyle=eRGBA(sh(c,-.5),.6);g.lineWidth=.5;g.beginPath();for(let k=0;k<5;k++){g.moveTo(7+k*4.5,20);g.lineTo(7.5+k*4.5,27)}g.stroke();
     el(g,16,17,11,4.2,b=='volcano'?'#2a1e1c':'#d8b080',sh(c,-.5));for(let k=1;k<4;k++)el(g,16,17,k*2.6,k,null,eRGBA(b=='volcano'?'#ff7a2a':'#9a6a3a',b=='volcano'?.5:.8));el(g,16,17,.6,.4,'#7a4a2a');
     if(b=='volcano'){el(g,10,17,3,1.4,'rgba(255,120,40,.4)');g.strokeStyle='rgba(255,120,30,.7)';g.lineWidth=.6;g.beginPath();g.moveTo(9,21);g.lineTo(11,25);g.stroke()}
     else if(!snow){for(const[x,y,s]of[[25,24,2.6],[28,26,1.8],[7,26,2]]){g.fillStyle='#f4ead6';g.fillRect(x-.5,y,1,3);g.beginPath();g.ellipse(x,y+.2,s,s*.75,0,Math.PI,E_TAU);g.fillStyle=b=='night'?'#6ae0ff':'#c8743a';g.fill()}eMoss(g,6,15.5,8,R)}
     capSnow(16,15.5,11)}}
  else if(v==1){if(b=='cave'){eShadow(g,16,29,13,3.4,.5);el(g,16,18,14,12,'rgba(140,120,255,.18)');eFacetRock(g,16,25,12,5,'#4e4a62',R,7);const cc=['#a890ff','#6ad8f0','#c8b8ff'];for(let i=0;i<6;i++){const x=6+i*4,s=3+((i*7)%5)*.9;crystal(g,x,26,s,(i-2.5)*.18,cc[i%3])}crystal(g,16,25,6.5,0,'#b8a4ff');eSpark(g,13,8,1.6,'#ffffff')}
   else if(b=='sky'){eShadow(g,16,29,13,3,.25);for(const[x,y,r]of[[9,21,6],[23,21,6],[16,17,8],[12,13,5],[20,12,5.5]]){el(g,x+.8,y+1.4,r,r*.8,'rgba(150,140,200,.5)');const q=g.createRadialGradient(x-r*.4,y-r*.4,1,x,y,r);q.addColorStop(0,'#ffffff');q.addColorStop(1,'#d8d0f0');el(g,x,y,r,r*.8,q)}eSpark(g,22,8,1.8,'#ffe890');eSpark(g,8,14,1.2,'#ffe890')}
   else if(b=='desert'){eShadow(g,16,29,14,3,.35);for(let k=0;k<5;k++){const x=6+k*5;g.strokeStyle='#efe6d2';g.lineWidth=1.8;g.beginPath();g.moveTo(x,27);g.quadraticCurveTo(x-3+k*.6,15,x+4,8+k);g.stroke();g.strokeStyle='#9a8a6a';g.lineWidth=.4;g.stroke()}g.strokeStyle='#e6dcc6';g.lineWidth=2.6;g.beginPath();g.moveTo(3,26);g.quadraticCurveTo(16,23,30,26);g.stroke();g.strokeStyle='#9a8a6a';g.lineWidth=.5;g.stroke()}
   else{const c=b=='beach'?'#c8b8a0':b=='volcano'?'#2e2220':b=='swamp'?'#5a4a36':'#7a5034';eShadow(g,16,29,16,3.4,.42);
     g.save();g.translate(16,22);g.rotate(-.08);rr(g,-15,-5,28,10,5);g.fillStyle=eLG(g,0,-5,0,5,[sh(c,.3),c,sh(c,-.4)]);g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.7;g.stroke();
     g.strokeStyle=eRGBA(sh(c,-.5),.6);g.lineWidth=.5;g.beginPath();for(let k=0;k<3;k++){g.moveTo(-12,-2.5+k*2.5);g.quadraticCurveTo(0,-2+k*2.4,10,-2.6+k*2.5)}g.stroke();
     el(g,13,0,3.4,4.8,b=='volcano'?'#3a2a26':'#d8b080',sh(c,-.55));for(let k=1;k<3;k++)el(g,13,0,k*1.1,k*1.5,null,b=='volcano'?'rgba(255,120,40,.8)':'#9a6a3a');
     if(b=='beach'){g.strokeStyle=c;g.lineWidth=2.4;g.beginPath();g.moveTo(-8,-4);g.quadraticCurveTo(-9,-11,-4,-14);g.stroke()}else{g.strokeStyle=c;g.lineWidth=2.2;g.beginPath();g.moveTo(-6,-4);g.lineTo(-9,-10);g.stroke()}
     if(b=='volcano'){g.strokeStyle='rgba(255,120,30,.8)';g.lineWidth=.6;g.beginPath();g.moveTo(-10,1);g.lineTo(-5,-1);g.lineTo(2,2);g.stroke()}g.restore();
     if(!snow&&b!='beach'&&b!='volcano')eMoss(g,5,16.5,16,R);if(b=='forest'||b=='meadow'){for(const x of[8,12])leaf(g,x,17,2.4,-.3,'#5aa84a')}capSnow(15,17,13)}}
  else if(v==2){const c=b=='cave'?'#5e5a74':b=='volcano'?'#2a2228':b=='sky'?'#ece8f6':sc;eShadow(g,17,29,15,4,.48);const P=eFacetRock(g,16,19,14,11,c,R,8);
   if(b=='volcano'){g.strokeStyle='rgba(255,110,30,.35)';g.lineWidth=2.4;g.beginPath();g.moveTo(10,12);g.lineTo(14,18);g.lineTo(12,25);g.stroke();g.strokeStyle='#ffa040';g.lineWidth=.7;g.stroke();el(g,12,9,3,1.4,'rgba(200,180,255,.4)')}
   else if(b=='cave'){g.strokeStyle='rgba(140,220,255,.85)';g.lineWidth=.9;g.beginPath();g.moveTo(6,18);g.lineTo(11,15);g.lineTo(16,19);g.lineTo(22,14);g.stroke();crystal(g,22,14,3,.3,'#6ad8f0');crystal(g,20,15,2,-.4,'#a890ff')}
   else if(b=='sky'){g.strokeStyle='#e2bc52';g.lineWidth=.8;g.beginPath();g.moveTo(5,20);g.quadraticCurveTo(12,14,18,18);g.quadraticCurveTo(22,20,27,15);g.stroke()}
   else if(b=='desert'){g.save();g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip();for(let k=0;k<7;k++){g.fillStyle=k%2?'rgba(120,60,30,.16)':'rgba(255,230,190,.14)';g.fillRect(0,6+k*3.4,32,1.5)}g.restore()}
   else if(!snow)eMoss(g,8,9,14,R,b=='swamp'?'#6a9a4a':null);
   if(snow){eBlob(g,15,10,10,4,9,R,.35);g.fillStyle='#ffffff';g.fill();el(g,20,12,4,1,'rgba(150,180,220,.5)')}
   if(b=='meadow'||b=='mountain'){for(const x of[4,27]){eTuft(g,x,28,2,B.g,R)}}}
  else if(v==3){if(b=='desert'){eShadow(g,16,29,11,3,.38);const c='#4f9e56';el(g,16,20,10,9,eLG(g,6,0,26,0,[sh(c,.3),c,sh(c,-.4)]),sh(c,-.6));g.strokeStyle=eRGBA(sh(c,-.45),.7);g.lineWidth=.6;g.beginPath();for(let k=-3;k<=3;k++){g.moveTo(16+k*2.6,11.5);g.quadraticCurveTo(16+k*3.4,20,16+k*2.6,28.5)}g.stroke();
     g.fillStyle='rgba(255,250,220,.9)';for(let i=0;i<24;i++)g.fillRect(8+R()*16,13+R()*14,.5,.5);for(let k=0;k<6;k++)leaf(g,16,12,2.2,k*1.05,k%2?'#ff5a8a':'#ffd040');el(g,16,11.5,1.1,1.1,'#ffe8a0')}
   else if(b=='swamp'){eShadow(g,16,29,11,3,.35);for(let i=0;i<9;i++){const x=6+i*2.5,h=16+R()*12;g.strokeStyle=sh('#5a8a3a',(R()-.5)*.3);g.lineWidth=1.3;g.beginPath();g.moveTo(x,28);g.quadraticCurveTo(x+(R()-.5)*3,28-h*.6,x+(R()-.5)*4,28-h);g.stroke()}
     for(const x of[9,16,23]){const y=6+R()*6;rr(g,x-1.4,y,2.8,7,1.4);g.fillStyle=eLG(g,x-1.4,0,x+1.4,0,['#b07040','#6a3e1e']);g.fill()}}
   else if(b=='cave'){eShadow(g,16,29,12,3,.4);for(const[x,y,s,c]of[[9,24,4,'#6ae0ff'],[20,22,5.5,'#b090ff'],[14,27,3,'#8af0d0'],[25,27,3.2,'#6ae0ff']]){el(g,x,y-s*.3,s*2.4,s*2,eRGBA(c,.2));rr(g,x-s*.3,y-s*.2,s*.6,s*1.3,s*.25);g.fillStyle='#e8f0ff';g.fill();g.beginPath();g.ellipse(x,y,s*1.2,s,0,Math.PI,E_TAU);g.fillStyle=eLG(g,x-s,y-s,x+s,y,[sh(c,.4),c]);g.fill();for(let k=0;k<3;k++)el(g,x-s*.5+k*s*.5,y-s*.5,s*.14,s*.14,'#ffffff')}}
   else{const lc=b=='volcano'?'#5a3a2a':b=='sky'?'#a8d8a8':b=='snow'?'#3f7f6a':b=='beach'?'#3fae5a':B.lf;eShadow(g,16,29,14,3.6,.42);
     for(let i=0;i<9;i++){const a=Math.PI+i/8*Math.PI,x=16+Math.cos(a)*9,y=20+Math.sin(a)*8;eClump(g,x,y+3,5,lc,R,.02)}eClump(g,16,15,7,lc,R,.08);eClump(g,10,20,5,lc,R,0);eClump(g,22,20,5,lc,R,-.02);
     const fc=b=='volcano'?'#ff7a2a':b=='sky'?'#ffd860':b=='snow'?'#d83a4a':b=='beach'?'#ff5a7a':b=='night'?'#8af0ff':b=='desert'?'#ff7ab0':'#c83a5a';
     for(let i=0;i<9;i++){const x=7+R()*18,y=10+R()*14;if(b=='volcano'||b=='night'||b=='sky')el(g,x,y,2.2,2.2,eRGBA(fc,.3));if(b=='beach'){for(let k=0;k<5;k++)leaf(g,x,y,1.2,k*1.26,fc)}else{el(g,x+.3,y+.4,1.1,1.1,'rgba(0,0,0,.3)');el(g,x,y,1,1,fc);el(g,x-.3,y-.3,.35,.35,'#ffffff')}}capSnow(16,9,9)}}
  else if(v==4){const c=b=='volcano'?'#5a4a4a':b=='sky'?'#f4f0fa':b=='desert'?'#d8a870':b=='cave'?'#6e6a84':'#a8a49a';eShadow(g,16,29,15,3.6,.4);
   eStoneBlock(g,2,28,9,6,sh(c,-.1),R);rr(g,10,4,10,24,1);g.fillStyle=eLG(g,10,0,20,0,[sh(c,.3),c,sh(c,-.35)]);g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.7;g.stroke();
   g.fillStyle=sh(c,.2);g.beginPath();g.moveTo(10,4);g.lineTo(13,1);g.lineTo(16,4.5);g.lineTo(18,2);g.lineTo(20,4);g.lineTo(20,6);g.lineTo(10,6);g.fill();
   g.strokeStyle=eRGBA(sh(c,-.4),.6);g.lineWidth=.5;g.beginPath();for(const y of[10,16,22]){g.moveTo(10,y);g.lineTo(20,y)}g.stroke();rr(g,9,26,12,3,1);g.fillStyle=sh(c,-.15);g.fill();
   eStoneBlock(g,21,28,9,5,sh(c,-.05),R);g.save();g.translate(25,14);g.rotate(.5);rr(g,-3,-6,6,12,1);g.fillStyle=eLG(g,-3,0,3,0,[sh(c,.2),sh(c,-.3)]);g.fill();g.strokeStyle=sh(c,-.6);g.stroke();g.restore();
   if(b=='sky'){g.fillStyle='#e2bc52';g.fillRect(9.5,24.5,11,1.4)}if(b=='cave'){crystal(g,15,10,2.4,.2,'#a890ff')}
   if(!snow&&b!='volcano'&&b!='desert'&&b!='cave'){g.strokeStyle='#4a8a3a';g.lineWidth=.8;g.beginPath();g.moveTo(11,27);g.bezierCurveTo(19,22,11,16,18,9);g.stroke();for(let k=0;k<6;k++)leaf(g,12+(k%2)*5,25-k*3,1.7,k%2?1:-1,'#5aa84a')}capSnow(15,4,6)}
  else{if(b=='cave'){eShadow(g,16,29,8,2.6,.5);g.fillStyle=eLG(g,9,0,23,0,['#8a86a0','#5a566e','#34324a']);g.beginPath();g.moveTo(8,28);g.quadraticCurveTo(10,10,15,-8);g.lineTo(17,-8);g.quadraticCurveTo(22,10,24,28);g.closePath();g.fill();g.strokeStyle='#24222e';g.lineWidth=.6;g.stroke();
     g.strokeStyle='rgba(200,190,240,.35)';g.beginPath();for(let k=0;k<6;k++){const y=-4+k*5.5,w=1.6+k*1.2;g.moveTo(16-w,y);g.quadraticCurveTo(16,y+1.4,16+w*.7,y)}g.stroke();crystal(g,12,27,3,-.4,'#6ad8f0');el(g,16,-10,.8,1.3,'rgba(160,200,255,.85)')}
   else if(b=='beach'){eShadow(g,16,29,11,3,.35);g.strokeStyle='#4a4a52';g.lineWidth=2.4;g.beginPath();g.moveTo(16,27);g.lineTo(16,2);g.moveTo(10,5);g.lineTo(22,5);g.stroke();g.beginPath();g.moveTo(5,18);g.quadraticCurveTo(7,27,16,27);g.quadraticCurveTo(25,27,27,18);g.stroke();
     g.strokeStyle='#7a7a86';g.lineWidth=.8;g.beginPath();g.moveTo(15.4,25);g.lineTo(15.4,3);g.stroke();el(g,16,0,2.6,2.6,null,'#4a4a52');poly(g,[5,18,2.6,15,7.5,16],'#4a4a52');poly(g,[27,18,29.4,15,24.5,16],'#4a4a52');
     g.strokeStyle='#c8a060';g.lineWidth=.9;g.beginPath();g.moveTo(16,1);g.bezierCurveTo(24,4,24,12,19,14);g.bezierCurveTo(12,17,26,22,28,27);g.stroke();for(let i=0;i<3;i++)el(g,6+i*9,27.5,3,1,'#e8d8a8')}
   else if(b=='swamp'){eShadow(g,16,29,15,3.4,.42);const c='#4a3e30';for(const[x0,x1,h]of[[2,18,20],[12,30,16],[6,26,9]]){g.strokeStyle=sh(c,-.3);g.lineWidth=3.6;g.beginPath();g.moveTo(x0,28);g.bezierCurveTo(x0+2,28-h,x1-2,28-h,x1,28);g.stroke();g.strokeStyle=sh(c,.2);g.lineWidth=1.4;g.stroke()}eMoss(g,8,9,12,R,'#6a9a4a');for(let i=0;i<4;i++){const x=8+i*5;g.strokeStyle='rgba(140,170,110,.8)';g.lineWidth=.8;g.beginPath();g.moveTo(x,10+i%2*3);g.lineTo(x+.5,18+i*1.5);g.stroke()}}
   else{const c=b=='volcano'?'#3e3234':b=='sky'?'#ece8f6':b=='desert'?'#c8986a':sc,rc=b=='volcano'?'#ff8a3a':b=='sky'?'#ffd860':b=='night'?'#8af0ff':'#7ae0c8';eShadow(g,17,29,10,3,.45);
     const P=[8,28,7,10,10,0,16,-5,21,-1,24,9,24,28];eRound(g,P,3);g.fillStyle=eLG(g,7,0,24,0,[sh(c,.3),c,sh(c,-.4)]);g.fill();g.strokeStyle=sh(c,-.6);g.lineWidth=.8;g.stroke();
     el(g,15.5,10,6,7,eRGBA(rc,.22));g.strokeStyle=rc;g.lineWidth=1.1;g.beginPath();g.moveTo(15.5,4);g.lineTo(15.5,16);g.moveTo(12,7);g.lineTo(15.5,10);g.lineTo(19,7);g.moveTo(12.5,13.5);g.lineTo(18.5,13.5);g.stroke();g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=.4;g.stroke();
     g.strokeStyle=eRGBA(sh(c,-.45),.6);g.lineWidth=.5;g.beginPath();g.moveTo(9,20);g.lineTo(13,22);g.moveTo(20,18);g.lineTo(23,21);g.stroke();
     if(!snow&&b!='volcano'&&b!='sky'&&b!='desert'){eMoss(g,8,25,15,R);eMoss(g,8,-1,6,R)}capSnow(16,-3,7);for(const x of[5,27])if(b=='meadow'||b=='mountain'||b=='forest')eTuft(g,x,28.5,2,B.g,R)}}}
 g.lineCap='butt'}

// ===== Detail-Ebene: feine Einzelheiten ueber den Grundformen (Halme, Risse, Kiesel, Blattwerk, Rinde, Hausdetails) =====
function eAtop(g,fn){g.save();g.globalCompositeOperation='source-atop';fn();g.restore()}
function eLine(g,p,c,w){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
function ePeb(g,x,y,s,c){el(g,x+s*.3,y+s*.45,s,s*.65,'rgba(10,8,20,.28)');el(g,x,y,s,s*.72,c);el(g,x-s*.3,y-s*.25,s*.42,s*.22,'rgba(255,255,255,.5)')}
function eCrack(g,x,y,R,n,L,c){const p=[x,y];for(let i=0;i<n;i++){x+=(R()-.25)*L;y+=(R()-.4)*L;p.push(x,y)}eLine(g,p.map((q,i)=>q+(i%2?.5:.35)),'rgba(255,255,255,.25)',.45);eLine(g,p,c||'rgba(20,14,24,.6)',.6)}
function eFlower(g,x,y,r,c,mid){for(let k=0;k<5;k++)el(g,x+Math.cos(k*1.257)*r,y+Math.sin(k*1.257)*r,r*.72,r*.72,c);el(g,x,y,r*.5,r*.5,mid||'#f0b030')}
function eShroom(g,x,y,s,c){g.fillStyle='#f2ead8';g.fillRect(x-s*.25,y-s,s*.5,s);g.fillStyle=c;g.beginPath();g.arc(x,y-s,s,Math.PI,0);g.closePath();g.fill();el(g,x-s*.35,y-s*1.45,s*.22,s*.18,'rgba(255,255,255,.8)');el(g,x+s*.4,y-s*1.25,s*.16,s*.14,'rgba(255,255,255,.8)')}
function eBird(g,x,y,c,s){s=s||1;el(g,x,y,2.3,1.7,c);el(g,x+1.9*s,y-1.5,1.35,1.3,c);el(g,x+.2*s,y+.5,1.5,1,sh(c,.45));poly(g,[x-1.6*s,y-.4,x-4.4*s,y-1.4,x-4*s,y+.4,x-1.6*s,y+.9],sh(c,-.3));poly(g,[x+3*s,y-1.7,x+4.6*s,y-1.2,x+3*s,y-.8],'#f0a030');el(g,x+2.2*s,y-1.8,.38,.38,'#18141e');el(g,x-.5*s,y-.2,1.4,.9,sh(c,-.25),null,-.4*s);g.strokeStyle='#5a4030';g.lineWidth=.45;g.beginPath();g.moveTo(x-.3,y+1.5);g.lineTo(x-.3,y+2.6);g.moveTo(x+.8,y+1.5);g.lineTo(x+.8,y+2.6);g.stroke()}

// ---------- Boden ----------
function pGround(g,b,v,col){pGround0(g,b,v,col);if(col)return;const B=BIO[b],c=B.g,R=rng(v*311+b.length*77+19),P=()=>4+R()*24;g.lineCap='round';g.lineJoin='round';
 if(B.tuft||b=='swamp'||b=='mountain'||b=='night'){
  for(let i=0;i<18;i++){const x=P(),y=P(),h=1.5+R()*1.6,l=(R()-.5)*1.6;g.lineWidth=.55;g.strokeStyle=eRGBA(sh(c,-.26),.7);g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y-h);g.moveTo(x+.9,y);g.lineTo(x+1.4-l*.5,y-h*.8);g.stroke();g.strokeStyle=eRGBA(sh(c,.34),.7);g.beginPath();g.moveTo(x-.8,y+.1);g.lineTo(x-1.2+l*.4,y-h*.7);g.stroke()}
  for(let i=0;i<3;i++)ePeb(g,P(),P(),.5+R()*.5,sh('#b8b0a0',(R()-.5)*.2));
  for(let i=0;i<2;i++){const x=P(),y=P();for(let k=0;k<3;k++)el(g,x+Math.cos(k*2.09-1.57)*.75,y+Math.sin(k*2.09-1.57)*.75,.7,.7,sh(c,k?-.14:.16));el(g,x,y,.22,.22,sh(c,-.4))}
  if(b=='meadow'){if(v==0){const x=9+R()*14,y=10+R()*12;g.strokeStyle='#4a8a3a';g.lineWidth=.5;g.beginPath();g.moveTo(x,y+3.4);g.lineTo(x,y);g.stroke();el(g,x,y,1.5,1.5,'rgba(255,255,255,.55)');for(let k=0;k<8;k++)el(g,x+Math.cos(k*.785)*1.1,y+Math.sin(k*.785)*1.1,.3,.3,'#ffffff');el(g,x,y,.4,.4,'#e8e0c0');eFlower(g,x+7,y+5,.8,'#ffffff');eFlower(g,x-5,y+7,.7,'#ffd0e4')}
   if(v==3){eFlower(g,9,11,.75,'#b8a0f0','#fff0a0')}}
  if(b=='forest'){for(let i=0;i<5;i++){const x=P(),y=P(),a=R()*3;eLine(g,[x,y,x+Math.cos(a)*2.2,y+Math.sin(a)*2.2],eRGBA('#7a5a34',.7),.5)}
   if(v==0){eShroom(g,21,12,1.2,'#d84a4a');eShroom(g,23,12.6,.8,'#d84a4a')}if(v==1){el(g,11,23,1,1.2,'#a8743a');el(g,11,22.3,1.05,.55,'#6a4424');el(g,10.7,23.2,.3,.4,'rgba(255,240,200,.6)')}}
  if(b=='swamp'){for(let i=0;i<(v&1);i++){const x=P(),y=P();el(g,x,y,1.3,.7,eRGBA('#2e4438',.7));g.strokeStyle='rgba(200,230,210,.6)';g.lineWidth=.4;g.beginPath();g.arc(x,y,.7,3.4,5.2);g.stroke()}for(let i=0;i<4;i++)el(g,P(),P(),1.2,.7,eRGBA('#86a84e',.65))}
  if(b=='mountain'){for(let i=0;i<2;i++){const x=P(),y=P();poly(g,[x-1.2,y+.6,x-.3,y-1,x+1,y-.5,x+1.3,y+.6],'#b8b4ac');poly(g,[x-.3,y-1,x+.2,y+.6,x-1.2,y+.6],'#dcd8d0')}if(v==0)eFlower(g,20,10,.85,'#ffffff','#e8d870')}
  if(b=='night'){if(v==0){el(g,20,20,2.6,2.6,'rgba(120,230,255,.18)');eShroom(g,20,21,1.1,'#6ae0ff')}if(v==2){el(g,11,12,2.2,2.2,'rgba(190,150,255,.18)');eShroom(g,11,13,.9,'#b090ff')}}}
 else if(b=='beach'||b=='desert'){for(let i=0;i<30;i++){const x=P(),y=P();g.fillStyle=i%3?eRGBA(sh(c,-.34),.6):'rgba(255,255,255,.7)';g.fillRect(x,y,.45,.45)}
  for(let i=0;i<3;i++)ePeb(g,P(),P(),.45+R()*.45,i%2?'#d8cfc0':'#a89a88');
  if(b=='beach'){if(v==0){g.strokeStyle='#5a9a54';g.lineWidth=.8;g.beginPath();g.moveTo(8,20);g.bezierCurveTo(11,17,13,23,17,19);g.stroke();el(g,12,19.6,.7,.5,'#7ab86a');g.strokeStyle='#c89a8a';g.lineWidth=.5;g.beginPath();g.arc(22,11,1.3,0,5);g.arc(22,11,.6,5,9);g.stroke();el(g,22,11,1.5,1.5,'rgba(255,236,224,.55)')}
   if(v==3){for(let k=0;k<5;k++){g.fillStyle=eRGBA(sh(c,-.3),.6);g.fillRect(6+k*2.4,26-k*1.1,.6,.6);g.fillRect(6.8+k*2.4,27-k*1.1,.6,.6)}}}
  else{if(v==0){eCrack(g,7,10,R,4,4,eRGBA(sh(c,-.45),.6));eCrack(g,16,22,R,3,4,eRGBA(sh(c,-.45),.6))}if(v==1){for(let k=0;k<5;k++)eLine(g,[21,22,21+(k-2)*1.3,22-3.2-R()*1.5],eRGBA('#a8843e',.85),.5)}}}
 else if(b=='cave'||b=='volcano'){const vo=b=='volcano';eCrack(g,5+R()*8,6+R()*10,R,4,4);eCrack(g,14+R()*8,18+R()*8,R,3,3.5);
  for(let i=0;i<5;i++)ePeb(g,P(),P(),.5+R()*.7,vo?(i%2?'#4a3634':'#7a5e58'):(i%2?'#7e7a94':'#4c4a5e'));
  for(let i=0;i<10;i++){const x=P(),y=P();g.fillStyle=i%2?'rgba(10,8,16,.5)':eRGBA(sh(c,.4),.55);g.fillRect(x,y,.45,.45)}
  if(vo){for(let i=0;i<(v&1);i++){const x=P(),y=P();el(g,x,y,1.5,1.5,'rgba(255,120,30,.22)');el(g,x,y,.4,.4,'#ffb040')}if(v==0){for(let i=0;i<8;i++)el(g,20+(R()-.5)*7,12+(R()-.5)*4,.9,.5,eRGBA('#2a1e1e',.45))}}
  else{if(v==0)for(let i=0;i<3;i++){const x=P(),y=P();poly(g,[x,y-1.4,x+.6,y,x,y+.5,x-.6,y],'#c8bcff');el(g,x,y,1.6,1.6,'rgba(160,140,255,.14)')}
   if(v==2){el(g,21,11,2.6,1.3,eRGBA('#2a3a66',.75));el(g,21,11.2,2.1,.9,'#3a5a96');g.strokeStyle='rgba(200,220,255,.7)';g.lineWidth=.4;g.beginPath();g.arc(21,11,1.3,3.5,5);g.stroke()}}}
 else if(b=='snow'){for(let i=0;i<6;i++){const x=P(),y=P(),r=1.8+R()*2;g.lineWidth=.6;g.strokeStyle='rgba(126,160,210,.5)';g.beginPath();g.arc(x,y,r,.4,2.6);g.stroke();g.strokeStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x,y-.3,r,3.6,5.8);g.stroke()}
  for(let i=0;i<8;i++){g.fillStyle='#ffffff';g.fillRect(P(),P(),.5,.5)}
  if(v==0){eLine(g,[9,24,14,22.4,13,20.8],'#7a5a3a',.6);eLine(g,[14,22.4,17,22.6],'#7a5a3a',.5);for(let k=0;k<4;k++)eLine(g,[15+k*.5,22.5,15.6+k*.6,21.2+k%2],'#3f7f6a',.45)}
  if(v==2)for(let k=0;k<3;k++){const x=20+k*2.6,y=10+k*3.6+(k%2)*1.5;el(g,x,y,.85,.7,'rgba(110,146,196,.6)');for(const a of[-.8,0,.8])el(g,x+Math.sin(a)*1.1,y-1.1+Math.abs(a)*.3,.32,.38,'rgba(110,146,196,.6)')}}
 else if(b=='sky'){for(let i=0;i<7;i++){const x=P(),y=P();el(g,x,y,.4,.4,'#f0cc60');if(i<2)eSpark(g,x,y,.9,'#fff6d0')}
  for(let i=0;i<4;i++){const x=P(),y=P(),r=1.4+R()*1.4;g.lineWidth=.55;g.strokeStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(x,y,r,2.6,5.6);g.stroke();g.strokeStyle='rgba(150,140,210,.4)';g.beginPath();g.arc(x+.4,y+.5,r,.2,2.2);g.stroke()}
  if(v==0){g.strokeStyle='rgba(214,170,70,.55)';g.lineWidth=.5;g.beginPath();g.arc(16,16,3.6,0,E_TAU);g.stroke();g.beginPath();for(let k=0;k<4;k++){const a=k*1.571+.4;g.moveTo(16+Math.cos(a)*1.4,16+Math.sin(a)*1.4);g.lineTo(16+Math.cos(a)*3.6,16+Math.sin(a)*3.6)}g.stroke();el(g,16,16,.7,.7,'#f0cc60')}}
 g.lineCap='butt'}

// ---------- Wege ----------
function ePath(g,b,v,m){ePath0(g,b,v,m);const B=BIO[b],c=B.p,st=B.ps||'dirt',R=rng(v*71+m*13+b.length*5+3),P=()=>6+R()*20;g.save();eTrace(g,eShape(m,11,1));g.clip();g.lineCap='round';g.lineJoin='round';
 if(st=='sand'){for(let i=0;i<9;i++){const x=P(),y=P(),L=3+R()*4;g.strokeStyle=eRGBA('#8a6a44',.5);g.lineWidth=.4;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+L/2,y-.6,x+L,y+.2);g.stroke()}
  for(let i=0;i<2;i++){const x=P(),y=P();el(g,x,y,1.1,.7,'#a8845a','#7a5a38');el(g,x,y,.4,.25,'#7a5a38')}
  for(let i=0;i<3;i++){const x=P(),y=P();el(g,x,y,2.6,.9,eRGBA('#f2dfa6',.8));el(g,x-.5,y-.2,1.2,.4,'rgba(255,250,230,.6)')}}
 else if(st=='cobble'||st=='flag'){for(let i=0;i<8;i++)el(g,P(),P(),.9+R()*.6,.55,eRGBA(b=='volcano'?'#2a1a18':b=='cave'?'#3e5a6a':'#5a8a52',.7));
  eCrack(g,P(),P(),R,3,2.6,eRGBA(sh(c,-.55),.6));if(v&1)eCrack(g,P(),P(),R,2,2.6,eRGBA(sh(c,-.55),.6));
  for(let i=0;i<10;i++){g.fillStyle=i%2?eRGBA(sh(c,.45),.6):eRGBA(sh(c,-.5),.5);g.fillRect(P(),P(),.45,.45)}
  if(b=='volcano')for(let i=0;i<2;i++){const x=P(),y=P();el(g,x,y,1.3,1.3,'rgba(255,120,30,.22)');el(g,x,y,.35,.35,'#ffb040')}
  if(b=='desert')for(let i=0;i<3;i++)el(g,P(),P(),2,.7,eRGBA('#edc27b',.7));
  if(b=='night'&&v&1){const x=P(),y=P();el(g,x,y,1.8,1.8,'rgba(120,230,255,.16)');el(g,x,y,.4,.4,'#8af0ff')}}
 else if(st=='marble'){for(let i=0;i<2;i++){const x=P(),y=P();g.strokeStyle='rgba(150,140,180,.45)';g.lineWidth=.4;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+2,y-2,x+3,y+2,x+6,y+.5);g.moveTo(x+3,y+.3);g.lineTo(x+4,y+2.4);g.stroke()}
  for(let i=0;i<3;i++)eSpark(g,P(),P(),.8,'rgba(255,246,208,.9)');for(let i=0;i<5;i++){g.fillStyle='rgba(214,170,70,.6)';g.fillRect(P(),P(),.4,.4)}}
 else{const sn=st=='snow';for(let i=0;i<24;i++){g.fillStyle=sn?(i%2?'rgba(126,160,210,.5)':'#ffffff'):i%3?eRGBA(sh(c,-.36),.55):eRGBA(sh(c,.4),.6);g.fillRect(P(),P(),.45,.45)}
  if(!sn)for(let i=0;i<4;i++)ePeb(g,P(),P(),.5+R()*.6,st=='mud'?'#8a8270':i%2?'#cfc8ba':'#9a9284');
  if(st=='dirt'){eCrack(g,P(),P(),R,3,2.6,eRGBA(sh(c,-.4),.5));if(B.tuft&&v&1){const x=P(),y=P();eTuft(g,x,y,1,B.g,R,3)}
   if(b=='forest'){const x=P(),y=P(),a=R()*3;el(g,x,y,1.6,.8,'#c9843a',null,a);el(g,x,y,1.2,.15,'#8a5424',null,a)}}
  if(st=='gravel')for(let i=0;i<5;i++)ePeb(g,P(),P(),.4+R()*.4,i%2?'#e0dcd2':'#8e8a80');
  if(st=='mud')for(let i=0;i<3;i++){const x=P(),y=P();g.strokeStyle='rgba(210,220,200,.5)';g.lineWidth=.4;g.beginPath();g.arc(x,y,.7,0,E_TAU);g.stroke()}
  if(sn){for(let i=0;i<4;i++){const x=P(),y=P(),r=1.5+R()*1.5;g.lineWidth=.55;g.strokeStyle='rgba(126,160,210,.5)';g.beginPath();g.arc(x,y,r,.4,2.6);g.stroke()}for(let i=0;i<2;i++)eSpark(g,P(),P(),.8,'#ffffff')}}
 g.restore();g.lineCap='butt'}

// ---------- Wasser / Lava ----------
function eLiquid(g,b,v,m,fr){eLiquid0(g,b,v,m,fr);const B=BIO[b],lava=B.lava,Pp=eShape(m,13,1),runs=eRuns(Pp),R=rng(v*91+m*7+b.length*3+11),P=()=>7+R()*18;g.lineCap='round';g.lineJoin='round';
 g.save();eTrace(g,Pp);g.clip();
 if(lava){for(let i=0;i<2;i++){const x=P(),y=P(),s=1.4+R();poly(g,[x-s,y+.3,x-s*.3,y-s*.6,x+s*.8,y-s*.3,x+s,y+s*.5,x-s*.2,y+s*.7],'#3a160c','rgba(255,170,70,.7)')}
  for(let i=0;i<4;i++){const x=P(),y=P()-fr*.8;el(g,x,y,1.3,1.3,'rgba(255,240,150,.3)');el(g,x,y,.38,.38,'#fffbe0')}}
 else{for(let i=0;i<3;i++){const x=P(),y=P(),s=1.1+R()*1.3;el(g,x,y,s,s*.62,eRGBA(sh(B.lq,-.5),.38));el(g,x-s*.25,y-s*.2,s*.5,s*.22,eRGBA(sh(B.lq,.35),.4))}
  const x=9+R()*14,y=9+R()*14,r=1.8+fr*1.1;g.lineWidth=.55;g.strokeStyle='rgba(255,255,255,'+(.6-fr*.14)+')';g.beginPath();g.ellipse(x,y,r,r*.5,0,0,E_TAU);g.stroke();if(fr){g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.ellipse(x,y,r*.5,r*.25,0,0,E_TAU);g.stroke()}
  for(let i=0;i<3;i++){const bx=P(),by=P();g.strokeStyle='rgba(255,255,255,.65)';g.lineWidth=.35;g.beginPath();g.arc(bx,by,.5+(i%2)*.25,0,E_TAU);g.stroke()}
  if(b=='swamp')for(let i=0;i<3;i++){const sx=P(),sy=P();g.strokeStyle='rgba(120,170,90,.7)';g.lineWidth=.5;g.beginPath();g.moveTo(sx,sy);g.bezierCurveTo(sx+1.5,sy-1,sx+2.5,sy+1,sx+4,sy);g.stroke()}}
 g.restore();
 if(!lava){const sc=b=='snow'?'#dce8f6':b=='sky'?'#f4f0fa':b=='cave'?'#7e7a94':b=='night'?'#6a7088':b=='desert'||b=='beach'?'#c8b494':'#aaa69a';
  eEdgePts(runs,2,(x,y,nx,ny)=>{const h=hsh(Math.round(x*2)+7,Math.round(y*2)+3,m+b.length*3);if(h>.13||x<3||x>29||y<3||y>29)return;const s=.8+h*7;ePeb(g,x-nx*1.3,y-ny*1.3,s,sh(sc,(h*40%1-.5)*.2));if(h<.06)ePeb(g,x-nx*2.6+1.2,y-ny*2.6+.6,s*.55,sh(sc,-.12))})}
 g.lineCap='butt'}

// ---------- Hohes Gras ----------
function pGrass(g,b,fr,v){pGrass0(g,b,fr,v);const B=BIO[b],st=B.gs||'blade';if(st=='crystal')return;const R=rng(v*47+b.length*11+5),c=st=='ember'?'#6e4030':B.en,sw=fr?.5:-.4;g.lineCap='round';
 eAtop(g,()=>{for(let i=0;i<22;i++){const x=2+R()*28,y=14+R()*17,h=3+R()*3;g.lineWidth=.5;g.strokeStyle=eRGBA(sh(c,i%2?.5:-.42),.55);g.beginPath();g.moveTo(x,y);g.lineTo(x+sw,y-h);g.stroke()}
  if(st!='ember'&&st!='dry'&&st!='dune')for(let i=0;i<4;i++){const x=3+R()*26,y=12+R()*14;el(g,x,y,.75,.75,'rgba(220,244,255,.9)');el(g,x-.25,y-.25,.28,.28,'#ffffff')}});
 g.lineCap='butt'}

// ---------- Baeume ----------
function eTreeBase(g,b,R,x,y,w){const B=BIO[b];
 if(B.snow){el(g,x,y+.6,w+3,1.6,'#ffffff');el(g,x+2,y+1.2,w+1,.8,'rgba(160,190,230,.5)');eSpark(g,x-w,y,.9,'#ffffff');return}
 if(B.tuft||b=='swamp'||b=='mountain'||b=='night'){eTuft(g,x-w-1.5,y+1.6,1.25,B.en,R,3);eTuft(g,x+w+2,y+2,1.1,B.en,R,3);
  if(b=='forest'){eShroom(g,x+w+5.5,y+1.6,1.3,'#d84a4a')}else if(b=='meadow'){eFlower(g,x-w-5,y+1,.9,'#ffffff');eFlower(g,x+w+6,y+.6,.8,'#ffe070','#e08a20')}else if(b=='night'){el(g,x-w-5,y,2.4,2.4,'rgba(120,230,255,.2)');eShroom(g,x-w-5,y+1.4,1.2,'#6ae0ff')}else if(b=='swamp'){el(g,x+w+5,y+1,1.6,.9,'#86a84e')}else ePeb(g,x+w+5.5,y+1,1,'#c8c4bc')}
 else{ePeb(g,x-w-2.5,y+1.2,1.1,b=='volcano'?'#4a3634':b=='cave'?'#6e6a84':'#c8b494');ePeb(g,x+w+3.5,y+1.6,.8,b=='volcano'?'#6a4e48':b=='cave'?'#8a86a0':'#a8947a');ePeb(g,x+w+1.2,y+2.2,.55,'#8a8078')}}
function eBark(g,R,x0,x1,y0,y1,c,n){for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0),L=1.6+R()*2.4;eLine(g,[x,y,x+(R()-.5)*.8,y+L],eRGBA(sh(c,i%3?-.55:.4),.6),.55)}}
function eKnot(g,x,y,c){el(g,x,y,1.5,1.9,sh(c,-.3));el(g,x,y,1,1.35,sh(c,-.68));g.strokeStyle=eRGBA(sh(c,.35),.6);g.lineWidth=.45;g.beginPath();g.arc(x,y,1.55,3.3,5.2);g.stroke()}
function pTree(g,b,v){pTree0(g,b,v);const B=BIO[b],st=B.tr[v%B.tr.length],R=rng(v*53+b.length*29+7),lf=B.lf;g.lineCap='round';g.lineJoin='round';
 if(st=='oak'||st=='lamp'){const tc=st=='lamp'?'#3a2e3e':b=='swamp'?'#5a4a3a':'#7a5034';
  eAtop(g,()=>{for(let i=0;i<90;i++){const x=3+R()*42,y=1+R()*39,s=1.2+R()*1.3;g.lineWidth=.65;g.strokeStyle=eRGBA(sh(lf,-.52),.55);g.beginPath();g.arc(x,y,s,.3,2.6);g.stroke();if(x+y*1.1<50+R()*10){g.strokeStyle=eRGBA(sh(lf,.55),.6);g.beginPath();g.arc(x,y+.3,s,3.5,5.7);g.stroke()}}
   for(let i=0;i<16;i++){const x=6+R()*34,y=4+R()*30,lt=x+y<42;g.save();g.translate(x,y);g.rotate(R()*6);g.fillStyle=eRGBA(sh(lf,lt?.5:-.42),.6);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(1,-.9,0,-2.2);g.quadraticCurveTo(-1,-.9,0,0);g.fill();g.restore()}
   eBark(g,R,21.6,26.4,43,56,tc,9)});
  if(v%2==0)eKnot(g,24.6,48.5,tc);
  for(const s of[-1,1]){g.strokeStyle=sh(tc,-.25);g.lineWidth=1.5;g.beginPath();g.moveTo(24+s*2.4,57.5);g.quadraticCurveTo(24+s*5,58.6,24+s*8,60.6);g.stroke();eLine(g,[24+s*2.6,57.2,24+s*6,59],eRGBA(sh(tc,.3),.6),.5)}
  eTreeBase(g,b,R,24,59,7);
  if(st=='oak'&&v==0&&!B.dark&&!B.glow)eBird(g,31,5.6,b=='forest'?'#4a8ad0':'#e8744a');
  if(st=='oak'&&v==3){el(g,15.5,17.6,2.8,1.2,'#8a6a40');eLine(g,[13,17.4,18,17.4],'#5a3e20',.5);el(g,14.8,16.9,.75,.6,'#e8f0f8');el(g,16.3,16.9,.75,.6,'#d8e8f4')}}
 else if(st=='cloud'){eAtop(g,()=>{for(let i=0;i<26;i++){const x=5+R()*38,y=3+R()*38,r=1.4+R()*1.6;g.lineWidth=.6;g.strokeStyle='rgba(150,138,206,.5)';g.beginPath();g.arc(x,y,r,.2,2.9);g.stroke();g.strokeStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(x-.4,y-.5,r,3.4,5.4);g.stroke()}eBark(g,R,21.6,26.4,44,56,'#e8e2f0',6)});
  for(let i=0;i<3;i++)el(g,14+i*9,60+(i%2),5,1.4,'rgba(255,255,255,.75)');eSpark(g,9,52,1,'#fff6d0');eSpark(g,40,47,.8,'#fff6d0')}
 else if(st=='pine'){eAtop(g,()=>{for(let i=0;i<90;i++){const x=6+R()*36,y=3+R()*44,s=x<24?-1:1;eLine(g,[x,y,x+s*1.7,y+1.5],eRGBA(sh(lf,-.5),.55),.6);if(x<27)eLine(g,[x+.3,y-.7,x+.3+s*1.5,y+.5],eRGBA(sh(lf,.55),.55),.5)}
   eBark(g,R,22,26,49,57,'#6a4430',7)});
  for(const s of[-1,1]){g.strokeStyle='#4e3020';g.lineWidth=1.3;g.beginPath();g.moveTo(24+s*2,58);g.quadraticCurveTo(24+s*4.4,59,24+s*6.6,60.6);g.stroke()}
  eTreeBase(g,b,R,24,59,5.5);
  if(!B.snow){for(const[x,y,a]of[[15,61.2,.6],[33.5,61.6,-.9]]){g.lineWidth=.4;el(g,x,y,1.1,.7,'#8a5a32','#4a2a14',a);eLine(g,[x-.5,y,x+.5,y],'#c89a64',.3)}}}
 else if(st=='palm'){const bx=22+(v%2)*2;el(g,bx,60.6,7,1.7,sh(B.g,-.14));el(g,bx-1.5,60,4,.8,sh(B.g,.2));
  el(g,bx+9,61,2,1.9,'#5a3a1e');el(g,bx+8.4,60.4,.8,.6,'#9a7448');for(const[dx,dy]of[[.4,.2],[1.1,.9],[-.1,1]])el(g,bx+9+dx,61+dy,.25,.25,'#2a1808');
  for(let k=0;k<5;k++)eLine(g,[bx-6,61,bx-6+(k-2)*1.4,57.4-R()*1.6],eRGBA('#8fae4a',.9),.55);
  g.save();g.translate(bx-11,61.4);g.fillStyle='#ff8a5a';g.beginPath();for(let k=0;k<10;k++){const a=k*.628-1.57,r=k%2?.8:1.9;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();el(g,0,0,.4,.4,'#ffc0a0');g.restore()}
 else if(st=='cactus'){eAtop(g,()=>{for(let i=0;i<26;i++){const x=9+R()*30,y=14+R()*42;g.strokeStyle='rgba(255,250,224,.9)';g.lineWidth=.4;g.beginPath();g.moveTo(x-.8,y-.6);g.lineTo(x+.8,y+.6);g.moveTo(x+.8,y-.6);g.lineTo(x-.8,y+.6);g.stroke()}
   for(let i=0;i<6;i++){const y=22+i*6;g.strokeStyle='rgba(30,80,40,.45)';g.lineWidth=.5;g.beginPath();g.arc(24,y-3,6,.5,2.6);g.stroke()}});
  if(v%2==0)eKnot(g,25,36,'#3a7a44');
  ePeb(g,14,60.4,1.5,'#c8986a');ePeb(g,17,61.4,.9,'#a87a52');ePeb(g,34,60.8,1.2,'#d8ae80');for(let k=0;k<5;k++)eLine(g,[37,61.5,37+(k-2)*1.3,58-R()*1.5],eRGBA('#b8903e',.9),.5)}
 else if(st=='dead'){const tc=b=='swamp'?'#4a4034':'#3e302c';eAtop(g,()=>{eBark(g,R,21.6,26.4,34,56,tc,12)});eKnot(g,24.3,46,tc);
  for(const s of[-1,1]){g.strokeStyle=sh(tc,-.2);g.lineWidth=1.4;g.beginPath();g.moveTo(24+s*2.2,57.6);g.quadraticCurveTo(24+s*5,58.6,24+s*8.5,60.8);g.stroke()}
  eTreeBase(g,b,R,24,59,7);
  if(v%4==0){const x=30.4,y=31.2;eBird(g,x,y,'#2a2630',1);el(g,x+2.2,y-1.8,.4,.4,'#ffd84a')}
  if(b=='volcano'){for(let i=0;i<3;i++){const x=12+R()*24,y=58+R()*4;el(g,x,y,1.3,1.3,'rgba(255,120,30,.25)');el(g,x,y,.35,.35,'#ffb040')}}
  else{g.strokeStyle='rgba(236,240,244,.75)';g.lineWidth=.35;g.beginPath();for(let k=0;k<4;k++){g.moveTo(24.5,39);g.lineTo(24.5+Math.cos(-.3-k*.33)*6,39+Math.sin(-.3-k*.33)*6)}for(const r of[2.4,4.2,5.8]){g.moveTo(24.5+Math.cos(-.3)*r,39+Math.sin(-.3)*r);g.arc(24.5,39,r,-.3,-1.3,true)}g.stroke()}}
 else if(st=='pillar'){eAtop(g,()=>{eCrack(g,18,22,R,4,3.4,'rgba(110,100,150,.7)');eCrack(g,26,34,R,3,3,'rgba(110,100,150,.7)');for(let i=0;i<10;i++){g.fillStyle='rgba(120,110,160,.5)';g.fillRect(15+R()*17,12+R()*38,.5,.5)}});
  ePeb(g,8,61,1.4,'#e8e4f4');ePeb(g,40,61.4,1,'#cfc8e2');for(let i=0;i<2;i++)el(g,12+i*24,61.6,5,1.2,'rgba(255,255,255,.7)');eSpark(g,37,9,1,'#fff6d0')}
 else{const cave=b=='cave',snowy=b=='snow'||b=='mountain';
  eAtop(g,()=>{g.save();g.beginPath();g.rect(0,0,48,53);g.clip();for(let i=0;i<3;i++)eCrack(g,10+R()*22,18+R()*24,R,4,3.2,'rgba(16,12,22,.6)');
   for(let i=0;i<40;i++){g.fillStyle=i%2?'rgba(10,8,16,.4)':'rgba(255,255,255,.4)';g.fillRect(5+R()*38,8+R()*44,.5,.5)}
   if(!cave&&b!='volcano'&&b!='desert'&&b!='sky')for(let i=0;i<5;i++){const x=8+R()*30,y=16+R()*32;for(let k=0;k<4;k++)el(g,x+(R()-.5)*3.4,y+(R()-.5)*2,1.3+R(),.85,eRGBA(snowy&&b=='snow'?'#f4f8ff':k%2?'#6f9c4a':'#a8c458',.8))}
   if(b=='volcano')for(let i=0;i<3;i++){const x=10+R()*26,y=20+R()*28;eLine(g,[x,y,x+1.5,y+2.6,x+.6,y+5],'rgba(255,130,40,.8)',.6)}
   if(b=='desert')for(let i=0;i<5;i++){const y=22+i*6;eLine(g,[4,y,16,y+1.2,30,y-.6,44,y+.8],'rgba(120,70,30,.4)',.6)}
   g.restore()});
  eTreeBase(g,b,R,24,58.6,13)}
 g.lineCap='butt'}

// ---------- Gebaeude ----------
function pBuild(g,type,b,ti,v){pBuild0(g,type,b,ti,v);const B=BIO[b],M=B.mat||'timber',tmp=type=='gym'||type=='hall',R=rng((v||0)*19+b.length*23+type.length*5+1);g.lineCap='round';g.lineJoin='round';
 const grassy=B.tuft||b=='swamp'||b=='mountain'||b=='night';
 // Sockel: Gras, Kiesel, Moos
 for(let i=0;i<9;i++){const x=10+i*17+R()*8;if(x>58&&x<102)continue;if(B.snow){el(g,x,134,5,1.7,'#ffffff');el(g,x+1.5,134.8,3,.7,'rgba(160,190,230,.5)')}else if(grassy)eTuft(g,x,135,1.5+R()*.6,B.en,R,3);else ePeb(g,x,134.4,.9+R()*.7,sh(B.p,(R()-.5)*.3))}
 if(tmp){eAtop(g,()=>{eCrack(g,20+R()*8,96,R,4,3.4,'rgba(90,84,110,.6)');eCrack(g,132+R()*6,88,R,4,3.2,'rgba(90,84,110,.6)')});g.lineCap='butt';return}
 v=(v||0)%3;const pub=type!='house'&&type!='home',dark=!!(B.glow||B.dark);
 if(grassy&&!B.snow)for(let i=0;i<7;i++){const x=12+R()*136;if(x>58&&x<102)continue;el(g,x,122+R()*9,1.8+R()*1.4,.8,eRGBA('#6f9c4a',.75));el(g,x-.4,121.6+R()*9,.8,.4,eRGBA('#a8d070',.7))}
 // Dach: Moos, einzelne Ziegel, Firstkappen
 if(!B.snow&&M!='adobe'){const chim=(type=='house'||type=='home'||type=='heal'),chx=v==1?34:v==2?80:118;
  const free=(x,y)=>{if(type=='lab'&&x>98)return 0;if(type=='lab'&&x>18&&x<62&&y>36&&y<58)return 0;if(chim&&Math.abs(x-chx)<11&&y<24)return 0;
   if(!pub&&v==1)return!(y>28&&y<56&&(Math.abs(x-48)<16||Math.abs(x-112)<16))&&!(x>26&&x<66&&y>14&&y<46);
   if(!pub&&v==2)return!(Math.abs(x-33)<34-(y-26)*-.1&&y>22)&&!(Math.abs(x-127)<34&&y>22);
   return!(y>10&&Math.abs(x-80)<12+(y-10)*.78)};
  g.save();poly(g,[2,64,22,8,138,8,158,64]);g.clip();
  const thatch=M=='beach'||M=='swamp';
  for(let i=0;i<60;i++){const x=6+R()*148,y=10+R()*52;if(!free(x,y))continue;const k=i%5;
   if(thatch){eLine(g,[x,y,x+(R()-.5)*1.5,y+3+R()*2],i%2?'rgba(90,64,24,.55)':'rgba(255,240,180,.5)',.55)}
   else if(k==0&&!dark&&grassy){for(let q=0;q<4;q++)el(g,x+(R()-.5)*4,y+(R()-.5)*2,1.5+R(),.9,eRGBA(q%2?'#6f9c4a':'#9cc060',.8))}
   else if(k==1){rr(g,x,y,5,3.4,1);g.fillStyle='rgba(255,255,255,.2)';g.fill()}
   else if(k==2){rr(g,x,y,5,3.4,1);g.fillStyle='rgba(20,10,30,.2)';g.fill()}
   else if(k==3){eLine(g,[x,y,x+1.2,y+1.6,x+.6,y+3],'rgba(20,10,30,.5)',.5)}
   else{g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,y,2.2,.5)}}
  g.restore();
  if(!thatch){const rc=type=='house'?B.roof:{heal:'#d24f62',shop:'#2a9d94',home:'#c85f36',lab:'#4a78c0'}[type]||B.roof;for(let x=24;x<137;x+=6){if(chim&&Math.abs(x+3-chx)<10)continue;if(type=='lab'&&x>98)continue;rr(g,x,3.6,6.4,4.6,[2,2,1,1]);g.fillStyle=eLG(g,0,3.6,0,8.2,[sh(rc,.3),sh(rc,-.25)]);g.fill();g.strokeStyle=sh(rc,-.55);g.lineWidth=.5;g.stroke()}}
  // Wetterfahne / Vogel
  if(type=='house'&&v==0){const x=40;eLine(g,[x,4,x,-2.4],'#3a3440',.9);g.lineWidth=.5;poly(g,[x+1,-2.6,x+6,-1.2,x+1,.2],'#e0b040','#8a6420');poly(g,[x-1,-1.8,x-4.6,-1.2,x-1,-.6],'#e0b040','#8a6420');el(g,x,-2.6,.9,.9,'#e0b040','#8a6420')}
  if((type=='home'||type=='shop'||type=='house'&&v==2)&&!dark)eBird(g,type=='shop'?36:52,1.2,type=='shop'?'#f0f0f4':'#8a6a50',type=='shop'?1:-1)}
 // Wand
 if(type!='shop'&&(M=='timber'||M=='adobe')){const bc=M=='adobe'?'#b87848':'#c8785a';for(const[bx,by]of[[16.5,107.5],[137,106.5]]){el(g,bx+3.4,by+2.4,5.4,3.6,eRGBA(sh(bc,-.3),.3));for(const[dx,dy,w]of[[0,0,4.4],[5,0,3],[1.6,2.6,4.4],[-1,2.6,2],[.4,5.2,3.6]]){rr(g,bx+dx,by+dy,w,2.1,.4);g.fillStyle=sh(bc,(R()-.5)*.25);g.fill();g.strokeStyle='rgba(90,40,30,.6)';g.lineWidth=.35;g.stroke()}}
  eCrack(g,47,76,R,3,2.6,'rgba(110,90,70,.55)');eCrack(g,140,76,R,3,2.4,'rgba(110,90,70,.55)')}
 if(M=='timber')for(const x of[13.2,58,102,146.8])for(const y of[71.7,119]){el(g,x,y,.75,.75,'#3a2416');el(g,x-.2,y-.2,.3,.3,'#a8805a')}
 if(M=='stone'||M=='brick'){eCrack(g,18,74,R,4,3,'rgba(20,14,24,.55)');eCrack(g,136,108,R,3,3,'rgba(20,14,24,.55)');if(!dark)for(const[x,y]of[[16,116],[144,114],[52,118]])for(let q=0;q<3;q++)el(g,x+(R()-.5)*4,y+(R()-.5)*3,1.6,.9,eRGBA(q%2?'#6f9c4a':'#9cc060',.8))}
 if(M=='log')for(let y=61.5;y<118;y+=7)for(const x of[11.5,148.5]){el(g,x,y,3,3,'#c89460','#5a3418');g.strokeStyle='rgba(90,52,24,.7)';g.lineWidth=.4;g.beginPath();g.arc(x,y,1.7,0,E_TAU);g.stroke();el(g,x,y,.5,.5,'#6a4020')}
 // Fallrohr
 if(M=='timber'||M=='stone'||M=='brick'){const pc=M=='timber'?'#8a93a0':'#5a5866';g.strokeStyle=sh(pc,-.45);g.lineWidth=3;g.beginPath();g.moveTo(151.6,68);g.lineTo(151.6,128);g.quadraticCurveTo(151.6,131,154.5,131.5);g.stroke();g.strokeStyle=pc;g.lineWidth=1.9;g.stroke();eLine(g,[151,69,151,127],sh(pc,.4),.5);for(const y of[80,104]){g.fillStyle=sh(pc,-.4);g.fillRect(149.6,y,4,1.5)}}
 // Laterne neben der Tuer
 if(b!='night'&&b!='cave'&&M!='marble'){const x=104.5,y=88;eLine(g,[x-2.5,y-4,x,y-4,x,y-2],'#2e2a3a',.9);el(g,x,y+1.5,3.6,4,dark?'rgba(255,220,120,.35)':'rgba(255,236,170,.25)');rr(g,x-2,y-2,4,6,1);g.fillStyle=eLG(g,x-2,0,x+2,0,['#fff8d0','#ffd870','#e8a038']);g.fill();g.strokeStyle='#2e2a3a';g.lineWidth=.7;g.stroke();eLine(g,[x,y-2,x,y+4],'#2e2a3a',.4);poly(g,[x-2.8,y-2,x,y-4,x+2.8,y-2],'#2e2a3a');g.fillStyle='#2e2a3a';g.fillRect(x-1.4,y+4,2.8,1)}
 // Briefkasten / Hausnummer / Katze
 if(!pub&&M!='marble'){const x=106.5,y=106;rr(g,x-3.6,y,7.2,5.2,[2.4,2.4,.6,.6]);g.fillStyle=eLG(g,x-3.6,0,x+3.6,0,['#e86a5a','#b83a34']);g.fill();g.strokeStyle='#5a1a1a';g.lineWidth=.6;g.stroke();g.fillStyle='#3a1414';g.fillRect(x-2.2,y+1.6,4.4,.8);g.fillStyle='#ffe9a8';g.fillRect(x-1.2,y+3.2,2.4,1);eLine(g,[x+3.6,y+1,x+5,y-.6],'#f0c040',.8)}
 if(!pub){rr(g,73.5,83.2,13,4.4,1.2);g.fillStyle='#f6eed8';g.fill();g.strokeStyle='#8a6a40';g.lineWidth=.5;g.stroke();g.fillStyle='#5a3a22';const n=(v*3+b.length)%9+1;g.font='bold 3.6px sans-serif';g.textAlign='center';g.fillText('Nr. '+n,80,86.7);g.textAlign='left'}
 if(type=='house'&&v==1&&!B.snow){const x=139,y=130,cc=dark?'#3a3444':'#e8a050';el(g,x+1,y+3.4,5.5,1.4,'rgba(16,12,32,.3)');g.strokeStyle=cc;g.lineWidth=1.3;g.beginPath();g.moveTo(x+2.6,y+2.4);g.quadraticCurveTo(x+7,y+3,x+6.4,y-1.6);g.stroke();el(g,x,y,3,3.4,cc);el(g,x-.6,y-4.2,2.3,2.1,cc);poly(g,[x-2.6,y-5,x-2.2,y-7.4,x-.8,y-5.8],cc);poly(g,[x+1.4,y-5,x+1,y-7.4,x-.4,y-5.8],cc);el(g,x-.6,y+.6,1.6,2.2,sh(cc,.35));el(g,x-1.5,y-4.4,.38,.48,'#1a1820');el(g,x+.3,y-4.4,.38,.48,'#1a1820');poly(g,[x-.9,y-3.6,x-.3,y-3.6,x-.6,y-3.2],'#e87a8a');g.strokeStyle=sh(cc,-.4);g.lineWidth=.4;g.beginPath();for(const k of[-1,0,1]){g.moveTo(x-.6+k*.9,y-6);g.lineTo(x-.6+k*.9,y-5.2)}g.stroke()}
 g.lineCap='butt'}

// ---------- Objekte / Requisiten: im Boden verankern ----------
function eFoot(g,b,R,x0,x1,y){const B=BIO[b];if(B.snow){el(g,x0,y,3,1,'#ffffff');el(g,x1,y+.3,2.6,.9,'#ffffff')}
 else if(B.tuft||b=='swamp'||b=='mountain'||b=='night'){eTuft(g,x0,y+.6,1.05,B.en,R,3);eTuft(g,x1,y+.9,.95,B.en,R,3)}
 else{ePeb(g,x0,y,.8,sh(B.p,-.15));ePeb(g,x1,y+.4,.65,sh(B.p,.12))}}
function pFloor(g,b,v){if(b=='home'&&typeof pHomeFloor=='function')return pHomeFloor(g,v);pFloor0(g,b,v)}
function pMisc(g,k,b){if(k=='W'&&b=='home'&&typeof pHomeWall=='function')return pHomeWall(g);pMisc0(g,k,b);const d={c:12.5,l:6.5,S:7.5,R:13.5}[k];if(d)eFoot(g,b,rng(b.length*7+k.charCodeAt(0)),17-d,17+d,30.4);g.lineCap='butt'}
function pProp(g,b,v,town){pProp0(g,b,v,town);if(!town)eFoot(g,b,rng(v*13+b.length*7+3),3.6,29.4,30.2);g.lineCap='butt'}
