'use strict';
// ===== Oberfläche: Zeichen, Menüs, Artansicht, Animodex, Tagebuch, Porträts, Kampf-Einblendung =====
const SV=(d,x='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${x}>${d}</svg>`;
// Ersatzzeichen, falls ein Bild fehlt
const ICN={back:SV('<path d="M9 6l-6 6 6 6M3 12h13a5 5 0 0 1 5 5v2"/>')};
// ----- Typzeichen: jede Art hat ein eigenes Zeichen, nicht nur eine Farbe -----
const TYP=[['M12 6.2a5.8 5.8 0 1 1 0 11.6a5.8 5.8 0 0 1 0-11.6zM12 9.4a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 0 0 0-5.2z'],['M5.6 18.6C4.6 10.4 10 5.2 18.8 5.2C19 14 13.6 19 7.6 17.4L12.8 11.2L6.8 16.6Z'],['M12.6 4.6C13 8 17.4 9.6 17.4 14a5.4 5.4 0 0 1-10.8 0c0-2.4 1.2-3.8 2.2-5.2c.5 1.2 1 1.8 1.8 2.2C10.200 8.400 11 6.200 12.600 4.600z'],['M12 4.8C15.4 9 17.2 11.4 17.2 14.200a5.200 5.200 0 0 1-10.400 0C6.800 11.400 8.600 9 12 4.800zM9.200 14c0 2 1.200 3.200 3 3.400c-1.200-.900-1.700-2-1.600-3.400z'],['M13.600 4.400L6.800 13h4l-1.400 6.800L17.400 10.400h-4.600z'],['M4.800 17.800L9.800 7.200l2.600 4.200l1.800-2.400l5 8.800zM9.800 9.800l-1.600 3.600l1.800-.8l1.400 1z'],['M11 4.800h2v3.100l2.300-1.500l1 1.600L13 10.200v0l3.700-2.100l2.200-1.300l1 1.700l-2.700 1.600l2.500 1.200l-.9 1.700L15 11l-1 1l1 1l3.800-2l.9 1.700l-2.500 1.200l2.700 1.600l-1 1.700l-2.200-1.300L13 13.800l3.300 2.200l-1 1.600L13 16.100v3.100h-2v-3.100l-2.300 1.500l-1-1.600L11 13.800l-3.700 2.100l-2.200 1.300l-1-1.700l2.700-1.600l-2.500-1.200l.9-1.700L9 13l1-1l-1-1l-3.800 2l-.9-1.700l2.500-1.200l-2.700-1.600l1-1.700l2.200 1.300L11 10.200L7.700 8l1-1.600L11 7.900z'],['M4.600 9.400h9a1.700 1.700 0 1 0-1.700-1.700h-1.900a3.600 3.600 0 1 1 3.600 3.600h-9zM4.600 12.800h12a3 3 0 1 1-3 3h1.900a1.100 1.100 0 1 0 1.100-1.100h-12z'],['M14.800 5a7.400 7.400 0 1 0 4.400 10.400a6.200 6.200 0 0 1-4.400-10.400z'],['M12 4l1.700 4.200l4-2l-2 4L20 12l-4.300 1.800l2 4l-4-2L12 20l-1.700-4.200l-4 2l2-4L4 12l4.300-1.800l-2-4l4 2z'],['M10 9.200a4.600 4.600 0 1 1 0 9.200a4.600 4.600 0 0 1 0-9.200zM16.600 5.600a2.600 2.600 0 1 1 0 5.200a2.600 2.600 0 0 1 0-5.200zM17.400 13.600a1.500 1.500 0 1 1 0 3a1.500 1.500 0 0 1 0-3zM8.400 11.400a2.400 2.400 0 0 0-1.400 2.200h1.200a1.300 1.300 0 0 1 .8-1.200z']];
const tyS=t=>`<svg viewBox="0 0 24 24"><path d="M12 .6l9.900 5.700v11.400L12 23.400l-9.900-5.700V6.300z" fill="${sh(TC[t],-.18)}" stroke="#fff5da" stroke-width="1.300"/><path fill-rule="evenodd" d="${TYP[t][0]}" fill="#fff"/></svg>`;
const El=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const tyTag=t=>{const e=El('span','ty');e.innerHTML=tyS(t);e.appendChild(document.createTextNode(TY[t]));return e};
const tyIcons=(a,b)=>{const e=El('span','ti');e.innerHTML=tyS(a)+(b>=0?tyS(b):'');e.title=TY[a]+(b>=0?', '+TY[b]:'');return e};
const _tp=[];function tyDraw(g,t,x,y,r){if(!_tp[t])_tp[t]=new Path2D(TYP[t][0]);g.save();g.translate(x-r,y-r);g.scale(r/12,r/12);g.beginPath();[[12,.6],[21.9,6.3],[21.9,17.7],[12,23.4],[2.1,17.7],[2.1,6.3]].forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle=sh(TC[t],-.18);g.fill();g.lineWidth=1.6;g.strokeStyle='#fff5da';g.stroke();g.fillStyle='#fff';g.fill(_tp[t],'evenodd');g.restore()}
// ----- Bilder der Bedienteile (3D-Modelle, ohne WebGL vorgerendert) -----
const _uu={};const uiUrl=(n,px=128)=>{const k=n+px;if(_uu[k])return _uu[k];if(typeof PICU!='undefined'&&PICU[n])return _uu[k]=PICU[n];if(typeof UI3!='undefined'&&UI3&&GL&&UI3.has(n))return _uu[k]=UI3.draw(n,px).toDataURL();return typeof PICU!='undefined'&&PICU[n]||''};
const uiImg=(n,px)=>{const u=uiUrl(n,px);if(!u)return null;const i=new Image();i.src=u;i.alt='';i.draggable=false;return i};
const hpCol=f=>f>.5?'#5cc468':f>.2?'#f0b840':'#ea5a48';
const ptEl=(t,o={})=>{const p=El('div','pt',t);if(o.sub)p.appendChild(El('small',0,o.sub));if(o.mo!=null){const m=El('span','mo'),i=uiImg('taler',64);i&&m.appendChild(i);m.appendChild(document.createTextNode(o.mo));p.appendChild(m)}return p};
const seals=()=>{const e=El('div','sg');for(let i=0;i<8;i++){const s=El('span',G.f['b'+i]?'on':'');if(G.f['b'+i])s.innerHTML=tyS(GYMS[i].t);e.appendChild(s)}e.title=badges()+' von 8 Siegeln';return e};
function choose(items,o={}){return new Promise(res=>{const p=El('div','pan '+(o.cls||'side'));if(o.head)p.appendChild(o.head);else if(o.title)p.appendChild(ptEl(o.title,o));
 let sel=o.sel||0;const its=items.map(it=>typeof it=='string'?{t:it}:it),back=o.cancel!==false&&!o.noback;if(back)its.push({t:'Zurück',back:1,ic:'back'});
 let box=p;if(o.grid){box=El('div',o.grid);p.appendChild(box)}
 const fin=v=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res(v)};
 const bts=its.map((it,i)=>{if(it.gh)box.appendChild(El('div','gh',it.gh));const b=El('button','bt'+(it.d?' dis':'')+(it.back?' back':''));if(it.c)b.style.setProperty('--c',it.c);
  if(it.ic){const e=El('span','ic'),im=uiImg(it.ic,144);if(im)e.appendChild(im);else e.innerHTML=ICN[it.ic]||'';b.appendChild(e)}if(it.ty!=null)b.appendChild(tyIcons(it.ty));
  if(it.mon!=null)b.appendChild(icon(it.mon,it.m?it.m.g:it.g));const s=El('span','bl');
  if(it.m){const m=it.m,mx=stats(m).hp,r=El('span','mr');r.append(El('b',0,mname(m)),El('span','lv','Lv '+m.l));if(m.hp<=0||m.st){const q=El('span','stt',m.hp<=0?'erschöpft':['','Gift','Brand','Lähmung'][m.st]);q.style.background=m.hp<=0?'#5a4a52':['','#8a3fb0','#c4481e','#9a7400'][m.st];r.appendChild(q)}r.appendChild(tyIcons(SP[m.s].t1,SP[m.s].t2));s.appendChild(r)}else s.appendChild(El('b',0,it.t));
  if(it.s&&!it.m){const u=El('i',it.sc||0,it.s);s.appendChild(u)}
  if(it.hp){const w=El('span','mh'),hb=El('div','hpb'),d=El('div'),f=Math.max(0,it.hp[0]/it.hp[1]);d.style.width=100*f+'%';d.style.background=hpCol(f);hb.appendChild(d);w.append(hb,El('u',0,Math.max(0,it.hp[0])+' / '+it.hp[1]));s.appendChild(w)}
  b.appendChild(s);if(it.pr!=null){const q=El('span','pr'),i2=uiImg('taler',64);i2&&q.appendChild(i2);q.appendChild(document.createTextNode(it.pr));b.appendChild(q)}if(it.sw!=null)b.appendChild(El('span','sw'+(it.sw?' on':'')));if(it.va)b.appendChild(El('span','va',it.va));
  b.onclick=e=>{e.stopPropagation();ainit();if(it.d)return;fin(it.back?-1:i)};box.appendChild(b);return b});
 if(its[sel]&&its[sel].d){const j=its.findIndex(i=>!i.d);if(j>=0)sel=j}
 const hl=()=>bts.forEach((b,i)=>{b.classList.toggle('sel',i==sel);if(i==sel){if(b.offsetTop<p.scrollTop)p.scrollTop=i?b.offsetTop-6:0;else if(b.offsetTop+b.offsetHeight>p.scrollTop+p.clientHeight)p.scrollTop=b.offsetTop+b.offsetHeight-p.clientHeight+6}});
 const cols=o.cols||1,h={a:()=>{const it=its[sel];if(it.d)return;fin(it.back?-1:sel)},b:()=>{if(o.cancel!==false)fin(-1)},dir:(dx,dy)=>{const n=sel+(cols>1?dx:0)+dy*cols;if(n>=0&&n<bts.length){sel=n;hl()}}};
 $('menu').appendChild(p);if(o.keep)p.scrollTop=o.keep.y||0;hl();if(o.keep)p.addEventListener('scroll',()=>o.keep.y=p.scrollTop);UI.push(h)})}
