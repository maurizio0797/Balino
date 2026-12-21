'use strict';
const $=id=>document.getElementById(id),cv=$('cv'),g=cv.getContext('2d');
cv.width=416*S;cv.height=352*S;
const VW=416,VH=352,DX=[0,-1,1,0],DY=[1,0,0,-1];
let G=null,A=null,mode='title',busy=0,tick=0,B=null,parts=[],alertN=null,mem=null,wfx=[];
const P={x:0,y:0,dir:0,mv:0,tx:0,ty:0,stp:0},K={u:0,d:0,l:0,r:0,b:0},UI=[];
const rnd=Math.random,ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),sleep=ms=>new Promise(r=>setTimeout(r,ms));
function anim(ms,fn){return new Promise(res=>{const t0=performance.now();(function f(t){const p=Math.min(1,(t-t0)/ms);fn(p);p<1?requestAnimationFrame(f):res()})(t0)})}

// ===== Ton =====
let AC_=null,mT=null,mKey=null,mStep=0;
function ainit(){if(AC_)return;try{AC_=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}
function tone(f,d,type='triangle',v=.05,t0=0){if(!AC_||(G&&G.mute))return;try{const o=AC_.createOscillator(),q=AC_.createGain(),t=AC_.currentTime+t0;o.type=type;o.frequency.value=f;q.gain.setValueAtTime(v,t);q.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(q);q.connect(AC_.destination);o.start(t);o.stop(t+d)}catch(e){}}
function sfx(k){if(k=='sel')tone(880,.06,'square',.025);else if(k=='hit'){tone(150,.16,'sawtooth',.07);tone(90,.2,'square',.05,.03)}else if(k=='heal')[523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.05,i*.09));else if(k=='lvl')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.22,'square',.035,i*.08));else if(k=='cap')tone(330,.1,'square',.04);else if(k=='al'){tone(988,.1,'square',.05);tone(1319,.2,'square',.05,.1)}}
function setMusic(k){if(G&&G.f.silent)k=null;if(k==mKey)return;mKey=k;clearInterval(mT);mT=null;if(!k)return;
 const bt=k=='battle',R=rng(bt?99:k.length*7+k.charCodeAt(0)),minor=bt||['cave','swamp','night','volcano'].includes(k),sc=minor?[0,3,5,7,10]:[0,2,4,7,9],base=bt?196:['snow','sky'].includes(k)?262:220;
 const pat=[];let n=2;for(let i=0;i<32;i++){n=Math.max(0,Math.min(9,n+Math.round((R()-.5)*4)));pat.push(R()<(bt?.85:.6)?n:-1)}
 const f=x=>base*Math.pow(2,(sc[x%5]+12*Math.floor(x/5))/12);mStep=0;
 mT=setInterval(()=>{const i=mStep++%32,v=pat[i];if(v>=0)tone(f(v),bt?.18:.4,bt?'square':'triangle',bt?.022:.035);if(i%4==0){const r=pat[i-i%8];tone(f(r>=0?r%5:0)/2,.5,'sine',.045)}},bt?170:300)}
function silence(on){G.f.silent=on?1:0;document.body.classList.toggle('silent',!!on);setMusic(mode=='battle'?'battle':A?A.b:null)}

// ===== Oberfläche =====
function setTxt(t,who){$('dlg').style.display='block';$('who').style.display=who?'block':'none';$('who').textContent=who||'';$('txt').textContent=t;$('nx').style.visibility='hidden'}
function hideDlg(){$('dlg').style.display='none'}
function say(t,who,auto){return new Promise(res=>{setTxt('',who);const e=$('txt');let i=0,done=0,to;
 const end=()=>{clearTimeout(to);UI.splice(UI.indexOf(h),1);res()};
 const fin=()=>{if(done)return;clearInterval(iv);e.textContent=t;done=1;if(auto)to=setTimeout(end,auto);else $('nx').style.visibility='visible'};
 const iv=setInterval(()=>{i+=2;e.textContent=t.slice(0,i);if(i>=t.length)fin()},20);
 const h={a:()=>{if(!done)fin();else{sfx('sel');end()}}};h.b=h.a;UI.push(h)})}
async function talk(who,lines){for(const l of lines)await say(l,who)}
const bs=(t,ms=800)=>say(t,null,ms);
const _ic={};function icon(s){const c=document.createElement('canvas');c.width=c.height=96;const q=c.getContext('2d');if(_mi[s])q.drawImage(_mi[s],0,0,96,96);else{if(!_ic[s]){const t=_ic[s]=document.createElement('canvas');t.width=t.height=144;const k=t.getContext('2d');k.scale(1.5,1.5);paintMon(k,SP[s],s);FX.relight(t,{mat:monMat(s),rim:sh(TC[SP[s].t1],.55),rimS:.6,seed:s*13})}q.drawImage(_ic[s],0,0,96,96)}return c}
function choose(items,o={}){return new Promise(res=>{const p=document.createElement('div');p.className='pan '+(o.cls||'side');
 if(o.title){const t=document.createElement('div');t.className='pt';t.textContent=o.title;p.appendChild(t)}
 let sel=o.sel||0;const its=items.map(it=>typeof it=='string'?{t:it}:it),back=o.cancel!==false&&!o.noback;if(back)its.push({t:'Zurück',back:1});
 const fin=v=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res(v)};
 const bts=its.map((it,i)=>{const b=document.createElement('button');b.className='bt'+(it.d?' dis':'')+(it.back?' back':'');if(it.c)b.style.setProperty('--c',it.c);
  if(it.mon!=null)b.appendChild(icon(it.mon));const s=document.createElement('span');s.className='bl';const n=document.createElement('b');n.textContent=it.t;s.appendChild(n);
  if(it.s){const u=document.createElement('i');u.textContent=it.s;s.appendChild(u)}
  if(it.hp){const hb=document.createElement('div');hb.className='hpb';const d=document.createElement('div');d.style.width=Math.max(0,100*it.hp[0]/it.hp[1])+'%';hb.appendChild(d);s.appendChild(hb)}
  b.appendChild(s);b.onclick=e=>{e.stopPropagation();ainit();if(it.d)return;fin(it.back?-1:i)};p.appendChild(b);return b});
 const hl=()=>bts.forEach((b,i)=>{b.classList.toggle('sel',i==sel);if(i==sel){if(b.offsetTop<p.scrollTop)p.scrollTop=b.offsetTop-6;else if(b.offsetTop+b.offsetHeight>p.scrollTop+p.clientHeight)p.scrollTop=b.offsetTop+b.offsetHeight-p.clientHeight+6}});
 const cols=o.cols||1,h={a:()=>{const it=its[sel];if(it.d)return;fin(it.back?-1:sel)},b:()=>{if(o.cancel!==false)fin(-1)},dir:(dx,dy)=>{const n=sel+(cols>1?dx:0)+dy*cols;if(n>=0&&n<bts.length){sel=n;hl()}}};
 $('menu').appendChild(p);hl();UI.push(h)})}
async function ask(q,opts){setTxt(q);const r=await choose(opts,{cls:'side',cancel:false});return r}
async function askMon(q,ids){setTxt(q);return choose(ids.map(s=>({t:SP[s].n,s:TY[SP[s].t1]+' · '+SP[s].dx,mon:s,c:TC[SP[s].t1]})),{cls:'full',cancel:false,title:q})}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}
async function fade(v){$('fade').style.opacity=v;await sleep(300)}
async function run(fn){busy++;try{await fn()}catch(e){console.error(e)}finally{busy--;if(!UI.length&&mode=='world')hideDlg()}}

// ===== Animos =====
const xpFor=l=>Math.floor(.8*l*l*l);
function evoAt(s,l){while(SP[s].ev&&l>=SP[s].ev)s++;return s}
function stats(m){const s=SP[m.s],L=m.l,f=b=>Math.floor(b*2*L/100)+5;return{hp:Math.floor(s.hp*2*L/100)+L+10,atk:f(s.atk),def:f(s.def),spd:f(s.spd)}}
function movesAt(s,l){const k=[];for(const[lv,mv]of learnset(s))if(lv<=l&&!k.includes(mv))k.push(mv);return k.slice(-4)}
function mkMon(s,l){s=evoAt(s,l);const m={s,l,x:xpFor(l),st:0,mv:movesAt(s,l)};m.hp=stats(m).hp;return m}
const mname=m=>SP[m.s].n,alive=()=>G.party.filter(m=>m.hp>0),badges=()=>[0,1,2,3,4,5,6,7].filter(i=>G.f['b'+i]).length;
function healAll(){G.party.forEach(m=>{m.hp=stats(m).hp;m.st=0})}
function dex(s,v){G.dex[s]=Math.max(G.dex[s]||0,v)}
async function give(it,n=1){G.bag[it]=(G.bag[it]||0)+n;sfx('heal');await say(`Du erhältst ${n}× ${IT[it].n}!`)}
async function giveMon(s,l){const m=mkMon(s,l);dex(m.s,2);if(G.party.length<6)G.party.push(m);else G.box.push(m);sfx('lvl');await say(`${mname(m)} gehört jetzt zu deinem Team!`)}
function fight(o){return battle({team:o.team.map(([s,l])=>mkMon(s,l)),tr:o.wild?null:{name:o.name},pal:o.pal,norun:o.norun})}
function save(){if(!G)return;G.x=P.x;G.y=P.y;G.dir=P.dir;const s=JSON.stringify(G);mem=s;try{localStorage.setItem('animora1',s)}catch(e){}}
function loadSave(){try{return localStorage.getItem('animora1')||mem}catch(e){return mem}}

// ===== Welt =====
const vis=n=>!(n.hide&&n.hide())&&!(n.tr&&n.tr.gone&&G.d[n.tr.key]);
const npcAt=(x,y)=>A.npcs.find(n=>n.x==x&&n.y==y&&vis(n));
function solid(x,y){if(x<0||y<0||x>=A.w||y>=A.h)return true;const i=y*A.w+x,o=A.o[i];return A.g[i]=='w'||(o&&BLOCK.includes(o))||!!npcAt(x,y)}
function loadArea(id,x,y,dir){A=genArea(id);G.a=id;G.v[id]=1;
 for(const i in A.chests)A.o[i]=G.f[A.chests[i].k]?'':'c';
 if(x==null){const b=A.blds.find(b=>b.type=='heal'||b.type=='home');x=b?b.fx:A.path[0][0];y=b?b.fy:A.path[0][1]}
 P.x=P.tx=x;P.y=P.ty=y;P.dir=dir||0;P.mv=0;parts=[];wfx=[];toast(A.def.n);setMusic(A.b)}
async function gateGo(k){const to=G.a+(k=='next'?1:-1);await fade(1);loadArea(to,0,0);const t=A.gates[k=='next'?'prev':'next'],v=INW[t.s];P.x=P.tx=t.x+v[0];P.y=P.ty=t.y+v[1];P.dir=dirOf(v);await fade(0);save()}
function wildMon(){const e=A.def.enc;let tot=0;e.forEach(x=>tot+=x[1]);let r=rnd()*tot,s=e[0][0];for(const x of e){r-=x[1];if(r<=0){s=x[0];break}}return mkMon(s,ri(A.def.lv[0],A.def.lv[1]))}
async function runTrainer(n){const t=n.tr;if(G.d[t.key]){await say(t.post||'Guter Kampf!',n.name);return}
 await talk(t.name,t.pre||[]);const r=await battle({team:t.team.map(([s,l])=>mkMon(s,l)),tr:t,pal:n.pal});if(r!='win')return;G.d[t.key]=1;
 if(t.leader!=null){const L=GYMS[t.leader];await talk(L.n,L.post);if(t.leader<8){G.f['b'+t.leader]=1;sfx('lvl');await say(`Du erhältst das ${L.badge}!`)}else{G.f.champ=1;sfx('lvl');await say(`Du erhältst die ${L.badge}!`);await talk('',STORY.credits)}}
 if(t.after)await t.after(n);save()}
async function step(){const i=P.y*A.w+P.x,o=A.o[i];
 for(const k in A.gates){const t=A.gates[k];if(t.x==P.x&&t.y==P.y)return gateGo(k)}
 if(o=='D')return door(A.doors[i]);
 if(o=='X'){await fade(1);const r=G.ret;loadArea(r.a,r.x,r.y,0);await fade(0);return}
 for(const n of A.npcs){if(!n.tr||G.d[n.tr.key]||!vis(n))continue;const dx=P.x-n.x,dy=P.y-n.y,vx=DX[n.dir],vy=DY[n.dir],k=vx?dx/vx:dy/vy;
  if(k>=1&&k<=4&&dx==vx*k&&dy==vy*k){let ok=1;for(let j=1;j<k;j++)if(solid(n.x+vx*j,n.y+vy*j))ok=0;if(!ok)continue;
   alertN=n;sfx('al');await sleep(550);alertN=null;P.dir=3-n.dir;await runTrainer(n);return}}
 if(G.party.length&&A.def.enc&&rnd()<(A.cave?.07:o=='g'?.14:0))await battle({team:[wildMon()]})}
async function door(b){const back=()=>{P.x=P.tx=b.fx;P.y=P.ty=b.fy;P.dir=0};
 if(b.type=='gym'||b.type=='hall'){if(b.type=='hall'&&!G.f.end){back();await say('Die Tore der Halle sind noch verschlossen.');return}
  G.ret={a:G.a,x:b.fx,y:b.fy};await fade(1);loadArea(100+(b.type=='hall'?8:b.gym),5,10,3);await fade(0);return}
 if(houseOpen(b)){G.ret={a:G.a,x:b.fx,y:b.fy};if(b.type=='home')G.heal={a:G.a,x:b.fx,y:b.fy};await fade(1);loadArea(200+G.a*10+A.blds.indexOf(b),4,6,3);await fade(0);return}
 back();
 if(b.type=='heal'){const c=await ask('Willkommen im Ruhehaus. Was möchtest du?',['Team heilen','Lager','Gehen']);
  if(c==0){await fade(1);healAll();sfx('heal');G.heal={a:G.a,x:b.fx,y:b.fy};await fade(0);save();await say('Dein Team ist wieder fit. Das Spiel wurde gespeichert.')}else if(c==1)await boxMenu()}
 else if(b.type=='shop')await shop();
 else if(b.type=='home'){healAll();sfx('heal');G.heal={a:G.a,x:b.fx,y:b.fy};save();await say('Dein Zuhause. Du ruhst dich kurz aus. Dein Team ist wieder fit.')}
 else if(b.type=='lab')await say('Das Labor von Professorin Linde. Überall liegen Notizen über das Urlied.');
 else{await say('Die Tür ist abgeschlossen. Von drinnen ruft jemand:');await say(HOUSE[(b.v*7+G.a)%HOUSE.length],'Bewohner');const k='h'+G.a+'_'+b.v;if(b.v%2==0&&!G.f[k]){G.f[k]=1;await give(badges()>3?1:0,1)}}}
