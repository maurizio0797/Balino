'use strict';
// ===== Zweite Runde: schlichte Arten bekommen eigene Einzelheiten und kleine Begleiter =====
if(M3.ok)(()=>{const D=M3.D,{ball,tube,shard,chain}=M3.T,{sin,cos,PI,abs,max,min}=Math,{lf,mir}=M3.H,{FL,fl}=M3.Q,{fin,ice,ICE,rockE}=M3.K;
// Anbau an ein fertiges Modell; die Bewegung läuft nach der eigentlichen Pose
const plus=(id,b,a)=>{const B=D[id].build,A=D[id].anim;D[id].build=function(m){B.call(this,m);b(m)};if(a)D[id].anim=function(q,t,x,p){A.call(this,q,t,x,p);a(q,t,x,p)}};
const ring=(n,f,o=0)=>Array.from({length:n},(_,i)=>f(i/n*PI*2+o,i));
const dew=(m,b,L)=>m.add(b,L.map(([x,y,z,r])=>ball([x,y,z],r,9)),{c:'#c8f0ff',gloss:1.2,tex:0});
const cap=(m,b,x,y,z,r,c)=>{m.add(b,tube([[x,y-r*1.3,z],[x,y,z]],()=>r*.34,{n:4,m:7}),{c:'#f6ead2'});m.add(b,ball([x,y,z],[r,r*.62,r],11),{c});m.add(b,ring(4,a=>ball([x+cos(a)*r*.62,y+r*.42,z+sin(a)*r*.62],r*.15,6)),{c:'#fff6e4',noOl:1})};
// 020 Kieselin: Moospolster, Pilze, Quarz
plus(19,m=>{m.add('body',[[-.22,.6,.02,.12],[-.36,.5,.06,.09],[-.1,.63,-.12,.1],[.3,.55,-.1,.1]].map(([x,y,z,r])=>ball([x,y,z],[r,r*.42,r],10)),{c:'#7fb04a',tex:.5});cap(m,'body',-.27,.72,.05,.075,'#e8603c');cap(m,'body',-.38,.6,.12,.05,'#f08a4a');
 m.add('body',[ice([.4,.4,.16],[.53,.58,.24],.05),ice([.43,.36,.12],[.6,.44,.18],.038),ice([.38,.44,.08],[.44,.62,.1],.036)],{...ICE,c:'#cfe8f4'});dew(m,'lf',[[.24,.885,.06,.022]])});
// 074 Bröckel: Moosfransen, Kristallsplitter, Kieselgürtel
plus(73,m=>{m.add('body',ring(9,(a,i)=>ball([.02+cos(a)*.37,.2+.02*sin(i*3),.02+sin(a)*.31],[.06,.045,.055],8)),{c:'#8b7a68',flat:1,tex:.3});m.add('body',[ice([.22,.64,.1],[.36,.8,.18],.05),ice([.26,.58,.1],[.42,.66,.2],.036)],{...ICE,c:'#ffd58a'});
 m.add('body',[-.3,-.22,-.13,-.04].map((x,i)=>lf([[x*.6,.86-i*.01,.05],[x*.8,.8,.13],[x*.85,.7-.03*(i%2),.17]],.035,[0,.3,1],{th:.014})),{c:'#86b04c',ds:1})});
// 029 Nebelin: Nebelringe und Wölkchen
plus(28,m=>{for(let i=0;i<3;i++){const y=.2+i*.2,r=.52-i*.03;m.b('ne'+i,'root',[0,y,0]);m.add('ne'+i,tube(Array.from({length:9},(_,j)=>{const a=j/8*PI*1.25+i*2.1;return[cos(a)*r,y+.05*sin(a*2),sin(a)*r]}),t=>.004+.042*sin(PI*t),{n:34,m:8}),{c:'#efe8ff',op:.72,noOl:1,gloss:.2})}
 m.b('nw','root',[0,.1,0]);m.add('nw',ring(9,(a,i)=>ball([cos(a)*.36,.1+.03*sin(i*2.3),sin(a)*.32],[.15,.09,.13],9)),{c:'#e6dcfa',op:.75,noOl:1});m.add('body',[[-.2,.98,.3],[.24,1.02,.24],[.02,1.12,.28]].map(p=>ball(p,.028,8)),{c:'#fbf6ff',em:.6,noOl:1})},
 (B,t)=>{for(let i=0;i<3;i++)B['ne'+i].rotation.y=t*(.7-i*.17)*(i%2?-1:1);B.nw.rotation.y=-t*.3;B.nw.scale.setScalar(1+.05*sin(t*1.8))});
// 043 Wolkuu: Regen, kleiner Regenbogen
plus(42,m=>{['#ff8a7a','#ffd45e','#8fdc7c','#7fc0ff'].forEach((c,i)=>{const r=.52-i*.042;m.add('body',tube(Array.from({length:9},(_,j)=>{const a=PI*(.06+j/8*.88);return[.1+cos(a)*r,.72+sin(a)*r*1.02,-.24]}),()=>.022,{n:26,m:7}),{c,noOl:i>0&&i<3,gloss:.3})});for(let i=0;i<7;i++){const x=-.36+i*.125,z=.08*sin(i*2.6);m.b('rg'+i,'root',[x,.42,z]);m.add('rg'+i,tube([[x,.48,z],[x,.42,z],[x,.38,z]],t=>.004+.018*t,{n:6,m:7}),{c:'#5aa8f0',gloss:1,tex:0})}},
 (B,t)=>{for(let i=0;i<7;i++){const c=(t*.8+i*.37)%1;B['rg'+i].position.y-=c*.36-.06;B['rg'+i].scale.setScalar(c<.1?c*10:c>.88?.01:1)}});
// 062 Knospi: Blattkragen, Knospen, Tau
plus(61,m=>{m.add('body',ring(8,(a,i)=>lf([[cos(a)*.13,.475,sin(a)*.11],[cos(a)*.24,.5,sin(a)*.21],[cos(a)*.31,.42+.02*(i%2),sin(a)*.28]],.062,[0,1,0],{th:.018,cup:.2})),{c:'#6fbe48',ds:1,paint:[['#d6f79a',(x,y,z,u,v)=>.02-abs(u-.5)*.5]]});
 for(const[x,y,z,c]of[[-.13,.9,.09,'#ff9ab8'],[-.05,.95,.1,'#ffd95e'],[-.19,.82,.08,'#ffb2cc']]){m.add('hd',ring(5,a=>ball([x+cos(a)*.032,y+sin(a)*.032,z+.03],[.024,.024,.014],7)),{c,noOl:1});m.add('hd',ball([x,y,z+.042],.017,7),{c:'#fff3b0',noOl:1})}dew(m,'bl',[[.5,.665,.1,.026]]);dew(m,'br',[[-.52,.7,.1,.02]]);
 m.add('root',ring(6,a=>tube([[cos(a)*.1,.06,sin(a)*.08],[cos(a)*.2,.03,sin(a)*.17],[cos(a)*.3,.015,sin(a)*.24+.02*sin(a*5)]],t=>.022*(1-t*.85),{n:8,m:6})),{c:'#c9a878'})});
// 063 Blütana: Kleid aus drei Lagen Blütenblättern, dazu zwei Bienen
plus(62,m=>{[[.36,.385,.29,12,'#f27fae'],[.53,.345,.25,10,'#f8a2c4']].forEach(([y,r,l,n,c],k)=>{m.b('ro'+k,'body',[0,y,0]);const L=[];for(let i=0;i<n;i++){const a=i/n*PI*2+k*.33+.16,f=k==1&&sin(a)>.35;if(f)continue;L.push(lf([[cos(a)*r,y,sin(a)*r],[cos(a)*(r+.1),y-l*.5,sin(a)*(r+.1)],[cos(a)*(r+.17),y-l,sin(a)*(r+.17)]],.125-.015*k,[cos(a),.35,sin(a)],{th:.022,cup:-.25,n:10}))}m.add('ro'+k,L,{c,ds:1,paint:[['#ffe2ee',(x,y,z,u,v)=>v-.78],['#d85a90',(x,y,z,u,v)=>.022-abs(u-.5)*.6-(v-.4)*.1]]})});
 m.add('body',ring(7,a=>lf([[cos(a)*.13,.92,sin(a)*.13],[cos(a)*.24,.93,sin(a)*.24],[cos(a)*.31,.84,sin(a)*.31]],.055,[0,1,0],{th:.016})),{c:'#5fae44',ds:1});
 for(const s of[0,1]){const x=s?-.52:.56,y=s?.98:.84,z=.22,n='bi'+s;m.b(n,'root',[x,y,z]).b(n+'f',n,[x,y+.04,z]);m.add(n,ball([x,y,z],[.075,.056,.056],12),{c:'#ffc93a',gloss:.5,paint:[['#3a2a26',X=>.011-abs(abs(X-x+.012)-.027)]]});m.add(n,ball([x-(s?-.07:.07),y+.008,z],.037,9),{c:'#3a2a26'});m.add(n+'f',mir(q=>ball([x,y+.075,z+q*.045],[.032,.05,.014],8)),{c:'#f2fbff',op:.8,noOl:1})}},
 (B,t)=>{B.ro0.rotation.y=.07*sin(t*1.6);B.ro1.rotation.y=-.07*sin(t*1.6+.6);B.ro0.scale.set(1+.03*sin(t*1.6),1,1+.03*sin(t*1.6));for(const s of[0,1]){const b=B['bi'+s],w=t*1.3+s*2.4;b.position.x+=.1*sin(w);b.position.y+=.07*sin(w*2);b.position.z+=.1*cos(w);b.rotation.y=.4*cos(w);B['bi'+s+'f'].scale.z=1+.35*sin(t*46+s)}});
// 068 Quappel: Rückenkamm, Luftblasen, Seerosenblatt
plus(67,m=>{fin(m,'body',[0,.52,.06],[[0,.74,.02],[0,.77,-.12],[0,.7,-.26],[0,.58,-.34]],{c:'#f7a3c2',rc:'#e0608e',r:.013,tip:'#ffe0ea'});for(let i=0;i<4;i++){const x=[.42,-.46,.5,-.36][i],y=.5+i*.06,z=.2;m.b('lb'+i,'root',[x,y,z]);m.add('lb'+i,ball([x,y,z],.03+.012*(i%3),12),{c:'#d8f4ff',op:.6,em:.7,noOl:1,tex:0})}
 m.add('body',ring(5,(a,i)=>ball([.3*cos(a*.5+.3)*(i%2?1:-1),.44-.03*i,.05-.07*i],[.026,.02,.03],7)),{c:'#eaf9ff',noOl:1})},
 (B,t)=>{for(let i=0;i<4;i++){const c=(t*.35+i*.27)%1;B['lb'+i].position.y+=c*.4-.2;B['lb'+i].position.x+=.04*sin(t*3+i);B['lb'+i].scale.setScalar(c>.94?.01:.5+c*.7)}});
// 060 Wollbock: Halsband mit Glocke. 059 Wuschel: Halme in der Wolle
plus(59,m=>{m.b('gl','root',[0,.49,.4]);m.add('root',tube(ring(13,a=>[cos(a)*.17,.6+.075*-sin(a),.345+sin(a)*.12]).concat([[.17,.6,.345]]),()=>.026,{n:40,m:7}),{c:'#c8423a',gloss:.4});m.add('gl',[ball([0,.455,.485],[.062,.066,.058],12),tube(ring(10,a=>[cos(a)*.06,.415,.485+sin(a)*.056]).concat([[.06,.415,.485]]),()=>.014,{n:24,m:6})],{c:'#f0b93a',gloss:1});m.add('gl',ball([0,.395,.485],.02,7),{c:'#7a5a26'})},(B,t)=>{B.gl.rotation.z=.25*sin(t*2.6)});
plus(58,m=>{m.add('body' in m.B?'body':'root',[[-.1,.79,-.04,.3],[.12,.78,-.02,-.4],[.02,.8,-.2,.8],[-.2,.62,.08,-.9],[.22,.62,-.04,.5],[-.05,.83,.3,.4]].map(([x,y,z,a])=>tube([[x-cos(a)*.09,y+.03,z-sin(a)*.05],[x,y+.012,z],[x+cos(a)*.1,y+.05,z+sin(a)*.06]],()=>.013,{n:6,m:5})),{c:'#e8b84a',noOl:1})});
// 083 Schemchen: Flicken, Naht, Mondspange, Schattenpfütze
plus(82,m=>{m.b('pf','root',[0,.02,0]);m.add('pf',ball([0,.02,0],[.42,.012,.3],24),{c:'#2c2154',op:.55,noOl:1});
 m.add('body',ring(11,(a,i)=>lf([[cos(a)*.24,.6,sin(a)*.24],[cos(a)*.33,.59,sin(a)*.33],[cos(a)*.38,.5-.02*(i%2),sin(a)*.38]],.075,[0,1,0],{th:.018,cup:-.15})),{c:'#8f7ee0',ds:1});
 m.add('body',tube([[.05,.575,.37],[-.01,.545,.385],[-.02,.485,.39],[.03,.445,.385],[.07,.455,.375]],t=>.004+.024*sin(PI*t),{n:16,m:8}),{c:'#ffe27a',em:.55,gloss:.8});
 for(const[x,y,z]of[[-.2,.98,.2],[.26,.9,.18],[.18,.36,.32],[-.24,.4,.28]])m.add('body',shard([x,y-.03,z],[x,y+.045,z],.018,4),{c:'#ffe9a0',em:.8,noOl:1})},
 (B,t)=>{B.pf.scale.set(1+.06*sin(t*1.7),1,1+.06*sin(t*1.7));B.pf.position.y=.02});
// 084 Dunkelwicht: Beutesack und Gürtel
plus(83,m=>{m.b('sk','body',[.3,.5,-.16]);m.add('sk',[ball([.42,.42,-.2],[.19,.2,.17],14),ball([.36,.62,-.17],[.06,.05,.06],8)],{c:'#a8744a',tex:.35});m.add('sk',tube(ring(9,a=>[.375+cos(a)*.07,.585,-.175+sin(a)*.065]).concat([[.445,.585,-.175]]),()=>.016,{n:22,m:6}),{c:'#e8c86a'});m.add('sk',[[.33,.67,-.14],[.4,.68,-.17],[.36,.7,-.2]].map(p=>ball(p,[.035,.035,.014],9)),{c:'#ffd24a',gloss:1.1})},(B,t)=>{B.sk.rotation.z=.08*sin(t*1.9)});
// 102 Schwarmfin: der Schwarm selbst
plus(101,m=>{[[.5,1.08,-.1,.42],[-.46,1.0,-.2,.38],[.54,.42,-.05,.4],[-.5,.4,.02,.36],[.1,1.24,-.35,.34]].forEach(([x,y,z,s],i)=>{const n='sf'+i;m.b(n,'root',[x,y,z]).b(n+'t',n,[x,y,z-.26*s]);const st=(X,Y,Z)=>max(.03-abs((Z-z)/s-.14),.03-abs((Z-z)/s+.1));m.add(n,[ball([x,y,z],[.13*s,.18*s,.34*s],14)],{c:'#f58c3e',gloss:.6,paint:[['#fff3da',st]]});m.add(n,mir(q=>ball([x+q*.105*s,y+.035*s,z+.2*s],.038*s,7)),{c:'#241c20',noOl:1});m.add(n,lf([[x,y+.13*s,z+.08*s],[x,y+.25*s,z-.03*s],[x,y+.24*s,z-.18*s]],.075*s,[1,0,0],{th:.012}),{c:'#ffae66',ds:1});
  m.add(n+'t',[1,-1].map(q=>lf([[x,y,z-.28*s],[x,y+q*.12*s,z-.42*s],[x,y+q*.24*s,z-.54*s]],.075*s,[1,0,0],{th:.012})),{c:'#ffae66',ds:1})})},
 (B,t,a,p)=>{for(let i=0;i<5;i++){const b=B['sf'+i],w=t*2+i*1.3;b.position.y+=.05*sin(w);b.position.x+=.04*sin(w*.7);b.rotation.y=.18*sin(w*.7);B['sf'+i+'t'].rotation.y=.5*sin(t*9+i);if(a=='atk')b.position.z+=max(0,sin(min(1,max(0,p-.05*i))*PI))*.35}});
// 134 Moorwisp: Moosschultern, Rohrkolben, Irrlichter
plus(133,m=>{m.add('body',mir(s=>[ball([s*.2,.95,.0],[.12,.06,.11],9),ball([s*.29,.89,.03],[.085,.05,.085],9)]).flat(),{c:'#4f7f3c',tex:.6});m.add('body',mir(s=>[0,1,2].map(i=>lf([[s*(.17+i*.05),.93-i*.02,.08],[s*(.19+i*.055),.84,.13],[s*(.18+i*.06),.7+.03*i,.14]],.028,[0,.3,1],{th:.012}))).flat(),{c:'#6a9a48',ds:1});
 [[-.2,1.0,-.14,1.62],[-.29,.95,-.1,1.42],[.24,1.0,-.14,1.5]].forEach(([x,y,z,h],i)=>{m.add('body',tube([[x,y,z],[x*1.15,(y+h)/2,z-.03],[x*1.3,h,z-.05]],()=>.012,{n:8,m:6}),{c:'#7a8a3c'});m.add('body',tube([[x*1.27,h-.12,z-.045],[x*1.33,h+.05,z-.055]],t=>.036*(.55+.45*sin(PI*min(1,t+.1))),{n:7,m:9}),{c:'#7a4a2c',tex:.3})});cap(m,'body',.2,1.08,.1,.055,'#b8e060');
 for(let i=0;i<3;i++){const x=[.66,-.64,.5][i],y=[.98,.8,.3][i],z=[.1,.22,.3][i];m.b('ir'+i,'root',[x,y,z]);m.add('ir'+i,ball([x,y,z],.042,10),{c:'#f4ffb0',em:1,noOl:1});m.add('ir'+i,ball([x,y,z],.085,10),{c:'#b8f070',em:.8,op:.28,noOl:1})}},
 (B,t)=>{for(let i=0;i<3;i++){const b=B['ir'+i],w=t*1.1+i*2;b.position.x+=.09*sin(w);b.position.y+=.09*sin(w*1.6);b.scale.setScalar(1+.25*sin(t*4+i*2))}});
// ----- Einzelheiten nach dem Dex-Text -----
const star=(x,y,z,r)=>[[0,1],[1,0]].flatMap(([a,b])=>[1,-1].map(q=>shard([x,y,z],[x+a*q*r,y+b*q*r,z],r*.24,4)));
const note=(m,n,x,y,z,s,c)=>{m.b(n,'root',[x,y,z]);m.add(n,[ball([x,y,z],[.05*s,.038*s,.03*s],10),tube([[x+.042*s,y,z],[x+.042*s,y+.09*s,z],[x+.042*s,y+.19*s,z]],()=>.012*s,{n:4,m:6}),tube([[x+.042*s,y+.19*s,z],[x+.09*s,y+.15*s,z],[x+.1*s,y+.09*s,z]],t=>.018*s*(1-t*.7),{n:6,m:6})],{c,gloss:.6})};
const rise=(b,c,h,x=0)=>{b.position.y+=c*h;b.position.x+=x;b.scale.setScalar(c<.12?c*8:c>.8?max(.01,(1-c)*5):1)};
// 110 Schlängli: gespaltene Zunge und Gänseblümchen
plus(109,m=>{m.b('zg','hd',[0,.93,.26]);m.add('zg',[tube([[0,.93,.24],[0,.925,.33],[0,.915,.4]],()=>.011,{n:6,m:6}),...mir(s=>tube([[0,.915,.4],[s*.018,.915,.44],[s*.04,.93,.475]],t=>.01*(1-t*.6),{n:5,m:6}))],{c:'#f0567a'});const[x,y,z]=[.1,1.07,.08];m.add('hd',ring(8,a=>ball([x+cos(a)*.052,y+.012,z+sin(a)*.052],[.028,.013,.028],8)),{c:'#fffdf4'});m.add('hd',ball([x,y+.02,z],[.03,.02,.03],9),{c:'#ffcf3e'})},
 (B,t)=>{const c=t%2.6;B.zg.scale.z=c<.5?abs(sin(c*PI*4)):.02});
// 128 Tintli: Tintenwolke und Saugnäpfe
plus(127,m=>{for(let i=0;i<5;i++){const x=[-.5,-.42,-.58,.5,.56][i],y=.5+.1*(i%3),z=-.12;m.b('ti'+i,'root',[x,y,z]);m.add('ti'+i,[ball([x,y,z],.06+.015*(i%3),10),ball([x+.05,y+.03,z],.04,9)],{c:'#4b3478',op:.72,noOl:1})}},
 (B,t)=>{for(let i=0;i<5;i++)rise(B['ti'+i],(t*.3+i*.21)%1,.34,.05*sin(t*2+i))});
// 122 Sternchen: Sternenstaub, der kreist
plus(121,m=>{m.b('st','root',[0,.68,0]);m.add('st',ring(7,(a,i)=>star(.66*cos(a),.68+.62*sin(a),-.08,.045+.02*(i%3))).flat(),{c:'#fff2a0',em:.9,noOl:1});m.b('sw','root',[0,.4,-.2]);m.add('sw',[0,1,2].map(i=>tube([[-.12+i*.12,.62,-.16],[-.2+i*.14,.86,-.4],[-.18+i*.16,1.12,-.56]],t=>.035*(1-t),{n:10,m:7})),{c:['#ffd95e'][0],em:.5,op:.7,noOl:1})},
 (B,t)=>{B.st.rotation.z=t*.35;B.sw.scale.y=1+.08*sin(t*5)});
// 032 Frostel: das warme Herz im Eis
plus(31,m=>{m.b('hz','body',[0,.27,.36]);m.add('hz',[...mir(s=>ball([s*.034,.29,.352],[.046,.044,.026],12)),shard([0,.285,.35],[0,.19,.35],.066,12)],{c:'#ff6a70',em:.65,noOl:1});m.add('hz',ball([0,.265,.34],[.12,.11,.03],14),{c:'#ffb08a',em:.8,op:.35,noOl:1});for(let i=0;i<4;i++){const x=[-.5,.52,-.42,.44][i],y=.3+.14*i,z=.12;m.b('sf'+i,'root',[x,y,z]);m.add('sf'+i,[0,1,2].map(k=>tube([[x-cos(k*PI/3)*.05,y-sin(k*PI/3)*.05,z],[x,y,z],[x+cos(k*PI/3)*.05,y+sin(k*PI/3)*.05,z]],()=>.01,{n:3,m:5})),{c:'#f4fdff',em:.5,noOl:1})}},
 (B,t)=>{const q=max(0,sin(t*4.4))**4+.6*max(0,sin(t*4.4-.9))**4;B.hz.scale.setScalar(1+.16*q);for(let i=0;i<4;i++){const b=B['sf'+i],c=(t*.22+i*.26)%1;b.rotation.z=t+i;rise(b,c,-.34,.05*sin(t*1.6+i));b.position.y+=.2}});
// 034 Schneehupf: Schneeflocken und Schneehäufchen
plus(33,m=>{m.b('sh','root',[0,.02,0]);m.add('sh',ring(8,(a,i)=>ball([cos(a)*.34,.025,.02+sin(a)*.3],[.12+.03*(i%2),.045,.1],9)),{c:'#eaf4fd',noOl:1});for(let i=0;i<5;i++){const x=[-.46,.48,-.38,.42,.52][i],y=.3+.17*i,z=.1;m.b('sf'+i,'root',[x,y,z]);m.add('sf'+i,[0,1,2].map(k=>tube([[x-cos(k*PI/3)*.055,y-sin(k*PI/3)*.055,z],[x,y,z],[x+cos(k*PI/3)*.055,y+sin(k*PI/3)*.055,z]],()=>.011,{n:3,m:5})),{c:'#bfe2f8',em:.4,noOl:1})}},
 (B,t)=>{B.sh.position.y=.02;for(let i=0;i<5;i++){const b=B['sf'+i];b.rotation.z=t*.7+i;rise(b,(t*.2+i*.23)%1,-.4,.06*sin(t*1.3+i));b.position.y+=.22}});
// 104 Hoppel: Kleeblatt im Maul
plus(103,m=>{m.b('kl','hd',[.03,.6,.33]);m.add('kl',tube([[.02,.6,.3],[.09,.58,.37],[.16,.62,.4]],()=>.011,{n:7,m:6}),{c:'#5a9a38'});m.add('kl',[0,1,2,3].map(i=>{const a=i*PI/2+.4;return ball([.17+cos(a)*.036,.635+sin(a)*.036,.4],[.033,.033,.012],10)}),{c:'#6cc048'})},(B,t)=>{B.kl.rotation.z=.12*sin(t*7)*(t%3<1?1:.15)});
// 080 Piepsi, 012 Flatterling: Lied und Windbänder
plus(79,m=>{note(m,'n0',.44,.7,.2,1,'#2f6fb8');note(m,'n1',.56,.9,.1,.8,'#4f9ade');note(m,'n2',-.46,.8,.2,.9,'#2f6fb8')},(B,t)=>{for(let i=0;i<3;i++){B['n'+i].rotation.z=.3*sin(t*3+i);rise(B['n'+i],(t*.4+i*.33)%1,.4,.06*sin(t*3+i))}});
plus(11,m=>{for(let i=0;i<2;i++){m.b('wi'+i,'root',[0,.3+i*.3,0]);m.add('wi'+i,tube(Array.from({length:8},(_,j)=>{const a=PI*(.95+j/7*1.1);return[cos(a)*.6,.3+i*.32+.06*sin(a*3),sin(a)*.6]}),t=>.003+.022*sin(PI*t),{n:30,m:6}),{c:'#e8f6ff',op:.75,noOl:1})}},(B,t)=>{for(let i=0;i<2;i++)B['wi'+i].rotation.y=.6*sin(t*1.4+i*1.7)});
// 089 Schleimi: leuchtende Spur und Blasen im Körper
plus(88,m=>{m.b('sp','root',[0,.015,-.1]);m.add('sp',[ball([.05,.015,-.06],[.52,.014,.4],22),ball([-.42,.014,-.3],[.16,.012,.12],14)],{c:'#d8a0ff',em:.55,op:.6,noOl:1});for(let i=0;i<3;i++){const x=[.5,-.42,.38][i],y=.3+.1*i,z=.12;m.b('bl'+i,'root',[x,y,z]);m.add('bl'+i,ball([x,y,z],.035+.01*i,10),{c:'#eac2ff',op:.7,em:.4,noOl:1})}},(B,t)=>{B.sp.position.y=.015;for(let i=0;i<3;i++)rise(B['bl'+i],(t*.4+i*.33)%1,.4)});
// 101 Flossi: Wasserkranz vom Sprung
plus(100,m=>{m.b('wk','root',[0,.06,0]);m.add('wk',tube(ring(16,a=>[cos(a)*.36,.05,sin(a)*.27]).concat([[.36,.05,0]]),()=>.028,{n:40,m:7}),{c:'#8fd6f6',gloss:1,op:.85,noOl:1});m.add('wk',ring(9,(a,i)=>tube([[cos(a)*.33,.05,sin(a)*.25],[cos(a)*.41,.17+.05*(i%2),sin(a)*.31],[cos(a)*.47,.21+.07*(i%2),sin(a)*.36]],t=>.034*(1-t*.75),{n:7,m:7})),{c:'#c9effc',gloss:1.1,tex:0})},(B,t)=>{B.wk.position.y=.06;B.wk.scale.set(1+.05*sin(t*2.4),1+.2*sin(t*2.4),1+.05*sin(t*2.4))});
// 120 Krabbli: Seepocken und Tang auf dem Panzer
plus(119,m=>{m.add('body',[[-.12,.5,-.08,.045],[-.2,.47,-.02,.035],[-.06,.5,-.14,.034]].map(([x,y,z,r])=>shard([x,y-.02,z],[x,y+r*1.7,z],r,8)),{c:'#f4ead6',flat:1});m.add('body',[[.12,0],[.18,-.05],[.07,-.08]].map(([x,z],i)=>lf([[x,.48,z],[x+.05,.58,z-.02],[x+.02+.05*i,.7,z-.02]],.03,[0,.2,1],{th:.012})),{c:'#4fae7c',ds:1})});
// 095 Welpino: Halstuch und schiefe Töne
plus(94,m=>{note(m,'n0',.4,.8,.36,.9,'#6b7082');note(m,'n1',-.34,.88,.3,.75,'#8a90a4')},(B,t)=>{for(let i=0;i<2;i++){B['n'+i].rotation.z=.5*sin(t*4+i*2);rise(B['n'+i],(t*.35+i*.5)%1,.36,.08*sin(t*5+i))}});
})();
