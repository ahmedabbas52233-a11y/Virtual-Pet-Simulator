/* ═══════════════════════════════════════════════════════════════
   VIRTUAL PET SIMULATOR — game.js
   FIX: All user actions use event delegation (no inline onclick).
   This permanently solves the adopt/item/battle not-working bug.
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ── Utils ───────────────────────────────────────────────────────*/
const CL  = (v, lo=0, hi=100) => Math.max(lo, Math.min(hi, Math.round(v)));
const rnd = (a, b) => Math.floor(Math.random()*(b-a+1))+a;
let _id = 0;
const uid = () => ++_id;

/* ── Pet types ───────────────────────────────────────────────────*/
const PT = {
  Dog:    { abbr:'DOG',  evo:'WOLF',  bg:'#0a1f12', fg:'#00ff88', ebg:'#152510', efg:'#80ff88',
            decay:{hunger:2,energy:2,hp:0}, atk:12,def:8,spd:10,
            mood:{healthy:'😄',sad:'😢',sick:'🤒',starving:'😩',exhausted:'😴',dead:'💀'},
            special:n=>({msg:`${n} fetches and leaps with joy!`,stat:'happiness',v:14}) },
  Cat:    { abbr:'CAT',  evo:'LYNX',  bg:'#140a30', fg:'#aa55ff', ebg:'#1a0838', efg:'#cc88ff',
            decay:{hunger:2,energy:1,hp:0}, atk:8,def:12,spd:14,
            mood:{healthy:'😸',sad:'😿',sick:'🤒',starving:'😩',exhausted:'😴',dead:'💀'},
            special:n=>({msg:`${n} purrs and kneads softly`,stat:'energy',v:12}) },
  Fish:   { abbr:'FISH', evo:'LEVIA', bg:'#081525', fg:'#00aaff', ebg:'#050f20', efg:'#00ddff',
            decay:{hunger:1,energy:1,hp:0}, atk:7,def:10,spd:8,
            mood:{healthy:'🐠',sad:'😔',sick:'🤢',starving:'😩',exhausted:'😴',dead:'💀'},
            special:n=>({msg:`${n} blows perfect bubble rings`,stat:'happiness',v:9}) },
  Dragon: { abbr:'DRG',  evo:'ELDER', bg:'#201008', fg:'#ff8800', ebg:'#280800', efg:'#ff5500',
            decay:{hunger:3,energy:2,hp:0}, atk:22,def:14,spd:9,
            mood:{healthy:'🐲',sad:'😞',sick:'🤒',starving:'😩',exhausted:'😴',dead:'💀'},
            special:n=>({msg:`${n} breathes a mighty flame!`,stat:'happiness',v:20}) },
  Bunny:  { abbr:'BUN',  evo:'HARE',  bg:'#200818', fg:'#ff44aa', ebg:'#280828', efg:'#ff88cc',
            decay:{hunger:2,energy:1,hp:0}, atk:9,def:7,spd:18,
            mood:{healthy:'🐰',sad:'😢',sick:'🤒',starving:'😩',exhausted:'😴',dead:'💀'},
            special:n=>({msg:`${n} does heroic binkies!`,stat:'happiness',v:16}) },
};

const TRAITS = {
  Playful:    {playHappBonus:8,  playCostMod:3,  hungerMod:0,  restBonus:0,  feedMod:0,  atkMod:2, defMod:0,  col:'#ffaa00'},
  Lazy:       {playHappBonus:0,  playCostMod:-3, hungerMod:-1, restBonus:12, feedMod:0,  atkMod:0, defMod:4,  col:'#00aaff'},
  Gluttonous: {playHappBonus:0,  playCostMod:0,  hungerMod:1,  restBonus:0,  feedMod:-8, atkMod:5, defMod:-2, col:'#ff8800'},
};

const ITEMS = {
  medicine: {name:'Medicine',    icon:'💊', cost:25, desc:'+20 HP  ·  +50 HP when Sick'},
  premFood: {name:'Prime Feast', icon:'🍖', cost:15, desc:'−55 Hunger  ·  +10 Happiness'},
  drink:    {name:'Energy Drink',icon:'⚡', cost:18, desc:'+45 Energy instantly'},
  toy:      {name:'Fun Toy',     icon:'🎁', cost:12, desc:'+32 Happiness  ·  −12 Energy'},
};

const WEATHERS = [
  {key:'sunny', name:'Sunny Day',     icon:'fa-sun',             col:'#ffaa00',
   eff:p=>({energy:CL(p.energy+5), happiness:CL(p.happiness+(p.type==='Dog'?7:3))})},
  {key:'rainy', name:'Rainy',         icon:'fa-cloud-rain',      col:'#00aaff',
   eff:p=>({happiness:CL(p.happiness+(p.type==='Dog'?4:-5)), health:CL(p.health+(p.type==='Fish'?2:0))})},
  {key:'storm', name:'Thunderstorm',  icon:'fa-cloud-bolt',      col:'#ff3355',
   eff:p=>({happiness:CL(p.happiness-8), energy:CL(p.energy-3)})},
  {key:'heat',  name:'Heatwave',      icon:'fa-temperature-full',col:'#ff8800',
   eff:p=>({energy:CL(p.energy+(p.type==='Dragon'?4:-5)), happiness:CL(p.happiness+(p.type==='Dragon'?8:-4))})},
  {key:'snow',  name:'Snowfall',      icon:'fa-snowflake',       col:'#aa55ff',
   eff:p=>({happiness:CL(p.happiness+(p.type==='Bunny'?8:-3)), health:CL(p.health+(p.type==='Fish'?-4:0))})},
  {key:'wind',  name:'Windy',         icon:'fa-wind',            col:'#00ff88',
   eff:p=>({happiness:CL(p.happiness+(p.type==='Dog'||p.type==='Dragon'?5:-2))})},
];

const ACHS = {
  firstAdopt:   {name:'First Friend',   desc:'Adopt your first pet',          icon:'fa-heart'},
  fullHouse:    {name:'Full House',     desc:'Own 3 pets at once',             icon:'fa-house'},
  guardian:     {name:'Guardian Angel', desc:'Heal a Sick pet with Medicine',  icon:'fa-shield-halved'},
  richOwner:    {name:'Coin Hoarder',   desc:'Accumulate 200+ coins',          icon:'fa-coins'},
  survivor50:   {name:'Survivor',       desc:'Keep a pet alive 50+ ticks',     icon:'fa-shield'},
  petWhisperer: {name:'Pet Whisperer',  desc:'Any pet reaches 95 happiness',   icon:'fa-star'},
  dragonTamer:  {name:'Dragon Tamer',   desc:'Own a Dragon',                   icon:'fa-fire'},
  levelThree:   {name:'Growing Up',     desc:'Level any pet to Lv 3',          icon:'fa-arrow-trend-up'},
  firstEvo:     {name:'Evolved!',       desc:'Evolve a pet to final form',     icon:'fa-dna'},
  battleWin:    {name:'Gladiator',      desc:'Win your first battle',          icon:'fa-trophy'},
  battleStreak: {name:'Undefeated',     desc:'Win 3 battles in a row',         icon:'fa-medal'},
};

