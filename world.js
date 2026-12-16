'use strict';
const _ac={};
function genArea(id){return _ac[id]||(_ac[id]=id>=200?genHouse(id-200):id>=100?genGym(id-100):genOut(id))}
const dirOf=v=>v[1]>0?0:v[0]<0?1:v[0]>0?2:3;
const BLOCK='TRBWlcSPQ';
function genOut(id){
 const a=AREAS[id],w=a.w,h=a.h,R=rng(id*9173+11),g=new Array(w*h).fill('.'),o=new Array(w*h).fill(''),I=(x,y)=>y*w+x;
 const town=a.k=='town',cave=a.k=='cave',midX=w>>1,midY=h>>1,y1=Math.floor(h*.36),y2=Math.floor(h*.7);
 const inner=(x,y)=>x>=3&&x<w-3&&y>=3&&y<h-3,cl=(v,a,b)=>Math.max(a,Math.min(b,Math.round(v)));
 const gp=s=>s=='W'?{x:0,y:town?y2:midY,s}:s=='E'?{x:w-1,y:town?y2:midY,s}:s=='N'?{x:midX,y:0,s}:{x:midX,y:h-1,s};
 const gates={};if(id>0)gates.prev=gp(OPP[AREAS[id-1].dir]);if(a.dir)gates.next=gp(a.dir);
 const path=[];
 const seg=(ax,ay,bx,by,hf)=>{let x=ax,y=ay;const hz=()=>{while(x!=bx){path.push([x,y]);x+=Math.sign(bx-x)}},vt=()=>{while(y!=by){path.push([x,y]);y+=Math.sign(by-y)}};if(hf){hz();vt()}else{vt();hz()}path.push([bx,by])};
 if(!town){const pts=[],A_=gates.prev,B_=gates.next,
   st=A_?[A_.x+INW[A_.s][0]*4,A_.y+INW[A_.s][1]*4]:[midX,midY],en=B_?[B_.x+INW[B_.s][0]*4,B_.y+INW[B_.s][1]*4]:[midX,midY];
  if(A_)pts.push([A_.x,A_.y]);pts.push(st);
  for(let i=1;i<=3;i++){const t=i/4;let x=st[0]+(en[0]-st[0])*t,y=st[1]+(en[1]-st[1])*t;
   if(Math.abs(en[0]-st[0])>Math.abs(en[1]-st[1]))y+=(R()-.5)*h*.8;else x+=(R()-.5)*w*.8;pts.push([cl(x,5,w-7),cl(y,5,h-7)])}
  pts.push(en);if(B_)pts.push([B_.x,B_.y]);
  for(let i=0;i<pts.length-1;i++)seg(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],R()<.5)}
 else{seg(4,y1,w-6,y1,1);seg(4,y2,w-6,y2,1);seg(midX,y1,midX,y2,0);
  for(const k in gates){const t=gates[k];if(t.s=='W')seg(0,y2,4,y2,1);if(t.s=='E')seg(w-6,y2,w-1,y2,1);if(t.s=='N')seg(midX,0,midX,y1,0);if(t.s=='S')seg(midX,y2,midX,h-1,0)}}
 const wide=a.pw!=1;
 for(const[x,y]of path){g[I(x,y)]='p';if(wide&&inner(x,y))for(const[dx,dy]of[[1,0],[0,1],[1,1]])if(inner(x+dx,y+dy))g[I(x+dx,y+dy)]='p'}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!inner(x,y)&&g[I(x,y)]!='p')o[I(x,y)]='T';
 // Gebäude
 const blds=[],doors={},res=new Uint8Array(w*h);
 if(town){const slots=[];for(const sy of[y2,y1])for(let x=4;x+4<w-4;x+=7){if(x<=midX+2&&x+4>=midX-1)continue;slots.push([x,sy])}
  for(let i=slots.length-1;i>0;i--){const j=R()*(i+1)|0;[slots[i],slots[j]]=[slots[j],slots[i]]}
  a.bl.forEach((type,bi)=>{const s=slots[bi];if(!s)return;const[x,sy]=s,b={x,y:sy-4,type,v:bi+id,gym:a.gym,fx:x+2,fy:sy-1};blds.push(b);
   for(let yy=sy-4;yy<sy-1;yy++)for(let xx=x;xx<x+5;xx++){o[I(xx,yy)]='B';g[I(xx,yy)]='.'}
   o[I(x+2,sy-2)]='D';doors[I(x+2,sy-2)]=b;g[I(x+2,sy-1)]='p'});
  for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++)if((y>=y1-6&&y<=y1+2)||(y>=y2-6&&y<=y2+2)||(x>=midX-2&&x<=midX+3))res[I(x,y)]=1}
 // Abstand zum Weg
 const dp=new Uint8Array(w*h).fill(99);let q=[];for(let i=0;i<w*h;i++)if(g[i]=='p'){dp[i]=0;q.push(i)}
 for(let qi=0;qi<q.length;qi++){const i=q[qi],x=i%w,y=i/w|0;if(dp[i]>=8)continue;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const j=I(nx,ny);if(dp[j]>dp[i]+1){dp[j]=dp[i]+1;q.push(j)}}}
 // Natur
 const tT=cave?.5:.6,tW=a.b=='beach'?.56:a.b=='swamp'?.6:.7;
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){const i=I(x,y);
  if(g[i]=='p'){if(!town&&!cave&&noise(x/5,y/5,id+99)>.62)o[i]='g';continue}
  if(o[i])continue;const d=dp[i],n1=noise(x/4.5,y/4.5,id*3+1),n3=noise(x/6.5,y/6.5,id*3+2),n2=noise(x/5,y/5,id+99);
  if(town){if(res[i]){if(R()<.07)o[i]='f';continue}if(n1>.58)o[i]='T';else if(n3>.7)g[i]='w';else if(R()<.14)o[i]='f';continue}
  if(d>=2&&n1>tT)o[i]='T';else if(d>=2&&n3>tW)g[i]='w';else if(!cave&&n2>.48)o[i]='g';else if(R()<.05)o[i]='f';else if(R()<.012&&d>=2)o[i]='R'}
 // Erreichbarkeit
 const walk=i=>g[i]!='w'&&!(o[i]&&BLOCK.includes(o[i])),reach=new Uint8Array(w*h);
 q=[I(path[0][0],path[0][1])];reach[q[0]]=1;
 for(let qi=0;qi<q.length;qi++){const i=q[qi],x=i%w,y=i/w|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const j=I(nx,ny);if(!reach[j]&&walk(j)){reach[j]=1;q.push(j)}}}
 const used=new Set(),free=i=>reach[i]&&g[i]=='.'&&(o[i]==''||o[i]=='g'||o[i]=='f')&&!used.has(i);
 const sideSpot=(px,py)=>{for(let r=1;r<=6;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=px+dx,y=py+dy;if(!inner(x,y))continue;const i=I(x,y);if(!free(i)||dp[i]!=1)continue;
   let dir=0;for(let d=0;d<4;d++){const v=[[0,1],[-1,0],[1,0],[0,-1]][d];if(g[I(x+v[0],y+v[1])]=='p')dir=d}used.add(i);o[i]='';return{x,y,dir}}return null};
 const npcs=[],chests={};
 // Truhen
 if(a.it){let c=[];for(let i=0;i<w*h;i++)if(free(i)&&dp[i]>=3)c.push(i);if(c.length<a.it.length){c=[];for(let i=0;i<w*h;i++)if(free(i)&&dp[i]>=2)c.push(i)}
  a.it.forEach((it,n)=>{if(!c.length)return;const i=c.splice(R()*c.length|0,1)[0];used.add(i);o[i]='c';chests[i]={k:id+'c'+n,it}})}
 // Trainer
 for(let n=0;n<(a.tr||0);n++){const c=path[Math.floor((n+1)/(a.tr+1)*(path.length-1))],p=sideSpot(c[0],c[1]);if(!p)continue;
  const T=TRN[(id*3+n)%TRN.length],team=[];for(let k=0;k<1+((id+n)%3>0)+(id>9);k++){let tot=0;a.enc.forEach(e=>tot+=e[1]);let r=R()*tot,s=a.enc[0][0];for(const e of a.enc){r-=e[1];if(r<=0){s=e[0];break}}team.push([s,a.lv[1]+1+(k%2)])}
  npcs.push({...p,pal:npal(id+n*3),name:T[0]+' '+T[1],tr:{key:id+'t'+n,name:T[0]+' '+T[1],team,pre:[TRL[(id+n)%TRL.length]],post:'Guter Kampf. Dein Team hört auf dich.'}})}
 // Story-Figuren
 const specs=(typeof STORY!='undefined'&&STORY[id])?STORY[id]():[];
 if(town&&a.gym!=null&&gates.next)specs.push({at:'gate:next',pal:PAL.guard,name:'Torwache',hide:()=>G.f['b'+a.gym],lines:['Halt! Dieser Weg ist nur für Träger des '+GYMS[a.gym].badge+'s.','Fordere '+GYMS[a.gym].n+' in der Halle heraus.']});
 for(const s of specs){let pos=null;const[k,arg]=s.at.split(':');
  if(k=='gate'){const t=gates[arg],v=INW[t.s];pos={x:t.x+v[0]*2,y:t.y+v[1]*2,dir:dirOf(v)}}
  else if(k=='path'){const c=path[Math.floor(arg*(path.length-1))];pos={x:c[0],y:c[1],dir:0}}
  else if(k=='bld'){const b=blds.find(b=>b.type==arg);if(b)pos={x:b.fx+1,y:b.fy,dir:0}}
  if(!pos){const c=arg?path[Math.floor(arg*(path.length-1))]:path[R()*path.length|0];pos=sideSpot(c[0],c[1])}
  if(!pos)continue;const i=I(pos.x,pos.y);used.add(i);if(o[i]=='g'||o[i]=='f')o[i]='';npcs.push({...s,...pos})}
 if(town)for(const sy of[y1,y2])for(let x=6;x<w-6;x+=6){const i=I(x,sy-1);if(g[i]=='.'&&!o[i]&&!used.has(i))o[i]='l'}
 // Requisiten (Brunnen, Bänke, Fässer, Baumstümpfe …): nur auf offenen Flächen, damit nichts versperrt wird
 const open=i=>g[i]!='w'&&!(o[i]&&BLOCK.includes(o[i]))&&o[i]!='D';
 if(town)for(const b of blds)for(const x of[b.x,b.x+4]){const i=I(x,b.fy);if(g[i]=='.'&&(!o[i]||o[i]=='f')&&!used.has(i)&&hsh(x,b.fy,id+3)<.7){o[i]='P';used.add(i)}}
 for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){const i=I(x,y);if(g[i]!='.'||(o[i]&&o[i]!='f')||used.has(i)||dp[i]<1||hsh(x,y,id+41)>(town?.05:.014))continue;
  let ok=1;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&(!open(I(x+dx,y+dy))||npcs.some(n=>n.x==x+dx&&n.y==y+dy)))ok=0;if(ok)o[i]='P'}
 if(!town&&!cave){const wk=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&open(I(x,y)),ring=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];let best=-1,bv=9;
  for(let k=6;k<path.length-6;k++){const[px,py]=path[k];for(const[dx,dy]of[[0,-1],[1,0],[-1,0],[0,1]]){const x=px+dx,y=py+dy;if(!inner(x,y))continue;const i=I(x,y);if(g[i]!='.'||o[i]&&o[i]!='f'||used.has(i)||npcs.some(n=>Math.abs(n.x-x)<2&&Math.abs(n.y-y)<2))continue;
    let tr_=0;for(let r=0;r<8;r++)if(wk(x+ring[r][0],y+ring[r][1])!=wk(x+ring[(r+1)%8][0],y+ring[(r+1)%8][1]))tr_++;if(tr_>2)continue;const v=hsh(x,y,id+77)+Math.abs(k/path.length-.22)*4;if(v<bv){bv=v;best=i}}}
  if(best>=0)o[best]='S'}
 return{id,def:a,b:a.b,w,h,g,o,npcs,blds,doors,gates,chests,path,cave}}