const mcV=(s)=>{const v=El('div','mc-v'),c=El('canvas');c.width=c.height=96*S*2;c.getContext('2d').drawImage(monImg(s),0,0,c.width,c.width);v.appendChild(c);return v};
// Artansicht: Modell, Typen, Werte, Attacken. m = eigenes Tier, sonst Animodex
function showMon(s,txt,m){return new Promise(res=>{const sp=SP[s],p=El('div','pan full mc'+(m?' own':''));p.style.setProperty('--c',TC[sp.t1]);
 const top=El('div','mc-top'),id=El('div','mc-id');id.append(El('b',0,sp.n),El('span','mc-no','Nr. '+String(s+1).padStart(3,'0')+(m?' · Level '+m.l:'')));
 const tg=El('div','tgs');[sp.t1,sp.t2].forEach(t=>t>=0&&tg.appendChild(tyTag(t)));id.appendChild(tg);
 const bar=(lab,v,max,col,val)=>{const r=El('div','mc-r');r.appendChild(El('i',0,lab));const b=El('div','mc-b'),d=El('div');d.style.width=Math.max(2,Math.min(100,100*v/max))+'%';d.style.background=col;b.appendChild(d);r.append(b,El('u',0,val));return r},st=El('div','mc-st');
 if(m){const t=stats(m),f=Math.max(0,m.hp)/t.hp,mx=Math.max(60,t.atk,t.def,t.spd)*1.15;st.appendChild(bar('KP',Math.max(0,m.hp),t.hp,hpCol(f),Math.max(0,m.hp)+'/'+t.hp));st.append(bar('Angriff',t.atk,mx,'#ee7a4a',t.atk),bar('Abwehr',t.def,mx,'#e4c484',t.def),bar('Tempo',t.spd,mx,'#7cc4c8',t.spd));if(m.l<100){const a=xpFor(m.l),b=xpFor(m.l+1);st.append(bar('Erf.',m.x-a,b-a,'#8fb4f0',Math.max(0,b-m.x)))}}
 else st.append(bar('KP',sp.hp,110,'#5cc468',sp.hp),bar('Angriff',sp.atk,110,'#ee7a4a',sp.atk),bar('Abwehr',sp.def,110,'#e4c484',sp.def),bar('Tempo',sp.spd,110,'#7cc4c8',sp.spd));
 id.appendChild(st);top.append(mcV(s),id);p.appendChild(top);
 if(m){const mv=El('div','mc-mv');m.mv.forEach(k=>{const M=MV[k],e=El('div','mc-m');e.innerHTML=tyS(M.t);e.append(El('b',0,M.n),El('i',0,M.p||'Hilfe'));mv.appendChild(e)});p.appendChild(mv)}
 p.append(El('div','ctx',txt),El('div','chn','Weiter mit A oder Tippen'));
 const h={a:()=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res()}};h.b=h.a;p.onclick=h.a;$('menu').appendChild(p);UI.push(h)})}