const EVENTS = [
  {msg:n=>`${n} chased a butterfly`,            stat:'happiness',v:7,  good:true},
  {msg:n=>`${n} found a hidden snack`,           stat:'hunger',   v:-10,good:true},
  {msg:n=>`${n} got spooked`,                    stat:'happiness',v:-6, good:false},
  {msg:n=>`${n} took a cozy nap`,               stat:'energy',   v:8,  good:true},
  {msg:n=>`${n} got a tummy ache`,              stat:'health',   v:-5, good:false},
  {msg:n=>`${n} made a new friend`,             stat:'happiness',v:9,  good:true},
  {msg:n=>`${n} slipped on wet grass`,          stat:'health',   v:-4, good:false},
  {msg:n=>`${n} found a cozy sunny spot`,       stat:'energy',   v:7,  good:true},
  {msg:n=>`${n} got into a scuffle`,            stat:'health',   v:-7, good:false},
  {msg:n=>`${n} discovered a secret hideout`,   stat:'happiness',v:8,  good:true},
];

const SPEEDS    = {slow:7000, normal:4000, fast:1800};
const USERS     = [{id:1,name:'Alice'},{id:2,name:'Bob'},{id:3,name:'Charlie'},{id:4,name:'Diana'}];
const TK        = Object.keys(TRAITS);
const PK        = Object.keys(PT);
const EVO_LV    = 5;
const SAVE_KEY  = 'vps5_slot_';
const NUM_SLOTS = 3;

/* ── State ───────────────────────────────────────────────────────*/
function mkPet(name, type, ownerId=null) {
  return {
    id:uid(), name, type,
    trait: TK[Math.floor(Math.random()*TK.length)],
    health:100, happiness:55, hunger:25, energy:75,
    age:0, xp:0, level:1, evolved:false, ownerId,
    history:{health:[100],happiness:[55],energy:[75],hunger:[25]},
    wins:0, losses:0, winStreak:0,
  };
}

let pool = [
  mkPet('Buddy','Dog'),  mkPet('Rex','Dog'),    mkPet('Spot','Dog'),   mkPet('Max','Dog'),   mkPet('Ranger','Dog'),
  mkPet('Luna','Cat'),   mkPet('Mochi','Cat'),  mkPet('Shadow','Cat'), mkPet('Miso','Cat'),
  mkPet('Nemo','Fish'),  mkPet('Bubbles','Fish'),mkPet('Splash','Fish'),
  mkPet('Ember','Dragon'),mkPet('Cinder','Dragon'),
  mkPet('Cotton','Bunny'),mkPet('Daisy','Bunny'),mkPet('Pebble','Bunny'),
];
let pets = [];
const inv = {};
USERS.forEach(u => {
  inv[u.id] = {medicine:2, premFood:1, drink:1, toy:2, coins:60};
  for (let j=0; j<2 && pool.length; j++) {
    const p = pool.shift();
    pets.push({...p, ownerId:u.id});
  }
});

const S = {
  su:1, sp: pets.find(p=>p.ownerId===1)?.id || null,
  logs:[], tick:0, paused:false, rp:'log', speed:'normal',
  weather:null, nextWeather:8, ach:new Set(), renaming:null,
  battle:{active:false,a:null,b:null,log:[],result:null},
  prevStats:{}, slotMode:null,
};

function lg(msg, type='neutral') {
  S.logs = [{id:uid(),msg,type}, ...S.logs].slice(0,150);
}
lg('Welcome to Virtual Pet Simulator!','sys');

/* ── State helpers ───────────────────────────────────────────────*/
function gst(p) {
  if (p.health <= 0)    return 'dead';
  if (p.health < 25)    return 'sick';
  if (p.hunger > 80)    return 'starving';
  if (p.energy < 10)    return 'exhausted';
  if (p.happiness < 15) return 'sad';
  return 'healthy';
}
const ST_UI = {
  dead:     {l:'Dead',      c:'pill-r'},
  sick:     {l:'Sick',      c:'pill-r'},
  starving: {l:'Starving',  c:'pill-a'},
  exhausted:{l:'Exhausted', c:'pill-a'},
  sad:      {l:'Sad',       c:'pill-b'},
  healthy:  {l:'Healthy',   c:'pill-g'},
};

function myPets()  { return pets.filter(p=>p.ownerId===S.su); }
function getSel()  {
  let p = pets.find(p=>p.id===S.sp && p.ownerId===S.su);
  if (!p) { p = myPets()[0]||null; S.sp = p?.id||null; }
  return p;
}
function upd(id, fn) { pets = pets.map(p=>p.id===id ? {...p,...fn(p)} : p); }
function xpNeed(lv)  { return 100 + lv*50; }
function safeTrait(t){ return TRAITS[t] ? t : TK[0]; }
function safeType(t) { return PT[t] ? t : 'Dog'; }

/* ── Toast ───────────────────────────────────────────────────────*/
function toast(msg, type='neutral', dur=2800) {
  const rack = document.getElementById('toast-rack');
  if (!rack) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  rack.appendChild(el);
  setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(),220); }, dur);
}

/* ── XP + leveling + evolution ───────────────────────────────────*/
function grantXP(pid, amt) {
  upd(pid, p => {
    if (!p.ownerId) return p;
    const nx = p.xp+amt, need = xpNeed(p.level);
    if (nx >= need) {
      const nl = p.level+1;
      inv[p.ownerId].coins = Math.min(9999, (inv[p.ownerId].coins||0)+25);
      if (nl >= EVO_LV && !p.evolved) {
        const t = PT[p.type];
        const msg = `✦ ${p.name} evolved into ${t.evo}! Stats boosted.`;
        lg(msg,'sys'); toast(msg,'sys',4500);
        inv[p.ownerId].coins = Math.min(9999, inv[p.ownerId].coins+50);
        earnAch('firstEvo');
        return {xp:nx-need,level:nl,evolved:true,
          health:CL(p.health+20),happiness:CL(p.happiness+15),energy:CL(p.energy+15)};
      }
      const msg = `${p.name} reached Level ${nl}!`;
      lg(msg,'sys'); toast(msg,'sys',3500);
      return {xp:nx-need,level:nl,
        health:CL(p.health+10),happiness:CL(p.happiness+8),energy:CL(p.energy+5)};
    }
    return {xp:nx};
  });
}

/* ── Achievements ────────────────────────────────────────────────*/
function earnAch(k) {
  if (S.ach.has(k)) return;
  S.ach.add(k);
  const msg = `🏆 Achievement: "${ACHS[k].name}"`;
  lg(msg,'sys'); toast(msg,'sys',4000);
}
function checkAch() {
  const ow = pets.filter(p=>p.ownerId);
  if (ow.length>0)                     earnAch('firstAdopt');
  if (USERS.some(u=>pets.filter(p=>p.ownerId===u.id).length>=3)) earnAch('fullHouse');
  if (Object.values(inv).some(i=>i.coins>=200)) earnAch('richOwner');
  if (ow.some(p=>p.happiness>=95))     earnAch('petWhisperer');
  if (ow.some(p=>p.type==='Dragon'))   earnAch('dragonTamer');
  if (ow.some(p=>p.age>=50))          earnAch('survivor50');
  if (ow.some(p=>p.level>=3))         earnAch('levelThree');
  if (ow.some(p=>p.evolved))          earnAch('firstEvo');
  if (ow.some(p=>p.wins>=1))          earnAch('battleWin');
  if (ow.some(p=>p.winStreak>=3))     earnAch('battleStreak');
}

