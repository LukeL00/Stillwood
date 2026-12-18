// ---- Original SVG tree & decoration illustrations ----
const SPECIES = [
  {id:'oak',name:'Oak',price:0,kind:'round',trunk:'#8b6b4a',leaf:'#5fae5a',leaf2:'#47924a',hi:'#8fd07a',desc:'A sturdy classic. Everyone starts here.'},
  {id:'pine',name:'Pine',price:250,kind:'cone',trunk:'#7a5a3c',leaf:'#3f8f5f',leaf2:'#2f7650',hi:'#62b07c',desc:'Evergreen and patient.'},
  {id:'cherry',name:'Cherry Blossom',price:400,kind:'round',trunk:'#7d5544',leaf:'#f3a7bf',leaf2:'#e48aa8',hi:'#ffd3e0',dots:'#fff4f8',desc:'Soft pink petals for gentle days.'},
  {id:'maple',name:'Maple',price:400,kind:'maple',trunk:'#7a5038',leaf:'#e9773d',leaf2:'#cf5a2a',hi:'#f8a65e',desc:'Glows like an autumn afternoon.'},
  {id:'birch',name:'Silver Birch',price:500,kind:'tall',trunk:'#f2efe6',leaf:'#a9cf5c',leaf2:'#8fb84a',hi:'#cbe78a',bark:true,desc:'Tall, bright and light on its feet.'},
  {id:'lemon',name:'Lemon Tree',price:600,kind:'round',trunk:'#86643f',leaf:'#4fa35a',leaf2:'#3d8a4a',hi:'#7cc678',dots:'#ffd84a',desc:'Small fruit, big zest.'},
  {id:'willow',name:'Willow',price:700,kind:'willow',trunk:'#7a5c3e',leaf:'#8cbf5a',leaf2:'#6fa645',hi:'#b4dd7e',desc:'Unhurried, flowing, calm.'},
  {id:'cactus',name:'Cactus',price:700,kind:'cactus',trunk:'#6f9e55',leaf:'#6fb35c',leaf2:'#57984a',hi:'#9ad183',dots:'#ff8fb1',desc:'Thrives on long, dry stretches of work.'},
  {id:'lavender',name:'Lavender',price:800,kind:'bush',trunk:'#6f8f55',leaf:'#a48ad8',leaf2:'#8a6fc6',hi:'#c9b6f0',desc:'A fragrant little bush that calms the mind.'},
  {id:'palm',name:'Palm',price:900,kind:'palm',trunk:'#b88b5a',leaf:'#4fae6a',leaf2:'#3b9257',hi:'#76cc8a',desc:'A holiday in every session.'},
  {id:'acacia',name:'Acacia',price:1100,kind:'flat',trunk:'#7a5a3c',leaf:'#8fae4a',leaf2:'#76953c',hi:'#b5cd6a',desc:'Wide canopy, golden savannah light.'},
  {id:'xmasfir',name:'Christmas Fir',price:300,kind:'cone',trunk:'#6b4a33',leaf:'#2f7a4f',leaf2:'#215f3d',hi:'#4f9f6c',festive:true,desc:'Always dressed for the holidays, with baubles and a golden star.'},
  {id:'ancient',name:'Ancient Oak',price:0,earn:'s2h',earnText:'Finish a single 2-hour session',kind:'maple',trunk:'#5e4330',leaf:'#3f7f3a',leaf2:'#2f6a2f',hi:'#7bbf63',desc:'A towering old oak. It can’t be bought, only earned.'},
  {id:'starpine',name:'Starlight Pine',price:0,earn:'st7',earnText:'Reach a 7-day goal streak',kind:'snow',trunk:'#4b3a52',leaf:'#4d55a8',leaf2:'#383f8a',hi:'#8088d8',desc:'Dusted with starlight. Earned by keeping your streak alive.'},
  {id:'frost',name:'Frost Pine',price:1400,kind:'snow',trunk:'#6c5440',leaf:'#4f8f8c',leaf2:'#3d7774',hi:'#79b4b0',desc:'Crisp, quiet and snow-dusted.'},
];
const DECOR = [
  {id:'snowman',name:'Snowman',price:250},{id:'gifts',name:'Gift Pile',price:180},
  {id:'rock',name:'Mossy Rock',price:120},{id:'mush',name:'Mushrooms',price:150},
  {id:'flowers',name:'Flower Bed',price:200},{id:'lantern',name:'Lantern',price:260},
  {id:'bench',name:'Bench',price:320},{id:'pond',name:'Little Pond',price:450},
];
let FESTIVE=false;
const RARE={golden:{name:'Golden',leaf:'#f2c94c',leaf2:'#d9a72a',hi:'#fff1a6',dots:'#fff8dc',bonus:20},aurora:{name:'Aurora',leaf:'#62e0c9',leaf2:'#3ab3a6',hi:'#d4fff6',dots:'#e3ccff',bonus:40}};
const spark=(x,y,r,f)=>`<path d="M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z" fill="${f}"/>`;
// Baubles + star placed in each canopy's own coordinates (before scaling)
const DECO={round:{b:[[-14,-14],[10,-30],[16,-12],[-4,-38],[2,-20],[-20,-26],[22,-24]],s:[0,-56]},maple:{b:[[-14,-12],[12,-30],[16,-12],[-6,-38],[0,-22],[-20,-24]],s:[0,-56]},cone:{b:[[-9,-24],[7,-36],[-16,-4],[14,-6],[1,-14],[-3,-46],[19,-2]],s:[0,-65]},snow:{b:[[-9,-24],[7,-36],[-16,-4],[14,-6],[1,-14]],s:[0,-65]},tall:{b:[[-9,-18],[8,-32],[0,-48],[7,-10],[-7,-40]],s:[0,-64]},willow:{b:[[-18,-20],[10,-30],[20,-16],[-4,-36],[-24,-10]],s:[0,-47]},flat:{b:[[-24,-20],[14,-24],[-4,-31],[26,-19],[6,-38]],s:[6,-45]},bush:{b:[[-18,-38],[11,-40],[-4,-36]],s:[0,-54]}};
const BAUB=['#d94152','#f2c94c','#ffffff','#d94152','#5aa9e6','#f2c94c','#ffffff'];
function starG(x,y,r=6){let pts='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;pts+=`${(x+rr*Math.cos(a)).toFixed(1)},${(y+rr*Math.sin(a)).toFixed(1)} `}return `<polygon points="${pts}" fill="#f7d154" stroke="#e2a92a" stroke-width="1" stroke-linejoin="round"/>`}
function decoG(kind){const d=DECO[kind];if(!d)return '';return d.b.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.4" fill="${BAUB[i%BAUB.length]}" class="${i%3===0?'twk':''}"/><circle cx="${x-1}" cy="${y-1.2}" r="1" fill="#fff" opacity=".75"/>`).join('')+starG(d.s[0],d.s[1],7)}
const SP = Object.fromEntries(SPECIES.map(s=>[s.id,s]));
const DEADC = {trunk:'#6b5a48',leaf:'#b39a74',leaf2:'#9a8160',hi:'#c9b48e',dots:null};
const STAGE_NAMES = ['Seed','Sprout','Young plant','Growing tree','Mature tree'];

function canopy(sp,c){
  const L=c.leaf,D=c.leaf2,H=c.hi;
  switch(sp.kind){
    case 'cone': return `<polygon points="0,-62 -20,-30 20,-30" fill="${L}"/><polygon points="0,-48 -26,-14 26,-14" fill="${D}"/><polygon points="0,-48 -26,-14 0,-14" fill="${L}"/><polygon points="0,-32 -30,4 30,4" fill="${D}"/><polygon points="0,-32 -30,4 0,4" fill="${L}"/><polygon points="0,-62 -8,-48 0,-46" fill="${H}" opacity=".6"/>`;
    case 'snow': return `<polygon points="0,-62 -20,-30 20,-30" fill="${L}"/><polygon points="0,-48 -26,-14 26,-14" fill="${D}"/><polygon points="0,-32 -30,4 30,4" fill="${D}"/><polygon points="0,-32 -30,4 0,4" fill="${L}"/><polygon points="0,-48 -26,-14 0,-14" fill="${L}"/><path d="M0-62 L-9-46 -4-48 0-44 4-48 9-46Z M-26-14 L-18-20 -12-16 -6-21 0-17 6-21 12-16 18-20 26-14 18-16 12-12 6-17 0-13 -6-17 -12-12 -18-16Z M-30 4 L-22-3 -14 1 -6-4 0 0 6-4 14 1 22-3 30 4Z" fill="#fff" opacity="${c===DEADC?0:.92}"/>`;
    case 'tall': return `<ellipse cx="0" cy="-30" rx="17" ry="32" fill="${D}"/><ellipse cx="-4" cy="-34" rx="13" ry="27" fill="${L}"/><ellipse cx="-7" cy="-44" rx="6" ry="11" fill="${H}" opacity=".55"/>`;
    case 'willow': {let s='';for(let i=-4;i<=4;i++){const x=i*6;s+=`<path d="M${x} -22 q${i*1.5} 18 ${i*0.5} 34" stroke="${i%2?D:L}" stroke-width="5" fill="none" stroke-linecap="round"/>`}
      return `<ellipse cx="0" cy="-26" rx="30" ry="18" fill="${D}"/>${s}<ellipse cx="0" cy="-30" rx="26" ry="14" fill="${L}"/><ellipse cx="-8" cy="-36" rx="10" ry="5" fill="${H}" opacity=".6"/>`;}
    case 'maple': return `<circle cx="-14" cy="-14" r="15" fill="${D}"/><circle cx="14" cy="-14" r="15" fill="${D}"/><circle cx="0" cy="-30" r="22" fill="${L}"/><circle cx="-16" cy="-22" r="12" fill="${L}"/><circle cx="16" cy="-22" r="12" fill="${L}"/><path d="M-6 -44 l6 -10 l6 10 z" fill="${H}" opacity=".7"/><circle cx="-7" cy="-36" r="7" fill="${H}" opacity=".5"/>`;
    case 'flat': return `<ellipse cx="0" cy="-20" rx="36" ry="9" fill="${D}"/><ellipse cx="-2" cy="-27" rx="30" ry="9" fill="${L}"/><ellipse cx="6" cy="-34" rx="20" ry="7" fill="${L}"/><ellipse cx="-6" cy="-36" rx="10" ry="3.5" fill="${H}" opacity=".7"/>`;
    case 'bush': {let s='';const xs=[-18,-11,-4,4,11,18];xs.forEach((x,i)=>{const h=26+(i%3)*6;s+=`<path d="M${x*.4} 0 Q${x*.7} ${-h/2} ${x} ${-h}" stroke="${c.trunk}" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="${-h-6}" rx="4" ry="10" fill="${i%2?D:L}"/><ellipse cx="${x-1}" cy="${-h-9}" rx="1.6" ry="4" fill="${H}" opacity=".7"/>`});
      return `<ellipse cx="0" cy="-4" rx="20" ry="7" fill="#7aa35e"/>${s}`;}
    default: { // round
      let dots='';if(c.dots){[[-12,-22],[8,-34],[14,-14],[-4,-8],[-16,-38],[2,-22],[18,-28]].forEach(([x,y])=>dots+=`<circle cx="${x}" cy="${y}" r="2.6" fill="${c.dots}"/>`)}
      return `<circle cx="-15" cy="-12" r="15" fill="${D}"/><circle cx="15" cy="-12" r="15" fill="${D}"/><circle cx="0" cy="-28" r="25" fill="${L}"/><circle cx="-14" cy="-18" r="13" fill="${L}"/><circle cx="14" cy="-18" r="13" fill="${L}"/><circle cx="-8" cy="-38" r="9" fill="${H}" opacity=".45"/>${dots}`;}
  }
}
function trunk(sp,c,h,w){
  const t=c.trunk;
  let s=`<path d="M${-w} 0 L${-w*0.55} ${-h} L${w*0.55} ${-h} L${w} 0 Z" fill="${t}"/><path d="M${w*0.1} 0 L${w*0.15} ${-h} L${w*0.55} ${-h} L${w} 0 Z" fill="#000" opacity=".12"/>`;
  if(sp.bark&&c!==DEADC){for(let y=-h+6;y<-3;y+=8)s+=`<rect x="${-w*0.6}" y="${y}" width="${w*0.6}" height="1.8" rx=".9" fill="#3d3a35"/>`}
  return s;
}
// stage 0-4, dead boolean; returns inner <g> anchored at (50,110) in a 100x120 viewBox
function treeG(id,stage,dead,rare){
  const sp=SP[id]||SP.oak; const c=dead?DEADC:(rare&&RARE[rare])?{...sp,...RARE[rare]}:sp; const deck=!dead&&stage>=3&&(FESTIVE||sp.festive);
  if(stage<=0) return `<ellipse cx="50" cy="108" rx="13" ry="4" fill="#000" opacity=".12"/><ellipse cx="50" cy="104" rx="6" ry="4.5" fill="#9a6b3f"/><path d="M48 101 q2 -2 4 0" stroke="#c99a68" stroke-width="1.4" fill="none"/>`;
  if(stage===1) return `<ellipse cx="50" cy="109" rx="12" ry="3.5" fill="#000" opacity=".12"/><path d="M50 110 V94" stroke="${dead?c.trunk:'#6aa84f'}" stroke-width="2.6" stroke-linecap="round"/><path d="M50 96 q-10 -2 -11 -9 q8 0 11 7z" fill="${c.leaf}"/><path d="M50 94 q9 -4 11 -11 q-9 1 -11 9z" fill="${c.leaf2}"/>`;
  const sc=[0,0,.45,.72,1][stage];
  let body='';
  if(sp.kind==='palm'){
    const h=[0,0,26,44,60][stage];
    body=`<path d="M0 0 Q6 ${-h*0.5} 2 ${-h}" stroke="${c.trunk}" stroke-width="${3+sc*3}" fill="none" stroke-linecap="round"/>`;
    for(let y=-6;y>-h+4;y-=6)body+=`<path d="M${-2-sc*2+(-y/h)*4} ${y} h${4+sc*4}" stroke="#000" opacity=".15" stroke-width="1.2"/>`;
    const fr=[[-30,4],[-22,-12],[0,-18],[22,-12],[30,4]];
    body+=`<g transform="translate(2 ${-h}) scale(${sc+0.15})">`+fr.map(([x,y],i)=>`<path d="M0 0 Q${x*0.5} ${y-10} ${x} ${y}" stroke="${i%2?c.leaf2:c.leaf}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')+(dead?'':'<circle cx="-3" cy="3" r="3" fill="#7a5a3c"/><circle cx="3" cy="4" r="3" fill="#6b4e33"/>')+(deck?starG(0,-4,7)+`<circle cx="-20" cy="-6" r="3" fill="#d94152"/><circle cx="20" cy="-4" r="3" fill="#f2c94c"/>`:'')+`</g>`;
  } else if(sp.kind==='cactus'){
    const s=sc+0.1;
    body=`<g transform="scale(${s})"><rect x="-9" y="-56" width="18" height="56" rx="9" fill="${c.leaf}"/><rect x="0" y="-56" width="9" height="56" rx="4.5" fill="${c.leaf2}"/>`+(stage>=3?`<path d="M-9 -24 h-9 a5 5 0 0 1 -5 -5 v-12 a5 5 0 0 1 10 0 v7 h4" fill="${c.leaf}"/><path d="M9 -32 h8 a5 5 0 0 0 5 -5 v-9 a5 5 0 0 0 -10 0 v4 h-3" fill="${c.leaf2}"/>`:'')+`<path d="M-4 -50 v44 M3 -48 v42" stroke="${c.hi}" stroke-width="1.2" opacity=".7"/>`+(deck?starG(0,-64,7)+`<circle cx="-5" cy="-34" r="3" fill="#d94152"/><circle cx="5" cy="-20" r="3" fill="#f2c94c"/><circle cx="-4" cy="-10" r="3" fill="#fff"/>`:stage===4&&!dead?`<circle cx="0" cy="-58" r="5" fill="${sp.dots}"/><circle cx="0" cy="-58" r="2" fill="#ffe07a"/>`:'')+`</g>`;
  } else {
    const th=[0,0,14,24,30][stage]*(sp.kind==='tall'?1.25:sp.kind==='flat'?1.5:1)*(sp.kind==='bush'?0:1);
    const tw=[0,0,2.2,3.6,5][stage];
    body=(th?trunk(sp,c,th,tw):'')+`<g transform="translate(0 ${-th+2}) scale(${sc})">${canopy(sp,c)}${deck?decoG(sp.kind):''}</g>`;
    if(sp.kind==='flat'&&th)body=`<path d="M0 ${-th*0.6} L${-10*sc} ${-th-2}" stroke="${c.trunk}" stroke-width="${tw*0.8}"/><path d="M0 ${-th*0.5} L${10*sc} ${-th}" stroke="${c.trunk}" stroke-width="${tw*0.7}"/>`+body;
  }
  const tilt=dead?'rotate(-7)':'';
  const fallen=dead?`<ellipse cx="38" cy="110" rx="3" ry="1.6" fill="${c.leaf}"/><ellipse cx="64" cy="109" rx="3" ry="1.6" fill="${c.leaf2}"/><ellipse cx="58" cy="111" rx="2.5" ry="1.4" fill="${c.leaf}"/>`:'';
  return `<ellipse cx="50" cy="110" rx="${14+sc*16}" ry="${3.5+sc*2}" fill="#000" opacity=".13"/><g transform="translate(50 110) ${tilt}">${body}</g>${fallen}${rare&&RARE[rare]&&!dead&&stage>=3?`<g class="twk">${spark(22,46,7,'#fff')}${spark(80,34,6,rare==='golden'?'#fff3b0':'#e3ccff')}${spark(74,72,4.5,'#fff')}</g>`:''}`;
}
function treeSVG(id,stage,dead,cls='',rare){return `<svg viewBox="0 0 100 120" class="${cls}" aria-hidden="true">${treeG(id,stage,dead,rare)}</svg>`}
function decorG(id){
  switch(id){
    case 'rock':return `<ellipse cx="50" cy="110" rx="18" ry="4" fill="#000" opacity=".12"/><path d="M34 110 q-2-14 10-18 q10-4 18 4 q6 6 4 14z" fill="#9aa1a0"/><path d="M50 92 q10-2 14 8 q2 6 2 10 h-10 z" fill="#7f8786"/><path d="M38 98 q6-8 16-6" stroke="#7fbf66" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'mush':return `<ellipse cx="50" cy="110" rx="16" ry="3.5" fill="#000" opacity=".12"/><rect x="40" y="100" width="5" height="10" rx="2" fill="#f4ead6"/><path d="M33 101 q9-14 18 0z" fill="#e0573f"/><circle cx="39" cy="97" r="1.6" fill="#fff"/><circle cx="45" cy="95" r="1.3" fill="#fff"/><rect x="56" y="103" width="4" height="7" rx="2" fill="#f4ead6"/><path d="M51 104 q7-10 14 0z" fill="#d9843c"/>`;
    case 'flowers':return `<ellipse cx="50" cy="110" rx="20" ry="4" fill="#6fae58"/>`+[[38,'#ff8fb1'],[46,'#ffd84a'],[54,'#9ec5ff'],[62,'#ff8fb1']].map(([x,f],i)=>`<path d="M${x} 110 v-${10+i%2*4}" stroke="#4f9a4a" stroke-width="1.6"/><circle cx="${x}" cy="${100-i%2*4}" r="3.6" fill="${f}"/><circle cx="${x}" cy="${100-i%2*4}" r="1.3" fill="#fff6c8"/>`).join('');
    case 'lantern':return `<ellipse cx="50" cy="110" rx="10" ry="3" fill="#000" opacity=".12"/><rect x="48.5" y="80" width="3" height="30" fill="#4a4a48"/><rect x="43" y="68" width="14" height="14" rx="3" fill="#4a4a48"/><rect x="45.5" y="70.5" width="9" height="9" rx="2" fill="#ffd56a"/><circle cx="50" cy="75" r="11" fill="#ffd56a" opacity=".18"/><path d="M42 68 l8-6 8 6z" fill="#3a3a38"/>`;
    case 'bench':return `<ellipse cx="50" cy="110" rx="22" ry="3.5" fill="#000" opacity=".12"/><rect x="30" y="94" width="40" height="5" rx="2" fill="#a8774a"/><rect x="30" y="84" width="40" height="4" rx="2" fill="#a8774a"/><rect x="33" y="88" width="3" height="22" fill="#5a4636"/><rect x="64" y="88" width="3" height="22" fill="#5a4636"/>`;
    case 'snowman':return `<ellipse cx="50" cy="110" rx="16" ry="3.5" fill="#000" opacity=".12"/><circle cx="50" cy="98" r="12" fill="#f8fbfd"/><circle cx="50" cy="80" r="8.5" fill="#f8fbfd"/><path d="M41 98a12 12 0 0 0 20 8" stroke="#d6e3ea" stroke-width="3" fill="none"/><circle cx="47" cy="78" r="1.2" fill="#2d3a31"/><circle cx="53" cy="78" r="1.2" fill="#2d3a31"/><path d="M50 80.5l6 1.5-6 1z" fill="#f08a3c"/><path d="M42 87q8 4 16 0v3q-8 4-16 0z" fill="#d94152"/><rect x="55" y="88" width="3.4" height="9" rx="1.5" fill="#d94152"/><circle cx="50" cy="94" r="1.3" fill="#2d3a31"/><circle cx="50" cy="100" r="1.3" fill="#2d3a31"/><path d="M38 92l-9-6M62 92l9-6" stroke="#7a5a3c" stroke-width="2" stroke-linecap="round"/>`;
    case 'gifts':return `<ellipse cx="50" cy="110" rx="22" ry="3.5" fill="#000" opacity=".12"/><rect x="30" y="94" width="20" height="16" rx="2" fill="#d94152"/><rect x="38" y="94" width="4" height="16" fill="#f2c94c"/><rect x="30" y="100" width="20" height="4" fill="#f2c94c"/><rect x="49" y="88" width="20" height="22" rx="2" fill="#2f7a4f"/><rect x="57" y="88" width="4" height="22" fill="#fff"/><path d="M59 88q-8-8-4-10q4 0 4 10q0-10 4-10q4 2-4 10" fill="#fff"/><rect x="40" y="102" width="14" height="8" rx="1.5" fill="#f2c94c"/><rect x="46" y="102" width="3" height="8" fill="#d94152"/>`;
    case 'pond':return `<ellipse cx="50" cy="106" rx="28" ry="9" fill="#7a6a52"/><ellipse cx="50" cy="105" rx="25" ry="7.5" fill="#6cc0d8"/><ellipse cx="42" cy="103" rx="8" ry="2" fill="#bfe8f2" opacity=".8"/><ellipse cx="60" cy="107" rx="5" ry="2" fill="#5fae5a"/><circle cx="60" cy="106" r="1.5" fill="#ff8fb1"/>`;
  }
  return '';
}
function decorSVG(id){return `<svg viewBox="0 0 100 120" aria-hidden="true">${decorG(id)}</svg>`}
const COIN_SVG=`<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#f2b53a"/><circle cx="12" cy="12" r="8" fill="#ffd166"/><path d="M12 6.5c-2.6 2.4-3.2 5.3-.2 8.6M12 6.5c2.6 2.4 3.2 5.3.2 8.6M12 9v8.5" stroke="#c98b18" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;