async function interact(){const x=P.x+DX[P.dir],y=P.y+DY[P.dir];if(x<0||y<0||x>=A.w||y>=A.h)return;const n=npcAt(x,y),i=y*A.w+x;
 if(n){n.dir=3-P.dir;TALKPAL=n.pal;try{if(n.tr)await runTrainer(n);else if(n.fn)await n.fn(n);else await talk(n.name,n.lines||['…'])}finally{TALKPAL=null}}
 else if(A.o[i]=='c'){const c=A.chests[i];G.f[c.k]=1;A.o[i]='';await give(c.it,1)}
 else if(A.g[i]=='w')await say(BIO[A.b].lava?'Die Lava glüht. Besser nicht anfassen.':'Das Wasser glitzert ruhig.')}
async function shop(){const nb=badges(),st=[0,3,6].concat(nb>=2?[1,5]:[],nb>=4?[4]:[],nb>=6?[2]:[]);let sel=0;
 for(;;){hideDlg();const i=await choose(st.map(k=>({t:IT[k].n+' · '+IT[k].p+' Taler',s:IT[k].d+' · Du hast '+(G.bag[k]||0),ic:ITI[k][0],c:ITI[k][1]})),{cls:'full',title:'Markt · '+G.money+' Taler',sel});
  if(i<0)return;sel=i;const k=st[i];if(G.money<IT[k].p){await say('Dafür reichen deine Taler nicht.');continue}G.money-=IT[k].p;G.bag[k]=(G.bag[k]||0)+1}}
const monItem=(m,d)=>({t:mname(m)+'  Lv '+m.l,s:Math.max(0,m.hp)+' / '+stats(m).hp+' KP'+['',' · Gift',' · Brand',' · Lähmung'][m.st],mon:m.s,hp:[m.hp,stats(m).hp],c:TC[SP[m.s].t1],d});
async function boxMenu(){if(!G.box.length){await say('Das Lager ist leer.');return}hideDlg();
 const i=await choose(G.box.map(m=>monItem(m)),{cls:'full',title:'Lager'});if(i<0)return;
 if(G.party.length<6){G.party.push(G.box.splice(i,1)[0]);await say('Ins Team aufgenommen.');return}
 const j=await choose(G.party.map(m=>monItem(m)),{cls:'full',title:'Mit wem tauschen?'});if(j<0)return;[G.party[j],G.box[i]]=[G.box[i],G.party[j]];await say('Getauscht.')}
async function useItem(k,m){const it=IT[k],mx=stats(m).hp,tell=mode=='battle'?bs:say;
 if(it.heal){if(m.hp<=0||m.hp>=mx){await tell('Das hätte keine Wirkung.');return false}m.hp=Math.min(mx,m.hp+it.heal)}
 else if(it.rev){if(m.hp>0){await tell('Das hätte keine Wirkung.');return false}m.hp=Math.floor(mx/2)}
 else if(it.cure){if(!m.st||m.hp<=0){await tell('Das hätte keine Wirkung.');return false}m.st=0}
 G.bag[k]--;sfx('heal');if(B&&B.p.m==m)await hpAnim(B.p);await tell(`${it.n} wirkt bei ${mname(m)}.`);return true}
async function bagMenu(){const ks=IT.map((_,i)=>i).filter(i=>G.bag[i]>0);if(!ks.length){await(mode=='battle'?bs:say)('Dein Beutel ist leer.');return null}
 const i=await choose(ks.map(k=>({t:IT[k].n+'  ×'+G.bag[k],s:IT[k].d,ic:ITI[k][0],c:ITI[k][1]})),{cls:'full',title:'Beutel'});if(i<0)return null;const k=ks[i];
 if(IT[k].ball){if(mode!='battle'){await say('Kapseln wirfst du im Kampf.');return null}if(B.o.tr){await bs('Das Animo gehört jemandem. Das wäre Diebstahl!');return null}return{k:'ball',it:k}}
 const j=await choose(G.party.map(m=>monItem(m)),{cls:'full',title:'Für wen?'});if(j<0)return null;return await useItem(k,G.party[j])?{k:'it'}:null}
function goal(){const n=badges();if(!G.f.starter)return'Sprich mit Prof. Linde. Sie steht neben dem Labor in Lindhain.';if(n<8){const i=[0,1,2,3,4,5,6,7].find(k=>!G.f['b'+k]),t=AREAS.find(a=>a.gym==i);return`Reise nach ${t.n} und fordere ${GYMS[i].n} in der Halle heraus. (${GYMS[i].ti})`}
 if(!G.f.end)return'Steige über den Sternenpfad zur Himmelsspitze auf und stelle Meister Vael.';if(!G.f.champ)return'Betritt die goldene Halle in Wächterhalle. Die Erste Wächterin wartet.';return G.f.aeo?'Du hast das Urlied gerettet. Fülle jetzt deinen Animodex!':'Auf der Himmelsspitze wartet noch eine Lichtspur auf dich …'}
function showMon(s,txt){return new Promise(res=>{const sp=SP[s],p=document.createElement('div');p.className='pan full card';p.style.setProperty('--c',TC[sp.t1]);
 const c=document.createElement('canvas');c.width=c.height=96*S;c.getContext('2d').drawImage(monImg(s),0,0);const h1=document.createElement('div');h1.className='pt';h1.textContent=sp.n;
 const tg=document.createElement('div');tg.className='tgs';[sp.t1,sp.t2].forEach(t=>{if(t<0)return;const e=document.createElement('span');e.textContent=TY[t];e.style.background=TC[t];tg.appendChild(e)});
 const tx=document.createElement('div');tx.className='ctx';tx.textContent=txt;const hn=document.createElement('div');hn.className='chn';hn.textContent='Tippen oder A: weiter';p.append(h1,c,tg,tx,hn);
 const h={a:()=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res()}};h.b=h.a;p.onclick=h.a;$('menu').appendChild(p);UI.push(h)})}
async function mainMenu(){let qd=0;for(;;){if(qd)return;hideDlg();const c0=QM!=null?(qd=1,QM):await choose([{t:'Ziel',c:'#e8a020',ic:'ziel'},{t:'Team',c:'#48a838',ic:'team'},{t:'Beutel',c:'#f06838',ic:'bag'},{t:'Animodex',c:'#3a80e8',ic:'dex'},{t:'Karte & Reise',c:'#a050c0',ic:'map'},{t:'Speichern',c:'#38a8c8',ic:'save'},{t:'Einstellungen',c:'#7a7490',ic:'set'}],{cls:'side',title:G.name+' · '+G.money+' T · '+badges()+' Siegel'});
 QM=null;if(c0<0)return;if(c0==0){await say(goal(),'Ziel');continue}const c=c0-1;
 if(c==0){if(!G.party.length){await say('Du hast noch kein Animo.');continue}const i=await choose(G.party.map(m=>monItem(m)),{cls:'full',title:'Team'});if(i<0)continue;const m=G.party[i],s=SP[m.s],t=stats(m);
  const a=await choose(['Info','Nach vorne'],{cls:'mid',title:mname(m)});if(a==1){G.party.splice(i,1);G.party.unshift(m)}
  else if(a==0){hideDlg();await showMon(m.s,s.dx,m)}}
 else if(c==1)await bagMenu();
 else if(c==2){let ds=0;for(;;){const i=await dexGrid(ds);if(i<0)break;ds=i;hideDlg();await showMon(i,SP[i].dx+(G.dex[i]==2?'\n\nGefangen ✓':'\n\nBisher nur gesehen.'))}}
 else if(c==3){const t=await worldMap();if(t>=0&&t!=G.a){await fade(1);loadArea(t);await fade(0);return}}
 else if(c==4){save();await say('Gespeichert.')}
 else await settings()}}

// ===== Kampf =====
const sm=v=>v>=0?(2+v)/2:2/(2-v),mkSide=m=>({m,st:stats(m),dhp:m.hp,stg:{atk:0,def:0,spd:0},a:1,sc:1,dy:0,fl:0});
const nm=s=>s===B.p?mname(s.m):(B.o.tr?'Gegn. ':'Wildes ')+mname(s.m),spd=s=>s.st.spd*sm(s.stg.spd)*(s.m.st==3?.5:1),pos=s=>s===B.p?{x:112,y:200}:{x:305,y:100};
const hpAnim=s=>{const a=s.dhp,b=s.m.hp;return anim(350,p=>s.dhp=a+(b-a)*p)};
async function hurt(s,d,c){s.m.hp=Math.max(0,s.m.hp-d);s.fl=14;B.sh=9;const q=pos(s);B.dn={x:q.x,y:q.y-30,t:tick,d,c:c||'#ffffff'};await hpAnim(s)}
async function fx(f,ms){f.p=0;if(f.from)f.u=f.from,f.from=pos(f.from);f.to=pos(f.to);B.fx=f;await anim(ms,p=>f.p=p);B.fx=null}
async function learn(m,mv){if(m.mv.includes(mv))return;if(m.mv.length<4){m.mv.push(mv);await bs(`${mname(m)} lernt ${MV[mv].n}!`,1000);return}
 setTxt(`${mname(m)} will ${MV[mv].n} lernen. Welche Attacke soll es vergessen?`);
 const i=await choose(m.mv.map(k=>({t:MV[k].n,s:TY[MV[k].t]+(MV[k].p?' · Stärke '+MV[k].p:' · '+UTX[MV[k].u]),c:TC[MV[k].t]})).concat([{t:MV[mv].n+' nicht lernen',s:TY[MV[mv].t]+(MV[mv].p?' · Stärke '+MV[mv].p:' · '+UTX[MV[mv].u])}]),{cls:'full',cancel:false,title:'Neue Attacke: '+MV[mv].n});
 if(i<4){const old=MV[m.mv[i]].n;m.mv[i]=mv;await bs(`${mname(m)} vergisst ${old} und lernt ${MV[mv].n}!`,1100)}}
async function addXp(m,amt){m.x+=amt;while(m.l<100&&m.x>=xpFor(m.l+1)){const o=stats(m).hp;m.l++;const n=stats(m).hp;if(m.hp>0)m.hp+=n-o;sfx('lvl');if(B&&B.p.m==m){B.p.st=stats(m);B.p.dhp=m.hp}
  await bs(`${mname(m)} erreicht Level ${m.l}!`,900);for(const[lv,mv]of learnset(m.s))if(lv==m.l)await learn(m,mv);if(SP[m.s].ev&&m.l>=SP[m.s].ev)m.evo=1}}
async function evolve(m){const a=m.s,b=a+1;B.evo={a,b,p:0};await bs(`Was ist das? ${SP[a].n} verändert sich!`,1200);sfx('lvl');await anim(2400,p=>B.evo.p=p);
 const o=stats(m).hp;m.s=b;if(m.hp>0)m.hp+=stats(m).hp-o;dex(b,2);sfx('lvl');await say(`${SP[a].n} wurde zu ${SP[b].n}!`);
 const pre=learnset(a).map(e=>e[1]),nw=learnset(b).filter(e=>e[0]<=m.l&&!pre.includes(e[1])).pop();if(nw)await learn(m,nw[1]);B.evo=null}
async function useMove(u,t,mv,ip){if(u.m.st==3&&rnd()<.25){await bs(`${nm(u)} ist gelähmt und kann sich nicht rühren!`);return}
 await bs(`${nm(u)} setzt ${mv.n} ein!`,650);
 if(mv.u){await fx({k:'buff',to:mv.u=='atk-'||mv.u=='par'?t:u,c:TC[mv.t]},520);const k=mv.u.slice(0,3),N={atk:'Angriff',def:'Abwehr',spd:'Tempo'};
  if(mv.u=='heal'){if(u.m.hp>=u.st.hp)await bs('Es hat schon alle KP.');else{u.m.hp=Math.min(u.st.hp,u.m.hp+Math.floor(u.st.hp/2));sfx('heal');await hpAnim(u);await bs(`${nm(u)} heilt sich!`)}}
  else if(mv.u=='atk-'){if(t.stg.atk<=-4)await bs('Es wirkt nicht weiter.');else{t.stg.atk--;await bs(`Angriff von ${nm(t)} sinkt!`)}}
  else if(mv.u=='par'){if(t.m.st)await bs('Es hat keine Wirkung.');else{t.m.st=3;await bs(`${nm(t)} ist gelähmt!`)}}
  else if(u.stg[k]>=4)await bs('Es wirkt nicht weiter.');else{u.stg[k]++;await bs(`${N[k]} von ${nm(u)} steigt!`)}
  return}
 if(rnd()*100>mv.a){await bs('Der Angriff geht daneben!');return}
 await fx({k:'atk',t:mv.t,from:u,to:t,ip},640);
 const ts=SP[t.m.s],us=SP[u.m.s],e=eff(mv.t,ts.t1)*eff(mv.t,ts.t2),crit=rnd()<.07?1.5:1,stab=mv.t==us.t1||mv.t==us.t2?1.5:1;
 const atk=u.st.atk*sm(u.stg.atk)*(u.m.st==2?.75:1),def=t.st.def*sm(t.stg.def);
 const d=Math.max(1,Math.floor((((2*u.m.l/5+2)*mv.p*atk/def)/50+2)*stab*e*crit*(.85+rnd()*.15)));
 sfx('hit');await hurt(t,d,e>1?'#ffe04a':crit>1?'#ff8a5a':'#ffffff');
 if(crit>1)await bs('Volltreffer!',550);if(e>1)await bs('Das ist sehr effektiv!',650);else if(e<1)await bs('Das ist nicht sehr effektiv …',650);
 if(t.m.hp>0&&mv.p>40){const sec={2:[2,.12,'fängt Feuer'],4:[3,.12,'ist gelähmt'],10:[1,.25,'wurde vergiftet']}[mv.t];
  if(sec&&!t.m.st&&rnd()<sec[1]){t.m.st=sec[0];await bs(`${nm(t)} ${sec[2]}!`)}
  if(mv.t==6&&rnd()<.2&&t.stg.spd>-4){t.stg.spd--;await bs(`Tempo von ${nm(t)} sinkt!`)}
  if(mv.t==8&&rnd()<.15&&t.stg.def>-4){t.stg.def--;await bs(`Abwehr von ${nm(t)} sinkt!`)}}}
function aiMove(){const ms=B.e.m.mv.map(k=>MV[k]),ts=SP[B.p.m.s],us=SP[B.e.m.s];let best=ms[0],bv=-1;
 for(const m of ms){const v=m.u?(m.u=='heal'?(B.e.m.hp<B.e.st.hp*.4?120:0):18+rnd()*25):m.p*eff(m.t,ts.t1)*eff(m.t,ts.t2)*(m.t==us.t1||m.t==us.t2?1.5:1)*m.a/100;if(v>bv){bv=v;best=m}}
 return rnd()<.75?best:ms[rnd()*ms.length|0]}
