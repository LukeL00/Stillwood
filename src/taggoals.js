// ================= daily and weekly goals per tag =================
// t.gh = [[dayStart, minutes], ...]: each change is dated, so past days keep the goal they had at the time.
const goalOn=(t,day)=>{let g=0;(t.gh||[]).forEach(([d,m])=>{if(d<=day)g=m});return g};
const goalNow=t=>goalOn(t,sod(Date.now()));
const goalTags=()=>S.tags.filter(t=>goalNow(t)>0);
function setTagGoal(t,m){const d=sod(Date.now());m=Math.min(600,Math.max(0,m));t.gh=(t.gh||[]).filter(e=>e[0]<d);if(m!==goalOn(t,d))t.gh.push([d,m]);t.at=Date.now();save()}
// Weekly goals (Monday to Sunday) work the same way: t.wh = [[weekStart, minutes], ...]
const wGoalOn=(t,ws)=>{let g=0;(t.wh||[]).forEach(([d,m])=>{if(d<=ws)g=m});return g};
const wGoalNow=t=>wGoalOn(t,sow(Date.now()));
const wGoalTags=()=>S.tags.filter(t=>wGoalNow(t)>0);
function setWeekGoal(t,m){const w=sow(Date.now());m=Math.min(4800,Math.max(0,m));t.wh=(t.wh||[]).filter(e=>e[0]<w);if(m!==wGoalOn(t,w))t.wh.push([w,m]);t.at=Date.now();save()}
const weekSum=(m,ws)=>{let v=0;for(let i=0;i<7;i++)v+=m[addDays(ws,i)]||0;return v};
const weekMin=n=>weekSum(dayTotals(n),sow(Date.now()));
let gPer='day';
const todayMin=n=>dayTotals(n)[sod(Date.now())]||0;
const goalText=(v,g)=>v>=g?`${dur(v)} done`:`${dur(Math.floor(v))} of ${dur(g)}`;
function renderTagGoals(){const el=$('#tagGoals');const gs=S.tags.flatMap(t=>[...(goalNow(t)?[[t,0]]:[]),...(wGoalNow(t)?[[t,1]]:[])]);el.style.display=gs.length?'':'none';
  el.innerHTML=gs.map(([t,wk])=>{const g=wk?wGoalNow(t):goalNow(t),v=wk?weekMin(t.n):todayMin(t.n),ok=v>=g;return `<button class="tg ${wk?'wk':''} ${hasTag(S,t.n)?'on':''} ${ok?'ok':''}" data-tg="${esc(t.n)}" aria-label="${esc(t.n)}: ${goalText(v,g)} ${wk?'this week':'today'}"><span class="tgT"><b>${esc(t.n)}</b><small>${ok?'✓ ':''}${goalText(v,g)}${wk?'<em>week</em>':''}</small></span><span class="tgB"><i style="width:${Math.min(100,v/g*100)}%;background:${tcol(t)}"></i></span></button>`}).join('')}
$('#tagGoals').addEventListener('click',e=>{const b=e.target.closest('[data-tg]');if(!b)return;S.tag=b.dataset.tg;S.tag2='';save();buzz(6);renderTagPill();renderTagGoals();renderBanner()});
function tagGoalRows(){const wk=gPer==='week',st=wk?30:15;return `<div class="seg" style="margin:10px 0 4px"><button data-per="day" class="${wk?'':'on'}">Daily</button><button data-per="week" class="${wk?'on':''}">Weekly</button></div>`+S.tags.map((t,i)=>{const g=wk?wGoalNow(t):goalNow(t),v=wk?weekMin(t.n):todayMin(t.n);return `<div class="gRow"><i class="gDot" style="background:${tcol(t)}"></i><span class="gName"><b>${esc(t.n)}</b><small>${g?goalText(v,g)+(wk?' this week':' today'):wk?'No weekly goal':'No daily goal'}</small></span><span class="stepper"><button data-tgs="${-st}" data-i="${i}" aria-label="Lower ${esc(t.n)} goal" ${g?'':'disabled'}>−</button><b>${g?dur(g):'Off'}</b><button data-tgs="${st}" data-i="${i}" aria-label="Raise ${esc(t.n)} goal">+</button></span></div>`}).join('')}
const gsCell=(t,g,v,l)=>{const f=g?Math.min(1,v/g):0;return `<span class="gsD ${g?f>=1?'full':'':'none'}" style="--c:${tcol(t)};--p:${Math.round(f*100)}%" role="img" aria-label="${l}: ${g?`${dur(v)} of ${dur(g)}`:'no goal'}">${f>=1?'✓':''}</span>`};
function renderGoalStats(){const el=$('#goalStats'),today=sod(Date.now()),days=[];for(let i=6;i>=0;i--)days.push(addDays(today,-i));const gs=S.tags.filter(t=>days.some(d=>goalOn(t,d)>0));
  const wks=[-4,-3,-2,-1,0].map(i=>addDays(sow(Date.now()),i*7)),ws=S.tags.filter(t=>wks.some(w=>wGoalOn(t,w)>0));
  const weekly=!ws.length?'':`<div class="gsRow gsW gsH" ${gs.length?'style="margin-top:14px"':''}><span class="gsL">Week of</span>${wks.map(w=>`<span>${fmtD(w,{day:'numeric',month:'numeric'})}</span>`).join('')}</div>`+ws.map(t=>{const m=dayTotals(t.n),on=wks.filter(w=>wGoalOn(t,w)>0),hit=on.filter(w=>weekSum(m,w)>=wGoalOn(t,w)).length;
    return `<div class="gsRow gsW"><span class="gName"><b>${esc(t.n)}</b><small>${hit} of ${on.length} week${on.length===1?'':'s'}</small></span>${wks.map(w=>gsCell(t,wGoalOn(t,w),weekSum(m,w),`Week of ${fmtD(w,{day:'numeric',month:'long'})}`)).join('')}</div>`}).join('');
  el.innerHTML=!gs.length&&!ws.length?`<div class="empty" style="padding:8px 0">Set a daily or weekly goal for a tag to track it here.</div>`:(!gs.length?'':`<div class="gsRow gsH"><span></span>${days.map(d=>`<span>${fmtD(d,{weekday:'narrow'})}</span>`).join('')}</div>`+gs.map(t=>{const m=dayTotals(t.n),hit=days.filter(d=>goalOn(t,d)>0&&(m[d]||0)>=goalOn(t,d)).length,n=days.filter(d=>goalOn(t,d)>0).length;
    return `<div class="gsRow"><span class="gName"><b>${esc(t.n)}</b><small>${hit} of ${n} day${n===1?'':'s'}</small></span>${days.map(d=>gsCell(t,goalOn(t,d),m[d]||0,fmtD(d,{weekday:'long'}))).join('')}</div>`}).join(''))+weekly}
$('#goalEdit').onclick=()=>{buzz(6);goalSheet()};
