const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{WebSocketServer}=require('ws'),{Game}=require('./game');
const PUB=path.join(__dirname,'public'),TYPES={'.html':'text/html','.css':'text/css','.js':'text/javascript'};
const files=new Map(fs.readdirSync(PUB).map(f=>['/'+f,{b:fs.readFileSync(path.join(PUB,f)),t:TYPES[path.extname(f)]+'; charset=utf-8'}]));
files.set('/',files.get('/index.html'));files.set('/host',files.get('/host.html'));
const server=http.createServer((q,s)=>{
  const p=q.url.split('?')[0];if(p=='/healthz'){s.end('ok');return}
  const f=files.get(p);if(!f){s.writeHead(404,{'content-type':'text/plain'});s.end('Not found');return}
  s.writeHead(200,{'content-type':f.t,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer'});s.end(f.b)});
const rooms=new Map(),MAX=2000,IDLE=3*3600e3,AB='ABCDEFGHJKMNPQRSTUVWXYZ';
const key=()=>crypto.randomBytes(9).toString('base64url');
const newRoom=used=>{let code;do code=Array.from({length:4},()=>AB[crypto.randomInt(AB.length)]).join('');while(rooms.has(code));
  const r={code,sk:key(),hk:key(),g:new Game(used),on:new Set(),ts:Date.now()};rooms.set(code,r);return r};
const same=(a,b)=>typeof a=='string'&&a.length==b.length&&crypto.timingSafeEqual(Buffer.from(a.padEnd(64)),Buffer.from(b.padEnd(64)));
const tell=r=>{const host=[...r.on].some(w=>w.role=='host');
  for(const w of r.on)w.send(JSON.stringify({k:'s',host,s:r.g.view(w.role)}))};
const wss=new WebSocketServer({server,path:'/ws',maxPayload:4096});
wss.on('connection',w=>{
  w.alive=true;w.n=0;w.on('pong',()=>w.alive=true);w.on('error',()=>{});
  w.on('message',b=>{
    if(++w.n>40)return;let m;try{m=JSON.parse(b)}catch{return}if(!m||typeof m!='object')return;
    if(!w.room){
      let r;
      if(m.k=='new'){if(rooms.size>=MAX)return w.send('{"k":"full"}');r=newRoom(m.used);w.role='screen'}
      else if(m.k=='join'){r=rooms.get(String(m.code));if(!r)return w.send('{"k":"gone"}');
        if(same(m.key,r.sk))w.role='screen';else if(same(m.key,r.hk)){w.role='host';r.g.solo=false;r.g.peek=false}else return w.send('{"k":"gone"}')}
      else return;
      w.room=r;r.on.add(w);r.ts=Date.now();
      if(w.role=='screen')w.send(JSON.stringify({k:'room',code:r.code,key:r.sk,hk:r.hk}));
      return tell(r)}
    if(m.k=='act'){w.room.ts=Date.now();w.room.g.act(w.role,m);tell(w.room)}});
  w.on('close',()=>{const r=w.room;if(r){r.on.delete(w);tell(r)}})});
setInterval(()=>{for(const w of wss.clients)w.n=0},1000);
setInterval(()=>{for(const w of wss.clients){if(!w.alive){w.terminate();continue}w.alive=false;w.ping()}
  for(const[c,r]of rooms)if(!r.on.size&&Date.now()-r.ts>IDLE)rooms.delete(c)},25000);
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('listening',server.address().port));