async function pickMon(force){hideDlg();const i=await choose(G.party.map(m=>monItem(m,m.hp<=0||m==B.p.m)),{cls:'full',title:force?'Wen schickst du?':'Team',cancel:!force});return i}
async function sendOut(i){B.p=mkSide(G.party[i]);B.p.sc=0;await bs(`Los, ${mname(B.p.m)}!`,500);await anim(250,p=>B.p.sc=p)}
async function throwBall(k){G.bag[k]--;const e=B.e,m=e.m,sup=IT[k].ball>1;await bs(`Du wirfst eine ${IT[k].n}!`,500);
 B.cap={x:112,y:200,r:0,sup};sfx('cap');await anim(480,p=>{B.cap.x=112+193*p;B.cap.y=200-100*p-Math.sin(p*3.14)*70;B.cap.r=p*12});
 await anim(260,p=>e.sc=1-p);await anim(300,p=>B.cap.y=100+42*p);
 const pr=((3*e.st.hp-2*m.hp)/(3*e.st.hp))*SP[m.s].cr*IT[k].ball*(m.st?1.5:1)*1.7,ok=rnd()<pr,n=ok?3:ri(0,2);
 for(let i=0;i<n;i++){sfx('cap');await anim(420,p=>B.cap.r=Math.sin(p*6.28)*.5);await sleep(220)}
 if(ok){sfx('lvl');B.cap.ok=1;await say(`Gefangen! ${mname(m)} gehört jetzt zu dir!`);dex(m.s,2);if(G.party.length<6)G.party.push(m);else{G.box.push(m);await say('Dein Team ist voll. Es wartet im Lager des Ruhehauses.')}B.cap=null;return true}
 B.cap=null;await anim(220,p=>e.sc=p);await bs('Oh nein! Es hat sich befreit!');return false}
async function pAction(){for(;;){setTxt(`Was soll ${mname(B.p.m)} tun?`);
 const c=await choose([{t:'Kampf',c:'#e8455c',ic:'swords'},{t:'Beutel',c:'#e89a20',ic:'bag'},{t:'Team',c:'#48a838',ic:'team'},{t:'Flucht',c:'#3a80e8',ic:'run'}],{cls:'act',cols:2,cancel:false});
 if(c==0){setTxt('Wähle eine Attacke. (B = zurück)');const ms=B.p.m.mv.map(i=>MV[i]),es=SP[B.e.m.s],ef=m=>{const e=eff(m.t,es.t1)*eff(m.t,es.t2);return e>1?' ▲ stark':e<1?' ▼ schwach':''},k=await choose(ms.map(m=>({t:m.n,s:TY[m.t]+(m.p?' · '+m.p+ef(m):' · '+UTX[m.u]),c:TC[m.t]})).concat([{t:'Zurück',s:'',c:'#888888'}]).slice(0,ms.length<4?ms.length+1:4),{cls:'mvs',cols:2,noback:1});if(k>=0&&k<ms.length)return{k:'mv',mv:ms[k]}}
 else if(c==1){hideDlg();const r=await bagMenu();if(r)return r}
 else if(c==2){const i=await pickMon(false);if(i>=0){await bs(`Komm zurück, ${mname(B.p.m)}!`,500);await sendOut(i);return{k:'sw'}}}
 else return{k:'run'}}}
async function flash(){const f=$('fade');f.style.transition='none';for(let i=0;i<3;i++){f.style.background='#fff';f.style.opacity=.8;await sleep(60);f.style.opacity=0;await sleep(60)}f.style.background='#000';void f.offsetWidth;f.style.transition=''}
async function battle(o){setMusic('battle');sfx('al');await flash();await fade(1);hideDlg();
 B={bio:o.bio||A.b,o,foes:o.team,fi:0,fx:null,sh:0,cap:null,evo:null};B.e=mkSide(o.team[0]);B.p=mkSide(G.party.find(m=>m.hp>0));B.e.ex=260;B.p.ex=-260;if(o.tr&&o.pal){B.tp={pal:o.pal,x:0};B.e.ex=0;B.e.sc=0}mode='battle';dex(B.e.m.s,1);setTxt('');await fade(0);await anim(520,p=>{const q=1-ease(p);if(!B.tp)B.e.ex=260*q;else B.tp.x=260*q;B.p.ex=-260*q});
 await bs(o.tr?`${o.tr.name} fordert dich heraus!`:`Ein wildes ${mname(B.e.m)} erscheint!`,950);if(o.tr)await bs(`${o.tr.name} schickt ${mname(B.e.m)}!`);if(B.tp)await anim(380,p=>{B.tp.x=p*170;B.e.sc=ease(p)});await bs(`Los, ${mname(B.p.m)}!`,600);
 let res=null;const part=new Set([B.p.m]);
 while(!res){const act=await pAction();
  if(act.k=='run'){if(o.tr||o.norun){await bs('Hier kannst du nicht fliehen!');continue}if(rnd()<.85||spd(B.p)>=spd(B.e)){await bs('Du bist entkommen.');res='run';break}await bs('Die Flucht ist gescheitert!')}
  else if(act.k=='ball'){if(await throwBall(act.it)){res='catch';break}}
  else if(act.k=='sw')part.add(B.p.m);
  const emv=aiMove();
  if(act.k=='mv'){const pf=spd(B.p)>spd(B.e)||(spd(B.p)==spd(B.e)&&rnd()<.5),ord=pf?[[B.p,B.e,act.mv,1],[B.e,B.p,emv,0]]:[[B.e,B.p,emv,0],[B.p,B.e,act.mv,1]];
   for(const[u,t,mv,ip]of ord)if(u.m.hp>0&&t.m.hp>0)await useMove(u,t,mv,ip)}
  else if(B.e.m.hp>0&&B.p.m.hp>0)await useMove(B.e,B.p,emv,0);
  for(const s of[B.p,B.e])if(s.m.hp>0&&(s.m.st==1||s.m.st==2)){await hurt(s,Math.max(1,Math.floor(s.st.hp/(s.m.st==1?10:12))));await bs(`${nm(s)} leidet unter ${s.m.st==1?'Gift':'Brand'}!`,600)}
  if(B.e.m.hp<=0){await bs(`${nm(B.e)} wurde besiegt!`,700);await anim(350,p=>{B.e.a=1-p;B.e.dy=p*24});
   const f=B.e.m,fs=SP[f.s],base=Math.floor((fs.hp+fs.atk+fs.def+fs.spd)/4.5*f.l/6*2.5*(o.tr?1.5:1)),ps=[...part].filter(m=>m.hp>0);
   for(const m of G.party){if(m.hp<=0)continue;const got=ps.includes(m)?Math.floor(base/ps.length):Math.floor(base*.3);if(m==B.p.m)await bs(`${mname(m)} erhält ${got} Erfahrung.`,600);await addXp(m,got)}
   B.fi++;if(B.fi<B.foes.length){B.e=mkSide(B.foes[B.fi]);dex(B.e.m.s,1);B.e.sc=0;await bs(`${o.tr.name} schickt ${mname(B.e.m)}!`,700);await anim(250,p=>B.e.sc=p);part.clear();part.add(B.p.m)}else res='win'}
  if(B.p.m.hp<=0){await bs(`${mname(B.p.m)} wurde besiegt!`,700);await anim(350,p=>{B.p.a=1-p;B.p.dy=p*24});
   if(!alive().length)res='lose';else if(!res){const i=await pickMon(true);await sendOut(i);part.add(B.p.m)}}}
 if(res=='win'&&B.tp)await anim(380,p=>B.tp.x=170*(1-ease(p)));
 if(res=='win'&&o.tr){const mny=o.team.reduce((a,m)=>a+m.l,0)*14;G.money+=mny;await say(`Du hast ${o.tr.name} besiegt!`);await bs(`Du erhältst ${mny} Taler.`,900)}
 if(res=='lose')await say('Alle deine Animos sind erschöpft …');
 else for(const m of G.party)if(m.evo){delete m.evo;if(SP[m.s].ev&&m.l>=SP[m.s].ev)await evolve(m)}
 G.party.forEach(m=>delete m.evo);
 await fade(1);B=null;mode='world';hideDlg();
 if(res=='lose'){G.money-=Math.floor(G.money*.1);healAll();const h=G.heal;loadArea(h.a,h.x,h.y,0)}
 setMusic(A.b);await fade(0);if(res=='lose')await say('Du wachst am letzten Rastplatz auf. Dein Team ist wieder fit.');return res}

