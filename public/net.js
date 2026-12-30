// Live link to the server. Uses WebSocket, and falls back to polling where a network blocks it.
const app=document.getElementById('app');
function connect(hello,on){let ws,sid='',out=[],timer,busy=false,wait=500,dead=false,polling=false,worked=false;
  const bar=t=>document.getElementById('net').innerHTML=t?`<div class="off" role="status">${t}</div>`:'',lost='انقطع الاتصال، نحاول مرة ثانية…';
  const pump=async()=>{if(dead||busy)return;busy=true;clearTimeout(timer);let next=document.hidden?4000:1000;const sent=out;out=[];
    try{const r=await fetch('/poll',{method:'POST',body:JSON.stringify({sid,m:sent})}),d=await r.json();
      if(d.lost){sid='';out=[hello()];next=0}else{sid=d.sid||'';bar('');for(const m of d.m||[])on(m)}}
    catch{out=[...sent,...out];bar(lost);next=2000}
    busy=false;if(!dead)timer=setTimeout(pump,out.length?0:next)};
  const goPoll=()=>{if(polling)return;polling=true;out=[hello()];pump()};
  const open=()=>{if(dead||polling)return;let s;try{s=ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/ws')}catch{return goPoll()}
    const slow=setTimeout(()=>{if(!worked&&s.readyState!=1){s.onclose=null;s.close();goPoll()}},4000);
    s.onopen=()=>{s.send(JSON.stringify(hello()))};
    s.onmessage=e=>{worked=true;wait=500;bar('');on(JSON.parse(e.data))};
    s.onclose=()=>{clearTimeout(slow);if(dead)return;if(!worked)return goPoll();bar(lost);setTimeout(open,wait);wait=Math.min(wait*2,8000)}};
  const send=m=>{if(polling){out.push(m);if(!busy)pump()}else if(ws&&ws.readyState==1)ws.send(JSON.stringify(m))};
  open();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&polling)pump()});
  return{act:(a,x={})=>send({k:'act',a,...x}),hello:()=>send(hello()),stop:()=>{dead=true;clearTimeout(timer);if(ws){ws.onclose=null;ws.close()}}}}
