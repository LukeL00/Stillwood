{
// ================= core =================
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='stillwood-v1', MIN=60000, DAY=86400000;
const TAGC=['#ffd166','#7cc6fe','#ff8fa3','#b8a1ff','#8be0a4','#ffb26b','#9ad0c2','#f7a8e0'];
const PALETTE=['#ffd166','#ffb26b','#ff8a65','#e5484d','#ff8fa3','#f7a8e0','#b8a1ff','#7b6cf6','#7cc6fe','#3b82f6','#5fd3e0','#9ad0c2','#8be0a4','#3fa96b','#c49a6c','#8d99a6'];
const isHex=v=>/^#[0-9a-f]{6}$/i.test(v||'');
const tcol=t=>t&&isHex(t.col)?t.col:TAGC[((t&&t.c!=null)?t.c:6)%TAGC.length];
const freeColour=()=>PALETTE.find(c=>!S.tags.some(t=>tcol(t).toLowerCase()===c))||PALETTE[S.tags.length%PALETTE.length];
const XQUOTES=['Cosy focus, warm results.','Quiet as fresh snow.','One more session, then cocoa.','Small lights make a bright tree.','Wrap up this task like a gift.'];
const QUOTES=['Stay with it. Your tree is listening.','Small roots, steady growth.','Phone down, mind up.','One task. One tree.','The quiet work is the real work.','Breathe, then keep going.','Every minute is a new ring in the trunk.','Let the noise settle like leaves.'];
const defaults=()=>({v:1,coins:0,owned:['oak'],decor:[],decorShown:[],selected:'oak',sessions:[],tx:[],timer:null,
  tags:[{n:'Focus',c:0},{n:'Study',c:1},{n:'Work',c:2},{n:'Reading',c:3},{n:'Exercise',c:4},{n:'Screen-free',c:6,free:true}],tag:'Focus',tag2:'',lastMin:25,mode:'timer',resetAt:0,sfAdded:false,gone:{},tagsGone:{},goal:{min:120,tag:null,h:[],at:0},freezes:0,frozen:[],settled:0,chestDay:0,ach:{},biome:'auto',recapSeen:0,wrapSeen:0,cmp:{unit:'week',tag:null},showDead:false,
  settings:{sfMode:'auto',festive:'auto',defaultMin:25,sound:true,ambient:'off',notify:true,haptics:true,theme:'system',allowPause:true,name:''}});
let S, memOnly=false;
function merge(d,o){if(!o||typeof o!=='object')return d;for(const k in d){if(o[k]===undefined)o[k]=d[k];else if(d[k]&&typeof d[k]==='object'&&!Array.isArray(d[k]))o[k]=merge(d[k],o[k])}return o}
/* ---- safe saving: says so when progress can't be saved, keeps the last good copy, and sets a damaged save aside instead of overwriting it ---- */
const SAFE=(()=>{let failed=false,hid=false,dlg=null;
  const parse=t=>{try{const o=JSON.parse(t);return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}};
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del=k=>{try{localStorage.removeItem(k)}catch(e){}};
  const download=(name,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
  function bar(text,btn,fn,onX){if(dlg)dlg.remove();const d=dlg=document.createElement('div');d.id='savebar';d.setAttribute('role','alert');
    d.style.cssText='position:fixed;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:9999;max-width:520px;margin:0 auto;box-sizing:border-box;background:#8c2119;color:#fff;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.4;text-align:left;box-shadow:0 8px 28px rgba(0,0,0,.35)';
    const p=document.createElement('div'),r=document.createElement('div');p.textContent=text;r.style.cssText='display:flex;gap:8px;margin-top:10px';
    [[btn,fn,'background:#fff;color:#8c2119'],['Close',()=>{d.remove();if(dlg===d)dlg=null;onX&&onX()},'background:transparent;color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7)']].forEach(([t,f,c])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;b.style.cssText='border:0;border-radius:10px;padding:10px 14px;min-height:44px;font:inherit;font-weight:700;cursor:pointer;'+c;r.appendChild(b)});
    d.append(p,r);document.body.appendChild(d)}
  return{download,get failed(){return failed},
    read(k,app){const raw=get(k);if(!raw)return null;const o=parse(raw);if(o){if(raw.length<7e5)put(k+'-prev',raw);return o}
      put(k+'-damaged',raw);const p=parse(get(k+'-prev')||'');
      setTimeout(()=>bar(p?`Your saved ${app} progress was damaged, so ${app} went back to the copy from the time before. Anything since then may be missing.`:`Your saved ${app} progress was damaged and couldn't be opened. If you have a backup, restore it now.`,'Keep the damaged file',()=>download(k+'-damaged.txt',raw)),1200);
      return p},
    write(k,text,app,backup,elsewhere){let ok=put(k,text);if(!ok){del(k+'-prev');ok=put(k,text)}
      if(ok){if(failed){failed=false;hid=false;if(dlg){dlg.remove();dlg=null}}}
      else{const first=!failed;failed=true;if(first&&!hid&&!elsewhere)bar(`${app} can't save on this device right now, so new progress will be lost when you close it. Save a backup, then free up some space.`,'Save a backup',backup,()=>{hid=true})}
      return ok}}})();
function load(){const r=SAFE.read(KEY,'Stillwood');S=r?merge(defaults(),r):defaults()}
const backupText=()=>JSON.stringify({app:'stillwood',exported:Date.now(),data:{...S,timer:null}});
function save(fromSync){memOnly=!SAFE.write(KEY,JSON.stringify(S),'Stillwood',()=>{SAFE.download('stillwood-backup-'+new Date().toISOString().slice(0,10)+'.json',backupText());toast('Backup downloaded')});if(!fromSync&&typeof scheduleSync==='function')scheduleSync()}
load();
let SY;try{SY=JSON.parse(localStorage.getItem('stillwood-sync'))||{}}catch(e){SY={}}

const pad=n=>String(n).padStart(2,'0');
function clock(ms){ms=Math.max(0,Math.ceil(ms/1000));const h=Math.floor(ms/3600),m=Math.floor(ms%3600/60),s=ms%60;return h?`${h}:${pad(m)}:${pad(s)}`:`${pad(m)}:${pad(s)}`}
function dur(min){min=Math.round(min);if(min<60)return min+'m';const h=Math.floor(min/60),m=min%60;return m?`${h}h ${m}m`:`${h}h`}
const durMs=ms=>dur(ms/MIN);
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const addDays=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return d.getTime()};
const sow=t=>{const d=new Date(sod(t));const w=(d.getDay()+6)%7;return addDays(d.getTime(),-w)};
const som=(t,n=0)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth()+n,1).getTime()};
const soy=(t,n=0)=>new Date(new Date(t).getFullYear()+n,0,1).getTime();
const fmtD=(t,o)=>new Date(t).toLocaleDateString('en-GB',o);
const fmtT=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const done=()=>S.sessions.filter(s=>s.status==='done');
const ovl=(s,a,b)=>{const o=Math.min(s.end,b)-Math.max(s.start,a),span=s.end-s.start;return o>0&&span>0?o*Math.min(1,s.focusMs/span):0};
// A session can carry a second tag (two skills at once): each tag gets the full time, totals count it once
// Tags switched while the timer ran: s.parts = [{start,end,focusMs,tag,tag2}], and each tag gets only the parts it was on for
const partsOf=s=>s.parts&&s.parts.length?s.parts:[s];
const tagsOf=s=>s.parts&&s.parts.length?[...new Set([s.tag,...s.parts.flatMap(tagsOf)])]:s.tag2&&s.tag2!==s.tag?[s.tag,s.tag2]:[s.tag];
const hasTag=(s,n)=>tagsOf(s).includes(n);
const tagParts=(s,n)=>partsOf(s).filter(p=>hasTag(p,n));
const tagMs=ps=>{const m={};ps.forEach(p=>tagsOf(p).forEach(n=>m[n]=(m[n]||0)+p.focusMs));return m};
function setParts(s,ps){const e=Object.entries(tagMs(ps)).sort((a,b)=>b[1]-a[1]);s.parts=ps;s.tag=e[0][0];s.tag2=e[1]?e[1][0]:''}
const tagNames=s=>tagsOf(s).join(' + ');
const tagFill=s=>{const [a,b]=tagsOf(s).map(tagColor);return b?`linear-gradient(90deg,${a} 50%,${b} 50%)`:a};
const tagColor=n=>tcol(S.tags.find(x=>x.n===n));
const coinsFor=min=>Math.max(1,Math.floor(min+(min>=60?min*0.2:0)+1e-6));
const SWMAX=180*MIN, SWFULL=25*MIN, isSW=t=>t&&t.mode==='sw';
function range(kind,off){const now=Date.now();let a,b,label;
  if(kind==='day'){a=addDays(sod(now),off);b=addDays(a,1);label=off===0?'Today':off===-1?'Yesterday':fmtD(a,{weekday:'short',day:'numeric',month:'short'})}
  else if(kind==='week'){a=addDays(sow(now),off*7);b=addDays(a,7);label=off===0?'This week':`${fmtD(a,{day:'numeric',month:'short'})} – ${fmtD(b-1,{day:'numeric',month:'short'})}`}
  else if(kind==='month'){a=som(now,off);b=som(now,off+1);label=fmtD(a,{month:'long',year:'numeric'})}
  else {a=soy(now,off);b=soy(now,off+1);label=String(new Date(a).getFullYear())}
  return {a,b,label}}
const inR=(s,r)=>s.start>=r.a&&s.start<r.b;

// ================= feedback: sound, haptics, toast, sheets =================
const Snd={ctx:null,amb:null,
  ac(){if(!this.ctx){try{this.ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return this.ctx},
  tone(f,t0,d,type='sine',v=.14){const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+t0;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.05)},
  play(n){if(!S.settings.sound)return;const c=this.ac();if(!c)return;
    if(n==='plant'){this.tone(196,0,.3,'sine',.22);this.tone(294,.09,.35,'sine',.12)}
    if(n==='done')[523,659,784,1047].forEach((f,i)=>this.tone(f,i*.13,.7));
    if(n==='coin'){this.tone(1319,0,.14,'triangle',.09);this.tone(1760,.08,.22,'triangle',.09)}
    if(n==='fail')[392,330,247].forEach((f,i)=>this.tone(f,i*.18,.55,'sine',.12));
    if(n==='tap')this.tone(700,0,.05,'sine',.04)},
  noise(brown){const c=this.ctx,len=c.sampleRate*3,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;if(brown){last=(last+.02*w)/1.02;d[i]=last*3.5}else d[i]=w}const s=c.createBufferSource();s.buffer=b;s.loop=true;return s},
  ambient(kind,previewMs){this.stopAmb();if(kind==='off')return;const c=this.ac();if(!c)return;
    const src=this.noise(kind!=='rain'),f=c.createBiquadFilter(),g=c.createGain(),lfo=c.createOscillator(),lg=c.createGain();
    if(kind==='rain'){f.type='bandpass';f.frequency.value=2500;f.Q.value=.4}else if(kind==='stream'){f.type='bandpass';f.frequency.value=700;f.Q.value=.8}else{f.type='lowpass';f.frequency.value=500}
    lfo.frequency.value=kind==='wind'?.12:.5;lg.gain.value=kind==='wind'?260:120;lfo.connect(lg).connect(f.frequency);
    g.gain.value=0;g.gain.linearRampToValueAtTime(kind==='rain'?.09:.16,c.currentTime+1.2);
    src.connect(f).connect(g).connect(c.destination);src.start();lfo.start();this.amb={src,lfo,g};
    if(previewMs)setTimeout(()=>{if(this.amb&&this.amb.src===src)this.stopAmb()},previewMs)},
  stopAmb(){if(!this.amb)return;const {src,lfo,g}=this.amb,c=this.ctx;try{g.gain.cancelScheduledValues(c.currentTime);g.gain.setTargetAtTime(0,c.currentTime,.2);setTimeout(()=>{try{src.stop();lfo.stop()}catch(e){}},700)}catch(e){}this.amb=null}};
function buzz(p=12){if(S.settings.haptics&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}}
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)}
let sheetCancel=null;
function openSheet(html,mount,onCancel){const old=$('#sheet'),sh=old.cloneNode(false);sh.style.transform='';old.replaceWith(sh);void sh.offsetWidth;sh.innerHTML='<div class="grabZone"><div class="grab"></div></div>'+html;dragSheet(sh);sheetCancel=onCancel||null;$('#scrim').classList.add('on');sh.classList.add('on');sh.scrollTop=0;mount&&mount(sh);fx.open(sh,{settle:'none',stagger:':scope>*:not(.grabZone),.pickGrid>*,.txl>li,.stages>*,.achList>li,.biomes>*'})}
function dragSheet(sh){fx.swipe(sh,sh.querySelector('.grabZone'),()=>closeSheet(true))}
const sheetOpen=()=>$('#sheet').classList.contains('on');
function closeSheet(swiped){if(swiped!==true&&sheetOpen())fx.close('#sheet');$('#scrim').classList.remove('on');$('#sheet').classList.remove('on');const c=sheetCancel;sheetCancel=null;c&&c()}
$('#scrim').onclick=closeSheet;
function ask({title,body,ok='OK',danger=false,cancel='Cancel'}){return new Promise(res=>{openSheet(`<h3>${title}</h3><p class="muted">${body}</p><div class="btns"><button class="b2" data-x>${cancel}</button><button class="${danger?'b3':'b1'}" data-ok>${ok}</button></div>`,el=>{el.querySelector('[data-x]').onclick=()=>closeSheet();el.querySelector('[data-ok]').onclick=()=>{sheetCancel=null;closeSheet();res(true)}},()=>res(false))})}
function leaves(n=26,cols=['#8fd07a','#5fae5a','#ffd166','#f3a7bf']){if(FESTIVE)cols=['#ffffff','#d94152','#f2c94c','#e8f3f8','#8fd07a'];for(let i=0;i<n;i++){const l=document.createElement('div');l.className='leaf';l.style.left=Math.random()*100+'vw';l.style.setProperty('--dx',(Math.random()*120-60)+'px');l.style.setProperty('--r',(Math.random()*720-360)+'deg');l.style.animationDuration=(1.8+Math.random()*1.6)+'s';l.style.animationDelay=Math.random()*.6+'s';l.innerHTML=`<svg viewBox="0 0 20 20"><path d="M10 1C4 6 3 13 10 19C17 13 16 6 10 1Z" fill="${cols[i%cols.length]}"/></svg>`;document.body.appendChild(l);setTimeout(()=>l.remove(),4200)}}
function sw(on){return `<span class="sw ${on?'on':''}"></span>`}
const COIN=COIN_SVG;
function setCoins(animateFrom){const els=[$('#coinVal'),$('#fCoins')];const to=S.coins;const sh=$('#shopCoins');
  if(animateFrom==null||animateFrom===to||fx.ok()){els.forEach(e=>e.textContent=to);if(sh)sh.innerHTML=COIN+`<span>${to}</span>`;return}
  const t0=performance.now(),D=900;const step=now=>{const p=Math.min(1,(now-t0)/D),v=Math.round(animateFrom+(to-animateFrom)*(1-(1-p)**3));els.forEach(e=>e.textContent=v);if(sh)sh.innerHTML=COIN+`<span>${v}</span>`;if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
function flyCoins(fromEl,toEl,n=8){if(!fx.ok()){Snd.play('coin');return}setTimeout(()=>Snd.play('coin'),700);fx.arc(fromEl,toEl,COIN,{n,size:22,lift:40})}
function festiveNow(){const f=S.settings.festive||'auto';if(f!=='auto')return f==='on';const d=new Date(),m=d.getMonth();return m===11||(m===0&&d.getDate()<=6)}
function setSnow(on){document.querySelectorAll('.snow').forEach(e=>e.remove());if(!on)return;['#v-home','#focus'].forEach(h=>{const host=$(h),sn=document.createElement('div');sn.className='snow';sn.setAttribute('aria-hidden','true');let s='';for(let i=0;i<34;i++){const z=2+Math.random()*5;s+=`<i style="left:${(Math.random()*100).toFixed(1)}%;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;opacity:${(.45+Math.random()*.5).toFixed(2)};animation-duration:${(8+Math.random()*9).toFixed(1)}s;animation-delay:-${(Math.random()*16).toFixed(1)}s;--sx:${(Math.random()*50-25).toFixed(0)}px"></i>`}sn.innerHTML=s;host.prepend(sn)})}
function setBar(){const cs=getComputedStyle(document.body),v=n=>cs.getPropertyValue(n).trim();let c;if($('#result').classList.contains('fail')&&$('#result').classList.contains('on'))c='#8f8a78';else if(T()||cur==='home'||$('#result').classList.contains('on'))c=v('--field1');else if(cur==='forest'){const m=getComputedStyle($('#v-forest')).backgroundImage.match(/rgba?\([^)]+\)/);c=m?m[0]:v('--card')}else c=v('--card');const el=document.querySelector('meta[name=theme-color]');if(c&&el.content!==c)el.content=c}
function applyTheme(){const t=S.settings.theme;const dark=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.body.classList.toggle('dark',dark);
  const x=festiveNow();if(x!==FESTIVE||!!document.querySelector('.snow')!==x){FESTIVE=x;document.body.classList.toggle('xmas',x);setSnow(x)}setBar()}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}