// ===== Zeichnen: Kampf =====
function bbg(b){return _ti['bgP'+b]||(_ti['bgP'+b]=FX.paintBG(bbg0(b),{hz:150/VH,sx:318/VW,sy:.13,dark:!!(BIO[b].glow||BIO[b].dark),seed:b.length*7+b.charCodeAt(0)}))}
const _ms={};function monShadow(id){return _ms[id]||(_ms[id]=FX.shadowOf(monImg(id)))}
function rayImg(){return timg('ray2',300,VH,q=>{q.save();const r=q.createLinearGradient(20,0,100,0);r.addColorStop(0,'rgba(255,240,190,0)');r.addColorStop(.5,'rgba(255,240,190,1)');r.addColorStop(1,'rgba(255,240,190,0)');q.fillStyle=r;q.transform(1,0,-.45,1,180,0);q.fillRect(0,0,120,VH);q.restore();q.globalCompositeOperation='destination-in';const m=q.createLinearGradient(0,0,0,VH);m.addColorStop(0,'#000');m.addColorStop(.55,'rgba(0,0,0,.7)');m.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=m;q.fillRect(0,0,300,VH)})}
function bbg0(b){return timg('bg'+b,VW,VH,q=>{const B_=BIO[b],R=rng(b.length*3+b.charCodeAt(1)),dk=!!(B_.glow||B_.dark),cave=b=='cave',HZ=150;
 const s=q.createLinearGradient(0,0,0,HZ+20);s.addColorStop(0,sh(B_.sky[0],-.15));s.addColorStop(.55,B_.sky[0]);s.addColorStop(1,B_.sky[1]);q.fillStyle=s;q.fillRect(0,0,VW,VH);
 if(dk&&!cave)for(let i=0;i<90;i++){const r=R()*1.1+.3;el(q,R()*VW,R()*HZ,r,r,`rgba(255,255,255,${.3+R()*.7})`)}
 if(!cave){const sx=318,sy=dk?40:46,c=dk?'#e8ecff':'#fff8d8';for(let i=5;i>0;i--)el(q,sx,sy,18+i*11,18+i*11,dk?`rgba(200,210,255,${.035})`:`rgba(255,244,190,${.07})`);el(q,sx,sy,19,19,c);if(dk){el(q,sx-6,sy-4,4,4,'#c8cce8');el(q,sx+5,sy+6,3,3,'#c8cce8')}
  else{q.save();q.globalAlpha=.07;q.fillStyle='#fff';for(let i=0;i<9;i++){const n=i*.7+.2;q.beginPath();q.moveTo(sx,sy);q.lineTo(sx+Math.cos(n)*420,sy+Math.sin(n)*420);q.lineTo(sx+Math.cos(n+.16)*420,sy+Math.sin(n+.16)*420);q.fill()}q.restore()}
  if(b=='snow'){for(let k=0;k<3;k++){const y0=22+k*20,ag=q.createLinearGradient(0,y0-14,0,y0+26);ag.addColorStop(0,'rgba(120,255,200,0)');ag.addColorStop(.4,['rgba(120,255,200,.3)','rgba(140,200,255,.26)','rgba(200,150,255,.2)'][k]);ag.addColorStop(1,'rgba(120,255,200,0)');q.fillStyle=ag;q.beginPath();q.moveTo(0,y0+26);for(let x=0;x<=VW;x+=8)q.lineTo(x,y0-12+Math.sin(x/46+k*2)*9+Math.sin(x/19+k)*3);for(let x=VW;x>=0;x-=8)q.lineTo(x,y0+24+Math.sin(x/60+k)*8);q.fill()}}
  if(dk){for(let i=0;i<10;i++){const x=R()*VW,y=R()*(HZ-50),r=1.6+R()*2.4;q.strokeStyle='rgba(255,255,255,.85)';q.lineWidth=.6;q.beginPath();q.moveTo(x-r,y);q.lineTo(x+r,y);q.moveTo(x,y-r);q.lineTo(x,y+r);q.stroke();el(q,x,y,.9,.9,'#ffffff')}
   const sg=q.createLinearGradient(70,22,140,48);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(1,'rgba(255,255,255,.9)');q.strokeStyle=sg;q.lineWidth=1.4;q.beginPath();q.moveTo(70,22);q.lineTo(140,48);q.stroke();el(q,140,48,1.6,1.6,'#ffffff');
   el(q,sx-2,sy+8,5,4,'rgba(170,176,214,.8)');el(q,sx+8,sy-7,2.4,2.2,'rgba(170,176,214,.8)');el(q,sx-9,sy+3,2,1.8,'rgba(170,176,214,.7)');q.lineWidth=1.2;el(q,sx,sy,19,19,null,'rgba(255,255,255,.5)')}
  for(let i=0;i<4;i++){const cx=R()*VW,cy=14+R()*72,w=(30+R()*44)*(.6+cy/120),A=dk?.2:b=='volcano'?.45:.9,cc=b=='volcano'?'#4a2a2a':dk?'#8a88c8':'#ffffff',cs=b=='volcano'?'#2a1414':dk?'#4a4a90':sh(B_.sky[0],.35),ch=b=='volcano'?'#c86a3a':dk?'#c8c8f0':'#fffdf0';
   q.globalAlpha=A;el(q,cx,cy+5,w*.85,w*.13,cs);for(let k=0;k<6;k++){const px=cx+(k-2.5)*w*.27,py=cy-Math.sin(k*.75+.3)*w*.16,r=w*(.2+.1*Math.sin(k*1.9+i));el(q,px,py+2.5,r,r*.72,cs);el(q,px,py,r,r*.7,cc);el(q,px+r*.25,py-r*.25,r*.55,r*.38,ch)}
   q.globalAlpha=A*.5;for(let k=0;k<3;k++)el(q,cx+(k-1)*w*.35,cy+7+k%2,w*.3,1.2,cs);q.globalAlpha=1}
  if(!dk&&b!='volcano')for(let i=0;i<3;i++){const x=30+R()*230,y=18+R()*62,z=2+R()*2.6;q.strokeStyle='rgba(40,50,80,.65)';q.lineWidth=.9;q.lineCap='round';q.beginPath();q.moveTo(x-z,y-z*.3);q.quadraticCurveTo(x-z*.4,y-z*.9,x,y);q.quadraticCurveTo(x+z*.4,y-z*.9,x+z,y-z*.3);q.stroke()}
  if(b=='sky')for(const[ix,iy,iw]of[[64,58,34],[196,34,24]]){poly(q,[ix-iw,iy,ix-iw*.5,iy+iw*.55,ix-iw*.1,iy+iw*.4,ix+iw*.15,iy+iw*.9,ix+iw*.5,iy+iw*.45,ix+iw,iy],'#b8a890');poly(q,[ix-iw,iy,ix-iw*.5,iy+iw*.55,ix-iw*.1,iy+iw*.4,ix,iy],'#8a7c6c');el(q,ix,iy,iw,iw*.2,'#8ac878');el(q,ix-iw*.2,iy-1,iw*.6,iw*.1,'#b4e09a');
   q.strokeStyle='rgba(200,230,255,.85)';q.lineWidth=1.6;q.beginPath();q.moveTo(ix+iw*.55,iy+2);q.lineTo(ix+iw*.55,iy+iw*1.3);q.stroke();q.fillStyle='#6a4a2e';q.fillRect(ix-iw*.4-.8,iy-9,1.6,8);el(q,ix-iw*.4,iy-11,5.5,5,'#f2eefa');el(q,ix-iw*.4+1.5,iy-12.4,3,2.4,'#ffffff');q.fillStyle='#f4f0ff';q.fillRect(ix+iw*.2,iy-12,3,12);q.fillStyle='#e8c860';q.fillRect(ix+iw*.2-1,iy-13.4,5,1.8)}
  if(b=='beach'){const bx=84,by=HZ-11;poly(q,[bx-9,by,bx+9,by,bx+6,by+4,bx-6,by+4],'#7a4a2a');q.fillStyle='#5a3a22';q.fillRect(bx-.5,by-18,1,18);poly(q,[bx+1,by-17,bx+11,by-2,bx+1,by-2],'#fff8ea');poly(q,[bx-1,by-14,bx-8,by-2,bx-1,by-2],'#f0e0c8');poly(q,[bx,by-20,bx+5,by-18.6,bx,by-17.2],'#e84a5a')}}
 const far=sh(B_.sky[1],-.18);
 for(let L=0;L<3;L++){const base=HZ-34+L*17,amp=[58,40,26][L],col=L==0?far:sh(B_.lf,[.38,.16,-.08][L]),g2=q.createLinearGradient(0,base-amp,0,base+40);g2.addColorStop(0,col);g2.addColorStop(1,sh(col,L==0?.12:-.16));q.fillStyle=g2;
  const pts=[];q.beginPath();q.moveTo(0,VH);for(let x=0;x<=VW;x+=4){const y=base-(L==0&&(b=='mountain'||b=='snow'||b=='volcano'||b=='sky')?Math.abs(noise(x/42,L*9,b.length)-.5)*2*amp*1.5:noise(x/(70-L*14),L*9,b.length+L)*amp);pts.push([x,y]);q.lineTo(x,y)}q.lineTo(VW,VH);q.fill();
  if(L==0){q.save();q.beginPath();q.moveTo(0,VH);pts.forEach(p=>q.lineTo(p[0],p[1]));q.lineTo(VW,VH);q.clip();
   const jag=b=='mountain'||b=='snow'||b=='volcano'||b=='sky';
   if(!jag){const lg=q.createLinearGradient(0,base-amp,VW,base);lg.addColorStop(0,'rgba(30,30,80,.14)');lg.addColorStop(1,'rgba(255,250,225,.18)');q.fillStyle=lg;q.fillRect(0,0,VW,VH);
    for(let i=0;i<pts.length;i+=2){const[x,y]=pts[i];for(let k=0;k<3;k++){const dy=3+R()*amp*.7,r=1.6+R()*2.2;el(q,x+R()*8,y+dy,r*2.6,r*.45,'rgba(30,50,70,.08)');el(q,x+R()*8+1,y+dy-1,r*2,r*.35,'rgba(255,255,240,.1)')}}
    q.strokeStyle='rgba(255,252,235,.45)';q.lineWidth=1.2;q.beginPath();pts.forEach((p,i)=>i?q.lineTo(p[0],p[1]+.8):q.moveTo(p[0],p[1]+.8));q.stroke()}
   if(jag)for(let i=3;i<pts.length-3;i++)if(pts[i][1]<=pts[i-3][1]&&pts[i][1]<pts[i+3][1]&&pts[i][1]<base-amp*.2){const[x,y]=pts[i],h=base+24-y;poly(q,[x,y,x-h*.8,y+h,x-h*.14,y+h*.5,x+h*.06,y+h],'rgba(30,30,80,.17)');poly(q,[x,y,x+h*.12,y+h*.5,x+h*.75,y+h,x+h*.06,y+h],'rgba(255,250,225,.2)');q.strokeStyle='rgba(30,30,80,.16)';q.lineWidth=.7;q.beginPath();q.moveTo(x,y);q.lineTo(x-h*.1,y+h*.3);q.lineTo(x+h*.04,y+h*.5);q.lineTo(x-h*.08,y+h*.8);q.moveTo(x-h*.1,y+h*.3);q.lineTo(x-h*.3,y+h*.6);q.stroke()}
   if(b=='desert'||b=='volcano'||b=='beach')for(let k=0;k<6;k++){q.fillStyle='rgba(120,60,30,.1)';q.fillRect(0,base-amp+8+k*12,VW,3)}
   q.restore()}
  else{q.strokeStyle=eRGBA(sh(col,.35),.55);q.lineWidth=1.3;q.beginPath();pts.forEach((p,i)=>i?q.lineTo(p[0],p[1]+.8):q.moveTo(p[0],p[1]+.8));q.stroke();
   for(let i=0;i<8;i++){const x=R()*VW,y=base-amp*.2+R()*(amp*.5+14);el(q,x,y,14+R()*18,2+R()*2,eRGBA(sh(col,R()<.5?.16:-.16),.3))}}
  if(L==0&&(b=='snow'||b=='mountain')){q.fillStyle='rgba(255,255,255,.85)';for(let i=2;i<pts.length-2;i++)if(pts[i][1]<pts[i-2][1]&&pts[i][1]<pts[i+2][1]&&pts[i][1]<base-amp*.55){const[x,y]=pts[i];poly(q,[x,y-1,x-11,y+13,x-5,y+10,x,y+15,x+6,y+10,x+12,y+13],'rgba(255,255,255,.9)')}}
  if(L==0&&b=='volcano'){const cy=base-amp*.9;for(let k=8;k>=0;k--){const px=120+k*7+Math.sin(k*1.3)*5,py=cy-6-k*8,r=8+k*3.2;el(q,px,py+2,r,r*.75,'rgba(30,16,16,.5)');el(q,px-1,py,r,r*.72,'rgba(86,56,56,.55)');el(q,px-r*.3,py+r*.3,r*.5,r*.3,'rgba(255,120,40,'+(.3-k*.03)+')')}
   el(q,120,cy,34,10,'rgba(255,120,30,.5)');el(q,120,cy,14,4,'#ffd24a');for(const[dx,dy]of[[-10,30],[8,38],[20,24]]){for(const[lw,c2]of[[4,'rgba(255,110,30,.35)'],[1.4,'#ffc040']]){q.strokeStyle=c2;q.lineWidth=lw;q.beginPath();q.moveTo(120+dx*.3,cy+2);q.quadraticCurveTo(120+dx*1.2,cy+dy*.5,120+dx,cy+dy);q.stroke()}}
   for(let i=0;i<10;i++)el(q,96+R()*60,cy-10-R()*40,.9,.9,'#ffd070')}
  if(L==1&&b=='desert')for(const[px,pw]of[[70,46],[122,30]]){const py=base-6;poly(q,[px-pw,py+10,px,py-pw*.8,px+pw,py+10],'#e8c078');poly(q,[px-pw,py+10,px,py-pw*.8,px-pw*.15,py+10],'#c49a58');q.strokeStyle='rgba(140,100,50,.35)';q.lineWidth=.6;q.beginPath();for(let k=1;k<6;k++){const t=k/6;q.moveTo(px-pw*t,py+10-(10+pw*.8)*(1-t));q.lineTo(px+pw*t,py+10-(10+pw*.8)*(1-t))}q.stroke()}
  if(L==1&&b=='night')for(let i=0;i<46;i++){q.fillStyle=R()<.5?'#ffe9a0':'#ffc070';q.fillRect(R()*VW,base-8+R()*22,1.6,1.6)}
  if(L==(b=='beach'?1:2)&&typeof limg=='function'){const st=L==1?9:10;for(let i=(L*3)%st;i<pts.length;i+=st){if(R()<.3)continue;const[x,y]=pts[i],v=(i+L)%6,hh=(L==1?20:31)+R()*9,im=limg('bT'+b+v,48,64,c=>pTree(c,b,v),{u:S*.62,mat:'tree',rim:'#fff2c0',rimS:.5,seed:v*9});q.drawImage(im,x-hh*.375,y-hh*.9,hh*.75,hh);q.globalAlpha=1}}
  if(L==2&&b=='beach'){const sg=q.createLinearGradient(0,HZ-16,0,HZ+12);sg.addColorStop(0,'#2a9fd8');sg.addColorStop(1,'#7ad8f0');q.fillStyle=sg;q.fillRect(0,HZ-16,VW,30);q.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<30;i++)q.fillRect(R()*VW,HZ-14+R()*22,6+R()*14,1)}
  if(L==2&&b=='sky')for(let i=0;i<5;i++){const x=30+i*90+R()*30;q.fillStyle='#f4f0ff';q.fillRect(x,HZ-46-R()*20,7,70);q.fillStyle='#e8c860';q.fillRect(x-3,HZ-50-R()*10,13,4)}
  if(L<2){const hz=q.createLinearGradient(0,base-6,0,base+26);hz.addColorStop(0,'rgba(255,255,255,0)');hz.addColorStop(1,dk?'rgba(60,60,140,.25)':'rgba(255,255,255,.28)');q.fillStyle=hz;q.fillRect(0,base-6,VW,34)}}
 if(cave){q.fillStyle='#24202e';q.fillRect(0,0,VW,26);for(let i=0;i<26;i++){const x=R()*VW,w=6+R()*12,h=18+R()*52;poly(q,[x-w,22,x,22+h,x+w,22],sh('#3a3648',(R()-.5)*.3),'#1a1824')}for(let i=0;i<14;i++)crystal(q,R()*VW,HZ-4+R()*8,6+R()*7,(R()-.5)*.8,R()<.5?'#b8a8f0':'#7ad8f0');
  for(let i=0;i<22;i++){const x=R()*VW,h=14+R()*40,w=4+R()*8;q.fillStyle='rgba(255,255,255,.14)';q.beginPath();q.moveTo(x-w*.6,23);q.lineTo(x-w*.1,23+h*.7);q.lineTo(x-w*.25,23);q.fill();if(i%4==0){el(q,x,24+h,5,5,'rgba(150,140,255,.2)');crystal(q,x,30+h,3.2,3.14,i%8?'#b8a8f0':'#7ad8f0')}if(i%5==0){el(q,x+3,30+h+8,1,1.6,'#a8d8ff')}}
  poly(q,[150,0,214,0,268,HZ+70,150,HZ+70],'rgba(200,214,255,.07)');poly(q,[168,0,196,0,232,HZ+70,176,HZ+70],'rgba(220,230,255,.07)');
  for(const[bx,by,z]of[[92,62,5],[250,48,4],[282,70,3.4]]){q.fillStyle='#14121e';q.beginPath();q.moveTo(bx,by);q.quadraticCurveTo(bx-z*.8,by-z*.9,bx-z*2,by-z*.2);q.lineTo(bx-z*1.3,by+z*.2);q.lineTo(bx-z*.8,by);q.lineTo(bx,by+z*.6);q.lineTo(bx+z*.8,by);q.lineTo(bx+z*1.3,by+z*.2);q.lineTo(bx+z*2,by-z*.2);q.quadraticCurveTo(bx+z*.8,by-z*.9,bx,by);q.fill()}}
 const s2=q.createLinearGradient(0,HZ,0,VH);s2.addColorStop(0,sh(B_.g,.16));s2.addColorStop(.5,B_.g);s2.addColorStop(1,sh(B_.g,-.32));q.fillStyle=s2;q.fillRect(0,HZ+4,VW,VH);
 for(let i=0;i<26;i++){const y=HZ+8+R()*R()*200,k=(y-HZ)/200;el(q,R()*VW,y,(10+R()*22)*(.4+k),(1.5+R()*3)*(.4+k),eRGBA(sh(B_.g,(R()-.5)*.2),.5))}
 {const gr=B_.tuft||b=='swamp'||b=='mountain'||b=='night';q.lineCap='round';for(let i=0;i<420;i++){const y=HZ+7+R()*R()*200,x=R()*VW,k=.3+(y-HZ)/200*1.5;
   if(gr){const h=(2.6+R()*3)*k,l=(R()-.5)*2*k;q.lineWidth=.8*k;q.strokeStyle=eRGBA(sh(B_.g,i%3?-.24:.3),.75);q.beginPath();q.moveTo(x,y);q.lineTo(x+l,y-h);q.moveTo(x+1.1*k,y);q.lineTo(x+1.5*k-l*.4,y-h*.75);q.stroke()}
   else{el(q,x,y,1.1*k,.6*k,eRGBA(sh(B_.g,i%2?-.3:.4),.7))}}}
 for(let i=0;i<10;i++){q.fillStyle=i%2?'rgba(255,255,255,.02)':'rgba(0,0,30,.025)';q.fillRect(0,HZ+6+i*i*2.1,VW,(i+1)*2.2)}
 for(let t=0;t<=1;t+=.035){const x=196+50*t+Math.sin(t*3.14)*26,y=246-80*t,k=.45+(1-t)*.75;el(q,x,y,12*k,3.2*k,eRGBA(sh(B_.p,-.05),.22))}
 const pond=(x,y,rx,ry)=>{const lava=B_.lava,ice=b=='snow',c=B_.lq;if(lava)el(q,x,y,rx+12,ry+7,'rgba(255,120,30,.18)');el(q,x,y+1.5,rx+4,ry+2.6,sh(B_.g,-.36));el(q,x,y,rx+2.5,ry+1.5,lava?'#2a1410':sh(B_.g,-.2));const pg=q.createLinearGradient(0,y-ry,0,y+ry);pg.addColorStop(0,lava?'#ffb028':sh(c,.3));pg.addColorStop(1,lava?'#e4500c':sh(c,-.22));el(q,x,y,rx,ry,pg);
  q.save();q.beginPath();q.ellipse(x,y,rx,ry,0,0,7);q.clip();el(q,x,y-ry*1.5,rx,ry,'rgba(0,0,30,.2)');el(q,x+rx*.3,y+ry*.1,rx*.5,ry*.4,lava?'rgba(255,240,150,.5)':'rgba(255,255,255,.3)');
  for(let i=0;i<10;i++){const wx=x+(R()-.5)*rx*1.7,wy=y+(R()-.5)*ry*1.6,L=4+R()*8;q.strokeStyle=lava?'rgba(255,246,190,.85)':'rgba(255,255,255,.75)';q.lineWidth=.9;q.beginPath();q.moveTo(wx-L,wy);q.quadraticCurveTo(wx,wy-1.4,wx+L,wy);q.stroke()}
  if(ice){q.strokeStyle='rgba(255,255,255,.85)';q.lineWidth=.7;q.beginPath();q.moveTo(x-rx*.5,y+2);q.lineTo(x-rx*.1,y-3);q.lineTo(x+rx*.2,y+1);q.lineTo(x+rx*.6,y-2);q.moveTo(x-rx*.1,y-3);q.lineTo(x,y-ry);q.stroke()}
  if(lava)for(let i=0;i<4;i++){const lx=x+(R()-.5)*rx*1.4,ly=y+(R()-.5)*ry;el(q,lx,ly,5+R()*4,1.6,'#4a1c10');el(q,lx-1,ly-.4,2,.5,'#8a4a2a')}
  q.restore();
  for(let i=0;i<8;i++){const n=R()*6.28,px=x+Math.cos(n)*(rx+2.4),py=y+Math.sin(n)*(ry+1.6);ePeb(q,px,py,1.4+R()*2.4,lava?'#4a3634':sh(B_.p,(R()-.5)*.3))}
  if(B_.tuft||b=='swamp'||b=='mountain'||b=='night')for(let i=0;i<3;i++){const px=x-rx+2+i*6+R()*3,py=y+ry*.5+R()*3;for(let k=0;k<3;k++){q.strokeStyle=sh(B_.en,-.1+k*.1);q.lineWidth=1;q.beginPath();q.moveTo(px+k*1.5,py);q.quadraticCurveTo(px+k*1.5,py-8,px+k*2.4-1,py-13-k*2);q.stroke()}if(b!='mountain'){rr(q,px+.6,py-18,1.9,4.6,.9);q.fillStyle='#8a5028';q.fill()}}
  if(!lava&&!ice&&(b=='meadow'||b=='forest'||b=='swamp'||b=='night'))for(let i=0;i<3;i++){const lx=x+(i-1)*rx*.45,ly=y+(i%2?2.4:-1.6);el(q,lx,ly,5.4,2,b=='night'?'#3a7a6a':'#4f9a46');el(q,lx-1.4,ly-.5,2,.7,'rgba(220,250,190,.5)');if(i==1){el(q,lx+1.4,ly-1,1.8,1.3,b=='night'?'#c8b0ff':'#ffc8dc');el(q,lx+1.4,ly-1,.7,.5,'#ffe070')}}};
 const hasPond=b!='beach'&&b!='desert'&&b!='sky';if(hasPond)pond(320,203,50,10);
 {const its=[];for(let i=0;i<22;i++)its.push([HZ+14+R()*R()*190,R()*VW,i]);its.sort((a,c)=>a[0]-c[0]);
  for(const[y,x,i]of its){const k=.3+(y-HZ)/200*1.7;if(i<0){if(typeof limg=='function'){const z=[0,1.5,1.25,2.5][-i],v=[0,1,3,2][-i];q.drawImage(limg('bT'+b+v,48,64,c=>pTree(c,b,v),{u:S*.62,mat:'tree',rim:'#fff2c0',rimS:.5,seed:v*9}),x-24*z,y-60*z,48*z,64*z)}continue}
   if(hasPond&&((x-320)/60)**2+((y-203)/16)**2<1)continue;
   if(((x-305)/90)**2+((y-142)/26)**2<1||((x-112)/120)**2+((y-256)/32)**2<1)continue;
   if(i%5<2&&typeof limg=='function'){const v=i%4;q.drawImage(limg('G'+b+0+v,32,32,c=>pGrass(c,b,0,v),{u:S*.5,mat:'leaf',tex:.6,rim:'#fff8c0',rimS:.35,form:.6}),x-16*k,y-29*k,32*k,32*k)}
   else{const v=i%6;q.drawImage(timg('f'+b+v,32,32,c=>pDeco(c,b,v)),x-16*k,y-16*k,32*k,32*k)}}}
 const plat=(x,y,rx,ry)=>{el(q,x,y+ry*.5,rx*1.05,ry*.9,'rgba(0,0,0,.22)');for(let d=8;d>0;d--)el(q,x,y+d,rx-(d>5?(d-5)*1.6:0),ry,sh(B_.p,-.55+(8-d)*.035));const pg=q.createRadialGradient(x-rx*.3,y-ry*.4,2,x,y,rx);pg.addColorStop(0,sh(B_.p,.25));pg.addColorStop(1,sh(B_.p,-.12));el(q,x,y,rx,ry,pg,sh(B_.g,-.45));q.save();q.beginPath();q.ellipse(x,y,rx,ry,0,0,7);q.clip();for(let i=0;i<16;i++)el(q,x+(R()-.5)*rx*1.9,y+(R()-.5)*ry*1.9,2+R()*6,1+R()*2,sh(B_.p,(R()-.5)*.25));q.restore();q.lineWidth=1.4;el(q,x,y,rx*.86,ry*.8,null,'rgba(255,255,255,.22)');
  for(let i=0;i<14;i++){const n=3.3+R()*2.8+(R()<.5?0:3.14),px=x+Math.cos(n)*rx*1.02,py=y+Math.sin(n)*ry*1.02+2;q.strokeStyle=sh(B_.en,(R()-.5)*.3);q.lineWidth=1.3;q.beginPath();q.moveTo(px,py);q.lineTo(px-2,py-6);q.moveTo(px,py);q.lineTo(px+2,py-7);q.stroke()}
  q.save();q.beginPath();q.ellipse(x,y,rx,ry,0,0,7);q.clip();q.setLineDash([5,4]);q.lineWidth=1;el(q,x,y,rx*.6,ry*.58,null,eRGBA(sh(B_.p,-.4),.55));q.setLineDash([]);for(let i=0;i<2;i++)eCrack(q,x+(R()-.6)*rx*1.2,y+(R()-.5)*ry,R,4,rx*.07,eRGBA(sh(B_.p,-.5),.6));for(let i=0;i<5;i++)ePeb(q,x+(R()-.5)*rx*1.6,y+(R()-.5)*ry*1.4,.8+R()*1.4,sh(B_.p,(R()-.5)*.4));q.restore();
  for(let i=0;i<9;i++){const n=.25+i*.33+R()*.1,px=x+Math.cos(n)*rx*.99,py=y+Math.sin(n)*ry+4;ePeb(q,px,py,2+R()*2.6,sh(B_.p,-.15+(R()-.5)*.3))}};
 plat(305,142,78,18);plat(112,256,106,25);
 if(b=='swamp'||b=='night'||cave){const f=q.createLinearGradient(0,HZ-20,0,HZ+50);f.addColorStop(0,'rgba(200,220,220,0)');f.addColorStop(.5,'rgba(200,220,230,.2)');f.addColorStop(1,'rgba(200,220,220,0)');q.fillStyle=f;q.fillRect(0,HZ-20,VW,70)}
 if(B_.tint){q.fillStyle=B_.tint;q.fillRect(0,0,VW,VH)}
 const vg=q.createRadialGradient(VW/2,VH*.45,120,VW/2,VH*.45,330);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(8,6,30,.42)');q.fillStyle=vg;q.fillRect(0,0,VW,VH)})}
function monWhite(id){return timg('wh'+id,96,96,q=>{q.drawImage(monImg(id),0,0,96,96);q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,96,96)})}
function drawSide(s,x,y,sc,flip,bob){let ox=s.ex||0;const f=B.fx;if(f&&f.k=='atk'&&f.u===s)ox+=(flip?1:-1)*Math.sin(Math.min(1,f.p/.3)*3.14)*22;if(s.fl>0)ox+=Math.sin(s.fl*2.4)*s.fl*.55;
 const br=s.m.hp>0?1+Math.sin(tick/560+(flip?1.3:0))*.02:1;{const z=sc*s.sc,lift=Math.max(.35,1+s.dy/90);g.save();g.translate(x+ox,y+2);el(g,0,0,30*z*lift,6.5*z*lift,`rgba(8,6,40,${.3*s.a*lift})`);g.transform((flip?-1:1)*z,0,-.55*z,.2*z,0,0);g.globalAlpha=.27*s.a*lift;g.drawImage(monShadow(s.m.s),-48,-88,96,96);g.restore()}
 g.save();g.translate(x+ox,y+s.dy);g.scale((flip?-1:1)*sc*s.sc*(2-br),sc*s.sc*br);g.globalAlpha=s.a;g.drawImage(monImg(s.m.s),-48,-88,96,96);
 if(s.fl>0){g.globalAlpha=s.a*Math.min(1,s.fl/9);g.drawImage(monWhite(s.m.s),-48,-88,96,96);s.fl--}g.restore()}
function hpBox(s,x,y,pl){const h=pl?54:42,sp=SP[s.m.s];g.save();g.fillStyle='rgba(0,0,0,.3)';rr(g,x+2,y+3,180,h,[12,4,12,4]);g.fill();
 const pg=g.createLinearGradient(0,y,0,y+h);pg.addColorStop(0,'#2e2a58');pg.addColorStop(1,'#15132c');g.fillStyle=pg;rr(g,x,y,180,h,[12,4,12,4]);g.fill();g.strokeStyle='#e8b84a';g.lineWidth=1.6;g.stroke();
 g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;rr(g,x+2.5,y+2.5,175,h-5,[10,3,10,3]);g.stroke();g.fillStyle=TC[sp.t1];rr(g,x,y+7,4,h-14,2);g.fill();
 g.fillStyle='#fff';g.font='800 13px Nunito,sans-serif';g.textBaseline='top';g.textAlign='left';g.fillText(mname(s.m),x+11,y+6);
 g.textAlign='right';g.font='800 11px Nunito,sans-serif';g.fillStyle='#ffe9a8';g.fillText('Lv '+s.m.l,x+171,y+7);g.textAlign='left';
 let cx=x+171-34;[sp.t2,sp.t1].forEach(t=>{if(t<0)return;cx-=11;el(g,cx,y+13,4,4,TC[t],'rgba(255,255,255,.7)')});
 if(s.m.st){g.fillStyle=['','#a050c0','#f06838','#e8b820'][s.m.st];rr(g,x+11,y+h-1,36,12,4);g.fill();g.strokeStyle='#15132c';g.stroke();g.fillStyle='#fff';g.font='800 8.5px Nunito,sans-serif';g.fillText(['','GIFT','BRAND','LÄHM'][s.m.st],x+15,y+h+1.5)}
 const r=Math.max(0,s.dhp/s.st.hp),bx=x+28,bw=142,by=y+25;g.font='800 8.5px Nunito,sans-serif';g.fillStyle='#ffd75a';g.fillText('KP',x+11,by-.5);
 g.fillStyle='#0c0a1e';rr(g,bx-1.5,by-1.5,bw+3,10,5);g.fill();g.fillStyle='#3a3658';rr(g,bx,by,bw,7,3.5);g.fill();
 if(r>0){const c=r>.5?'#4cd060':r>.2?'#f0c030':'#f05050',hg=g.createLinearGradient(0,by,0,by+7);hg.addColorStop(0,sh(c,.45));hg.addColorStop(.5,c);hg.addColorStop(1,sh(c,-.25));g.fillStyle=hg;rr(g,bx,by,Math.max(7,bw*r),7,3.5);g.fill()}
 if(pl){g.font='700 10px Nunito,sans-serif';g.fillStyle='#cfc9ff';g.textAlign='right';g.fillText(Math.ceil(s.dhp)+' / '+s.st.hp,x+171,y+35);g.textAlign='left';const a=xpFor(s.m.l),b=xpFor(s.m.l+1);g.fillStyle='#0c0a1e';rr(g,x+10,y+h-8,160,4,2);g.fill();g.fillStyle='#5ac8f0';rr(g,x+10,y+h-8,Math.max(2,160*Math.max(0,Math.min(1,(s.m.x-a)/(b-a)))),4,2);g.fill()}g.restore()}
function glowDot(x,y,r,c,al=1){if(r<=0)return;g.globalAlpha=al;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#ffffff');q.addColorStop(.28,c);q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1}
function star4(x,y,r,c,rot=0){if(r<=0)return;g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=c;g.beginPath();for(let i=0;i<8;i++){const n=i*.7854,R=i%2?r*.26:r;g.lineTo(Math.cos(n)*R,Math.sin(n)*R)}g.fill();g.restore()}
const ease=p=>1-(1-p)*(1-p);
function drawFx(f){const p=f.p,a=f.from,b=f.to,R=rng(7),tr=ease(Math.min(1,p/.58)),hit=p>.58,hp=Math.max(0,(p-.58)/.42),c=TC[f.t]||'#ffffff';g.save();g.lineCap=g.lineJoin='round';
 if(f.k=='buff'){glowDot(b.x,b.y+10,60*Math.sin(p*3.14),f.c,.5);g.lineWidth=3;for(let i=0;i<2;i++)el(g,b.x,b.y+44-p*70-i*14,46*(1-p*.4),10,null,f.c+(i?'88':'ff'));for(let i=0;i<14;i++){const x=b.x-38+R()*76,y=b.y+44-((p+R())%1)*100;star4(x,y,5*(1-p*.6),i%2?'#ffffff':f.c,p*3+i)}g.restore();return}
 const lx=a.x+(b.x-a.x)*tr,ly=a.y+(b.y-a.y)*tr,dx=b.x-a.x,dy=b.y-a.y;
 switch(f.t){
 case 0:if(!hit){for(let i=0;i<5;i++){g.strokeStyle=`rgba(255,255,255,${.5-i*.09})`;g.lineWidth=5-i;g.beginPath();g.moveTo(lx-dx*.05*i,ly-dy*.05*i);g.lineTo(lx-dx*(.05*i+.07),ly-dy*(.05*i+.07));g.stroke()}glowDot(lx,ly,16,'#fff2c8')}
  else for(let i=-1;i<2;i++){const q=Math.min(1,hp*2.2),x0=b.x-26+i*15,y0=b.y-34;g.strokeStyle='#ffffff';g.lineWidth=7*(1-hp)+1;g.globalAlpha=1-hp*.7;g.beginPath();g.moveTo(x0+30,y0);g.quadraticCurveTo(x0+8,y0+26*q,x0+30-34*q,y0+68*q);g.stroke();g.strokeStyle='#ffd0a0';g.lineWidth=2;g.stroke();g.globalAlpha=1}break;
 case 1:{g.strokeStyle='#2f8f3c';g.lineWidth=5;g.beginPath();g.moveTo(a.x,a.y);for(let i=1;i<=20;i++){const q=i/20*tr;g.lineTo(a.x+dx*q+Math.sin(q*14+p*10)*9,a.y+dy*q+Math.cos(q*11)*9)}g.stroke();g.strokeStyle='#7ad860';g.lineWidth=2;g.stroke();
  for(let i=0;i<12;i++){const q=Math.max(0,Math.min(1,p*1.8-i*.045)),sp=hit?hp*40:0,n=i*.52;leaf(g,a.x+dx*q+Math.sin(i*2+p*9)*16+Math.cos(n)*sp,a.y+dy*q+Math.cos(i*3+p*7)*16+Math.sin(n)*sp,9,p*14+i,i%3?'#58c048':i%2?'#a8e870':'#ff9ac0')}}break;
 case 2:if(!hit){for(let i=7;i>=0;i--){const q=Math.max(0,tr-i*.045);flame(g,a.x+dx*q+(R()-.5)*8,a.y+dy*q+(R()-.5)*8,13-i*1.3)}glowDot(lx,ly,34,'#ff9a30',.85);el(g,lx,ly,7,7,'#fff8d0')}
  else{glowDot(b.x,b.y,90*Math.sin(hp*3.14)+20,'#ff7a20',.8*(1-hp));for(let i=0;i<7;i++){const x=b.x-36+i*12,h=(50+R()*40)*Math.sin(Math.min(1,hp*1.5)*3.14);flame(g,x,b.y+34-h*.3,10+h*.16)}for(let i=0;i<12;i++){const n=i*.52+R(),d=20+70*hp;star4(b.x+Math.cos(n)*d,b.y+Math.sin(n)*d-hp*20,4*(1-hp),i%2?'#ffd24a':'#ff7a20',n)}}break;
 case 3:{const jet=q=>{g.beginPath();g.moveTo(a.x,a.y);for(let i=1;i<=16;i++){const u=i/16*q;g.lineTo(a.x+dx*u+Math.sin(u*16-p*30)*4,a.y+dy*u+Math.cos(u*12-p*24)*4-Math.sin(u*3.14)*14)}};
  if(p<.9){g.globalAlpha=hit?1-hp:1;jet(tr);g.strokeStyle='#2f78d8';g.lineWidth=13;g.stroke();jet(tr);g.strokeStyle='#6ac0ff';g.lineWidth=8;g.stroke();jet(tr);g.strokeStyle='#e8f8ff';g.lineWidth=2.5;g.stroke();g.globalAlpha=1}
  if(hit){for(let i=0;i<14;i++){const n=3.5+i*.2,d=70*hp,x=b.x+Math.cos(n)*d,y=b.y+Math.sin(n)*d+hp*hp*60;el(g,x,y,3.5*(1-hp*.5),5*(1-hp*.5),'#7accff','#e8f8ff')}g.lineWidth=3;for(let i=0;i<3;i++)el(g,b.x,b.y+30,(16+60*hp)*(1-i*.28),(5+16*hp)*(1-i*.28),null,`rgba(200,236,255,${1-hp})`)}}break;
 case 4:{if(p<.3)for(let i=0;i<8;i++){const n=i*.8+p*20;star4(a.x+Math.cos(n)*28*(1-p*2),a.y+Math.sin(n)*28*(1-p*2),5,'#ffe04a',n)}
  if(p>.25&&p<.9){const bolt=(x0,y0,x1,y1,w)=>{g.beginPath();g.moveTo(x0,y0);const n=9;for(let i=1;i<n;i++)g.lineTo(x0+(x1-x0)*i/n+(rnd()-.5)*26,y0+(y1-y0)*i/n+(rnd()-.5)*14);g.lineTo(x1,y1);g.strokeStyle='#ffe04a';g.lineWidth=w+5;g.globalAlpha=.4;g.stroke();g.globalAlpha=1;g.lineWidth=w;g.strokeStyle='#fff';g.stroke()};g.lineJoin='miter';bolt(b.x+20,-6,b.x,b.y,4.5);bolt(b.x-40,-6,b.x,b.y,2.5);bolt(a.x,a.y,b.x,b.y,2);glowDot(b.x,b.y,46,'#ffe04a',.8)}
  if(hit)for(let i=0;i<6;i++){g.strokeStyle='#fff7b0';g.lineWidth=2;g.globalAlpha=1-hp;g.beginPath();const n=i*1.05+hp*4;g.moveTo(b.x+Math.cos(n)*20,b.y+Math.sin(n)*20);g.lineTo(b.x+Math.cos(n+.3)*34,b.y+Math.sin(n+.3)*30);g.lineTo(b.x+Math.cos(n+.1)*46,b.y+Math.sin(n+.1)*40);g.stroke();g.globalAlpha=1}
  g.fillStyle=`rgba(255,255,190,${p>.25&&p<.4?.45:.12*(1-p)})`;g.fillRect(0,0,VW,VH)}break;
 case 5:{const up=Math.sin(Math.min(1,p/.5)*1.57);for(let i=0;i<6;i++){const x=b.x-40+i*16,h=(34+R()*40)*up*(hit?1-hp*.5:1),w=7+R()*5,c2=i%2?'#a08858':'#806a44';poly(g,[x-w,b.y+38,x-w*.3,b.y+38-h,x+w*.5,b.y+38-h*.8,x+w,b.y+38],c2,'#4a3a24');poly(g,[x-w,b.y+38,x-w*.3,b.y+38-h,x,b.y+38],sh(c2,.3))}
  for(let i=0;i<5;i++){const q=Math.min(1,p*1.7-i*.08);if(q>0&&q<1){const x=b.x-30+i*15,y=b.y-170+q*170;g.save();g.translate(x,y);g.rotate(q*5+i);poly(g,[-9,0,-3,-10,7,-8,10,2,2,9,-7,7],'#b09868','#5a4a30');poly(g,[-9,0,-3,-10,2,-2],'#d8c498');g.restore()}}
  if(hit)for(let i=0;i<8;i++)el(g,b.x-48+i*14,b.y+36-hp*18,(10+R()*6)*(1-hp)+2,(7+R()*4)*(1-hp)+2,`rgba(210,190,150,${.7*(1-hp)})`)}break;
 case 6:{g.fillStyle=`rgba(170,225,255,${.25*Math.sin(p*3.14)})`;g.fillRect(0,0,VW,VH);for(let i=0;i<22;i++){const q=(tr*1.1+R()*.5)%1.0*tr,x=a.x+dx*q+(R()-.5)*40*q,y=a.y+dy*q+(R()-.5)*40*q;star4(x,y,2+R()*3.5,'#e8f8ff',p*6+i)}
  if(!hit)for(let i=0;i<5;i++){const q=Math.max(0,tr-i*.06);crystal(g,a.x+dx*q,a.y+dy*q+8,11-i,Math.atan2(dy,dx)+1.57,'#a8e8ff')}
  else{const gr=Math.sin(Math.min(1,hp*1.6)*1.57);for(let i=0;i<9;i++){const n=-2.8+i*.31,x=b.x+Math.cos(n)*38,y=b.y+36+Math.sin(n)*8;crystal(g,x,y,(14+R()*16)*gr,(n+1.57)*.7,i%2?'#a8e8ff':'#d8f6ff')}glowDot(b.x,b.y,60,'#a8e8ff',.5*(1-hp))}}break;
 case 7:{for(let i=0;i<7;i++){const y=b.y+34-i*13,w=(8+i*6)*Math.sin(Math.min(1,p*1.6)*1.57),ph=p*26+i*1.1;g.strokeStyle=`rgba(255,255,255,${(.85-i*.06)*Math.sin(p*3.14)})`;g.lineWidth=3.2;g.beginPath();g.ellipse(b.x+Math.sin(p*9+i*.6)*5,y,w,w*.3,0,ph,ph+4.2);g.stroke()}
  for(let i=0;i<4;i++){const q=Math.max(0,Math.min(1,p*1.6-i*.16));if(q>0&&q<1){g.save();g.translate(a.x+dx*q,a.y+dy*q+Math.sin(q*6+i)*14);g.rotate(Math.atan2(dy,dx)+q*10);g.fillStyle='#ffffff';g.globalAlpha=.9;g.beginPath();g.moveTo(-14,0);g.quadraticCurveTo(0,-12,14,0);g.quadraticCurveTo(0,-5,-14,0);g.fill();g.restore()}}
  for(let i=0;i<10;i++){const y=R()*VH*.7,x=((p*900+R()*VW)%(VW+80))-40;g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+28,y-4);g.stroke()}}break;
 case 8:{g.fillStyle=`rgba(14,6,40,${.55*Math.sin(p*3.14)})`;g.fillRect(0,0,VW,VH);
  if(!hit){for(let i=0;i<6;i++){const n=i*1.05+p*8,d=40*(1-tr);glowDot(lx+Math.cos(n)*d,ly+Math.sin(n)*d,9,'#9060f0',.9)}glowDot(lx,ly,26,'#7040d0');el(g,lx,ly,9,9,'#1a0a38','#c8a8ff')}
  else{const gr=Math.sin(Math.min(1,hp*1.5)*3.14);for(let i=0;i<6;i++){const x=b.x-40+i*16,h=(50+R()*40)*gr;g.beginPath();g.moveTo(x-6,b.y+40);g.quadraticCurveTo(x+Math.sin(p*20+i)*14,b.y+40-h*.6,x+Math.sin(i)*8,b.y+40-h);g.quadraticCurveTo(x+6+Math.sin(p*20+i)*10,b.y+40-h*.5,x+6,b.y+40);g.fillStyle='#1a0a38';g.fill();g.strokeStyle='#9060f0';g.lineWidth=1.5;g.stroke()}
   g.lineWidth=4;for(let i=0;i<3;i++)el(g,b.x,b.y,(10+50*hp)*(1-i*.25),(10+50*hp)*(1-i*.25),null,`rgba(170,120,255,${1-hp})`);el(g,b.x-10,b.y-50*gr,3.5,2,'#ff5a8a');el(g,b.x+10,b.y-50*gr,3.5,2,'#ff5a8a')}}break;
 case 9:{const w=40*Math.sin(p*3.14),q=g.createLinearGradient(b.x-w,0,b.x+w,0);q.addColorStop(0,'rgba(255,236,140,0)');q.addColorStop(.5,'rgba(255,255,236,.95)');q.addColorStop(1,'rgba(255,236,140,0)');g.fillStyle=q;g.fillRect(b.x-w,0,w*2,b.y+38);
  g.lineWidth=2.5;for(let i=0;i<4;i++){const y=((p*1.6+i*.25)%1)*(b.y+30);el(g,b.x,y,w*.9+6,6,null,`rgba(255,240,170,${.8*Math.sin(p*3.14)})`)}
  glowDot(b.x,b.y+30,70*Math.sin(p*3.14),'#ffe680',.7);for(let i=0;i<12;i++){const x=b.x-50+R()*100,y=b.y+40-((p*1.2+R())%1)*110;star4(x,y,3+R()*5,'#fffbe0',p*5+i)}
  g.fillStyle=`rgba(255,250,220,${.18*Math.sin(p*3.14)})`;g.fillRect(0,0,VW,VH)}break;
 case 10:if(!hit){for(let i=5;i>=0;i--){const q=Math.max(0,tr-i*.05),x=a.x+dx*q,y=a.y+dy*q-Math.sin(q*3.14)*46;el(g,x,y,10-i*1.4,10-i*1.4,i?'rgba(160,80,200,.55)':'#a050c8',i?null:'#e8b0ff')}}
  else{el(g,b.x,b.y+38,50*Math.min(1,hp*2),10*Math.min(1,hp*2),'rgba(140,60,190,.6)','#e0a0ff');for(let i=0;i<12;i++){const x=b.x-40+R()*80,y=b.y+40-((hp*1.2+R())%1)*90,r=3+R()*6;g.lineWidth=1.2;el(g,x,y,r,r,'rgba(170,90,220,.55)','#f0c8ff');el(g,x-r*.3,y-r*.3,r*.25,r*.25,'#ffffff')}for(let i=0;i<8;i++){const n=i*.785,d=60*hp;el(g,b.x+Math.cos(n)*d,b.y+Math.sin(n)*d*.7+hp*hp*30,4*(1-hp),5*(1-hp),'#a050c8')}}break}
 if(hit){if(hp<.16){g.fillStyle='rgba(255,255,255,.3)';g.fillRect(0,0,VW,VH)}g.lineWidth=7*(1-hp);el(g,b.x,b.y,14+70*hp,(14+70*hp)*.8,null,c+'cc');for(let i=0;i<10;i++){const n=i*.628+.3,d=24+64*hp;star4(b.x+Math.cos(n)*d,b.y+Math.sin(n)*d*.8,7*(1-hp),i%2?'#ffffff':c,n+hp*3)}}
 g.restore()}
function drawBattle(){g.setTransform(S,0,0,S,0,0);const sx=B.sh>.5?(rnd()-.5)*B.sh:0;B.sh*=.86;g.save();g.translate(sx,0);g.drawImage(bbg(B.bio),0,0,VW,VH);const bob=Math.sin(tick/420)*2;
 {const B_=BIO[B.bio],dk=B_.glow||B_.dark,pt=B_.pt,up=pt=='ember'||pt=='firefly'||pt=='dust'||pt=='star',mc=pt=='ember'?'#ffb040':pt=='snow'?'#ffffff':pt=='firefly'?'#d8ff80':pt=='petal'?'#ffc8dc':pt=='leaf'?'#c8e080':pt=='sand'?'#f0d8a0':'#fff4c0';
  if(!dk){const ri=rayImg();g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){g.globalAlpha=.08+.05*Math.sin(tick/1600+i*2.3);g.drawImage(ri,40+i*80+Math.sin(tick/5200+i)*14,0,300,VH)}g.globalCompositeOperation='source-over'}
  for(let i=0;i<22;i++){const sp=.006+hsh(i,2,5)*.012,ph=hsh(i,3,5)*VH,yy=up?VH-((tick*sp+ph)%(VH*.75))-60:((tick*sp*1.6+ph)%(VH*.8))+10,xx=(hsh(i,1,5)*VW+Math.sin(tick/900+i*1.7)*16+(up?0:tick*sp*.8))%VW,r=.9+hsh(i,4,5)*1.6;g.globalAlpha=(.35+.35*Math.sin(tick/500+i*2.1))*(dk?1:.8);el(g,xx,yy,r*2.6,r*2.6,mc+'33');el(g,xx,yy,r,r,mc)}g.globalAlpha=1}
 if(B.evo){const e=B.evo,k=Math.sin(e.p*e.p*60)>0&&e.p<.9?e.a:e.p>=.9?e.b:e.b,rr_=140;const q=g.createRadialGradient(208,150,10,208,150,rr_);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(255,240,160,0)');g.fillStyle=q;g.globalAlpha=Math.sin(e.p*3.14);g.fillRect(0,0,VW,VH);g.globalAlpha=1;
  for(let i=0;i<12;i++){const n=i*.52+tick/500;el(g,208+Math.cos(n)*(40+80*e.p),150+Math.sin(n)*(40+80*e.p),3,3,'#fff6b0')}g.drawImage(monImg(k),208-96,150-110,192,192)}
 else{if(B.tp&&B.tp.x<169){const im=charImgHi(B.tp.pal);el(g,318+B.tp.x,146,26,6,'rgba(0,0,0,.25)');g.drawImage(im,318+B.tp.x-42,146-109,84,115.5)}drawSide(B.e,305,144,1.22,false,bob);drawSide(B.p,112,258,1.7,true,-bob)}
 if(B.fx)drawFx(B.fx);if(B.cap){g.save();g.translate(B.cap.x,B.cap.y);g.rotate(B.cap.r);capsule(g,0,0,11,B.cap.sup);g.restore();if(B.cap.ok)for(let i=0;i<6;i++){const n=i*1.05+tick/300;el(g,B.cap.x+Math.cos(n)*22,B.cap.y+Math.sin(n)*22,2.5,2.5,'#fff6b0')}}
 if(B.dn){const k=(tick-B.dn.t)/900;if(k>1)B.dn=null;else{g.font='900 22px Nunito,sans-serif';g.textAlign='center';g.textBaseline='middle';const y=B.dn.y-ease(k)*34,sz=1+Math.sin(Math.min(1,k*5)*3.14)*.5;g.save();g.translate(B.dn.x,y);g.scale(sz,sz);g.globalAlpha=k>.7?(1-k)/.3:1;g.lineWidth=5;g.strokeStyle='#1b1830';g.strokeText('-'+B.dn.d,0,0);g.fillStyle=B.dn.c;g.fillText('-'+B.dn.d,0,0);g.restore();g.textAlign='left'}}
 g.restore();if(!B.evo){hpBox(B.e,12,12,0);hpBox(B.p,224,166,1)}}

