// Game rules. Runs only on the server, so players never receive hidden answers.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),SALT=crypto.randomBytes(8).toString('hex');
const TRAPS=[30,60,90],VARP=30,pts=i=>(i+1)*10;
const C=[],PICS=new Map();
// Pictures are served under a scrambled name, so the address does not give the answer away
const picture=k=>{const f=fs.readdirSync(path.join(__dirname,'pics')).find(f=>f.replace(/\.\w+$/,'')==k);if(!f)throw Error('missing picture '+k);
  const u='/p/'+crypto.createHash('sha256').update(SALT+f).digest('hex').slice(0,16)+path.extname(f);PICS.set(u,path.join(__dirname,'pics',f));return u};
for(const l of fs.readFileSync(path.join(__dirname,'questions.txt'),'utf8').trim().split('\n')){
  if(l[0]=='#'){C.push({n:l.slice(1),q:[]});continue}
  const card=/^@(img|clue) /.exec(l),find=l.startsWith('@find '),[m,t]=(card?l.slice(card[0].length):find?l.slice(6):l).split('!'),[q,...a]=m.split('|');
  // A card question shows its 13 cards face up, mixed, traps included: "picture or clue=answer~hint"
  const cut=x=>{const[k,v]=card?x.split('='):['',x],[n,d]=v.split('~');return{k:card&&card[1]=='img'?picture(k):k,n,d}},A=a.map(cut),B=t.split('|').map(cut);
  C.at(-1).q.push({q,find,kind:card?.[1],a:A.map(x=>x.n),d:A.map(x=>x.d),t:B.map(x=>x.n),k:[...A,...B].map(x=>x.k)});
}
// Bonus questions for the offer a team gets after three correct answers in a row
const B={mid:[],hard:[]};{let k;for(const l of fs.readFileSync(path.join(__dirname,'bonus.txt'),'utf8').trim().split('\n'))if(l[0]=='#')k=l.includes('صعب')?'hard':'mid';else{const[q,a]=l.split('|');B[k].push({q,a})}}
// dbl: medium, double points. take: hard, the other team loses the same points. skip: hard, the other team loses its turn
const OFFERS={dbl:{lv:'mid',p:80},take:{lv:'hard',p:60},skip:{lv:'hard',p:60}},STREAK=3;
// The offer is a surprise: three in a row brings it about one time in three. OFFER_CHANCE=1 is for tests
const CHANCE=+(process.env.OFFER_CHANCE??1/3);
const COLORS=8,SECS=[0,20,30,45];
const shuffle=n=>{const l=[...Array(n).keys()];for(let i=n-1;i;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}return l};
const rnd=l=>l[Math.random()*l.length|0];
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<max;

// Word search board. Words are hidden with their first letter first; the later (dearer) the word, the harder its direction.
// Cells run right to left, so [1,0] reads normally and [-1,0] is backwards.
const GW=13,GH=10,EASY=[[1,0]],MID=[[0,1]],HARD=[[1,1],[-1,1]],TOP=[[-1,0],[0,-1],[1,-1],[-1,-1]],LETTERS='ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
const plain=w=>w.replace(/[أإآ]/g,'ا');
const line=(x,y,[dx,dy],n)=>{const X=x+dx*(n-1),Y=y+dy*(n-1);return x<0||y<0||x>=GW||y>=GH||X<0||Y<0||X>=GW||Y>=GH?null:Array.from({length:n},(_,k)=>(y+dy*k)*GW+x+dx*k)};
const times=(g,w)=>{let c=0;for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(g[y*GW+x]==w[0])for(const d of[...EASY,...MID,...HARD,...TOP]){const l=line(x,y,d,w.length);if(l&&l.every((p,k)=>g[p]==w[k]))c++}return c};
const board=q=>{
  const W=[...q.a,...q.t].map(plain),way=i=>i>9?[...EASY,...MID,...HARD]:i<3?EASY:i<6?MID:i<8?HARD:TOP;
  // Bounded: after 300 tries the last full board is used, even if a word can be read in a second place
  let last;for(let tries=0;tries<300||!last;tries++){if(tries>3000)throw Error('cannot build a board for '+q.q);const g=Array(GW*GH).fill(''),at=[];
    const fit=[...W.keys()].sort((a,b)=>W[b].length-W[a].length).every(i=>{
      for(let n=0;n<200;n++){const l=line(Math.random()*GW|0,Math.random()*GH|0,rnd(way(i)),W[i].length);
        if(l&&l.every((p,k)=>!g[p]||g[p]==W[i][k])&&l.some(p=>!g[p])){l.forEach((p,k)=>g[p]=W[i][k]);at[i]=l;return true}}
      return false});
    if(!fit)continue;
    for(let n=0;n<30;n++){const f=g.map(c=>c||LETTERS[Math.random()*LETTERS.length|0]);last={l:f.join(''),at};if(W.every(w=>times(f,w)==1))return last}}
  return last};

