/* fx: motion layer. Uses the Web Animations API on scale/translate/rotate/opacity only, so it never changes app state or
   saved styles. Everything is skipped when the phone asks for reduced motion. */
const fx=(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)'),E='cubic-bezier(.22,1,.36,1)',SP='cubic-bezier(.34,1.5,.5,1)',IO='cubic-bezier(.65,0,.35,1)';
let speed=1,busyT=0,layer=null,tap=null,tapEl=null;const cfg={press:'',seg:[],sw:[],num:[],morph:[],icon:[]};
const ok=()=>!RM.matches&&!document.hidden&&!!document.body&&!!Element.prototype.animate;
const list=x=>typeof x==='string'?[...document.querySelectorAll(x)]:x instanceof Element?[x]:x?[...x]:[];
const $1=x=>typeof x==='string'?document.querySelector(x):x;
const vis=r=>r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
const L=()=>{if(!layer||!layer.isConnected){layer=document.createElement('div');layer.className='fx-l';layer.setAttribute('aria-hidden','true');document.body.appendChild(layer)}return layer};
const A=(el,k,o={})=>{if(!el||!ok())return null;try{return el.animate(k,{duration:320*speed,easing:E,...o,...(o.d?{duration:o.d*speed}:{})})}catch(e){return null}};
const rolling=new Map,glows=new Set;
/* a new screen or panel ends any rolling text and glow left over from the last one */
const clear=()=>{for(const f of [...rolling.values()])f();for(const g of glows)g.remove();glows.clear()};
const busy=(ms=420)=>{clear();busyT=Math.max(busyT,performance.now()+ms)};
const later=(a,f)=>{if(!a)return f();a.onfinish=a.oncancel=f};
/* screens: dir 1 comes from the right, -1 from the left, 0 rises gently */
function view(x,dir=0,o={}){const el=$1(x);if(!el||!ok())return;busy();const n=o.dist??(dir?44:14);
  A(el,[{opacity:0,translate:dir?`${dir*n}px 0`:`0 ${n}px`},{opacity:1,offset:.5},{opacity:1,translate:'0 0'}],{d:o.d||340})}
/* the old screen leaves as a frozen copy while the new one arrives */
function leave(x,dir=0,o={}){const el=$1(x);if(!el||!ok())return;const r=el.getBoundingClientRect();if(!vis(r)||el.querySelectorAll('*').length>(o.max||900))return;
  const c=el.cloneNode(true);c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));const st=el.scrollTop;c.removeAttribute('id');
  Object.assign(c.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:0,pointerEvents:'none',zIndex:o.z||3});c.setAttribute('aria-hidden','true');c.inert=true;
  (o.host?$1(o.host):el.parentNode).appendChild(c);c.scrollTop=st;const a=A(c,[{opacity:1,translate:'0 0'},{opacity:0,translate:dir?`${-dir*36}px 0`:'0 -8px'}],{d:o.d||220,fill:'forwards'});later(a,()=>c.remove())}
/* a screen that stays in the page slides out of the way */
const out=(x,dir=0,o={})=>{const el=$1(x);el&&A(el,[{opacity:1,translate:'0 0'},{opacity:0,translate:dir?`${-dir*36}px 0`:'0 -8px'}],{d:o.d||220})};
/* run once, when the thing scrolls into sight */
function seen(x,f){for(const el of list(x)){if(!ok())return;if(vis(el.getBoundingClientRect())){f(el);continue}const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();if(el.isConnected&&ok())f(el)}});io.observe(el)}}
/* one thing becomes another: move and scale b from where a is */
function from(b,a,o={}){const x=$1(b),y=$1(a);if(!x||!y||!ok())return;const p=x.getBoundingClientRect(),q=y instanceof Element?y.getBoundingClientRect():y;if(!p.width||!q.width)return;return A(x,[{translate:`${q.left+q.width/2-p.left-p.width/2}px ${q.top+q.height/2-p.top-p.height/2}px`,scale:o.xy?`${q.width/p.width} ${q.height/p.height}`:q.width/p.width,...(o.fade?{opacity:0}:{})},{translate:'0 0',scale:1,...(o.fade?{opacity:1}:{})}],{d:o.d||460,...(o.easing?{easing:o.easing}:{})})}
function stagger(x,o={}){if(!ok())return;busy(500);let i=0;for(const el of list(x)){const r=el.getBoundingClientRect();if(!vis(r))continue;if(i>(o.max||14))break;
  A(el,[{opacity:0,translate:`${o.x||0}px ${o.y??18}px`,scale:o.scale??.97},{opacity:1,offset:.5},{opacity:1,translate:'0 0',scale:1}],{d:o.d||420,delay:(o.delay||0)+i++*(o.gap??34),easing:o.spring?SP:E,fill:'backwards'})}}