// ================= icons & nav =================
const I={
  timer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
  forest:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M8 3 3 12h3l-3 5h10l-3-5h3z"/><path d="M8 17v4M17 8a4 4 0 0 1 3 6.6V17h-6"/><path d="M17 17v4"/></svg>',
  stats:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  shop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h16l-1.5 12h-13z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke-linecap="round"/></svg>',
  prefs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" stroke-linecap="round"/></svg>',
  left:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m15 5-7 7 7 7"/></svg>',
  right:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m9 5 7 7-7 7"/></svg>',
  sound:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>',
};
const TABS=[['home','Timer','timer'],['forest','Forest','forest'],['stats','Stats','stats'],['shop','Shop','shop'],['prefs','Settings','prefs']];
$('#tabs').innerHTML=TABS.map(([id,l,ic])=>`<button class="tab" data-go="${id}" aria-label="${l}">${I[ic]}<span>${l}</span></button>`).join('');
['#fPrev','#sPrev','#cPrev'].forEach(s=>$(s).innerHTML=I.left);['#fNext','#sNext','#cNext'].forEach(s=>$(s).innerHTML=I.right);
$('#coinIcon').innerHTML=COIN;$('#fCoinIcon').innerHTML=COIN;
let cur='home';
const RENDER={home:()=>renderHome(),forest:()=>renderForest(),stats:()=>renderStats(),shop:()=>renderShop(),prefs:()=>renderSettings()};
const tabNo=v=>TABS.findIndex(t=>t[0]===v);
function enterView(v,was){const d=Math.sign(tabNo(v)-tabNo(was)),el=$('#v-'+v);fx.out('#v-'+was,d);fx.view(el,d);
  fx.stagger(v==='home'?[$('#homeHead'),...el.querySelectorAll('.tg'),$('#homeStage'),$('#modeSeg'),$('#homeTimer'),...el.querySelectorAll('.chip'),$('#plantBtn'),$('#miniGrove')]:el.querySelectorAll('.pad>*:not(.shopGrid),.shopGrid>*'),{y:16,gap:v==='home'?18:30,delay:40});
  fx.squash(`.tab[data-go=${v}] svg`);if(v==='forest')growForest(160)}
const growForest=(delay=0)=>fx.stagger('#land .t,#land .dc',{y:0,scale:.2,spring:true,gap:26,max:40,delay});
function go(v,push=true){if(!RENDER[v])v='home';const was=cur;cur=v;document.querySelectorAll('.view').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));document.querySelectorAll('.tab').forEach(e=>e.classList.toggle('on',e.dataset.go===v));RENDER[v]();setBar();if(was!==v)enterView(v,was);if(push&&location.hash!=='#'+v){try{history.replaceState(history.state,'','#'+v)}catch(e){location.hash=v}}}
fx.init({press:'button,.rowi,[data-id],.sel',seg:[['#modeSeg','button.on'],['#presets','.chip.on'],['#fSeg','button.on'],['#sSeg','button.on'],['#shopSeg','button.on'],['#themeSeg','button.on'],['#cmpUnit','button.on']],sw:[['.sw','.on',20]],
  num:['#homeTimer',['#focusTimer',fx.jump],'#coinVal','#fCoins','#shopCoins span','#sKpi b','#cmp .cmpHead b','.stepper b','#sheet .kpi b'],morph:['#plantBtn','#pauseBtn','#giveBtn','#tagName','#swapHint','#fLabel','#sLabel','#cLabel','.goalBtn b','#fTag .tn'],icon:['#ambBtn']});
$('#tabs').onclick=e=>{const b=e.target.closest('[data-go]');if(b){buzz(6);go(b.dataset.go)}};
window.addEventListener('hashchange',()=>go(location.hash.slice(1)||'home',false));

// ================= ring =================
function ringSVG(frac,knob,dim){const r=135,C=2*Math.PI*r,a=frac*2*Math.PI-Math.PI/2,kx=150+r*Math.cos(a),ky=150+r*Math.sin(a);
  return `<circle cx="150" cy="150" r="${r}" fill="none" stroke="var(--ring)" stroke-width="16"/>`+
  `<circle cx="150" cy="150" r="${r}" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-frac)}" transform="rotate(-90 150 150)" style="transition:stroke-dashoffset ${dim?'.9s linear':'.15s'}" opacity="${dim?'.95':'1'}"/>`+
  (knob?`<circle cx="${kx}" cy="${ky}" r="17" fill="#fff" stroke="rgba(0,0,0,.08)"/><circle cx="${kx}" cy="${ky}" r="6" fill="var(--brand)"/>`:'')}
const RMAX=120;
function drawHomeRing(){$('#ring').innerHTML=S.mode==='sw'?ringSVG(0,false):ringSVG(S.lastMin/RMAX,true)}
(function dragRing(){const el=$('#ring');let drag=false;
  const set=e=>{if(S.mode==='sw')return;const b=el.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;let ang=Math.atan2(y,x)+Math.PI/2;if(ang<0)ang+=2*Math.PI;let m=Math.round(ang/(2*Math.PI)*RMAX/5)*5;
    if(S.lastMin>=100&&m<30)m=RMAX;if(S.lastMin<=20&&m>90)m=10;m=Math.min(RMAX,Math.max(10,m));if(m!==S.lastMin){S.lastMin=m;buzz(4);updateHomeTime()}};
  el.addEventListener('pointerdown',e=>{drag=true;try{el.setPointerCapture(e.pointerId)}catch(_){}set(e)});
  el.addEventListener('pointermove',e=>{if(drag)set(e)});
  const end=()=>{if(drag){drag=false;save()}};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)})();

// ================= home =================
const PRESETS=[10,15,25,30,45,60];
function updateHomeTime(){const sw=S.mode==='sw';$('#modeSeg').innerHTML=[['timer','Timer'],['sw','Stopwatch']].map(([k,l])=>`<button data-mode="${k}" class="${S.mode===k?'on':''}">${l}</button>`).join('');
  $('#homeTimer').textContent=sw?'00:00':clock(S.lastMin*MIN);drawHomeRing();$('#presets').style.display=sw?'none':'';$('#swNote').style.display=sw?'':'none';$('#plantBtn').textContent=sw?'Start':'Plant';if(sw)return;
  const isP=PRESETS.includes(S.lastMin);$('#presets').innerHTML=PRESETS.map(m=>`<button class="chip ${m===S.lastMin?'on':''}" data-m="${m}">${m}</button>`).join('')+`<button class="chip ${isP?'':'on'}" data-m="c">${isP?'Custom':dur(S.lastMin)}</button>`}
$('#modeSeg').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b||b.dataset.mode===S.mode)return;S.mode=b.dataset.mode;save();buzz(6);updateHomeTime()};
$('#presets').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;buzz(6);if(b.dataset.m==='c')return customSheet();S.lastMin=+b.dataset.m;save();updateHomeTime()};
function customSheet(){openSheet(`<h3>Custom duration</h3><p class="muted">Between 1 and 180 minutes.</p><input class="field" id="cMin" type="number" inputmode="numeric" min="1" max="180" value="${S.lastMin}"><div class="btns"><button class="b2" data-x>Cancel</button><button class="b1" id="cOk">Set</button></div>`,el=>{const i=el.querySelector('#cMin');setTimeout(()=>i.focus(),300);el.querySelector('[data-x]').onclick=closeSheet;
  el.querySelector('#cOk').onclick=()=>{const v=Math.round(+i.value);if(!(v>=1&&v<=180)){toast('Choose 1 to 180 minutes');return}S.lastMin=v;save();closeSheet();updateHomeTime()}})}
function renderHome(){const sp=SP[S.selected]||SP.oak;$('#homeTree').innerHTML=treeSVG(sp.id,4,false,'sway');
  $('#swapHint').textContent=`${sp.name} · tap to change`;updateHomeTime();renderTagPill();setCoins();
  renderGoalStrip();
  renderMiniGrove()}
function renderMiniGrove(){const list=done().slice(-14);const W=400,H=70;let s=`<path d="M0 ${H} L0 46 Q100 26 200 40 T400 34 L400 ${H}Z" fill="rgba(255,255,255,.12)"/><path d="M0 ${H} L0 56 Q120 44 240 54 T400 50 L400 ${H}Z" fill="rgba(0,0,0,.08)"/>`;
  list.forEach((t,i)=>{const n=list.length,x=W/2+(i-(n-1)/2)*26+(i%2?6:-6),y=(i%2?38:44),h=i%2?30:36;s+=`<svg x="${x-h*.42}" y="${y-h*.9}" width="${h*.83}" height="${h}" viewBox="0 0 100 120">${treeG(t.sp,4,false,t.rare)}</svg>`});
  $('#miniGrove').innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet">${s}</svg>`}
function renderTagPill(){$('#tagName').textContent=tagNames(S);$('#tagPill .noph')?.remove();if(tagsOf(S).some(tagFree))$('#tagPill').insertAdjacentHTML('beforeend',NOPHONE);$('#tagPill').style.setProperty('--tagc',tagFill(S))}
$('#tagPill').onclick=()=>tagSheet();
function tagSheet(){const draw=el=>{el.querySelector('.tagList').innerHTML=S.tags.map(t=>`<button class="tagBtn ${t.n===S.tag?'on':''}" data-t="${esc(t.n)}"><i style="background:${tcol(t)}"></i>${esc(t.n)}${t.free?NOPHONE:''}</button>`).join('');
    el.querySelector('.tagList2').innerHTML=S.tags.filter(t=>t.n!==S.tag).map(t=>`<button class="tagBtn ${t.n===S.tag2?'on':''}" data-t2="${esc(t.n)}" aria-pressed="${t.n===S.tag2}"><i style="background:${tcol(t)}"></i>${esc(t.n)}${t.free?NOPHONE:''}</button>`).join('');
    el.querySelector('#t2Hint').textContent=S.tag2?`${S.tag} and ${S.tag2} will both get the full time. Your total counts it once.`:'Like listening to a language while you exercise. Pick a second tag, or leave it.'};
  openSheet(`<h3>What are you focusing on?</h3><p class="muted small">Tags group your sessions in Statistics.</p><div class="tagList"></div><h2 style="margin:20px 0 2px">At the same time</h2><p class="muted small" id="t2Hint"></p><div class="tagList2"></div><div class="btns"><button class="b2" id="mTags">Manage tags</button><button class="b1" data-x>Done</button></div>`,el=>{draw(el);
  el.querySelector('.tagList').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;S.tag=b.dataset.t;if(S.tag2===S.tag)S.tag2='';save();renderTagPill();renderTagGoals();renderBanner();draw(el);buzz(6)};el.querySelector('[data-x]').onclick=closeSheet;el.querySelector('.tagList2').onclick=e=>{const b=e.target.closest('[data-t2]');if(!b)return;S.tag2=S.tag2===b.dataset.t2?'':b.dataset.t2;save();renderTagPill();renderTagGoals();renderBanner();draw(el);buzz(6)};el.querySelector('#mTags').onclick=manageTags})}
function swatches(sel,key){return `<div class="swatches">${PALETTE.map(c=>`<button class="swc ${c===sel?'on':''}" style="background:${c}" data-pick="${key}" data-c="${c}" aria-label="Colour ${c}"></button>`).join('')}<label class="swc custom ${PALETTE.includes(sel)?'':'on'}" aria-label="Custom colour" style="${PALETTE.includes(sel)?'':`--cc:${sel}`}"><input type="color" value="${sel}" data-pick="${key}"></label></div>`}
function manageTags(){let open=null,newCol=freeColour();
  const draw=el=>{el.querySelector('#tl').innerHTML=S.tags.map((t,i)=>`<li class="tagRow"><button class="colDot" style="background:${tcol(t)}" data-open="${i}" aria-label="Change colour of ${esc(t.n)}"></button><span class="tagName">${esc(t.n)}${t.free?NOPHONE:''}</span>${S.tags.length>1?`<button class="b2 rm" data-del="${i}">Remove</button>`:''}</li>${open===i?`<li class="pickRow">${swatches(tcol(t),i)}<button class="rowi sfRow" data-free="${i}"><span><span class="lbl">Screen-free</span><span class="sub">Using another app withers the tree. Locking your phone is fine</span></span>${sw(t.free)}</button></li>`:''}`).join('');
    el.querySelector('#newDot').style.background=newCol;el.querySelector('#newPick').innerHTML=open==='new'?swatches(newCol,'new'):''};
  const setCol=(key,c,el)=>{if(!isHex(c))return;c=c.toLowerCase();if(key==='new'){newCol=c}else{const t=S.tags[+key];if(!t)return;t.col=c;t.at=Date.now();save();renderTagPill();if(cur==='stats')renderStats()}buzz(6);draw(el)};
  openSheet(`<h3>Tags</h3><p class="muted small">Tap a colour dot to change the colour or make a tag screen-free.</p><ul class="txl" id="tl"></ul>
  <div class="addRow"><button class="colDot" id="newDot" data-open="new" aria-label="Colour for new tag"></button><input class="field" id="newTag" maxlength="18" placeholder="New tag name"><button class="b1" id="addTag">Add</button></div><div id="newPick"></div>
  <div class="btns"><button class="b1" data-x>Done</button></div>`,el=>{draw(el);
  el.addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o){const k=o.dataset.open==='new'?'new':+o.dataset.open;open=open===k?null:k;draw(el);return}
    const pk=e.target.closest('button[data-pick]');if(pk){setCol(pk.dataset.pick,pk.dataset.c,el);return}
    const fr=e.target.closest('[data-free]');if(fr){const t=S.tags[+fr.dataset.free];t.free=!t.free;t.at=Date.now();save();buzz(8);draw(el);renderTagPill();return}
    const d=e.target.closest('[data-del]');if(d){const [r]=S.tags.splice(+d.dataset.del,1);S.tagsGone[r.n]=Date.now();if(S.tag===r.n)S.tag=S.tags[0].n;if(S.tag2===r.n||S.tag2===S.tag)S.tag2='';open=null;save();draw(el);renderTagPill();return}});
  el.addEventListener('change',e=>{const inp=e.target.closest('input[type=color][data-pick]');if(inp)setCol(inp.dataset.pick,inp.value,el)});
  el.querySelector('#addTag').onclick=()=>{const v=el.querySelector('#newTag').value.trim();if(!v)return toast('Type a tag name');if(S.tags.some(t=>t.n.toLowerCase()===v.toLowerCase()))return toast('That tag already exists');S.tags.push({n:v,col:newCol,at:Date.now()});save();el.querySelector('#newTag').value='';open=null;newCol=freeColour();draw(el);toast(`Added “${v}”`)};
  el.querySelector('[data-x]').onclick=()=>{closeSheet();if(cur==='prefs')renderSettings()}})}
