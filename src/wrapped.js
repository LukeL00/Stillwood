// ================= monthly wrapped: a swipeable story of one month, worked out here from S.sessions =================
const monthName=(t,y)=>fmtD(t,y?{month:'long',year:'numeric'}:{month:'long'});
const wrapMonths=()=>[...new Set(done().map(s=>som(s.start)))].sort((a,b)=>b-a);
const DAYPARTS=[['Morning','5am to noon',5,12],['Afternoon','noon to 5pm',12,17],['Evening','5pm to 10pm',17,22],['Night','10pm to 5am',22,5]];
function wrapData(a){const b=som(a,1),r={a,b},inM=S.sessions.filter(s=>inR(s,r)),ok=inM.filter(s=>s.status==='done').sort((x,y)=>x.start-y.start),now=Date.now();
  const mins=sumMin(r),prev=sumMin({a:som(a,-1),b:a});
  const dm=dayTotals('all'),days=[];for(let d=a;d<b;d=addDays(d,1))days.push([d,dm[d]||0]);
  const on=days.filter(d=>d[1]>0),best=on.slice().sort((x,y)=>y[1]-x[1])[0];
  let run=0,bestRun=0;days.forEach(d=>{run=d[1]>0?run+1:0;bestRun=Math.max(bestRun,run)});
  const tags=Object.entries(tagMs(ok.flatMap(partsOf))).map(([n,ms])=>[n,ms/MIN]).sort((x,y)=>y[1]-x[1]);
  const parts=[0,0,0,0],wd=[0,0,0,0,0,0,0];
  ok.forEach(s=>{wd[(new Date(s.start).getDay()+6)%7]+=s.focusMs/MIN;
    let t=s.start;while(t<s.end){const d=new Date(t),h=d.getHours();d.setMinutes(60,0,0);const e=Math.min(s.end,Math.max(t+1,d.getTime())),i=h<5||h>=22?3:h<12?0:h<17?1:2;parts[i]+=ovl(s,t,e)/MIN;t=e}});
  const long=ok.slice().sort((x,y)=>y.focusMs-x.focusMs)[0],met=goalMet();
  return {a,b,ok,dead:inM.length-ok.length,mins,prev,days,on,best,bestRun,tags,parts,wd,long,cur:b>now,avg:ok.length?ok.reduce((n,s)=>n+s.focusMs,0)/MIN/ok.length:0,
    rares:ok.filter(s=>s.rare).length,goalDays:days.filter(d=>d[0]<=now&&met(d[0])).length,two:ok.some(s=>partsOf(s).some(p=>p.tag2&&p.tag2!==p.tag))}}
// The first rule that fits names the month
function wrapType(w){const tot=w.parts.reduce((a,b)=>a+b,0)||1,sh=w.parts.map(p=>p/tot),top=w.tags[0],ts=w.tags.reduce((a,t)=>a+t[1],0)||1;
  if(w.bestRun>=14)return ['The Evergreen',`You focused ${w.bestRun} days in a row. Nothing knocked you off.`];
  if(w.avg>=45)return ['The Deep Rooter',`Your average session was ${dur(w.avg)}. Once you start, you stay.`];
  if(w.tags.length>=6)return ['The Wild Garden',`You grew ${w.tags.length} different things, and made room for all of them.`];
  if(w.tags.length>1&&top[1]/ts>=.6)return ['The Single Trunk',`Most of your time went to ${top[0]}. You knew what mattered.`];
  if(sh[3]>=.4)return ['The Night Owl','Your forest does its growing after ten at night.'];
  if(sh[0]>=.5)return ['The Early Bird','Half your focus was done before noon.'];
  if(w.avg<=15)return ['The Seed Scatterer','Short sessions, planted often. They add up.'];
  return ['The Steady Grower','One session, then another. That’s how forests happen.']}
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
// Every tree of the month. Each kind is drawn once and reused, so a busy month stays light
function wrapForest(ok){const kinds={},key=s=>s.sp+(s.rare||'');ok.forEach(s=>kinds[key(s)]=s);
  const n=Math.min(ok.length,160),rows=n<6?1:n<16?2:n<36?3:n<70?5:7,per=Math.ceil(n/rows),w=n<6?120:n<16?104:n<36?84:n<70?68:56,h=w*1.2;
  let g='';for(let i=0;i<n;i++){const r=Math.floor(i/per),inRow=Math.min(per,n-r*per),k=i%per,x=200+(k-(inRow-1)/2)*Math.min(84,340/Math.max(1,inRow))+(r%2?6:-6)-w/2,y=336-h-(rows-1-r)*(rows>4?27:42)+(i*7)%9;
    g+=`<use href="#wk-${key(ok[i])}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}"/>`}
  return `<svg class="wForest" viewBox="0 0 400 360" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${plural(ok.length,'tree')}"><defs>${Object.entries(kinds).map(([k,s])=>`<symbol id="wk-${k}" viewBox="0 0 100 120">${treeG(s.sp,4,false,s.rare)}</symbol>`).join('')}</defs><circle cx="290" cy="48" r="27" fill="#ffe9ad"/><path fill="#3a7d61" d="M-400 190q200-90 420-30t300-30 480 0v230H-400z"/><path fill="#8fcf7c" d="M-400 236q250-50 480-16t320-14 400 10v160H-400z"/>${g}</svg>`}