const pop=(x,o={})=>list(x).forEach(el=>A(el,[{scale:o.from??.8},{scale:o.to??1.08,offset:.55},{scale:1}],{d:o.d||380,easing:'ease-out'}));
/* squash and stretch */
const squash=x=>list(x).forEach(el=>A(el,[{scale:'1 1'},{scale:'1.08 .86',offset:.25},{scale:'.94 1.1',offset:.55},{scale:'1.03 .97',offset:.8},{scale:'1 1'}],{d:520,easing:'ease-out'}));
const shake=x=>list(x).forEach(el=>A(el,[0,-7,6,-4,2,0].map(v=>({translate:v+'px 0'})),{d:360,easing:'ease-out'}));
const origin=()=>{if(tapEl&&tapEl.isConnected){const r=tapEl.getBoundingClientRect();if(vis(r)&&r.width<innerWidth*.6)return{x:r.left+r.width/2,y:r.top+r.height/2}}return tap&&performance.now()-tap.t<1500?tap:{x:innerWidth/2,y:innerHeight}};
/* genie: the panel pours out of, and back into, the thing that was tapped */
function geniePath(r,o,rev){const N=9,K=10,fr=[],below=o.y>r.top+r.height/2,ox=Math.max(0,Math.min(r.width,o.x-r.left));
  for(let k=0;k<=K;k++){const t=k/K,a=1-Math.pow(1-t,2.2),pts=[[],[]];for(let i=0;i<=N;i++){const y=i/N,far=below?1-y:y,near=below?y:1-y,q=Math.max(0,Math.min(1,a*1.9-near*.9)),w=q*q*(3-2*q),l=ox*(1-w)-10*(1-w)-24*w,rt=ox+(r.width-ox)*w+10*(1-w)+24*w;pts[0].push(`${l.toFixed(1)}px ${(y*(r.height+48)-24).toFixed(1)}px`);pts[1].unshift(`${rt.toFixed(1)}px ${(y*(r.height+48)-24).toFixed(1)}px`)}
    const s=.12+.88*a;fr.push({clipPath:`polygon(${pts[0].concat(pts[1]).join(',')})`,translate:`0 ${((o.y-(r.top+r.height/2))*.75*(1-a)).toFixed(1)}px`,scale:`1 ${s.toFixed(3)}`,opacity:Math.min(1,.15+a*2)})}
  return rev?fr.reverse():fr}
function open(x,o={}){const el=$1(x);if(!el||!ok())return;busy(480);const was=el.style.transition;el.style.transition='none';const r=el.getBoundingClientRect();let R=r;
  const m=new DOMMatrix(getComputedStyle(el).transform);if(m.e||m.f)R={left:r.left-m.e,top:r.top-m.f,width:r.width,height:r.height};
  const og=origin();el._fxo=og;const a=A(el,geniePath(R,og).map(f=>({...f,...(o.settle?{transform:o.settle}:{})})),{d:o.d||400,easing:'linear'});el.style.transition=was;if(o.stagger)stagger(el.querySelectorAll(o.stagger),{y:12,delay:110,gap:26});return a}
