// Game rules. Runs only on the server, so players never receive hidden answers.
const fs=require('fs'),path=require('path');
const TRAPS=[30,60,90],VARP=30,pts=i=>(i+1)*10;
const C=[];
for(const l of fs.readFileSync(path.join(__dirname,'questions.txt'),'utf8').trim().split('\n')){
  if(l[0]=='#'){C.push({n:l.slice(1),q:[]});continue}
  const[m,t]=l.split('!'),[q,...a]=m.split('|');
  C.at(-1).q.push({q,a:a.map(x=>x.split('~')[0]),d:a.map(x=>x.split('~')[1]),t:t.split('|')});
}
const rnd=l=>l[Math.random()*l.length|0];
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<max;

class Game{
  constructor(used){
    this.used={};
    if(used&&typeof used=='object')for(let i=0;i<C.length;i++)if(int(used[i],C[i].q.length+1))this.used[i]=used[i];
    this.hist=[];this.solo=false;this.peek=false;
    this.S={v:'home',t:['الفريق الأحمر','الفريق الأبيض'],sc:[0,0],n:6,r:0,turn:0,g:[]};
  }
  save(){this.hist.push(JSON.stringify(this.S));if(this.hist.length>60)this.hist.shift()}
  left(i){return C[i].q.length-(this.used[i]||0)}
  free(){return C.map((_,i)=>i).filter(i=>this.left(i)>0&&!this.S.g.some(z=>z.c==i))}
  nextBy(){const g=this.S.g;return g.filter(z=>!z.by).length<=g.filter(z=>z.by).length?0:1}
  add(i){this.S.g.push({c:i,q:this.used[i]||0,by:this.nextBy()})}
  start(){Object.assign(this.S,{v:'pick',g:[],h:[{},{}],sc:[0,0],r:0,turn:0,msg:''});this.hist=[];if(this.free().length<this.S.n)this.used={}}
  q(){return C[this.S.c].q[this.S.qi]}
  answer(kind,i){
    const S=this.S;if(S.v!='q'||S.done||S.ask)return;
    if(kind=='ok'&&(!int(i,10)||S.open.includes(i)))return;
    if(kind=='trap'&&(!int(i,TRAPS.length)||S.fell.includes(i)))return;
    this.save();const t=S.cur;S.last=null;
    if(kind=='ok'){S.open.push(i);S.sc[t]+=pts(i);S.msg=`${S.t[t]} +${pts(i)}`}
    else if(kind=='x'){S.last={t};S.msg='جواب مو بالقائمة'}
    else{S.fell.push(i);S.sc[t]-=TRAPS[i];S.two=false;S.msg=`فخ! «${this.q().t[i]}»، ${S.t[t]} -${TRAPS[i]}`}
    if(S.two)S.two=false;
    else{S.aid='';S.cur=S.out[1-t]?t:1-t}
    S.done=S.shown=S.open.length==10;
  }
  // The team whose turn it is has no more answers. The question ends only when both teams say so.
  give(){
    const S=this.S,t=S.cur;if(S.v!='q'||S.done||S.ask)return;
    this.save();S.out[t]=true;S.two=false;S.aid='';S.msg=`${S.t[t]} ما عاد عندهم أجوبة`;
    if(S.out[1-t])S.done=true;else S.cur=1-t;
  }
  help(a){
    const S=this.S,c=S.cur;if(S.v!='q'||S.aid||S.done||S.ask)return;
    if(a=='two'){if(S.h[c].two)return;this.save();S.h[c].two=1;S.two=true}
    else{const l=[...Array(10).keys()].filter(i=>!S.open.includes(i)&&!S.tips.includes(i)),hard=l.filter(i=>i>2);
      if(S.hinted[c]||!l.length)return;this.save();S.hinted[c]=1;S.tips.push(rnd(hard.length?hard:l))}
    S.aid=a;
  }
  verdict(ok){const S=this.S;if(!S.ask)return;this.save();const t=S.last.t;S.h[t].var=1;S.ask=false;S.last=null;if(ok)S.sc[t]+=VARP;S.msg=ok?`VAR مقبول، ${S.t[t]} +${VARP}`:'VAR مرفوض'}
  // role: 'screen' or 'host'
  act(role,m){
    const S=this.S,a=m.a,i=m.i,judge=role=='host'||this.solo;
    if(role=='screen'){
      if(a=='setup'){if(S.v!='home')return;if(Array.isArray(m.t))S.t=[0,1].map(k=>String(m.t[k]||'').trim().slice(0,20)||S.t[k]);if([4,6,8,10].includes(m.n))S.n=m.n;return this.start()}
      if(a=='home'){S.v='home';this.hist=[];return}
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
      Object.assign(S,{v:'q',c:z.c,qi:z.q,open:[],out:[false,false],fell:[],cur:(S.r-1)%2,done:false,shown:false,last:null,ask:false,two:false,tips:[],hinted:[0,0],aid:'',msg:''});return}
    if(S.v!='q')return;
    if(a=='hint'||a=='two')return this.help(a);
    if(a=='var'){if(S.last&&!S.ask&&!S.h[S.last.t].var){this.save();S.ask=true}return}
    if(a=='next'&&S.done&&S.shown){this.hist=[];if(S.r>=S.n)S.v='end';else{S.turn=1-S.turn;S.v='board'}return}
    if(!judge)return;
    if(a=='give')return this.give();
    if(a=='show'&&S.done&&!S.ask){S.shown=true;return}
    if(a=='ok'||a=='x'||a=='trap')return this.answer(a,i);
    if(a=='vok'||a=='vno')return this.verdict(a=='vok');
    if(a=='undo'&&this.hist.length)this.S=JSON.parse(this.hist.pop());
  }
  view(role){
    const S=this.S,o={v:S.v,t:S.t,sc:S.sc,n:S.n,r:S.r,turn:S.turn,solo:this.solo,count:C.length};
    if(S.v=='pick')Object.assign(o,{by:this.nextBy(),cats:C.map((k,i)=>({n:k.n,by:S.g.find(z=>z.c==i)?.by,rest:this.left(i),out:this.left(i)<1}))});
    if(S.v=='board')o.g=S.g.map(z=>({n:C[z.c].n,by:z.by,done:!!z.done}));
    if(S.v=='q'){
      const q=this.q(),all=role=='host'||S.shown||this.solo&&this.peek;
      Object.assign(o,{cat:C[S.c].n,q:q.q,out:S.out,cur:S.cur,done:S.done,shown:S.shown,ask:S.ask,msg:S.msg,two:S.two,aid:S.aid,hinted:S.hinted,used2:S.h.map(x=>!!x.two),
        canVar:!!(S.last&&!S.ask&&!S.h[S.last.t].var),lastT:S.last?.t,undo:!!this.hist.length,peek:this.peek,varp:VARP,
        a:q.a.map((x,i)=>({p:pts(i),open:S.open.includes(i),a:all||S.open.includes(i)?x:undefined,d:S.tips.includes(i)?q.d[i]:undefined}))});
      o.traps=q.t.map((n,i)=>({p:TRAPS[i],fell:S.fell.includes(i),n:all||S.fell.includes(i)?n:undefined}));
    }
    if(role=='screen')o.used=this.used;
    return o;
  }
}
module.exports={Game,C};
