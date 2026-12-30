// WebSocket that reconnects by itself
const app=document.getElementById('app');
function connect(hello,on){let ws,wait=500,dead=false;
  const bar=t=>document.getElementById('net').innerHTML=t?`<div class="off" role="status">${t}</div>`:'';
  const open=()=>{if(dead)return;ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/ws');
    ws.onopen=()=>{wait=500;bar('');ws.send(JSON.stringify(hello()))};
    ws.onmessage=e=>on(JSON.parse(e.data));
    ws.onclose=()=>{if(dead)return;bar('انقطع الاتصال، نحاول مرة ثانية…');setTimeout(open,wait);wait=Math.min(wait*2,8000)}};
  open();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ws.readyState>1){wait=500}});
  return{act:(a,x={})=>ws.readyState==1&&ws.send(JSON.stringify({k:'act',a,...x})),hello:()=>ws.readyState==1&&ws.send(JSON.stringify(hello())),stop:()=>{dead=true;ws.close()}}}
