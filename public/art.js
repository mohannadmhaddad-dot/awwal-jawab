// Shared drawing and helpers
const cup=bad=>`<svg viewBox="0 0 60 60" aria-hidden="true"><g ${bad?'transform="rotate(105 30 32)" opacity=".75"':''}><path d="M12 16h36c0 18-6 30-18 30S12 34 12 16z" fill="#fff"/><path d="M36 16h12c0 18-6 30-18 30 6-6 7-18 6-30z" fill="#e6c9c9"/><path d="M13 24h34l-1 5H14z" fill="#a3152b"/><ellipse cx="30" cy="16" rx="18" ry="4.5" fill="${bad?'#6d0b1c':'#7a4a1c'}"/></g>${bad?'<path d="M16 16 44 44M44 16 16 44" stroke="#ffb52e" stroke-width="7" stroke-linecap="round"/>':''}</svg>`;
const pic=`<svg viewBox="0 0 400 380" role="img" aria-label="دلة قهوة وفناجين"><circle cx="205" cy="180" r="165" fill="#6d0b1c"/><ellipse cx="200" cy="338" rx="175" ry="26" fill="#1d1012"/><ellipse cx="200" cy="330" rx="175" ry="26" fill="#fff"/><ellipse cx="200" cy="328" rx="150" ry="18" fill="#ffd9d6"/>
<path d="M262 150c70-18 82 30 66 74-10 28-34 48-58 56l-4-20c40-24 52-94 6-88z" fill="#c97f0c"/>
<path d="M172 128C130 122 92 104 58 116c26 6 44 26 64 58 10 16 24 28 44 30z" fill="#ffb52e"/><path d="M58 116c30 2 60 20 108 30l-2 14C120 150 90 126 58 116z" fill="#ffd98a"/>
<path d="M166 122h84c-4 40 6 56 26 90 22 38 14 84-12 112H152c-26-28-34-74-12-112 20-34 30-50 26-90z" fill="#ffb52e"/><path d="M222 122h28c-4 40 6 56 26 90 22 38 14 84-12 112h-44c30-50 22-120 2-202z" fill="#dd9114"/><path d="M178 134c4 40-8 60-22 86-14 28-12 56-4 76-22-60 18-90 14-162z" fill="#fff0cc"/>
<path d="M137 218h142l8 26H129z" fill="#a3152b"/><path d="m133 244 13-24 13 24 13-24 13 24 13-24 13 24 13-24 13 24 13-24 13 24 13-24 13 24z" fill="#fff"/>
<path d="M156 124c4-40 34-52 52-66 18 14 48 26 52 66z" fill="#ffb52e"/><path d="M208 58c18 14 48 26 52 66h-34c2-26-4-46-18-66z" fill="#dd9114"/><path d="M203 62l5-48 5 48z" fill="#ffb52e"/><circle cx="208" cy="40" r="9" fill="#ffd98a"/><rect x="150" y="118" width="116" height="12" rx="6" fill="#ffd98a"/>
${[[42,268],[296,272]].map(([x,y])=>`<svg x="${x}" y="${y}" width="72" height="72" viewBox="0 0 60 60">${cup(0).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg>`).join('')}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt()+';');
const num=x=>`<bdi dir="ltr">${+x||0}</bdi>`;
const COLORS=[['#1f63c9','الأزرق'],['#187a45','الأخضر'],['#b84f00','البرتقالي'],['#6f3bb8','البنفسجي'],['#c22d72','الوردي'],['#0d7480','الفيروزي'],['#6b4a2f','البني'],['#1d1012','الأسود']];
const teamVars=s=>s.col?`--t0:${COLORS[s.col[0]][0]};--t1:${COLORS[s.col[1]][0]}`:'';
// Turn clock: the server sends the time left, the page counts down by itself
let clk=null;const setClock=c=>clk=c&&{run:c.run,ms:c.ms,at:performance.now()};
const clockSec=()=>clk?Math.max(0,Math.ceil((clk.ms-(clk.run?performance.now()-clk.at:0))/1000)):null;
const clockTick=()=>{const e=document.getElementById('clk');if(!e||!clk)return;const n=clockSec();if(e.textContent!=n)e.textContent=n;e.className='clk'+(clk.run?n<=5?' low':'':' off2')};
setInterval(clockTick,200);