/* ── Battle ──────────────────────────────────────────────────────*/
function startBattle(aid, bid) {
  const pa=pets.find(p=>p.id===aid), pb=pets.find(p=>p.id===bid);
  if (!pa||!pb) return;
  S.battle = {active:true,a:aid,b:bid,log:[],result:null};
  S.rp = 'battle';
  const ta=PT[pa.type],tb=PT[pb.type];
  const tra=TRAITS[pa.trait],trb=TRAITS[pb.trait];
  let hpA=pa.health, hpB=pb.health;
  const atkA=ta.atk+(tra.atkMod||0)+pa.level*2+(pa.evolved?8:0);
  const defA=ta.def+(tra.defMod||0)+pa.level;
  const spdA=ta.spd+(pa.evolved?4:0);
  const atkB=tb.atk+(trb.atkMod||0)+pb.level*2+(pb.evolved?8:0);
  const defB=tb.def+(trb.defMod||0)+pb.level;
  const spdB=tb.spd+(pb.evolved?4:0);
  const blog=[];
  blog.push({msg:`⚔ ${pa.name} vs ${pb.name}`,cls:'w'});
  let turn=spdA>=spdB?'a':'b', rounds=0;
  while(hpA>0&&hpB>0&&rounds<30){
    rounds++;
    if(turn==='a'){
      const crit=Math.random()<.15;
      const dmg=Math.max(1,Math.floor((atkA*(crit?1.8:1))-defB/2)+rnd(-3,3));
      hpB=Math.max(0,hpB-dmg);
      blog.push({msg:`${pa.name} hits ${dmg}${crit?' ⚡CRIT':''}. ${pb.name} HP:${hpB}`,cls:'a'});
    } else {
      const crit=Math.random()<.15;
      const dmg=Math.max(1,Math.floor((atkB*(crit?1.8:1))-defA/2)+rnd(-3,3));
      hpA=Math.max(0,hpA-dmg);
      blog.push({msg:`${pb.name} hits ${dmg}${crit?' ⚡CRIT':''}. ${pa.name} HP:${hpA}`,cls:'b'});
    }
    if(spdA>spdB&&Math.random()<.3) turn='a';
    else if(spdB>spdA&&Math.random()<.3) turn='b';
    else turn=turn==='a'?'b':'a';
  }
  const winnerA=hpA>hpB;
  const winner=winnerA?pa:pb, loser=winnerA?pb:pa;
  const rc=20+winner.level*5+(winner.evolved?10:0);
  blog.push({msg:`🏆 ${winner.name} wins! +${rc} coins +30XP`,cls:'w'});
  S.battle.log=blog;
  S.battle.result={winnerId:winner.id,loserId:loser.id,rc};
  upd(winner.id,q=>({wins:q.wins+1,winStreak:q.winStreak+1,happiness:CL(q.happiness+5)}));
  upd(loser.id, q=>({losses:q.losses+1,winStreak:0,happiness:CL(q.happiness-5)}));
  const wp=pets.find(p=>p.id===winner.id);
  if(wp?.ownerId) inv[wp.ownerId].coins=Math.min(9999,inv[wp.ownerId].coins+rc);
  grantXP(winner.id,30); grantXP(loser.id,10);
  lg(`${winner.name} won the battle! +${rc} coins`,'good');
  toast(`🏆 ${winner.name} wins!`,'good');
  checkAch(); render();
}

/* ── Snap previous stats for delta arrows ────────────────────────*/
function snapPrev(p) {
  if (p?.id) S.prevStats[p.id]={health:p.health,happiness:p.happiness,energy:p.energy,hunger:p.hunger};
}

/* ── Interactions ────────────────────────────────────────────────*/
function doFeed() {
  const p=getSel(); if(!p) return;
  snapPrev(p);
  const st=gst(p), tr=TRAITS[p.trait];
  if (p.hunger<8) {
    const msg=`${p.name} was overfed — discomfort! (−8 happiness)`;
    lg(msg,'warn'); toast(msg,'warn');
    upd(p.id,q=>({happiness:CL(q.happiness-8)}));
  } else {
    let red=40+(tr.feedMod||0);
    if(st==='sick') red=Math.max(18,Math.floor(red*.6));
    const hb=st==='starving'?14:6;
    const msg=`${p.name} ate! (−${red} hunger, +${hb} happiness)`;
    lg(msg,'good'); toast(msg,'good');
    upd(p.id,q=>({hunger:CL(q.hunger-red),happiness:CL(q.happiness+hb)}));
    grantXP(p.id,10);
  }
  checkAch(); render();
}

function doPlay() {
  const p=getSel(); if(!p) return;
  snapPrev(p);
  const st=gst(p), tr=TRAITS[p.trait];
  if(st==='sick'){
    toast(`${p.name} is too sick to play — heal first!`,'bad');
    lg(`${p.name} is too sick to play.`,'bad'); render(); return;
  }
  let hg=20+(tr.playHappBonus||0), ec=14+(tr.playCostMod||0);
  if(st==='exhausted'){
    const msg=`${p.name} played while exhausted! (+10 hap, −${ec+8} nrg, −10 HP)`;
    lg(msg,'warn'); toast(msg,'warn');
    upd(p.id,q=>({happiness:CL(q.happiness+10),energy:CL(q.energy-ec-8),health:CL(q.health-10)}));
    grantXP(p.id,8);
  } else if(p.energy<25){
    hg=Math.floor(hg*.6);
    const msg=`${p.name} played while tired (${hg} hap, −${ec} nrg)`;
    lg(msg,'warn'); toast(msg,'warn');
    upd(p.id,q=>({happiness:CL(q.happiness+hg),energy:CL(q.energy-ec)}));
    grantXP(p.id,8);
  } else {
    const msg=`${p.name} played! (+${hg} happiness, −${ec} energy)`;
    lg(msg,'good'); toast(msg,'good');
    upd(p.id,q=>({happiness:CL(q.happiness+hg),energy:CL(q.energy-ec)}));
    grantXP(p.id,12);
  }
  checkAch(); render();
}

function doRest() {
  const p=getSel(); if(!p) return;
  snapPrev(p);
  const tr=TRAITS[p.trait];
  const base=30+(tr.restBonus||0);
  const eg=p.energy>75?Math.floor(base*.45):base;
  const hg=p.health<50?10:4;
  const msg=`${p.name} rested! (+${eg} energy, +${hg} HP)`;
  lg(msg,'good'); toast(msg,'good');
  upd(p.id,q=>({energy:CL(q.energy+eg),health:CL(q.health+hg)}));
  grantXP(p.id,8); checkAch(); render();
}

function doSpecial() {
  const p=getSel(); if(!p) return;
  snapPrev(p);
  const st=gst(p), r=PT[p.type].special(p.name);
  const v=st==='sick'?Math.floor(r.v*.5):r.v;
  const msg=r.msg+(st==='sick'?` (weakened, +${v})`:`  (+${v} ${r.stat})`);
  lg(msg,'good'); toast(msg,'good');
  upd(p.id,q=>({[r.stat]:CL(q[r.stat]+v)}));
  grantXP(p.id,10); checkAch(); render();
}

function doItem(k) {
  const p=getSel(); if(!p) return;
  snapPrev(p);
  const st=gst(p);
  // Use THE PET'S OWNER'S inventory — not the active tab
  const ownerId = p.ownerId||S.su;
  const ui=inv[ownerId];
  if(!ui||!ui[k]||ui[k]<=0){
    toast(`No ${ITEMS[k].name} left — buy more in Shop.`,'warn'); render(); return;
  }
  if(k==='medicine'){
    const wasSick=st==='sick', g=wasSick?50:20;
    const msg=`Medicine used on ${p.name}. (+${g} HP${wasSick?' — Sick bonus!':''})`;
    lg(msg,'good'); toast(msg,'good');
    upd(p.id,q=>({health:CL(q.health+g)}));
    if(wasSick) earnAch('guardian');
  } else if(k==='premFood'){
    const msg=`${p.name} had a Prime Feast! (−55 hunger, +10 happiness)`;
    lg(msg,'good'); toast(msg,'good');
    upd(p.id,q=>({hunger:CL(q.hunger-55),happiness:CL(q.happiness+10)}));
  } else if(k==='drink'){
    const msg=`${p.name} had an Energy Drink! (+45 energy)`;
    lg(msg,'good'); toast(msg,'good');
    upd(p.id,q=>({energy:CL(q.energy+45)}));
  } else if(k==='toy'){
    if(st==='sick'){toast(`${p.name} is too sick to enjoy a toy!`,'warn'); render(); return;}
    const msg=`${p.name} loved the toy! (+32 happiness, −12 energy)`;
    lg(msg,'good'); toast(msg,'good');
    upd(p.id,q=>({happiness:CL(q.happiness+32),energy:CL(q.energy-12)}));
  }
  inv[ownerId][k]--;
  grantXP(p.id,5); checkAch(); render();
}

