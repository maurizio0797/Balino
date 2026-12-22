'use strict';
// ===== Oberfläche: Symbole, Menüs, Monster-Karte, Dex-Raster, Porträts, Kampf-Einblendung =====
const SV=(d,x='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${x}>${d}</svg>`;
const ICN={ziel:SV('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="#fff"/>'),
 team:SV('<ellipse cx="12" cy="15.5" rx="5" ry="4" fill="#fff"/><circle cx="5.5" cy="10" r="1.9" fill="#fff"/><circle cx="9.5" cy="6" r="1.9" fill="#fff"/><circle cx="14.5" cy="6" r="1.9" fill="#fff"/><circle cx="18.5" cy="10" r="1.9" fill="#fff"/>','stroke="none"'),
 bag:SV('<path d="M6 9h12a2 2 0 0 1 2 2v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7a2 2 0 0 1 2-2z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/><path d="M9 14h6"/>'),
 dex:SV('<path d="M5 4h10a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/>'),
 map:SV('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
 save:SV('<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3"/><rect x="8" y="13" width="8" height="5"/>'),
 set:SV('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
 potion:SV('<path d="M9 3h6M10 3v5l-4 7a4 4 0 0 0 3.5 6h5A4 4 0 0 0 18 15l-4-7V3"/><path d="M7.5 15h9" /><circle cx="12" cy="17.5" r=".9" fill="#fff"/>'),
 ball:SV('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h5.2M15.3 12h5.2"/><circle cx="12" cy="12" r="3.2"/>'),
 rev:SV('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.4 9.3l6-.7z" fill="#fff"/>'),
 herb:SV('<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z"/><path d="M5 19l8-8"/>'),
 swords:SV('<path d="M4 4l10 10M14 4L4 14M17 13l3 3-4 4-3-3"/><path d="M14 4h-3M4 4v3M4 14v-3"/>'),run:SV('<path d="M13 5l5 5-5 5M18 10H6a3 3 0 0 0-3 3v6"/>'),back:SV('<path d="M9 6l-6 6 6 6M3 12h13a5 5 0 0 1 5 5v2"/>')};
const ITI=[['potion','#58b848'],['potion','#3a8ad8'],['potion','#a050c0'],['ball','#e8455c'],['ball','#3a6ad8'],['rev','#e8b020'],['herb','#3a9a5a']];
function choose(items,o={}){return new Promise(res=>{const p=document.createElement('div');p.className='pan '+(o.cls||'side');
 if(o.title){const t=document.createElement('div');t.className='pt';t.textContent=o.title;p.appendChild(t)}
 let sel=o.sel||0;const its=items.map(it=>typeof it=='string'?{t:it}:it),back=o.cancel!==false&&!o.noback;if(back)its.push({t:'Zurück',back:1,ic:'back',c:'#8a84a8'});
 const fin=v=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res(v)};
 const bts=its.map((it,i)=>{const b=document.createElement('button');b.className='bt'+(it.d?' dis':'')+(it.back?' back':'')+(it.ic||it.mon!=null?'':' bar');if(it.c)b.style.setProperty('--c',it.c);
  if(it.ic){const e=document.createElement('span');e.className='ic';e.innerHTML=ICN[it.ic]||'';b.appendChild(e)}
  if(it.mon!=null)b.appendChild(icon(it.mon));const s=document.createElement('span');s.className='bl';const n=document.createElement('b');n.textContent=it.t;s.appendChild(n);
  if(it.s){const u=document.createElement('i');u.textContent=it.s;s.appendChild(u)}
  if(it.hp){const hb=document.createElement('div');hb.className='hpb';const d=document.createElement('div'),f=Math.max(0,it.hp[0]/it.hp[1]);d.style.width=100*f+'%';d.style.background=f>.5?'#4cc060':f>.2?'#e8b84a':'#e8455c';hb.appendChild(d);s.appendChild(hb)}
  b.appendChild(s);b.onclick=e=>{e.stopPropagation();ainit();if(it.d)return;fin(it.back?-1:i)};p.appendChild(b);return b});
 const hl=()=>bts.forEach((b,i)=>{b.classList.toggle('sel',i==sel);if(i==sel){if(b.offsetTop<p.scrollTop)p.scrollTop=b.offsetTop-6;else if(b.offsetTop+b.offsetHeight>p.scrollTop+p.clientHeight)p.scrollTop=b.offsetTop+b.offsetHeight-p.clientHeight+6}});
 const cols=o.cols||1,h={a:()=>{const it=its[sel];if(it.d)return;fin(it.back?-1:sel)},b:()=>{if(o.cancel!==false)fin(-1)},dir:(dx,dy)=>{const n=sel+(cols>1?dx:0)+dy*cols;if(n>=0&&n<bts.length){sel=n;hl()}}};
 $('menu').appendChild(p);hl();UI.push(h)})}
// Monster-Karte: Bild, Typen, Balken für KP/EP/Werte, Attacken
function showMon(s,txt,m){return new Promise(res=>{const sp=SP[s],E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},p=E('div','pan full mc');p.style.setProperty('--c',TC[sp.t1]);
 const top=E('div','mc-top'),c=E('canvas');c.width=c.height=96*S;c.getContext('2d').drawImage(monImg(s),0,0);const id=E('div','mc-id');id.appendChild(E('b',0,sp.n));id.appendChild(E('span','mc-no','Nr. '+String(s+1).padStart(3,'0')+(m?' · Level '+m.l:'')));
 const tg=E('div','tgs');[sp.t1,sp.t2].forEach(t=>{if(t<0)return;const e=E('span',0,TY[t]);e.style.background=TC[t];tg.appendChild(e)});id.appendChild(tg);
 const bar=(lab,v,max,col,val)=>{const r=E('div','mc-r');r.appendChild(E('i',0,lab));const b=E('div','mc-b'),d=E('div');d.style.width=Math.max(2,Math.min(100,100*v/max))+'%';d.style.background=col;b.appendChild(d);r.appendChild(b);r.appendChild(E('u',0,val));return r};
 const st=E('div','mc-st');
 if(m){const t=stats(m),f=Math.max(0,m.hp)/t.hp;st.appendChild(bar('KP',Math.max(0,m.hp),t.hp,f>.5?'#4cc060':f>.2?'#e8b84a':'#e8455c',Math.max(0,m.hp)+'/'+t.hp));
  if(m.l<100){const a=xpFor(m.l),b=xpFor(m.l+1);st.appendChild(bar('EP',m.x-a,b-a,'#58b0f0',Math.max(0,b-m.x)+' bis Lv '+(m.l+1)))}
  const mx=Math.max(60,t.atk,t.def,t.spd)*1.15;st.appendChild(bar('Angriff',t.atk,mx,'#f06838',t.atk));st.appendChild(bar('Abwehr',t.def,mx,'#e8b020',t.def));st.appendChild(bar('Tempo',t.spd,mx,'#a878f0',t.spd))}
 else{st.appendChild(bar('KP',sp.hp,110,'#4cc060',sp.hp));st.appendChild(bar('Angriff',sp.atk,110,'#f06838',sp.atk));st.appendChild(bar('Abwehr',sp.def,110,'#e8b020',sp.def));st.appendChild(bar('Tempo',sp.spd,110,'#a878f0',sp.spd))}
 id.appendChild(st);top.append(c,id);p.appendChild(top);
 if(m){const mv=E('div','mc-mv');m.mv.forEach(k=>{const M=MV[k],e=E('div','mc-m');e.style.setProperty('--c',TC[M.t]);e.appendChild(E('b',0,M.n));e.appendChild(E('i',0,TY[M.t]+(M.p?' · '+M.p:'')));mv.appendChild(e)});p.appendChild(mv)}
 p.appendChild(E('div','ctx',txt));p.appendChild(E('div','chn','Tippen oder A: weiter'));
 const h={a:()=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res()}};h.b=h.a;p.onclick=h.a;$('menu').appendChild(p);UI.push(h)})}