/* call before the panel is hidden or emptied */
function close(x,o={}){const el=$1(x);if(!el||!ok())return;const r=el.getBoundingClientRect();if(!vis(r))return;const c=el.cloneNode(true);if(!o.keepIds)c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  if(!o.keepId)c.removeAttribute('id');Object.assign(c.style,{position:'fixed',left:r.left+'px',top:r.top+'px',right:'auto',bottom:'auto',width:r.width+'px',height:r.height+'px',maxWidth:'none',maxHeight:'none',margin:0,transform:'none',translate:'none',transition:'none',animation:'none',pointerEvents:'none'});c.inert=true;c.setAttribute('aria-hidden','true');const tr=el.style.transition;el.style.transition='none';setTimeout(()=>el.style.transition=tr==='none'?'':tr,60);
  (o.host?$1(o.host):el.parentNode).appendChild(c);c.scrollTop=el.scrollTop;const a=A(c,o.swipe?[{translate:'0 0'},{translate:'0 110%'}]:geniePath(r,o.to||el._fxo||{x:innerWidth/2,y:innerHeight},true),{d:o.d||300,easing:o.swipe?'ease-in':'linear',fill:'forwards'});later(a,()=>c.remove())}
/* arc path from one element to another */
function arc(from,to,html,o={}){const f=$1(from),t=$1(to);if(!f||!t||!ok())return Promise.resolve();const a=f.getBoundingClientRect(),b=t.getBoundingClientRect(),n=o.n||1,ps=[];
  for(let i=0;i<n;i++){const w=document.createElement('div'),h=document.createElement('div');h.innerHTML=html;w.appendChild(h);const s=o.size||22;Object.assign(w.style,{position:'absolute',left:a.left+a.width/2-s/2+'px',top:a.top+a.height/2-s/2+'px',width:s+'px',height:s+'px'});Object.assign(h.style,{width:s+'px',height:s+'px',color:o.color||'inherit'});L().appendChild(w);
    const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2,j=(Math.random()-.5)*(n>1?70:0),up=Math.min(-50,dy)-(o.lift||60)-Math.random()*(n>1?40:0),op={duration:(o.d||760)*speed,delay:i*45,fill:'both'};
    w.animate([{translate:'0 0'},{translate:`${dx*.5+j}px 0`,offset:.5},{translate:`${dx}px 0`}],{...op,easing:'linear'});
    ps.push(h.animate([{translate:'0 0',scale:.6,opacity:0,easing:'cubic-bezier(.2,.7,.4,1)'},{opacity:1,scale:1.15,offset:.2},{translate:`0 ${up}px`,offset:.45,easing:'cubic-bezier(.6,0,.9,.5)'},{translate:`0 ${dy}px`,scale:.7,opacity:1,offset:.98},{translate:`0 ${dy}px`,scale:.4,opacity:0}],op).finished.catch(()=>{}).then(()=>w.remove()))}
  return Promise.all(ps).then(()=>{if(o.land!==false)squash(t)})}
/* edge glow */
function glow(x,color='#ffd166',o={}){const el=$1(x);if(!el||!ok())return;const r=el.getBoundingClientRect();if(!vis(r))return;const g=document.createElement('div'),p=o.pad??3;g.className='fx-g';g.style.setProperty('--fxc',color);
  Object.assign(g.style,{left:r.left-p+'px',top:r.top-p+'px',width:r.width+2*p+'px',height:r.height+2*p+'px',borderRadius:`calc(${getComputedStyle(el).borderTopLeftRadius} + ${p}px)`,boxSizing:'border-box'});L().appendChild(g);glows.add(g);
  const d=(o.d||1500);g.animate([{'--fxa':'0deg'},{'--fxa':`${o.turns?o.turns*360:480}deg`}],{duration:d,easing:'ease-in-out'});later(A(g,[{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.7},{opacity:0}],{d,easing:'linear',fill:'forwards'}),()=>{glows.delete(g);g.remove()})}
/* progress ring that fills, then turns into a tick */
function tick(x,color='#2f8f5b',o={}){const el=$1(x);if(!el||!ok())return;const r=el.getBoundingClientRect();if(!vis(r))return;const s=o.size||Math.max(r.width,r.height),w=document.createElement('div');
  Object.assign(w.style,{position:'absolute',left:r.left+r.width/2-s/2+'px',top:r.top+r.height/2-s/2+'px',width:s+'px',height:s+'px'});
  w.innerHTML='<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="10" stroke-width="2.6" transform="rotate(-90 12 12)" pathLength="1" stroke-dasharray="1"/><path d="M7.3 12.4l3.2 3.2 6.3-6.7" stroke="#fff" stroke-width="2.6" pathLength="1" stroke-dasharray="1"/></svg>';
  const [b,c,p]=w.querySelectorAll('circle,path');b.style.cssText=`fill:${color};transform-origin:center`;c.style.stroke=color;L().appendChild(w);const f={fill:'both'};
  c.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:260,easing:'ease-in-out',...f});b.animate([{scale:0},{scale:1}],{duration:200,delay:220,easing:SP,...f});p.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:200,delay:340,easing:'ease-out',...f});
  w.animate([{scale:'1 1'},{scale:'1.2 .85'},{scale:'.92 1.14'},{scale:'1 1'}],{duration:320,delay:500});later(w.animate([{opacity:1},{opacity:0}],{duration:160,delay:820,fill:'forwards'}),()=>w.remove())}
