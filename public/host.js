const[code,key]=location.hash.slice(1).split('.');
const btn=(a,n,cl='',dis)=>`<button data-a="${a}" class="${cl}" ${dis?'disabled':''}>${n}</button>`;
const gone=t=>app.innerHTML=`<div class="mids"><h1>شاشة المقدّم</h1><p>${t}</p></div>`;
let lastV='',ver=0,tapped=0;
function draw(s){
  setClock(s.clock);app.style.cssText=teamVars(s);const dot=i=>`<i class="dot" style="background:var(--t${i})"></i>`;
  const nm=i=>esc(s.t[i]);
  let h=`<h1 style="font-size:34px">شاشة المقدّم</h1><p><b>${dot(0)}${nm(0)}: ${num(s.sc[0])}</b>، <b>${dot(1)}${nm(1)}: ${num(s.sc[1])}</b></p>`;
  if(s.v=='board')h+=`<h2>${nm(s.turn)} يختارون فئة</h2><div class="hl">${s.g.map((z,i)=>z.done?'':`<button data-a="pick" data-i="${i}">${esc(z.n)}</button>`).join('')}</div>`;
  else if(s.v=='q')h+=`${s.clock?`<div class="hclk"><span id="clk" class="clk" role="timer"></span><button data-a="clock" class="${s.clock.run?'':'go'}">${s.clock.run?'وقّف الوقت':'شغّل الوقت'}</button></div>`:''}<p class="cat" style="text-align:start">${esc(s.cat)}</p><h2>${esc(s.q)}</h2><p>${s.done?s.shown?'انتهى السؤال':'الفريقين ما عاد عندهم أجوبة. اكشف الباقي إذا طلبوا.':s.ask?`${nm(s.lastT)} يعترضون`:`دور ${nm(s.cur)}. اضغط الجواب إذا قالوه.`}</p>
<div class="hl">${s.a.map((x,i)=>`<button data-a="ok" data-i="${i}" class="${x.open?'on':''}" ${x.open||s.done||s.ask?'disabled':''}>${esc(x.a)}<b>${x.p}</b></button>`).join('')}</div>
<h3>الفخاخ: اضغط على اللي وقعوا فيه</h3><div class="hl trapl">${s.traps.map((x,i)=>`<button data-a="trap" data-i="${i}" ${x.fell||s.done||s.ask?'disabled':''}>${esc(x.n)}<b>${num(-x.p)}</b></button>`).join('')}</div>
<div class="row acts">${s.ask?btn('vok',`الاعتراض مقبول (+${s.varp})`,'go')+btn('vno','الاعتراض مرفوض'):s.done?(s.shown?btn('next',s.r>=s.n?'النتيجة':'الفئة الجاية','go'):btn('show','اكشف باقي الأجوبة','go')):btn('x','مو بالقائمة','go')+btn('give','ما عندهم أجوبة')+btn('hint','تلميح','',s.hinted[s.cur]||s.aid)+btn('two','جوابين','',s.used2[s.cur]||s.aid)}${s.canVar?btn('var','اعتراض VAR'):''}${btn('undo','تراجع','',!s.undo)}</div>`;
  else h+=`<h2>${s.v=='end'?'انتهت اللعبة':'متصل. بانتظار بداية اللعبة على الشاشة'}</h2>`;
  app.innerHTML=h;clockTick();const v=s.v+s.r;if(v!=lastV){lastV=v;scrollTo(0,0)}}
if(!code||!key)gone('امسح رمز QR من شاشة اللعبة عشان تدخل.');
else{const net=connect(()=>({k:'join',code,key}),m=>{if(m.k=='gone'){net.stop();gone('هالرمز انتهى. امسح الرمز الجديد من شاشة اللعبة.')}else if(m.k=='s'){ver=m.ver;draw(m.s)}});
  app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||Date.now()-tapped<500)return;tapped=Date.now();const d=b.dataset;b.disabled=true;net.act(d.a,d.i!=null?{i:+d.i,ver}:{ver})})}