$('#treeTap').onclick=()=>speciesSheet();
function speciesSheet(){openSheet(`<h3>Choose your tree</h3><div class="pickGrid">${SPECIES.map(s=>{const own=S.owned.includes(s.id);return `<button class="pick ${s.id===S.selected?'on':''} ${own?'':'lock'}" data-s="${s.id}"><div class="pv">${treeSVG(s.id,4,false)}</div>${s.name}${own?'':s.earn?'<div class="price" style="justify-content:center">Earn it</div>':`<div class="price" style="justify-content:center">${COIN}${s.price}</div>`}</button>`}).join('')}</div><p class="muted small" style="text-align:center;margin-top:12px">Locked trees can be bought in the Shop.</p>`,el=>{
  el.querySelector('.pickGrid').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const id=b.dataset.s;if(!S.owned.includes(id)){closeSheet();go('shop');setTimeout(()=>treeDetail(id),350);return}S.selected=id;save();buzz(8);closeSheet();renderHome();fx.squash('#homeTree svg')}})}
$('#coinPill').onclick=()=>txSheet();$('#shopCoins').onclick=()=>txSheet();
function txSheet(){const earned=S.tx.filter(t=>t.a>0).reduce((a,t)=>a+t.a,0),spent=-S.tx.filter(t=>t.a<0).reduce((a,t)=>a+t.a,0);
  openSheet(`<h3>Coins</h3><div class="grid2"><div class="kpi"><b>${S.coins}</b><span>Balance</span></div><div class="kpi"><b>${earned}</b><span>Earned · ${spent} spent</span></div></div><p class="muted small">You earn 1 coin per minute of completed focus, plus a 20% bonus for sessions of 60 minutes or more.</p><h2 style="margin-top:14px">History</h2>${S.tx.length?`<ul class="txl">${S.tx.slice(0,100).map(t=>`<li><span>${esc(t.l)}<br><span class="muted small">${fmtD(t.t,{day:'numeric',month:'short'})} · ${fmtT(t.t)}</span></span><b class="${t.a>0?'pos':'neg'}">${t.a>0?'+':''}${t.a}</b></li>`).join('')}</ul>`:'<div class="empty">No transactions yet. Finish a session to earn your first coins.</div>'}<div class="btns"><button class="b1" data-x>Close</button></div>`,el=>el.querySelector('[data-x]').onclick=closeSheet)}

// ================= focus session engine (real elapsed time) =================
let tickI=null,doneT=null,lastStage=-1,quoteI=null,lastTick='';
const T=()=>S.timer;
const elapsed=t=>Math.max(0,(t.pausedAt??Date.now())-t.start-t.pausedTotal);
const endAt=t=>t.start+t.pausedTotal+t.planned;
const stageFor=p=>p<.1?0:p<.3?1:p<.55?2:p<.8?3:4;
$('#plantBtn').onclick=async()=>{Snd.ac();if(T())return showFocus();
  S.timer={sf:tagsOf(S).some(tagFree),tag2:S.tag2,combo:comboLeft()>0,sp:S.selected,tag:S.tag,mode:S.mode==='sw'?'sw':'timer',planned:S.mode==='sw'?SWMAX:S.lastMin*MIN,start:Date.now(),pausedAt:null,pausedTotal:0,lastSeen:Date.now(),hiddenAt:null};save();
  Snd.play('plant');buzz(20);showFocus();Snd.ambient(S.settings.ambient);
  if(T().sf)await sfWatch(true);
  if(S.settings.notify&&'Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch(e){}}};
function showFocus(){const t=T();if(!t)return;const entering=!$('#focus').classList.contains('on');$('#focus').classList.add('on');$('#tabs').classList.add('hide');lastStage=-1;lastTick='';$('#fRing').innerHTML=ringSVG(0,false,true);setBar();
  renderFTag();
  $('#pauseBtn').style.display=S.settings.allowPause?'':'none';$('#ambBtn').innerHTML=S.settings.ambient==='off'?I.mute:I.sound;
  const QL=FESTIVE?[...XQUOTES,...QUOTES]:QUOTES;let qi=Math.floor(Math.random()*QL.length);const q=$('#quote');q.textContent=QL[qi];clearInterval(quoteI);quoteI=setInterval(()=>{q.style.opacity=0;setTimeout(()=>{qi=(qi+1)%QL.length;q.textContent=QL[qi];q.style.opacity=1},500)},20000);
  setCoins();tick();clearInterval(tickI);tickI=setInterval(tick,250);schedule();
  if(entering){fx.from('#focusStage','#homeStage',{d:620});fx.from('#focusTimer','#homeTimer',{d:620});fx.stagger(['.focusTop','#quote','#focusMeta','#focus .row'].map(q=>$(q)),{delay:180,gap:70,y:22});
    if(Date.now()-t.start<900){fx.a($('#focusTree svg'),[{opacity:0,scale:.2},{opacity:0,scale:.2,offset:.55},{opacity:1,scale:1}],{d:900,easing:fx.SP});fx.arc('#plantBtn','#focusTree',SEED,{size:26,lift:70,d:620,land:false}).then(()=>fx.squash('#focusStage .disc'))}}}
const SEED='<svg viewBox="0 0 24 24"><path d="M12 2c6 5 7 13 0 20C5 15 6 7 12 2z" fill="#8a6643"/><path d="M12 5c2 4 2 9 0 14" stroke="#c9a071" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
function renderFTag(){const t=T();if(t)$('#fTag').innerHTML=`<span class="dot" style="background:${tagFill(t)};width:10px;height:10px;border-radius:50%"></span><span class="tn">${esc(tagNames(t))}</span><span class="swI">${I.right}</span>`}
// Switch tags without stopping. t.cuts = [{e:focused ms so far, w:clock time, tag, tag2}], one entry per stretch
function timerParts(t,end,focusMs){const c=t.cuts||[];if(!c.length)return [];return c.map((k,i)=>{const n=c[i+1],a=Math.min(k.e,focusMs),b=n?Math.min(n.e,focusMs):focusMs;return {start:k.w,end:Math.min(end,n?n.w:end),focusMs:b-a,tag:k.tag,...(k.tag2?{tag2:k.tag2}:{})}}).filter(p=>p.focusMs>0&&p.end>p.start)}
function switchTags(tag,tag2){const t=T();if(!t)return;const e=elapsed(t),c=t.cuts||(t.cuts=[{e:0,w:t.start,tag:t.tag,tag2:t.tag2||''}]),last=c[c.length-1],same=(a,b)=>[a.tag,a.tag2||''].sort().join('|')===[b.tag,b.tag2||''].sort().join('|');
  if(e-last.e<5000){last.tag=tag;last.tag2=tag2}else c.push({e,w:Date.now(),tag,tag2});
  if(c.length>1&&same(c[c.length-1],c[c.length-2]))c.pop();
  t.tag=tag;t.tag2=tag2;t.sf=tagsOf(t).some(tagFree);save();if(t.sf)sfWatch(true);lastTick='';renderFTag();tick()}
$('#fTag').onclick=()=>{const t=T();if(!t)return;buzz(6);let on=tagsOf(t);const names=[...new Set([...on,...S.tags.map(x=>x.n)])];
  openSheet(`<h3>Switch tags</h3><p class="muted small">The timer keeps going. Tap to turn a tag on or off, up to two at once. Each tag only gets the time it was on.</p><div class="tagList" id="swL"></div><div class="btns"><button class="b2" data-x>Cancel</button><button class="b1" id="swOk">Switch</button></div>`,el=>{
   const draw=()=>{const now=T();if(!now)return;const f=elapsed(now),m=now.cuts?tagMs(timerParts(now,Date.now()+1,f)):Object.fromEntries(tagsOf(now).map(n=>[n,f]));
     el.querySelector('#swL').innerHTML=names.map(n=>`<button class="tagBtn ${on.includes(n)?'on':''}" data-s="${esc(n)}" aria-pressed="${on.includes(n)}"><i style="background:${tagColor(n)}"></i>${esc(n)}${m[n]>=MIN?`<small class="muted">${dur(Math.floor(m[n]/MIN))}</small>`:''}${tagFree(n)?NOPHONE:''}</button>`).join('');el.querySelector('#swOk').disabled=!on.length};draw();
   el.querySelector('#swL').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const n=b.dataset.s;if(on.includes(n))on=on.filter(x=>x!==n);else if(on.length>1)return toast('Two at most. Turn one off first');else on=[...on,n];buzz(6);draw()};
   el.querySelector('[data-x]').onclick=closeSheet;
   el.querySelector('#swOk').onclick=()=>{if(!on.length)return;closeSheet();if(!T())return;switchTags(on[0],on[1]||'');toast(`Now on ${on.join(' + ')}`)}})};
function schedule(){clearTimeout(doneT);const t=T();if(!t||t.pausedAt)return;doneT=setTimeout(tick,Math.max(0,endAt(t)-Date.now())+30)}
function tick(){const t=T();if(!t)return;const sw=isSW(t),e=elapsed(t),p=Math.min(1,e/(sw?SWFULL:t.planned));
  if(!t.pausedAt&&Date.now()>=endAt(t)){if(t.sfWait||(t.sf&&document.hidden&&!SF.lock))return;return complete()}
  const key=(sw?Math.floor(e/1000):Math.ceil((t.planned-e)/1000))+(t.pausedAt?'p':'');if(key===lastTick)return;lastTick=key;
  $('#focusTimer').textContent=sw?clock(Math.floor(e/1000)*1000):clock(t.planned-e);$('#fRing').lastElementChild.style.strokeDashoffset=2*Math.PI*135*(1-(sw?(e%(60*MIN))/(60*MIN):p));$('#focus').classList.toggle('paused',!!t.pausedAt);
  const st=stageFor(p);if(st!==lastStage){const tb=$('#focusTree');tb.innerHTML=treeSVG(t.sp,st,false);if(lastStage>=0){fx.squash(tb.querySelector('svg'));fx.glow('#focusStage .disc','#ffe08a',{d:2200});buzz(10)}lastStage=st}
  $('#focusMeta').textContent=sw?`${STAGE_NAMES[st]} · ${SP[t.sp].name} · Stopwatch`:`${STAGE_NAMES[st]} · ${SP[t.sp].name} · ${dur(t.planned/MIN)} session`;
  if(t.sf)$('#focusMeta').textContent='Screen-free: lock your phone or stay here';if(t.combo)$('#focusMeta').textContent+=' · 1.5× combo';const inCancel=e<10000&&!t.pausedAt;$('#giveBtn').textContent=inCancel?`Cancel (${Math.ceil((10000-e)/1000)})`:sw?'Stop':'Give up';
  $('#pauseBtn').textContent=t.pausedAt?'Resume':'Pause';}
function stopLoops(){clearInterval(tickI);clearTimeout(doneT);clearInterval(quoteI);tickI=null;Snd.stopAmb()}
function hideFocus(){stopLoops();if($('#focus').classList.contains('on')&&!$('#result').classList.contains('on'))fx.from('#homeStage','#focusStage',{d:520});$('#focus').classList.remove('on');$('#tabs').classList.remove('hide')}
$('#pauseBtn').onclick=()=>{const t=T();if(!t)return;buzz(10);if(t.pausedAt){t.pausedTotal+=Date.now()-t.pausedAt;t.pausedAt=null;Snd.ambient(S.settings.ambient);toast('Resumed')}else{t.pausedAt=Date.now();Snd.stopAmb();toast('Paused. Your tree is waiting.')}save();schedule();tick()};
$('#giveBtn').onclick=async()=>{const t=T();if(!t)return;const e=elapsed(t);
  if(e<10000&&!t.pausedAt){S.timer=null;save();hideFocus();toast('Session cancelled. Nothing was planted.');renderHome();return}
  if(isSW(t)){if(e<MIN){const d=await ask({title:'Stop now?',body:"Sessions under 1 minute are too short to plant a tree. Stop and discard this one?",ok:'Discard',cancel:'Keep going',danger:true});if(d&&T()){S.timer=null;save();hideFocus();toast('Stopwatch stopped. Nothing was planted.');renderHome()}return}
    return complete(Date.now())}
  const ok=await ask({title:'Give up?',body:`Your ${SP[t.sp].name.toLowerCase()} will wither and you won't earn coins. You've focused for ${clock(e)}.`,ok:'Give up',cancel:'Keep growing',danger:true});
  if(ok&&T())fail('gave up',Date.now())};
$('#ambBtn').onclick=()=>{const o=['off','rain','stream','wind'];S.settings.ambient=o[(o.indexOf(S.settings.ambient)+1)%o.length];save();$('#ambBtn').innerHTML=S.settings.ambient==='off'?I.mute:I.sound;
  const t=T();if(t&&!t.pausedAt)Snd.ambient(S.settings.ambient);else Snd.stopAmb();toast(S.settings.ambient==='off'?'Ambient sound off':`Ambient: ${S.settings.ambient}`)};
let newTreeId=null;
function record(t,status,endT,focusMs,reason){const min=isSW(t)?focusMs/MIN:t.planned/MIN;const combo=status==='done'&&t.combo&&min>=10;const coins=status==='done'?Math.floor(coinsFor(min)*(combo?1.5:1)):0;const rare=status==='done'?rollRare(min):null;
  const s={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),sp:t.sp,tag:t.tag,...(t.tag2?{tag2:t.tag2}:{}),mode:isSW(t)?'sw':'timer',start:t.start,end:endT,planned:min,focusMs,status,coins,reason:reason||'',...(combo?{combo:true}:{}),...(rare?{rare}:{})};
  const ps=timerParts(t,endT,focusMs);if(ps.length>1)setParts(s,ps);else if(ps.length){s.tag=ps[0].tag;s.tag2=ps[0].tag2||''}
  S.sessions.push(s);if(coins){S.coins+=coins;S.tx.unshift({t:Date.now(),a:coins,l:`${SP[t.sp].name} grown · ${dur(min)}${combo?' · combo ×1.5':''}`})}S.timer=null;save();return s}
