// ================= screen-free sessions =================
// A tag marked `free` means: phone locked or Stillwood open, nothing else. Chrome's IdleDetector says whether the
// screen is locked; time spent hidden while the screen is unlocked is time in another app. Without that signal we ask.
const SF_GRACE=15000, SF={det:null,lock:false,away:0,beat:0,iv:null,warned:false,undo:null};
const NOPHONE='<svg viewBox="0 0 24 24" class="noph" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2M8 4a2 2 0 0 1 1-1h6a2 2 0 0 1 2 2v7M3 3l18 18"/></svg>';
const tagFree=n=>!!(S.tags.find(t=>t.n===n)||{}).free;
async function sfWatch(askFirst){if(SF.det||!('IdleDetector' in window)||S.settings.sfMode==='ask')return;
  try{if(askFirst&&await IdleDetector.requestPermission()!=='granted')return;
    const d=new IdleDetector();d.addEventListener('change',()=>{sfBeat();if(d.screenState==='locked'){SF.lock=true;SF.away=0;SF.warned=false}});
    await d.start({threshold:60000});SF.det=d}catch(e){}}
function sfNote(show){if(!navigator.serviceWorker||!('Notification' in window)||Notification.permission!=='granted')return;
  navigator.serviceWorker.getRegistration().then(async r=>{if(!r)return;if(show)await r.showNotification('Screen-free session',{body:'Come back to Stillwood or lock your phone, or your tree will wither.',icon:'icons/icon-192.png',tag:'stillwood-sf',vibrate:[80,60,80]});else(await r.getNotifications({tag:'stillwood-sf'})).forEach(n=>n.close())}).catch(()=>{})}
// While hidden: add up time with the screen unlocked. Each step is capped so a sleeping phone never counts.
function sfBeat(){const n=Date.now(),t=T();if(document.hidden&&t&&t.sf&&!t.pausedAt&&SF.det&&SF.det.screenState==='unlocked'){SF.away+=Math.min(2500,n-SF.beat);if(SF.away>3000&&!SF.warned){SF.warned=true;sfNote(true)}}SF.beat=n}
function sfHide(){SF.lock=!!SF.det&&SF.det.screenState==='locked';SF.away=0;SF.warned=false;SF.beat=Date.now();clearInterval(SF.iv);SF.iv=setInterval(sfBeat,1000)}
// Back in view. Returns true when it has taken over (tree withered, or we are asking).
function sfReturn(t,hiddenAt){clearInterval(SF.iv);sfBeat();sfNote(false);if(!t.sf||t.pausedAt||!hiddenAt)return false;
  const gone=Date.now()-hiddenAt;if(gone<=SF_GRACE)return false;
  if(SF.away>=SF_GRACE){sfFail(t,Math.min(hiddenAt,endAt(t)),true);return true}
  if(SF.lock)return false;
  t.sfWait=hiddenAt;save();sfAsk(t);return true}
function sfFail(t,at,auto){const copy={...t,sfWait:null,hiddenAt:null};fail('left',at);SF.undo=auto?{copy,id:S.sessions[S.sessions.length-1].id}:null;
  if(auto){const b=document.createElement('button');b.className='undoLink';b.textContent='That’s wrong, my screen was off';b.onclick=sfUndo;$('#result .row').after(b)}}
function sfUndo(){const u=SF.undo;if(!u)return;SF.undo=null;S.sessions=S.sessions.filter(s=>s.id!==u.id);S.gone[u.id]=Date.now();S.timer=u.copy;S.settings.sfMode='ask';save();$('#result').classList.remove('on');showFocus();toast('Tree restored. Stillwood will ask you from now on')}
function sfAsk(t){const off=()=>{if(T()!==t&&!(T()&&T().sfWait))return;const x=T();x.sfWait=null;save();lastTick='';tick();schedule()};
  openSheet(`<h3>Was your screen off?</h3><p class="muted">You were away for ${clock(Date.now()-t.sfWait)} during a screen-free session. Be honest, it’s your tree.</p><div class="btns"><button class="b2" id="sfUsed">I used an app</button><button class="b1" id="sfOff">Screen was off</button></div>`,el=>{
    el.querySelector('#sfOff').onclick=closeSheet;el.querySelector('#sfUsed').onclick=()=>{const x=T(),at=Math.min(x.sfWait,endAt(x));sheetCancel=null;closeSheet();sfFail(x,at,false)}},off)}