// ===== Zeichnen: Welt =====
function drawParts(dt){const t=BIO[A.b].pt,fl=t=='firefly'||t=='dust'||t=='star'||t=='ember';
 if(parts.length<(t=='snow'?46:24)&&rnd()<.4)parts.push({x:rnd()*VW,y:fl?rnd()*VH:-8,vx:t=='sand'?90+rnd()*60:(rnd()-.5)*18,vy:t=='ember'?-18-rnd()*20:fl?(rnd()-.5)*10:20+rnd()*26,l:0,s:rnd()});
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx*dt/1000+Math.sin(tick/700+p.s*9)*.25;p.y+=p.vy*dt/1000;p.l+=dt/(fl?4200:9000);if(p.l>1||p.y>VH+10||p.x>VW+10||p.y<-12){parts.splice(i,1);continue}
  const a=Math.sin(p.l*3.14);g.globalAlpha=fl?a:Math.min(1,a*3);
  if(t=='petal')el(g,p.x,p.y,3,1.8,'#ffc0d8',null,tick/400+p.s*6);else if(t=='leaf')el(g,p.x,p.y,3.2,1.8,p.s>.5?'#e8a040':'#8ac850',null,tick/300+p.s*6);else if(t=='snow')el(g,p.x,p.y,1.2+p.s*1.8,1.2+p.s*1.8,'#ffffff');
  else if(t=='sand'){g.fillStyle='#f6e0a8';g.fillRect(p.x,p.y,8+p.s*8,1)}else if(t=='ember'){el(g,p.x,p.y,4,4,'#ff903055');el(g,p.x,p.y,1.4,1.4,'#ffd24a')}
  else if(t=='firefly'){el(g,p.x,p.y,6,6,'#f0ff7033');el(g,p.x,p.y,1.5,1.5,'#f8ffb0')}else if(t=='star'){g.fillStyle='#fff';g.fillRect(p.x-.5,p.y-4,1,8);g.fillRect(p.x-4,p.y-.5,8,1)}else el(g,p.x,p.y,1.2,1.2,'#c8c8d8')}
 g.globalAlpha=1}