function complete(at){const t=T();if(!t)return;if(sheetOpen())closeSheet();const sw=isSW(t),fm=sw?Math.min(t.planned,elapsed(t)):t.planned,end=sw&&at?at:endAt(t);const ctx=preCtx();const s=record(t,'done',end,fm);const rw=sessionRewards(s,ctx);newTreeId=s.id;hideFocus();Snd.play('done');buzz([30,60,30]);notify(s);showResult(s,rw)}
function fail(reason,at){const t=T();if(!t)return;const fm=Math.min(t.planned,Math.max(0,(at??Date.now())-t.start-t.pausedTotal));const s=record(t,'dead',at??Date.now(),fm,reason);hideFocus();Snd.play('fail');buzz(60);showResult(s)}
function notify(s){if(!S.settings.notify)return;
  if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){const o={body:`${dur(s.planned)} of ${tagNames(s)} done. +${s.coins} coins.`,icon:'icons/icon-192.png',tag:'stillwood-done'};
    (navigator.serviceWorker?navigator.serviceWorker.getRegistration():Promise.resolve(null)).then(r=>r?r.showNotification('Your tree has grown',o):new Notification('Your tree has grown',o)).catch(()=>{})}}
// Time per tag, when a session had more than one. Two tags on at once each count the full time, as in Stats
function tagSplit(s){const e=Object.entries(tagMs(partsOf(s))).sort((a,b)=>b[1]-a[1]);if(e.length<2)return '';
  return `<div class="tagSplit" aria-label="Time for each tag">${e.map(([n,ms])=>`<span><i style="background:${tagColor(n)}"></i>${esc(n)} <b>${ms<MIN?clock(ms):durMs(ms)}</b></span>`).join('')}</div>`}
function showResult(s,rw){rw=rw||{ex:[],bonus:0};const total=s.coins+rw.bonus;const r=$('#result'),ok=s.status==='done',sp=SP[s.sp];r.classList.toggle('fail',!ok);
  r.innerHTML=ok?`<div class="bigTree pop-in">${treeSVG(s.sp,4,false,'',s.rare)}</div><h1>${s.rare?`A rare ${RARE[s.rare].name} ${esc(sp.name)}!`:`Your ${esc(sp.name)} has grown!`}</h1><div>${dur(s.planned)} of focus added to your forest</div>${tagSplit(s)}<div class="reward" id="rw">+${total} ${COIN}</div>${rw.ex.length?`<div class="extras">${rw.ex.map(x=>`<span class="ex ${x.c}">${esc(x.t)}</span>`).join('')}</div>`:''}<div class="row"><button class="solid" id="rAgain">Plant again</button><button class="ghost" id="rForest">See forest</button></div>`
  :`<div class="bigTree">${treeSVG(s.sp,3,true)}</div><h1>Your tree withered</h1><div>${s.reason==='left'?'You used another app':'You gave up'} after ${clock(s.focusMs)} of focus.</div><div class="row"><button class="solid" id="rAgain">Try again</button><button class="ghost" id="rForest">Close</button></div>`;
  r.classList.add('on');fx.a(r.querySelector('.bigTree'),ok?[{scale:.3,opacity:0},{scale:'1.12 .9',opacity:1,offset:.5},{scale:'.94 1.08',offset:.75},{scale:1}]:[{scale:1.06,opacity:0},{scale:1,opacity:1}],{d:ok?820:600,easing:'ease-out'});fx.stagger(r.querySelectorAll('h1,h1+div,.tagSplit>span,.reward,.ex,.row>button'),{delay:320,gap:80,spring:ok});
  if(ok){if(s.rare||rw.ex.length)setTimeout(()=>r.classList.contains('on')&&fx.glow('#rw','#ffe08a',{d:2000,pad:8}),900)}setBar();if(ok){leaves(s.rare?40:26);if(s.rare||rw.ex.length)setTimeout(()=>Snd.play('coin'),700)}
  const close=(to)=>{r.classList.remove('on');if(cur===to){RENDER[to]();fx.view('#v-'+to)}go(to);if(ok){const from=S.coins-total;setCoins(from);const target=to==='home'?$('#coinPill'):null;if(target)flyCoins($('#rw'),target);else Snd.play('coin')}};
  r.querySelector('#rAgain').onclick=()=>close('home');r.querySelector('#rForest').onclick=()=>close(ok?'forest':'home')}
document.addEventListener('visibilitychange',()=>{const t=T();if(!t)return;
  if(document.hidden){t.hiddenAt=Date.now();t.lastSeen=t.hiddenAt;save();if(t.sf)sfHide();return}
  // Leaving the app or locking the screen never harms the tree: the timer keeps running on real time.
  const h=t.hiddenAt;t.hiddenAt=null;save();if(t.sf&&sfReturn(t,h))return;tick();schedule()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){const was=FESTIVE;applyTheme();if(was!==FESTIVE)RENDER[cur]()}});
window.addEventListener('pagehide',()=>{const t=T();if(t){t.lastSeen=Date.now();save()}});
function restore(){const t=T();if(!t)return;if(t.pausedAt)return showFocus();
  const h=t.sfWait||t.hiddenAt||(t.sf&&t.lastSeen);t.hiddenAt=null;t.sfWait=null;
  if(t.sf){if(h&&Date.now()-h>SF_GRACE)t.sfWait=h;sfWatch(false)}showFocus();if(t.sfWait)sfAsk(t)}