function wrapCards(w){const m=monthName(w.a),pm=monthName(som(w.a,-1)),C=[],[t1,t2]=w.tags,sofar=w.cur?' so far':'';
  C.push(['#2c6650','#fff',`<div class="wCover"><p class="wLead">${S.settings.name?esc(S.settings.name)+'’s ':'Your '}${w.cur?'month so far':'month, wrapped'}</p><h2 class="wMonth">${m}</h2><p class="wBigLine">${plural(w.ok.length,'tree')} grown</p></div>${wrapForest(w.ok)}`]);
  const diff=Math.round(w.mins)-Math.round(w.prev);
  C.push(['#f2b53a','#33240a',`<div class="wHuge">${dur(w.mins)}</div><h2>of focus in ${m}${sofar}</h2>${!w.cur&&w.prev?`<p>${diff===0?`Exactly the same as ${pm}.`:`That’s ${dur(Math.abs(diff))} ${diff>0?'more':'less'} than ${pm}.`}</p>`:''}
    <div class="wTrio"><div><b>${w.on.length}</b>${w.on.length===1?'day':'days'} with focus</div><div><b>${dur(w.mins/Math.max(1,w.on.length))}</b>on an average focus day</div><div><b>${dur(w.avg)}</b>in an average session</div></div>${w.dead?`<p>${plural(w.dead,'tree')} withered along the way.</p>`:'<p>Not one tree withered.</p>'}`]);
  const mx=w.best?w.best[1]:1,lead=(new Date(w.a).getDay()+6)%7;
  C.push(['#fbf8ef','#2d3a31',`<h2>${w.best?`${fmtD(w.best[0],{weekday:'long',day:'numeric',month:'long'})} was your best day`:'Your days'}</h2><p>${w.best?`You focused for ${dur(w.best[1])}.`:''}${w.bestRun>1?` Your longest run was ${w.bestRun} days in a row.`:''}</p>
    <div class="wCal">${['M','T','W','T','F','S','S'].map(d=>`<span class="wd">${d}</span>`).join('')}${'<span></span>'.repeat(lead)}${w.days.map(([d,v])=>{const k=v?Math.min(4,1+Math.floor(v/mx*3.99)):0;return `<span class="d k${k} ${w.best&&d===w.best[0]?'top':''}" role="img" aria-label="${fmtD(d,{day:'numeric',month:'long'})}: ${v?dur(v):'no focus'}">${new Date(d).getDate()}</span>`}).join('')}</div>
    <p class="wNote">Darker means more focus. You hit your daily goal on ${plural(w.goalDays,'day')}.</p>`]);
  const gap=t2?Math.round(t1[1])-Math.round(t2[1]):0,show=w.tags.slice(0,9);
  C.push(['#b8404a','#fff',`<h2>${!t2?`It was all ${esc(t1[0])}`:gap===0?`${esc(t1[0])} and ${esc(t2[0])} tied for first`:gap/t1[1]<.12?`${esc(t1[0])} beat ${esc(t2[0])} by just ${dur(gap)}`:`${esc(t1[0])} came out on top`}</h2>
    <div class="wTags">${show.map(([n,v])=>`<div><span class="n">${esc(n)}</span><span class="t"><i style="width:${Math.max(2,v/t1[1]*100)}%"></i></span><b>${dur(v)}</b></div>`).join('')}</div>${w.tags.length>show.length?`<p class="wNote">And ${w.tags.length-show.length} more.</p>`:''}${w.two?'<p class="wNote">A session with two tags counts in full for both.</p>':''}`]);
  const pi=w.parts.indexOf(Math.max(...w.parts)),ptot=w.parts.reduce((a,b)=>a+b,0)||1,pmx=w.parts[pi]||1,wi=w.wd.indexOf(Math.max(...w.wd)),WD=['Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays','Sundays'];
  C.push(['#cfe9ee','#173a44',`<h2>${['You grow best in the morning','Afternoons are your time','Evenings are your time','You do your growing at night'][pi]}</h2>
    <div class="wDay">${DAYPARTS.map(([n,h],i)=>`<div class="${i===pi?'top':''}"><b>${Math.round(w.parts[i]/ptot*100)}%</b><i style="height:${Math.max(3,w.parts[i]/pmx*100)}%"></i><span>${n}<small>${h}</small></span></div>`).join('')}</div>
    <p>${w.on.length>6?`You got the most done on <b>${WD[wi]}</b>. `:''}${w.long?`Your longest session was <b>${durMs(w.long.focusMs)}</b> of ${esc(tagNames(w.long))}, on ${fmtD(w.long.start,{day:'numeric',month:'long'})}.`:''}</p>`]);
  const [ty,why]=wrapType(w);
  C.push(['#2c6650','#fff',`<p class="wLead">Your ${m} type</p><h2>${ty}</h2><p>${esc(why)}</p>
    <div class="wSum">${[[w.ok.length,w.ok.length===1?'tree':'trees','#f2b53a','#33240a'],[dur(w.mins),'focused','#fbf8ef','#2d3a31'],[esc(t1[0]),'top tag','#b8404a','#fff'],[w.on.length,w.on.length===1?'focus day':'focus days','#cfe9ee','#173a44'],[durMs(w.long.focusMs),'longest session','#fbf8ef','#2d3a31'],w.rares?[w.rares,w.rares===1?'rare tree':'rare trees','#f2b53a','#33240a']:[dur(w.best?w.best[1]:0),'best day','#f2b53a','#33240a']].map(([v,l,b,c])=>`<div style="background:${b};color:${c}"><b>${v}</b>${l}</div>`).join('')}</div>
    <div class="wBtns"><button data-wshare>Share image</button><button data-wx>Done</button></div>`]);
  return C}