// Animodex als Bilderraster
function dexGrid(sel0){return new Promise(res=>{const N=SP.length,C=6,p=El('div','pan full dx'),seen=Object.keys(G.dex).length,got=Object.values(G.dex).filter(v=>v==2).length;p.appendChild(ptEl('Animodex',{sub:got+' gefangen · '+seen+' gesehen · '+N+' Arten'}));
 const bar=El('div','dxb');for(const v of[seen,got]){const i=El('i');i.style.width=100*v/N+'%';bar.appendChild(i)}p.appendChild(bar);
 const gr=El('div','dx-g');p.appendChild(gr);let sel=sel0||0;
 const fin=v=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res(v)};
 const cells=SP.map((sp,i)=>{const d=G.dex[i],b=El('button','dx-c'+(d?'':' un')+(d==2?' got':''));b.setAttribute('aria-label',d?sp.n:'Unbekannt');if(d){b.style.setProperty('--c',TC[sp.t1]);b.appendChild(icon(i))}else b.appendChild(El('em',0,'?'));
  b.appendChild(El('span',0,String(i+1).padStart(3,'0')));b.onclick=e=>{e.stopPropagation();ainit();sel=i;hl();if(d)fin(i)};gr.appendChild(b);return b});
 const hl=()=>{cells.forEach((b,i)=>b.classList.toggle('sel',i==sel));const b=cells[sel];if(b.offsetTop<gr.scrollTop)gr.scrollTop=b.offsetTop-4;else if(b.offsetTop+b.offsetHeight>gr.scrollTop+gr.clientHeight)gr.scrollTop=b.offsetTop+b.offsetHeight-gr.clientHeight+4};
 const h={a:()=>{if(G.dex[sel])fin(sel)},b:()=>fin(-1),dir:(dx,dy)=>{const n=sel+dx+dy*C;if(n>=0&&n<N){sel=n;hl()}}};
 const bk=El('button','bt back');bk.innerHTML='<span class="ic"></span><span class="bl"><b>Zurück</b></span>';const bi=uiImg('back',144);bi&&bk.firstChild.appendChild(bi);bk.onclick=e=>{e.stopPropagation();fin(-1)};p.appendChild(bk);
 $('menu').appendChild(p);UI.push(h);hl()})}