function genGym(n){const L=GYMS[n],w=11,h=12,g=new Array(w*h).fill('F'),o=new Array(w*h).fill(''),I=(x,y)=>y*w+x;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x==0||y<2||x==w-1||y==h-1)o[I(x,y)]='W';
 o[I(5,11)]='X';o[I(2,3)]=o[I(8,3)]='R';
 const npcs=[{x:5,y:3,dir:0,pal:n==8?PAL.linde:npal(n*5+2),name:L.n,tr:{key:'g'+n,name:L.n,team:L.team,pre:L.pre,post:L.post[L.post.length-1],leader:n}}];
 if(n<8){const lv=L.team[0][1]-1,T1=TRN[(n*2)%TRN.length],T2=TRN[(n*2+1)%TRN.length];
  npcs.push({x:2,y:6,dir:2,pal:npal(n+1),name:T1[1],tr:{key:'g'+n+'a',name:T1[0]+' '+T1[1],team:[[L.team[0][0],lv]],pre:['Erst musst du an mir vorbei!'],post:'Die Wächter sind stärker als ich. Viel Glück.'}});
  npcs.push({x:8,y:8,dir:1,pal:npal(n+4),name:T2[1],tr:{key:'g'+n+'b',name:T2[0]+' '+T2[1],team:[[L.team[1][0],lv],[L.team[0][0],lv]],pre:['Niemand stört die Halle ohne Kampf.'],post:'Du bist bereit.'}})}
 return{id:100+n,gym:n,b:L.bio,w,h,g,o,npcs,blds:[],doors:{},gates:{},chests:{},path:[[5,10]],def:{n:n==8?'Halle des Urlieds':'Halle von '+L.n,k:'gym'}}}
