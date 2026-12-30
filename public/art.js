// Shared drawing and helpers
const buzzer=`<svg viewBox="-116 -60 232 146" aria-hidden="true"><ellipse cy="50" rx="114" ry="34" fill="#000" opacity=".28"/><path d="M-100 8v26c0 22 45 40 100 40s100-18 100-40V8z" fill="#c9ced6"/><path d="M20 73c46-3 80-19 80-39V8H20z" fill="#9aa2ae"/><ellipse cy="8" rx="100" ry="40" fill="#eef1f5"/><path d="M-74-6v12c0 16 33 29 74 29s74-13 74-29V-6z" fill="#c79a00"/><ellipse cy="-8" rx="74" ry="46" fill="#ffc800"/><path d="M-52-24c8-14 30-22 54-22-16 6-34 14-44 28-6 6-14 2-10-6z" fill="#fff0a8"/></svg>`;
const bomb=`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M60 30c4-14 14-20 24-14" fill="none" stroke="#c9b48a" stroke-width="6" stroke-linecap="round"/><path d="m86 2 3 9 9-2-5 8 7 6-9 1 1 9-7-6-7 6 1-9-9-2 8-5-4-8 8 3z" fill="#ffc800"/><path d="m50 24 14 8-7 12-14-8z" fill="#8c8579"/><circle cx="42" cy="62" r="33" fill="#d93a17"/><path d="M42 29a33 33 0 0 1 0 66 40 40 0 0 0 0-66z" fill="#a82409"/><path d="M20 56c2-9 8-14 15-15" fill="none" stroke="#ff9c80" stroke-width="6" stroke-linecap="round"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt()+';');
const num=x=>`<bdi dir="ltr">${+x||0}</bdi>`;
const COLORS=[['#007f8c','الفيروزي'],['#d93a17','الأحمر'],['#1f63c9','الأزرق'],['#187a45','الأخضر'],['#6f3bb8','البنفسجي'],['#c22d72','الوردي'],['#7a5230','البني'],['#3b4763','الكحلي']];
const teamVars=s=>s.col?`--t0:${COLORS[s.col[0]][0]};--t1:${COLORS[s.col[1]][0]}`:'';
// Turn clock: the server sends the time left, the page counts down by itself
let clk=null;const setClock=c=>clk=c&&{run:c.run,ms:c.ms,at:performance.now()};
const clockSec=()=>clk?Math.max(0,Math.ceil((clk.ms-(clk.run?performance.now()-clk.at:0))/1000)):null;
const clockTick=()=>{const e=document.getElementById('clk');if(!e||!clk)return;const n=clockSec();if(e.textContent!=n)e.textContent=n;e.className='clk'+(clk.run?n<=5?' low':'':' off2')};
setInterval(clockTick,200);

// The offer after three correct answers in a row. A wrong answer costs nothing.
const OFFER={dbl:['دبل نقاط','سؤال متوسط'],take:['خصم من الفريق الثاني','سؤال صعب'],skip:['خسّروهم دورهم','سؤال صعب']};
const offerText=(k,p,o)=>k=='dbl'?`إذا صح: +${p.dbl} (دبل)`:k=='take'?`إذا صح: +${p.take} لكم، و${num(-p.take)} على ${o}`:`إذا صح: +${p.skip}، والدور يرجع لكم`;
