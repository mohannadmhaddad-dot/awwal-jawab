const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{WebSocketServer}=require('ws'),{Game,PICS}=require('./game');
const PUB=path.join(__dirname,'public'),TYPES={'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2'};
const files=new Map(fs.readdirSync(PUB).map(f=>['/'+f,{b:fs.readFileSync(path.join(PUB,f)),t:TYPES[path.extname(f)]+(f.endsWith('.woff2')?'':'; charset=utf-8'),font:f.endsWith('.woff2')}]));
files.set('/',files.get('/index.html'));files.set('/host',files.get('/host.html'));
const PT={'.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
for(const[u,f]of PICS)files.set(u,{b:fs.readFileSync(f),t:PT[path.extname(f)],font:true});
const server=http.createServer((q,s)=>{
  const p=q.url.split('?')[0];if(p=='/poll'&&q.method=='POST')return poll(q,s);if(p=='/healthz'){s.end('ok');return}
  const f=files.get(p);if(!f){s.writeHead(404,{'content-type':'text/plain'});s.end('Not found');return}
  s.writeHead(200,{'content-type':f.t,'cache-control':f.font?'public,max-age=2592000':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer'});s.end(f.b)});
const rooms=new Map(),MAX=2000,IDLE=3*3600e3,AB='ABCDEFGHJKMNPQRSTUVWXYZ';
const key=()=>crypto.randomBytes(9).toString('base64url');
const newRoom=used=>{let code;do code=Array.from({length:4},()=>AB[crypto.randomInt(AB.length)]).join('');while(rooms.has(code));
  const r={code,sk:key(),hk:key(),g:new Game(used),on:new Set(),seen:[],ver:1,ts:Date.now()};rooms.set(code,r);return r};
const same=(a,b)=>typeof a=='string'&&a.length==b.length&&crypto.timingSafeEqual(Buffer.from(a.padEnd(64)),Buffer.from(b.padEnd(64)));
const GRACE=2000; // the host needs a moment to tap an answer said at the last second
const tell=r=>{const host=[...r.on].some(w=>w.role=='host');
  if(!host&&!r.g.solo||!r.on.size)r.g.pause();
  clearTimeout(r.tm);if(r.g.dl)r.tm=setTimeout(()=>{r.ver++;r.g.timeout();tell(r)},Math.max(0,r.g.dl-Date.now())+GRACE);
  for(const w of r.on)tell1(w,host)};
const tell1=(w,host=[...w.room.on].some(x=>x.role=='host'))=>w.send(JSON.stringify({k:'s',ver:w.room.ver,host,s:w.room.g.view(w.role)}));
// One client, whether it came by WebSocket or by polling, has send(), role, room and n
const handle=(w,m)=>{
  if(++w.n>40||!m||typeof m!='object')return;
  if(!w.room){
    let r;
    if(m.k=='new'){if(rooms.size>=MAX)return w.send('{"k":"full"}');r=newRoom(m.used);w.role='screen'}
    else if(m.k=='join'){r=rooms.get(String(m.code));if(!r)return w.send('{"k":"gone"}');
      if(same(m.key,r.sk))w.role='screen';else if(same(m.key,r.hk)){w.role='host';r.g.solo=false;r.g.peek=false}else return w.send('{"k":"gone"}')}
    else return;
    w.room=r;r.on.add(w);r.ts=Date.now();
    if(w.role=='screen')w.send(JSON.stringify({k:'room',code:r.code,key:r.sk,hk:r.hk}));
    return tell(r)}
  if(m.k=='ping')return tell1(w);
  if(m.k=='act'){const r=w.room;r.ts=Date.now();
    // A tap that is sent again after a lost connection counts once
    if(typeof m.id=='string'){const id=m.id.slice(0,24);if(r.seen.includes(id))return tell(r);r.seen.push(id);if(r.seen.length>50)r.seen.shift()}
    // A tap made on an old picture of the game (double tap, resend) is dropped
    if(w.role=='host'&&m.ver!==r.ver)return tell(r);
    r.ver++;r.g.act(w.role,m);tell(r)}};
const leave=w=>{const r=w.room;if(r&&r.on.delete(w))tell(r)};
const wss=new WebSocketServer({server,path:'/ws',maxPayload:4096});
wss.on('connection',w=>{
  w.alive=true;w.n=0;w.on('pong',()=>w.alive=true);w.on('error',()=>{});
  w.on('message',b=>{let m;try{m=JSON.parse(b)}catch{return}handle(w,m)});
  w.on('close',()=>leave(w))});
// Fallback for networks that block WebSocket: the page asks for news every second
const polls=new Map();
const poll=(q,s)=>{let b='';q.on('data',d=>{b+=d;if(b.length>8192)q.destroy()});q.on('end',()=>{
  const out=o=>{s.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});s.end(JSON.stringify(o))};
  let d;try{d=JSON.parse(b)}catch{}if(!d||typeof d!='object')return out({lost:true});
  let w=polls.get(d.sid);
  if(!w){if(d.sid)return out({lost:true});if(polls.size>=MAX*2)return out({m:[{k:'full'}]});
    w={sid:key()+key(),n:0,first:[],state:null,send(t){const m=JSON.parse(t);if(m.k=='s')this.state=m;else this.first.push(m)}};polls.set(w.sid,w)}
  w.seen=Date.now();for(const m of Array.isArray(d.m)?d.m.slice(0,20):[])handle(w,m);
  const m=[...w.first];if(w.state)m.push(w.state);w.first=[];w.state=null;out({sid:w.sid,m})})};
setInterval(()=>{for(const[k,w]of polls){w.n=0;if(Date.now()-w.seen>15000){polls.delete(k);leave(w)}}},1000);
setInterval(()=>{for(const w of wss.clients)w.n=0},1000);
setInterval(()=>{for(const w of wss.clients){if(!w.alive){w.terminate();continue}w.alive=false;w.ping()}
  for(const[c,r]of rooms)if(!r.on.size&&Date.now()-r.ts>IDLE)rooms.delete(c)},25000);
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('listening',server.address().port));