/* icon swap: old icon spins away as the new one arrives */
function icon(btn,oldHTML){const el=$1(btn);if(!el||!ok())return;const s=el.querySelector('svg,img')||el;if(oldHTML){const r=s.getBoundingClientRect();if(vis(r)){const g=document.createElement('div');g.innerHTML=oldHTML;const q=g.querySelector('svg,img');if(q){Object.assign(g.style,{position:'absolute',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',color:getComputedStyle(el).color});q.style.width=q.style.height='100%';const cs=getComputedStyle(s);q.style.fill=cs.fill;q.style.stroke=cs.stroke;q.style.strokeWidth=cs.strokeWidth;L().appendChild(g);later(A(g,[{opacity:1,scale:1,rotate:'0deg',filter:'blur(0)'},{opacity:0,scale:.4,rotate:'70deg',filter:'blur(3px)'}],{d:200,fill:'forwards'}),()=>g.remove())}}}
  A(s,[{opacity:0,scale:.4,rotate:'-70deg',filter:'blur(3px)'},{opacity:1,scale:1,rotate:'0deg',filter:'blur(0)'}],{d:340,easing:SP})}
/* text helpers */
const FONT=['fontFamily','fontSize','fontWeight','fontStyle','fontVariantNumeric','letterSpacing','color','textTransform','textShadow','lineHeight'];
const only=el=>el.childNodes.length===1&&el.firstChild.nodeType===3?el.firstChild:null;
function chars(el){const n=only(el);if(!n)return null;const o=[],g=document.createRange();for(let i=0;i<n.length;i++){g.setStart(n,i);g.setEnd(n,i+1);const r=g.getBoundingClientRect();o.push({c:n.data[i],l:r.left,t:r.top,w:r.width,h:r.height})}return o}
const dress=(d,cs)=>FONT.forEach(k=>d.style[k]=cs[k]);
const num=s=>parseFloat(String(s).replace(/[^\d.]/g,''))||0;
/* for running clocks: ignore the steady one-second tick, roll on a jump or a new minute */
const jump=(a,b)=>{const s=t=>t.split(':').reduce((x,y)=>x*60+(+y||0),0),d=Math.abs(s(a)-s(b));return d>1||(d===1&&Math.floor(s(a)/60)!==Math.floor(s(b)/60))};

/* the text layer sits above everything, so leave covered text alone */
const covered=(el,r)=>{const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return h&&!el.contains(h)&&!h.contains(el)};
/* odometer: each changed digit spins to its new value */
function roll(el,from){const n=only(el);if(!n||!ok()||performance.now()<busyT)return;const to=n.data;if(from===to||to.length>12||!/\d/.test(to))return;const r=el.getBoundingClientRect();if(!vis(r)||covered(el,r))return;const cs=getComputedStyle(el);if(cs.visibility==='hidden')return;
  rolling.get(el)?.();const ch=chars(el),up=num(to)>=num(from),box=document.createElement('div');dress(box,cs);L().appendChild(box);let last=0;
  ch.forEach((c,i)=>{const o=from[from.length-(to.length-i)]??'',d=document.createElement('div');d.className='fx-c';Object.assign(d.style,{left:c.l-1+'px',top:c.t+'px',width:c.w+3+'px',height:c.h+'px',lineHeight:c.h+'px',paddingLeft:'1px'});box.appendChild(d);if(o===c.c||!/\d/.test(c.c)){d.textContent=c.c;return}
    const seq=[];if(/\d/.test(o)){let a=+o;const b=+c.c;seq.push(a);while(a!==b){a=(a+(up?1:9))%10;seq.push(a)}}else seq.push('',c.c);if(!up)seq.reverse();
    d.innerHTML=seq.map(v=>`<i style="height:${c.h}px">${v===''?'\u00a0':v}</i>`).join('');const s=-(seq.length-1)*c.h,dl=(ch.length-1-i)*35,du=300+seq.length*28;last=Math.max(last,dl+du);
    const m=document.createElement('div');m.append(...d.childNodes);d.append(m);m.animate(up?[{translate:'0 0'},{translate:`0 ${s}px`}]:[{translate:`0 ${s}px`},{translate:'0 0'}],{duration:du,delay:dl,easing:'cubic-bezier(.3,1.15,.5,1)',fill:'both'})});
  const h=el.animate([{color:'transparent',textShadow:'none',webkitTextFillColor:'transparent'},{color:'transparent',textShadow:'none',webkitTextFillColor:'transparent'}],{duration:last});const end=()=>{box.remove();h.onfinish=null;h.cancel();if(rolling.get(el)===end)rolling.delete(el)};h.onfinish=end;setTimeout(()=>box.isConnected&&end(),last+80);rolling.set(el,end)}
/* text morph: letters both words share glide across, the rest fade */
function morph(el,from){const n=only(el);if(!n||!ok()||performance.now()<busyT)return;const to=n.data;if(from===to||to.length>34||from.length>34)return;const r=el.getBoundingClientRect();if(!vis(r)||covered(el,r))return;const cs=getComputedStyle(el),nw=chars(el);if(nw.some(c=>Math.abs(c.t-nw[0].t)>4))return;
  rolling.get(el)?.();const box=document.createElement('div');dress(box,cs);L().appendChild(box);const g=document.createElement('span');g.style.cssText='position:absolute;white-space:pre;visibility:hidden';g.textContent=from;box.appendChild(g);const od=chars(g);g.remove();
  const nW=nw.at(-1).l+nw.at(-1).w-nw[0].l,oW=od.length?od.at(-1).l+od.at(-1).w-od[0].l:0,al=cs.textAlign,base=al==='center'||cs.display.includes('flex')&&cs.justifyContent==='center'?nw[0].l+nW/2-oW/2:al==='right'||al==='end'?nw[0].l+nW-oW:nw[0].l,o0=od.length?od[0].l:0;od.forEach(c=>c.l=c.l-o0+base);
  const used=new Set,D=360;let k=0;const put=(c,fr,opt)=>{const s=document.createElement('span');s.className='fx-m';s.textContent=c.c;Object.assign(s.style,{left:c.l+'px',top:c.t+'px',height:c.h+'px',lineHeight:c.h+'px'});box.appendChild(s);s.animate(fr,{duration:D,easing:E,fill:'both',...opt})};
  nw.forEach((c,i)=>{let j=-1;for(let q=0;q<od.length;q++)if(!used.has(q)&&od[q].c===c.c&&Math.abs(q-i)<7&&(j<0||Math.abs(q-i)<Math.abs(j-i)))j=q;if(j>=0&&c.c.trim()){used.add(j);put(c,[{translate:`${od[j].l-c.l}px 0`},{translate:'0 0'}])}else put(c,[{opacity:0,translate:'0 45%',filter:'blur(3px)'},{opacity:1,translate:'0 0',filter:'blur(0)'}],{delay:40+12*k++})});
  od.forEach((c,q)=>used.has(q)||put({...c,t:nw[0].t,h:nw[0].h},[{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -45%',filter:'blur(3px)'}],{duration:180}));
  const h=el.animate([{color:'transparent',textShadow:'none'},{color:'transparent',textShadow:'none'}],{duration:D+60+12*k});const end=()=>{box.remove();h.onfinish=null;h.cancel();if(rolling.get(el)===end)rolling.delete(el)};h.onfinish=end;setTimeout(()=>box.isConnected&&end(),D+160+12*k);rolling.set(el,end)}
/* sliding highlight for segmented controls, tabs and chips */
function slide(box,a,b){if(!ok()||performance.now()<busyT-200&&!box.isConnected)return;const p=box.getBoundingClientRect(),ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();if(!vis(rb)||!ra.width||Math.abs(ra.top-rb.top)>4)return;const cs=getComputedStyle(b);if(cs.backgroundColor==='rgba(0, 0, 0, 0)'&&cs.backgroundImage==='none')return;
  box.querySelectorAll(':scope>.fx-thumb').forEach(e=>e.remove());if(getComputedStyle(box).position==='static')box.style.position='relative';const t=document.createElement('span');t.className='fx-thumb';t.setAttribute('aria-hidden','true');
  Object.assign(t.style,{background:cs.background,borderRadius:cs.borderRadius,boxShadow:cs.boxShadow,top:rb.top-p.top-box.clientTop+box.scrollTop+'px',height:rb.height+'px',left:0,width:rb.width+'px'});const X=r=>r.left-p.left-box.clientLeft+box.scrollLeft,x0=X(ra),x1=X(rb),mid=Math.min(x0,x1),W=Math.max(x0+ra.width,x1+rb.width)-mid;box.prepend(t);
  const D=340*speed;const m=t.animate([{translate:x0+'px 0',width:ra.width+'px'},{translate:`${mid+(x1>x0?W*.12:0)}px 0`,width:W*.88+'px',offset:.38},{translate:x1+'px 0',width:rb.width+'px'}],{duration:D,easing:E,fill:'forwards'});
  for(const c of box.children)if(c!==t)c.animate([{position:'relative',zIndex:1},{position:'relative',zIndex:1}],{duration:D});b.animate([{background:'transparent',boxShadow:'none'},{background:'transparent',boxShadow:'none'}],{duration:D});later(m,()=>t.remove())}
/* grow a bar or chart */
const grow=(x,axis='x',o={})=>list(x).forEach((el,i)=>{el.style.transformOrigin=axis==='x'?'left center':'center bottom';if(el instanceof SVGElement)el.style.transformBox='fill-box';A(el,[{scale:axis==='x'?'0 1':'1 0'},{scale:'1 1'}],{d:o.d||560,delay:(o.delay||0)+Math.min(i,24)*(o.gap??22),fill:'backwards',easing:o.spring?SP:E})});
const draw=(x,o={})=>list(x).forEach(p=>{if(!p.getTotalLength||!ok())return;const n=p.getTotalLength();A(p,[{strokeDasharray:`${n} ${n}`,strokeDashoffset:n},{strokeDasharray:`${n} ${n}`,strokeDashoffset:0}],{d:o.d||800,easing:IO})});
/* smooth reorder: fx.flip(items, change, key) */
function flip(sel,change,key=e=>e.dataset.id){if(!ok())return change();const old=new Map(list(sel).map(e=>[key(e),e.getBoundingClientRect()]));const r=change();busy(380);list(sel).forEach(e=>{const a=old.get(key(e)),b=e.getBoundingClientRect();if(!a){if(vis(b))A(e,[{opacity:0,scale:.9},{opacity:1,scale:1}],{d:360,easing:SP});return}if(Math.abs(a.left-b.left)+Math.abs(a.top-b.top)>1&&(vis(b)||vis(a)))A(e,[{translate:`${a.left-b.left}px ${a.top-b.top}px`},{translate:'0 0'}],{d:400})});return r}
/* swipe a sheet down to close it */
function swipe(sh,handle,done,o={}){const z=$1(handle),el=$1(sh);if(!z||!el)return;let y0=null,dy=0,t0=0;z.style.touchAction='none';z.addEventListener('pointerdown',e=>{y0=e.clientY;dy=0;t0=performance.now();try{z.setPointerCapture(e.pointerId)}catch(_){}});
  z.addEventListener('pointermove',e=>{if(y0==null)return;dy=e.clientY-y0;el.style.translate=`0 ${dy>0?dy:dy*.18}px`});const up=()=>{if(y0==null)return;y0=null;const v=dy/(performance.now()-t0),go=dy>90||dy>24&&v>.5;if(go){close(el,{swipe:true,d:220,...o});el.style.translate='';done(true)}else{const c=el.style.translate;el.style.translate='';A(el,[{translate:c||'0 0'},{translate:'0 0'}],{d:300,easing:SP})}};z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up)}
/* watch the page: numbers, labels, icons and highlights animate whenever the app changes them */
const mem=new Map;let q=false;
function scan(first){q=false;for(const [el,f] of rolling)if(!el.isConnected)f();const each=(kind,arr,f)=>arr.forEach(d=>{const s=typeof d==='string'?d:d[0];document.querySelectorAll(s).forEach((el,i)=>{const k=kind+s+i;f(k,el,d);})});
  each('w',cfg.sw,(k,el,d)=>{const v=el.matches(d[1]),o=mem.get(k);mem.set(k,v);if(!first&&o!=null&&o!==v&&ok()&&vis(el.getBoundingClientRect())){const t=(v?-1:1)*(d[2]||18);try{el.animate([{translate:`${t}px 0`,scale:'1 1'},{translate:`${t/2}px 0`,scale:'1.3 .9',offset:.4},{translate:'0 0',scale:'1 1'}],{duration:300,easing:E,pseudoElement:d[3]||'::after'})}catch(e){}}});
  each('n',cfg.num,(k,el,d)=>{const n=only(el),v=n?n.data:null,o=mem.get(k);mem.set(k,v);if(!first&&o!=null&&v!=null&&o!==v&&(typeof d==='string'||d[1](o,v)))roll(el,o)});
  each('t',cfg.morph,(k,el)=>{const n=only(el),v=n?n.data:null,o=mem.get(k);mem.set(k,v);if(!first&&o!=null&&v!=null&&o!==v)(/^[\d:.,\s%£+-]+$/.test(v)?roll:morph)(el,o)});
  each('i',cfg.icon,(k,el)=>{const v=el.innerHTML,o=mem.get(k);mem.set(k,v);if(!first&&o!=null&&o!==v)icon(el,o)});
  each('s',cfg.seg,(k,el,d)=>{const on=el.querySelector(':scope '+d[1]);if(!on)return;const ks=[...on.parentNode.children].filter(c=>!c.classList.contains('fx-thumb')),i=ks.indexOf(on),o=mem.get(k);mem.set(k,[i,ks.length]);if(!first&&o&&o[1]===ks.length&&o[0]!==i&&ks[o[0]]&&el.getClientRects().length)slide(on.parentNode,ks[o[0]],on)})}
function init(o={}){for(const k in cfg)if(o[k])cfg[k]=o[k];if(o.speed)speed=o.speed;const press=cfg.press||'button,[role=button],a.btn,summary';
  let held=null,ha=null;addEventListener('pointerdown',e=>{tap={x:e.clientX,y:e.clientY,t:performance.now()};const b=e.target.closest&&e.target.closest(press);tapEl=b||null;if(!b||b.disabled||!ok())return;held=b;const w=b.getBoundingClientRect().width,s=w>220?.975:w<60?.86:.94;ha=b.animate([{scale:'1 1'},{scale:`${s+.02} ${s-.02}`}],{duration:110,easing:'ease-out',fill:'forwards'})},true);
  const up=()=>{if(!held)return;const b=held,a=ha,w=b.getBoundingClientRect().width,k=w>220?.012:.05;held=null;a&&a.cancel();if(ok()&&b.isConnected)b.animate([{scale:`${1-k} ${1-k*1.6}`},{scale:`${1-k*.5} ${1+k*1.1}`,offset:.4},{scale:`${1+k*.4} ${1-k*.4}`,offset:.7},{scale:'1 1'}],{duration:360,easing:'ease-out'})};
  ['pointerup','pointercancel','scroll'].forEach(n=>addEventListener(n,up,true));addEventListener('scroll',clear,{capture:true,passive:true});addEventListener('resize',clear);
  const go=()=>{scan(true);new MutationObserver(ms=>{if(q)return;if(ms.every(m=>(m.target.nodeType===1?m.target:m.target.parentNode)?.closest?.('.fx-l')||[...m.addedNodes,...m.removedNodes].length&&[...m.addedNodes,...m.removedNodes].every(n=>n.classList&&/fx-/.test(n.className))))return;q=true;queueMicrotask(()=>{try{scan()}catch(e){q=false}})}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','aria-pressed','aria-selected','aria-checked','aria-current']})};
  document.body&&document.readyState!=='loading'?go():addEventListener('DOMContentLoaded',go)}
return{init,jump,view,out,seen,from,leave,stagger,pop,squash,shake,open,close,arc,glow,tick,icon,roll,morph,slide,grow,draw,flip,swipe,busy,ok,a:A,E,SP}})();