let _vg=null;
function dayPhase(){if(!A||A.id>=100||A.cave||BIO[A.b].glow)return{nf:0,wf:0};const t=((G.pt||0)%300000)/300000;let nf=0,wf=0;
 if(t>.55&&t<=.65){nf=(t-.55)/.1;wf=Math.sin(nf*3.14)}else if(t>.65&&t<=.9)nf=1;else if(t>.9){nf=1-(t-.9)/.1;wf=Math.sin(nf*3.14)}return{nf,wf}}
function raining(){return A&&A.id<100&&['meadow','forest','swamp','mountain','beach'].includes(A.b)&&hsh(Math.floor((G.pt||0)/120000),A.id,7)<.28}
function drawSkyFx(dp){if(dp.wf>0){g.fillStyle=`rgba(255,120,60,${.17*dp.wf})`;g.fillRect(0,0,VW,VH)}if(dp.nf>0){g.fillStyle=`rgba(12,18,84,${.44*dp.nf})`;g.fillRect(0,0,VW,VH)}
 if(raining()){g.fillStyle='rgba(40,60,95,.16)';g.fillRect(0,0,VW,VH);g.strokeStyle='rgba(205,225,255,.5)';g.lineWidth=1;g.beginPath();for(let i=0;i<80;i++){const x=((i*53+tick*.34)%(VW+60))-30,y=(i*97+tick*.95)%VH;g.moveTo(x,y);g.lineTo(x-4,y+13)}g.stroke();
  g.lineWidth=.8;for(let i=0;i<10;i++){const k=((tick/520)+i*.37)%1,x=hsh(i,Math.floor(tick/520+i*.37),3)*VW,y=VH*.3+hsh(i,Math.floor(tick/520+i*.37),4)*VH*.7;el(g,x,y,2+k*8,1+k*3,null,`rgba(220,235,255,${.5*(1-k)})`)}}}
