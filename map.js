'use strict';
// ===== Weltkarte: gemalte Übersicht aller Orte mit Reisen, Zielen und wilden Animos =====
const MAPP=(()=>{let x=0,y=0;const p=[];AREAS.forEach(a=>{p.push([x,y]);const l=a.k=='town'?.9:1.15;if(a.dir=='E'){x+=l;y+=l*.22}else if(a.dir=='N'){y+=l;x+=l*.28}});
 const mx=Math.max(...p.map(q=>q[0])),my=Math.max(...p.map(q=>q[1]));return p.map(([px,py],i)=>[40+px/mx*(VW-84)+Math.sin(i*2.3)*6,256-py/my*208+Math.cos(i*1.7)*4])})();
const mapCur=()=>{if(G.a<AREAS.length)return G.a;if(G.a>=200&&G.ret)return G.ret.a;const i=AREAS.findIndex(a=>a.gym==G.a-100);return i<0?AREAS.length-1:i};
const mapGoal=()=>{if(!G.f.starter)return 0;const k=[0,1,2,3,4,5,6,7].find(i=>!G.f['b'+i]);return k==null?AREAS.length-1:AREAS.findIndex(a=>a.gym==k)};
function mapPath(g,a,b){g.beginPath();for(let i=a;i<=b;i++){const[x,y]=MAPP[i];if(i==a)g.moveTo(x,y);else{const[px,py]=MAPP[i-1],d=AREAS[i-1].dir=='E';g.bezierCurveTo(px+(d?(x-px)*.5:0),py+(d?0:(y-py)*.5),x-(d?(x-px)*.5:0),y-(d?0:(y-py)*.5),x,y)}}}
function mapBase(cur){const N=AREAS.length,far=Math.max(cur,...Object.keys(G.v).map(Number).filter(i=>i<N)),key='map'+Object.keys(G.v).filter(i=>i<N).join('.')+'b'+badges()+'c'+cur;
 if(_ti._mk!=key){delete _ti[_ti._mk];_ti._mk=key}
 return timg(key,VW,VH,g=>{g.lineCap=g.lineJoin='round';
  // Meer
  const sea=g.createLinearGradient(0,0,VW,VH);sea.addColorStop(0,'#2c5f9e');sea.addColorStop(.55,'#3a80c0');sea.addColorStop(1,'#2a5a98');g.fillStyle=sea;g.fillRect(0,0,VW,VH);
  for(let i=0;i<70;i++){const x=hsh(i,1,7)*VW,y=hsh(i,2,7)*VH;g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=.8;g.beginPath();g.arc(x,y,3+hsh(i,3,7)*3,Math.PI*1.15,Math.PI*1.85);g.stroke()}
  // Land als eigene Ebene: Küste, Biome, Gelände
  const land=mk(VW,VH,q=>{q.lineCap=q.lineJoin='round';mapPath(q,0,N-1);q.strokeStyle='#c8d890';q.lineWidth=74;q.stroke();q.beginPath();q.lineWidth=.7;
   for(let i=0;i<N;i++){const[x,y]=MAPP[i];for(let k=0;k<3;k++)el(q,x+(hsh(i,k,3)-.5)*70,y+(hsh(i,k,4)-.5)*52,20+hsh(i,k,5)*16,15+hsh(i,k,6)*12,'#c8d890')}
   q.globalCompositeOperation='source-atop';
   for(let i=0;i<N;i++){const[x,y]=MAPP[i],c=BIO[AREAS[i].b].g,r=q.createRadialGradient(x,y,4,x,y,54);r.addColorStop(0,c);r.addColorStop(.6,c+'cc');r.addColorStop(1,c+'00');q.fillStyle=r;q.fillRect(x-56,y-56,112,112)}
   for(let i=0;i<260;i++){const x=hsh(i,5,9)*VW,y=hsh(i,6,9)*VH;el(q,x,y,5+hsh(i,7,9)*9,3+hsh(i,8,9)*5,hsh(i,9,9)>.5?'rgba(255,255,220,.07)':'rgba(20,40,20,.07)')}
   // Gelände je Biom
   for(let i=0;i<N;i++){const[x,y]=MAPP[i],b=AREAS[i].b,R=k=>hsh(i,k,21);
    for(let k=0;k<11;k++){const a=R(k)*6.28,d=15+R(k+20)*24,px=x+Math.cos(a)*d*1.25,py=y+Math.sin(a)*d*.85;
     if(b=='forest'||b=='meadow'&&k<5||b=='swamp'&&k<4){const c=b=='forest'?'#2c7a45':b=='swamp'?'#3a6a4a':'#4a9c50';el(q,px,py+3,3,1.2,'rgba(0,0,0,.2)');poly(q,[px-3,py+2,px,py-6,px+3,py+2],c,'#1e3a28');poly(q,[px-2.4,py-1.5,px,py-8,px+2.4,py-1.5],sh(c,.15),'#1e3a28')}
     else if(b=='meadow'){el(q,px,py,1,1,['#ffe066','#ff9ac0','#ffffff'][k%3])}
     else if(b=='mountain'||b=='volcano'||b=='snow'||b=='cave'){if(k>4)continue;const s=6+R(k+40)*5,c=b=='volcano'?'#6a4a44':b=='snow'?'#b8c8dc':'#8a8478';poly(q,[px-s,py+4,px,py-s*1.2,px+s,py+4],c,'#3a3440');poly(q,[px,py-s*1.2,px+s,py+4,px+s*.3,py+4],'rgba(0,0,0,.18)');
      poly(q,[px-s*.35,py-s*.7,px,py-s*1.2,px+s*.35,py-s*.7,px+s*.12,py-s*.55,px-s*.1,py-s*.62],b=='volcano'?'#ff7a2a':'#ffffff')}
     else if(b=='desert'){if(k<6){q.strokeStyle='rgba(150,110,50,.55)';q.lineWidth=1;q.beginPath();q.arc(px,py+4,6,Math.PI*1.15,Math.PI*1.85);q.stroke()}else if(k<8){rr(q,px-1,py-5,2,7,1);q.fillStyle='#4a9a54';q.fill();rr(q,px-3.2,py-3,2,1.4,.6);q.fill()}}
     else if(b=='beach'){if(k<4){q.strokeStyle='#7a5a3a';q.lineWidth=1.2;q.beginPath();q.moveTo(px,py+3);q.quadraticCurveTo(px+1.5,py-1,px+.5,py-5);q.stroke();for(let t=0;t<4;t++){q.strokeStyle='#3a9a5a';q.lineWidth=1.3;q.beginPath();q.moveTo(px+.5,py-5);q.quadraticCurveTo(px+.5+Math.cos(t*1.6+.4)*4,py-8,px+.5+Math.cos(t*1.6+.4)*6,py-4);q.stroke()}}}
     else if(b=='night'){el(q,px,py,.8,.8,'#fff8c8')}
     else if(b=='sky'){if(k<5){el(q,px,py,6,2.6,'rgba(255,255,255,.75)');el(q,px+3,py-1.6,4,2.2,'rgba(255,255,255,.8)')}}
     if(b=='swamp'&&k>6)el(q,px,py,5,2.2,'rgba(40,90,110,.55)')}
    if(b=='night'){q.fillStyle='rgba(30,24,80,.3)';q.beginPath();q.arc(x,y,44,0,7);q.fill()}}});
  // Küste: Schaum, Sand, Land
  const rim=(c,dx,dy,a)=>{g.globalAlpha=a;for(let k=0;k<8;k++){const t=k/8*6.28;g.drawImage(land,Math.cos(t)*dx,Math.sin(t)*dy,VW,VH)}g.globalAlpha=1};
  const tintc=(c,d,a)=>{const t=mk(VW,VH,q=>{for(let k=0;k<10;k++){const a2=k/10*6.28;q.drawImage(land,Math.cos(a2)*d,Math.sin(a2)*d,VW,VH)}q.globalCompositeOperation='source-in';q.fillStyle=c;q.fillRect(0,0,VW,VH)});g.globalAlpha=a;g.drawImage(t,0,0,VW,VH);g.globalAlpha=1};
  tintc('#bfe6ff',7,.35);tintc('#e9dcae',3,1);tintc('#5a4a2a',1,.5);g.drawImage(land,0,0,VW,VH);
  // Weg: besucht = hell und durchgezogen, unbekannt = gepunktet
  mapPath(g,0,N-1);g.setLineDash([1,5]);g.strokeStyle='rgba(60,50,40,.55)';g.lineWidth=2;g.stroke();g.setLineDash([]);g.beginPath();
  const pv=Math.min(N-1,far);if(pv>0){mapPath(g,0,pv);g.strokeStyle='#5a4428';g.lineWidth=5;g.stroke();mapPath(g,0,pv);g.strokeStyle='#f6e7b4';g.lineWidth=3;g.stroke()}g.beginPath();
  // Orte
  const lab=(t,x,y,c)=>{g.font='800 8.5px Alegreya Sans,sans-serif';g.textAlign='center';g.lineWidth=2.6;g.strokeStyle='rgba(20,16,40,.9)';g.strokeText(t,x,y);g.fillStyle=c||'#fff';g.fillText(t,x,y)};
  for(let i=0;i<N;i++){const[x,y]=MAPP[i],a=AREAS[i],v=G.v[i]||i==cur;
   if(a.k=='town'){el(g,x,y+5,8,2.6,'rgba(0,0,0,.25)');
    if(v){g.lineWidth=1.3;rr(g,x-6,y-3,12,8.5,1.5);g.fillStyle='#fff6e0';g.fill();g.strokeStyle='#3a2a1e';g.stroke();poly(g,[x-8,y-2.5,x,y-10,x+8,y-2.5],BIO[a.b].roof||'#bb5f3c','#3a2a1e');rr(g,x-1.6,y+1,3.2,4.5,.6);g.fillStyle='#7a4a2a';g.fill();
     if(a.gym!=null){const have=G.f['b'+a.gym];g.lineWidth=1;el(g,x+8,y-9,4.6,4.6,have?'#ffd24a':'#5a5470','#2a2040');const st=[];for(let k=0;k<10;k++){const r=k%2?1.5:3.4,t=-Math.PI/2+k*Math.PI/5;st.push(x+8+Math.cos(t)*r,y-9+Math.sin(t)*r)}g.lineWidth=.6;poly(g,st,have?'#fff6c8':'#8a86a8',have?'#7a4a00':'#2a2040')}
     lab(a.n,x,y+15)}
    else{g.lineWidth=1.3;el(g,x,y,6.5,6.5,'#6a6884','#2a2840');lab('?',x,y+3)}}
   else{g.lineWidth=1.2;if(a.k=='cave'&&v){g.beginPath();g.arc(x,y+2,6,Math.PI,0);g.lineTo(x+6,y+4);g.lineTo(x-6,y+4);g.closePath();g.fillStyle='#8a8478';g.fill();g.strokeStyle='#2a2430';g.stroke();g.beginPath();g.arc(x,y+3,3.2,Math.PI,0);g.fillStyle='#1a1424';g.fill()}
    else el(g,x,y,3.6,3.6,v?'#ffffff':'#8a88a0',v?'#5a4428':'#2a2840')}}
  // Wolken über unbekanntem Land
  for(let i=far+2;i<N;i++){const[x,y]=MAPP[i];for(let k=0;k<7;k++){const px=x+(hsh(i,k,31)-.5)*76,py=y+(hsh(i,k,32)-.5)*52,s=10+hsh(i,k,33)*10;el(g,px,py+2,s,s*.55,'rgba(30,40,70,.12)');el(g,px,py,s,s*.55,'rgba(244,248,255,.9)');el(g,px+s*.5,py-s*.2,s*.6,s*.4,'rgba(255,255,255,.92)')}}
  // Kompass, Titel, Rand
  {const x=VW-34,y=226;g.lineWidth=1.2;el(g,x,y,15,15,'rgba(255,246,220,.9)','#3a2a1e');poly(g,[x,y-13,x+3.4,y,x,y+13,x-3.4,y],'#d84a3a','#3a2a1e');poly(g,[x-13,y,x,y-3.4,x+13,y,x,y+3.4],'#f6e7b4','#3a2a1e');el(g,x,y,2,2,'#3a2a1e');lab('N',x,y-17,'#fff')}
  rr(g,VW/2-66,5,132,19,9);g.fillStyle='rgba(27,24,48,.92)';g.fill();g.strokeStyle='#e8b84a';g.lineWidth=1.5;g.stroke();g.font='15px Berkshire Swash,Georgia,serif';g.textAlign='center';g.fillStyle='#ffe9a8';g.fillText('WELTKARTE',VW/2,18.5);
  const vg=g.createRadialGradient(VW/2,VH/2,VH*.45,VW/2,VH/2,VH*.85);vg.addColorStop(0,'rgba(10,10,40,0)');vg.addColorStop(1,'rgba(10,10,40,.45)');g.fillStyle=vg;g.fillRect(0,0,VW,VH)})}