const wrapOpen=()=>!!$('#wrapped');
function closeWrapped(){const el=$('#wrapped');if(!el)return;el.remove();$('.app').inert=false;setBar();if(cur==='home')renderBanner();if(cur==='stats')renderWrapCard()}
function openWrapped(a){const w=wrapData(a);if(!w.ok.length){toast('No trees in that month yet');return}closeWrapped();closeSheet();
  if(!w.cur&&(S.wrapSeen||0)<a){S.wrapSeen=a;save()}
  const C=wrapCards(w),el=document.createElement('div');el.id='wrapped';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',`${monthName(a,true)} wrapped`);el.tabIndex=-1;
  el.innerHTML=`<div class="wTop"><div class="wDots" aria-hidden="true">${C.map(()=>'<i></i>').join('')}</div><button data-wx aria-label="Close">×</button></div><div class="wDeck">${C.map(([b,c,h])=>`<section style="background:${b};color:${c}"><div class="wC">${h}</div></section>`).join('')}</div><div class="wFoot"><button data-wgo="-1">Back</button><span aria-live="polite"></span><button data-wgo="1">Next</button></div>`;
  document.body.appendChild(el);$('.app').inert=true;el.focus({preventScroll:true});
  const deck=el.querySelector('.wDeck'),secs=[...deck.children],dots=[...el.querySelectorAll('.wDots i')],[bk,nx]=el.querySelectorAll('[data-wgo]');let at=-1;
  const to=i=>deck.scrollTo({left:Math.min(C.length-1,Math.max(0,i))*deck.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  const sync=()=>{const i=Math.min(C.length-1,Math.round(deck.scrollLeft/(deck.clientWidth||1)));if(i===at)return;at=i;el.style.background=C[i][0];el.style.color=C[i][1];const th=document.querySelector('meta[name=theme-color]');th.content=C[i][0];
    secs.forEach((s,k)=>s.classList.toggle('on',k===i));dots.forEach((d,k)=>d.classList.toggle('on',k<=i));el.querySelector('.wFoot span').textContent=`${i+1} of ${C.length}`;bk.disabled=i===0;nx.disabled=i===C.length-1};
  deck.addEventListener('scroll',sync,{passive:true});new ResizeObserver(()=>{if(at>=0)deck.scrollLeft=at*deck.clientWidth}).observe(deck);
  el.addEventListener('click',e=>{const g=e.target.closest('[data-wgo]');if(g){buzz(6);return to(at+ +g.dataset.wgo)}if(e.target.closest('[data-wx]')){buzz(6);return closeWrapped()}if(e.target.closest('[data-wshare]')){buzz(6);shareWrapped(w)}});
  el.addEventListener('keydown',e=>{if(e.key==='Escape')closeWrapped();else if(e.key==='ArrowRight'){e.preventDefault();to(at+1)}else if(e.key==='ArrowLeft'){e.preventDefault();to(at-1)}});
  sync()}
// Last month is announced on the timer screen for its first two weeks, until it has been opened
function wrapDue(){const lm=som(Date.now(),-1);return new Date().getDate()<=14&&(S.wrapSeen||0)<lm&&done().some(s=>s.start>=lm&&s.start<som(Date.now()))?lm:0}
function renderWrapCard(){const el=$('#wrapCard'),ms=wrapMonths(),due=wrapDue();el.style.display=ms.length?'':'none';if(!ms.length)return;
  const first=ms.find(m=>m<som(Date.now()))||ms[0];el.innerHTML=`<span class="wcT">${treeSVG('pine',4)}</span><span class="lvT"><b>Monthly Wrapped</b><small>${due?`${monthName(due)} is ready`:first<som(Date.now())?`${monthName(first,true)} and earlier`:`${monthName(first)} so far`}</small></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span>`}
function wrapSheet(){const ms=wrapMonths();openSheet(`<h3>Monthly Wrapped</h3><p class="muted small">Pick a month to see how it went.</p><div class="group">${ms.map(a=>{const r={a,b:som(a,1)},n=done().filter(s=>inR(s,r)).length;return `<button class="rowi" data-wm="${a}"><span><span class="lbl">${monthName(a,true)}${a===som(Date.now())?' so far':''}</span><span class="sub">${plural(n,'tree')} · ${dur(sumMin(r))}</span></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span></button>`}).join('')}</div>`,el=>{el.querySelectorAll('[data-wm]').forEach(b=>b.onclick=()=>{buzz(6);openWrapped(+b.dataset.wm)})})}
function shareWrapped(w){const [ty]=wrapType(w),cut=s=>s.length>15?s.slice(0,14)+'…':s,tr=w.ok.length>14?w.ok.filter((_,i)=>i%Math.ceil(w.ok.length/14)===0):w.ok;
  const row=tr.slice(0,14).map((s,i)=>`<svg x="${90+(i%7)*130}" y="${600+Math.floor(i/7)*165}" width="120" height="144" viewBox="0 0 100 120">${treeG(s.sp,4,false,s.rare)}</svg>`).join('');
  const kp=[[plural(w.ok.length,'tree'),'grown'],[esc(cut(w.tags[0][0])),'top tag'],[plural(w.on.length,'day'),'with focus'],[durMs(w.long.focusMs),'longest session']];
  shareSVG(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">${cardBg('#3f8b69','#23543f')}
   <text x="80" y="140" ${FONT} font-size="46" font-weight="800" fill="#ffe08a">${monthName(w.a,true)}, wrapped</text><text x="80" y="305" ${FONT} font-size="150" font-weight="900" fill="#fff">${dur(w.mins)}</text>
   <text x="80" y="385" ${FONT} font-size="44" font-weight="800" fill="#e6f5ea">of focus${w.cur?' so far':''}</text><text x="80" y="500" ${FONT} font-size="66" font-weight="900" fill="#ffe08a">${ty}</text>
   <rect x="60" y="560" width="960" height="${tr.length>7?370:205}" rx="40" fill="#fff" opacity=".14"/>${row}
   ${kp.map(([v,l],i)=>`<g transform="translate(${80+(i%2)*490} ${1020+Math.floor(i/2)*135})"><text ${FONT} font-size="56" font-weight="900" fill="#fff">${v}</text><text y="46" ${FONT} font-size="32" font-weight="800" fill="#e6f5ea">${l}</text></g>`).join('')}
   <text x="540" y="1310" text-anchor="middle" ${FONT} font-size="32" font-weight="800" fill="#e6f5ea">Grown with Stillwood</text></svg>`,`stillwood-wrapped-${exDay(w.a).slice(0,7)}.png`)}
$('#wrapCard').onclick=()=>{buzz(6);const d=wrapDue();d?openWrapped(d):wrapSheet()};
$('#homeBanner').addEventListener('click',e=>{const b=e.target.closest('[data-wrap]');if(b){buzz(6);openWrapped(+b.dataset.wrap)}});