function drawWorld(dt){const b=A.b,B_=BIO[b],w=A.w,h=A.h,px=P.mv>0?P.x+(P.tx-P.x)*P.mv:P.x,py=P.mv>0?P.y+(P.ty-P.y)*P.mv:P.y;
 let cx=px*32+16-VW/2,cy=py*32+16-VH/2;cx=w*32<VW?(w*32-VW)/2:Math.max(0,Math.min(w*32-VW,cx));cy=h*32<VH?(h*32-VH)/2:Math.max(0,Math.min(h*32-VH,cy));cx=Math.round(cx*S)/S;cy=Math.round(cy*S)/S;
 g.setTransform(S,0,0,S,0,0);g.fillStyle='#0b0a18';g.fillRect(0,0,VW,VH);g.save();g.translate(-cx,-cy);
 const x0=Math.max(0,Math.floor(cx/32)),y0=Math.max(0,Math.floor(cy/32)),x1=Math.min(w-1,x0+14),y1=Math.min(h-1,y0+12),fr=Math.floor(tick/380)%3,gf=Math.floor(tick/520)%2;
 const same=(x,y,c)=>x<0||y<0||x>=w||y>=h||A.g[y*w+x]==c;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=A.g[y*w+x],v=(hsh(x,y,A.id)*4)|0;let im;
  if(c=='.')im=timg('g'+b+v,32,32,q=>pGround(q,b,v));else if(c=='F')im=timg('F'+b+((x+y)&1),32,32,q=>pFloor(q,b,(x+y)&1));
  else{const m=(same(x,y-1,c)?1:0)|(same(x+1,y,c)?2:0)|(same(x,y+1,c)?4:0)|(same(x-1,y,c)?8:0)|(same(x+1,y-1,c)?16:0)|(same(x+1,y+1,c)?32:0)|(same(x-1,y+1,c)?64:0)|(same(x-1,y-1,c)?128:0),f=c=='w'?fr:0,vv=v&1;im=timg(c+b+vv+'_'+m+'_'+f,32,32,q=>pMask(q,b,vv,m,c,f))}
  g.drawImage(im,x*32,y*32,32.3,32.3);if(c=='.'){const n=noise(x/6,y/6,A.id+31);g.fillStyle=n>.5?`rgba(255,255,190,${(n-.5)*.26})`:`rgba(0,40,30,${(.5-n)*.26})`;g.fillRect(x*32,y*32,32.3,32.3)}}
 for(let i=wfx.length-1;i>=0;i--){const e=wfx[i],k=(tick-e.t)/(e.k?520:380);if(k>=1){wfx.splice(i,1);continue}if(!e.k){g.globalAlpha=.4*(1-k);el(g,e.x,e.y,5+k*8,2.5+k*4,e.c);g.globalAlpha=1}}
 const glows=[],prow=Math.ceil(py-.001);
 for(let y=y0;y<=Math.min(h-1,y1+2);y++){
  for(let x=Math.max(0,x0-1);x<=Math.min(w-1,x1+1);x++){const o=A.o[y*w+x];if(!o||o=='B'||o=='D')continue;const v=(hsh(x,y,A.id+7)*6)|0;
   if(o=='T'){g.drawImage(timg('T'+b+v,48,64,q=>pTree(q,b,v)),x*32-8,y*32-30,48,64);if(B_.tr[v%B_.tr.length]=='lamp')glows.push([x*32+16,y*32-4,1])}
   else if(o=='g'){const gv=v%4;g.drawImage(timg('G'+b+gf+gv,32,32,q=>pGrass(q,b,gf,gv)),x*32,y*32,32,32)}
   else if(o=='f')g.drawImage(timg('f'+b+v,32,32,q=>pDeco(q,b,v)),x*32,y*32,32,32);
   else if(o=='P'){const tw=A.def.k=='town'?1:0;g.drawImage(timg('P'+b+v+tw,32,44,q=>{q.translate(0,12);typeof pProp=='function'?pProp(q,b,v,tw):pMisc(q,'R',b)}),x*32,y*32-12,32,44)}
   else{g.drawImage(timg(o+b,32,34,q=>{q.translate(0,2);pMisc(q,o,b)}),x*32,y*32-2,32,34);if(o=='l')glows.push([x*32+16,y*32+4])}}
  for(const bl of A.blds)if(bl.y+2==y){g.drawImage(timg('B'+bl.type+b+(bl.gym||0)+'_'+bl.v%3,160,140,q=>{q.translate(0,4);pBuild(q,bl.type,b,bl.type=='gym'?GYMS[bl.gym].t:0,bl.v)}),bl.x*32,(bl.y+3)*32-136,160,140);glows.push([bl.x*32+33,bl.y*32+52],[bl.x*32+127,bl.y*32+52])}
  for(const n of A.npcs)if(n.y==y&&vis(n)){const bb=Math.sin(tick/640+n.x*1.7)*.5;g.drawImage(charImg(n.pal,n.dir,0),n.x*32,n.y*32-16-bb,32,44+bb)}
  if(prow==y){g.drawImage(charImg(PAL.hero,P.dir,P.mv>0&&P.mv<.6?(P.stp%2?1:2):0),px*32,py*32-16,32,44);
   if(!P.mv&&A.o[P.y*w+P.x]=='g'){const im=timg('G'+b+gf+'0',32,32,q=>pGrass(q,b,gf,0));g.drawImage(im,0,16*S,32*S,16*S,P.x*32,P.y*32+16,32,16)}}}
 for(const e of wfx)if(e.k){const k=(tick-e.t)/520;g.globalAlpha=1-k;el(g,e.x+e.vx*k,e.y-Math.sin(k*3.14)*12,2.4,1.3,e.c,null,k*6+e.vx);g.globalAlpha=1}
 if(alertN){const x=alertN.x*32+16,y=alertN.y*32-24;g.fillStyle='#fff';rr(g,x-8,y-10,16,20,5);g.fill();g.strokeStyle='#1b1830';g.lineWidth=1.5;g.stroke();g.fillStyle='#e8556a';g.font='900 15px Nunito,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('!',x,y+1);g.textAlign='left'}
 if(A.id<100&&!A.cave&&!B_.glow)for(let i=0;i<4;i++){const sx=((tick/55+i*310+A.id*97)%(w*32+500))-250,sy=((i*263+A.id*131)%(h*32));el(g,sx,sy,150+i*22,62+i*10,'rgba(10,20,60,.07)');el(g,sx+40,sy+14,110,48,'rgba(10,20,60,.05)')}
 g.restore();drawParts(dt);
 if(A.id<100&&!A.cave&&!B_.glow){if(!drawWorld.li)drawWorld.li=mk(VW,VH,q=>{const r=q.createLinearGradient(0,0,VW,VH);r.addColorStop(0,'rgba(255,238,180,.16)');r.addColorStop(.5,'rgba(255,238,180,0)');r.addColorStop(1,'rgba(30,20,90,.14)');q.fillStyle=r;q.fillRect(0,0,VW,VH);q.globalAlpha=.05;q.fillStyle='#fff';for(let i=0;i<4;i++){q.beginPath();q.moveTo(-40+i*70,0);q.lineTo(10+i*70,0);q.lineTo(190+i*120,VH);q.lineTo(90+i*120,VH);q.fill()}});g.drawImage(drawWorld.li,0,0,VW,VH)}
 if(B_.tint){g.fillStyle=B_.tint;g.fillRect(0,0,VW,VH)}
 drawSkyFx(dayPhase());
 if(B_.glow||A.cave){g.globalCompositeOperation='lighter';const gi=timg('glow',96,96,q=>{const r=q.createRadialGradient(48,48,2,48,48,48);r.addColorStop(0,'rgba(255,215,120,.55)');r.addColorStop(1,'rgba(255,200,90,0)');q.fillStyle=r;q.fillRect(0,0,96,96)});for(const[x,y,t]of glows){const z=t?52:96;g.globalAlpha=t?.55:1;g.drawImage(gi,x-cx-z/2,y-cy-z/2,z,z)}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 if(A.cave){const sx=px*32+16-cx,sy=py*32+10-cy,r=g.createRadialGradient(sx,sy,50,sx,sy,230);r.addColorStop(0,'rgba(8,6,22,0)');r.addColorStop(1,'rgba(8,6,22,.88)');g.fillStyle=r;g.fillRect(0,0,VW,VH)}
 if(!_vg)_vg=mk(VW,VH,q=>{const r=q.createRadialGradient(VW/2,VH/2,150,VW/2,VH/2,300);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,'rgba(10,8,30,.4)');q.fillStyle=r;q.fillRect(0,0,VW,VH)});g.drawImage(_vg,0,0,VW,VH)}