function worldMap(){return new Promise(res=>{const N=AREAS.length,cur=mapCur(),goal=mapGoal(),base=mapBase(cur),far=Math.max(cur,...Object.keys(G.v).map(Number).filter(i=>i<N));
 const p=document.createElement('div');p.className='pan wmap';const c=document.createElement('canvas');c.width=VW*S;c.height=VH*S;p.appendChild(c);const info=document.createElement('div');info.className='winfo';p.appendChild(info);$('menu').appendChild(p);
 const q=c.getContext('2d'),me=charImg(PAL.hero,0,0);let sel=cur,raf=0,on=1;
 const seen=i=>!!G.v[i]||i==cur,can=i=>seen(i)&&AREAS[i].k=='town'&&i!=cur;
 const mkE=(t,cl,tx)=>{const e=document.createElement(t);if(cl)e.className=cl;if(tx!=null)e.textContent=tx;return e};
 const fin=v=>{on=0;cancelAnimationFrame(raf);sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res(v)};
 const upd=()=>{info.textContent='';const a=AREAS[sel],known=sel<=far+1,head=mkE('div','wh');head.appendChild(mkE('b',0,known?a.n:'???'));
  head.appendChild(mkE('span','wt',!known?'Unbekannt':a.k=='town'?'Stadt':a.k=='cave'?'Höhle':'Route'));if(sel==cur)head.appendChild(mkE('span','wt me','Du bist hier'));if(sel==goal)head.appendChild(mkE('span','wt go','Dein Ziel'));info.appendChild(head);
  const body=mkE('div','wb');
  if(!known)body.textContent='Hier warst du noch nicht. Folge dem Weg.';
  else if(a.k=='town'){const parts=[];if(a.gym!=null)parts.push((G.f['b'+a.gym]?'★ ':'☆ ')+GYMS[a.gym].badge+' · '+GYMS[a.gym].n+', '+GYMS[a.gym].ti);else if(sel==N-1)parts.push('Halle der Ersten Wächterin');else parts.push('Dein Zuhause und das Labor von Prof. Linde');
   if(a.bl.includes('heal'))parts.push('Heilhaus'+(a.bl.includes('shop')?' und Laden':''));body.textContent=parts.join('\n')+(seen(sel)?'':'\nNoch nicht besucht.')}
  else{body.appendChild(mkE('div',0,'Wilde Animos · Level '+a.lv[0]+'–'+a.lv[1]+(seen(sel)?'':' · noch nicht besucht')));const row=mkE('div','wr');a.enc.slice().sort((x,y)=>y[1]-x[1]).forEach(([s])=>{if(G.dex[s]){const ic=icon(s);ic.title=SP[s].n;if(G.dex[s]==2)ic.className='got';row.appendChild(ic)}else row.appendChild(mkE('i',0,'?'))});body.appendChild(row)}
  info.appendChild(body);const bar=mkE('div','wa');if(can(sel)){const b=mkE('button','go','Hierher reisen');b.onclick=e=>{e.stopPropagation();fin(sel)};bar.appendChild(b)}const z=mkE('button',0,'Schließen');z.onclick=e=>{e.stopPropagation();fin(-1)};bar.appendChild(z);info.appendChild(bar)};
 const draw=()=>{if(!on)return;const t=performance.now();q.setTransform(S,0,0,S,0,0);q.drawImage(base,0,0,VW,VH);
  {const[x,y]=MAPP[goal],b=Math.abs(Math.sin(t/300))*4;if(goal!=cur){q.lineWidth=1.2;q.strokeStyle='#2a1a1a';q.beginPath();q.moveTo(x-9,y-4);q.lineTo(x-9,y-20-b);q.stroke();poly(q,[x-9,y-20-b,x+1,y-17-b,x-9,y-13.5-b],'#e8455c','#2a1a1a')}}
  {const[x,y]=MAPP[sel],r=11+Math.sin(t/220)*1.6;q.lineWidth=2.4;q.strokeStyle='rgba(27,24,48,.8)';q.beginPath();q.arc(x,y,r,0,7);q.stroke();q.lineWidth=1.4;q.strokeStyle='#ffd75a';q.setLineDash([5,3]);q.lineDashOffset=-t/60;q.beginPath();q.arc(x,y,r,0,7);q.stroke();q.setLineDash([])}
  {const[x,y]=MAPP[cur],b=Math.sin(t/260)*1.5;el(q,x,y+3,6,2,'rgba(0,0,0,.35)');q.drawImage(me,x-9,y-21+b,18,24.75)}
  raf=requestAnimationFrame(draw)};
 const h={a:()=>{if(can(sel))fin(sel)},b:()=>fin(-1),dir:(dx,dy)=>{let n=sel;const f=AREAS[sel].dir,bk=sel>0?AREAS[sel-1].dir:null;
   if(dx>0&&f=='E'||dy<0&&f=='N')n=sel+1;else if(dx<0&&bk=='E'||dy>0&&bk=='N')n=sel-1;else if(dx>0||dy<0)n=sel+1;else n=sel-1;n=Math.max(0,Math.min(N-1,n));if(n!=sel){sel=n;upd()}}};
 c.addEventListener('pointerdown',e=>{e.stopPropagation();const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*VW,y=(e.clientY-r.top)/r.height*VH;let bi=-1,bd=24*24;MAPP.forEach(([px,py],i)=>{const d=(px-x)**2+(py-y)**2;if(d<bd){bd=d;bi=i}});if(bi>=0&&bi!=sel){sel=bi;sfx('sel');upd()}});
 UI.push(h);upd();draw()})}
