// ================= engagement: goals, streaks, rewards, achievements, levels, recap, sharing =================
const COMBO_MS=10*MIN, FREEZE_PRICE=150, FREEZE_MAX=2;
const LEVELS=[{id:'meadow',n:'Meadow',h:0},{id:'lake',n:'Lakeside',h:10},{id:'hills',n:'Rolling Hills',h:30},{id:'mountain',n:'Mountain Valley',h:75},{id:'aurora',n:'Northern Lights',h:150}];
const FLAME='<svg viewBox="0 0 24 24" class="flame" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 10.5A5 5 0 0 1 7 12.5c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9z" fill="#ff8a3d"/><path d="M12 11c.6 2 2.5 2.7 2.5 5a2.5 2.5 0 0 1-5 0c0-1.3.9-2.2 1.6-2.7 0 .9.4 1.4.9 1.4 0-1.4-.6-2.6 0-3.7z" fill="#ffd166"/></svg>';
const FREEZE_SVG='<svg viewBox="0 0 100 120" aria-hidden="true"><ellipse cx="50" cy="110" rx="22" ry="4" fill="#000" opacity=".12"/><circle cx="50" cy="68" r="34" fill="#cfeefa"/><circle cx="50" cy="68" r="27" fill="#e9f8fe"/><g stroke="#5aa9e6" stroke-width="4" stroke-linecap="round"><path d="M50 46v44M31 57l38 22M31 79l38-22"/><path d="M44 49l6 6 6-6M44 87l6-6 6 6M33 64l8 0-3 7M67 72l-8 0 3-7M33 72l8 0-3-7M67 64l-8 0 3 7" fill="none" stroke-width="3"/></g></svg>';
const cap1=s=>s[0].toUpperCase()+s.slice(1);

// ---- goal + streak ----
function goalTag(){if(S.goal.tag==null)S.goal.tag=done().some(s=>s.tag==='Study')?'Study':'all';return S.goal.tag}
function dayTotals(tag){const m={};done().flatMap(s=>tag&&tag!=='all'?tagParts(s,tag):[s]).forEach(s=>{let a=s.start;while(a<s.end){const d=sod(a),nb=Math.min(s.end,addDays(d,1));m[d]=(m[d]||0)+ovl(s,a,nb)/MIN;a=nb}});return m}
// S.goal.h = [[dayStart, minutes, tag], ...]: each change is dated, so past days keep the goal and tag they had at the time
function mainGoalOn(day){const h=S.goal.h||[];let e=h[0];h.forEach(x=>{if(x[0]<=day)e=x});return e?{min:e[1],tag:e[2]}:{min:S.goal.min,tag:goalTag()}}
function setMainGoal(min,tag){const g=S.goal,d=sod(Date.now());min=Math.min(600,Math.max(5,min));
  if(!(g.h||[]).length)g.h=[[0,g.min,goalTag()]];
  g.h=g.h.filter(e=>e[0]<d);const p=g.h[g.h.length-1];if(p[1]!==min||p[2]!==tag)g.h.push([d,min,tag]);
  g.min=min;g.tag=tag;g.at=Date.now();save()}
function goalMet(){const tot={};return d=>{const g=mainGoalOn(d),m=tot[g.tag]||(tot[g.tag]=dayTotals(g.tag));return (m[d]||0)>=g.min}}
function streakInfo(){const m=dayTotals(goalTag()),fz=new Set(S.frozen),today=sod(Date.now()),met=goalMet();
  const keys=Object.keys(dayTotals('all')).map(Number),first=keys.length?Math.min(...keys):today;let cur=0,d=today;if(met(d))cur++;d=addDays(d,-1);
  while(d>=first){if(met(d))cur++;else if(!fz.has(d))break;d=addDays(d,-1)}
  let best=0,run=0;for(let x=first;x<=today;x=addDays(x,1)){if(met(x)){run++;if(run>best)best=run}else if(!fz.has(x)&&x<today)run=0}
  return {cur,best,todayMin:m[today]||0,metToday:met(today),m}}
function settleStreak(){const today=sod(Date.now()),y=addDays(today,-1),keys=Object.keys(dayTotals('all')).map(Number);
  if(!keys.length){S.settled=y;return}const fz=new Set(S.frozen),met=goalMet();
  const alive=day=>{let x=addDays(day,-1);for(let i=0;i<400;i++){if(met(x))return true;if(!fz.has(x))return false;x=addDays(x,-1)}return false};
  let d=S.settled?addDays(S.settled,1):Math.min(...keys),used=0;
  for(;d<=y;d=addDays(d,1)){if(met(d)||fz.has(d))continue;if(S.freezes>0&&alive(d)){S.freezes--;S.frozen.push(d);fz.add(d);used++}}
  S.settled=y;save();if(used)setTimeout(()=>toast(used>1?`${used} streak freezes used. Your streak is safe`:'A streak freeze kept your streak alive'),900)}
