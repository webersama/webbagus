const $=id=>document.getElementById(id),fmt=n=>'Rp'+Math.round(Number(n)||0).toLocaleString('id-ID');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let tx=load('vault_tx',[]),
    goals=load('vault_goals',[{name:'Tabungan mingguan',target:7800000,current:0}]),
    diary=load('vault_diary',[]),
    cfg=load('vault_cfg',{balance:329000,food:150000,drink:20000,saving:150000}),
    profile=load('vault_profile',{name:'Bagus',initial:'B',weekly:500000,weeklySource:'Uang mingguan Mama'}),
    range=load('vault_range',30);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>go(b.dataset.page));
document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>go(b.dataset.goto));
function go(id){document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));window.scrollTo({top:0,behavior:'smooth'});}

document.querySelectorAll('#rangeBar button').forEach(b=>b.onclick=()=>{
  range=Number(b.dataset.range);save('vault_range',range);
  document.querySelectorAll('#rangeBar button').forEach(x=>x.classList.toggle('active',x===b));
  render();
});

const cutoff=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(range-1));return d};
const inRange=arr=>arr.filter(t=>new Date(t.date)>=cutoff());
const isExp=t=>t.type==='expense';
const sum=a=>a.reduce((s,t)=>s+(Number(t.amount)||0),0);

function buckets(){
  const now=new Date();now.setHours(23,59,59,999);
  const start=cutoff();
  let n,labelFn;
  if(range<=7){n=range;labelFn=i=>{const d=new Date(start);d.setDate(d.getDate()+i);return d.toLocaleDateString('id-ID',{weekday:'short'});};}
  else if(range<=90){n=Math.ceil(range/7);labelFn=i=>'W'+(i+1);}
  else {n=12;labelFn=i=>{const d=new Date(start);d.setMonth(d.getMonth()+i);return d.toLocaleDateString('id-ID',{month:'short'});};}
  const arr=Array.from({length:n},(_,i)=>({income:0,expense:0,label:labelFn(i)}));
  const span=(now-start)/n;
  inRange(tx).forEach(t=>{
    const idx=Math.min(n-1,Math.max(0,Math.floor((new Date(t.date)-start)/span)));
    if(isExp(t))arr[idx].expense+=Number(t.amount)||0;else arr[idx].income+=Number(t.amount)||0;
  });
  return arr;
}

function drawChart(){
  const data=buckets(),max=Math.max(1,...data.map(d=>Math.max(d.income,d.expense)));
  const W=600,H=160,pad=6;
  const x=i=>data.length===1?W/2:(i/(data.length-1))*(W-2*pad)+pad;
  const y=v=>H-10-((v/max)*(H-25));
  const pathOf=key=>data.map((d,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(d[key]).toFixed(1)).join(' ');
  const areaOf=key=>pathOf(key)+` L ${x(data.length-1)} ${H-10} L ${x(0)} ${H-10} Z`;
  let grid='';for(let i=1;i<=3;i++){const gy=(H-10)-((H-25)*i/3);grid+=`<line x1="0" x2="600" y1="${gy}" y2="${gy}" stroke="#28293d" stroke-width="1"/>`;}
  $('cashChart').innerHTML=`
    <defs><linearGradient id="areaG" x1="0" x2="0" y