// Animodex als Bilderraster
function dexGrid(sel0){return new Promise(res=>{const N=SP.length,C=6,p=document.createElement('div');p.className='pan full dx';const t=document.createElement('div');t.className='pt';const seen=Object.keys(G.dex).length,got=Object.values(G.dex).filter(v=>v==2).length;t.textContent='Animodex · '+seen+' gesehen · '+got+' gefangen';p.appendChild(t);
 const gr=document.createElement('div');gr.className='dx-g';p.appendChild(gr);let sel=sel0||0;
 const fin=v=>{sfx('sel');UI.splice(UI.indexOf(h),1);p.remove();res(v)};
 const cells=SP.map((sp,i)=>{const b=document.createElement('button'),d=G.dex[i];b.className='dx-c'+(d?'':' un')+(d==2?' got':'');if(d){b.style.setProperty('--c',TC[sp.t1]);b.appendChild(icon(i))}else{const q=document.createElement('em');q.textContent='?';b.appendChild(q)}
  const n=document.createElement('span');n.textContent=String(i+1).padStart(3,'0');b.appendChild(n);b.onclick=e=>{e.stopPropagation();ainit();if(sel==i&&d)fin(i);else{sel=i;hl();if(d)fin(i)}};gr.appendChild(b);return b});
 const hl=()=>{cells.forEach((b,i)=>b.classList.toggle('sel',i==sel));const b=cells[sel];if(b.offsetTop<gr.scrollTop)gr.scrollTop=b.offsetTop-4;else if(b.offsetTop+b.offsetHeight>gr.scrollTop+gr.clientHeight)gr.scrollTop=b.offsetTop+b.offsetHeight-gr.clientHeight+4};
 const h={a:()=>{if(G.dex[sel])fin(sel)},b:()=>fin(-1),dir:(dx,dy)=>{const n=sel+dx+dy*C;if(n>=0&&n<N){sel=n;hl()}}};
 $('menu').appendChild(p);UI.push(h);hl()})}