// Reisetagebuch: nächstes Ziel, Siegel, Reisewerte
function diary(){return new Promise(res=>{const p=El('div','pan full'),t=El('div','tb');p.appendChild(ptEl('Reisetagebuch'));const min=Math.floor((G.pt||0)/60000);
 t.append(El('h3',0,'Nächstes Ziel'),El('p',0,goal()),El('h3',0,'Siegel'));const s=El('div','sgs');GYMS.slice(0,8).forEach((g,i)=>{const on=G.f['b'+i],d=El('div',on?'on':'off'),im=uiImg('siegel'+i,144);im&&d.appendChild(im);d.appendChild(El('span',0,on?g.badge:'noch offen'));s.appendChild(d)});t.appendChild(s);
 t.appendChild(El('h3',0,'Reise'));const z=El('div','zl');[['Taler',G.money],['Reisezeit',(min/60|0)+':'+String(min%60).padStart(2,'0')+' h'],['Gesehen',Object.keys(G.dex).length],['Gefangen',Object.values(G.dex).filter(v=>v==2).length],['Orte besucht',Object.keys(G.v).filter(i=>i<AREAS.length).length+' / '+AREAS.length],['Im Team',G.party.length+' / 6']].forEach(([a,b])=>{const d=El('div');d.append(El('span',0,a),El('b',0,b));z.appendChild(d)});t.appendChild(z);
 p.append(t,El('div','chn','Weiter mit A oder Tippen'));const h={a:()=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res()},dir:(x,y)=>p.scrollTop+=y*70};h.b=h.a;p.onclick=h.a;$('menu').appendChild(p);UI.push(h)})}