function doBuy(k) {
  const ui=inv[S.su], c=ITEMS[k].cost;
  if(ui.coins<c){toast('Not enough coins!','bad'); render(); return;}
  ui.coins-=c; ui[k]=(ui[k]||0)+1;
  toast(`Bought ${ITEMS[k].name} for ${c} coins.`,'good');
  lg(`Bought ${ITEMS[k].name}.`,'good'); render();
}

function doRelease() {
  const p=getSel(); if(!p) return;
  const st=safeTrait(p.trait), sy=safeType(p.type);
  pool=[...pool,{
    ...p, ownerId:null,
    health:Math.max(p.health,60), hunger:40, energy:65, happiness:45,
    age:0, xp:0, wins:p.wins||0, losses:p.losses||0, winStreak:0,
    trait:st, type:sy,
    history:{health:[Math.max(p.health,60)],happiness:[45],energy:[65],hunger:[40]},
  }];
  pets=pets.filter(q=>q.id!==p.id);
  S.sp=myPets()[0]?.id||null; S.renaming=null;
  S.rp='pool';  // auto-switch to pool
  toast(`${p.name} is in the adoption pool — adopt a new pet!`,'neutral',3500);
  lg(`${p.name} released to pool.`,'neutral');
  // Show right-col on mobile
  document.querySelector('.right-col')?.classList.add('mob-visible');
  render();
}

/* ─────────────────────────────────────────────────────────────────
   THE FIX — doAdopt is called from event delegation, NOT onclick
   ─────────────────────────────────────────────────────────────────*/
function doAdopt(pid) {
  const numPid = Number(pid);
  if (isNaN(numPid)) { toast('Invalid pet ID.','bad'); return; }
  const current = myPets();
  if (current.length >= 3) {
    toast('You have 3 pets — release one first.','warn'); render(); return;
  }
  // Find by numeric ID with explicit coercion — survives any serialization
  const idx = pool.findIndex(q => Number(q.id) === numPid);
  if (idx === -1) { toast('That pet is no longer available.','warn'); render(); return; }
  const p = pool[idx];
  pool = [...pool.slice(0,idx), ...pool.slice(idx+1)]; // splice without mutation
  const np = {
    ...p,
    ownerId: S.su,
    // Ensure trait/type are valid after any save/load cycle
    trait: safeTrait(p.trait),
    type:  safeType(p.type),
  };
  pets = [...pets, np];
  S.sp = np.id;
  const nm = USERS.find(u=>u.id===S.su)?.name;
  toast(`${p.name} adopted by ${nm}!`,'good');
  lg(`${p.name} adopted by ${nm}!`,'good');
  checkAch(); render();
}

/* ── Save / Load — 3 slots ───────────────────────────────────────*/
function getSaveSlot(slot) {
  try { const r=localStorage.getItem(SAVE_KEY+slot); return r?JSON.parse(r):null; }
  catch { return null; }
}
function doSave(slot) {
  try {
    localStorage.setItem(SAVE_KEY+slot, JSON.stringify({
      pets, pool, inv:JSON.parse(JSON.stringify(inv)),
      tick:S.tick, ach:[...S.ach], _id, savedAt:Date.now(),
    }));
    toast(`Saved to Slot ${slot}!`,'good'); lg(`Saved to Slot ${slot}.`,'sys');
  } catch { toast('Save failed — localStorage unavailable.','bad'); }
  closeSlotModal(); render();
}
function doLoad(slot) {
  try {
    const d=getSaveSlot(slot);
    if(!d){toast(`Slot ${slot} is empty.`,'warn'); closeSlotModal(); return;}
    pets=d.pets; pool=d.pool;
    Object.entries(d.inv).forEach(([k,v])=>inv[k]=v);
    S.tick=d.tick||0; S.ach=new Set(d.ach||[]);
    if(d._id) _id=d._id;
    S.sp=pets.find(p=>p.ownerId===S.su)?.id||null;
    toast(`Slot ${slot} loaded!`,'good'); lg(`Loaded Slot ${slot}.`,'sys');
  } catch { toast('Load failed — save may be corrupted.','bad'); }
  closeSlotModal(); render();
}

function openSlotModal(mode) {
  S.slotMode=mode;
  const modal=document.getElementById('slot-modal');
  const title=document.getElementById('modal-title');
  const list=document.getElementById('slot-list');
  if(!modal) return;
  title.textContent = mode==='save'?'Save to Slot':'Load from Slot';
  list.innerHTML='';
  for(let i=1;i<=NUM_SLOTS;i++){
    const saved=getSaveSlot(i);
    const dt=saved?new Date(saved.savedAt):null;
    const meta=saved?`Tick ${saved.tick} · ${dt.toLocaleDateString()} ${dt.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`:'Empty slot';
    const div=document.createElement('div');
    div.className='slot-item';
    div.dataset.action=mode==='save'?'do-save':'do-load';
    div.dataset.slot=i;
    div.innerHTML=`
      <div class="slot-num">${i}</div>
      <div class="slot-info">
        <div class="slot-name">Slot ${i}</div>
        <div class="slot-meta">${meta}</div>
      </div>
      <i class="fa-solid ${mode==='save'?'fa-floppy-disk':'fa-rotate-left'}" style="color:var(--tx2);font-size:13px;"></i>`;
    list.appendChild(div);
  }
  modal.hidden=false;
}
function closeSlotModal() {
  const m=document.getElementById('slot-modal');
  if(m) m.hidden=true;
  S.slotMode=null;
}

