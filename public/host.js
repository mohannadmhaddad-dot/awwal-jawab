const[code,key]=location.hash.slice(1).split('.');
const btn=(a,n,cl='',dis)=>`<button data-a="${a}" class="${cl}" ${dis?'disabled':''}>${n}</button>`;
const gone=t=>app.innerHTML=`<div class="mids"><h1>شاشة المقدّم</h1><p>${t}</p></div>`;
let lastV='',ver=0,tapped=0;
function draw(s){
  setClock(s.clock);app.style.cssText=teamVars(s);
  const nm=i=>esc(s.t[i]);
  let h=`<div class="hsc">${[0,1].map(i=>`<b class="t${i}">${nm(i)}: ${num(s.sc[i])}</b>`).join('')}</div>`;
  if(s.v=='board')h+=`<h2>${nm(s.turn)} يختارون فئة</h2><div class="hl">${s.g.map((z,i)=>z.done?'':`<button data-a="pick" data-i="${i}"><span class="ci">${icon(z.n)}${esc(z.n)}</span></button>`).join('')}</div>`;
  else if(s.v=='q'&&s.offer){const f=s.offer,o=esc(s.t[1-f.t]);h+=`${f.kind&&s.clock?`<div class="hclk"><span id="clk" class="clk" role="timer"></span><button data-a="clock" class="${s.clock.run?'':'go'}">${s.clock.run?'وقّف الوقت':'شغّل الوقت'}</button></div>`:''}<h2>${nm(f.t)}: لهم عرض</h2>${f.kind?`<p>${offerText(f.kind,f.pts,o)}</p><h2>${esc(f.q)}</h2><p class="of-ans">${esc(f.a)}</p>`:`<p>جاوبوا 3 ورا بعض. اضغط العرض اللي بدهم ياه.</p><div class="hl">${Object.keys(OFFER).map(k=>`<button data-a="offer" data-i="${k}" ${k=='skip'&&!f.skip?'disabled':''}><span><b>${OFFER[k][0]}</b><br>${OFFER[k][1]}. ${offerText(k,f.pts,o)}</span></button>`).join('')}</div>`}
<div class="row dock">${f.kind?btn('bok','جواب صح','go')+btn('bno','جواب غلط'):btn('nooffer','ما بدهم العرض')}${btn('undo','تراجع','',!s.undo)}</div>`}
  else if(s.v=='q')h+=`${s.clock?`<div class="hclk"><span id="clk" class="clk" role="timer"></span><button data-a="clock" class="${s.clock.run?'':'go'}">${s.clock.run?'وقّف الوقت':'شغّل الوقت'}</button></div>`:''}<p class="cat" style="justify-content:start">${icon(s.cat)}${esc(s.cat)}</p><h2>${esc(s.q)}</h2><p>${s.done?s.shown?'انتهى السؤال':'الفريقين ما عاد عندهم أجوبة. اكشف الباقي إذا طلبوا.':s.ask?`${nm(s.lastT)} يعترضون`:`دور ${nm(s.cur)}. ${s.kind?'اضغط البطاقة إذا حزروها صح.':'اضغط الجواب إذا قالوه.'}`}</p>
${s.kind?`<div class="hl hc">${s.cards.map((x,i)=>`<button data-a="card" data-i="${i}" class="${x.up?'on':x.trap?'tr':''}" ${x.up||s.done||s.ask?'disabled':''}><i>${i+1}</i>${x.k[0]=='/'?`<img src="${x.k}" alt="صورة ${i+1}">`:`<span class="ck">${esc(x.k)}</span>`}<span class="an">${esc(x.a)}</span><b>${num(x.p)}</b></button>`).join('')}</div>`:`<div class="hl">${s.a.map((x,i)=>`<button data-a="ok" data-i="${i}" class="${x.open?'on':''}" ${x.open||s.done||s.ask?'disabled':''}>${esc(x.a)}<b>${x.p}</b></button>`).join('')}</div>
<h3>الفخاخ: اضغط على اللي وقعوا فيه</h3><div class="hl trapl">${s.traps.map((x,i)=>`<button data-a="trap" data-i="${i}" ${x.fell||s.done||s.ask?'disabled':''}>${esc(x.n)}<b>${num(-x.p)}</b></button>`).join('')}</div>`}
<div class="row dock">${s.ask?btn('vok',`الاعتراض مقبول (+${s.varp})`,'go')+btn('vno','الاعتراض مرفوض'):s.done?(s.shown?btn('next',s.r>=s.n?'النتيجة':'الفئة الجاية','go'):btn('show','اكشف باقي الأجوبة','go')):btn('x',s.kind?'جواب غلط':'مو بالقائمة','go')+btn('give','ما عندهم أجوبة')+btn('hint','تلميح','',s.hinted[s.cur]||s.aid)+btn('two','جوابين','',s.used2[s.cur]||s.aid)}${s.canSwap?btn('swap','غيّر السؤال'):''}${s.canVar?btn('var','اعتراض VAR'):''}${btn('undo','تراجع','',!s.undo)}</div>`;
  else h+=`<h2>${s.v=='end'?'انتهت اللعبة':'متصل. بانتظار بداية اللعبة على الشاشة'}</h2>`;
  app.innerHTML=h;clockTick();const v=s.v+s.r+(s.offer?'o'+s.offer.kind:'')+s.q;if(v!=lastV){lastV=v;scrollTo(0,0)}}
if(!code||!key)gone('امسح رمز QR من شاشة اللعبة عشان تدخل.');
else{const net=connect(()=>({k:'join',code,key}),m=>{if(m.k=='gone'){net.stop();gone('هالرمز انتهى. امسح الرمز الجديد من شاشة اللعبة.')}else if(m.k=='s'){ver=m.ver;draw(m.s)}});
  app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||Date.now()-tapped<500)return;tapped=Date.now();const d=b.dataset;b.disabled=true;net.act(d.a,d.i!=null?{i:d.a=='offer'?d.i:+d.i,ver}:{ver})})}
