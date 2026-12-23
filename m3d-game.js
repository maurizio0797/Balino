'use strict';
// ===== Verbindung der 3D-Modelle mit Kampf, Animodex, Starterwahl und Dialogen =====
if(M3.ok)(()=>{const YE=-.62,YP=Math.PI-.78,live=[];
const _monImg=monImg,_icon=icon,_drawSide=drawSide,_battle=drawBattle,_showMon=showMon,_askMon=askMon,_portrait=typeof portrait=='function'?portrait:null;
// Ohne WebGL: vorgerenderte Ansichten derselben Modelle (vorne und hinten)
const bk={};if(!GL&&typeof PIC3!='undefined')for(const id in PIC3)PIC3[id].forEach((u,i)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=96*S;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(im,0,0,96*S,96*S);if(i)bk[id]=c;else{_mi[id]=c;delete _ic[id];delete _ms[id];delete _ti['wh'+id]}};im.src=u});
monImg=id=>{if(_mi[id])return _mi[id];if(!M3.has(id))return _monImg(id);const c=document.createElement('canvas'),n=c.width=c.height=96*S,m=M3.get(id);M3.pose(m,id,{t:1,blink:0});M3.shot(c.getContext('2d'),m,0,0,n,{vw:M3.D[id].v,yaw:YE,foot:.9,cy:M3.D[id].cy||0});return _mi[id]=c};
icon=id=>{if(M3.has(id))monImg(id);return _icon(id)};
// Figur im Kampf: Rückansicht für den eigenen Partner, Vorderansicht für den Gegner
// Größen: klein bleibt klein, groß bleibt groß, aber alles passt ins Bild und unter die KP-Leisten
const fz={},fit=(id,m,flip,sc)=>{const k=id+(flip?'r':'v');if(!fz[k]){const n=100,vw=6,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d');M3.pose(m,id,{t:1,blink:0});M3.shot(q,m,0,0,n,{vw,foot:.78,yaw:flip?YP:YE,pitch:.24});const a=q.getImageData(0,0,n,n).data;let t=n,l=n,r=0;for(let i=0;i<n*n;i++)if(a[i*4+3]>60){const X=i%n,Y=i/n|0;t=Math.min(t,Y);l=Math.min(l,X);r=Math.max(r,X)}fz[k]=[(78-t)/n*vw,Math.max(50-l,r-50)/n*vw]}
 const [h,w]=fz[k],u=62*sc*(M3.D[id].s||1),lim=(v,c)=>v<c*.6?v:c*.6+c*.4*(1-Math.exp((c*.6-v)/(c*.4)));return u*Math.min(lim(h*u,flip?172:122)/(h*u),lim(w*u,flip?125:88)/(w*u))};
drawSide=(s,x,y,sc,flip,bob)=>{const id=s.m.s;if(!M3.has(id)){if(flip&&bk[id]){const a=_mi[id];_mi[id]=bk[id];_drawSide(s,x,y,sc,flip,bob);_mi[id]=a}else _drawSide(s,x,y,sc,flip,bob);return}const d=M3.D[id],f=B.fx,m=M3.get(id);let act='idle',p=0;
 if(s.m.hp<=0&&s.a<1){act='faint';p=1-s.a}else if(s.fl>0){act='hit';p=1-s.fl/14;s.fl--}else if(f&&f.k=='atk'&&f.u===s){act='atk';p=Math.min(1,f.p*1.35)}else if(f&&f.k=='buff'&&f.to&&Math.abs(f.to.x-x)<9){act='look'}
 if(f&&f.miss&&f.tg===s){act='move';const q=f.p;s.dg=(flip?-1:1)*46*Math.max(0,Math.sin(Math.min(1,Math.max(0,(q-.34)/.5))*3.14))}else s.dg=0;const u=fit(id,m,flip,sc)*s.sc,vw=d.v*1.5,px=vw*u,red=CFG.calm,ox=(s.ex||0)+(s.dg||0)+(act=='hit'&&!red?Math.sin(p*30)*5*(1-p):0);if(px<2)return;
 el(g,x+ox,y+1,(d.w||.55)*u*1.05,(d.w||.55)*u*.24,`rgba(10,8,40,${.34*s.a})`);
 M3.pose(m,id,{act,p,t:tick/1000+(flip?3:0)});g.save();g.globalAlpha=act=='faint'?Math.min(1,s.a*2):s.a;M3.shot(g,m,x+ox-px/2,y+s.dy*(act=='faint'?.3:1)-px*.78,px,{vw,foot:.78,yaw:flip?YP:YE,pitch:.24,dpr:S,k:1,fl:act=='hit'&&!red?Math.max(0,1-p*2.2)*.8:0});g.restore()};
const tickLive=()=>{for(let i=live.length-1;i>=0;i--){const l=live[i];if(!l.c.isConnected){live.splice(i,1);continue}const q=l.c.getContext('2d'),n=l.c.width,m=M3.get(l.id),d=M3.D[l.id];if(l.auto)l.yaw=YE+Math.sin(tick/2100+l.id)*.35;q.clearRect(0,0,n,n);
  const a=l.at!=null?(tick-l.at)/900:2;M3.pose(m,l.id,a<1?{act:'atk',p:a}:{act:l.sel&&l.sel()?'look':'idle'});M3.shot(q,m,0,0,n,{vw:d.v*1.1,yaw:l.yaw,foot:.88,cy:d.cy||0})}};
const _gl=drawWorldGL;drawWorldGL=dt=>{tickLive();_gl(dt)};drawBattle=()=>{tickLive();_battle()};
const mkLive=(c,id,o={})=>{const l={c,id,yaw:YE,auto:1,...o};live.push(l);return l};
// Artansicht: Modell mit dem Finger drehen
showMon=(s,txt,m)=>{const r=_showMon(s,txt,m);if(M3.has(s)){const c=[...document.querySelectorAll('.pan.mc .mc-top canvas')].pop();if(c){const l=mkLive(c,s);let x0=null,mv=0;c.style.touchAction='none';c.style.cursor='grab';c.onpointerdown=e=>{x0=e.clientX;mv=0;c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(x0==null)return;const d=e.clientX-x0;x0=e.clientX;mv+=Math.abs(d);l.auto=0;l.yaw+=d*.016};c.onpointerup=()=>x0=null;c.onclick=e=>{e.stopPropagation();if(mv<5)l.at=tick};c.closest('.mc').querySelector('.mc-id').children[1].append(' · drehbar')}}return r};
// Starterwahl mit drei lebendigen Modellen
askMon=(q,ids)=>{if(ids.length!=3||!ids.every(i=>M3.has(i)))return _askMon(q,ids);return new Promise(res=>{hideDlg();const E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},p=E('div','pan full st3'),row=E('div','st-r'),inf=E('div','st-i'),ok=E('button','bt st-ok');let sel=0;p.append(ptEl(q),row,inf,ok);
 const cs=ids.map((id,i)=>{const b=E('button','st-c'),c=E('canvas');b.style.setProperty('--c',TC[SP[id].t1]);c.width=c.height=400;{const y=E('i','st-g');y.innerHTML=tyS(SP[id].t1);b.append(y,c,E('b',0,SP[id].n))}b.setAttribute('aria-label',SP[id].n);b.onclick=e=>{e.stopPropagation();ainit();if(sel!=i){sel=i;sfx('sel');hl()}else L[i].at=tick};row.appendChild(b);return b}),L=ids.map((id,i)=>mkLive(cs[i].querySelector('canvas'),id,{sel:()=>sel==i}));
 const hl=()=>{cs.forEach((b,i)=>b.classList.toggle('sel',i==sel));const s=SP[ids[sel]];inf.textContent='';inf.append(tyTag(s.t1),document.createTextNode(s.dx));ok.textContent=s.n+' wählen'},fin=()=>{sfx('lvl');UI.splice(UI.indexOf(h),1);p.remove();res(sel)};
 const h={a:fin,b:()=>{},dir:(dx,dy)=>{const n=sel+(dx||dy);if(n>=0&&n<3){sel=n;hl()}}};ok.onclick=e=>{e.stopPropagation();ainit();fin()};$('menu').appendChild(p);UI.push(h);hl()})};
if(_portrait&&typeof W3!='undefined'){const pc=new Map();portrait=p=>{if(!GL)return _portrait(p);if(!pc.has(p))pc.set(p,W3.face(p,256,{vw:.92,foot:.5,cy:1.13,yaw:-.3,pitch:.05}));return pc.get(p)};
 const hc=new Map(),_hi=charImgHi;charImgHi=p=>{if(!GL||mode!='battle')return _hi(p);if(!hc.has(p)){const c=document.createElement('canvas'),f=W3.face(p,440,{vw:1.75,foot:.955,yaw:-.45,pitch:.12});c.width=320;c.height=440;c.getContext('2d').drawImage(f,60,0,320,440,0,0,320,440);hc.set(p,c)}return hc.get(p)}}
})();