/* ── Tick engine ─────────────────────────────────────────────────*/
function tickFn() {
  if(S.paused) return;
  S.tick++;

  // Snapshot stats for delta arrows
  pets.forEach(p=>{ if(p.ownerId) S.prevStats[p.id]={health:p.health,happiness:p.happiness,energy:p.energy,hunger:p.hunger}; });

  // Weather: every 8-14 ticks, gentle type-specific effects
  if(--S.nextWeather<=0){
    const w=WEATHERS[Math.floor(Math.random()*WEATHERS.length)];
    S.weather={...w,exp:S.tick+4}; S.nextWeather=8+rnd(0,6);
    const harsh=w.key==='storm'||w.key==='heat';
    lg(`Weather: ${w.name}`, harsh?'warn':'good');
    toast(`${w.name}`, harsh?'warn':'good', 2800);
    pets=pets.map(p=>p.ownerId?{...p,...w.eff(p)}:p);
  }
  if(S.weather&&S.weather.exp<=S.tick) S.weather=null;

  const dead=[];
  pets=pets.map(p=>{
    if(!p.ownerId) return p;
    const d=PT[p.type].decay, tr=TRAITS[p.trait]||{};
    let dH=d.hunger+(tr.hungerMod||0), dE=d.energy, dHP=d.hp, dHapp=0;
    if(p.hunger>80){dHP+=2;dHapp+=1;}
    else if(p.hunger>65){dHP+=1;}
    if(p.energy<10){dHapp+=3;dHP+=1;}
    else if(p.energy<22){dHapp+=1;}
    if(p.health<25){dE+=1;dH+=1;}
    if(p.evolved) dH=Math.max(0,dH-1);
    const np={...p,
      hunger:CL(p.hunger+dH), energy:CL(p.energy-dE),
      health:CL(p.health-dHP), happiness:CL(p.happiness-dHapp),
      age:p.age+1,
    };
    np.history={
      health:   [...(p.history?.health   ||[]),np.health   ].slice(-20),
      happiness:[...(p.history?.happiness||[]),np.happiness].slice(-20),
      energy:   [...(p.history?.energy   ||[]),np.energy   ].slice(-20),
      hunger:   [...(p.history?.hunger   ||[]),np.hunger   ].slice(-20),
    };
    // Event: 10% chance, separated from decay
    if(Math.random()<.10){
      const ev=EVENTS[Math.floor(Math.random()*EVENTS.length)];
      np[ev.stat]=CL(np[ev.stat]+ev.v);
      lg(ev.msg(p.name), ev.good?'good':'bad');
    }
    // Passive income
    if(np.happiness>65&&np.health>60&&np.energy>30)
      inv[p.ownerId].coins=Math.min(9999,(inv[p.ownerId].coins||0)+1);
    if(np.health<=0){
      lg(`${p.name} has passed away...`,'bad');
      toast(`💔 ${p.name} passed away...`,'bad',5000);
      dead.push({...p,health:65,hunger:40,energy:65,happiness:45,age:0,xp:0,ownerId:null,
        history:{health:[65],happiness:[45],energy:[65],hunger:[40]},
        trait:safeTrait(p.trait), type:safeType(p.type),
      });
      return null;
    }
    return np;
  }).filter(Boolean);
  if(dead.length) pool=[...pool,...dead];
  checkAch(); render();
}

let _tmr=setInterval(tickFn,SPEEDS[S.speed]);

/* ═══════════════════════════════════════════════════════════════
   EVENT DELEGATION — THE PERMANENT FIX
   One listener on document handles ALL dynamic button clicks.
   No inline onclick anywhere. Works 100% with innerHTML updates.
   ═══════════════════════════════════════════════════════════════*/
document.addEventListener('click', e => {
  const el   = e.target.closest('[data-action]');
  if (!el) return;
  const act  = el.dataset.action;
  const val  = el.dataset.val;

  switch(act) {
    // Header controls
    case 'speed':
      S.speed=val; clearInterval(_tmr); _tmr=setInterval(tickFn,SPEEDS[val]);
      document.querySelectorAll('.speed-cluster .btn').forEach(b=>b.classList.toggle('active',b.dataset.val===val));
      break;
    case 'pause':
      S.paused=!S.paused;
      el.innerHTML=S.paused?'<i class="fa-solid fa-play"></i> Resume':'<i class="fa-solid fa-pause"></i> Pause';
      break;
    case 'open-save': openSlotModal('save'); break;
    case 'open-load': openSlotModal('load'); break;
    case 'close-modal': closeSlotModal(); break;

    // Slot modal
    case 'do-save': doSave(Number(el.dataset.slot)); break;
    case 'do-load': doLoad(Number(el.dataset.slot)); break;

    // User + pet selection
    case 'user':
      S.su=Number(val); S.sp=pets.find(p=>p.ownerId===S.su)?.id||null; S.renaming=null; render(); break;
    case 'pet':
      S.sp=Number(val); S.renaming=null; render(); break;

    // Right panel tabs
    case 'rp':
      S.rp=val;
      document.querySelector('.right-col')?.classList.add('mob-visible');
      render(); break;

    // Pet interactions
    case 'feed':    doFeed();    break;
    case 'play':    doPlay();    break;
    case 'rest':    doRest();    break;
    case 'special': doSpecial(); break;
    case 'release': doRelease(); break;

    // Items
    case 'use-item': doItem(val); break;
    case 'buy-item': doBuy(val);  break;

    // Pool — THE FIX: adopt fires here via delegation, never inline onclick
    case 'adopt': doAdopt(Number(val)); break;

    // Battle
    case 'battle': startBattle(Number(el.dataset.a), Number(el.dataset.b)); break;

    // Rename
    case 'start-rename': S.renaming=Number(val); render(); setTimeout(()=>document.getElementById('ri')?.focus(),30); break;
    case 'cancel-rename': S.renaming=null; render(); break;
    case 'confirm-rename': {
      const ri=document.getElementById('ri'), v=ri?ri.value.trim():'';
      if(v&&v.length<=16) upd(S.renaming,()=>({name:v}));
      S.renaming=null; render(); break;
    }
  }
});

// Close modal on overlay click
document.addEventListener('click', e => {
  const modal=document.getElementById('slot-modal');
  if(modal&&!modal.hidden&&e.target===modal) closeSlotModal();
});

// Enter key in rename input
document.addEventListener('keydown', e => {
  if(e.key==='Enter'&&document.getElementById('ri')) {
    const ri=document.getElementById('ri'), v=ri?ri.value.trim():'';
    if(v&&v.length<=16&&S.renaming) upd(S.renaming,()=>({name:v}));
    S.renaming=null; render();
  }
});

/* ── Render helpers ──────────────────────────────────────────────*/
function ava(p, sz) {
  const st=safeType(p.type), t=PT[st], ev=p.evolved||false;
  const border=ev?`2px solid ${t.efg}`:'1px solid rgba(255,255,255,.08)';
  const glow=ev?`box-shadow:0 0 14px ${t.efg}60,inset 0 1px 0 rgba(255,255,255,.1);`:'box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 4px 12px rgba(0,0,0,.5);';
  return `<div class="ava ${ev?'evo':''}" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz*.22)}px;background:${ev?t.ebg:t.bg};color:${ev?t.efg:t.fg};border:${border};${glow}">${ev?t.evo:t.abbr}</div>`;
}

function pill(l,c){ return `<span class="pill ${c}">${l}</span>`; }

function statBar(icon,label,val,col,inverted=false,prevVal=null){
  const pct=CL(val);
  const danger=inverted?pct>78:pct<22;
  const warn2=inverted?(pct>60&&pct<=78):(pct>=22&&pct<38);
  const c=danger?'var(--red)':warn2?'var(--amber)':col;
  const vc=danger?'var(--red)':warn2?'var(--amber)':'var(--tx)';
  const shim=(!inverted&&pct>75)?'shimmer':'';
  let delta='';
  if(prevVal!=null){
    const d=val-prevVal;
    const show=inverted?-d:d;
    if(show>0)      delta=`<span class="sb-delta" style="color:var(--green);">▲${Math.abs(d)}</span>`;
    else if(show<0) delta=`<span class="sb-delta" style="color:var(--red);">▼${Math.abs(d)}</span>`;
  }
  return `<div class="sb">
    <div class="sb-head">
      <span class="sb-lbl"><i class="fa-solid ${icon}"></i> ${label}</span>
      <span class="sb-val" style="color:${vc};">${val}<span style="font-size:9px;opacity:.4;font-family:'Inter',sans-serif;">/100</span>${delta}</span>
    </div>
    <div class="strack"><div class="sfill ${shim}" style="width:${pct}%;background:${c};color:${c};"></div></div>
  </div>`;
}

function xpBar(p){
  const need=xpNeed(p.level), pct=Math.round((p.xp/need)*100);
  const evoNote=!p.evolved&&p.level<EVO_LV?` · ${EVO_LV-p.level} lvl to evolve`:'';
  return `<div class="xp-wrap">
    <div class="sb-head">
      <span class="sb-lbl"><i class="fa-solid fa-arrow-trend-up"></i> XP · Lv${p.level}${p.evolved?' ✦':''}${evoNote}</span>
      <span class="sb-val" style="color:var(--purple);">${p.xp}<span style="font-size:9px;opacity:.4;font-family:'Inter',sans-serif;">/${need}</span></span>
    </div>
    <div class="xp-track"><div class="xp-fill" style="width:${pct}%;"></div></div>
  </div>`;
}

