// ================= daily goals per tag =================
// t.gh = [[dayStart, minutes], ...]: each change is dated, so past days keep the goal they had at the time.
const goalOn=(t,day)=>{let g=0;(t.gh||[]).forEach(([d,m])=>{if(d<=day)g=m});return g};
const goalNow=t=>goalOn(t,sod(Date.now()));
const goalTags=()=>S.tags.filter(t=>goalNow(t)>0);
function setTagGoal(t,m){const d=sod(Date.now());m=Math.min(600,Math.max(0,m));t.gh=(t.gh||[]).filter(e=>e[0]<d);if(m!==goalOn(t,d))t.gh.push([d,m]);t.at=Date.now();save()}
const todayMin=n=>dayTotals(n)[sod(Date.now())]||0;
const goalText=(v,g)=>v>=g?`${dur(v)} done`:`${dur(Math.floor(v))} of ${dur(g)}`;
function renderTagGoals(){const el=$('#tagGoals');const gs=goalTags();el.style.display=gs.length?'':'none';
  el.innerHTML=gs.map(t=>{const g=goalNow(t),v=todayMin(t.n),ok=v>=g;return `<button class="tg ${hasTag(S,t.n)?'on':''} ${ok?'ok':''}" data-tg="${esc(t.n)}" aria-label="${esc(t.n)}: ${goalText(v,g)}"><span class="tgT"><b>${esc(t.n)}</b><small>${ok?'✓ ':''}${goalText(v,g)}</small></span><span class="tgB"><i style="width:${Math.min(100,v/g*100)}%;background:${tcol(t)}"></i></span></button>`}).join('')}
$('#tagGoals').addEventListener('click',e=>{const b=e.target.closest('[data-tg]');if(!b)return;S.tag=b.dataset.tg;S.tag2='';save();buzz(6);renderTagPill();renderTagGoals();renderBanner()});
function tagGoalRows(){return S.tags.map((t,i)=>{const g=goalNow(t),v=todayMin(t.n);return `<div class="gRow"><i class="gDot" style="background:${tcol(t)}"></i><span class="gName"><b>${esc(t.n)}</b><small>${g?goalText(v,g)+' today':'No goal'}</small></span><span class="stepper"><button data-tgs="-15" data-i="${i}" aria-label="Lower ${esc(t.n)} goal" ${g?'':'disabled'}>−</button><b>${g?dur(g):'Off'}</b><button data-tgs="15" data-i="${i}" aria-label="Raise ${esc(t.n)} goal">+</button></span></div>`}).join('')}
function renderGoalStats(){const el=$('#goalStats'),today=sod(Date.now()),days=[];for(let i=6;i>=0;i--)days.push(addDays(today,-i));const gs=S.tags.filter(t=>days.some(d=>goalOn(t,d)>0));
  el.innerHTML=!gs.length?`<div class="empty" style="padding:8px 0">Set a daily goal for a tag to track it here.</div>`:`<div class="gsRow gsH"><span></span>${days.map(d=>`<span>${fmtD(d,{weekday:'narrow'})}</span>`).join('')}</div>`+gs.map(t=>{const m=dayTotals(t.n),hit=days.filter(d=>goalOn(t,d)>0&&(m[d]||0)>=goalOn(t,d)).length,n=days.filter(d=>goalOn(t,d)>0).length;
    return `<div class="gsRow"><span class="gName"><b>${esc(t.n)}</b><small>${hit} of ${n} day${n===1?'':'s'}</small></span>${days.map(d=>{const g=goalOn(t,d),v=m[d]||0,f=g?Math.min(1,v/g):0,c=tcol(t);return `<span class="gsD ${g?f>=1?'full':'':'none'}" style="--c:${c};--p:${Math.round(f*100)}%" role="img" aria-label="${fmtD(d,{weekday:'long'})}: ${g?`${dur(v)} of ${dur(g)}`:'no goal'}">${f>=1?'✓':''}</span>`}).join('')}</div>`}).join('')}
$('#goalEdit').onclick=()=>{buzz(6);goalSheet()};