function goalRing(frac){const r=15,C=2*Math.PI*r;return `<svg viewBox="0 0 36 36" class="gRing"><circle cx="18" cy="18" r="${r}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="5"/><circle cx="18" cy="18" r="${r}" fill="none" stroke="${frac>=1?'#ffd166':'#fff'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-Math.min(1,frac))}" transform="rotate(-90 18 18)"/>${frac>=1?'<path d="M12 18.5l4 4 8-8" stroke="#ffd166" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>':''}</svg>`}
let goalWas=null;
function renderGoalStrip(){const si=streakInfo(),g=S.goal.min,tg=goalTag(),f=si.todayMin/g;
  $('#homeHead').innerHTML=`<button class="goalBtn" id="goalBtn" aria-label="Daily goal">${goalRing(f)}<span><b>${si.metToday?'Goal reached':`${dur(si.todayMin)} of ${dur(g)}`}</b><small>${si.metToday?`${dur(si.todayMin)} today`:'Daily goal'}${tg!=='all'?' · '+esc(tg):''}</small></span></button><button class="streakBtn ${si.cur?'':'cold'}" id="streakBtn" aria-label="Streak">${FLAME}<b>${si.cur}</b></button>`;
  if(goalWas===false&&si.metToday)setTimeout(()=>{fx.tick('#goalBtn .gRing','#f2b53a');fx.glow('#goalBtn','#ffe08a')},500);goalWas=si.metToday;
  renderTagGoals();  renderBanner(si)}
function comboLeft(){const last=done().filter(s=>!s.manual).slice(-1)[0];if(!last||last.focusMs<10*MIN)return 0;const r=last.end+COMBO_MS-Date.now();return r>0?r:0}
function renderBanner(si){const el=$('#homeBanner');if(!el)return;si=si||streakInfo();const now=new Date(),cl=comboLeft();let h='';
  if(cl)h=`<div class="hb combo"><span><b>1.5× coins</b> if you start in the next ${clock(cl)}</span></div>`;
  else if(tagsOf(S).some(tagFree))h=`<div class="hb">${NOPHONE}<span>Screen-free: other apps wither your tree</span></div>`;
  else if(si.cur>0&&!si.metToday&&now.getHours()>=17)h=`<div class="hb risk">${FLAME}<span><b>${dur(Math.max(1,S.goal.min-si.todayMin))}</b> to go to keep your ${si.cur}-day streak</span></div>`;
  else if(wrapDue())h=`<button class="hb" data-wrap="${wrapDue()}">${treeSVG('pine',4)}<span>Your <b>${monthName(wrapDue())} Wrapped</b> is ready</span></button>`;
  else if(S.chestDay!==sod(Date.now())&&!goalTags().length&&!wGoalTags().length)h=`<div class="hb chest">${CHEST_SVG}<span>Focus for 10 minutes to open today’s chest</span></div>`;
  if(el._last!==h){el._last=h;el.innerHTML=h}}
const CHEST_SVG='<svg viewBox="0 0 24 24" class="chestI" aria-hidden="true"><rect x="3" y="9" width="18" height="11" rx="2" fill="#b7793e"/><path d="M3 11a9 5 0 0 1 18 0v1H3z" fill="#d08c4a"/><rect x="3" y="12" width="18" height="2" fill="#f2c94c"/><rect x="10.5" y="11" width="3" height="5" rx="1" fill="#f2c94c"/></svg>';
let bn=0;setInterval(()=>{if(cur==='home'&&!T()&&!document.hidden&&(comboLeft()||$('.hb.combo')||++bn%30===0))renderBanner()},1000);
// Press and hold − or + to keep going. Each step redraws the sheet, so the button is looked up again every time
function holdRepeat(el){let t=0,iv=0;const stop=()=>{clearTimeout(t);clearInterval(iv)};
  el.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-gs],[data-tgs]');if(!b)return;stop();
    const q=b.dataset.gs?`[data-gs="${b.dataset.gs}"]`:`[data-tgs="${b.dataset.tgs}"][data-i="${b.dataset.i}"]`;
    t=setTimeout(()=>{iv=setInterval(()=>{const n=el.isConnected&&el.querySelector(q);if(n&&!n.disabled)n.click();else stop()},110)},450)});
  for(const k of ['pointerup','pointercancel','blur'])addEventListener(k,stop);
  el.addEventListener('contextmenu',e=>{if(e.target.closest('.stepper'))e.preventDefault()})}