// ================= forest =================
const F={kind:'day',off:0};
$('#fSeg').innerHTML=['day','week','month','year'].map(k=>`<button data-k="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('');
$('#fSeg').onclick=e=>{const b=e.target.closest('[data-k]');if(b){F.kind=b.dataset.k;F.off=0;renderForest();fx.stagger(['#fSum'].map($));growForest()}};
const fMove=d=>{F.off+=d;renderForest();fx.view('#land',d,{dist:90});fx.view('#fSum',d);growForest(60)};
$('#fPrev').onclick=()=>fMove(-1);$('#fNext').onclick=()=>{if(F.off<0)fMove(1)};
function tileOrder(N){const c=(N-1)/2,a=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)a.push([i,j,(i-c)**2+(j-c)**2+((i*7+j*13)%5)*.08]);return a.sort((x,y)=>x[2]-y[2])}
function renderForest(){renderLevelCard();document.querySelectorAll('#fSeg button').forEach(b=>b.classList.toggle('on',b.dataset.k===F.kind));
  const r=range(F.kind,F.off);$('#fLabel').textContent=r.label;$('#fNext').disabled=F.off>=0;
  const all=S.sessions.filter(s=>inR(s,r)).sort((a,b)=>a.start-b.start),ok=all.filter(s=>s.status==='done'),dead=all.filter(s=>s.status==='dead');
  const mins=ok.reduce((a,s)=>a+s.focusMs,0);
  $('#fSum').innerHTML=ok.length?`${ok.length} tree${ok.length>1?'s':''} · ${durMs(mins)} focused`+(dead.length?` · <span class="muted">${dead.length} withered</span>`:''):`<span class="muted">${dead.length?`${dead.length} withered, none grown yet`:'No trees planted in this period yet'}</span>`;
  const items=(S.showDead?all:ok).map(s=>({s}));const dec=S.decorShown.map(id=>({d:id}));
  const N=Math.max(4,Math.ceil(Math.sqrt((items.length+dec.length)*1.25)));const ord=tileOrder(N);const pos=[];
  items.forEach((it,k)=>pos.push([ord[k],it]));dec.forEach((it,k)=>pos.push([ord[ord.length-1-k*2]||ord[ord.length-1-k],it]));
  const tw=64,th=32,side=16;let g='';const W=N*tw/2;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=(i-j)*tw/2,y=(i+j)*th/2;g+=`<polygon points="${x},${y} ${x+tw/2},${y+th/2} ${x},${y+th} ${x-tw/2},${y+th/2}" fill="${(i+j)%2?'var(--grass)':'var(--grass2)'}"/>`}
  const base=`<polygon points="${-W},${N*th/2} 0,${N*th} 0,${N*th+side} ${-W},${N*th/2+side}" fill="var(--grassSide)"/><polygon points="0,${N*th} ${W},${N*th/2} ${W},${N*th/2+side} 0,${N*th+side}" fill="var(--grassSide2)"/>`;
  pos.sort((a,b)=>(a[0][0]+a[0][1])-(b[0][0]+b[0][1]));
  const tsz=Math.min(62,56*4/N+22);
  const objs=pos.map(([[i,j],it])=>{const cx=(i-j)*tw/2,cy=(i+j+1)*th/2;const w=tsz*.83,h=tsz;
    if(it.d)return `<svg class="dc" x="${cx-w/2}" y="${cy-h*.9}" width="${w}" height="${h}" viewBox="0 0 100 120">${decorG(it.d)}</svg>`;
    const s=it.s;return `<g class="t ${s.id===newTreeId?'new':''}" data-id="${s.id}"><rect x="${cx-w/2}" y="${cy-h*.9}" width="${w}" height="${h}" fill="transparent"/><svg x="${cx-w/2}" y="${cy-h*.9}" width="${w}" height="${h}" viewBox="0 0 100 120">${treeG(s.sp,s.status==='done'?4:3,s.status==='dead',s.rare)}</svg></g>`}).join('');
  $('#land').innerHTML=`<svg viewBox="${-W-10} ${-tsz} ${2*W+20} ${N*th+side+tsz+10}" preserveAspectRatio="xMidYMid meet">${biomeBack(W,N,th,side,tsz)}<ellipse cx="0" cy="${N*th/2+side+6}" rx="${W*1.05}" ry="${N*th/2}" fill="#000" opacity=".06"/>${base}${g}${objs}</svg>`;
  newTreeId=null;
  $('#fDead').innerHTML=dead.length?`<h2>Withered trees (${dead.length})</h2><button class="rowi" id="sdTog" style="background:var(--card2);border-radius:16px;margin-bottom:10px"><span class="lbl">Show withered trees in forest</span>${sw(S.showDead)}</button><div class="deadRow">${dead.map(s=>`<button data-id="${s.id}" aria-label="Withered ${SP[s.sp].name}">${treeSVG(s.sp,3,true)}</button>`).join('')}</div>`:'';
  const tg=$('#sdTog');if(tg)tg.onclick=()=>{S.showDead=!S.showDead;save();renderForest()}}
$('#land').onclick=e=>{const g=e.target.closest('[data-id]');if(g){buzz(6);sessionSheet(g.dataset.id)}};
$('#fDead').addEventListener('click',e=>{const g=e.target.closest('.deadRow [data-id]');if(g)sessionSheet(g.dataset.id)});
function sessionSheet(id){const s=S.sessions.find(x=>x.id===id);if(!s)return;const sp=SP[s.sp],ok=s.status==='done';
  openSheet(`<div style="display:flex;gap:14px;align-items:center"><div style="width:90px;height:100px;flex:none">${treeSVG(s.sp,ok?4:3,!ok,'',s.rare)}</div><div><h3>${s.rare?RARE[s.rare].name+' ':''}${esc(sp.name)}</h3><div class="muted" style="font-weight:800">${ok?'Grown successfully':'Withered'}</div></div></div>
  <div class="kv"><span>Date</span><b>${fmtD(s.start,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</b><span>Time</span><b>${fmtT(s.start)} – ${fmtT(s.end)}</b><span>Mode</span><b>${s.manual?'Added by hand':s.mode==='sw'?'Stopwatch':'Timer · '+dur(s.planned)}</b><span>Focused</span><b>${clock(s.focusMs)}</b><span>Tag</span><b><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${tagFill(s)};margin-right:6px"></span>${esc(tagNames(s))}</b>${s.parts?Object.entries(tagMs(s.parts)).map(([n,v])=>`<span>${esc(n)}</span><b>${clock(v)}</b>`).join(''):''}<span>Coins</span><b>${s.coins?'+'+s.coins:'0'}</b>${ok?'':`<span>Reason</span><b>${s.reason==='left'?'Used another app':'Gave up'}</b>`}</div><div class="btns"><button class="b2" id="sEdit">Edit</button><button class="b1" data-x>Close</button></div>`,el=>{el.querySelector('[data-x]').onclick=closeSheet;el.querySelector('#sEdit').onclick=()=>editSession(id)})}

// Log something done away from the timer. Same time, tree and coins as a live session, but no chest, rare tree or combo
function addSession(){const now=Date.now(),day=F.kind==='day'?addDays(sod(now),F.off):sod(now),m0=Math.min(180,S.lastMin),st=new Date(now-m0*MIN),iso=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
  const opt=(v,n,on)=>`<option value="${esc(v)}" ${on?'selected':''}>${esc(n)}</option>`,own=S.owned.filter(x=>SP[x]);
  openSheet(`<h3>Add a session</h3><p class="muted small">For time you spent without the timer. It earns normal coins, but no chest, rare tree or combo.</p>
   <div class="two"><label class="fl">Date<input class="field" id="aDay" type="date" min="${iso(addDays(sod(now),-365))}" max="${iso(now)}" value="${iso(day===sod(now)?st:day)}"></label><label class="fl">Started at<input class="field" id="aTime" type="time" value="${pad(st.getHours())}:${pad(st.getMinutes())}"></label></div>
   <label class="fl">Minutes<input class="field" id="aMin" type="number" inputmode="numeric" min="1" max="180" value="${m0}"></label>
   <label class="fl">Tag<select class="field" id="aTag">${S.tags.map(t=>opt(t.n,t.n,t.n===S.tag)).join('')}</select></label>
   <label class="fl">At the same time<select class="field" id="aTag2">${opt('','Nothing else',!S.tag2)}${S.tags.map(t=>opt(t.n,t.n,t.n===S.tag2)).join('')}</select></label>
   <label class="fl">Tree<select class="field" id="aSp">${own.map(x=>opt(x,SP[x].name,x===S.selected)).join('')}</select></label>
   <div class="btns"><button class="b2" data-x>Cancel</button><button class="b1" id="aOk">Add</button></div>`,el=>{const v=i=>el.querySelector(i).value;el.querySelector('[data-x]').onclick=closeSheet;
   el.querySelector('#aOk').onclick=()=>{const min=Math.round(+v('#aMin')),d=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v('#aDay')),h=/^(\d\d):(\d\d)/.exec(v('#aTime'));
     if(!d||!h)return toast('Choose a date and start time');if(!(min>=1&&min<=180))return toast('Enter 1 to 180 minutes');
     const start=new Date(+d[1],+d[2]-1,+d[3],+h[1],+h[2]).getTime(),end=start+min*MIN;
     if(end>Date.now())return toast('That session would end in the future');if(start<addDays(sod(Date.now()),-365))return toast('Choose a date in the last year');
     const hit=done().find(s=>s.start<end&&s.end>start);if(hit)return toast(`You already have a session at ${fmtT(hit.start)} – ${fmtT(hit.end)}`);
     const t=T();if(t&&end>t.start)return toast('That overlaps the session running now');
     const tag=v('#aTag'),t2=v('#aTag2'),sp=v('#aSp'),coins=coinsFor(min);
     const s={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),sp,tag,...(t2&&t2!==tag?{tag2:t2}:{}),mode:'timer',manual:true,start,end,planned:min,focusMs:min*MIN,status:'done',coins,reason:'',at:Date.now()};
     S.sessions.push(s);S.sessions.sort((a,b)=>a.start-b.start);S.coins+=coins;S.tx.unshift({t:Date.now(),a:coins,l:`${SP[sp].name} added by hand · ${dur(min)}`});save();
     newTreeId=s.id;F.kind='day';F.off=Math.round((sod(start)-sod(Date.now()))/864e5);closeSheet();setCoins();renderForest();buzz(12);toast(`Added ${dur(min)} · +${coins} coins`);checkAch()}})}
$('#addBtn').onclick=()=>{buzz(6);addSession()};

// Fix a session after the fact: change its tag, shorten it (forgot to stop), or delete it
function editSession(id){const s=S.sessions.find(x=>x.id===id);if(!s)return;const ok=s.status==='done',max=Math.max(1,Math.round(s.focusMs/MIN)),tags=[...new Set([...tagsOf(s),...S.tags.map(t=>t.n)])];
  const refund=n=>{const a=Math.min(n,S.coins);if(a>0){S.coins-=a;S.tx.unshift({t:Date.now(),a:-a,l:'Session corrected'})}};
  const finish=m=>{save();closeSheet();RENDER[cur]();setCoins();toast(m)};
  openSheet(`<h3>Edit session</h3><p class="muted small">${fmtD(s.start,{weekday:'long',day:'numeric',month:'long'})}, ${fmtT(s.start)}</p>
   ${partsOf(s).map(p=>`${s.parts?`<p class="partH">${fmtT(p.start)} – ${fmtT(p.end)}</p>`:''}<label class="fl">Tag<select class="field eTag">${tags.map(t=>`<option ${t===p.tag?'selected':''}>${esc(t)}</option>`).join('')}</select></label>
   <label class="fl">At the same time<select class="field eTag2"><option value="">Nothing else</option>${tags.map(t=>`<option value="${esc(t)}" ${t===p.tag2?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}
   ${ok?`<label class="fl">Minutes focused<input class="field" id="eMin" type="number" inputmode="numeric" min="1" max="${max}" value="${max}"></label><p class="muted small">Forgot to stop? Enter the time you really did. You can shorten a session but not lengthen it, and its coins adjust to match.</p>`:''}
   <div class="btns"><button class="b2" data-x>Cancel</button><button class="b1" id="eOk">Save</button></div><button class="delLink" id="eDel">Delete session</button>`,el=>{
   el.querySelector('[data-x]').onclick=closeSheet;
   el.querySelector('#eOk').onclick=()=>{if(ok){const m=Math.round(+el.querySelector('#eMin').value);if(!(m>=1&&m<=max))return toast(`Enter 1 to ${max} minutes`);
      if(m<max){const c=Math.floor(coinsFor(m)*(s.combo?1.5:1));s.end=s.start+Math.round((s.end-s.start)*m*MIN/s.focusMs);s.focusMs=m*MIN;s.planned=m;if(c<s.coins){refund(s.coins-c);s.coins=c}}}
     const T1=el.querySelectorAll('.eTag'),T2=el.querySelectorAll('.eTag2');partsOf(s).forEach((p,i)=>{p.tag=T1[i].value;p.tag2=T2[i].value===p.tag?'':T2[i].value});
     if(s.parts){let left=s.focusMs;const ps=[];s.parts.forEach(p=>{if(left<=0)return;if(p.focusMs>left){p.end=p.start+Math.round((p.end-p.start)*left/p.focusMs);p.focusMs=left}left-=p.focusMs;ps.push(p)});setParts(s,ps);s.end=ps[ps.length-1].end}
     s.at=Date.now();finish('Session updated')};
   el.querySelector('#eDel').onclick=async()=>{const y=await ask({title:'Delete this session?',body:`It will be removed from your forest and statistics${s.coins?`, along with the ${s.coins} coins it earned`:''}.`,ok:'Delete',danger:true});
     if(y){S.sessions=S.sessions.filter(x=>x.id!==id);S.gone[id]=Date.now();refund(s.coins||0);finish('Session deleted')}}})}

// ================= statistics =================
const ST={kind:'week',off:0,cal:0};
$('#sSeg').innerHTML=['day','week','month','year'].map(k=>`<button data-k="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('');
$('#sSeg').onclick=e=>{const b=e.target.closest('[data-k]');if(b){ST.kind=b.dataset.k;ST.off=0;renderStats()}};
const sMove=d=>{ST.off+=d;renderStats();fx.view('#sKpi',d);fx.view('#sChart',d)},cMove=d=>{ST.cal+=d;renderCal();fx.view('#cal',d,{dist:70})};
$('#sPrev').onclick=()=>sMove(-1);$('#sNext').onclick=()=>{if(ST.off<0)sMove(1)};
$('#cPrev').onclick=()=>cMove(-1);$('#cNext').onclick=()=>{if(ST.cal<0)cMove(1)};
function buckets(r,kind){const b=[];let t=r.a;
  if(kind==='day')for(let h=0;h<24;h++)b.push({a:r.a+h*3600000,b:r.a+(h+1)*3600000,l:h%6===0?pad(h):''});
  else if(kind==='year')for(let m=0;m<12;m++)b.push({a:som(r.a,m),b:som(r.a,m+1),l:fmtD(som(r.a,m),{month:'narrow'})});
  else while(t<r.b){const n=addDays(t,1),d=new Date(t);b.push({a:t,b:n,l:kind==='week'?fmtD(t,{weekday:'narrow'}):(d.getDate()===1||d.getDate()%5===0?String(d.getDate()):'')});t=n}
  const ok=done();b.forEach(k=>{k.v=0;k.n=0;k.tags={};ok.forEach(s=>{const o=ovl(s,k.a,k.b);if(o>0){k.v+=o/MIN;k.n++;partsOf(s).forEach(p=>{const q=ovl(p,k.a,k.b);if(q>0)tagsOf(p).forEach(n=>k.tags[n]=(k.tags[n]||0)+q/MIN)})}})});return b}
function sumMin(r){return done().filter(s=>inR(s,r)).reduce((a,s)=>a+s.focusMs,0)/MIN}
function delta(c,p){if(!p&&!c)return '';if(!p)return '<i class="up">New</i>';const d=Math.round((c-p)/p*100);return d===0?'<i>Same as before</i>':`<i class="${d>0?'up':'down'}">${d>0?'▲':'▼'} ${Math.abs(d)}% vs previous</i>`}
let chartData=[];
function renderStats(){document.querySelectorAll('#sSeg button').forEach(b=>b.classList.toggle('on',b.dataset.k===ST.kind));
  const r=range(ST.kind,ST.off),pr=range(ST.kind,ST.off-1);$('#sLabel').textContent=r.label;$('#sNext').disabled=ST.off>=0;
  const inr=S.sessions.filter(s=>inR(s,r)),ok=inr.filter(s=>s.status==='done'),bad=inr.length-ok.length;const m=sumMin(r),pm=sumMin(pr);
  const pok=done().filter(s=>inR(s,pr)).length;const rate=inr.length?Math.round(ok.length/inr.length*100):0;
  $('#sKpi').innerHTML=`<div class="kpi"><b>${dur(m)}</b><span>Focus time</span><br>${delta(m,pm)}</div><div class="kpi"><b>${ok.length}</b><span>Trees planted</span><br>${delta(ok.length,pok)}</div><div class="kpi"><b>${inr.length?rate+'%':'–'}</b><span>Success rate</span><br><i>${ok.length} grown · ${bad} withered</i></div><div class="kpi"><b>${ok.reduce((a,s)=>a+s.coins,0)}</b><span>Coins earned</span><br><i>${inr.length} session${inr.length===1?'':'s'}</i></div>`;
  chartData=buckets(r,ST.kind);chartSel=null;drawChart();fx.grow('#sChart rect.br','y',{gap:14});
  const by=(key,lab,col)=>{const mp={};ok.flatMap(s=>key==='tag'?partsOf(s):[s]).forEach(s=>(key==='tag'?tagsOf(s):[s[key]]).forEach(k=>mp[k]=(mp[k]||0)+s.focusMs/MIN));const e=Object.entries(mp).sort((a,b)=>b[1]-a[1]);if(!e.length)return '<div class="empty">No completed sessions in this period.</div>';const mx=e[0][1];
    return e.map(([k,v])=>`<div class="hbar"><span class="lab">${esc(lab(k))}</span><div class="tr"><div style="width:${v/mx*100}%;background:${col(k)}"></div></div><span class="v">${dur(v)}</span></div>`).join('')};
  $('#sTags').innerHTML=by('tag',k=>k,k=>tagColor(k))+(ok.some(s=>partsOf(s).some(p=>p.tag2))?'<p class="hint">Sessions with two tags count in full for both</p>':'');$('#sTrees').innerHTML=by('sp',k=>(SP[k]||SP.oak).name,k=>(SP[k]||SP.oak).leaf2);
  renderWrapCard();renderCal();renderCompare();renderGoalStats();for(const q of ['#sTags','#sTrees'])fx.seen(q,el=>fx.grow(el.querySelectorAll('.tr div')));
  const all=S.sessions,okA=done(),tot=okA.reduce((a,s)=>a+s.focusMs,0)/MIN;const days={};okA.forEach(s=>{const d=sod(s.start);days[d]=(days[d]||0)+s.focusMs/MIN});
  const best=Object.entries(days).sort((a,b)=>b[1]-a[1])[0];let streak=0,d=sod(Date.now());if(!days[d])d=addDays(d,-1);while(days[d]){streak++;d=addDays(d,-1)}
  $('#sAll').innerHTML=[[dur(tot),'Total focus time'],[all.length,'Total sessions'],[okA.length,'Successful · trees planted'],[all.length-okA.length,'Failed sessions'],[streak+' day'+(streak===1?'':'s'),'In a row with any focus'],[best?dur(best[1]):'–',best?'Best day · '+fmtD(+best[0],{day:'numeric',month:'short'}):'Best day'],[okA.length?dur(tot/okA.length):'–','Average session'],[S.tx.filter(t=>t.a>0).reduce((a,t)=>a+t.a,0),'Coins earned all time']].map(([v,l])=>`<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('')}
const chartEl=$('#sChart');
let chartSel=null,cmpBarSel=null,cmpLineSel=null;
function placeTip(fig,x,html){const t=document.createElement('div');t.className='tip';t.innerHTML=html;fig.appendChild(t);const W=fig.clientWidth,tw=t.offsetWidth;t.style.left=Math.max(4,Math.min(W-tw-4,x-tw/2))+'px'}
const bucketLabel=(k,kind)=>kind==='day'?`${pad(new Date(k.a).getHours())}:00 – ${pad((new Date(k.a).getHours()+1)%24)}:00`:kind==='year'?fmtD(k.a,{month:'long',year:'numeric'}):fmtD(k.a,{weekday:'long',day:'numeric',month:'short'});
function drawChart(){const W=chartEl.clientWidth,H=chartEl.clientHeight;if(!W)return;const d=chartData;const mx=Math.max(...d.map(x=>x.v),0);
  if(!mx){chartEl.innerHTML=`<div class="empty" style="padding-top:60px">No focus time in this period yet.</div>`;return}
  const nice=[15,30,60,90,120,180,240,360,480,720,1200,2400,4800,9600].find(n=>n>=mx)||Math.ceil(mx/600)*600;
  const L=40,B=24,Tp=10,w=(W-L-4)/d.length,bw=Math.max(2,Math.min(26,w*.62));const y=v=>Tp+(H-B-Tp)*(1-v/nice);
  let s='';[0,.5,1].forEach(f=>{const v=nice*f;s+=`<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--ink2)" font-weight="700">${v?shortDur(v):'0'}</text>`});
  const nonzero=d.filter(x=>x.v>0),first=Math.min(...done().map(s=>s.start)),live=d.filter(x=>x.a<=Date.now()&&x.b>first).length||1,avg=nonzero.reduce((a,x)=>a+x.v,0)/live;
  if(chartSel!=null&&!d[chartSel])chartSel=null;
  d.forEach((k,i)=>{const x=L+i*w+(w-bw)/2,hh=Math.max(k.v?3:0,H-B-y(k.v)+0)*1,sel=chartSel===i;if(sel)s+=`<rect x="${L+i*w}" y="${Tp}" width="${w}" height="${H-B-Tp}" rx="6" fill="var(--brand)" opacity=".12"/>`;s+=`<rect x="${x}" y="${H-B-hh}" width="${bw}" height="${hh}" rx="${Math.min(5,bw/2)}" class="br" fill="var(--brand)" opacity="${chartSel==null||sel?1:.35}"/>`;if(k.l&&(W>=420||d.length<=12||i%2===0))s+=`<text x="${x+bw/2}" y="${H-6}" text-anchor="middle" font-size="11" fill="var(--ink2)" font-weight="700">${k.l}</text>`});
  if(ST.kind!=='day'&&avg>0){s+=`<line x1="${L}" x2="${W}" y1="${y(avg)}" y2="${y(avg)}" stroke="var(--honey)" stroke-width="2" stroke-dasharray="5 4"/><text x="${W-2}" y="${y(avg)-6}" text-anchor="end" font-size="11" font-weight="800" fill="var(--ink)" paint-order="stroke" stroke="var(--card2)" stroke-width="4" stroke-linejoin="round">avg ${dur(avg)}</text>`}
  d.forEach((k,i)=>s+=`<rect data-i="${i}" x="${L+i*w}" y="0" width="${w}" height="${H}" fill="transparent" style="cursor:pointer"/>`);
  chartEl.innerHTML=`<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;
  if(chartSel!=null){const k=d[chartSel],tg=Object.entries(k.tags).sort((x,y)=>y[1]-x[1]).slice(0,3);
    placeTip(chartEl,L+chartSel*w+w/2,`<span>${bucketLabel(k,ST.kind)}</span><b>${k.v?dur(k.v):'No focus time'}</b>${k.n?`<span>${k.n} session${k.n>1?'s':''}</span>`:''}${tg.map(([t,v])=>`<span class="tt"><i style="background:${tagColor(t)}"></i>${esc(t)} ${dur(v)}</span>`).join('')}`)}}
chartEl.addEventListener('click',e=>{const h=e.target.closest('[data-i]');const i=h?+h.dataset.i:null;chartSel=(i===null||i===chartSel)?null:i;if(chartSel!=null)buzz(5);drawChart()});
const chartRO=new ResizeObserver(drawChart);chartRO.observe(chartEl);
// ================= compare (week vs week / month vs month) =================
function tagMin(a,b,tag){let m=0;if(b<=a)return 0;done().forEach(s=>(tag==='all'?[s]:tagParts(s,tag)).forEach(p=>m+=ovl(p,a,b)));return m/MIN}
const pStart=(unit,off)=>unit==='day'?addDays(sod(Date.now()),off):unit==='week'?addDays(sow(Date.now()),off*7):som(Date.now(),off);
const shortDur=v=>v>=60?(v/60).toFixed(v>=600?0:1).replace(/\.0$/,'')+'h':Math.round(v)+'m';
let CMP=null;
function renderCompare(){const c=S.cmp;const used=[...new Set([...S.tags.map(t=>t.n),...done().flatMap(tagsOf)])];
  if(c.tag==null)c.tag=done().some(s=>s.tag==='Study')?'Study':'all';if(c.tag!=='all'&&!used.includes(c.tag))c.tag='all';
  const unit=c.unit,tag=c.tag,now=Date.now(),W=unit,D=unit==='day',curW=D?'today':`this ${W}`,prevW=D?'yesterday':`last ${W}`,pointW=D?'this time yesterday':`this point last ${W}`,cap=s=>s[0].toUpperCase()+s.slice(1);
  const per=[];for(let i=-7;i<=0;i++){const a=pStart(unit,i),b=pStart(unit,i+1);per.push({a,b,v:tagMin(a,Math.min(b,now),tag),cur:i===0})}
  const cur=per[7],prev=per[6],same=tagMin(prev.a,Math.min(prev.b,prev.a+(now-cur.a)),tag);
  const first=Math.min(...done().map(s=>s.start)),past=per.slice(0,7).filter(p=>p.b>first),avg=past.length?past.reduce((x,p)=>x+p.v,0)/past.length:0,best=per.reduce((m,p)=>p.v>m.v?p:m,per[0]);
  const step=t=>D?t+3600000:addDays(t,1);
  const days=(a,b)=>{const out=[];let run=0;for(let t=a;t<b;t=step(t)){run+=tagMin(t,Math.min(step(t),now),tag);out.push(t<=now?run:null)}return out};
  cmpBarSel=null;cmpLineSel=null;
  CMP={curName:cap(curW),prevName:cap(prevW),unit,per,avg,curLine:days(cur.a,cur.b),prevLine:days(prev.a,prev.b),todayIdx:D?Math.floor((now-cur.a)/3600000):Math.floor((sod(now)-cur.a)/DAY)};
  const what=tag==='all'?'focus':esc(tag);const diff=cur.v-same;
  const delta=!cur.v&&!same?`<div class="delta">Nothing logged yet ${curW} or by ${pointW}</div>`:`<div class="delta ${diff>=0?'up':'down'}">${diff>=0?'▲':'▼'} ${dur(Math.abs(diff))} ${diff>=0?'ahead of':'behind'} ${pointW} (${dur(same)})</div>`;
  $('#cmp').innerHTML=`<div class="cmpCtl"><div class="seg" id="cmpUnit"><button data-u="day" class="${unit==='day'?'on':''}">Days</button><button data-u="week" class="${unit==='week'?'on':''}">Weeks</button><button data-u="month" class="${unit==='month'?'on':''}">Months</button></div>
    <select class="sel" id="cmpTag" aria-label="Tag to compare"><option value="all">All tags</option>${used.map(t=>`<option value="${esc(t)}" ${t===tag?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
    <div class="cmpHead"><b>${dur(cur.v)}</b><span>of ${what} ${curW} so far</span>${delta}<div class="muted small" style="font-weight:700">${cap(prevW)} in total: ${dur(prev.v)}</div></div>
    <div class="lgd"><span><i></i>${cap(curW)}</span><span><i class="d"></i>${cap(prevW)}</span><span class="muted">running total</span></div>
    <div class="fig" id="cmpLine" style="height:170px"></div>
    <h3 class="cmpSub">Last 8 ${W}s</h3><p class="hint" style="margin:0 0 4px">Tap the chart or a bar for details</p>
    <div class="fig" id="cmpBars" style="height:170px"></div>
    <div class="grid3"><div class="kpi sm"><b>${dur(avg)}</b><span>Average ${W}</span></div><div class="kpi sm"><b>${dur(best.v)}</b><span>Best: ${D?fmtD(best.a,{weekday:'short',day:'numeric'}):unit==='week'?fmtD(best.a,{day:'numeric',month:'short'}):fmtD(best.a,{month:'short'})}</span></div><div class="kpi sm"><b>${dur(per.reduce((x,p)=>x+p.v,0))}</b><span>Total, 8 ${W}s</span></div></div>`;
  cmpLineRO.observe($('#cmpLine'));cmpBarsRO.observe($('#cmpBars'));drawCmp();fx.seen('#cmpLine',el=>fx.draw(el.querySelectorAll('path[stroke-width="3"]'),{d:900}));fx.seen('#cmpBars',el=>fx.grow(el.querySelectorAll('rect[rx="5"]'),'y',{gap:40}))}
function drawCmp(){if(!CMP)return;const lf=$('#cmpLine'),bf=$('#cmpBars');if(!lf||!bf)return;lf._w=lf.clientWidth;
  {const W=lf.clientWidth,H=lf.clientHeight;if(W){const n=Math.max(CMP.curLine.length,CMP.prevLine.length),fin=Math.max(...CMP.curLine.filter(v=>v!=null),...CMP.prevLine,0);
    if(!fin)lf.innerHTML=`<div class="empty" style="padding-top:50px">Log a session to start comparing.</div>`;else{
    const L=40,B=22,T=12,nice=[30,60,120,180,300,480,600,900,1200,1800,2400,3600,6000,9000,12000].find(x=>x>=fin)||Math.ceil(fin/600)*600;
    const x=i=>L+(W-L-12)*(n>1?i/(n-1):0),y=v=>T+(H-B-T)*(1-v/nice);let s='';
    [0,.5,1].forEach(f=>s+=`<line x1="${L}" x2="${W}" y1="${y(nice*f)}" y2="${y(nice*f)}" stroke="var(--line)"/><text x="${L-6}" y="${y(nice*f)+4}" text-anchor="end" font-size="11" fill="var(--ink2)" font-weight="700">${f?shortDur(nice*f):'0'}</text>`);
    const path=(arr)=>arr.map((v,i)=>v==null?'':`${i&&arr[i-1]!=null?'L':'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    s+=`<path d="${path(CMP.prevLine)}" fill="none" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="5 4" opacity=".8"/><path d="${path(CMP.curLine)}" fill="none" stroke="var(--brand)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    if(cmpLineSel!=null){const i=Math.min(cmpLineSel,n-1);s+=`<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H-B}" stroke="var(--ink2)" stroke-width="1.5" opacity=".6"/>`;if(CMP.prevLine[i]!=null)s+=`<circle cx="${x(i)}" cy="${y(CMP.prevLine[i])}" r="4.5" fill="var(--card2)" stroke="var(--ink2)" stroke-width="2"/>`;if(CMP.curLine[i]!=null)s+=`<circle cx="${x(i)}" cy="${y(CMP.curLine[i])}" r="4.5" fill="var(--brand)" stroke="var(--card2)" stroke-width="2"/>`}
    const ti=Math.min(CMP.todayIdx,CMP.curLine.length-1),tv=CMP.curLine[ti];if(tv!=null)s+=`<circle cx="${x(ti)}" cy="${y(tv)}" r="5" fill="var(--brand)" stroke="var(--card2)" stroke-width="2"/>`;
    const lab=CMP.unit==='week'?['M','T','W','T','F','S','S']:null;for(let i=0;i<n;i++){const t=CMP.unit==='day'?(i%6===0?pad(i):''):lab?lab[i]:((i+1)%7===1?String(i+1):'');if(t)s+=`<text x="${x(i)}" y="${H-5}" text-anchor="middle" font-size="11" fill="var(--ink2)" font-weight="700">${t}</text>`}
    lf.innerHTML=`<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;CMP.lx={L,span:W-L-12,n};
    if(cmpLineSel!=null){const i=Math.min(cmpLineSel,n-1),cv=CMP.curLine[i],pv=CMP.prevLine[i];
      const when=CMP.unit==='day'?`By ${pad((i+1)%24)}:00`:CMP.unit==='week'?`By end of ${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i]}`:`By day ${i+1}`;
      placeTip(lf,x(i),`<span>${when}</span><span class="tt"><i style="background:var(--brand)"></i>${CMP.curName} <b class="inl">${cv==null?'–':dur(cv)}</b></span><span class="tt"><i style="background:var(--ink2)"></i>${CMP.prevName} <b class="inl">${pv==null?'–':dur(pv)}</b></span>`)}}}}
  {const W=bf.clientWidth,H=bf.clientHeight;if(W){const d=CMP.per,mx=Math.max(...d.map(p=>p.v),CMP.avg,0);
    if(!mx)bf.innerHTML=`<div class="empty" style="padding-top:50px">Nothing logged in the last 8 ${CMP.unit}s.</div>`;else{
    const L=8,B=22,T=18,w=(W-L*2)/d.length,bw=Math.min(34,w*.6),y=v=>T+(H-B-T)*(1-v/mx);let s=CMP.avg>0?`<line x1="${L}" x2="${W-L}" y1="${y(CMP.avg)}" y2="${y(CMP.avg)}" stroke="var(--honey)" stroke-width="2" stroke-dasharray="5 4"/>`:'';
    d.forEach((p,i)=>{const cx=L+i*w+w/2,h=Math.max(p.v?3:0,H-B-y(p.v)),sel=cmpBarSel===i;if(sel)s+=`<rect x="${L+i*w}" y="${T-10}" width="${w}" height="${H-B-T+10}" rx="6" fill="var(--brand)" opacity=".12"/>`;s+=`<rect x="${cx-bw/2}" y="${H-B-h}" width="${bw}" height="${h}" rx="5" fill="var(--brand)" opacity="${sel?1:cmpBarSel!=null?.3:p.cur?1:.45}"/>`;
      if(p.v&&W>=300)s+=`<text x="${cx}" y="${H-B-h-5}" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink)">${shortDur(p.v)}</text>`;
      const lb=p.cur?(CMP.unit==='day'?'Today':CMP.unit==='week'?'This':'Now'):CMP.unit==='day'?fmtD(p.a,{weekday:'short'}):CMP.unit==='week'?fmtD(p.a,{day:'numeric',month:'numeric'}):fmtD(p.a,{month:'short'});if(W>=330||i%2===1||p.cur)s+=`<text x="${cx}" y="${H-5}" text-anchor="middle" font-size="11" font-weight="${p.cur?900:700}" fill="var(--ink2)">${lb}</text>`});
    d.forEach((p,i)=>s+=`<rect data-b="${i}" x="${L+i*w}" y="0" width="${w}" height="${H}" fill="transparent" style="cursor:pointer"/>`);
    bf.innerHTML=`<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;
    if(cmpBarSel!=null){const p=d[cmpBarSel],u=CMP.unit,lbl=u==='day'?fmtD(p.a,{weekday:'long',day:'numeric',month:'short'}):u==='week'?`Week of ${fmtD(p.a,{day:'numeric',month:'short'})}`:fmtD(p.a,{month:'long',year:'numeric'}),df=p.v-CMP.avg;
      placeTip(bf,L+cmpBarSel*w+w/2,`<span>${lbl}${p.cur?' (so far)':''}</span><b>${p.v?dur(p.v):'Nothing logged'}</b>${CMP.avg>0?`<span>${Math.round(df)===0?'Same as':dur(Math.abs(df))+(df>0?' above':' below')} your average</span>`:''}`)}}}}}
const cmpLineRO=new ResizeObserver(()=>{const f=$('#cmpLine');if(f&&f._w!==f.clientWidth)drawCmp()}),cmpBarsRO=cmpLineRO;
$('#cmp').addEventListener('click',e=>{
  if(e.target.closest('#cmpBars')){const h=e.target.closest('[data-b]'),i=h?+h.dataset.b:null;cmpBarSel=(i===null||i===cmpBarSel)?null:i;if(cmpBarSel!=null)buzz(5);drawCmp();return}
  if(e.target.closest('#cmpLine')&&CMP&&CMP.lx){const f=$('#cmpLine'),r=f.getBoundingClientRect(),{L,span,n}=CMP.lx;if(n<2)return;const i=Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left-L)/span*(n-1))));cmpLineSel=cmpLineSel===i?null:i;if(cmpLineSel!=null)buzz(5);drawCmp();return}
  const b=e.target.closest('[data-u]');if(!b)return;S.cmp.unit=b.dataset.u;save();buzz(6);renderCompare()});
$('#cmp').addEventListener('change',e=>{if(e.target.id!=='cmpTag')return;S.cmp.tag=e.target.value;save();renderCompare()});

function renderCal(){const a=som(Date.now(),ST.cal),b=som(Date.now(),ST.cal+1);$('#cLabel').textContent=fmtD(a,{month:'long',year:'numeric'});$('#cNext').disabled=ST.cal>=0;
  const days={};done().forEach(s=>{if(s.start>=a&&s.start<b){const d=sod(s.start);days[d]=(days[d]||0)+s.focusMs/MIN}});
  const lead=(new Date(a).getDay()+6)%7;let h=['M','T','W','T','F','S','S'].map(x=>`<div class="h">${x}</div>`).join('')+'<div></div>'.repeat(lead);const today=sod(Date.now());
  for(let t=a;t<b;t=addDays(t,1)){const v=days[t]||0,lv=v===0?'':v<30?'l1':v<60?'l2':v<120?'l3':'l4';h+=`<button class="${lv} ${t===today?'today':''}" data-d="${t}" aria-label="${fmtD(t,{day:'numeric',month:'long'})}: ${dur(v)}">${new Date(t).getDate()}</button>`}
  $('#cal').innerHTML=h}
$('#cal').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;const a=+b.dataset.d,list=S.sessions.filter(s=>s.start>=a&&s.start<addDays(a,1)).sort((x,y)=>x.start-y.start);const tot=list.filter(s=>s.status==='done').reduce((x,s)=>x+s.focusMs,0);
  openSheet(`<h3>${fmtD(a,{weekday:'long',day:'numeric',month:'long'})}</h3><p class="muted">${list.length?`${durMs(tot)} focused · ${list.length} session${list.length>1?'s':''}`:'No sessions on this day.'}</p><ul class="txl">${list.map(s=>`<li data-id="${s.id}" style="cursor:pointer"><span style="display:flex;gap:10px;align-items:center"><span style="width:34px;height:40px">${treeSVG(s.sp,s.status==='done'?4:3,s.status==='dead','',s.rare)}</span><span>${esc(SP[s.sp].name)} · ${esc(tagNames(s))}<br><span class="muted small">${fmtT(s.start)} – ${fmtT(s.end)}</span></span></span><b class="${s.status==='done'?'pos':'neg'}">${s.status==='done'?dur(s.planned):'Withered'}</b></li>`).join('')}</ul><div class="btns"><button class="b1" data-x>Close</button></div>`,el=>{el.querySelector('[data-x]').onclick=closeSheet;el.querySelector('.txl').onclick=ev=>{const li=ev.target.closest('[data-id]');if(li){closeSheet();setTimeout(()=>sessionSheet(li.dataset.id),340)}}})};

// ================= shop =================
let shopTab='trees';
$('#shopSeg').innerHTML=[['trees','Trees'],['decor','Decor'],['boost','Boosts']].map(([k,l])=>`<button data-k="${k}">${l}</button>`).join('');
$('#shopSeg').onclick=e=>{const b=e.target.closest('[data-k]');if(b){shopTab=b.dataset.k;renderShop();fx.stagger('#shopGrid>*',{spring:true})}};
function renderShop(){setCoins();document.querySelectorAll('#shopSeg button').forEach(b=>b.classList.toggle('on',b.dataset.k===shopTab));
  $('#shopGrid').innerHTML=shopTab==='trees'?SPECIES.map(s=>{const own=S.owned.includes(s.id),sel=S.selected===s.id;return `<button class="item ${own?'':'locked'}" data-t="${s.id}">${sel?'<span class="badge">In use</span>':own?'<span class="badge own">Owned</span>':''}<div class="pv">${treeSVG(s.id,4,false)}</div><b>${s.name}</b>${own?'<span class="price">Owned</span>':s.earn?'<span class="price">Earn it</span>':`<span class="price">${COIN}${s.price}</span>`}</button>`}).join('')
  :shopTab==='boost'?`<button class="item" data-fz="1">${S.freezes?`<span class="badge">Have ${S.freezes}</span>`:''}<div class="pv">${FREEZE_SVG}</div><b>Streak Freeze</b><span class="price">${COIN}${FREEZE_PRICE}</span></button>`
  :DECOR.map(d=>{const own=S.decor.includes(d.id),on=S.decorShown.includes(d.id);return `<button class="item" data-d="${d.id}">${own?`<span class="badge ${on?'':'own'}">${on?'In forest':'Owned'}</span>`:''}<div class="pv">${decorSVG(d.id)}</div><b>${d.name}</b>${own?'<span class="price">Owned</span>':`<span class="price">${COIN}${d.price}</span>`}</button>`}).join('')}
$('#shopGrid').onclick=e=>{const t=e.target.closest('[data-t]'),d=e.target.closest('[data-d]');buzz(6);if(e.target.closest('[data-fz]'))return freezeSheet();if(t)treeDetail(t.dataset.t);else if(d)decorDetail(d.dataset.d)};
function buy(price,label,after){const from=S.coins;if(S.coins<price){toast(`You need ${price-S.coins} more coins`);return false}
  S.coins-=price;S.tx.unshift({t:Date.now(),a:-price,l:label});after();save();setCoins(from);Snd.play('coin');requestAnimationFrame(()=>{fx.glow('#sheet .stages,#sheet .btns','#f2b53a');fx.squash('#sheet .stages svg')});buzz([15,40,15]);leaves(18,['#ffd166','#f2b53a','#8fd07a']);return true}
function treeDetail(id){const s=SP[id];const draw=el=>{const own=S.owned.includes(id),sel=S.selected===id,need=s.price-S.coins;
  el.querySelector('#tdAct').innerHTML=!own&&s.earn?`<button class="b2" disabled>Earn it: ${s.earnText}</button>`:own?(sel?`<button class="b2" disabled>Currently in use</button>`:`<button class="b1" id="use">Use this tree</button>`):`<button class="b1" id="buy" ${need>0?'disabled':''}>${need>0?`Need ${need} more coins`:`Buy for ${s.price} coins`}</button>`;
  const u=el.querySelector('#use');if(u)u.onclick=()=>{S.selected=id;save();toast(`${s.name} selected`);closeSheet();renderShop();renderHome()};
  const b=el.querySelector('#buy');if(b)b.onclick=()=>{if(buy(s.price,`Bought ${s.name}`,()=>{S.owned.push(id);S.selected=id})){toast(`${s.name} unlocked and selected!`);draw(el);renderShop()}}};
  openSheet(`<div style="display:flex;justify-content:space-between;align-items:center"><h3>${s.name}</h3>${S.owned.includes(id)?'':`<span class="price" style="font-size:16px">${COIN}${s.price}</span>`}</div><p class="muted">${s.desc}</p><div class="stages">${STAGE_NAMES.map((n,i)=>`<div>${treeSVG(id,i,false)}${n.split(' ')[0]}</div>`).join('')}</div><p class="muted small">Your tree moves through each stage as the session progresses. Give up and it withers.</p><div class="btns" id="tdAct"></div>`,draw)}
function decorDetail(id){const d=DECOR.find(x=>x.id===id);const draw=el=>{const own=S.decor.includes(id),on=S.decorShown.includes(id),need=d.price-S.coins;
  el.querySelector('#ddAct').innerHTML=own?`<button class="${on?'b2':'b1'}" id="tog">${on?'Remove from forest':'Place in forest'}</button>`:`<button class="b1" id="buy" ${need>0?'disabled':''}>${need>0?`Need ${need} more coins`:`Buy for ${d.price} coins`}</button>`;
  const t=el.querySelector('#tog');if(t)t.onclick=()=>{if(on)S.decorShown=S.decorShown.filter(x=>x!==id);else S.decorShown.push(id);save();draw(el);renderShop();toast(on?`${d.name} removed from forest`:`${d.name} placed in your forest`)};
  const b=el.querySelector('#buy');if(b)b.onclick=()=>{if(buy(d.price,`Bought ${d.name}`,()=>{S.decor.push(id);S.decorShown.push(id)})){toast(`${d.name} placed in your forest!`);draw(el);renderShop()}}};
  openSheet(`<div style="display:flex;justify-content:space-between;align-items:center"><h3>${d.name}</h3>${S.decor.includes(id)?'':`<span class="price" style="font-size:16px">${COIN}${d.price}</span>`}</div><div style="height:150px;background:var(--card2);border-radius:16px;margin:8px 0;display:flex;justify-content:center"><div style="width:130px">${decorSVG(id)}</div></div><p class="muted small">Decorations appear around the edge of your forest view.</p><div class="btns" id="ddAct"></div>`,draw)}

// ================= settings =================
function renderSettings(){const st=S.settings;const sel=(k,opts)=>`<select class="sel" data-sel="${k}">${opts.map(([v,l])=>`<option value="${v}" ${String(st[k])===String(v)?'selected':''}>${l}</option>`).join('')}</select>`;
  const tog=(k,l,sub)=>`<button class="rowi" data-tog="${k}"><span><span class="lbl">${l}</span>${sub?`<span class="sub">${sub}</span>`:''}</span>${sw(st[k])}</button>`;
  $('#setList').innerHTML=`<div class="gtitle">Profile</div><div class="group"><button class="rowi" id="setName"><span><span class="lbl">Display name</span><span class="sub">${st.name?esc(st.name):'Not set · no account needed'}</span></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span></button></div>
  <div class="gtitle">Timer</div><div class="group"><div class="rowi"><span><span class="lbl">Default duration</span><span class="sub">Used when Stillwood opens</span></span><span class="stepper"><button data-step="-5" aria-label="Decrease">−</button><b>${dur(st.defaultMin)}</b><button data-step="5" aria-label="Increase">+</button></span></div>
  ${tog('allowPause','Allow pausing','Show a pause button during sessions')}
  <div class="rowi"><span><span class="lbl">Screen-free checks</span><span class="sub">How Stillwood knows you left</span></span>${sel('sfMode',[['auto','Automatic'],['ask','Ask me']])}</div>
  <button class="rowi" id="setTags"><span><span class="lbl">Tags</span><span class="sub">${S.tags.map(t=>esc(t.n)).join(', ')}</span></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span></button></div>
  <div class="gtitle">Sound and feedback</div><div class="group">${tog('sound','Sound effects','Planting, coins and completion chimes')}
  <div class="rowi"><span><span class="lbl">Ambient sound</span><span class="sub">Plays while you focus</span></span>${sel('ambient',[['off','Off'],['rain','Rain'],['stream','Stream'],['wind','Wind']])}</div>
  ${tog('notify','Completion alert','Banner, plus a system notification if allowed')}${tog('haptics','Haptic feedback','Vibration on supported phones')}</div>
  <div class="gtitle">Appearance</div><div class="seg" id="themeSeg">${[['system','System'],['light','Light'],['dark','Dark']].map(([v,l])=>`<button data-th="${v}" class="${st.theme===v?'on':''}">${l}</button>`).join('')}</div>
  <div class="group" style="margin-top:10px"><div class="rowi"><span><span class="lbl">Christmas theme</span><span class="sub">Snow, decorated trees and festive colours</span></span>${sel('festive',[['auto','Auto (Dec – 6 Jan)'],['on','On'],['off','Off']])}</div></div>
  <div class="gtitle">Backup and sync</div><div class="group">${syncRows()}</div>
  <div class="gtitle">Data</div><div class="group"><button class="rowi" id="exRow"><span><span class="lbl">Export your time</span><span class="sub">A spreadsheet of your sessions and skills</span></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span></button><button class="rowi" id="bk"><span><span class="lbl">Copy backup as text</span><span class="sub">A manual copy you can keep anywhere</span></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span></button><button class="rowi" id="rs"><span><span class="lbl">Restore from backup</span><span class="sub">Paste text or choose a file</span></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span></button><button class="rowi danger" id="rst"><span class="lbl">Reset all data</span></button></div>
  <p class="muted small" style="text-align:center;margin:18px 10px">${memOnly?'<b>Not saving on this device.</b> New sessions last only until you close Stillwood. Make a backup, then free up some space.':'Everything is saved in this browser on this device. No account required.'}<br>${S.sessions.length} sessions · ${S.owned.length} trees owned</p>`}
$('#setList').addEventListener('click',async e=>{const st=S.settings;const t=e.target.closest('[data-tog]');
  if(t){const k=t.dataset.tog;st[k]=!st[k];save();buzz(8);
    if(k==='notify'&&st.notify&&'Notification' in window&&Notification.permission==='default'){try{const p=await Notification.requestPermission();if(p!=='granted')toast('System notifications are blocked here; Stillwood will show a banner and chime instead')}catch(_){toast('System notifications are blocked here; Stillwood will show a banner and chime instead')}}
    if(k==='haptics'&&st.haptics)buzz(30);if(k==='sound'&&st.sound)Snd.play('coin');renderSettings();return}
  const sp=e.target.closest('[data-step]');if(sp){st.defaultMin=Math.min(120,Math.max(5,st.defaultMin+ +sp.dataset.step));S.lastMin=st.defaultMin;save();buzz(5);renderSettings();updateHomeTime();return}
  const th=e.target.closest('[data-th]');if(th){st.theme=th.dataset.th;save();applyTheme();renderSettings();return}
  if(e.target.closest('#setTags'))return manageTags();
  if(e.target.closest('#setName'))return openSheet(`<h3>Display name</h3><input class="field" id="nm" maxlength="24" placeholder="Your name" value="${esc(st.name)}"><div class="btns"><button class="b2" data-x>Cancel</button><button class="b1" id="nmOk">Save</button></div>`,el=>{el.querySelector('[data-x]').onclick=closeSheet;el.querySelector('#nmOk').onclick=()=>{st.name=el.querySelector('#nm').value.trim();save();closeSheet();renderSettings();toast('Name saved')}});
  if(e.target.closest('#bk')){const data=backupText();return openSheet(`<h3>Back up</h3><p class="muted small">Copy this text and keep it somewhere safe, such as a note or an email to yourself.</p><textarea class="field" readonly id="bkT">${esc(data)}</textarea><div class="btns"><button class="b2" data-x>Close</button><button class="b1" id="cp">Copy</button></div>`,el=>{el.querySelector('[data-x]').onclick=closeSheet;el.querySelector('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(data);toast('Backup copied')}catch(_){const ta=el.querySelector('#bkT');ta.focus();ta.select();toast('Text selected. Copy it from the menu')}}})}
  if(e.target.closest('#rs'))return openSheet(`<h3>Restore</h3><p class="muted small"><b>Merge</b> adds what’s in the backup and keeps everything you’ve done since. <b>Replace</b> deletes what’s in Stillwood now and uses only the backup.</p><input type="file" accept=".json,.txt,application/json,text/plain" id="rf" class="field"><textarea class="field" id="rT" placeholder="…or paste backup text here" style="margin-top:8px"></textarea><div class="btns"><button class="b2" data-x>Cancel</button><button class="b1" id="rMix">Merge</button></div><button class="rowi danger" id="rOk" style="justify-content:center"><span class="lbl">Replace everything instead</span></button>`,el=>{el.querySelector('[data-x]').onclick=closeSheet;
    el.querySelector('#rf').onchange=ev=>{const f=ev.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{el.querySelector('#rT').value=rd.result};rd.readAsText(f)};
    const read=()=>{try{const o=JSON.parse(el.querySelector('#rT').value);const d=o&&o.data;if(!d||!Array.isArray(d.sessions)||typeof d.coins!=='number')throw 0;d.sessions=d.sessions.filter(s=>s&&SP[s.sp]&&typeof s.start==='number');d.owned=(d.owned||[]).filter(x=>SP[x]);if(!d.owned.includes('oak'))d.owned.unshift('oak');if(!SP[d.selected])d.selected='oak';d.decor=(d.decor||[]).filter(x=>DECOR.some(k=>k.id===x));d.decorShown=(d.decorShown||[]).filter(x=>d.decor.includes(x));d.timer=null;return d}catch(_){toast('That doesn’t look like a Stillwood backup');return null}};
    const shown=m=>{closeSheet();applyTheme();setCoins();renderSettings();toast(m)};
    // Merging works on a copy, so a backup that turns out to be broken can't leave the forest half changed
    el.querySelector('#rMix').onclick=()=>{const d=read();if(!d)return;const n=S.sessions.length;d.resetAt=S.resetAt||0;try{S=mergeData(JSON.parse(JSON.stringify(S)),d)}catch(_){return toast('That backup couldn’t be merged. Nothing was changed')}save();const k=S.sessions.length-n;shown(k>0?`Added ${k} session${k===1?'':'s'} from the backup`:'Nothing new in that backup. Everything is still here')};
    el.querySelector('#rOk').onclick=async()=>{const d=read();if(!d)return;const n=S.sessions.length;if(n&&!await ask({title:'Replace everything?',body:`This deletes the ${n} session${n===1?'':'s'} in Stillwood now and uses the ${d.sessions.length} in the backup.`,ok:'Replace',danger:true}))return;d.resetAt=Date.now();S=merge(defaults(),d);save();shown(`Restored ${S.sessions.length} sessions`)}})
  if(e.target.closest('#rst')){const ok=await ask({title:'Reset all data?',body:'This permanently deletes your forest, statistics, coins and purchases. Make a backup first if you might want them back.'+(syncOn()?' Your GitHub backup will be cleared too.':'')+'',ok:'Delete everything',danger:true});if(ok){S=defaults();S.resetAt=Date.now();save();applyTheme();renderSettings();toast('All data reset')}}});
$('#setList').addEventListener('change',e=>{const s=e.target.closest('[data-sel]');if(!s)return;const k=s.dataset.sel;S.settings[k]=s.value;save();if(k==='ambient'&&!T())Snd.ambient(s.value,3000);if(k==='festive'){applyTheme();renderHome();toast(FESTIVE?'Christmas theme on':'Christmas theme off')}});

// ================= GitHub backup & sync =================
// Config (incl. token) lives in its own key on this device only; it is never written into backups.
const SKEY='stillwood-sync';
function saveSY(){try{localStorage.setItem(SKEY,JSON.stringify(SY))}catch(e){}}
const syncOn=()=>!!(SY.repo&&SY.token);
const FILE='stillwood-backup.json';
const b64e=s=>{const b=new TextEncoder().encode(s);let r='';for(let i=0;i<b.length;i+=0x8000)r+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(r)};
const b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const ghHeaders=tok=>({Authorization:`Bearer ${tok}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
function ghErr(st){return new Error(st===401?'GitHub rejected the token. It may have expired, so reconnect with a new one.':st===403?'The token can’t write to this repo. Give it Contents: Read and write.':st===404?'Repo not found, or the token can’t see it.':`GitHub error ${st}`)}
async function ghFile(method,body){const r=await fetch(`https://api.github.com/repos/${SY.repo}/contents/${FILE}`,{method,cache:'no-store',headers:{...ghHeaders(SY.token),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return r}
const fp=d=>JSON.stringify([Object.keys(d.gone||{}).length,Object.keys(d.tagsGone||{}).length,d.sessions.reduce((a,s)=>a+(s.at||0),0),d.resetAt||0,d.sessions.length,d.sessions.length?d.sessions[d.sessions.length-1].id:'',d.tx.length,[...d.owned].sort(),[...d.decor].sort(),[...d.decorShown].sort(),(d.tags||[]).map(t=>t.n+(t.col||t.c)+(t.free?'f':'')+JSON.stringify([t.gh||[],t.wh||[]])).sort(),Object.keys(d.ach||{}).length,(d.frozen||[]).length,d.chestDay||0,d.recapSeen||0,d.wrapSeen||0,(d.goal&&d.goal.at)||0]);
// The goal changed most recently wins on every device. A device that never dated its own goal keeps it for its past days
function newerGoal(L,R){const a=L||{},b=R||{};if((b.at||0)<=(a.at||0))return L;return a.at||!(b.h||[]).length?b:{...b,h:[[0,a.min,a.tag==null?b.h[0][2]:a.tag],...b.h.filter(e=>e[0]>0)]}}
function mergeData(L,R){
  R=merge(defaults(),R);
  const fresh=!L.sessions.length&&!L.tx.length;if((L.resetAt||0)<=(R.resetAt||0))L.goal=fresh&&!L.goal.at?R.goal:newerGoal(L.goal,R.goal);
  const keepLocal={settings:L.settings,timer:L.timer,lastMin:L.lastMin,mode:L.mode,selected:L.selected,tag:L.tag,showDead:L.showDead,cmp:L.cmp,tag2:L.tag2,goal:L.goal,biome:L.biome,freezes:L.freezes,settled:L.settled};
  if((R.resetAt||0)>(L.resetAt||0)){const n=Object.assign(R,keepLocal);if(!n.owned.includes(n.selected))n.selected='oak';if(!n.tags.some(t=>t.n===n.tag))n.tag=n.tags[0].n;if(n.tag2===n.tag||!n.tags.some(t=>t.n===n.tag2))n.tag2='';n.coins=n.tx.reduce((a,t)=>a+t.a,0);return n}
  if((L.resetAt||0)>(R.resetAt||0))return L;
  if(fresh){L.biome=R.biome;if(SP[R.selected])L.selected=R.selected}
  ['gone','tagsGone'].forEach(k=>Object.entries(R[k]||{}).forEach(([i,t])=>{if(!(L[k][i]>=t))L[k][i]=t}));
  const mine=new Map(L.sessions.map(s=>[s.id,s]));R.sessions.forEach(s=>{const l=s&&mine.get(s.id);if(l&&(s.at||0)>(l.at||0))Object.assign(l,s)});
  const ids=new Set(L.sessions.map(s=>s.id));R.sessions.forEach(s=>{if(s&&!ids.has(s.id)&&SP[s.sp]&&typeof s.start==='number')L.sessions.push(s)});L.sessions=L.sessions.filter(s=>!L.gone[s.id]).sort((a,b)=>a.start-b.start);
  const k=t=>t.t+'|'+t.a+'|'+t.l,tk=new Set(L.tx.map(k));R.tx.forEach(t=>{if(t&&!tk.has(k(t)))L.tx.push(t)});L.tx.sort((a,b)=>b.t-a.t);
  L.owned=[...new Set([...L.owned,...R.owned.filter(x=>SP[x])])];
  L.decor=[...new Set([...L.decor,...R.decor.filter(x=>DECOR.some(d=>d.id===x))])];
  L.decorShown=[...new Set([...L.decorShown,...R.decorShown.filter(x=>L.decor.includes(x))])];
  R.tags.forEach(t=>{if(!t||!t.n)return;const l=L.tags.find(x=>x.n===t.n);if(!l)L.tags.push(t);else if((t.at||0)>(l.at||0)){l.col=t.col;l.free=t.free;l.gh=t.gh;l.wh=t.wh;l.at=t.at}});
  L.tags=L.tags.filter(t=>!((L.tagsGone[t.n]||0)>(t.at||0)));if(!L.tags.length)L.tags.push({n:'Focus',c:0,at:Date.now()});if(!L.tags.some(t=>t.n===L.tag))L.tag=fresh&&L.tags.some(t=>t.n===R.tag)?R.tag:L.tags[0].n;
  Object.entries(R.ach||{}).forEach(([k,v])=>{if(!L.ach[k]||v<L.ach[k])L.ach[k]=v});L.frozen=[...new Set([...L.frozen,...(R.frozen||[])])];L.chestDay=Math.max(L.chestDay||0,R.chestDay||0);L.recapSeen=Math.max(L.recapSeen||0,R.recapSeen||0);L.wrapSeen=Math.max(L.wrapSeen||0,R.wrapSeen||0);
  if(L.tag2&&(L.tag2===L.tag||!L.tags.some(t=>t.n===L.tag2)))L.tag2='';
  L.freezes=Math.min(FREEZE_MAX,Math.max(0,L.tx.filter(t=>t.l==='Bought a streak freeze').length-L.frozen.length));
  L.coins=L.tx.reduce((a,t)=>a+t.a,0);return L}
let syncing=false,syncT=null;
function scheduleSync(ms=15000){if(!syncOn())return;clearTimeout(syncT);syncT=setTimeout(()=>sync(),ms)}
async function sync(manual){if(!syncOn()||syncing)return null;if(!navigator.onLine){if(manual)toast('You’re offline. Stillwood will back up when you reconnect');return null}
  syncing=true;SY.state='syncing';refreshSyncUI();let result=null;const before=fp(S);
  try{for(let attempt=0;;attempt++){
      const r=await ghFile('GET');let sha,remote=null;
      if(r.status===200){const j=await r.json();sha=j.sha;let text=j.content?b64d(j.content):'';
        // GitHub leaves the content out of files over 1 MB, so ask for the file itself
        if(!text&&j.size){const q=await fetch(`https://api.github.com/repos/${SY.repo}/contents/${FILE}`,{cache:'no-store',headers:{...ghHeaders(SY.token),Accept:'application/vnd.github.raw+json'}});if(!q.ok)throw ghErr(q.status);text=await q.text()}
        try{const o=JSON.parse(text);if(o&&o.data&&Array.isArray(o.data.sessions))remote=o.data}catch(e){}
        if(!remote&&!S.sessions.length&&j.size)throw new Error('The backup on GitHub couldn’t be read, so it was left as it is.')}
      else if(r.status!==404)throw ghErr(r.status);
      const prevCount=S.sessions.length;
      if(remote){S=mergeData(S,remote);save(true)}
      result={pulled:S.sessions.length-prevCount};
      if(remote&&fp(remote)===fp(S))break;
      const payload=JSON.stringify({app:'stillwood',v:1,updated:Date.now(),data:{...S,timer:null,settings:undefined}});
      const w=await ghFile('PUT',{message:`Backup: ${S.sessions.length} sessions, ${S.coins} coins`,content:b64e(payload),...(sha?{sha}:{})});
      if((w.status===409||w.status===422)&&attempt<2)continue;
      if(!w.ok)throw ghErr(w.status);result.pushed=true;break}
    SY.last=Date.now();SY.err='';SY.state='ok'}
  catch(e){SY.err=e.message||'Backup failed. Check your connection';SY.state='err';if(manual)toast(SY.err)}
  finally{syncing=false;saveSY();if(fp(S)!==before){setCoins();if(!$('#sheet').classList.contains('on'))RENDER[cur]()}refreshSyncUI()}
  return result}
function refreshSyncUI(){if(cur==='prefs'&&!$('#sheet').classList.contains('on'))renderSettings()}
function ago(t){const s=(Date.now()-t)/1000;return s<60?'just now':s<3600?`${Math.floor(s/60)} min ago`:s<86400?`${Math.floor(s/3600)} h ago`:fmtD(t,{day:'numeric',month:'short'})}
function syncRows(){if(!syncOn())return `<button class="rowi" id="ghCon"><span><span class="lbl">Connect GitHub backup</span><span class="sub">Saves automatically to a private repo and syncs between devices</span></span><span class="chev">${I.right.replace('<svg','<svg width="18" height="18"')}</span></button>`;
  const st=SY.state==='syncing'?'Backing up…':SY.err?`<span style="color:var(--danger)">${esc(SY.err)}</span>`:SY.last?`Last backup ${ago(SY.last)}`:'Not backed up yet';
  return `<div class="rowi"><span><span class="lbl">GitHub backup is on</span><span class="sub">${esc(SY.repo)} · ${st}</span></span></div><button class="rowi" id="ghNow"><span class="lbl">Back up now</span></button><button class="rowi danger" id="ghOff"><span><span class="lbl">Disconnect</span><span class="sub">Stops backing up. Your data stays on this device and in the repo</span></span></button>`}
function connectSheet(){openSheet(`<h3>GitHub backup</h3><p class="muted small">Stillwood saves your forest to <b>${FILE}</b> in a private repo every time it changes, and merges it on every device you connect.</p>
  <ol class="small" style="padding-left:18px;margin:8px 0 12px;line-height:1.5"><li>Create a <b>private</b> repo on GitHub, e.g. <b>stillwood-data</b>.</li><li>Create a fine-grained token (GitHub → Settings → Developer settings → Personal access tokens → Fine-grained). Under Repository access choose <b>Only select repositories</b> and pick that repo. Under Repository permissions set <b>Contents</b> to <b>Read and write</b>.</li><li>Paste both below.</li></ol>
  <input class="field" id="ghRepo" placeholder="owner/repo, e.g. LukeL00/stillwood-data" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(SY.repo||'')}">
  <input class="field" id="ghTok" type="password" placeholder="Token (github_pat_…)" autocapitalize="off" autocorrect="off" spellcheck="false" style="margin-top:8px">
  <p class="muted small">The token is stored only on this device and is never included in backups.</p>
  <div class="btns"><button class="b2" data-x>Cancel</button><button class="b1" id="ghGo">Connect</button></div>`,el=>{el.querySelector('[data-x]').onclick=closeSheet;
  el.querySelector('#ghGo').onclick=async ev=>{const btn=ev.currentTarget;let repo=el.querySelector('#ghRepo').value.trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/+$/,'');const tok=el.querySelector('#ghTok').value.trim();
    if(!/^[\w.-]+\/[\w.-]+$/.test(repo))return toast('Enter the repo as owner/name');if(!tok)return toast('Paste your token');
    btn.disabled=true;btn.textContent='Checking…';
    try{const r=await fetch(`https://api.github.com/repos/${repo}`,{cache:'no-store',headers:ghHeaders(tok)});if(!r.ok)throw ghErr(r.status);const j=await r.json();
      if(!j.private)throw new Error('That repo is public, so anyone could read your backup. Use a private repo.');
      if(j.permissions&&j.permissions.push===false)throw ghErr(403);
      SY={repo:j.full_name,token:tok,last:0,err:'',state:''};saveSY();closeSheet();toast('Connected. Backing up…');
      const res=await sync(true);if(res)toast(res.pulled>0?`Connected. Restored ${res.pulled} session${res.pulled>1?'s':''} from GitHub`:`Backed up ${S.sessions.length} session${S.sessions.length===1?'':'s'} to GitHub`);renderSettings()}
    catch(e){btn.disabled=false;btn.textContent='Connect';toast(e instanceof TypeError?'Couldn’t reach GitHub. Check your connection':e.message)}}})}
$('#setList').addEventListener('click',async e=>{
  if(e.target.closest('#ghCon'))return connectSheet();
  if(e.target.closest('#ghNow')){const r=await sync(true);if(r)toast(r.pushed||r.pulled?'Backed up':'Already up to date');return}
  if(e.target.closest('#ghOff')){const ok=await ask({title:'Disconnect GitHub backup?',body:'Stillwood will stop backing up from this device. Nothing is deleted from the repo, and you can reconnect any time.',ok:'Disconnect',danger:true});if(ok){SY={};saveSY();renderSettings();toast('GitHub backup disconnected')}}});
document.addEventListener('visibilitychange',()=>{if(!syncOn())return;if(document.hidden){if(syncT){clearTimeout(syncT);sync()}}else if(Date.now()-(SY.last||0)>120000)scheduleSync(800)});
window.addEventListener('online',()=>scheduleSync(1000));

/*SCREENFREE*/
/*ENGAGE*/
/*TAGGOALS*/
/*EXPORT*/
/*WRAPPED*/
// ================= boot =================
document.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&!b.closest('.tabs'))Snd.ctx&&Snd.play('tap')},{passive:true});
if(!S.sfAdded){S.sfAdded=true;if(!S.tags.some(t=>t.free||t.n==='Screen-free'))S.tags.push({n:'Screen-free',col:freeColour(),free:true});save(true)}
applyTheme();
if(!T())S.lastMin=S.settings.defaultMin;
go(location.hash.slice(1)||'home',false);
restore();
setTimeout(()=>$('#splash').classList.add('off'),550);
if(syncOn())scheduleSync(1500);
settleStreak();checkAch();renderHome();setTimeout(maybeRecap,1600);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){settleStreak();if(cur==='home')renderHome();setTimeout(maybeRecap,600)}});
$('#albumBtn').onclick=()=>{buzz(6);albumSheet()};$('#awardsBtn').onclick=()=>{buzz(6);awardsSheet()};$('#shareBtn').onclick=()=>{buzz(6);shareForest()};$('#levelCard').onclick=()=>{buzz(6);biomeSheet()};$('#recapBtn').onclick=()=>{buzz(6);recapSheet(sow(Date.now()))};
// Android back button: close what's open, then go to the timer, then leave
const armBack=()=>{if(!history.state||!history.state.g)try{history.pushState({g:1},'','#'+cur)}catch(e){}};
document.addEventListener('click',armBack,true);
window.addEventListener('popstate',()=>{if(history.state&&history.state.g)return;if(wrapOpen()){closeWrapped();armBack()}else if(sheetOpen()){closeSheet();armBack()}else if($('#result').classList.contains('on')){$('#rAgain').click();armBack()}else if(T())toast('Press back again to leave. Your timer keeps running');else if(cur!=='home'){go('home');armBack()}else toast('Press back again to leave')});
// Ask the browser not to clear our data when the phone runs low on space
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
// Offline support, plus updates that install themselves while the app is in the background
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){let fresh=false;const had=!!navigator.serviceWorker.controller;
  const swap=()=>{if(fresh&&document.hidden&&!T()&&!sheetOpen()&&!wrapOpen()&&!$('#result').classList.contains('on')&&!syncing)location.reload()};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)swap();else navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})});
  window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
}