// A question whose words cannot be hidden cleanly stops the server at start, not in the middle of a game
for(const c of C)for(const q of c.q)if(q.find){const W=[...q.a,...q.t].map(plain);if(W.some((w,i)=>w==[...w].reverse().join('')||W.some((v,j)=>i!=j&&(v.includes(w)||v.includes([...w].reverse().join(''))))))throw Error('bad word search: '+q.q);board(q)}

class Game{
  constructor(used){
    this.used={};
    if(used&&typeof used=='object')for(let i=0;i<C.length;i++)if(int(used[i],C[i].q.length+1))this.used[i]=used[i];
    this.dl=0;this.rest=0; // turn clock: dl = deadline while running, rest = ms left while stopped
    this.bo={mid:shuffle(B.mid.length),hard:shuffle(B.hard.length)};this.bn={mid:0,hard:0};this.rid=0;
    this.hist=[];this.solo=false;this.peek=false;
    this.S={v:'home',t:['الفريق الفيروزي','الفريق الأحمر'],col:[0,1],sec:30,sc:[0,0],n:6,r:0,turn:0,g:[]};
  }
  // Clock. A new turn starts it; the first turn waits for the host, who reads the question first.
  arm(run=true){const S=this.S;this.dl=0;this.rest=0;if(!S.sec||S.v!='q'||(S.offer?!S.offer.kind:S.done||S.ask))return;if(run)this.dl=Date.now()+S.sec*1000;else this.rest=S.sec*1000}
  pause(){if(this.dl){this.rest=Math.max(1000,this.dl-Date.now());this.dl=0}}
  resume(){if(!this.dl&&this.rest){this.dl=Date.now()+this.rest;this.rest=0}}
  timeout(){
    const S=this.S;if(S.v=='q'&&S.offer?.kind)return this.bonus(false,true);if(S.v!='q'||S.done||S.ask||S.offer)return this.arm(false);
    this.save();const t=S.cur;S.last=null;S.two=false;S.aid='';S.msg=`خلص وقت ${S.t[t]}`;S.streak[t]=0;S.cur=this.after(t);this.arm();
  }
  save(){this.hist.push(JSON.stringify(this.S));if(this.hist.length>60)this.hist.shift()}
  left(i){return C[i].q.length-(this.used[i]||0)}
  free(){return C.map((_,i)=>i).filter(i=>this.left(i)>0&&!this.S.g.some(z=>z.c==i))}
  add(i){this.S.g.push({c:i,q:this.used[i]||0})}
  start(){Object.assign(this.S,{v:'pick',g:[],h:[{},{}],sc:[0,0],r:0,turn:0,msg:''});this.hist=[];if(this.free().length<this.S.n)this.used={}}
  q(){return C[this.S.c].q[this.S.qi]}
  // Who plays after team t
  after(t){const S=this.S,o=1-t;if(S.out[o])return t;if(S.skip===o){S.skip=null;return t}return o}
  // Deal the question: a fresh board for question qi of category c
  deal(c,qi,cur){Object.assign(this.S,{v:'q',c,qi,open:[],out:[false,false],fell:[],who:{},ord:shuffle(13),cur,done:false,shown:false,last:null,ask:false,two:false,tips:[],hinted:[0,0],aid:'',msg:'',streak:[0,0],offer:null,skip:null,res:null,grid:C[c].q[qi].find?board(C[c].q[qi]):null});this.arm(false)}
  canSwap(){const S=this.S;return S.v=='q'&&!S.done&&!S.ask&&!S.offer&&!S.open.length&&!S.fell.length&&!S.h[S.cur].swap&&this.left(S.c)>0}
  swap(){const S=this.S;if(!this.canSwap())return;const t=S.cur,q=this.used[S.c];S.h[t].swap=1;this.used[S.c]=q+1;this.hist=[];this.peek=false;this.deal(S.c,q,t);S.msg=`${S.t[t]} غيّروا السؤال`}
  offer(k){
    const S=this.S,o=S.offer;if(!o||o.kind||!Object.hasOwn(OFFERS,k)||k=='skip'&&!this.canSkip())return;
    this.save();const lv=OFFERS[k].lv,l=this.bo[lv];o.kind=k;o.q=l[this.bn[lv]++%l.length];this.arm();
  }
  canSkip(){const S=this.S;return !S.done&&!S.out[1-S.offer.t]}
  bonus(ok,late){
    const S=this.S,o=S.offer;if(!o?.kind)return;this.save();const{lv,p}=OFFERS[o.kind],t=o.t,a=B[lv][o.q].a;S.offer=null;S.res={id:++this.rid,t,ok,late:!!late,kind:o.kind,p,a};
    if(!ok)S.msg=`${late?'خلص الوقت':'جواب غلط'}. الجواب: ${a}`;
    else{S.sc[t]+=p;S.msg=`صح! ${a}. ${S.t[t]} +${p}`;
      if(o.kind=='take'){S.sc[1-t]-=p;S.msg+=`، ${S.t[1-t]} -${p}`}
      if(o.kind=='skip'){if(S.cur==t)S.skip=1-t;else S.cur=t;S.msg+=`، ${S.t[1-t]} خسروا دورهم`}}
    this.arm();
  }
  answer(kind,i){
    const S=this.S;if(S.v!='q'||S.done||S.ask||S.offer)return;
    if(kind=='ok'&&(!int(i,10)||S.open.includes(i)))return;
    if(kind=='trap'&&(!int(i,TRAPS.length)||S.fell.includes(i)))return;
    this.save();const t=S.cur;S.last=null;
    if(kind=='ok'){S.open.push(i);S.who[i]=t;S.sc[t]+=pts(i);S.msg=`${S.t[t]} +${pts(i)}`}
    else if(kind=='x'){S.last={t};S.msg=this.q().kind?'جواب غلط':'جواب مو بالقائمة'}
    else{S.fell.push(i);S.sc[t]-=TRAPS[i];S.two=false;S.msg=`فخ! «${this.q().t[i]}»، ${S.t[t]} -${TRAPS[i]}`}
    S.streak[t]=kind=='ok'?S.streak[t]+1:0;
    if(S.two)S.two=false;
    else{S.aid='';S.cur=this.after(t)}
    S.done=S.shown=S.open.length==10;
    if(S.streak[t]==STREAK){S.streak[t]=0;if(Math.random()<CHANCE)S.offer={t}}
    this.arm();
  }
  // The team whose turn it is has no more answers. The question ends only when both teams say so.
  give(){
    const S=this.S,t=S.cur;if(S.v!='q'||S.done||S.ask||S.offer)return;
    this.save();S.out[t]=true;S.streak[t]=0;S.skip=null;S.two=false;S.aid='';S.msg=`${S.t[t]} ما عاد عندهم أجوبة`;
    if(S.out[1-t])S.done=true;else S.cur=1-t;this.arm();
  }
  help(a){
    const S=this.S,c=S.cur;if(S.v!='q'||S.aid||S.done||S.ask||S.offer)return;
    if(a=='two'){if(S.h[c].two)return;this.save();S.h[c].two=1;S.two=true}
    else{const l=[...Array(10).keys()].filter(i=>!S.open.includes(i)&&!S.tips.includes(i)),hard=l.filter(i=>i>2);
      if(S.hinted[c]||!l.length)return;this.save();S.hinted[c]=1;S.tips.push(rnd(hard.length?hard:l))}
    S.aid=a;
  }
  verdict(ok){const S=this.S;if(!S.ask)return;this.save();const t=S.last.t;S.h[t].var=1;S.ask=false;S.last=null;if(ok)S.sc[t]+=VARP;S.msg=ok?`VAR مقبول، ${S.t[t]} +${VARP}`:'VAR مرفوض';this.arm()}
  // role: 'screen' or 'host'
  act(role,m){
    const S=this.S,a=m.a,i=m.i,judge=role=='host'||this.solo;
    if(role=='screen'){
      if(a=='setup'){if(S.v!='home')return;if(Array.isArray(m.t))S.t=[0,1].map(k=>String(m.t[k]||'').trim().slice(0,20)||S.t[k]);if([4,6,8,10].includes(m.n))S.n=m.n;if(SECS.includes(m.sec))S.sec=m.sec;
        if(Array.isArray(m.col)&&int(m.col[0],COLORS)&&int(m.col[1],COLORS)&&m.col[0]!=m.col[1])S.col=[m.col[0],m.col[1]];return this.start()}
      if(a=='home'){S.v='home';this.arm();this.hist=[];return}
      if(a=='again'&&S.v=='end')return this.start();
      if(S.v=='pick'){
        if(a=='cat'&&int(i,C.length)){const j=S.g.findIndex(z=>z.c==i);if(j>=0)S.g.splice(j,1);else if(S.g.length<S.n&&this.left(i)>0)this.add(i)}
        if(a=='fill')while(S.g.length<S.n)this.add(rnd(this.free()));
        if(a=='reset'){this.used={};S.g.forEach(z=>z.q=0)}
        if(a=='ready'&&S.g.length==S.n)S.v='ready';
        return}
      if(S.v=='ready'){if(a=='topick')S.v='pick';if(a=='play')S.v='board';if(a=='solo'){this.solo=true;S.v='board'}return}
      if(a=='solo'){this.solo=true;return}
      if(a=='peek'&&this.solo){this.peek=!this.peek;return}
    }
    if(a=='pick'&&S.v=='board'){const z=S.g[i];if(!z||z.done)return;z.done=true;this.used[z.c]=z.q+1;S.r++;this.hist=[];this.peek=false;
      this.deal(z.c,z.q,(S.r-1)%2);return}
    if(S.v!='q')return;
    if(a=='offer')return this.offer(m.i);
    if(S.offer&&a=='nooffer'&&!S.offer.kind){this.save();S.msg=`${S.t[S.offer.t]} ما بدهم العرض`;S.offer=null;return this.arm()}
    if(a=='swap')return this.swap();
    if(a=='hint'||a=='two')return this.help(a);
    if(a=='var'){if(S.last&&!S.ask&&!S.offer&&!S.h[S.last.t].var){this.save();S.ask=true;this.arm()}return}
    if(a=='next'&&S.done&&S.shown&&!S.offer){this.hist=[];if(S.r>=S.n)S.v='end';else{S.turn=1-S.turn;S.v='board'}return}
    if(!judge)return;
    if(a=='clock'){if(this.dl)this.pause();else this.resume();return}
    if(a=='give')return this.give();
    if(a=='bok'||a=='bno')return this.bonus(a=='bok');
    if(a=='show'&&!S.offer&&S.done&&!S.ask){S.shown=true;return}
    if(a=='card'){if(this.q().kind&&int(i,13)){const k=S.ord[i];return k<10?this.answer('ok',k):this.answer('trap',k-10)}return}
    if(a=='ok'||a=='x'||a=='trap')return this.answer(a,i);
    if(a=='vok'||a=='vno')return this.verdict(a=='vok');
    if(a=='undo'&&this.hist.length){this.S=JSON.parse(this.hist.pop());this.arm()}
  }
  view(role){
    const S=this.S,o={v:S.v,t:S.t,sc:S.sc,n:S.n,r:S.r,turn:S.turn,col:S.col,sec:S.sec,solo:this.solo,count:C.length};
    if(S.v=='pick')Object.assign(o,{cats:C.map((k,i)=>({n:k.n,on:S.g.some(z=>z.c==i),rest:this.left(i),out:this.left(i)<1}))});
    if(S.v=='board')o.g=S.g.map(z=>({n:C[z.c].n,done:!!z.done}));
    if(S.v=='q'){
      const q=this.q(),all=role=='host'||S.shown||this.solo&&this.peek;
      Object.assign(o,{clock:S.sec&&(this.dl||this.rest)?{run:!!this.dl,ms:this.dl?Math.max(0,this.dl-Date.now()):this.rest}:null,cat:C[S.c].n,q:q.q,out:S.out,cur:S.cur,done:S.done,shown:S.shown,ask:S.ask,msg:S.msg,two:S.two,aid:S.aid,hinted:S.hinted,used2:S.h.map(x=>!!x.two),
        canVar:!!(S.last&&!S.ask&&!S.h[S.last.t].var),lastT:S.last?.t,undo:!!this.hist.length,canSwap:this.canSwap(),res:S.res,streak:S.streak,peek:this.peek,varp:VARP,
        a:q.a.map((x,i)=>({p:pts(i),open:S.open.includes(i),who:S.who[i],a:all||S.open.includes(i)?x:undefined,d:S.tips.includes(i)?q.d[i]:undefined}))});
      o.traps=q.t.map((n,i)=>({p:TRAPS[i],fell:S.fell.includes(i),n:all||S.fell.includes(i)?n:undefined}));
    }
    if(S.v=='q'&&S.offer){const f=S.offer,k=OFFERS[f.kind],b=k&&B[k.lv][f.q];
      o.cur=f.t;o.offer={t:f.t,kind:f.kind,pts:Object.fromEntries(Object.entries(OFFERS).map(([n,x])=>[n,x.p])),skip:this.canSkip(),q:b?.q,a:b&&(role=='host'||this.solo&&this.peek)?b.a:undefined}}
    if(S.v=='q'&&this.q().kind){
      // Players see the cards only: which one is a trap, and what each is worth, stays on the server
      const q=this.q(),all=role=='host'||S.shown||this.solo&&this.peek;o.kind=q.kind;
      o.cards=S.ord.map(k=>{const trap=k>9,i=trap?k-10:k,up=trap?S.fell.includes(i):S.open.includes(i),see=all||up;
        return{k:q.k[k],up,who:trap?undefined:S.who[i],trap:see?trap:undefined,p:see?(trap?-TRAPS[i]:pts(i)):undefined,a:see?(trap?q.t[i]:q.a[i]):undefined,d:!trap&&S.tips.includes(i)?q.d[i]:undefined}});
      delete o.a}
    if(S.v=='q'&&S.grid){
      // Only the places of words already found leave the server
      const m=[];S.grid.at.forEach((l,i)=>{const trap=i>9,up=trap?S.fell.includes(i-10):S.open.includes(i);if(up||S.shown||role=='host')m.push([l,trap?'bad':up?'w'+S.who[i]:'late'])});
      o.grid={w:GW,l:S.grid.l,m}}
    if(role=='screen')o.used=this.used;
    return o;
  }
}
module.exports={Game,C,PICS};
