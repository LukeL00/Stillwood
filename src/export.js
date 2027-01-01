// ================= export: sessions and time per skill, as a spreadsheet file or text =================
const EX={per:'all',what:'skills'};
const EXPER=[['week0','This week'],['week-1','Last week'],['month0','This month'],['month-1','Last month'],['year0','This year'],['year-1','Last year'],['all','All time']];
function exRange(){if(EX.per==='all')return {a:0,b:Infinity,label:'All time'};const m=EX.per.match(/^([a-z]+)(-?\d)$/),r=range(m[1],+m[2]);return {...r,label:EXPER.find(p=>p[0]===EX.per)[1]+(m[1]==='week'?'':` (${r.label})`)}}
function exData(){const r=exRange(),all=S.sessions.filter(s=>inR(s,r)).sort((a,b)=>a.start-b.start),ok=all.filter(s=>s.status==='done'),k={};
  ok.forEach(s=>Object.entries(tagMs(partsOf(s))).forEach(([n,ms])=>{const x=k[n]||(k[n]={n,ms:0,c:0,days:new Set(),max:0});x.ms+=ms;x.c++;x.days.add(sod(s.start));x.max=Math.max(x.max,ms)}));
  return {r,all,ok,skills:Object.values(k).sort((a,b)=>b.ms-a.ms),total:ok.reduce((a,s)=>a+s.focusMs,0),days:new Set(ok.map(s=>sod(s.start))).size,both:ok.some(s=>partsOf(s).some(p=>p.tag2&&p.tag2!==p.tag))}}
// Quotes every text cell, and defuses tag names a spreadsheet would run as a formula
const exCell=v=>typeof v==='number'?String(v):`"${String(v).replace(/^([=+\-@\t\r])/,"'$1").replace(/"/g,'""')}"`;
const exCsv=rows=>'\ufeff'+rows.map(r=>r.map(exCell).join(',')).join('\r\n')+'\r\n';
const exDay=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const exMin=ms=>Math.round(ms/6000)/10,exHr=ms=>Math.round(ms/36000)/100;
function exFile(){const d=exData(),tag=EX.per==='all'?'all-time':exDay(d.r.a)+'-to-'+exDay(Math.min(d.r.b-1,Date.now()));
  if(EX.what==='skills')return {name:`stillwood-skills-${tag}.csv`,text:exCsv([['Skill','Hours','Minutes','Sessions','Days','Longest session (minutes)'],...d.skills.map(x=>[x.n,exHr(x.ms),exMin(x.ms),x.c,x.days.size,exMin(x.max)]),['All focus time (each session counted once)',exHr(d.total),exMin(d.total),d.ok.length,d.days,exMin(Math.max(0,...d.ok.map(s=>s.focusMs)))]])};
  return {name:`stillwood-sessions-${tag}.csv`,text:exCsv([['Date','Day','Start','End','Minutes focused','Skill','Second skill','Result','Tree'],...d.all.flatMap(s=>partsOf(s).map(p=>[exDay(p.start),fmtD(p.start,{weekday:'long'}),fmtT(p.start),fmtT(p.end),exMin(p.focusMs),p.tag,p.tag2&&p.tag2!==p.tag?p.tag2:'',s.status==='done'?'Grown':'Withered',(SP[s.sp]||SP.oak).name]))])}}
function exText(){const d=exData();return `Stillwood: ${d.r.label}\n${durMs(d.total)} of focus in ${d.ok.length} session${d.ok.length===1?'':'s'} over ${d.days} day${d.days===1?'':'s'}\n\n${d.skills.map(x=>`${x.n}: ${durMs(x.ms)} (${x.c} session${x.c===1?'':'s'})`).join('\n')}${d.both?'\n\nTime on two skills at once counts in full for both, so these can add up to more than the total.':''}`}
function exportSheet(){const canShare=()=>{try{return !!(navigator.canShare&&navigator.canShare({files:[new File(['a'],'a.csv',{type:'text/csv'})]}))}catch(e){return false}};
  const draw=el=>{const d=exData();el.querySelectorAll('[data-ex]').forEach(b=>b.classList.toggle('on',b.dataset.ex===EX.what));
    el.querySelector('#exPrev').innerHTML=!d.all.length?'<div class="empty">Nothing logged in this period.</div>':`<div class="exTot"><b>${durMs(d.total)}</b><span>${d.ok.length} session${d.ok.length===1?'':'s'} · ${d.days} day${d.days===1?'':'s'}</span></div>`+d.skills.map(x=>`<div class="hbar"><span class="lab">${esc(x.n)}</span><div class="tr"><div style="width:${d.skills[0].ms?x.ms/d.skills[0].ms*100:0}%;background:${tagColor(x.n)}"></div></div><span class="v">${durMs(x.ms)}</span></div>`).join('')+(d.both?'<p class="hint">Two skills at once count in full for both</p>':'');
    el.querySelector('#exHint').textContent=EX.what==='skills'?'One row for each skill: hours, sessions, days and longest session.':'One row for each session: date, times, minutes, skill and result.';
    el.querySelectorAll('#exSave,#exShare,#exCopy').forEach(b=>b.disabled=!d.all.length)};
  openSheet(`<h3>Export</h3><label class="fl" style="margin-top:4px">Period<select class="field" id="exPer">${EXPER.map(([v,l])=>`<option value="${v}" ${v===EX.per?'selected':''}>${l}</option>`).join('')}</select></label>
   <div class="card" id="exPrev" style="margin:12px 0"></div><div class="seg"><button data-ex="skills">Time per skill</button><button data-ex="sessions">Every session</button></div><p class="muted small" id="exHint"></p>
   <div class="btns" style="margin-top:12px">${canShare()?'<button class="b2" id="exShare">Share</button>':''}<button class="b1" id="exSave">Save spreadsheet</button></div><button class="delLink" id="exCopy" style="color:var(--brand)">Copy summary as text</button>`,el=>{draw(el);
   el.querySelector('#exPer').onchange=e=>{EX.per=e.target.value;draw(el)};
   el.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{EX.what=b.dataset.ex;buzz(5);draw(el)});
   el.querySelector('#exSave').onclick=()=>{const f=exFile(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([f.text],{type:'text/csv;charset=utf-8'}));a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Saved to your downloads')};
   const sh=el.querySelector('#exShare');if(sh)sh.onclick=async()=>{const f=exFile();try{await navigator.share({files:[new File([f.text],f.name,{type:'text/csv'})],title:'Stillwood export'})}catch(e){if(e.name!=='AbortError')toast('Couldn’t share here. Try Save spreadsheet')}};
   el.querySelector('#exCopy').onclick=async()=>{try{await navigator.clipboard.writeText(exText());toast('Summary copied')}catch(e){toast('Couldn’t copy on this device')}}})}
$('#exportBtn').onclick=()=>{buzz(6);exportSheet()};
$('#setList').addEventListener('click',e=>{if(e.target.closest('#exRow'))exportSheet()});