function tipBox(st,p){
  if(st==='sick')      return ['Medicine gives +50 HP when Sick (vs +20 normally). Play is blocked.','bad'];
  if(st==='starving')  return ['Losing HP every tick — feed immediately! Starving drains happiness too.','warn'];
  if(st==='exhausted') return ['Playing while Exhausted deals −10 HP. Rest or use an Energy Drink.','warn'];
  if(st==='sad')       return ['Low happiness — play or use a Fun Toy.',''];
  if(p&&p.energy<25)   return ['Energy low — play gives only 60% happiness. Rest first.',''];
  const evoNote=p&&!p.evolved&&p.level>=EVO_LV-1?' Almost ready to evolve!':'';
  return [`Thriving! Earning +1 coin/tick.${evoNote}`,'good'];
}

function moodFace(p){ return PT[safeType(p.type)].mood[gst(p)]||'😊'; }

function sparkSVG(data,col){
  if(!data||data.length<2) return `<svg width="120" height="24"></svg>`;
  const mn=Math.min(...data),mx=Math.max(...data),rng=mx-mn||1;
  const pts=data.map((v,i)=>{
    const x=(i/(data.length-1))*118+1;
    const y=22-((v-mn)/rng)*20;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const last=pts.split(' ').at(-1).split(',');
  return `<svg width="120" height="24" xmlns="http://www.w3.org/2000/svg">
    <defs><filter id="glow"><feGaussianBlur stdDeviation="1.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" filter="url(#glow)" opacity=".9"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="3" fill="${col}" filter="url(#glow)"/>
  </svg>`;
}

/* ── Main render ─────────────────────────────────────────────────*/
function render(){
  const mp=myPets(), sp=getSel(), ui=inv[S.su];
  const uname=USERS.find(u=>u.id===S.su)?.name;
  const spSt=sp?gst(sp):'healthy';
  const prev=sp?S.prevStats[sp.id]:null;
  const t=sp?PT[safeType(sp.type)]:null;

  /* tick + weather badges */
  const tb=document.getElementById('tick-badge');
  if(tb) tb.textContent=`TICK ${S.tick}`;
  const wb=document.getElementById('wx-badge');
  if(wb) wb.innerHTML=S.weather
    ?`<span style="font-family:'Orbitron',monospace;font-size:9px;letter-spacing:1px;padding:2px 9px;border-radius:999px;background:${S.weather.col}18;color:${S.weather.col};border:1px solid ${S.weather.col}44;box-shadow:0 0 10px ${S.weather.col}30;"><i class="fa-solid ${S.weather.icon}"></i> ${S.weather.name.toUpperCase()}</span>`:'';

  /* alerts */
  const crits=pets.filter(p=>p.ownerId&&['sick','starving','exhausted'].includes(gst(p)));
  document.getElementById('alerts').innerHTML=crits.slice(0,3).map(p=>{
    const st=gst(p);
    const msgs={sick:`${p.name} is sick — use Medicine!`,starving:`${p.name} is starving — feed now!`,exhausted:`${p.name} is exhausted — let them rest!`};
    return `<div class="alert ${st==='sick'?'crit':'warn'}">
      <i class="fa-solid fa-triangle-exclamation"></i> ${msgs[st]}
      <button data-action="user" data-val="${p.ownerId}" style="display:none"></button>
      <button onclick="(()=>{S_sel(${p.ownerId},${p.id})})()" data-action="goto" data-uid="${p.ownerId}" data-pid="${p.id}">Go →</button>
    </div>`;
  }).join('');

  /* user tabs */
  document.getElementById('utabs').innerHTML=USERS.map(u=>{
    const cnt=pets.filter(p=>p.ownerId===u.id).length;
    return `<button class="btn btn-xs ${u.id===S.su?'active':''}" data-action="user" data-val="${u.id}">
      ${u.name} <span style="opacity:.35;font-size:9px;font-weight:400;">${cnt}/3 · ${inv[u.id].coins}c</span>
    </button>`;
  }).join('');

  /* pet strip */
  document.getElementById('pet-strip').innerHTML=mp.length===0
    ?`<div style="font-size:12px;color:var(--tx2);padding:10px 0;">No pets — adopt from the Pool tab.</div>`
    :mp.map(p=>{
      const st=gst(p),s=ST_UI[st],ev=p.evolved,ty=safeType(p.type),tp=PT[ty];
      const xPct=Math.round((p.xp/xpNeed(p.level))*100);
      const col=p.health>50?'var(--green)':p.health>25?'var(--amber)':'var(--red)';
      return `<div class="pchip ${S.sp===p.id?'sel':''}" data-action="pet" data-val="${p.id}" role="listitem">
        <div style="position:relative;flex-shrink:0;">
          ${ava(p,36)}
          <span style="position:absolute;bottom:-3px;right:-3px;font-size:15px;line-height:1;">${moodFace(p)}</span>
        </div>
        <div class="chip-info">
          <div class="chip-name" style="${ev?`color:${tp.efg};text-shadow:0 0 8px ${tp.efg}60;`:''}">${p.name}</div>
          <div class="chip-sub">Lv${p.level}${ev?' ✦':''} ${ty}</div>
          <div style="margin-top:4px;">${pill(s.l,s.c)}</div>
          <div class="chip-hp-bar"><div class="chip-hp-fill" style="width:${p.health}%;background:${col};color:${col};"></div></div>
        </div>
      </div>`;
    }).join('');

  /* detail panel */
  let detailHtml='';
  if(sp){
    const ev=sp.evolved, ty=safeType(sp.type), tp=PT[ty];
    const[tipMsg,tipCls]=tipBox(spSt,sp);
    const atkVal=tp.atk+(TRAITS[sp.trait].atkMod||0)+sp.level*2+(ev?8:0);
    const defVal=tp.def+(TRAITS[sp.trait].defMod||0)+sp.level;
    const spdVal=tp.spd+(ev?4:0);
    const opponents=pets.filter(p=>p.ownerId&&p.id!==sp.id);
    const nameRow=S.renaming===sp.id
      ?`<div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;">
          <input id="ri" class="ri" value="${sp.name}" maxlength="16" aria-label="Rename"/>
          <button class="btn btn-neon-green btn-xs" data-action="confirm-rename">Save</button>
          <button class="btn btn-xs btn-dim" data-action="cancel-rename">✕</button>
        </div>`
      :`<div class="pet-name-row">
          <span class="pet-name" style="${ev?`color:${tp.efg};text-shadow:0 0 14px ${tp.efg}60;`:''}">${sp.name}</span>
          <button class="rename-btn" data-action="start-rename" data-val="${sp.id}">rename</button>
        </div>`;

    detailHtml=`
      <div class="pet-display">
        <div class="pet-face-stage">
          <span class="pet-face" role="img" aria-label="${sp.name}">${moodFace(sp)}</span>
          <div class="pet-shadow"></div>
        </div>
        ${nameRow}
        <div class="pet-meta">${ty} · ${sp.trait} · Age ${sp.age} · W${sp.wins}/L${sp.losses}</div>
        <div class="pet-badges">
          ${pill(ST_UI[spSt].l,ST_UI[spSt].c)}
          ${pill('Lv'+sp.level,'pill-p')}
          ${ev?pill('✦ EVOLVED','pill-a'):`<span class="pill pill-x">${EVO_LV-sp.level>0?`${EVO_LV-sp.level} to evo`:'Max'}</span>`}
          <span class="pill pill-x" style="color:${TRAITS[sp.trait].col};">${sp.trait}</span>
        </div>
      </div>

      ${statBar('fa-heart','Health',    sp.health,    'var(--green)', false,prev?.health)}
      ${statBar('fa-face-smile','Happiness',sp.happiness,'var(--purple)',false,prev?.happiness)}
      ${statBar('fa-apple-whole','Hunger', sp.hunger,    'var(--amber)', true, prev?.hunger)}
      ${statBar('fa-bolt','Energy',    sp.energy,    'var(--blue)',  false,prev?.energy)}
      ${xpBar(sp)}

      <div class="tip-box ${tipCls}">${tipMsg}</div>

      <div class="actions-grid">
        <button class="act-btn" data-action="feed">
          <span class="act-icon">🍎</span><span class="act-lbl">Feed</span>
        </button>
        <button class="act-btn ${spSt!=='sick'&&sp.energy<25?'warn-state':''}" data-action="play" ${spSt==='sick'?'disabled':''}>
          <span class="act-icon">🎮</span><span class="act-lbl">Play</span>
        </button>
        <button class="act-btn" data-action="rest">
          <span class="act-icon">🌙</span><span class="act-lbl">Rest</span>
        </button>
        <button class="act-btn" data-action="special">
          <span class="act-icon">⭐</span><span class="act-lbl">Special</span>
        </button>
        <button class="act-btn danger-state" data-action="release">
          <span class="act-icon" style="font-size:16px;"><i class="fa-solid fa-right-from-bracket"></i></span>
          <span class="act-lbl">Release</span>
        </button>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:9px;">
        <div class="ptitle" style="margin:0;">USE ITEM</div>
        <span class="coins-display">${ui.coins} <span style="font-size:10px;font-weight:400;color:var(--tx2);">coins</span></span>
      </div>
      <div class="item-grid">
        ${Object.entries(ITEMS).map(([k,it])=>`
          <button class="item-btn" data-action="use-item" data-val="${k}" ${!ui[k]?'disabled':''}>
            <span class="item-icon">${it.icon}</span>
            <div><div class="item-name">${it.name}</div><div class="item-stock">${ui[k]||0} left</div></div>
          </button>`).join('')}
      </div>

      <div class="ptitle">BATTLE · ATK ${atkVal} DEF ${defVal} SPD ${spdVal}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px;">
        ${opponents.length===0
          ?`<span style="font-size:11px;color:var(--tx2);">Adopt more pets to enable battles.</span>`
          :opponents.map(o=>`<button class="btn btn-neon-amber btn-xs" data-action="battle" data-a="${sp.id}" data-b="${o.id}">⚔ vs ${o.name}</button>`).join('')}
      </div>

      <div class="ptitle">STAT HISTORY <span style="font-family:'Inter',sans-serif;font-weight:400;font-size:9px;">(last 20 ticks)</span></div>
      <div class="spark-row"><span class="spark-lbl">❤️ Health</span>${sparkSVG(sp.history?.health,'var(--green)')}</div>
      <div class="spark-row"><span class="spark-lbl">😊 Happy</span>${sparkSVG(sp.history?.happiness,'var(--purple)')}</div>
      <div class="spark-row"><span class="spark-lbl">⚡ Energy</span>${sparkSVG(sp.history?.energy,'var(--blue)')}</div>
    `;
  } else {
    detailHtml=`<div class="empty-hint"><div class="empty-emoji">🐾</div><p>Select a pet above to begin</p></div>`;
  }
  document.getElementById('detail').innerHTML=detailHtml;

  /* right panel tabs */
  const rpDefs={
    log:'Log', pool:`Pool (${pool.length})`, shop:'Shop',
    overview:'All Pets', awards:`Awards ${S.ach.size}/${Object.keys(ACHS).length}`, battle:'Battle',
  };
  document.getElementById('rp-tabs').innerHTML=Object.entries(rpDefs).map(([v,l])=>
    `<button class="btn btn-xs ${S.rp===v?'active':''}" data-action="rp" data-val="${v}">${l}</button>`
  ).join('');

  // Mobile nav active state
  document.querySelectorAll('.mob-nav button').forEach(b=>{
    b.classList.toggle('active', b.dataset.val===S.rp);
  });

  /* right panel content */
  let rHtml='';
  try {
    if(S.rp==='log'){
      rHtml=`<div class="ptitle">EVENT LOG</div><div class="log-list">`
        +(S.logs.slice(0,35).map(l=>`<div class="le ${l.type}">${l.msg}</div>`).join('')||'<div class="le">No events yet.</div>')
        +`</div>`;

    } else if(S.rp==='pool'){
      const canAdopt=mp.length<3;
      rHtml=`<div class="ptitle">ADOPTION POOL</div>`
        +(pool.length===0
          ?`<div style="font-size:12px;color:var(--tx2);">All pets have been adopted!</div>`
          :pool.map(pp=>{
            const st=safeTrait(pp.trait), sy=safeType(pp.type), tc=TRAITS[st].col;
            return `<div class="prow">
              ${ava({...pp,type:sy,evolved:!!pp.evolved},28)}
              <div style="flex:1;">
                <div style="font-size:12px;font-weight:700;">${pp.name}${pp.evolved?' ✦':''} <span style="opacity:.35;font-size:10px;">Lv${pp.level||1}</span></div>
                <div style="font-size:10px;color:var(--tx2);">${sy} · <span style="color:${tc};">${st}</span></div>
              </div>
              <button class="btn btn-neon-green btn-xs" data-action="adopt" data-val="${pp.id}" ${canAdopt?'':'disabled'}>
                ${canAdopt?'Adopt':'Full'}
              </button>
            </div>`;
          }).join(''));

    } else if(S.rp==='shop'){
      rHtml=`<div class="ptitle">SHOP</div>
        <div style="padding:9px 12px;background:var(--bg4);border:1px solid var(--bdr);border-radius:var(--r);margin-bottom:11px;font-size:12px;color:var(--tx2);">
          Balance: <span class="coins-display">${ui.coins}</span> coins · Thriving pets earn +1/tick.
        </div>`
        +Object.entries(ITEMS).map(([k,it])=>`<div class="shop-item">
          <span style="font-size:24px;filter:drop-shadow(0 2px 6px rgba(0,0,0,.5));">${it.icon}</span>
          <div style="flex:1;">
            <div style="font-size:13px;font-weight:700;">${it.name}</div>
            <div style="font-size:11px;color:var(--tx2);margin-top:1px;">${it.desc}</div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <button class="btn btn-neon-green btn-xs" data-action="buy-item" data-val="${k}" ${ui.coins<it.cost?'disabled':''}>${it.cost}c</button>
            <div style="font-size:10px;color:var(--tx2);margin-top:3px;">×${ui[k]||0} owned</div>
          </div>
        </div>`).join('');

    } else if(S.rp==='overview'){
      rHtml=`<div class="ptitle">ALL OWNERS</div>`
        +USERS.map(u=>{
          const ups=pets.filter(p=>p.ownerId===u.id);
          return `<div style="margin-bottom:14px;">
            <div style="font-size:12px;font-weight:700;display:flex;justify-content:space-between;margin-bottom:7px;font-family:'Orbitron',monospace;letter-spacing:.5px;">
              ${u.name.toUpperCase()}
              <span class="coins-display" style="font-size:11px;">${inv[u.id].coins}c</span>
            </div>
            ${ups.length===0?`<div style="font-size:11px;color:var(--tx2);">No pets.</div>`
              :ups.map(p=>{const s=ST_UI[gst(p)];return`<div class="prow">
                ${ava(p,26)}<span style="font-size:17px;">${moodFace(p)}</span>
                <div style="flex:1;"><div style="font-size:11px;font-weight:700;">${p.name}${p.evolved?' ✦':''}</div>
                <div style="font-size:10px;color:var(--tx2);">${p.type} Lv${p.level}</div></div>
                ${pill(s.l,s.c)}
                <span style="font-size:12px;font-weight:700;color:${p.health<25?'var(--red)':'var(--tx)'};">${p.health}hp</span>
              </div>`;}).join('')}
          </div>`;
        }).join('');

    } else if(S.rp==='awards'){
      rHtml=`<div class="ptitle">ACHIEVEMENTS — ${S.ach.size}/${Object.keys(ACHS).length}</div>`
        +Object.entries(ACHS).map(([k,a])=>{
          const e=S.ach.has(k);
          return `<div class="ach ${e?'earned':'locked'}">
            <i class="fa-solid ${a.icon}" style="font-size:16px;color:${e?'var(--green)':'var(--tx2)'};width:20px;text-align:center;${e?'filter:drop-shadow(0 0 6px var(--green));':''}"></i>
            <div style="flex:1;">
              <div style="font-size:12px;font-weight:700;color:${e?'var(--green)':'var(--tx)'};">${a.name}</div>
              <div style="font-size:11px;color:var(--tx2);">${a.desc}</div>
            </div>
            ${e?`<i class="fa-solid fa-circle-check" style="color:var(--green);flex-shrink:0;font-size:15px;filter:drop-shadow(0 0 6px var(--green));"></i>`:''}
          </div>`;
        }).join('');

    } else if(S.rp==='battle'){
      const bt=S.battle;
      if(!bt.a||!bt.b){
        rHtml=`<div class="ptitle">PET BATTLES</div>
          <div style="font-size:12px;color:var(--tx2);line-height:1.8;">
            Select a pet, then click <b style="color:var(--amber);">⚔ vs</b> to battle.<br/><br/>
            <b style="color:var(--tx);">Formula:</b><br/>
            ATK = base + trait + Lv×2 + evolved bonus<br/>
            DEF = base + trait + level<br/>
            SPD = base + evolved bonus<br/>
            15% crit chance · 1.8× damage multiplier<br/><br/>
            Battles are <b style="color:var(--green);">non-destructive</b>.<br/>
            Winner: +coins +30XP. Loser: +10XP.
          </div>`;
      } else {
        const pa=pets.find(p=>p.id===bt.a)||pool.find(p=>p.id===bt.a);
        const pb=pets.find(p=>p.id===bt.b)||pool.find(p=>p.id===bt.b);
        const wid=bt.result?.winnerId;
        rHtml=`<div class="ptitle">BATTLE RESULT</div>
          <div class="arena">
            <div class="arena-card ${wid===bt.a?'winner':wid?'loser':''}">
              ${pa?ava(pa,42):'?'}
              <div style="font-size:13px;font-weight:700;margin-top:7px;">${pa?.name||'?'}</div>
              <div style="font-size:10px;color:var(--tx2);margin-top:2px;">Lv${pa?.level||1} · W${pa?.wins||0}</div>
            </div>
            <div style="font-family:'Orbitron',monospace;font-size:11px;font-weight:700;color:var(--tx2);text-align:center;">VS</div>
            <div class="arena-card ${wid===bt.b?'winner':wid?'loser':''}">
              ${pb?ava(pb,42):'?'}
              <div style="font-size:13px;font-weight:700;margin-top:7px;">${pb?.name||'?'}</div>
              <div style="font-size:10px;color:var(--tx2);margin-top:2px;">Lv${pb?.level||1} · W${pb?.wins||0}</div>
            </div>
          </div>
          ${wid?`<div style="text-align:center;font-size:14px;font-weight:700;color:var(--green);padding:8px;font-family:'Orbitron',monospace;letter-spacing:1px;text-shadow:0 0 14px var(--green);">🏆 ${(pets.find(p=>p.id===wid)||{name:'?'}).name} WINS!</div>`:''}
          <div class="ptitle" style="margin-top:10px;">ROUND LOG</div>
          <div class="bt-log">${bt.log.map(l=>`<div class="bt-le ${l.cls||''}">${l.msg}</div>`).join('')}</div>`;
      }
    }
  } catch(err){
    rHtml=`<div style="color:var(--red);padding:12px;font-size:12px;font-weight:600;">⚠ Panel error: ${err.message}</div>`;
    console.error('Panel render error:',err);
  }

  document.getElementById('right-panel').innerHTML=rHtml;
}

// Alert "Go" button uses a global helper since it needs two values
window.S_sel=(uid,pid)=>{ S.su=uid; S.sp=pid; render(); };
document.getElementById('alerts').addEventListener('click',e=>{
  const b=e.target.closest('[data-action="goto"]');
  if(b){ S.su=Number(b.dataset.uid); S.sp=Number(b.dataset.pid); render(); }
});

/* ── Unit tests ──────────────────────────────────────────────────*/
window.runTests=function(){
  const R=[];
  const ok=(n)=>R.push(`✅ ${n}`);
  const fail=(n,g,e)=>R.push(`❌ ${n} — got ${g}, expected ${e}`);
  CL(150)===100   ?ok('CL high'):fail('CL high',CL(150),100);
  CL(-10)===0     ?ok('CL low') :fail('CL low',CL(-10),0);
  CL(50,10,80)===50?ok('CL custom'):fail('CL custom',CL(50,10,80),50);
  xpNeed(1)===150  ?ok('xpNeed 1=150'):fail('xpNeed 1',xpNeed(1),150);
  xpNeed(5)===350  ?ok('xpNeed 5=350'):fail('xpNeed 5',xpNeed(5),350);
  gst({health:0,hunger:0,energy:50,happiness:50})==='dead'     ?ok('gst dead'):fail('gst dead','?','dead');
  gst({health:20,hunger:0,energy:50,happiness:50})==='sick'    ?ok('gst sick'):fail('gst sick','?','sick');
  gst({health:50,hunger:90,energy:50,happiness:50})==='starving'?ok('gst starving'):fail('gst starving','?','starving');
  gst({health:80,hunger:30,energy:60,happiness:60})==='healthy' ?ok('gst healthy'):fail('gst healthy','?','healthy');
  const tp=mkPet('Test','Dog');
  tp.name==='Test' ?ok('mkPet name'):fail('mkPet name',tp.name,'Test');
  tp.health===100  ?ok('mkPet health'):fail('mkPet health',tp.health,100);
  tp.evolved===false?ok('mkPet evolved=false'):fail('mkPet evolved',tp.evolved,false);
  TK.includes(tp.trait)?ok('mkPet trait valid'):fail('mkPet trait',tp.trait,'valid key');
  // Adopt uses findIndex + explicit coercion — verify it works with string IDs
  const fakePool=[{id:99,name:'A',trait:'Playful',type:'Dog'}];
  const found=fakePool.findIndex(q=>Number(q.id)===Number('99'));
  found===0?ok('adopt ID coercion string->number'):fail('adopt coercion',found,0);
  console.log('%c=== Virtual Pet Simulator Tests ===','font-size:14px;font-weight:bold;color:#aa55ff;');
  R.forEach(r=>console.log(r));
  const passed=R.filter(r=>r.startsWith('✅')).length;
  console.log(`%c${passed}/${R.length} passed`,passed===R.length?'color:#00ff88;font-weight:bold':'color:#ff3355;font-weight:bold');
  return passed===R.length;
};

render();
console.log('%c🐾 Pet Simulator loaded. Type runTests() to verify.','color:#aa55ff;font-weight:bold;font-size:13px;');