function drawTitle(){g.setTransform(S,0,0,S,0,0);const q=g.createLinearGradient(0,0,0,VH);q.addColorStop(0,'#07061c');q.addColorStop(.45,'#2a2068');q.addColorStop(.75,'#a04a90');q.addColorStop(1,'#ffb060');g.fillStyle=q;g.fillRect(0,0,VW,VH);
 const R=rng(5);for(let i=0;i<110;i++){const x=R()*VW,y=R()*230,r=.4+R()*1.3;g.globalAlpha=.25+.75*Math.abs(Math.sin(tick/900+i*1.7));el(g,x,y,r,r,'#fff');if(i%17==0)star4(x,y,r*4,'#ffffff',0)}g.globalAlpha=1;
 for(let k=0;k<3;k++){g.beginPath();g.moveTo(0,70+k*26);for(let x=0;x<=VW;x+=8)g.lineTo(x,70+k*26+Math.sin(x/70+tick/2600+k*2)*18+Math.sin(x/31+tick/1700)*6);for(let x=VW;x>=0;x-=8)g.lineTo(x,128+k*26+Math.sin(x/90+tick/3100+k)*22);const a2=g.createLinearGradient(0,60+k*26,0,150+k*26);a2.addColorStop(0,['rgba(120,255,220,0)','rgba(170,140,255,0)','rgba(255,150,220,0)'][k]);a2.addColorStop(.5,['rgba(120,255,220,.16)','rgba(170,140,255,.16)','rgba(255,150,220,.14)'][k]);a2.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a2;g.fill()}
 const st=(tick%5200)/700;if(st<1){g.strokeStyle=`rgba(255,255,255,${1-st})`;g.lineWidth=1.6;g.beginPath();g.moveTo(330-st*150,20+st*70);g.lineTo(360-st*150,6+st*70);g.stroke()}
 glowDot(208,330,230,'#ffc070',.5);
 for(let L=0;L<3;L++){g.fillStyle=['#3a2a78','#231a56','#120e30'][L];g.beginPath();g.moveTo(0,VH);for(let x=0;x<=VW;x+=6){const y=262+L*24-noise(x/70+L*5,L,3)*70;g.lineTo(x,y)}g.lineTo(VW,VH);g.fill();if(L==1)for(let x=4;x<VW;x+=11){const y=286-noise(x/70+5,1,3)*70,h=8+hsh(x,3,1)*9;poly(g,[x-4,y+3,x,y-h,x+4,y+3],'#1a1444')}}
 const b=Math.sin(tick/800)*5,b2=Math.sin(tick/800+2)*5;glowDot(98,224+b,110,'#58c8ff',.35);glowDot(318,224-b2,110,'#ffd870',.4);
 g.save();g.translate(98,306+b);g.scale(-1.8,1.8);g.drawImage(monImg(56),-48,-88,96,96);g.restore();g.save();g.translate(318,306-b2);g.scale(1.8,1.8);g.drawImage(monImg(57),-48,-88,96,96);g.restore();
 for(let i=0;i<26;i++){const x=(R()*VW+tick/40*(R()-.5))%VW,y=VH-((tick/30*(.3+R())+R()*VH)%VH);glowDot((x+VW)%VW,y,2+R()*3,i%2?'#ffe9a0':'#a8e0ff',.7)}
 const vg=g.createRadialGradient(VW/2,VH/2,130,VW/2,VH/2,310);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(5,3,20,.6)');g.fillStyle=vg;g.fillRect(0,0,VW,VH)}
function upd(dt){if(P.mv>0){P.mv+=dt/((!!K.b!=!!CFG.run)?100:165);if(P.mv>=1){P.x=P.tx;P.y=P.ty;P.mv=0;P.stp++;const oo=A.o[P.y*A.w+P.x];if(oo=='g')for(let i=0;i<4;i++)wfx.push({x:P.x*32+8+rnd()*16,y:P.y*32+18+rnd()*8,t:tick,c:BIO[A.b].en,k:1,vx:(rnd()-.5)*30});else if(K.b)wfx.push({x:P.x*32+16,y:P.y*32+28,t:tick,c:'#ffffff',k:0,vx:0});run(step)}return}
 if(busy||UI.length)return;const d=K.d?0:K.l?1:K.r?2:K.u?3:-1;if(d<0)return;P.dir=d;const nx=P.x+DX[d],ny=P.y+DY[d];if(!solid(nx,ny)){P.tx=nx;P.ty=ny;P.mv=.001}}
let last=0;function loop(t){const dt=Math.min(60,t-last);last=t;tick+=dt;try{if(mode=='world'){G.pt=(G.pt||0)+dt;upd(dt);GL?drawWorldGL(dt):drawWorld(dt)}else if(mode=='battle')drawBattle();else{drawTitle();if(typeof titleFx=='function')titleFx()}}catch(e){console.error(e)}requestAnimationFrame(loop)}

// ===== Eingabe =====
function press(k){ainit();const h=UI[UI.length-1];if(h){if(k=='a')h.a&&h.a();else h.b&&h.b();return}if(mode!='world'||busy||P.mv>0)return;if(k=='a')run(interact);else if(k=='m')run(mainMenu)}
function pdir(dx,dy){const h=UI[UI.length-1];if(h&&h.dir)h.dir(dx,dy)}
function setDir(k,v){if(v&&!K[k])pdir(k=='l'?-1:k=='r'?1:0,k=='u'?-1:k=='d'?1:0);K[k]=v}
const KM={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r',w:'u',s:'d',a:'l',d:'r'};
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT')return;const k=KM[e.key];if(k){setDir(k,1);e.preventDefault()}else if(!e.repeat){if(e.key=='z'||e.key=='Enter'||e.key==' '){press('a');e.preventDefault()}else if(e.key=='x'||e.key=='Escape')press('b');else if(e.key=='m')press('m')}if(e.key=='x'||e.key=='Shift')K.b=1});
addEventListener('keyup',e=>{const k=KM[e.key];if(k)setDir(k,0);if(e.key=='x'||e.key=='Shift')K.b=0});
// ===== Einstellungen (Steuerung + Bild), getrennt vom Spielstand gespeichert =====
const CFG=Object.assign({ctl:'stick',sz:1,left:0,run:0,vib:1,br:1,sat:1.12,blur:1,bloom:1},(()=>{try{return JSON.parse(localStorage.getItem('animora_cfg')||'{}')}catch(e){return{}}})());
const buzz=n=>{if(CFG.vib)try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
function cfgApply(){const b=document.body,s=$('screen');b.classList.toggle('left',!!CFG.left);b.classList.toggle('nots',!CFG.blur);b.classList.toggle('dpad',CFG.ctl=='dpad');s.style.setProperty('--br',CFG.br);s.style.setProperty('--sat',CFG.sat);try{localStorage.setItem('animora_cfg',JSON.stringify(CFG))}catch(e){}rs()}
async function settings(){let sel=0;const on=v=>v?'an':'aus';for(;;){const its=[
  {t:'Steuerung',s:CFG.ctl=='stick'?'Freier Stick – Daumen irgendwo auflegen':'Festes Steuerkreuz',c:'#5b4bd6'},
  {t:'Tastengröße',s:CFG.sz<.95?'Klein':CFG.sz>1.05?'Groß':'Normal',c:'#5b4bd6'},
  {t:'Tasten-Seite',s:CFG.left?'A und B links (Linkshänder)':'A und B rechts',c:'#5b4bd6'},
  {t:'Rennen',s:CFG.run?'Immer rennen – B halten zum Gehen':'B gedrückt halten',c:'#58b848'},
  {t:'Vibration',s:on(CFG.vib),c:'#58b848'},
  {t:'Helligkeit',s:CFG.br<.97?'Dunkler':CFG.br>1.15?'Sehr hell':CFG.br>1.03?'Heller':'Normal',c:'#e8b84a'},
  {t:'Farben',s:CFG.sat<1?'Natürlich':CFG.sat>1.2?'Kräftig':'Normal',c:'#e8b84a'},
  {t:'Tiefenunschärfe',s:on(CFG.blur),c:'#e8b84a'},{t:'Leuchten',s:CFG.bloom?'an – Lichter strahlen weich':'aus – spart Akku',c:'#e8b84a'}];if(G)its.push({t:'Ton',s:on(!G.mute),c:'#a8a090'});
  const c=await choose(its,{cls:'full',title:'Einstellungen',sel});if(c<0)return;sel=c;
  if(c==0)CFG.ctl=CFG.ctl=='stick'?'dpad':'stick';else if(c==1)CFG.sz=CFG.sz<.95?1:CFG.sz>1.05?.86:1.16;else if(c==2)CFG.left=CFG.left?0:1;else if(c==3)CFG.run=CFG.run?0:1;else if(c==4){CFG.vib=CFG.vib?0:1;buzz(30)}
  else if(c==5)CFG.br=CFG.br<.97?1:CFG.br>1.15?.9:CFG.br>1.03?1.2:1.1;else if(c==6)CFG.sat=CFG.sat<1?1.12:CFG.sat>1.2?.95:1.3;else if(c==7)CFG.blur=CFG.blur?0:1;else if(c==8)CFG.bloom=CFG.bloom?0:1;else if(c==9&&G)G.mute=G.mute?0:1;cfgApply()}}
// ===== Touch-Steuerung: freier Stick oder festes Kreuz, große A/B-Tasten =====
let restStick=()=>{},KS=1,QM=null;
function quick(i){if(mode!='world'||busy||UI.length||P.mv>0)return;buzz(9);QM=i;run(mainMenu)}
(function(){const zl=$('zl'),stk=$('stk'),dp=$('dp'),knob=$('knob');let id=null,cx=0,cy=0,cur='',t1=0,t2=0;
 const place=()=>{for(const e of[stk,dp]){e.style.left=cx-75+'px';e.style.top=cy-75+'px'}};
 restStick=()=>{if(id!=null)return;const r=zl.getBoundingClientRect(),k=KS,land=document.body.classList.contains('land'),lift=land?Math.max(0,r.height*.5-96*k-20):Math.max(0,Math.min(r.height*.4-96*k,70));
  $('pad').style.setProperty('--lift',lift+'px');cx=land?r.width/2:(CFG.left?r.width-92*k:Math.min(92*k,r.width/2));cy=r.height-92*k-lift;place()};
 const setD=d=>{if(d==cur)return;cur=d;for(const k of'udlr')setDir(k,k==d?1:0);dp.className=d;clearTimeout(t1);clearInterval(t2);if(d){buzz(5);const dx=d=='l'?-1:d=='r'?1:0,dy=d=='u'?-1:d=='d'?1:0;t1=setTimeout(()=>{t2=setInterval(()=>{if(UI.length)pdir(dx,dy)},105)},380)}};
 const mv=e=>{const r=zl.getBoundingClientRect(),k=KS;let x=e.clientX-r.left-cx,y=e.clientY-r.top-cy;const dist=Math.hypot(x,y);
  if(CFG.ctl=='stick'&&dist>66*k){const f=1-66*k/dist;cx+=x*f;cy+=y*f;x-=x*f;y-=y*f;place()}
  const m=Math.min(1,42*k/(dist||1));knob.style.transform=`translate(${x*m/k}px,${y*m/k}px)`;
  if(dist<13*k)return setD('');const hz=cur=='l'||cur=='r'?Math.abs(x)*1.35>Math.abs(y):cur?Math.abs(x)>Math.abs(y)*1.35:Math.abs(x)>Math.abs(y);setD(hz?(x<0?'l':'r'):(y<0?'u':'d'))};
 const up=e=>{if(e&&e.pointerId!=id)return;id=null;setD('');knob.style.transform='';stk.classList.remove('on');restStick()};
 zl.addEventListener('pointerdown',e=>{ainit();if(id!=null)return;id=e.pointerId;try{zl.setPointerCapture(id)}catch(_){}
  if(CFG.ctl=='stick'){const r=zl.getBoundingClientRect(),k=KS;cx=Math.max(40*k,Math.min(r.width-40*k,e.clientX-r.left));cy=Math.max(40*k,Math.min(r.height-40*k,e.clientY-r.top));place();stk.classList.add('on')}mv(e);e.preventDefault()});
 zl.addEventListener('pointermove',e=>{if(e.pointerId==id)mv(e)});zl.addEventListener('pointerup',up);zl.addEventListener('pointercancel',up);addEventListener('blur',()=>up());
 const bt=(b,dn,upf)=>{const u=()=>{b.classList.remove('dn');upf&&upf()};b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');buzz(9);dn()});b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('pointerleave',u)};
 bt($('bA'),()=>press('a'));bt($('bB'),()=>{K.b=1;press('b')},()=>K.b=0);bt($('bM'),()=>press('m'));
 $('dlg').addEventListener('pointerdown',()=>press('a'));cv.addEventListener('pointerdown',()=>{const h=UI[UI.length-1];if(h&&!h.dir)press('a')});
 document.addEventListener('contextmenu',e=>e.preventDefault())})();
function rs(){const b=document.body,land=innerWidth>innerHeight*1.2&&innerHeight<620;b.classList.toggle('land',land);const s=$('screen'),app=$('app'),k=KS=Math.min(CFG.sz,land?innerHeight/330:(Math.min(innerWidth,560)-28)/352);$('pad').style.setProperty('--k',k);const
  mw=land?Math.min(innerWidth-2*200*k-12,(innerHeight-12)*13/11):Math.min(app.clientWidth-12,(innerHeight-(196*k+44))*13/11);
 s.style.width=Math.max(220,mw)+'px';s.style.margin=land?'0':'0 auto';s.style.setProperty('--u',s.clientWidth/100+'px');b.classList.toggle('dock',!land&&innerHeight-s.clientHeight-56-196*k>=124);restStick()}
addEventListener('resize',rs);addEventListener('orientationchange',()=>setTimeout(rs,250));cfgApply();
// Schnellleiste: Team mit KP und Kurzwahl-Tasten
let _dk='';function dockUpd(){const sig=G.party.map(m=>m.s+':'+m.hp+':'+m.l).join('|');if(sig==_dk)return;_dk=sig;const e=$('dkP');e.textContent='';G.party.forEach(m=>{const t=stats(m),f=Math.max(0,Math.min(1,m.hp/t.hp)),b=document.createElement('button');b.className='chip'+(m.hp<=0?' ko':'');b.appendChild(icon(m.s));const n=document.createElement('span');n.textContent='Lv.'+m.l;b.appendChild(n);const h=document.createElement('div');h.className='hpb';const d=document.createElement('div');d.style.width=f*100+'%';d.style.background=f>.5?'#4cc060':f>.2?'#e8b84a':'#e8455c';h.appendChild(d);b.appendChild(h);b.addEventListener('pointerdown',ev=>{ev.preventDefault();quick(1)});e.appendChild(b)})}
document.querySelectorAll('#dkQ button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();quick(+b.dataset.q)}));
// Statusleiste unter dem Bild und passende Tasten-Beschriftung
setInterval(()=>{const inG=!!G&&mode!='title'&&$('title').style.display=='none';$('hud').style.visibility=$('dock').style.visibility=inG?'visible':'hidden';if(inG)dockUpd();const ui=UI.length>0;$('lA').textContent=ui||mode!='world'?'OK':'Reden';$('lB').textContent=ui||mode!='world'?'Zurück':CFG.run?'Gehen':'Rennen';if(!inG)return;
 $('hudA').textContent=(A&&A.def&&A.def.n?A.def.n+' · ':'')+badges()+' Siegel';const m=G.party&&G.party[0];if(m){const t=stats(m),f=Math.max(0,Math.min(1,m.hp/t.hp)),i=$('hudB').firstChild;$('hudN').textContent=mname(m)+' Lv.'+m.l;$('hudB').style.visibility='visible';i.style.width=f*100+'%';i.style.background=f>.5?'#4cc060':f>.2?'#e8b84a':'#e8455c'}else{$('hudN').textContent='';$('hudB').style.visibility='hidden'}},350);


// ===== Start =====
function startWorld(){$('title').style.display='none';document.body.classList.toggle('silent',!!G.f.silent);mode='world'}
async function newGame(){const T=$('title');T.querySelectorAll('button').forEach(b=>b.remove());const p=document.createElement('p');p.textContent='Wie heißt du?';const inp=document.createElement('input');inp.maxLength=10;inp.value='Kai';const ok=document.createElement('button');ok.textContent='Los geht’s';T.append(p,inp,ok);
 await new Promise(r=>ok.onclick=()=>{ainit();r()});
 G={name:inp.value.trim()||'Kai',a:0,party:[],box:[],bag:[0,0,0,0,0,0,0],money:500,f:{},d:{},v:{},dex:{},heal:null,mute:0,ret:null};
 T.style.display='none';setMusic('night');await talk('',STORY.intro);await fade(1);hideDlg();loadArea(0);G.heal={a:0,x:P.x,y:P.y};startWorld();await fade(0);save()}
function contGame(){ainit();G=JSON.parse(loadSave());G.ret=G.ret||null;loadArea(G.a,G.x,G.y,G.dir);if(solid(P.x,P.y))loadArea(G.a>=100?G.ret.a:G.a);startWorld()}
$('bNew').onclick=()=>{ainit();run(newGame)};$('bSet').onclick=()=>{ainit();if(!UI.length)run(settings)};$('bCont').onclick=contGame;if(loadSave())$('bCont').style.display='';
addEventListener('visibilitychange',()=>{if(document.hidden&&G&&mode=='world'&&!busy)save()});
requestAnimationFrame(loop);