function goalSheet(){const tags=[...new Set([...S.tags.map(t=>t.n),...done().flatMap(tagsOf)])];const draw=el=>{const si=streakInfo();
  el.querySelector('#gBody').innerHTML=`<div class="rowi" style="padding:0"><span class="lbl">Overall goal<span class="sub">Builds your streak</span></span><span class="stepper"><button data-gs="-5" aria-label="Less" ${S.goal.min>5?'':'disabled'}>−</button><b>${dur(S.goal.min)}</b><button data-gs="5" aria-label="More">+</button></span></div>
   <div class="rowi" style="padding:0"><span class="lbl">Counts</span><select class="sel" id="gTag"><option value="all">All tags</option>${tags.map(t=>`<option value="${esc(t)}" ${t===goalTag()?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
   <div class="grid3" style="margin-top:12px"><div class="kpi sm"><b>${si.cur}</b><span>Current streak</span></div><div class="kpi sm"><b>${si.best}</b><span>Best streak</span></div><div class="kpi sm"><b>${S.freezes}/${FREEZE_MAX}</b><span>Freezes</span></div></div>
   <p class="muted small">Goals move in 5-minute steps: hold − or + to go faster. Hit your goal on consecutive days to build a streak. A streak freeze covers one missed day automatically. Changing your goal counts from today, so past days stay as they were.</p>
   <h2 style="margin:18px 0 2px">Goals for each tag</h2><p class="muted small">Set a daily goal, a weekly goal or both. Weeks run Monday to Sunday. These don’t affect your streak.</p>${tagGoalRows()}`};
  openSheet(`<h3>Daily goals</h3><div id="gBody"></div><div class="btns"><button class="b2" id="gShop">Get freezes</button><button class="b1" data-x>Done</button></div>`,el=>{draw(el);
   el.addEventListener('click',e=>{const tb=e.target.closest('[data-tgs]');const pb=e.target.closest('[data-per]');if(pb){gPer=pb.dataset.per;buzz(5);draw(el);return}if(tb){const t=S.tags[+tb.dataset.i];if(gPer==='week')setWeekGoal(t,wGoalNow(t)+ +tb.dataset.tgs);else setTagGoal(t,goalNow(t)+ +tb.dataset.tgs);buzz(5);draw(el);return}const b=e.target.closest('[data-gs]');if(b){setMainGoal(S.goal.min+ +b.dataset.gs,goalTag());buzz(5);draw(el)}});
   holdRepeat(el);
   el.addEventListener('change',e=>{if(e.target.id==='gTag'){setMainGoal(S.goal.min,e.target.value);draw(el)}});
   el.querySelector('#gShop').onclick=()=>{closeSheet();shopTab='boost';go('shop')};el.querySelector('[data-x]').onclick=closeSheet},()=>RENDER[cur]())}
$('#homeHead').addEventListener('click',e=>{if(e.target.closest('#goalBtn')||e.target.closest('#streakBtn')){buzz(6);goalSheet()}});

// ---- rewards on completion ----
function weekTotals(){const m={};done().forEach(s=>{const w=sow(s.start);m[w]=(m[w]||0)+s.focusMs/MIN});return m}
function rollRare(min){if(min<10)return null;const p=0.06+Math.min(0.09,min/60*0.06);return Math.random()<p?(Math.random()<0.7?'golden':'aurora'):null}
function award(a,l){S.tx.unshift({t:Date.now(),a,l});S.coins+=a}
function levelFor(h){let i=0;LEVELS.forEach((l,k)=>{if(h>=l.h)i=k});return i}
const totalHours=()=>done().reduce((a,s)=>a+s.focusMs,0)/3600000;
// called after record(): returns extra lines for the result screen and total coins earned
function sessionRewards(s,ctx){const ex=[];let bonus=0;const min=s.focusMs/MIN;
  if(s.combo)ex.push({c:'combo',t:'Combo bonus ×1.5'});
  if(s.rare){const R=RARE[s.rare];bonus+=R.bonus;award(R.bonus,`Rare ${R.name} ${SP[s.sp].name} bonus`);ex.push({c:'gold',t:`Rare find: ${R.name} ${SP[s.sp].name}! +${R.bonus}`})}
  const today=sod(Date.now());
  if(min>=10&&S.chestDay!==today){S.chestDay=today;const r=Math.random(),un=DECOR.filter(d=>!S.decor.includes(d.id));
    if(r<0.08&&un.length){const d=un[Math.floor(Math.random()*un.length)];S.decor.push(d.id);S.decorShown.push(d.id);ex.push({c:'gold',t:`Daily chest: ${d.name} decoration!`})}
    else{const a=r<0.78?10+Math.floor(Math.random()*21):31+Math.floor(Math.random()*30);bonus+=a;award(a,'Daily chest');ex.push({c:'chest',t:`Daily chest: +${a} coins`})}}
  // personal bests (all tags)
  const dm=dayTotals('all'),dT=dm[today]||0,dOther=Math.max(0,...Object.entries(dm).filter(([k])=>+k!==today).map(([,v])=>v));
  if(dOther>0&&dT>dOther&&dT-min<=dOther)ex.push({c:'pb',t:`New best day: ${dur(dT)}`});
  const wm=weekTotals(),wk=sow(Date.now()),wT=wm[wk]||0,wOther=Math.max(0,...Object.entries(wm).filter(([k])=>+k!==wk).map(([,v])=>v));
  if(wOther>0&&wT>wOther&&wT-min<=wOther)ex.push({c:'pb',t:`New best week: ${dur(wT)}`});
  if(ctx.longestBefore>0&&s.focusMs>ctx.longestBefore)ex.push({c:'pb',t:`Longest session yet: ${dur(min)}`});
  tagsOf(s).forEach(n=>{const gt=S.tags.find(t=>t.n===n),gm=gt?goalNow(gt):0;if(gm&&(ctx.tagMin[n]||0)<gm&&todayMin(n)>=gm)ex.push({c:'goal',t:`${n} goal done for today`});const wg=gt?wGoalNow(gt):0;if(wg&&(ctx.weekMin[n]||0)<wg&&weekMin(n)>=wg)ex.push({c:'goal',t:`${n} goal done for the week`})});
  const si=streakInfo();if(si.metToday&&!ctx.metBefore)ex.push({c:'goal',t:`Daily goal reached · ${si.cur}-day streak`});
  const lv=levelFor(totalHours());if(lv>ctx.levelBefore)ex.push({c:'gold',t:`Forest level ${lv+1}: ${LEVELS[lv].n} unlocked!`});
  const got=checkAch(true);got.forEach(a=>{bonus+=a.r;ex.push({c:'ach',t:`Award: ${a.n} +${a.r}`})});
  save();return {ex,bonus}}
function preCtx(){return {longestBefore:Math.max(0,...done().map(s=>s.focusMs)),metBefore:streakInfo().metToday,weekMin:Object.fromEntries(wGoalTags().map(t=>[t.n,weekMin(t.n)])),tagMin:Object.fromEntries(goalTags().map(t=>[t.n,todayMin(t.n)])),levelBefore:levelFor(totalHours())}}

// ---- achievements ----
function achStats(){const ok=done(),dm=dayTotals('all'),wm=weekTotals(),cd={};ok.forEach(s=>{if(s.combo){const d=sod(s.start);cd[d]=(cd[d]||0)+1}});
  return {trees:ok.length,hours:totalHours(),bestDay:Math.max(0,...Object.values(dm)),bestWeek:Math.max(0,...Object.values(wm)),longest:Math.max(0,...ok.map(s=>s.focusMs))/MIN,
    streak:streakInfo().best,rares:ok.filter(s=>s.rare).length,combos:Math.max(0,...Object.values(cd)),species:new Set(ok.map(s=>s.sp)).size}}
const ACH=[
  {id:'first',n:'First sprout',d:'Grow your first tree',v:s=>[s.trees,1],r:10},
  {id:'t10',n:'Young grove',d:'Grow 10 trees',v:s=>[s.trees,10],r:25},
  {id:'t50',n:'Grove keeper',d:'Grow 50 trees',v:s=>[s.trees,50],r:60},
  {id:'t100',n:'Forester',d:'Grow 100 trees',v:s=>[s.trees,100],r:120},
  {id:'t250',n:'Old growth',d:'Grow 250 trees',v:s=>[s.trees,250],r:250},
  {id:'h10',n:'Ten hours',d:'Focus for 10 hours in total',v:s=>[s.hours,10],r:40},
  {id:'h50',n:'Fifty hours',d:'Focus for 50 hours in total',v:s=>[s.hours,50],r:100},
  {id:'h100',n:'Century',d:'Focus for 100 hours in total',v:s=>[s.hours,100],r:200},
  {id:'d3',n:'Deep day',d:'Focus for 3 hours in one day',v:s=>[s.bestDay/60,3],r:50},
  {id:'d5',n:'Marathon day',d:'Focus for 5 hours in one day',v:s=>[s.bestDay/60,5],r:100},
  {id:'w10',n:'Big week',d:'Focus for 10 hours in one week',v:s=>[s.bestWeek/60,10],r:80},
  {id:'w20',n:'Huge week',d:'Focus for 20 hours in one week',v:s=>[s.bestWeek/60,20],r:150},
  {id:'s2h',n:'Long haul',d:'Finish a single 2-hour session · unlocks the Ancient Oak',v:s=>[s.longest/60,2],r:60,tree:'ancient'},
  {id:'st7',n:'On a roll',d:'Reach a 7-day goal streak · unlocks the Starlight Pine',v:s=>[s.streak,7],r:70,tree:'starpine'},
  {id:'st30',n:'Unstoppable',d:'Reach a 30-day goal streak',v:s=>[s.streak,30],r:200},
  {id:'rare1',n:'Lucky find',d:'Grow a rare tree',v:s=>[s.rares,1],r:30},
  {id:'rare5',n:'Treasure hunter',d:'Grow 5 rare trees',v:s=>[s.rares,5],r:80},
  {id:'combo3',n:'Flow state',d:'Chain 3 combos in one day',v:s=>[s.combos,3],r:50},
  {id:'album',n:'Botanist',d:'Grow every kind of tree at least once',v:s=>[s.species,SPECIES.length],r:150}];
function checkAch(quiet){const st=achStats(),got=[];ACH.forEach(a=>{if(S.ach[a.id])return;const [v,t]=a.v(st);if(v>=t){S.ach[a.id]=Date.now();award(a.r,`Award: ${a.n}`);if(a.tree&&!S.owned.includes(a.tree))S.owned.push(a.tree);got.push(a)}});
  if(got.length){save();if(!quiet)setTimeout(()=>toast(got.length>1?`${got.length} awards unlocked! +${got.reduce((x,a)=>x+a.r,0)} coins`:`Award unlocked: ${got[0].n} +${got[0].r}`),1200)}return got}
function awardsSheet(){const st=achStats(),n=Object.keys(S.ach).length;
  openSheet(`<h3>Awards</h3><p class="muted">${n} of ${ACH.length} unlocked</p><ul class="achList">${ACH.map(a=>{const [v,t]=a.v(st),got=S.ach[a.id],p=Math.min(1,v/t);return `<li class="${got?'got':''}"><span class="medal">${got?'★':Math.round(p*100)+'%'}</span><span class="aT"><b>${a.n}</b><small>${a.d}</small>${got?`<small>Unlocked ${fmtD(got,{day:'numeric',month:'short',year:'numeric'})}</small>`:`<span class="aBar"><i style="width:${p*100}%"></i></span>`}</span><span class="price">${COIN}${a.r}</span></li>`}).join('')}</ul><div class="btns"><button class="b1" data-x>Close</button></div>`,el=>el.querySelector('[data-x]').onclick=closeSheet)}

// ---- album ----
function albumSheet(){const ok=done(),cnt={},rares={};ok.forEach(s=>{cnt[s.sp]=(cnt[s.sp]||0)+1;if(s.rare){rares[s.sp]=rares[s.sp]||new Set();rares[s.sp].add(s.rare)}});
  const grown=SPECIES.filter(s=>cnt[s.id]).length,rc=ok.filter(s=>s.rare).length;
  openSheet(`<h3>Tree album</h3><p class="muted">${grown} of ${SPECIES.length} species grown · ${rc} rare find${rc===1?'':'s'}</p><div class="pickGrid album">${SPECIES.map(s=>{const c=cnt[s.id]||0,rs=rares[s.id]?[...rares[s.id]]:[];return `<div class="pick ${c?'':'sil'}"><div class="pv">${treeSVG(s.id,4,false,'',rs[0]||null)}</div>${c?esc(s.name):'???'}<div class="small muted">${c?`Grown ×${c}`:s.earn?'Earn it':'Not grown yet'}</div>${rs.length?`<div class="rareDots">${rs.map(r=>`<i class="${r}"></i>`).join('')}</div>`:''}</div>`}).join('')}</div><p class="muted small" style="text-align:center">Rare Golden and Aurora trees can appear on any session of 10 minutes or more.</p><div class="btns"><button class="b1" data-x>Close</button></div>`,el=>el.querySelector('[data-x]').onclick=closeSheet)}

// ---- levels & biomes ----
function curBiome(){const lv=levelFor(totalHours());if(S.biome!=='auto'){const i=LEVELS.findIndex(l=>l.id===S.biome);if(i>=0&&i<=lv)return LEVELS[i].id}return LEVELS[lv].id}
function renderLevelCard(){const h=totalHours(),lv=levelFor(h),L=LEVELS[lv],nx=LEVELS[lv+1];const el=$('#levelCard');if(!el)return;
  el.innerHTML=`<span class="lvBadge">${lv+1}</span><span class="lvT"><b>Level ${lv+1} · ${L.n}</b>${nx?`<span class="aBar"><i style="width:${Math.min(100,(h-L.h)/(nx.h-L.h)*100)}%"></i></span><small>${dur(h*60)} of ${nx.h}h to ${nx.n}</small>`:`<small>Top level reached · ${dur(h*60)} focused</small>`}</span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span>`;
  $('#v-forest').className=$('#v-forest').className.replace(/\bb-\w+/g,'').trim()+' b-'+curBiome()}
function biomeSheet(){const lv=levelFor(totalHours()),bi=curBiome();
  openSheet(`<h3>Forest scenery</h3><p class="muted small">Focus more to unlock new places for your forest.</p><div class="biomes">${LEVELS.map((l,i)=>`<button class="bio ${i<=lv?'':'lock'} ${l.id===bi?'on':''}" data-bio="${l.id}" ${i<=lv?'':'disabled'}><b>${l.n}</b><small>${i<=lv?(l.id===bi?'In use':'Unlocked'):`Unlocks at ${l.h} hours`}</small></button>`).join('')}</div><div class="btns"><button class="b1" data-x>Done</button></div>`,el=>{
   el.querySelector('.biomes').onclick=e=>{const b=e.target.closest('[data-bio]');if(!b||b.disabled)return;S.biome=b.dataset.bio===LEVELS[lv].id?'auto':b.dataset.bio;save();buzz(6);closeSheet();renderForest()};el.querySelector('[data-x]').onclick=closeSheet})}
function biomeBack(W,N,th,side,tsz){const b=curBiome(),cy=N*th/2;
  if(b==='lake')return `<ellipse cx="0" cy="${cy+side*.7}" rx="${W*1.34}" ry="${N*th*.72}" fill="#8cd0e8"/><ellipse cx="0" cy="${cy+side*.7}" rx="${W*1.2}" ry="${N*th*.62}" fill="#a8def0"/><ellipse cx="${-W*.95}" cy="${cy+N*th*.32}" rx="9" ry="4" fill="#6fbf6a"/><ellipse cx="${W*.9}" cy="${cy+N*th*.38}" rx="8" ry="3.5" fill="#6fbf6a"/><circle cx="${W*.9}" cy="${cy+N*th*.37}" r="2" fill="#ff8fb1"/>`;
  if(b==='hills')return `<ellipse cx="${-W*.75}" cy="${N*th*.2}" rx="${W*.85}" ry="${N*th*.5}" fill="#a8d595"/><ellipse cx="${W*.8}" cy="${N*th*.22}" rx="${W*.8}" ry="${N*th*.44}" fill="#93c784"/><ellipse cx="0" cy="${N*th*.3}" rx="${W*.7}" ry="${N*th*.42}" fill="#b9de9f"/>`;
  if(b==='mountain'){const base=N*th*.35,top=-tsz*.85;return `<polygon points="${-W*1.15},${base} ${-W*.5},${top+20} ${W*.15},${base}" fill="#9aa9b7"/><polygon points="${-W*.5},${top+20} ${-W*.62},${top+42} ${-W*.38},${top+40}" fill="#fff"/><polygon points="${-W*.2},${base} ${W*.45},${top} ${W*1.15},${base}" fill="#8796a5"/><polygon points="${W*.45},${top} ${W*.32},${top+26} ${W*.58},${top+24}" fill="#fff"/>`}
  if(b==='aurora'){let s='';for(let i=0;i<26;i++){const x=(-W+((i*137)%(2*W))),y=-tsz+((i*53)%Math.max(20,tsz+cy*.6));s+=`<circle cx="${x}" cy="${y}" r="${i%5?1:1.8}" fill="#fff" opacity="${.5+(i%3)*.2}"/>`}
    return s+`<path d="M${-W} ${-tsz*.4} C${-W*.4} ${-tsz} ${W*.2} ${cy*.2} ${W} ${-tsz*.6}" stroke="#6ef0c4" stroke-width="18" fill="none" opacity=".35" stroke-linecap="round"/><path d="M${-W*.8} ${-tsz*.1} C${-W*.2} ${-tsz*.7} ${W*.3} ${cy*.4} ${W*.9} ${-tsz*.2}" stroke="#b18cff" stroke-width="12" fill="none" opacity=".3" stroke-linecap="round"/>`}
  return ''}

// ---- weekly recap ----
function recapData(ws){const we=addDays(ws,7),pw=addDays(ws,-7),inW=s=>s.start>=ws&&s.start<we;const all=S.sessions.filter(inW),ok=all.filter(s=>s.status==='done');
  const mins=ok.reduce((a,s)=>a+s.focusMs,0)/MIN,prev=done().filter(s=>s.start>=pw&&s.start<ws).reduce((a,s)=>a+s.focusMs,0)/MIN;
  const dm={};ok.forEach(s=>{const d=sod(s.start);dm[d]=(dm[d]||0)+s.focusMs/MIN});const bd=Object.entries(dm).sort((a,b)=>b[1]-a[1])[0];
  const tm={};ok.flatMap(partsOf).forEach(s=>tagsOf(s).forEach(n=>tm[n]=(tm[n]||0)+s.focusMs/MIN));const tt=Object.entries(tm).sort((a,b)=>b[1]-a[1])[0];
  const met=goalMet();let gd=0;for(let d=ws;d<we&&d<=Date.now();d=addDays(d,1))if(met(d))gd++;
  return {ws,we,mins,prev,ok,dead:all.length-ok.length,best:bd,top:tt,goalDays:gd,rares:ok.filter(s=>s.rare).length,longest:Math.max(0,...ok.map(s=>s.focusMs))/MIN}}
function recapSheet(ws){const draw=el=>{const r=recapData(ws),ch=r.prev?Math.round((r.mins-r.prev)/r.prev*100):null,isCur=ws===sow(Date.now());
  el.querySelector('#rcBody').innerHTML=`<div class="nav" style="margin-top:0"><button id="rcPrev" aria-label="Previous week">${I.left}</button><b>${isCur?'This week':`Week of ${fmtD(ws,{day:'numeric',month:'short'})}`}</b><button id="rcNext" aria-label="Next week" ${isCur?'disabled':''}>${I.right}</button></div>
   <div class="recap"><div class="rcBig">${dur(r.mins)}</div><div class="rcSub">focused${isCur?' so far':''}${ch!=null?` · <span class="${ch>=0?'up':'down'}">${ch>=0?'▲':'▼'} ${Math.abs(ch)}% vs the week before</span>`:''}</div>
   <div class="rcTrees">${r.ok.slice(0,21).map(s=>treeSVG(s.sp,4,false,'',s.rare)).join('')||'<span class="muted small">No trees this week</span>'}</div>
   <div class="grid2"><div class="kpi sm"><b>${r.ok.length}</b><span>Trees grown${r.dead?` · ${r.dead} withered`:''}</span></div><div class="kpi sm"><b>${r.goalDays}/7</b><span>Goal days</span></div><div class="kpi sm"><b>${r.best?dur(r.best[1]):'–'}</b><span>Best day${r.best?' · '+fmtD(+r.best[0],{weekday:'long'}):''}</span></div><div class="kpi sm"><b>${r.top?esc(r.top[0]):'–'}</b><span>Top tag${r.top?' · '+dur(r.top[1]):''}</span></div><div class="kpi sm"><b>${r.longest?dur(r.longest):'–'}</b><span>Longest session</span></div><div class="kpi sm"><b>${r.rares}</b><span>Rare finds</span></div></div></div>`;
  el.querySelector('#rcPrev').onclick=()=>{ws=addDays(ws,-7);draw(el)};el.querySelector('#rcNext').onclick=()=>{if(ws<sow(Date.now())){ws=addDays(ws,7);draw(el)}}};
  openSheet(`<h3>Weekly recap</h3><div id="rcBody"></div><div class="btns"><button class="b2" id="rcShare">Share image</button><button class="b1" data-x>Close</button></div>`,el=>{draw(el);el.querySelector('[data-x]').onclick=closeSheet;el.querySelector('#rcShare').onclick=()=>shareRecap(ws)})}
function maybeRecap(){if(T()||wrapOpen()||$('#sheet').classList.contains('on')||$('#result').classList.contains('on'))return;const now=new Date(),tw=sow(Date.now()),lw=addDays(tw,-7);
  const has=ws=>done().some(s=>s.start>=ws&&s.start<addDays(ws,7));
  if(now.getDay()===0&&now.getHours()>=18&&S.recapSeen<tw&&has(tw)){S.recapSeen=tw;save();recapSheet(tw)}
  else if(S.recapSeen<lw&&has(lw)){S.recapSeen=lw;save();recapSheet(lw)}}

// ---- sharing images ----
function resolveVars(str){const cs=getComputedStyle(document.body);return str.replace(/var\((--[\w-]+)\)/g,(m,v)=>cs.getPropertyValue(v).trim()||'#888')}
async function shareSVG(svg,name){try{const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(resolveVars(svg));await img.decode();
    const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;cv.getContext('2d').drawImage(img,0,0,1080,1350);
    const blob=await new Promise(r=>cv.toBlob(r,'image/png'));const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Stillwood'});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Image saved')}
  catch(e){if(e&&e.name==='AbortError')return;toast('Couldn’t create the image on this device')}}
const cardBg=(t1,t2)=>`<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t1}"/><stop offset="1" stop-color="${t2}"/></linearGradient></defs><rect width="1080" height="1350" fill="url(#bg)"/>`;
const FONT='font-family="Nunito, Arial Rounded MT Bold, Arial, sans-serif"';
function shareForest(){const sv=$('#land svg');if(!sv){toast('Nothing to share yet');return}const r=range(F.kind,F.off),ok=S.sessions.filter(s=>inR(s,r)&&s.status==='done'),m=ok.reduce((a,s)=>a+s.focusMs,0)/MIN;
  const nm=S.settings.name?esc(S.settings.name)+'’s forest':'My forest';const night=curBiome()==='aurora';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">${night?cardBg('#0d1626','#25496b'):cardBg('#cfe9ee','#f4efe0')}
   <text x="80" y="150" ${FONT} font-size="76" font-weight="900" fill="${night?'#eef4ff':'#2d3a31'}">${nm}</text>
   <text x="80" y="225" ${FONT} font-size="40" font-weight="800" fill="${night?'#b9c9e6':'#6b776e'}">${esc(r.label)} · ${ok.length} tree${ok.length===1?'':'s'} · ${dur(m)} focused</text>
   <svg x="40" y="290" width="1000" height="900" viewBox="${sv.getAttribute('viewBox')}" preserveAspectRatio="xMidYMid meet">${sv.innerHTML}</svg>
   <text x="540" y="1270" text-anchor="middle" ${FONT} font-size="34" font-weight="800" fill="${night?'#b9c9e6':'#6b776e'}">Grown with Stillwood</text></svg>`;
  shareSVG(svg,'stillwood-forest.png')}
function shareRecap(ws){const r=recapData(ws),ch=r.prev?Math.round((r.mins-r.prev)/r.prev*100):null;const trees=r.ok.slice(0,14);
  const row=trees.map((s,i)=>`<svg x="${90+(i%7)*130}" y="${560+Math.floor(i/7)*170}" width="120" height="144" viewBox="0 0 100 120">${treeG(s.sp,4,false,s.rare)}</svg>`).join('');
  const kp=[[`${r.ok.length}`,'trees grown'],[`${r.goalDays}/7`,'goal days'],[r.best?dur(r.best[1]):'–','best day'],[r.top?esc(r.top[0]):'–','top tag']];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">${cardBg('#64ad86','#2f7356')}
   <text x="80" y="140" ${FONT} font-size="44" font-weight="800" fill="#e6f5ea">Week of ${fmtD(ws,{day:'numeric',month:'long'})}</text>
   <text x="80" y="300" ${FONT} font-size="150" font-weight="900" fill="#fff">${dur(r.mins)}</text>
   <text x="80" y="380" ${FONT} font-size="44" font-weight="800" fill="#e6f5ea">of focus${ch!=null?` · ${ch>=0?'up':'down'} ${Math.abs(ch)}% on last week`:''}</text>
   <rect x="60" y="520" width="960" height="${trees.length>7?380:210}" rx="40" fill="#fff" opacity=".14"/>${row||`<text x="540" y="640" text-anchor="middle" ${FONT} font-size="40" fill="#fff">No trees this week</text>`}
   ${kp.map(([v,l],i)=>`<g transform="translate(${80+(i%2)*470} ${980+Math.floor(i/2)*150})"><text ${FONT} font-size="64" font-weight="900" fill="#fff">${v}</text><text y="52" ${FONT} font-size="34" font-weight="800" fill="#e6f5ea">${l}</text></g>`).join('')}
   <text x="540" y="1300" text-anchor="middle" ${FONT} font-size="32" font-weight="800" fill="#e6f5ea">Grown with Stillwood</text></svg>`;
  shareSVG(svg,'stillwood-week.png')}

// ---- streak freeze (shop) ----
function freezeSheet(){const draw=el=>{const full=S.freezes>=FREEZE_MAX,need=FREEZE_PRICE-S.coins;
  el.querySelector('#fzAct').innerHTML=`<button class="b1" id="fzBuy" ${full||need>0?'disabled':''}>${full?'You have the maximum (2)':need>0?`Need ${need} more coins`:`Buy for ${FREEZE_PRICE} coins`}</button>`;
  el.querySelector('#fzHave').textContent=`You have ${S.freezes} of ${FREEZE_MAX}`;const b=el.querySelector('#fzBuy');b.onclick=()=>{if(buy(FREEZE_PRICE,'Bought a streak freeze',()=>{S.freezes++})){toast('Streak freeze ready');draw(el);renderShop()}}};
  openSheet(`<h3>Streak freeze</h3><div style="height:140px;display:flex;justify-content:center"><div style="width:120px">${FREEZE_SVG}</div></div><p class="muted">If you miss your daily goal, a freeze is used automatically and your streak carries on. You can hold up to ${FREEZE_MAX}.</p><p style="font-weight:800" id="fzHave"></p><div class="btns" id="fzAct"></div>`,draw)}