// Porträt im Dialog
let TALKPAL=null;const _pt=new Map();
function portrait(pal){if(_pt.has(pal))return _pt.get(pal);const hi=charImgHi(pal),K=hi.width/32,kid=(pal.sz||1)<.95,c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(hi,6.5*K,(kid?5.5:1.5)*K,19*K,19*K,0,0,128,128);_pt.set(pal,c);return c}
function whoPal(who){if(!who||typeof PAL=='undefined')return null;const w=who.toLowerCase();for(const[k,n]of[['linde','linde'],['kira','kira'],['mama','mom'],['nera','nera'],['ord','ord'],['dorn','dorn'],['vael','vael'],['torwache','guard']])if(w.includes(k)&&PAL[n])return PAL[n];return TALKPAL}
function setTxt(t,who){const d=$('dlg');d.style.display='block';$('who').style.display=who?'block':'none';$('who').textContent=who||'';$('txt').textContent=t;$('nx').style.visibility='hidden';
 const pal=mode!='battle'?whoPal(who):null,pc=$('port');if(pal){const im=portrait(pal);if(pc._p!=pal){pc._p=pal;pc.getContext('2d').clearRect(0,0,128,128);pc.getContext('2d').drawImage(im,0,0,128,128)}d.classList.add('hasp')}else d.classList.remove('hasp')}
// Kampf-Einblendung: Balken schließen sich über dem Bild
async function flash(){if(CFG.calm)return;const w=document.createElement('div');w.className='bwipe';for(let i=0;i<8;i++){const b=document.createElement('i');b.style.top=i*12.5+'%';b.style.transitionDelay=i*22+'ms';if(i%2)b.classList.add('r');w.appendChild(b)}$('screen').appendChild(w);const f=$('fade');f.style.transition='none';f.style.background='#fff';f.style.opacity=.85;await sleep(70);f.style.opacity=0;await sleep(40);f.style.background='#000';void f.offsetWidth;f.style.transition='';
 w.classList.add('on');await sleep(430);setTimeout(()=>w.remove(),650)}
// Titelbild: Polarlicht und Sternschnuppen
function titleFx(){const t=tick/1000;g.save();g.setTransform(S,0,0,S,0,0);g.globalCompositeOperation='lighter';
 for(let k=0;k<3;k++){g.beginPath();const y0=52+k*17;g.moveTo(0,y0);for(let x=0;x<=VW;x+=16)g.lineTo(x,y0+Math.sin(x/70+t*.5+k*2)*10+Math.sin(x/31-t*.3+k)*4);for(let x=VW;x>=0;x-=16)g.lineTo(x,y0+30+Math.sin(x/60+t*.4+k)*8);g.closePath();
  const q=g.createLinearGradient(0,y0-10,0,y0+40);q.addColorStop(0,'rgba(80,255,190,0)');q.addColorStop(.4,['rgba(90,255,200,.13)','rgba(140,160,255,.12)','rgba(255,140,220,.1)'][k]);q.addColorStop(1,'rgba(80,120,255,0)');g.fillStyle=q;g.fill()}
 const st=(t%6)/1.1;if(st<1){const x=VW*.92-st*200,y=16+st*74,q=g.createLinearGradient(x,y,x+48,y-18);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=q;g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+48,y-18);g.stroke()}
 g.restore()}