// Abspann
function credits(L){return new Promise(res=>{hideDlg();const p=El('div','pan cred');let i=-1;const nx=()=>{if(++i>L.length){UI.splice(UI.indexOf(h),1);p.remove();res();return}p.textContent='';if(i==L.length)p.append(El('h3',0,'ANIMORA'),El('p',0,'Das verstummte Lied'));else p.appendChild(El('p',0,L[i]));p.appendChild(El('div','chn','Weiter mit A oder Tippen'))},h={a:nx,b:nx};p.onclick=nx;$('menu').appendChild(p);UI.push(h);nx()})}
// Porträt im Dialog
let TALKPAL=null;const _pt=new Map();
function portrait(pal){if(_pt.has(pal))return _pt.get(pal);const hi=charImgHi(pal),K=hi.width/32,kid=(pal.sz||1)<.95,c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(hi,6.5*K,(kid?5.5:1.5)*K,19*K,19*K,0,0,256,256);_pt.set(pal,c);return c}
function whoPal(who){if(!who||typeof PAL=='undefined')return null;const w=who.toLowerCase();for(const[k,n]of[['linde','linde'],['kira','kira'],['mama','mom'],['nera','nera'],['ord','ord'],['dorn','dorn'],['vael','vael'],['torwache','guard']])if(w.includes(k)&&PAL[n])return PAL[n];return TALKPAL}
function setTxt(t,who){const d=$('dlg');d.style.display='block';$('who').style.display=who?'block':'none';$('who').textContent=who||'';$('txt').textContent=t;$('nx').style.visibility='hidden';
 const pal=mode!='battle'?whoPal(who):null,pc=$('port');if(pal){const im=portrait(pal);if(pc._p!=pal){pc._p=pal;pc.getContext('2d').clearRect(0,0,256,256);pc.getContext('2d').drawImage(im,0,0,256,256)}d.classList.add('hasp')}else d.classList.remove('hasp')}
// Kampf-Einblendung: Balken schließen sich über dem Bild
async function flash(){if(CFG.calm)return;const w=document.createElement('div');w.className='bwipe';for(let i=0;i<8;i++){const b=document.createElement('i');b.style.top=i*12.5+'%';b.style.transitionDelay=i*22+'ms';if(i%2)b.classList.add('r');w.appendChild(b)}$('screen').appendChild(w);const f=$('fade');f.style.transition='none';f.style.background='#fff';f.style.opacity=.85;await sleep(70);f.style.opacity=0;await sleep(40);f.style.background='#000';void f.offsetWidth;f.style.transition='';
 w.classList.add('on');await sleep(430);setTimeout(()=>w.remove(),650)}
// Titelbild: Polarlicht und Sternschnuppen
function titleFx(){const t=tick/1000;g.save();g.setTransform(S,0,0,S,0,0);g.globalCompositeOperation='lighter';
 for(let k=0;k<3;k++){g.beginPath();const y0=52+k*17;g.moveTo(0,y0);for(let x=0;x<=VW;x+=16)g.lineTo(x,y0+Math.sin(x/70+t*.5+k*2)*10+Math.sin(x/31-t*.3+k)*4);for(let x=VW;x>=0;x-=16)g.lineTo(x,y0+30+Math.sin(x/60+t*.4+k)*8);g.closePath();
  const q=g.createLinearGradient(0,y0-10,0,y0+40);q.addColorStop(0,'rgba(80,255,190,0)');q.addColorStop(.4,['rgba(90,255,200,.13)','rgba(140,160,255,.12)','rgba(255,140,220,.1)'][k]);q.addColorStop(1,'rgba(80,120,255,0)');g.fillStyle=q;g.fill()}
 const st=(t%6)/1.1;if(st<1){const x=VW*.92-st*200,y=16+st*74,q=g.createLinearGradient(x,y,x+48,y-18);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=q;g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+48,y-18);g.stroke()}
 g.restore()}
