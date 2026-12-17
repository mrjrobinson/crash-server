// Crash v2.1.10
// ══════════════════════════════════════
// SCREEN NAVIGATION
// ══════════════════════════════════════
function showScreen(id) {
  // Use inline style.display so Bootstrap Studio CSS cannot interfere
  ['homeScreen','gameScreen','scoreScreen','onlineScreen'].forEach(sid => {
    const el = document.getElementById(sid);
    if (el) el.style.display = sid === id ? 'flex' : 'none';
  });
  // Always hide all floating overlays when switching screens
  ['revealOverlay','endOverlay','gameMenuOverlay','onlineRevealOverlay',
   'onlineWaitingOverlay','crashAnim','homeHtpOverlay'].forEach(oid => {
    const el = document.getElementById(oid);
    if (!el) return;
    // Use both class and inline style for maximum compatibility
    el.classList.add('hidden');
    el.style.display = 'none';
  });
  if (id === 'gameScreen') {
    if (GAME && GAME.STATE && GAME.STATE.players.length && !GAME.STATE.gameOver) {
      GAME.renderAll();
    } else {
      // No active game — show the start screen
      const so = document.getElementById('startOverlay');
      if (so) { so.classList.remove('hidden'); so.style.display = ''; }
    }
  }
  // Hide startOverlay only when leaving game screen
  if (id !== 'gameScreen') {
    const so = document.getElementById('startOverlay');
    if (so) { so.classList.add('hidden'); so.style.display = 'none'; }
  }
  // Always remove floating game-end overlay on screen switch
  const _oer = document.getElementById('oEndRow'); if(_oer) _oer.remove();
}

// ══════════════════════════════════════
// PLAYING CARD FACES
// ══════════════════════════════════════
const SUIT_ID={'♠':'spade','♥':'heart','♦':'diamond','♣':'club'};
function suitSVG(symbol,cls){return`<svg class="${cls||''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#suit-${SUIT_ID[symbol]||'spade'}"/></svg>`;}
// Pip positions [x%, y%] for 2–10, as on a standard deck
const PIP_LAYOUT={
  2:[[50,0],[50,100]],
  3:[[50,0],[50,50],[50,100]],
  4:[[0,0],[100,0],[0,100],[100,100]],
  5:[[0,0],[100,0],[50,50],[0,100],[100,100]],
  6:[[0,0],[100,0],[0,50],[100,50],[0,100],[100,100]],
  7:[[0,0],[100,0],[50,25],[0,50],[100,50],[0,100],[100,100]],
  8:[[0,0],[100,0],[50,25],[0,50],[100,50],[50,75],[0,100],[100,100]],
  9:[[0,0],[100,0],[0,33.3],[100,33.3],[50,50],[0,66.7],[100,66.7],[0,100],[100,100]],
  10:[[0,0],[100,0],[50,16.7],[0,33.3],[100,33.3],[0,66.7],[100,66.7],[50,83.3],[0,100],[100,100]]
};
function cardFaceHTML(card){
  const r=card.value, sym=card.symbol;
  const idx=cls=>`<span class="cf-idx${r==='10'?' ten':''}${cls}"><b>${r}</b>${suitSVG(sym)}</span>`;
  let mid;
  if(r==='A') mid=`<span class="cf-ace">${suitSVG(sym)}</span>`;
  else if(r==='J'||r==='Q'||r==='K') mid=`<span class="cf-court"><b>${r}</b>${suitSVG(sym)}</span>`;
  else mid=`<span class="cf-pips n${r}">${(PIP_LAYOUT[r]||[]).map(([x,y])=>`<i style="left:${x}%;top:${y}%"${y>50?' class="flip"':''}>${suitSVG(sym)}</i>`).join('')}</span>`;
  return idx('')+mid+idx(' br');
}

// Full card face for the round-by-round reveal
// Four 3s is an instant Crash. Full-screen prompt; resolves when the button is pressed.
function showFourThreesPrompt({you,name,cards}){
  return new Promise(resolve=>{
    const el=document.createElement('div');
    el.className='crash-prompt';
    el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','true');
    const title=you?'YOU\'VE CRASHED!':`${name} HAS CRASHED!`;
    const sub=you?'Four 3s is an instant Crash. Stop the game — you win!':`${name} was dealt four 3s — an instant Crash.`;
    el.innerHTML=`<div class="cp-box">
      <div class="cp-title" id="cpTitle">${title}</div>
      <div class="cp-cards">${(cards||[]).map(c=>revealCardHTML(c)).join('')}</div>
      <div class="cp-sub">${sub}</div>
      <button class="cp-btn" type="button">${you?'Stop the game!':'See the result'}</button>
    </div>`;
    el.setAttribute('aria-labelledby','cpTitle');
    document.body.appendChild(el);
    if(window.playTone)window.playTone('crash');
    if(navigator.vibrate)navigator.vibrate([80,40,80,40,250]);
    const btn=el.querySelector('.cp-btn');
    requestAnimationFrame(()=>{el.classList.add('show');btn.focus();});
    btn.addEventListener('click',()=>{btn.disabled=true;el.classList.remove('show');setTimeout(()=>el.remove(),250);resolve();},{once:true});
  });
}

// The cards a hand actually plays, as a person would put them down:
// nothing for No hand, just the two matching cards for a Pair.
// (Computer players can hold a third card that doesn't count.)
function playedCards(cards){
  cards=cards||[];
  const ev=window.evaluateHand?window.evaluateHand(cards):null;
  if(!ev)return[];
  if(ev.kind==='Pair'&&cards.length>2){
    const n={};cards.forEach(c=>{n[c.value]=(n[c.value]||0)+1;});
    return cards.filter(c=>n[c.value]>=2).slice(0,2);
  }
  return cards;
}
function revealCardHTML(card,bonus){return`<div class="rv-card${card.colour==='red'?' red':''}${bonus?' rv-bonus':''}">${cardFaceHTML(card)}</div>`;}

// Reveal: cards are dealt face down, then turned over a column at a time —
// every player's first card, then every second card, then the third.
// The hand name stays hidden until all the cards are face up.
function revealFaceDown(grid){
  if(!grid)return;
  grid.querySelectorAll('.rv-card').forEach(c=>c.classList.add('face-down'));
  grid.querySelectorAll('.reveal-player-card').forEach(pc=>{
    const ht=pc.querySelector('.rpc-hand-type');if(!ht)return;
    ht.dataset.kind=ht.textContent;ht.dataset.cls=ht.className;
    if(pc.querySelector('.rv-card')){ht.textContent='…';ht.className='rpc-hand-type rht-none';}
  });
}
async function revealFlipCards(grid,tone){
  if(!grid)return;
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hands=[...grid.querySelectorAll('.rv-hand')].map(h=>[...h.querySelectorAll('.rv-card.face-down')]);
  const cols=Math.max(0,...hands.map(h=>h.length));
  for(let k=0;k<cols;k++){
    for(const h of hands){
      const c=h[k];if(!c||!c.isConnected)continue;
      c.classList.add('flip-up');if(tone)tone('card');
      setTimeout(()=>c.classList.remove('face-down','flip-up'),360);
      await new Promise(r=>setTimeout(r,reduced?0:150));
    }
    if(!reduced)await new Promise(r=>setTimeout(r,120));
  }
  await new Promise(r=>setTimeout(r,reduced?0:360));
  grid.querySelectorAll('.rpc-hand-type[data-kind]').forEach(ht=>{ht.textContent=ht.dataset.kind;ht.className=ht.dataset.cls;});
}

// ══════════════════════════════════════
// SHARED TOAST
// ══════════════════════════════════════
function toast(msg) {
  const w = document.getElementById('toastWrap');
  if (!w) { console.warn('Toast:', msg); return; }
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  w.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ══════════════════════════════════════
// GAME MODULE
// ══════════════════════════════════════
const GAME = (() => {
  const RANKINGS = {
    prial:["3 x 3s","3 x Ace's","3 x Kings","3 x Queens","3 x Jacks","3 x 10's","3 x 9's","3 x 8's","3 x 7's","3 x 6's","3 x 5's","3 x 4's","3 x 2's"],
    onTheBounce:["Ace, 2, 3","Ace, King, Queen","King, Queen, Jack","Queen, Jack, 10","Jack, 10, 9","10, 9, 8","9, 8, 7","8, 7, 6","7, 6, 5","6, 5, 4","5, 4, 3","4, 3, 2"],
    run:["Ace, 2, 3","Ace, King, Queen","King, Queen, Jack","Queen, Jack, 10","Jack, 10, 9","10, 9, 8","9, 8, 7","8, 7, 6","7, 6, 5","6, 5, 4","5, 4, 3","4, 3, 2"],
    flush:["Ace, King, Jack","Ace, King, 10","Ace, King, 9","Ace, King, 8","Ace, King, 7","Ace, King, 6","Ace, King, 5","Ace, King, 4","Ace, King, 3","Ace, King, 2","Ace, Queen, Jack","Ace, Queen, 10","Ace, Queen, 9","Ace, Queen, 8","Ace, Queen, 7","Ace, Queen, 6","Ace, Queen, 5","Ace, Queen, 4","Ace, Queen, 3","Ace, Queen, 2","Ace, Jack, 10","Ace, Jack, 9","Ace, Jack, 8","Ace, Jack, 7","Ace, Jack, 6","Ace, Jack, 5","Ace, Jack, 4","Ace, Jack, 3","Ace, Jack, 2","Ace, 10, 9","Ace, 10, 8","Ace, 10, 7","Ace, 10, 6","Ace, 10, 5","Ace, 10, 4","Ace, 10, 3","Ace, 10, 2","Ace, 9, 8","Ace, 9, 7","Ace, 9, 6","Ace, 9, 5","Ace, 9, 4","Ace, 9, 3","Ace, 9, 2","Ace, 8, 7","Ace, 8, 6","Ace, 8, 5","Ace, 8, 4","Ace, 8, 3","Ace, 8, 2","Ace, 7, 6","Ace, 7, 5","Ace, 7, 4","Ace, 7, 3","Ace, 7, 2","Ace, 6, 5","Ace, 6, 4","Ace, 6, 3","Ace, 6, 2","Ace, 5, 4","Ace, 5, 3","Ace, 5, 2","Ace, 4, 3","Ace, 4, 2","Ace, 3, 2","King, Queen, 10","King, Queen, 9","King, Queen, 8","King, Queen, 7","King, Queen, 6","King, Queen, 5","King, Queen, 4","King, Queen, 3","King, Queen, 2","King, Jack, 10","King, Jack, 9","King, Jack, 8","King, Jack, 7","King, Jack, 6","King, Jack, 5","King, Jack, 4","King, Jack, 3","King, Jack, 2","King, 10, 9","King, 10, 8","King, 10, 7","King, 10, 6","King, 10, 5","King, 10, 4","King, 10, 3","King, 10, 2","King, 9, 8","King, 9, 7","King, 9, 6","King, 9, 5","King, 9, 4","King, 9, 3","King, 9, 2","King, 8, 7","King, 8, 6","King, 8, 5","King, 8, 4","King, 8, 3","King, 8, 2","King, 7, 6","King, 7, 5","King, 7, 4","King, 7, 3","King, 7, 2","King, 6, 5","King, 6, 4","King, 6, 3","King, 6, 2","King, 5, 4","King, 5, 3","King, 5, 2","King, 4, 3","King, 4, 2","King, 3, 2","Queen, Jack, 9","Queen, Jack, 8","Queen, Jack, 7","Queen, Jack, 6","Queen, Jack, 5","Queen, Jack, 4","Queen, Jack, 3","Queen, Jack, 2","Queen, 10, 9","Queen, 10, 8","Queen, 10, 7","Queen, 10, 6","Queen, 10, 5","Queen, 10, 4","Queen, 10, 3","Queen, 10, 2","Queen, 9, 8","Queen, 9, 7","Queen, 9, 6","Queen, 9, 5","Queen, 9, 4","Queen, 9, 3","Queen, 9, 2","Queen, 8, 7","Queen, 8, 6","Queen, 8, 5","Queen, 8, 4","Queen, 8, 3","Queen, 8, 2","Queen, 7, 6","Queen, 7, 5","Queen, 7, 4","Queen, 7, 3","Queen, 7, 2","Queen, 6, 5","Queen, 6, 4","Queen, 6, 3","Queen, 6, 2","Queen, 5, 4","Queen, 5, 3","Queen, 5, 2","Queen, 4, 3","Queen, 4, 2","Queen, 3, 2","Jack, 10, 8","Jack, 10, 7","Jack, 10, 6","Jack, 10, 5","Jack, 10, 4","Jack, 10, 3","Jack, 10, 2","Jack, 9, 8","Jack, 9, 7","Jack, 9, 6","Jack, 9, 5","Jack, 9, 4","Jack, 9, 3","Jack, 9, 2","Jack, 8, 7","Jack, 8, 6","Jack, 8, 5","Jack, 8, 4","Jack, 8, 3","Jack, 8, 2","Jack, 7, 6","Jack, 7, 5","Jack, 7, 4","Jack, 7, 3","Jack, 7, 2","Jack, 6, 5","Jack, 6, 4","Jack, 6, 3","Jack, 6, 2","Jack, 5, 4","Jack, 5, 3","Jack, 5, 2","Jack, 4, 3","Jack, 4, 2","Jack, 3, 2","10, 9, 7","10, 9, 6","10, 9, 5","10, 9, 4","10, 9, 3","10, 9, 2","10, 8, 7","10, 8, 6","10, 8, 5","10, 8, 4","10, 8, 3","10, 8, 2","10, 7, 6","10, 7, 5","10, 7, 4","10, 7, 3","10, 7, 2","10, 6, 5","10, 6, 4","10, 6, 3","10, 6, 2","10, 5, 4","10, 5, 3","10, 5, 2","10, 4, 3","10, 4, 2","10, 3, 2","9, 8, 6","9, 8, 5","9, 8, 4","9, 8, 3","9, 8, 2","9, 7, 6","9, 7, 5","9, 7, 4","9, 7, 3","9, 7, 2","9, 6, 5","9, 6, 4","9, 6, 3","9, 6, 2","9, 5, 4","9, 5, 3","9, 5, 2","9, 4, 3","9, 4, 2","9, 3, 2","8, 7, 5","8, 7, 4","8, 7, 3","8, 7, 2","8, 6, 5","8, 6, 4","8, 6, 3","8, 6, 2","8, 5, 4","8, 5, 3","8, 5, 2","8, 4, 3","8, 4, 2","8, 3, 2","7, 6, 4","7, 6, 3","7, 6, 2","7, 5, 4","7, 5, 3","7, 5, 2","7, 4, 3","7, 4, 2","7, 3, 2","6, 5, 3","6, 5, 2","6, 4, 3","6, 4, 2","6, 3, 2","5, 4, 2","5, 3, 2"],
    pair:["2 x Ace's","2 x Kings","2 x Queens","2 x Jacks","2 x 10's","2 x 9's","2 x 8's","2 x 7's","2 x 6's","2 x 5's","2 x 4's","2 x 3's","2 x 2's"]
  };
  const SUITS=[{key:'S',symbol:'♠',colour:'black'},{key:'H',symbol:'♥',colour:'red'},{key:'D',symbol:'♦',colour:'red'},{key:'C',symbol:'♣',colour:'black'}];
  const VALUE_ORDER=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
  const DESC_ORDER=['A','K','Q','J','10','9','8','7','6','5','4','3','2'];
  const DISP={'A':'A','K':'K','Q':'Q','J':'J','10':'10','9':'9','8':'8','7':'7','6':'6','5':'5','4':'4','3':'3','2':'2'};
  const DISP_LONG={'A':'Ace','K':'King','Q':'Queen','J':'Jack','10':'10','9':'9','8':'8','7':'7','6':'6','5':'5','4':'4','3':'3','2':'2'};
  const valueToRank=Object.fromEntries(VALUE_ORDER.map((v,i)=>[v,i+2]));
  const STORAGE_KEY='crash-mobile-v1';
  const rankMaps={
    prial:new Map(RANKINGS.prial.map((t,i)=>[t,i])),
    onTheBounce:new Map(RANKINGS.onTheBounce.map((t,i)=>[t,i])),
    run:new Map(RANKINGS.run.map((t,i)=>[t,i])),
    flush:new Map(RANKINGS.flush.map((t,i)=>[t,i])),
    pair:new Map(RANKINGS.pair.map((t,i)=>[t,i]))
  };
  const STATE={players:[],carryPoints:0,currentDeal:1,selectedHand:0,swapHand:-1,gameOver:false,history:[],difficulty:'normal',playerName:'You',resolvingDeal:false,sortOrder:'none'};

  function dv(v){return DISP[v]||v;}
  function dvl(v){return DISP_LONG[v]||v;}
  function sleep(ms){return new Promise(r=>setTimeout(r,ms));}

  let audioCtx=null;
  let audioUnlocked=false;

  function getCtx(){
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return null;
      // Re-create if closed (can happen after page backgrounded on iOS)
      if(!audioCtx||audioCtx.state==='closed') audioCtx=new AC();
      if(audioCtx.state==='suspended') audioCtx.resume();
      return audioCtx;
    }catch(e){return null;}
  }

  function unlockAudio(){
    if(audioUnlocked)return;
    const ctx=getCtx();
    if(!ctx)return;
    // Play a zero-length silent buffer — this is the iOS unlock trick
    try{
      const buf=ctx.createBuffer(1,1,ctx.sampleRate);
      const src=ctx.createBufferSource();
      src.buffer=buf;
      src.connect(ctx.destination);
      src.start(0);
      src.stop(ctx.currentTime+0.001);
    }catch(e){}
    // Also explicitly resume in case it's suspended
    if(ctx.state==='suspended') ctx.resume();
    audioUnlocked=true;
  }

  // Unlock audio on first user interaction — covers iOS Safari restriction
  // Use capture:true so it fires before any other handler
  ['touchstart','touchend','click','keydown'].forEach(evt=>{
    document.addEventListener(evt, function iosUnlock(){
      unlockAudio();
      // Keep re-resuming on every gesture in case iOS suspends again
      if(audioCtx&&audioCtx.state==='suspended') audioCtx.resume();
    }, {passive:true, capture:true});
  });
  // Helper: play a single oscillator note
  function note(ctx,freq,startTime,dur,vol=0.06,type='sine',attack=0.01){
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=type;osc.frequency.value=freq;
    gain.gain.setValueAtTime(0.0001,startTime);
    gain.gain.exponentialRampToValueAtTime(vol,startTime+attack);
    gain.gain.exponentialRampToValueAtTime(0.0001,startTime+dur);
    osc.connect(gain);gain.connect(ctx.destination);
    osc.start(startTime);osc.stop(startTime+dur+0.02);
  }
  function playTone(kind='tap'){
    const ctx=getCtx();if(!ctx)return;
    const t=ctx.currentTime;
    try{
      switch(kind){
        // Soft click — card tap
        case'tap':
          note(ctx,600,t,0.05,0.04,'triangle',0.005);
          note(ctx,900,t,0.03,0.02,'triangle',0.005);
          break;
        // Card deal / select — crisp paper flick sound
        case'card':{
          // Noise-like thump via detuned oscillators
          const buf=ctx.createBuffer(1,ctx.sampleRate*0.04,ctx.sampleRate);
          const data=buf.getChannelData(0);
          for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3);
          const src=ctx.createBufferSource();
          src.buffer=buf;
          const g=ctx.createGain();
          g.gain.setValueAtTime(0.18,t);
          g.gain.exponentialRampToValueAtTime(0.0001,t+0.04);
          src.connect(g);g.connect(ctx.destination);
          src.start(t);
          // Add a soft high tick on top
          note(ctx,1200,t,0.025,0.025,'triangle',0.003);
          break;
        }
        // Card removed from hand — slightly lower click
        case'untap':
          note(ctx,400,t,0.05,0.035,'triangle',0.005);
          break;
        // Deal — descending cascade of soft tones
        case'deal':
          [260,220,196,174].forEach((f,i)=>note(ctx,f,t+i*0.06,0.18,0.045,'sine'));
          break;
        // Hand complete (3 cards placed) — short ascending two-note chime
        case'handcomplete':
          note(ctx,520,t,0.12,0.05,'triangle');
          note(ctx,780,t+0.08,0.15,0.06,'triangle');
          break;
        // Carry — low hollow thud, point held in tension
        // Timer tick — soft subtle click, plays each second of countdown
        case'timer':
          note(ctx,1200,t,0.04,0.03,'sine',0.005);
          note(ctx,800,t+0.03,0.03,0.02,'sine',0.005);
          break;
        // Timer urgent — slightly louder tick for last 5 seconds
        case'timerUrgent':
          note(ctx,1400,t,0.07,0.03,'sine',0.005);
          note(ctx,900,t+0.03,0.05,0.02,'sine',0.005);
          break;
        case'carry':
          note(ctx,180,t,0.22,0.07,'sine');
          note(ctx,90,t+0.04,0.3,0.05,'sine');
          break;
        // Round win — bright upward arpeggio
        case'win':
          [440,550,660,880].forEach((f,i)=>note(ctx,f,t+i*0.07,0.18,0.055,'triangle'));
          break;
        // Game win — triumphant fanfare chord
        case'gamewin':{
          const chord=[523,659,784,1047];
          chord.forEach((f,i)=>{
            note(ctx,f,t+i*0.04,0.6,0.06,'triangle');
            note(ctx,f*0.5,t+i*0.04,0.55,0.03,'sine');
          });
          // Extra shimmer
          note(ctx,1568,t+0.25,0.4,0.03,'triangle');
          break;
        }
        // Crash win — dramatic descending crash
        case'crash':{
          // Low boom
          note(ctx,80,t,0.5,0.1,'sawtooth');
          note(ctx,60,t+0.05,0.6,0.08,'sawtooth');
          // Shattering highs
          [1200,1600,2000,800].forEach((f,i)=>note(ctx,f,t+i*0.04,0.2,0.03,'sawtooth'));
          // Then the fanfare
          [523,659,784].forEach((f,i)=>note(ctx,f,t+0.3+i*0.07,0.4,0.05,'triangle'));
          break;
        }
        default:
          note(ctx,520,t,0.06,0.04,'triangle');
      }
    }catch(e){}
  }

  function safeGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function safeSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function safeRemove(k){try{localStorage.removeItem(k)}catch(e){}}

  function createDeck(){const d=[];for(const s of SUITS)for(const v of VALUE_ORDER)d.push({id:`${v}${s.key}`,value:v,suit:s.key,symbol:s.symbol,colour:s.colour});return d;}
  function shuffle(d){const a=d.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function sortCards(cards){return cards.slice().sort((a,b)=>{const ra=DESC_ORDER.indexOf(a.value),rb=DESC_ORDER.indexOf(b.value);if(ra!==rb)return ra-rb;return a.suit.localeCompare(b.suit);});}
  function combinations(arr,size){const out=[];function walk(start,combo){if(combo.length===size){out.push(combo.slice());return;}for(let i=start;i<arr.length;i++){combo.push(arr[i]);walk(i+1,combo);combo.pop();}}walk(0,[]);return out;}
  function countsByValue(cards){const m=new Map();for(const c of cards)m.set(c.value,(m.get(c.value)||0)+1);return m;}

  function getRunSeq(cards){
    const vals=[...new Set(cards.map(c=>c.value))];if(vals.length!==3)return null;
    const wheel=['A','2','3'].every(v=>vals.includes(v));const royal=['Q','K','A'].every(v=>vals.includes(v));
    if(wheel)return'Ace, 2, 3';if(royal)return'Ace, King, Queen';
    const asc=vals.slice().sort((a,b)=>valueToRank[a]-valueToRank[b]);
    const n=asc.map(v=>valueToRank[v]);
    if(n[0]+1===n[1]&&n[1]+1===n[2])return asc.slice().reverse().map(dvl).join(', ');
    return null;
  }
  function getFlushLabel(cards){const vals=[...new Set(cards.map(c=>c.value))];if(vals.length!==3)return null;return vals.slice().sort((a,b)=>DESC_ORDER.indexOf(a)-DESC_ORDER.indexOf(b)).map(dvl).join(', ');}
  function getPrialLabel(cards){const m=countsByValue(cards);if(m.size!==1)return null;const v=cards[0].value;const s=['K','Q','J','3'].includes(v)?'s':"'s";return`3 x ${dvl(v)}${s}`;}
  function getPairLabel(cards){const m=countsByValue(cards);const e=[...m.entries()].find(([,c])=>c===2);if(!e)return null;const v=e[0];const s=['K','Q','J'].includes(v)?'s':"'s";return`2 x ${dvl(v)}${s}`;}

  function evaluateHand(cards){
    if(!cards||cards.length<2||cards.length>3)return null;
    // 2-card hand: only valid if it's a pair
    if(cards.length===2){const prl=getPairLabel(cards);if(prl&&rankMaps.pair.has(prl))return{kind:'Pair',rankGroup:1,rankingIndex:rankMaps.pair.get(prl),rankingText:prl};return null;}
    const pl=getPrialLabel(cards);if(pl&&rankMaps.prial.has(pl))return{kind:'Prial',rankGroup:5,rankingIndex:rankMaps.prial.get(pl),rankingText:pl};
    const same=cards.every(c=>c.suit===cards[0].suit);const rt=getRunSeq(cards);
    if(same&&rt&&rankMaps.onTheBounce.has(rt))return{kind:'On The Bounce',rankGroup:4,rankingIndex:rankMaps.onTheBounce.get(rt),rankingText:rt};
    if(rt&&rankMaps.run.has(rt))return{kind:'Run',rankGroup:3,rankingIndex:rankMaps.run.get(rt),rankingText:rt};
    if(same){const fl=getFlushLabel(cards);if(fl&&rankMaps.flush.has(fl))return{kind:'Flush',rankGroup:2,rankingIndex:rankMaps.flush.get(fl),rankingText:fl};}
    const prl=getPairLabel(cards);if(prl&&rankMaps.pair.has(prl))return{kind:'Pair',rankGroup:1,rankingIndex:rankMaps.pair.get(prl),rankingText:prl};
    return null;
  }
  function compareHands(a,b){if(!a&&!b)return 0;if(!a)return-1;if(!b)return 1;if(a.rankGroup!==b.rankGroup)return a.rankGroup>b.rankGroup?1:-1;if(a.rankingIndex!==b.rankingIndex)return a.rankingIndex<b.rankingIndex?1:-1;return 0;}

  // Returns array of booleans — true if that hand slot is out of order
  // Rule: each completed hand must be <= the previous completed hand in strength
  function getHandOrderViolations(hands){
    const evals=hands.map(h=>evaluateHand(h));
    const violations=[false,false,false,false];
    let lastEval=null;
    for(let i=0;i<hands.length;i++){
      const ev=evals[i];
      if(!ev) continue; // empty or no-hand slot — skip in ordering check
      if(lastEval && compareHands(ev,lastEval)>0){
        // This hand is stronger than the previous valid hand — violation
        violations[i]=true;
      }
      lastEval=ev;
    }
    return violations;
  }

  function handsAreInOrder(hands){
    return getHandOrderViolations(hands).every(v=>!v);
  }

  function hasHandGaps(hands){
    // Returns true if there's a gap — e.g. H1 empty but H2 has cards
    let foundEmpty = false;
    for(let i=0;i<hands.length;i++){
      const hasCards = hands[i].length > 0;
      if(!hasCards) foundEmpty = true;
      else if(foundEmpty) return true; // gap found — filled hand after an empty one
    }
    return false;
  }

  function optimiseHands(cards){
    const idxs=cards.map((_,i)=>i);
    // Score all 3-card combos
    const scored3=combinations(idxs,3).map(combo=>{
      const hand=combo.map(i=>cards[i]);const ev=evaluateHand(hand);
      return{combo,hand,ev,score:ev?ev.rankGroup*10000-ev.rankingIndex:-1};
    });
    // Score all 2-card combos (pairs only)
    const scored2=combinations(idxs,2).map(combo=>{
      const hand=combo.map(i=>cards[i]);const ev=evaluateHand(hand);
      return{combo,hand,ev,score:ev?ev.rankGroup*10000-ev.rankingIndex:-1};
    }).filter(item=>item.ev); // only keep valid pairs
    // Combine and sort — 3-card hands preferred over 2-card at same rank
    const scored=[...scored3,...scored2].sort((a,b)=>{
      if(b.score!==a.score)return b.score-a.score;
      return b.combo.length-a.combo.length; // prefer 3-card at same score
    });
    const used=new Set(),picked=[];
    for(const item of scored){
      if(picked.length>=4)break;
      if(item.combo.some(i=>used.has(i)))continue;
      item.combo.forEach(i=>used.add(i));
      picked.push(item.hand);
    }
    // Pad remaining slots with empty hands (CPU couldn't make a valid hand for those)
    while(picked.length<4)picked.push([]);
    return picked.sort((a,b)=>compareHands(evaluateHand(b),evaluateHand(a)));
  }

  function createPlayers(){return[{id:'P1',name:STATE.playerName||'You',isHuman:true,score:0,dealCards:[],hands:[[],[],[],[]],bonusApplied:false,lastDealBonus:false},{id:'P2',name:'CPU 1',isHuman:false,score:0,dealCards:[],hands:[[],[],[],[]],bonusApplied:false,lastDealBonus:false},{id:'P3',name:'CPU 2',isHuman:false,score:0,dealCards:[],hands:[[],[],[],[]],bonusApplied:false,lastDealBonus:false},{id:'P4',name:'CPU 3',isHuman:false,score:0,dealCards:[],hands:[[],[],[],[]],bonusApplied:false,lastDealBonus:false}];}
  function hasFourOfAKind(cards){const m=countsByValue(cards);for(const[v,c]of m.entries())if(c===4)return v;return null;}
  function hasFourThrees(cards){return cards.filter(c=>c.value==='3').length===4;}

  function cpuArrange(cards){
    const best=optimiseHands(cards);
    if(STATE.difficulty==='hard')return best;
    if(STATE.difficulty==='normal'){
      if(Math.random()<0.72)return best;
      // Swap two random hands for variety, then re-sort to maintain legal order
      const r=best.slice();
      const i=Math.floor(Math.random()*4),j=Math.floor(Math.random()*4);
      [r[i],r[j]]=[r[j],r[i]];
      // Re-sort to ensure strongest-first rule is always obeyed
      return r.sort((a,b)=>compareHands(evaluateHand(b),evaluateHand(a)));
    }
    // Easy: random card distribution, but still sort result legally
    if(Math.random()<0.42)return best;
    const pool=cards.slice(),out=[[],[],[],[]];
    for(let h=0;h<4;h++){
      if(pool.length<2)break;
      const count=Math.min(3,pool.length);
      for(let c=0;c<count;c++){const idx=Math.floor(Math.random()*pool.length);out[h].push(pool.splice(idx,1)[0]);}
    }
    // Sort the random arrangement strongest-first so it's always a legal order
    return out.sort((a,b)=>compareHands(evaluateHand(b),evaluateHand(a)));
  }

  function hasFourOfAKindPlaced(player){
    // Returns the value if player was dealt 4 of same value AND all 4 are placed in hands
    const fv=hasFourOfAKind(player.dealCards);
    if(!fv)return null;
    const placedCount=player.hands.flat().filter(c=>c.value===fv).length;
    return placedCount>=4?fv:null;
  }
  function applyFourOfAKindBonus(player){
    player.lastDealBonus=false;
    if(player.bonusApplied)return;
    const fv=hasFourOfAKindPlaced(player);
    if(!fv)return;
    player.score+=1;player.bonusApplied=true;player.lastDealBonus=true;
    toast(`${player.name} +1 bonus — all four ${fv}s used!`);
    if(player.score>=11){player.score=11;STATE.gameOver=true;}
  }

  function saveState(){safeSet(STORAGE_KEY,JSON.stringify({players:STATE.players,carryPoints:STATE.carryPoints,currentDeal:STATE.currentDeal,selectedHand:STATE.selectedHand,gameOver:STATE.gameOver,history:STATE.history,difficulty:STATE.difficulty,playerName:STATE.playerName}));}
  function loadState(){try{const r=safeGet(STORAGE_KEY);if(!r)return false;const p=JSON.parse(r);Object.assign(STATE,p);return true;}catch(e){return false;}}

  function scoreRound(roundIndex){
    const played=STATE.players.map(player=>{const cards=player.hands[roundIndex]||[];const ev=evaluateHand(cards);return{playerId:player.id,player:player.name,cards,eval:ev,status:ev?'played':'ignored'};});
    let remaining=played.filter(p=>p.eval).slice();let winner=null;const cancelledIds=new Set();
    while(remaining.length>0&&!winner){remaining.sort((a,b)=>-compareHands(a.eval,b.eval));const top=remaining[0];const ties=remaining.filter(x=>compareHands(x.eval,top.eval)===0);if(ties.length===1){winner=top;break;}ties.forEach(t=>cancelledIds.add(t.playerId));remaining=remaining.filter(x=>!cancelledIds.has(x.playerId));}
    played.forEach(p=>{if(!p.eval)p.status='ignored';else if(winner&&p.playerId===winner.playerId)p.status='winner';else if(cancelledIds.has(p.playerId))p.status='cancelled';else p.status='played';});
    return{played,winner};
  }

  function cardLabel(card){return`${dv(card.value)}${suitSVG(card.symbol,'pip-suit')}`;}

  function renderScores(){
    const tb=document.getElementById('topbar');
    const leadScore=Math.max(...STATE.players.map(p=>p.score));
    tb.innerHTML=STATE.players.map(p=>`<div class="score-chip${p.isHuman?' you':''}${p.score>=11?' winner-top':''}"><div class="chip-name">${p.name}</div><div class="chip-score${p.score>=11?' leading':''}">${p.score}</div></div>`).join('');
  }

  function renderStatus(){
    document.getElementById('tagDeal').textContent=`Deal ${STATE.currentDeal}`;
    const ct=document.getElementById('tagCarry');
    if(STATE.carryPoints>0){ct.textContent=`Carry: ${STATE.carryPoints}`;ct.classList.remove('hidden');}else ct.classList.add('hidden');
    const human=STATE.players[0];
    const rem=13-human.hands.flat().length;
    document.getElementById('tagRemain').textContent=`${rem} left`;
    // Show live four-of-a-kind bonus indicator
    const tb=document.getElementById('tagBonus');
    if(tb){
      const fv=hasFourOfAKind(human.dealCards);
      if(fv&&!human.bonusApplied){
        const placed=human.hands.flat().filter(c=>c.value===fv).length;
        tb.textContent=placed>=4?`+1 bonus ready!`:`4×${fv}s: ${placed}/4 placed`;
        tb.classList.remove('hidden');
        tb.style.color=placed>=4?'var(--accent)':'var(--gold)';
        tb.style.borderColor=placed>=4?'rgba(74,222,128,0.3)':'rgba(245,200,66,0.3)';
        tb.style.background=placed>=4?'rgba(74,222,128,0.08)':'rgba(245,200,66,0.08)';
      } else {
        tb.classList.add('hidden');
      }
    }
  }

  function renderHands(){
    const area=document.getElementById('hands-area');
    const human=STATE.players[0];
    const violations=getHandOrderViolations(human.hands);
    area.innerHTML=human.hands.map((hand,idx)=>{
      const ev=evaluateHand(hand);const isFull=hand.length===3;const isInvalid=hand.length===3&&!ev;
      const isOutOfOrder=violations[idx];
      let cls='hand-slot';
      if(STATE.selectedHand===idx)cls+=' active';
      if(isFull&&ev&&!isOutOfOrder)cls+=' full';
      if(isInvalid||isOutOfOrder)cls+=' invalid';
      const typeStr=ev?ev.kind:isFull?'No hand':'—';
      const typeCls=ev?'hand-type':(isFull?'hand-type invalid-type':'hand-type none');
      // Gap warning: this hand has cards but a previous hand is empty
      const isGap = hand.length > 0 && human.hands.slice(0,idx).some(h=>h.length===0);
      const isNoHandGap = !!ev && human.hands.slice(0,idx).some(h=>h.length>0&&!evaluateHand(h));
      const isPartial = hand.length === 1;
      const isBadPair = hand.length === 2 && !evaluateHand(hand);
      if((isGap || isNoHandGap || isPartial || isBadPair) && !cls.includes('invalid')) cls+=' invalid';
      const orderWarning=isPartial?`<div class="hand-order-warn">⚠ Needs 2-3 cards</div>`:isBadPair?`<div class="hand-order-warn">⚠ Not a valid Pair</div>`:isNoHandGap?`<div class="hand-order-warn">⚠ Move earlier — No Hand before valid hand</div>`:isGap?`<div class="hand-order-warn">⚠ Fill H${human.hands.slice(0,idx).findIndex(h=>h.length===0)+1} first</div>`:isOutOfOrder?`<div class="hand-order-warn">⚠ Wrong order</div>`:'';
      const pips=hand.map(card=>`<div class="hand-card-pip${card.colour==='red'?' red':card.suit==='S'?' spade':card.suit==='C'?' club':''}" onclick="GAME.removeCardFromHand(event,'${card.id}')"><span>${cardLabel(card)}</span><span class="pip-x">✕</span></div>`).join('');
      const swapCls = STATE.swapHand===idx ? ' swap-pending' : '';
      const swapBtn = `<button class="hand-swap-btn${swapCls}" onclick="event.stopPropagation();GAME.tapSwap(${idx})" title="Swap hand">⇌</button>`;
      return`<div class="${cls}" data-idx="${idx}" onclick="GAME.selectHand(${idx})"><div class="hand-num-row"><div class="hand-num">H${idx+1} · ${hand.length}/3</div>${swapBtn}</div><div class="${typeCls}">${typeStr}</div>${orderWarning}<div class="hand-cards-mini">${pips}</div></div>`;
    }).join('');
    // Highlight auto-arrange button if hands are out of order
    const _ab=document.getElementById('autoArrBtn');
    if(_ab){
      const _oo=violations.some((v,i)=>v&&human.hands[i].length>0);
      _ab.style.background=_oo?'rgba(245,200,66,0.2)':'';
      _ab.style.borderColor=_oo?'rgba(245,200,66,0.6)':'';
      _ab.style.color=_oo?'var(--gold)':'rgba(122,158,130,1)';
      _oo?_ab.classList.add('arr-pulse'):_ab.classList.remove('arr-pulse');
    }
  }

  function sortCards_byValue(cards, order) {
    const VALUE_ORDER_LOCAL = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
    return cards.slice().sort((a, b) => {
      const ra = VALUE_ORDER_LOCAL.indexOf(a.value);
      const rb = VALUE_ORDER_LOCAL.indexOf(b.value);
      return order === 'asc' ? ra - rb : rb - ra;
    });
  }

  function renderCards(){
    const grid=document.getElementById('cards-grid');
    const human=STATE.players[0];
    const assignedIds=new Set(human.hands.flat().map(c=>c.id));
    let available=human.dealCards.filter(c=>!assignedIds.has(c.id));
    if(STATE.sortOrder==='asc'||STATE.sortOrder==='desc') available=sortCards_byValue(available,STATE.sortOrder);
    const availableIds=new Set(available.map(c=>c.id));

    // Find cards currently in grid that are no longer available — animate them out first
    const existing=grid.querySelectorAll('.card[data-cid]');
    let removingCount=0;
    existing.forEach(el=>{
      if(!availableIds.has(el.dataset.cid)){
        removingCount++;
        el.classList.add('removing');
      }
    });

    // After exit animation, rebuild only the remaining cards (no flash on existing ones)
    const doRender=()=>{
      // When sorted, always do a full rebuild to ensure correct order
      if(STATE.sortOrder!=='none'){
        grid.innerHTML='';
        available.forEach((card,i)=>{
          const div=document.createElement('div');
          div.className='card deal-in'+(card.colour==='red'?' red':'');
          div.dataset.cid=card.id;
          div.innerHTML=cardFaceHTML(card);
          div.addEventListener('click',()=>GAME.tapCard(card.id));
          grid.appendChild(div);
        });
        return;
      }
      // Keep cards that are still available without re-creating them (no animation flash)
      const stillPresent=new Set([...grid.querySelectorAll('.card[data-cid]')].filter(el=>availableIds.has(el.dataset.cid)).map(el=>el.dataset.cid));
      // Rebuild grid preserving existing DOM nodes where possible
      const fragment=document.createDocumentFragment();
      available.forEach((card,i)=>{
        const existing=grid.querySelector(`.card[data-cid="${card.id}"]`);
        if(existing&&!existing.classList.contains('removing')){
          // reuse existing node — no animation, no flash
          fragment.appendChild(existing);
        } else {
          // new card entering — animate in
          const div=document.createElement('div');
          div.className='card deal-in'+(card.colour==='red'?' red':'');
          div.dataset.cid=card.id;
          div.innerHTML=cardFaceHTML(card);
          div.addEventListener('click',()=>GAME.tapCard(card.id));
          fragment.appendChild(div);
        }
      });
      grid.innerHTML='';
      grid.appendChild(fragment);
    };

    if(removingCount>0){
      setTimeout(doRender, 160); // wait for exit animation
    } else {
      doRender();
    }
  }

  function renderAll(){
    renderScores();renderStatus();renderHands();renderCards();
    // Disable play button if any hand is invalid
    const _human=STATE.players[0];
    let _invalid=false;
    if(_human){
      const _v=getHandOrderViolations(_human.hands);
      _invalid=_human.hands.some((h,i)=>{
        if(!h||h.length===0)return false;
        if(h.length===1)return true;
        if(h.length===2){const c={};h.forEach(x=>c[x.value]=(c[x.value]||0)+1);if(!Object.values(c).some(n=>n>=2))return true;}
        if(_v[i])return true;
        if(h.length>0&&_human.hands.slice(0,i).some(p=>p.length===0))return true;
        if(evaluateHand(h)&&_human.hands.slice(0,i).some(p=>p.length>0&&!evaluateHand(p)))return true;
        return false;
      });
    }
    const _pb=document.getElementById('playBtn');
    if(_pb){_pb.disabled=STATE.gameOver||STATE.resolvingDeal||_invalid;_pb.style.opacity=(STATE.gameOver||STATE.resolvingDeal||_invalid)?'0.4':'';}
  }

  function tapSwap(idx){
    if(STATE.resolvingDeal||STATE.gameOver)return;
    if(STATE.swapHand===-1){
      // First tap — mark this hand for swapping
      STATE.swapHand=idx;
      renderHands();
      toast('Now tap another hand to swap with H'+(idx+1));
    } else if(STATE.swapHand===idx){
      // Tap same hand — cancel
      STATE.swapHand=-1;
      renderHands();
    } else {
      // Second tap — perform the swap
      const human=STATE.players[0];
      const tmp=human.hands[STATE.swapHand];
      human.hands[STATE.swapHand]=human.hands[idx];
      human.hands[idx]=tmp;
      STATE.selectedHand=idx;
      STATE.swapHand=-1;
      playTone('card');
      renderAll();
      saveState();
    }
  }
  function selectHand(idx){STATE.selectedHand=idx;renderHands();}
  function tapCard(cardId){
    if(STATE.gameOver||STATE.resolvingDeal)return;
    const human=STATE.players[0];
    const target=human.hands[STATE.selectedHand];
    if(target.length>=3){
      const next=human.hands.findIndex((h,i)=>i>STATE.selectedHand&&h.length<3);
      const any=human.hands.findIndex(h=>h.length<3);
      const ni=next!==-1?next:(any!==-1?any:-1);
      if(ni===-1){toast('All hands are full');return;}
      STATE.selectedHand=ni;human.hands[STATE.selectedHand].push(human.dealCards.find(c=>c.id===cardId));
    } else {
      target.push(human.dealCards.find(c=>c.id===cardId));
      if(target.length===3){playTone('handcomplete');const next=human.hands.findIndex((h,i)=>i>STATE.selectedHand&&h.length<3);const any=human.hands.findIndex(h=>h.length<3);if(next!==-1)STATE.selectedHand=next;else if(any!==-1)STATE.selectedHand=any;}
    }
    playTone('card');renderAll();saveState();
  }
  function removeCardFromHand(e,cardId){
    e.stopPropagation();if(STATE.gameOver||STATE.resolvingDeal)return;
    const human=STATE.players[0];
    for(let i=0;i<human.hands.length;i++){
      const idx=human.hands[i].findIndex(c=>c.id===cardId);
      if(idx!==-1){
        human.hands[i].splice(idx,1);
        // Switch focus back to the hand the card was removed from
        STATE.selectedHand=i;
        break;
      }
    }
    playTone('untap');renderAll();saveState();
  }

  function autoArrange(){
    if(STATE.gameOver||STATE.resolvingDeal)return;
    const human=STATE.players[0];human.hands=optimiseHands(human.dealCards);applyFourOfAKindBonus(human);renderAll();saveState();toast('Cards auto-arranged');
  }
  function clearHands(){
    if(STATE.gameOver||STATE.resolvingDeal)return;
    STATE.players[0].hands=[[],[],[],[]];STATE.selectedHand=0;renderAll();saveState();
    const ca=document.getElementById('cards-area');if(ca)ca.scrollTop=0;
  }

  function fanCardHTML(card,highlight){return`<div class="fan-card${card.colour==='red'?' red':''}${highlight?' fc-bonus':''}"><div class="fc-top">${dv(card.value)}</div><div class="fc-suit">${suitSVG(card.symbol)}</div>${highlight?'<div class="fc-bonus-star">★</div>':''}</div>`;}

  function buildAllHandsHTML(roundResults){
    const statusMap={};roundResults.forEach(r=>{r.played.forEach(p=>{statusMap[`${p.playerId}-${r.round}`]=p.status;});});
    const leadScore=Math.max(...STATE.players.map(p=>p.score));
    const gameOver=STATE.gameOver;
    const scoreBar=`<div class="result-score-bar">${STATE.players.map(p=>{const isLead=gameOver&&p.score===leadScore&&p.score>=11;const isWinner=isLead;const _fps=revealPips[p.id];const _fpHTML=_fps?_pipHTML(_fps):'';return`<div class="rsb-chip${p.isHuman?' rsb-you':''}${isLead?' rsb-lead':''}${isWinner?' rsb-winner':''}"><div class="rsb-name">${p.name}</div><div class="rsb-score">${p.score}</div>${isWinner?'<div class="rsb-crown">🏆</div>':isLead?'<div class="rsb-crown">👑</div>':''}${_fpHTML?`<div class="rpip-row">${_fpHTML}</div>`:''}</div>`;}).join('')}</div>`;
    const handsSection=STATE.players.map(player=>{
      const isYou=player.isHuman;const roundsWon=roundResults.filter(r=>r.winner&&r.winner.playerId===player.id).length;
      return`<div class="player-hands-row"><div class="player-hands-label"><span class="plabel-name">${player.name}</span><span class="plabel-badge${isYou?' you-badge':''}">${player.score} pt${(player.score)===1?'':'s'}</span>${roundsWon>0?`<span class="plabel-badge deal-badge">${roundsWon} won</span>`:''}</div><div class="hands-fan-row">${player.hands.map((hand,idx)=>{const round=idx+1;const ev=evaluateHand(hand);hand=playedCards(hand);const status=statusMap[`${player.id}-${round}`]||'ignored';let wrapCls='hand-fan-wrap';let typeCls='hand-fan-type';let typeStr='—';if(status==='winner'){wrapCls+=' hfw-win';typeCls+=' hft-win';typeStr=ev?ev.kind:'?';}else if(status==='cancelled'){wrapCls+=' hfw-cancel';typeCls+=' hft-cancel';typeStr=ev?ev.kind:'?';}else if(ev){typeStr=ev.kind;}else{wrapCls+=' hfw-none';typeCls+=' hft-none';}const statusIcon=status==='winner'?'✓':status==='cancelled'?'✕':'';const bonusVal=player.fourOfAKindValue&&player.bonusApplied?player.fourOfAKindValue:null;let bonusMarked=false;const fanCards=hand.length>0?hand.map(c=>{const hl=bonusVal&&!bonusMarked&&c.value===bonusVal&&hand.filter(x=>x.value===bonusVal).length===1;if(hl)bonusMarked=true;return fanCardHTML(c,hl);}).join(''):'<div style="font-size:0.6rem;color:var(--muted);padding-top:16px;text-align:center">—</div>';return`<div class="${wrapCls}"><div class="hand-fan-label">R${round}${statusIcon?` <span class="hf-icon">${statusIcon}</span>`:''}</div><div class="${typeCls}">${typeStr}</div><div class="fan-cards">${fanCards}</div></div>`;}).join('')}</div></div>`;
    }).join('');
    return`<div class="all-hands-section">${scoreBar}${handsSection}</div>`;
  }

  // Scores tracked during reveal animation
  const revealScores={};
  const revealPips={};

  function _pipHTML(ps){
    const wr=ps.wonRounds||[false,false,false,false];
    let html='';
    for(let i=0;i<4;i++) html+=`<div class="rpip${wr[i]?' rpip-won':''}"></div>`;
    // Gold carry pips — one per carried point won
    for(let i=0;i<(ps.carry||0);i++) html+=`<div class="rpip rpip-carry"></div>`;
    if(ps.bonus) html+=`<div class="rpip rpip-bonus"></div>`;
    return html;
  }
  function buildPipRow(playerId){
    const ps=revealPips[playerId]||{wonRounds:[false,false,false,false],bonus:false};
    return`<div class="rpip-row" id="rpips_${playerId}">${_pipHTML(ps)}</div>`;
  }
  function updatePipRow(playerId){
    const el=document.getElementById(`rpips_${playerId}`);
    if(!el)return;
    const ps=revealPips[playerId]||{wonRounds:[false,false,false,false],bonus:false};
    el.innerHTML=_pipHTML(ps);
  }
  function buildRevealScoreBar(scoringPlayerId){
    return`<div class="reveal-scores-bar">${STATE.players.map(p=>`<div class="rscore-chip${p.isHuman?' you':''}${p.id===scoringPlayerId?' scoring':''}" id="rscore_${p.id}">
      <div class="rscore-name">${p.name}</div>
      <div class="rscore-val" id="rscoreval_${p.id}">${revealScores[p.id]??0}</div>
      ${buildPipRow(p.id)}
    </div>`).join('')}</div>`;
  }

  function buildRevealPlayerCard(pData,showCards,showResult){
    const ev=pData.eval;
    // Only apply winner/cancelled styling and badge AFTER result is revealed
    const statusCls=showResult?(pData.status==='winner'?'rpc-winner':pData.status==='cancelled'?'rpc-cancelled':pData.status==='ignored'?'rpc-ignored':''):'';
    const badge=showResult?(pData.status==='winner'?'<span class="rpc-name-badge badge-win">Won</span>':pData.status==='cancelled'?'<span class="rpc-name-badge badge-cancel">Tied</span>':''):'';
    // Show hand type only after cards are revealed
    const handType=showCards?(ev?ev.kind:'No hand'):'…';
    const handTypeCls=showCards?(ev?'rpc-hand-type':'rpc-hand-type rht-none'):'rpc-hand-type rht-none';
    const shown=playedCards(pData.cards);
    const cards=showCards&&shown.length>0
      ?`<div class="rv-hand">${shown.map(c=>revealCardHTML(c)).join('')}</div>`
      :'';
    return`<div class="reveal-player-card ${statusCls}" id="rpc_${pData.playerId}">
      <div class="rpc-name"><span>${pData.player}</span>${badge}</div>
      <div class="${handTypeCls}">${handType}</div>
      ${cards}
    </div>`;
  }

  // CPU player image map
  function getCpuImage(name){
    const map = {
      'CPU 1': 'assets/img/CPU1.jpg',
      'CPU 2': 'assets/img/CPU2.jpg',
      'CPU 3': 'assets/img/CPU3.jpg',
      'CPU 4': 'assets/img/CPU4.jpg'
    };
    return map[name] || null;
  }

  function showCpuWinFlash(name, imgSrc, onDone){
    const flash = document.createElement('div');
    flash.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;animation:selfieFlashIn 0.3s ease both';
    flash.innerHTML = `
      <div style="font-family:'Bebas Neue',sans-serif;font-size:1.4rem;color:var(--gold);letter-spacing:0.08em">🤖 ${name} Wins!</div>
      <img src="${imgSrc}" style="width:min(280px,75vw);border-radius:18px;border:3px solid var(--gold);box-shadow:0 0 40px rgba(245,200,66,0.4)"/>
      <div style="font-size:0.82rem;color:var(--muted)">Tap to continue</div>`;
    document.body.appendChild(flash);
    const dismiss = () => {
      flash.style.animation='selfieFlashOut 0.3s ease both';
      setTimeout(()=>{ flash.remove(); if(onDone) onDone(); }, 300);
    };
    setTimeout(dismiss, 4000);
    flash.addEventListener('click', dismiss);
  }

  function showWinnerAnimation(name, subtitle, onDone) {
    let el = document.getElementById('crashAnim');
    if (!el) { el = document.createElement('div'); el.id = 'crashAnim'; document.body.appendChild(el); }
    // Trophy burst particles
    const trophies = ['🏆','⭐','🥇','🏅','✨','🎉','🌟','🎊','🏆','⭐'];
    const ptcls = trophies.map((s,i) => {
      const a = (i/trophies.length)*360 + Math.random()*20;
      const d = 120 + Math.random()*160;
      const x = (Math.cos(a*Math.PI/180)*d).toFixed(0);
      const y = (Math.sin(a*Math.PI/180)*d - 40).toFixed(0);
      const r = ((Math.random()-0.5)*540).toFixed(0);
      const dur = (0.8+Math.random()*0.5).toFixed(2);
      const dl  = (0.05+Math.random()*0.4).toFixed(2);
      return `<div class="ca-suit" style="--x:${x}px;--y:${y}px;--r:${r}deg;--d:${dur}s;--dl:${dl}s;left:calc(50% - 0.9rem);top:calc(50% - 0.9rem)">${s}</div>`;
    }).join('');
    el.innerHTML = `<div class="ca-bg"></div>${ptcls}<div class="ca-word" style="font-size:clamp(2.8rem,12vw,5rem);color:var(--gold)">WINNER!</div><div class="ca-name">${name}</div><div class="ca-sub">${subtitle}</div>`;
    el.classList.remove('hidden');
    el.style.display = 'flex';
    requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('show')));
    if (navigator.vibrate) navigator.vibrate([80,40,200]);
    setTimeout(() => {
      el.classList.add('hide');
      setTimeout(() => { el.style.display='none'; el.classList.remove('show','hide'); if(onDone)onDone(); }, 380);
    }, 2800);
  }

  function showCrashAnimation(name, subtitle, onDone) {
    let el = document.getElementById('crashAnim');
    if (!el) { el = document.createElement('div'); el.id = 'crashAnim'; document.body.appendChild(el); }
    const suits = ['♠','♥','♦','♣','♠','♥','♦','♣','🃏','🃏'];
    const ptcls = suits.map((s,i) => {
      const a = (i/suits.length)*360 + Math.random()*20;
      const d = 140 + Math.random()*160;
      const x = (Math.cos(a*Math.PI/180)*d).toFixed(0);
      const y = (Math.sin(a*Math.PI/180)*d - 40).toFixed(0);
      const r = ((Math.random()-0.5)*720).toFixed(0);
      const dur = (0.8+Math.random()*0.5).toFixed(2);
      const dl  = (0.05+Math.random()*0.4).toFixed(2);
      return `<div class="ca-suit" style="--x:${x}px;--y:${y}px;--r:${r}deg;--d:${dur}s;--dl:${dl}s;left:calc(50% - 0.9rem);top:calc(50% - 0.9rem)">${s}</div>`;
    }).join('');
    el.innerHTML = `<div class="ca-bg"></div>${ptcls}<div class="ca-word">CRASH!</div><div class="ca-name">${name}</div><div class="ca-sub">${subtitle}</div>`;
    el.classList.remove('hidden');
    el.style.display = 'flex';
    requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('show')));
    if (navigator.vibrate) navigator.vibrate([80,40,80,40,250]);
    setTimeout(() => {
      el.classList.add('hide');
      setTimeout(() => { el.style.display='none'; el.classList.remove('show','hide'); if(onDone)onDone(); }, 380);
    }, 2600);
  }

  async function showReveal(roundResults,gameWinner,gameMsg,winningRound){
    const overlay=document.getElementById('revealOverlay');
    const body=document.getElementById('revealBody');
    const header=document.getElementById('revealTitle');
    const sub=document.getElementById('revealSubtitle');
    const nextBtn=document.getElementById('revealNextBtn');

    // Initialise reveal scores from scores BEFORE this deal's points were added
    // We'll animate them up as each round resolves
    // Back-calculate starting scores from roundResults
    const pointsGained={};
    STATE.players.forEach(p=>pointsGained[p.id]=0);
    roundResults.forEach(r=>{
      if(r.winner){
        const wp=STATE.players.find(p=>p.id===r.winner.playerId);
        if(wp) pointsGained[wp.id]+=(r.carry!==undefined?(r.carry===0?1+(r.carry||0):1):1);
      }
    });
    // Recalculate: roundResults carry field holds carry AFTER the round
    // Let's track cumulative points per round more carefully
    const roundPoints={}; // playerId -> points gained per round index
    let carryTrack=STATE.carryPoints;
    // We need original carry — stored as first round's carry context
    // Simpler: just use current scores minus what was gained
    STATE.players.forEach(p=>{
      let gained=0;
      roundResults.forEach(r=>{
        if(r.winner&&r.winner.playerId===p.id){
          gained+=(1+(r.carryBefore||0));
        }
      });
      revealScores[p.id]=Math.max(0,p.score-gained-(p.lastDealBonus?1:0));
      // Determine which round the bonus card appears in (the hand with lone bonus card)
      let _br=-1;
      if(p.bonusApplied&&p.fourOfAKindValue){
        for(let _hi=0;_hi<p.hands.length;_hi++){
          if(p.hands[_hi].length>0&&p.hands[_hi].filter(c=>c.value===p.fourOfAKindValue).length===1){
            _br=_hi;break;
          }
        }
      }
      revealPips[p.id]={wonRounds:[false,false,false,false],bonus:false,bonusRound:_br,carry:0};
    });

    // Clear any chip-eleven/sweep-pulse from previous deal
    document.querySelectorAll('.rscore-chip').forEach(c=>{
      c.classList.remove('chip-eleven','sweep-pulse','winner-chip');
    });
    header.textContent='Round by Round';
    sub.textContent='';
    nextBtn.style.display='none';
    overlay.classList.remove('hidden');
    overlay.style.display='';
    overlay.scrollTop=0;

    // Build static layout: progress dots + scores bar + player grid + outcome + continue btn
    body.innerHTML=`
      <div class="reveal-progress" id="revealDots">
        ${roundResults.map((_,i)=>`<div class="rp-dot" id="rdot_${i}"></div>`).join('')}
      </div>
      <div class="reveal-round-header">
        <div class="reveal-round-label" id="revealRoundLabel">—</div>
        <div class="reveal-round-outcome" id="revealRoundOutcome"></div>
      </div>
      ${buildRevealScoreBar(null)}
      <div class="reveal-players-grid" id="revealPlayersGrid"></div>
      <button class="reveal-continue-btn" id="revealContinueBtn">Continue</button>
    `;

    // Wire the continue button — steps through rounds then shows final
    let currentRound=0;
    let animating=false;
    let _autoTimer=null;

    async function showRound(roundIdx){
      if(animating)return;
      animating=true;
      const r=roundResults[roundIdx];
      try{

      // Update progress dots
      document.querySelectorAll('.rp-dot').forEach((d,i)=>{
        d.classList.remove('active','done-win','done-carry');
        if(i<roundIdx) d.classList.add(roundResults[i].winner?'done-win':'done-carry');
        if(i===roundIdx) d.classList.add('active');
      });

      // Round label
      document.getElementById('revealRoundLabel').textContent=`Round ${r.round}`;
      document.getElementById('revealRoundOutcome').textContent='';
      document.getElementById('revealRoundOutcome').className='reveal-round-outcome';

      // Hide continue while animating


      // Rebuild player grid — all hidden first
      const grid=document.getElementById('revealPlayersGrid');
      // Cards arrive face down
      grid.innerHTML=r.played.map(p=>buildRevealPlayerCard(p,true,false)).join('');
      revealFaceDown(grid);

      // Flip in each player card one by one
      const cards=grid.querySelectorAll('.reveal-player-card');
      for(let i=0;i<cards.length;i++){
        await new Promise(res=>setTimeout(res,180));
        cards[i].classList.add('visible');
        playTone('card');
      }

      // Pause for tension
      await new Promise(res=>setTimeout(res,500));

      // Turn the cards over: everyone's first card, then second, then third
      if(!document.getElementById('revealPlayersGrid'))return;
      await revealFlipCards(grid,playTone);

      await new Promise(res=>setTimeout(res,400));

      // Re-render cards with result styling now visible (winner/cancelled badges appear)
      const resultGrid=document.getElementById('revealPlayersGrid');
      if(resultGrid){
        resultGrid.innerHTML=r.played.map(p=>buildRevealPlayerCard(p,true,true)).join('');
        resultGrid.querySelectorAll('.reveal-player-card').forEach(c=>c.classList.add('visible'));
      }
      // Highlight winner with pulse
      const outcomeEl=document.getElementById('revealRoundOutcome');
      if(r.winner){
        const winCard=document.getElementById(`rpc_${r.winner.playerId}`);
        if(winCard){winCard.classList.add('rpc-winner-pulse');}
        await new Promise(res=>setTimeout(res,300));
        // Animate score up — only for THIS round's points
        const wp=STATE.players.find(p=>p.id===r.winner.playerId);
        if(wp){
          const oldScore=revealScores[wp.id]||0;
          // Points gained this round = 1 + carry BEFORE this round
          const gained=1+(r.carryBefore||0);
          const scoreEl=document.getElementById(`rscoreval_${wp.id}`);
          const chipEl=document.getElementById(`rscore_${wp.id}`);
          if(chipEl)chipEl.classList.add('scoring');
          // The dealer slides the winnings over to the player's pile
          if(scoreEl&&window.CASINO_FX&&window.CASINO_FX.slideChip)await window.CASINO_FX.slideChip(scoreEl,gained);
          let _hitEleven=false;
          if(scoreEl){
            // Count up
            let current=oldScore;
            const target=Math.min(oldScore+gained,11);
            const step=Math.ceil(gained/3);
            while(current<target){
              current=Math.min(current+step,target);
              revealScores[wp.id]=current;
              scoreEl.textContent=current;
              if(current>=11){_hitEleven=true;if(chipEl){chipEl.classList.remove('scoring');chipEl.classList.add('chip-eleven');}playTone('gamewin');}
              else{playTone('tap');}
              await new Promise(res=>setTimeout(res,120));
            }
          }
          await new Promise(res=>setTimeout(res,200));
          if(chipEl&&!_hitEleven)chipEl.classList.remove('scoring');
          // Pulse at 10 points
          if(!_hitEleven&&(revealScores[wp.id]||0)>=10){
            const _sc10=document.getElementById(`rscore_${wp.id}`);
            if(_sc10){_sc10.classList.remove('sweep-pulse');void _sc10.offsetWidth;_sc10.classList.add('sweep-pulse');}
          }
        }
        // Update pip for this round win
        if(wp&&roundIdx<4){
          if(!revealPips[wp.id])revealPips[wp.id]={wonRounds:[false,false,false,false],bonus:false,bonusRound:-1,carry:0};
          revealPips[wp.id].wonRounds[roundIdx]=true;
          revealPips[wp.id].carry=(revealPips[wp.id].carry||0)+(r.carryBefore||0);
          updatePipRow(wp.id);
          // Pulse score chip if player has won all rounds so far
          const _allWon=revealPips[wp.id].wonRounds.slice(0,roundIdx+1).every(v=>v);
          if(roundIdx===2&&_allWon){
            const _sc=document.getElementById(`rscore_${wp.id}`);
            if(_sc){_sc.classList.remove('sweep-pulse');void _sc.offsetWidth;_sc.classList.add('sweep-pulse');}
          }
        }
        // Light bonus pip for any player whose bonus card was in this round
        STATE.players.forEach(p=>{
          if(revealPips[p.id]&&revealPips[p.id].bonusRound===roundIdx&&!revealPips[p.id].bonus){
            revealPips[p.id].bonus=true;updatePipRow(p.id);
          }
        });
        if(outcomeEl){
          outcomeEl.textContent=r.outcome;
          outcomeEl.classList.add('outcome-win');
        }
        if(!_hitEleven)playTone('win');
      } else {
        if(outcomeEl){
          outcomeEl.textContent=r.outcome;
          outcomeEl.classList.add('outcome-carry');
        }
        playTone('carry');
      }

      await new Promise(res=>setTimeout(res,300));

      // Check if this was the last round or a game-ending round
      const isLast=roundIdx>=roundResults.length-1;
      animating=false;
      if(isLast){
        _autoTimer = setTimeout(()=>showFinalResult(), 2000);
      } else {
        _autoTimer = setTimeout(()=>{ currentRound++; showRound(currentRound); }, 2000);
      }
      }catch(e){
        console.error('showRound error',e);
        animating=false;
        const isLastOnErr=roundIdx>=roundResults.length-1;
        if(isLastOnErr){_autoTimer=setTimeout(()=>showFinalResult(),2000);}
        else{_autoTimer=setTimeout(()=>{currentRound++;showRound(currentRound);},2000);}
      }
    }

    function showFinalResult(){
      if(gameWinner){
        const isCrash = gameMsg && gameMsg.includes('Crash');
        const cpuImg = getCpuImage(gameWinner.name);
        if(isCrash){
          playTone('crash');
          showCrashAnimation(
            gameWinner.name,
            gameMsg.includes('all four')?'Won all 4 hands!':'Four 3s dealt!',
            ()=>{ if(cpuImg) showCpuWinFlash(gameWinner.name, cpuImg, _showFinalContent); else _showFinalContent(); }
          );
        } else {
          playTone('gamewin');
          showWinnerAnimation(gameWinner.name, `${gameWinner.score} points`,
            ()=>{ if(cpuImg) showCpuWinFlash(gameWinner.name, cpuImg, _showFinalContent); else _showFinalContent(); }
          );
        }
        return;
      }
      _showFinalContent();
    }
    function _showFinalContent(){
      // Show the full summary with win banner
      const winBanner=gameWinner?`<div class="win-banner">
        <div class="win-banner-name">${gameWinner.name}</div>
        <div class="win-banner-detail">${winningRound?`Won on round ${winningRound} of this deal`:'Wins the game'} · Final score: ${gameWinner.score}</div>
        <div class="win-banner-scores">${STATE.players.map(p=>`<span class="wbs${p.id===gameWinner.id?' wbs-winner':''}"><span class="wbs-name">${p.name}</span><b class="wbs-pts">${p.score}</b></span>`).join('')}</div>
      </div>`:'';
      header.textContent=gameWinner?'🏆 Game Over':'Deal Complete';
      sub.textContent=gameWinner?gameMsg:`Carry into next deal: ${STATE.carryPoints}`;
      body.innerHTML=winBanner+buildAllHandsHTML(roundResults);
      nextBtn.style.display='';
      if(gameWinner){
        nextBtn.textContent='Play again';
        nextBtn.onclick=()=>{overlay.classList.add('hidden');document.getElementById('endTitle').textContent=`${gameWinner.name} wins!`;document.getElementById('endMessage').textContent=gameMsg;const _eo=document.getElementById('endOverlay');if(_eo){_eo.classList.remove('hidden');_eo.style.display='';}};
      } else {
        nextBtn.textContent='Next deal';
        nextBtn.onclick=()=>{overlay.classList.add('hidden');STATE.currentDeal+=1;dealFreshHands();};
      }
    }

    // Kick off first round
    const knockers=STATE.players.filter(p=>p.fourOfAKindValue&&p.bonusApplied);
    if(knockers.length>0){await showKnockingAnimation(knockers.map(k=>k.name));}
    // Instant Crash (four 3s): no hands were played, go straight to the result
    if(!roundResults.length){document.querySelectorAll('.crash-prompt').forEach(e=>e.remove());showFinalResult();return;}
    showRound(0);
  }

  async function playDeal(){
    if(STATE.gameOver||STATE.resolvingDeal)return;
    const human=STATE.players[0];
    const usedIds=human.hands.flat().map(c=>c.id);
    if(new Set(usedIds).size!==usedIds.length){toast('A card appears in more than one hand');return;}
    if(usedIds.length>13){toast('Too many cards assigned');return;}
    // Validate hand structure before any evaluateHand calls
    for(let i=0;i<human.hands.length;i++){
      const h=human.hands[i];
      if(h.length===0) continue; // empty hand is fine
      if(h.length===1){toast(`H${i+1} has only 1 card — a minimum of 2 cards of the same value is needed`);return;}
      if(h.length===2){
        const counts={};h.forEach(c=>counts[c.value]=(counts[c.value]||0)+1);
        if(!Object.values(counts).some(n=>n>=2)){toast(`H${i+1} has 2 cards but they are not a pair — both cards must be the same value`);return;}
      }
    }
    if(hasHandGaps(human.hands)){toast('Hands must be filled in order — no gaps (H1 first, then H2, etc.)');return;}
    if(!handsAreInOrder(human.hands)){toast('Hands must go strongest to weakest: Prial → On the Bounce → Run → Flush → Pair');return;}
    STATE.resolvingDeal=true;document.getElementById('playBtn').disabled=true;
    applyFourOfAKindBonus(human);
    let carry=STATE.carryPoints;const roundResults=[];const roundWinners=[];
    let gameWinner=null;let gameMsg='';let winningRound=null;

    for(let round=0;round<4;round++){
      const result=scoreRound(round);let outcome='';
      const carryBefore=carry; // capture BEFORE modifying
      if(result.winner){
        const wp=STATE.players.find(p=>p.id===result.winner.playerId);
        const gained=1+carryBefore;
        wp.score+=gained;
        carry=0;
        roundWinners.push(wp.name);
        outcome=`${wp.name} wins${gained>1?` (${gained} pts, incl. carry)`:''}`;
        if(wp.score>=11){
          wp.score=11;
          gameWinner=wp;
          gameMsg=`${wp.name} reaches 11 — wins on round ${round+1} of deal ${STATE.currentDeal}!`;
          winningRound=round+1;
          roundResults.push({round:round+1,played:result.played,winner:result.winner,outcome,carry,carryBefore,winningRound:true});
          break;
        }
      } else {
        carry+=1;
        outcome=`No winner — carry now ${carry}`;
      }
      roundResults.push({round:round+1,played:result.played,winner:result.winner,outcome,carry,carryBefore,winningRound:false});
    }

    STATE.carryPoints=gameWinner?0:carry;
    STATE.history.push({deal:STATE.currentDeal,roundWinners,carryAfter:STATE.carryPoints});

    // Check non-score win conditions (four 3s, sweep all 4 hands)
    if(!gameWinner){
      for(const p of STATE.players){if(hasFourThrees(p.dealCards)){gameWinner=p;gameMsg=`${p.name} had four 3s — instant Crash!`;break;}}
    }
    if(!gameWinner&&roundWinners.length===4&&roundWinners.every(n=>n===roundWinners[0])){
      gameWinner=STATE.players.find(p=>p.name===roundWinners[0]);
      if(gameWinner)gameMsg=`${gameWinner.name} won all four hands — Crash!`;
    }
    if(gameWinner){gameWinner.score=Math.min(gameWinner.score,11);STATE.gameOver=true;}
    showReveal(roundResults,gameWinner,gameMsg,winningRound);renderAll();saveState();
  }

  async function dealFreshHands(){
    if(STATE.gameOver)return;
    const deck=shuffle(createDeck());let ptr=0;STATE.resolvingDeal=true;
    for(const p of STATE.players){p.dealCards=sortCards(deck.slice(ptr,ptr+13));ptr+=13;p.hands=[[],[],[],[]];p.lastDealBonus=false;p.bonusApplied=false;}
    const crasher=STATE.players.find(p=>hasFourThrees(p.dealCards));
    for(let i=1;i<STATE.players.length;i++){STATE.players[i].hands=cpuArrange(STATE.players[i].dealCards);applyFourOfAKindBonus(STATE.players[i]);}
    STATE.selectedHand=0;
    STATE.sortOrder='none';
    const _sb2=document.getElementById('sortBtn');if(_sb2)_sb2.textContent='⇅';

    // ── Check for 6 pairs ──
    function countPairs(cards){
      const m=new Map();
      cards.forEach(c=>m.set(c.value,(m.get(c.value)||0)+1));
      let pairs=0;
      m.forEach(count=>{if(count>=2)pairs++;});
      return pairs;
    }
    const humanPairs=countPairs(STATE.players[0].dealCards);
    if(humanPairs>=6&&!crasher){
      // Show 6-pairs prompt — player can re-deal or continue
      const choice=await new Promise(resolve=>{
        const overlay=document.createElement('div');
        overlay.id='sixPairsOverlay';
        overlay.style.cssText='position:fixed;inset:0;z-index:50;background:rgba(8,16,10,0.95);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px';
        const _lc=STATE.players[0].dealCards||[];
        const _vo=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
        const _ls=_lc.slice().sort((a,b)=>{
          const ca=_lc.filter(x=>x.value===a.value).length;
          const cb=_lc.filter(x=>x.value===b.value).length;
          if(cb!==ca)return cb-ca;
          return _vo.indexOf(b.value)-_vo.indexOf(a.value);
        });
        const _ss={H:'♥',D:'♦',C:'♣',S:'♠'};
        const _lp=_ls.map(c=>{
          const isRed=c.colour==='red';
          const isPair=_lc.filter(x=>x.value===c.value).length>=2;
          return `<div style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:34px;height:48px;background:white;border-radius:6px;border:${isPair?'2px solid var(--gold)':'1.5px solid rgba(0,0,0,0.12)'};font-size:0.7rem;font-weight:900;color:${isRed?'#c81e1e':'#111'};gap:1px;flex-shrink:0"><span style="line-height:1">${c.value}</span>${suitSVG(_ss[c.suit]||c.symbol,'mini-suit')}</div>`;
        }).join('');
        overlay.innerHTML=`
          <div style="background:linear-gradient(160deg,#1e3a28,#0e1a12);border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:24px;width:min(380px,100%);text-align:center">
            <div style="font-size:2rem;margin-bottom:8px">🃏</div>
            <div style="font-family:'Bebas Neue',sans-serif;font-size:1.6rem;color:var(--gold);letter-spacing:0.06em">6 Pairs Dealt!</div>
            <div style="font-size:0.88rem;color:var(--muted);margin-top:6px;line-height:1.5">You have <strong style="color:var(--text)">${humanPairs} pairs</strong>. Pairs are highlighted in gold.</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:14px 0;padding:12px;background:rgba(0,0,0,0.25);border-radius:12px">${_lp}</div>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px">
              <button id="sixPairsRedeal" style="padding:13px;background:var(--gold);color:#0e1a12;border:0;border-radius:12px;font:inherit;font-size:0.95rem;font-weight:700;cursor:pointer">Re-deal for everyone</button>
              <button id="sixPairsContinue" style="padding:13px;background:rgba(255,255,255,0.07);color:var(--text);border:1px solid rgba(255,255,255,0.1);border-radius:12px;font:inherit;font-size:0.95rem;font-weight:700;cursor:pointer">Continue with these cards</button>
            </div>
          </div>`;
        document.body.appendChild(overlay);
        document.getElementById('sixPairsRedeal').addEventListener('click',()=>{overlay.remove();resolve('redeal');});
        document.getElementById('sixPairsContinue').addEventListener('click',()=>{overlay.remove();resolve('continue');});
      });
      if(choice==='redeal'){
        STATE.resolvingDeal=false;
        dealFreshHands(); // full re-deal
        return;
      }
    }

    // Render the grid empty first, disable play button during deal
    renderScores();renderStatus();renderHands();
    document.getElementById('playBtn').disabled=true;
    const grid=document.getElementById('cards-grid');
    grid.innerHTML='';

    // Deal cards one by one with sound
    const human=STATE.players[0];
    for(let i=0;i<human.dealCards.length;i++){
      const card=human.dealCards[i];
      const div=document.createElement('div');
      div.className='card deal-in face-down'+(card.colour==='red'?' red':'');
      div.dataset.cid=card.id;
      div.innerHTML=cardFaceHTML(card);
      div.addEventListener('click',()=>GAME.tapCard(card.id));
      grid.appendChild(div);
      playTone('card');
      await new Promise(r=>setTimeout(r,60));
    }
    // Cards land face down; turn them over one by one
    if(window.CASINO_FX&&window.CASINO_FX.flipDeal)await window.CASINO_FX.flipDeal(grid);
    else grid.querySelectorAll('.face-down').forEach(c=>c.classList.remove('face-down'));

    STATE.resolvingDeal=false;
    saveState();
    if(checkFourThrees())return;
    document.getElementById('playBtn').disabled=false;
    toast(`Deal ${STATE.currentDeal} dealt — build your hands`);
  }

  // Four 3s: prompt, then stop the game with that player as the winner
  function checkFourThrees(){
    if(STATE.gameOver||!STATE.players||!STATE.players.length)return false;
    const p=STATE.players.find(x=>hasFourThrees(x.dealCards||[]));
    if(!p)return false;
    document.getElementById('playBtn').disabled=true;
    showFourThreesPrompt({you:!!p.isHuman,name:p.name,cards:p.dealCards.filter(c=>c.value==='3')}).then(()=>{
      p.score=11;STATE.gameOver=true;STATE.carryPoints=0;
      renderAll();saveState();
      const msg=p.isHuman?'You were dealt four 3s — instant Crash!':`${p.name} was dealt four 3s — instant Crash!`;
      const showEnd=()=>{
        document.getElementById('endTitle').textContent=p.isHuman?'You win!':`${p.name} wins!`;
        document.getElementById('endMessage').textContent=msg;
        const _eo=document.getElementById('endOverlay');if(_eo){_eo.classList.remove('hidden');_eo.style.display='';}
      };
      const img=!p.isHuman&&getCpuImage(p.name);
      showCrashAnimation(p.name,'Four 3s dealt!',()=>{if(img)showCpuWinFlash(p.name,img,showEnd);else showEnd();});
    });
    return true;
  }

  function startNewGame(){
    const nameInput=document.getElementById('playerNameInput');
    STATE.playerName=(nameInput.value||'You').trim().slice(0,14)||'You';
    try{localStorage.setItem('crash_player_name',STATE.playerName);}catch(e){}
    STATE.difficulty=document.getElementById('difficultySelect').value;
    STATE.players=createPlayers();STATE.carryPoints=0;STATE.currentDeal=1;STATE.selectedHand=0;STATE.gameOver=false;STATE.history=[];STATE.resolvingDeal=false;
    document.getElementById('startOverlay').classList.add('hidden');
    document.getElementById('endOverlay').classList.add('hidden');
    document.getElementById('revealOverlay').classList.add('hidden');
    dealFreshHands();
  }

  function init(){
    document.getElementById('startGameBtn').addEventListener('click',startNewGame);
    document.getElementById('continueGameBtn').addEventListener('click',()=>{
      const ok=loadState();document.getElementById('startOverlay').classList.add('hidden');
      if(ok){document.getElementById('difficultySelect').value=STATE.difficulty||'normal';document.getElementById('difficultyToolbar').value=STATE.difficulty||'normal';renderAll();toast('Game resumed');checkFourThrees();}else startNewGame();
    });
    document.getElementById('playAgainBtn').addEventListener('click',()=>{document.getElementById('endOverlay').classList.add('hidden');safeRemove(STORAGE_KEY);const _so=document.getElementById('startOverlay');if(_so){_so.classList.remove('hidden');_so.style.display='';}});
    document.getElementById('closeEndBtn').addEventListener('click',()=>document.getElementById('endOverlay').classList.add('hidden'));
    document.getElementById('endGameBtn').addEventListener('click',()=>{
      const _eo=document.getElementById('endOverlay');
      if(_eo){_eo.classList.add('hidden');_eo.style.display='none';}
      safeRemove(STORAGE_KEY);
      STATE.players=[];STATE.gameOver=true;STATE.currentDeal=1;STATE.carryPoints=0;
      showScreen('homeScreen');
    });
    document.getElementById('startOverlayCloseBtn').addEventListener('click',()=>{
      const so=document.getElementById('startOverlay');
      if(so){so.classList.add('hidden');so.style.display='none';}
      STATE.players=[];STATE.gameOver=true;
      showScreen('homeScreen');
    });
    document.getElementById('autoArrBtn').addEventListener('click',()=>{
      if(STATE.gameOver||STATE.resolvingDeal)return;
      const human=STATE.players[0];
      // Only reorder filled hands — don't touch empty slots
      const filledHands=human.hands.filter(h=>h.length>0);
      if(filledHands.length<2){toast('Add cards to at least 2 hands first');return;}
      filledHands.sort((a,b)=>compareHands(evaluateHand(b),evaluateHand(a)));
      // Put sorted filled hands back, keep empty slots at end
      const emptyCount=human.hands.filter(h=>h.length===0).length;
      human.hands=[...filledHands,...Array.from({length:emptyCount},()=>[])];
      renderAll();saveState();
      toast('Hands reordered');
    });
    document.getElementById('playBtn').addEventListener('click',playDeal);
    // sort/back/menu wired via event delegation below (survives BS re-renders)
    document.getElementById('menuCloseBtn').addEventListener('click',()=>document.getElementById('gameMenuOverlay').classList.add('hidden'));
    document.getElementById('menuClearBtn').addEventListener('click',()=>{document.getElementById('gameMenuOverlay').classList.add('hidden');clearHands();toast('Hands cleared');});
    document.getElementById('menuNewGameBtn').addEventListener('click',()=>{document.getElementById('gameMenuOverlay').classList.add('hidden');safeRemove(STORAGE_KEY);const _so=document.getElementById('startOverlay');if(_so){_so.classList.remove('hidden');_so.style.display='';}});
    document.getElementById('menuEndGameBtn').addEventListener('click',()=>{
      const _gmo=document.getElementById('gameMenuOverlay');
      if(_gmo){_gmo.classList.add('hidden');_gmo.style.display='none';}
      safeRemove(STORAGE_KEY);
      STATE.players=[];STATE.gameOver=true;STATE.currentDeal=1;STATE.carryPoints=0;
      showScreen('homeScreen');
    });
    document.getElementById('difficultyToolbar').addEventListener('change',e=>{STATE.difficulty=e.target.value;document.getElementById('difficultySelect').value=e.target.value;saveState();});
    const hasSave=!!safeGet(STORAGE_KEY);
    document.getElementById('continueGameBtn').disabled=!hasSave;
    if(hasSave){try{const p=JSON.parse(safeGet(STORAGE_KEY));if(p.playerName)document.getElementById('playerNameInput').value=p.playerName;if(p.difficulty)document.getElementById('difficultySelect').value=p.difficulty;}catch(e){}}
  }

  return { STATE, optimiseHands, renderAll, renderCards, selectHand, tapSwap, tapCard, removeCardFromHand, init, startNewGame, showCrashAnimation, showWinnerAnimation, showCpuWinFlash, getCpuImage, evaluateHand, compareHands, getHandOrderViolations, playTone, sleep };
})();

window.GAME = GAME;
// ══════════════════════════════════════
// SCOREBOARD MODULE
// ══════════════════════════════════════
const SCOREBOARD = (() => {
  const STORAGE_KEY = 'crash_scorekeeper_v9';
  const state = {
    players:[{id:1,name:'Player 1',score:0,active:true},{id:2,name:'Player 2',score:0,active:true},{id:3,name:'Player 3',score:0,active:true},{id:4,name:'Player 4',score:0,active:true}],
    target:11, stakePerPoint:0.10, history:[], winnerId:null, dealerStartId:1, roundStartScores:{}
  };

  function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}catch{}}
  function load(){try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return;const d=JSON.parse(raw);if(d&&Array.isArray(d.players)){state.players=d.players.map(p=>({...p}));state.winnerId=d.winnerId||null;state.dealerStartId=d.dealerStartId||1;state.history=Array.isArray(d.history)?d.history:[];state.roundStartScores=d.roundStartScores||{};}}catch{}}
  function haptics(p=10){try{if(navigator.vibrate)navigator.vibrate(p);}catch{}}
  function money(n){return'£'+n.toFixed(2);}
  function sumScores(){return state.players.filter(p=>p.active).reduce((s,p)=>s+p.score,0);}
  function currentDealerId(){const active=state.players.filter(p=>p.active);if(!active.length)return 1;let startIdx=active.findIndex(p=>p.id===state.dealerStartId);if(startIdx<0)startIdx=0;const steps=Math.floor(sumScores()/4);return active[(startIdx+(steps%active.length))%active.length].id;}

  function setPlayerCount(n){state.players.forEach((p,i)=>p.active=i<n);const active=state.players.filter(p=>p.active);if(!active.find(p=>p.id===state.dealerStartId))state.dealerStartId=active.length?active[0].id:1;state.winnerId=null;render();save();}

  function changeScore(id,delta){
    if(!Object.keys(state.roundStartScores).length)state.players.forEach(p=>state.roundStartScores[p.id]=p.score);
    const prevDealer=currentDealerId();if(state.winnerId)return;
    const p=state.players.find(x=>x.id===id);if(!p||!p.active)return;
    const before=p.score;p.score=Math.max(0,Math.min(99,p.score+delta));
    if(p.score!==before){
      const gained=p.score-(state.roundStartScores[p.id]||0);
      if(gained>=4){state.winnerId=p.id;crashBlast(p.id);celebrate();}
      if(currentDealerId()!==prevDealer)state.players.forEach(pl=>state.roundStartScores[pl.id]=pl.score);
      state.history.push({id,delta});haptics();checkWinner();render();save();
    }
  }

  function triggerFourThreesCrash(playerId){if(state.winnerId)return;const p=state.players.find(x=>x.id===playerId);if(!p||!p.active)return;state.winnerId=playerId;haptics([60,40,60]);crashBlast(playerId);celebrate();render();save();}

  function undo(){if(state.winnerId&&state.history.length===0){state.winnerId=null;render();save();return;}if(!state.history.length)return;if(state.winnerId)state.winnerId=null;const step=state.history.pop();const p=state.players.find(x=>x.id===step.id);if(p)p.score=Math.max(0,Math.min(99,p.score-step.delta));render();save();}
  function resetScores(){state.players.forEach(p=>p.score=0);state.history=[];state.winnerId=null;state.roundStartScores={};render();save();}
  function resetNames(){state.players.forEach((p,i)=>p.name=`Player ${i+1}`);save();render();}
  function clearSaved(){try{localStorage.removeItem(STORAGE_KEY);}catch{}state.players=[{id:1,name:'Player 1',score:0,active:true},{id:2,name:'Player 2',score:0,active:true},{id:3,name:'Player 3',score:0,active:true},{id:4,name:'Player 4',score:0,active:true}];state.history=[];state.winnerId=null;state.dealerStartId=1;state.roundStartScores={};render();save();}
  function checkWinner(){const winner=state.players.find(p=>p.active&&p.score>=state.target);if(winner&&!state.winnerId){state.winnerId=winner.id;celebrate();}}

  function computePayouts(){if(!state.winnerId)return{winner:null,lines:[],total:0};const t=state.target;const stake=state.stakePerPoint;const winner=state.players.find(p=>p.id===state.winnerId);const others=state.players.filter(p=>p.active&&p.id!==state.winnerId);const lines=others.map(p=>{const diff=Math.max(0,t-Math.min(p.score,t));let owes=diff*stake;const doubled=p.score===0;if(doubled)owes*=2;return{name:p.name,diff,owes,doubled};});return{winner,lines,total:lines.reduce((s,x)=>s+x.owes,0)};}

  function newGame(){const lastWinner=state.winnerId;resetScores();setPlayerCount(Number(document.getElementById('sbPlayerCount').value));const active=state.players.filter(p=>p.active);if(lastWinner&&active.find(p=>p.id===lastWinner))state.dealerStartId=lastWinner;else if(!active.find(p=>p.id===state.dealerStartId))state.dealerStartId=active.length?active[0].id:1;state.winnerId=null;render();save();}
  function winnerNewGame(winnerId){state.winnerId=winnerId;newGame();}

  function celebrate(){
    const c=document.getElementById('sbConfetti');c.innerHTML='';c.hidden=false;
    const emojis=['🎉','🎊','✨','💥','⭐','🎈'];
    for(let i=0;i<60;i++){const el=document.createElement('i');el.textContent=emojis[Math.floor(Math.random()*emojis.length)];el.style.left=Math.random()*100+'vw';el.style.top='-10vh';el.style.fontSize=(16+Math.random()*20)+'px';el.style.animationDuration=(1.5+Math.random()*1.5)+'s';el.style.animationDelay=(Math.random()*0.3)+'s';c.appendChild(el);}
    setTimeout(()=>{c.hidden=true;c.innerHTML='';},2500);
  }

  function crashBlast(winnerId){
    const overlay=document.getElementById('sbCrashOverlay');if(!overlay)return;
    haptics([60,40,60]);
    const sc=document.getElementById('scoreContent');if(sc){sc.classList.add('sb-shake');setTimeout(()=>sc.classList.remove('sb-shake'),600);}
    overlay.hidden=false;overlay.style.opacity='1';
    try{const ctx=new(window.AudioContext||window.webkitAudioContext)();const g=ctx.createGain();g.gain.setValueAtTime(0.5,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+1.2);[440,554.37,659.25].forEach(f=>{const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(f*1.5,ctx.currentTime+0.4);o.connect(g);o.start();o.stop(ctx.currentTime+1.2);});g.connect(ctx.destination);}catch{}
    setTimeout(()=>{overlay.style.opacity='0';setTimeout(()=>{overlay.hidden=true;},1000);},3000);
  }

  function render(){
    const board=document.getElementById('sbBoard');board.innerHTML='';
    const active=state.players.filter(p=>p.active);
    const payouts=computePayouts();
    active.forEach(p=>{
      const card=document.createElement('div');card.className='sb-card'+(state.winnerId===p.id?' sb-winner':'');
      if(currentDealerId()===p.id){const b=document.createElement('div');b.className='sb-dealer-badge';b.textContent='Dealer';card.appendChild(b);}
      const left=document.createElement('div');
      const nameWrap=document.createElement('div');nameWrap.className='sb-name-wrap';
      const inp=document.createElement('input');inp.type='text';inp.value=p.name;inp.className='sb-name-input';inp.placeholder='Player name';
      inp.addEventListener('change',e=>{const pl=state.players.find(x=>x.id===p.id);if(pl){pl.name=e.target.value.trim()||pl.name;save();render();}});
      nameWrap.appendChild(inp);left.appendChild(nameWrap);
      const stepper=document.createElement('div');stepper.className='sb-stepper';
      const minus=document.createElement('button');minus.className='sb-step-btn';minus.textContent='−';minus.addEventListener('click',()=>changeScore(p.id,-1));
      const plus=document.createElement('button');plus.className='sb-step-btn';plus.textContent='+';plus.addEventListener('click',()=>changeScore(p.id,+1));
      stepper.appendChild(minus);stepper.appendChild(plus);left.appendChild(stepper);
      const right=document.createElement('div');right.className='sb-score-wrap';
      const pts=document.createElement('div');pts.className='sb-points';pts.textContent=p.score;
      const tgt=document.createElement('div');tgt.className='sb-target';tgt.textContent=`/ ${state.target}`;
      right.appendChild(pts);right.appendChild(tgt);
      card.appendChild(left);card.appendChild(right);
      const mini=document.createElement('div');mini.className='sb-mini';
      if(state.winnerId){
        if(p.id===state.winnerId){
          const total=computePayouts().total;
          mini.innerHTML=`<strong>Winner</strong> collects <strong>${money(total)}</strong>`;
          const btn=document.createElement('button');btn.className='sb-new-game-btn';btn.textContent='Set as dealer · new game';btn.addEventListener('click',()=>winnerNewGame(p.id));mini.appendChild(btn);
        }else if(p.active){
          const diff=Math.max(0,state.target-Math.min(p.score,state.target));let owes=diff*state.stakePerPoint;const doubled=p.score===0;if(doubled)owes*=2;
          mini.innerHTML=`Owes <strong>${money(owes)}</strong> (${diff} short${doubled?', double':''})`;
        }
      }else{const toGo=Math.max(0,state.target-Math.min(p.score,state.target));mini.textContent=toGo?`${toGo} to go`:'On target!';}
      card.appendChild(mini);
      board.appendChild(card);
    });
    document.getElementById('sbUndoBtn').disabled=state.history.length===0;
    document.getElementById('sbPlayerCount').value=String(active.length);
  }

  function toggleMenu(show){const p=document.getElementById('sbMenuPanel');const willShow=typeof show==='boolean'?show:!p.classList.contains('show');p.classList.toggle('show',willShow);}

  function openFHModal(){if(state.winnerId)return;const list=document.getElementById('fhPlayerList');list.innerHTML='';state.players.filter(p=>p.active).forEach(p=>{const btn=document.createElement('button');btn.className='btn btn-accent';btn.style.width='100%';btn.textContent=p.name;btn.addEventListener('click',()=>{triggerFourThreesCrash(p.id);document.getElementById('fhModal').hidden=true;});list.appendChild(btn);});document.getElementById('fhModal').hidden=false;}

  function init() {
    const _w = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    _w('sbMenuBtn', e => { e.stopPropagation(); toggleMenu(); });
    document.addEventListener('click', e => {
      const panel = document.getElementById('sbMenuPanel');
      if (panel && panel.classList.contains('show')) {
        const within = e.target === panel || panel.contains(e.target) || e.target === document.getElementById('sbMenuBtn');
        if (!within) toggleMenu(false);
      }
    });
    _w('sbNewGameBtn', () => { newGame(); toggleMenu(false); });
    _w('sbResetScoresBtn', () => { resetScores(); toggleMenu(false); });
    _w('sbUndoBtn', () => { undo(); toggleMenu(false); });
    _w('sbResetNamesBtn', () => { resetNames(); toggleMenu(false); });
    _w('sbClearSavedBtn', () => { clearSaved(); toggleMenu(false); });
    const _pc = document.getElementById('sbPlayerCount'); if (_pc) _pc.addEventListener('change', e => setPlayerCount(Number(e.target.value)));
    _w('sbHowToPlayBtn', () => { const m = document.getElementById('htpModal'); if(m) m.hidden = false; toggleMenu(false); });
    _w('htpCloseBtn', () => { const m = document.getElementById('htpModal'); if(m) m.hidden = true; });
    const fhBtn = document.getElementById('sbFourThreesBtn') || document.getElementById('fullHouseBtn');
    if (fhBtn) fhBtn.addEventListener('click', () => openFHModal());
    const hasSave = !!(function(){try{return localStorage.getItem(SB_KEY)}catch(e){return null}})();
    if (hasSave) { load(); } else { newGame(); }
    render();
  }

  return { init, render };
})();

// ══════════════════════════════════════
// BOOT
// ══════════════════════════════════════

// Expose globals so inline handlers and external code can always reach these
window.showScreen = showScreen;
window.GAME = GAME;
// Expose shared card evaluation functions for use by all modules
window.evaluateHand = GAME.evaluateHand;
window.showCrashAnimation = GAME.showCrashAnimation;
window.showCpuWinFlash = GAME.showCpuWinFlash;
window.getCpuImage = GAME.getCpuImage;
window.showWinnerAnimation = GAME.showWinnerAnimation;
window.compareHands = GAME.compareHands;
window.getHandOrderViolations = GAME.getHandOrderViolations;
window.playTone = GAME.playTone;
window.sleep = GAME.sleep;
window.SCOREBOARD = SCOREBOARD;

// Use event delegation on document for tile/back clicks
// This works regardless of when the script runs relative to DOM ready
document.addEventListener('click', function(e) {
  // Home tile — Local Play
  if (e.target.closest('.home-tile.game')) {
    showScreen('gameScreen');
    return;
  }
  // Home tile — Online Play
  if (e.target.closest('.home-tile.online')) {
    showScreen('onlineScreen');
    ONLINE.showPanel('home');
    return;
  }
  // Home tile — Scoreboard — show mode picker
  if (e.target.closest('.home-tile.score')) {
    showScreen('scoreScreen');
    // Always show mode picker first
    document.getElementById('sbModePicker').classList.remove('sb-hidden');
    document.getElementById('sbScreenHeader').classList.add('sb-hidden');
    document.getElementById('scoreContent').classList.add('sb-hidden');
    document.getElementById('sbLivePanel').classList.add('sb-hidden');
    return;
  }
  // Scoreboard mode — Standard
  if (e.target.closest('#sbModeStandard')) {
    document.getElementById('sbModePicker').classList.add('sb-hidden');
    document.getElementById('sbScreenHeader').classList.remove('sb-hidden');
    document.getElementById('scoreContent').classList.remove('sb-hidden');
    document.getElementById('sbLivePanel').classList.add('sb-hidden');
    // Re-render scoreboard to ensure it's visible and up to date
    if (typeof SCOREBOARD !== 'undefined') SCOREBOARD.render();
    return;
  }
  // Scoreboard mode — Live
  if (e.target.closest('#sbModeLive')) {
    document.getElementById('sbModePicker').classList.add('sb-hidden');
    document.getElementById('sbScreenHeader').classList.add('sb-hidden');
    document.getElementById('scoreContent').classList.add('sb-hidden');
    if (typeof LIVE_SB !== 'undefined') LIVE_SB.showView('setup');
    return;
  }
  // Back from standard scoreboard to mode picker
  if (e.target.closest('#sbBackFromStandard')) {
    document.getElementById('sbModePicker').classList.remove('sb-hidden');
    document.getElementById('sbScreenHeader').classList.add('sb-hidden');
    document.getElementById('scoreContent').classList.add('sb-hidden');
    return;
  }
  // Back from mode picker to home
  if (e.target.closest('#sbModeBack')) {
    showScreen('homeScreen');
    return;
  }
  // Any back button
  if (e.target.closest('.back-btn')) {
    showScreen('homeScreen');
    return;
  }
  // Scoreboard — Live Scoreboard button
  if (e.target.closest('#sbLiveBtn')) {
    const sbMenu = document.getElementById('sbMenuPanel');
    if (sbMenu) sbMenu.classList.remove('show');
    if (typeof LIVE_SB !== 'undefined') LIVE_SB.showView('setup');
    return;
  }
  // Home — How to Play button
  if (e.target.closest('#homeHtpBtn')) {
    const _ho=document.getElementById('homeHtpOverlay');if(_ho){_ho.classList.remove('hidden');_ho.style.display='';}
    return;
  }
  if (e.target.closest('#homeHtpClose') || e.target.closest('#homeHtpGotIt')) {
    document.getElementById('homeHtpOverlay').classList.add('hidden');
    return;
  }
  // Tap backdrop to close
  if (e.target.id === 'homeHtpOverlay') {
    document.getElementById('homeHtpOverlay').classList.add('hidden');
    return;
  }
  // Game — sort button
  if (e.target.closest('#sortBtn')) {
    if(!GAME || !GAME.STATE) return;
    const s = GAME.STATE;
    s.sortOrder = s.sortOrder==='none'?'asc':s.sortOrder==='asc'?'desc':'none';
    const btn = document.getElementById('sortBtn');
    if(btn) btn.textContent = s.sortOrder==='asc'?'↑':s.sortOrder==='desc'?'↓':'⇅';
    GAME.renderCards();
    return;
  }
  // Game — back button
  if (e.target.closest('#gameBackBtn')) {
    const hasGame = GAME && GAME.STATE && GAME.STATE.players.length > 0;
    if (hasGame && !GAME.STATE.gameOver) {
      if (!confirm('Leave game? This will end your current game.')) return;
      try { localStorage.removeItem('crash-mobile-v1'); } catch(e) {}
      // Reset state so next entry shows start screen
      GAME.STATE.players = [];
      GAME.STATE.gameOver = false;
      GAME.STATE.resolvingDeal = false;
    }
    showScreen('homeScreen');
    return;
  }
  // Game — menu button
  if (e.target.closest('#gameMenuBtn')) {
    const overlay = document.getElementById('gameMenuOverlay');
    const diff = document.getElementById('difficultyToolbar');
    if(overlay){overlay.classList.remove('hidden');overlay.style.display='';}
    if(diff && GAME && GAME.STATE) diff.value = GAME.STATE.difficulty||'normal';
    return;
  }
});

function bootApp() {
  showScreen('homeScreen');
  // Fetch active game count via HTTP — no socket needed
  function fetchActiveGames(){
    fetch('/ping')
      .then(r=>r.json())
      .then(d=>{
        const el=document.getElementById('activeGamesCount');
        const num=document.getElementById('activeGamesNum');
        const plural=document.getElementById('activeGamesPlural');
        const count=d.rooms||0;
        if(el&&num){num.textContent=count;if(plural)plural.textContent=count===1?'':'s';el.style.display=count>0?'':'none';}
      })
      .catch(()=>{});
  }
  fetchActiveGames();
  // Refresh every 30 seconds while on home screen
  setInterval(()=>{
    if(document.getElementById('homeScreen')&&document.getElementById('homeScreen').style.display!=='none'){
      fetchActiveGames();
    }
  },30000);
  GAME.init();
  SCOREBOARD.init();
  ONLINE.init();
  LIVE_SB.init();
  // Check for interrupted online session (e.g. page refresh mid-game)
  try {
    const savedRoom = sessionStorage.getItem('crash_room');
    const savedName = sessionStorage.getItem('crash_name');
    if (savedRoom && savedName) {
      // Show online screen with rejoin prompt automatically
      showScreen('onlineScreen');
      ONLINE.autoRejoin(savedRoom, savedName);
    }
  } catch(e) {}
  // Belt-and-braces: also wire the online tile directly by id
  const onlineTile = document.getElementById('onlineTile');
  if (onlineTile) {
    onlineTile.addEventListener('click', function() {
      showScreen('onlineScreen');
      ONLINE.showPanel('home');
    });
  }
}

// bootApp invocation moved to end of file

// ══════════════════════════════════════
// ONLINE MODULE
// ══════════════════════════════════════
const ONLINE = (() => {

  // ── CONFIG — replace with your Render URL ──
  const SERVER_URL = location.origin; // game server runs on the same Worker as this page

  // ── Shared functions from GAME module (accessed via window) ──
  function evaluateHand(cards){ return window.evaluateHand ? window.evaluateHand(cards) : null; }
  function compareHands(a,b){ return window.compareHands ? window.compareHands(a,b) : 0; }
  function getHandOrderViolations(hands){ return window.getHandOrderViolations ? window.getHandOrderViolations(hands) : [false,false,false,false]; }
  function playTone(kind){ if(window.playTone) window.playTone(kind); }
  function sleep(ms){ return window.sleep ? window.sleep(ms) : new Promise(r=>setTimeout(r,ms)); }

  // ── State ──
  let socket = null;
  const G = {
    myId:null, myName:(()=>{try{return localStorage.getItem('crash_player_name')||'';}catch(e){return '';}})(), roomCode:null, isHost:false, roomHostId:null, cpuCount:0, sortOrder:'none', intentionalLeave:false, swapHand:-1, autoSubmitTimer:true, moneyGame:true, ledger:{}, lastGamePayouts:{},
    players:[], myHands:[[],[],[],[]], myCards:[], selectedHand:0,
    currentDeal:1, carryPoints:0, fourOfAKindValue:null,
    revealScores:{}, submitted:false
  };

  // ── Panel switcher ──
  // ob() = online button HTML — fixed width, never flex-stretched
  function ob(id,label,primary,extraStyle){
    // Styling lives in refresh.css (.o-btn); extraStyle still allows one-off tweaks
    return`<button id="${id}" class="o-btn${primary?' o-btn-primary':''}" style="${extraStyle||''}">${label}</button>`;
  }

  function showPanel(name) {
    const screen=document.getElementById('onlineScreen');
    if(screen && screen.style.display==='none') screen.style.display='flex';
    const c=document.getElementById('onlineContainer');
    if(!c){ console.error('onlineContainer not found'); return; }
    // Always clear floating end-of-game overlay when switching panels
    const _er=document.getElementById('oEndRow');if(_er)_er.remove();
    const wo=document.getElementById('onlineWaitingOverlay');
    const ro=document.getElementById('onlineRevealOverlay');
    if(wo){wo.classList.add('hidden');wo.style.display='none';}
    if(ro){ro.classList.add('hidden');ro.style.display='none';}

    if(name==='home'){
      c.innerHTML=`
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;padding:24px 20px;overflow-y:auto">
          <div style="font-family:'Bebas Neue',sans-serif;font-size:3.5rem;color:var(--gold);letter-spacing:0.06em;line-height:1;text-align:center">Crash</div>
          <div style="font-size:0.78rem;color:var(--muted);letter-spacing:0.12em;text-transform:uppercase;font-weight:700;margin-top:4px;text-align:center">Online Multiplayer</div>
          <div style="width:100%;max-width:320px;margin-top:24px">
            <div style="font-size:0.75rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:5px">Your name</div>
            <input id="onlineNameInput" style="width:100%;padding:12px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:var(--text);font:inherit;font-size:1rem" maxlength="14" placeholder="Enter your name" value="${G.myName||''}"/>
            ${ob('onlineCreateBtn','Create game',true)}
            <div style="text-align:center;color:var(--muted);font-size:0.78rem;margin:12px 0">— or join with a code —</div>
            <input id="onlineCodeInput" style="width:100%;padding:12px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:var(--text);font-family:'Bebas Neue',sans-serif;font-size:clamp(1.4rem,6vw,1.8rem);letter-spacing:0.2em;text-align:center;text-transform:uppercase" maxlength="4" placeholder="CODE"/>
            ${ob('onlineJoinBtn','Join game',false)}
            <div id="onlineHomeError" style="color:var(--danger);font-size:0.82rem;text-align:center;margin-top:6px;min-height:18px"></div>
            ${ob('onlineBackBtn','← Back to menu',false,'margin-top:16px;background:transparent;border-color:rgba(255,255,255,0.08);color:var(--muted);font-size:0.82rem;padding:8px 16px')}
          </div>
        </div>`;
      document.getElementById('onlineCreateBtn').addEventListener('click',()=>doCreate());
      document.getElementById('onlineJoinBtn').addEventListener('click',()=>doJoin());
      document.getElementById('onlineBackBtn').addEventListener('click',()=>showScreen('homeScreen'));
      document.getElementById('onlineCodeInput').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase());
    }

    else if(name==='lobby'){
      // CPU slots — how many human players, rest can be filled with CPUs
      const humanCount=G.players.length;
      const cpuSlots=4-humanCount;
      let cpuSection='';
      // Available slots = 4 minus humans minus CPUs already added
      const availableCpuSlots = 4 - humanCount - (G.cpuCount||0);
      if(G.isHost && (availableCpuSlots>0 || G.cpuCount>0)){
        cpuSection=`<div style="margin-top:4px">
          <div style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px">Fill empty slots with CPU?</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${availableCpuSlots>0?`<button id="cpuFillBtn" style="padding:8px 14px;background:rgba(103,199,255,0.12);color:#67c7ff;border:1px solid rgba(103,199,255,0.25);border-radius:10px;font:inherit;font-size:0.82rem;font-weight:700;cursor:pointer">Add ${availableCpuSlots} CPU player${availableCpuSlots>1?'s':''}</button>`:''}
            ${G.cpuCount>0?`<button id="cpuRemoveBtn" style="padding:8px 14px;background:rgba(248,113,113,0.1);color:var(--danger);border:1px solid rgba(248,113,113,0.2);border-radius:10px;font:inherit;font-size:0.82rem;font-weight:700;cursor:pointer">Remove ${G.cpuCount} CPU${G.cpuCount>1?'s':''}</button>`:''}
          </div>
        </div>`;
      }
      c.innerHTML=`
        <div style="display:flex;flex-direction:column;flex:1;padding:14px;gap:8px;overflow-y:auto">
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
            <div style="font-family:'Bebas Neue',sans-serif;font-size:1.5rem;color:var(--gold);letter-spacing:0.06em;flex:1">Crash Online</div>
            <button id="onlineLeaveBtn" style="padding:7px 14px;background:rgba(255,255,255,0.07);color:var(--text);border:1px solid rgba(255,255,255,0.1);border-radius:10px;font:inherit;font-size:0.8rem;font-weight:700;cursor:pointer">Leave</button>
          </div>
          <div style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.08em;text-align:center">Share this code</div>
          <div style="position:relative">
            <div id="lobbyCodeBox" style="font-family:'Bebas Neue',sans-serif;font-size:clamp(1.8rem,8vw,2.6rem);color:var(--gold);letter-spacing:0.2em;text-align:center;padding:10px 10px 10px;background:rgba(245,200,66,0.08);border:1px solid rgba(245,200,66,0.3);border-radius:12px;word-break:keep-all;cursor:pointer;user-select:all">${G.roomCode||'——'}</div>
            <button id="lobbyCopyBtn" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:5px 10px;background:rgba(245,200,66,0.15);color:var(--gold);border:1px solid rgba(245,200,66,0.3);border-radius:8px;font:inherit;font-size:0.72rem;font-weight:700;cursor:pointer">Copy</button>
          </div>
          <div id="onlinePlayersList" style="display:grid;gap:7px"></div>
          ${cpuSection}
          <div id="onlineLobbyWaiting" style="text-align:center;color:var(--muted);font-size:0.82rem"></div>
          <div id="autoSubmitRow" style="display:none;align-items:center;gap:8px;padding:6px 0">
            <label style="position:relative;display:inline-block;width:40px;height:22px;flex-shrink:0">
              <input type="checkbox" id="autoSubmitToggle" style="opacity:0;width:0;height:0;position:absolute">
              <span id="autoSubmitTrack" style="position:absolute;inset:0;border-radius:22px;background:rgba(255,255,255,0.15);transition:background 0.2s;cursor:pointer">
                <span id="autoSubmitKnob" style="position:absolute;left:2px;top:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left 0.2s"></span>
              </span>
            </label>
            <span style="font-size:0.8rem;color:var(--muted);font-weight:700">⏱ 20s auto-submit if 1 player left</span>
          </div>
          <div id="moneyGameRow" style="display:none;align-items:center;gap:8px;padding:6px 0">
            <label style="position:relative;display:inline-block;width:40px;height:22px;flex-shrink:0">
              <input type="checkbox" id="moneyGameToggle" style="opacity:0;width:0;height:0;position:absolute">
              <span id="moneyGameTrack" style="position:absolute;inset:0;border-radius:22px;background:rgba(255,255,255,0.15);transition:background 0.2s;cursor:pointer">
                <span id="moneyGameKnob" style="position:absolute;left:2px;top:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left 0.2s"></span>
              </span>
            </label>
            <span style="font-size:0.8rem;color:var(--muted);font-weight:700">💰 Money Game (10p per point)</span>
          </div>
          <div id="onlineStartBtnWrap">${G.isHost?ob('onlineStartBtn','Start game',true,''):'<div style="text-align:center;color:var(--muted);font-size:0.82rem;padding:4px">Waiting for host to start…</div>'}</div>
        </div>`;
      document.getElementById('onlineLeaveBtn').addEventListener('click',()=>{ if(confirm('Leave game? You won\'t be able to rejoin.')){intentionallyLeave();} });
      const copyBtn = document.getElementById('lobbyCopyBtn');
      if(copyBtn) copyBtn.addEventListener('click',()=>{
        const code = G.roomCode || '';
        if(navigator.share){
          navigator.share({ title:'Join my Crash game', text:`Join my Crash game — code: ${code}` });
        } else {
          navigator.clipboard.writeText(code).then(()=>{
            copyBtn.textContent='Copied!';
            setTimeout(()=>{ copyBtn.textContent='Copy'; },2000);
          }).catch(()=>toast('Code: '+code));
        }
      });
      // Also tap the code box itself to copy
      const codeBox = document.getElementById('lobbyCodeBox');
      if(codeBox) codeBox.addEventListener('click',()=>{ if(copyBtn) copyBtn.click(); });
      const startBtn=document.getElementById('onlineStartBtn');
      if(startBtn)startBtn.addEventListener('click',()=>{const cc=G.cpuCount||0;socket&&socket.emit('start_game',{cpuCount:cc,autoSubmitTimer:G.autoSubmitTimer!==false});});
      const cpuFill=document.getElementById('cpuFillBtn');
      if(cpuFill)cpuFill.addEventListener('click',()=>{G.cpuCount=(G.cpuCount||0)+availableCpuSlots;showPanel('lobby');});
      const cpuRem=document.getElementById('cpuRemoveBtn');
      if(cpuRem)cpuRem.addEventListener('click',()=>{G.cpuCount=0;showPanel('lobby');});
      // Show auto-submit toggle only for host, set initial state
      const autoRow = document.getElementById('autoSubmitRow');
      const autoToggle = document.getElementById('autoSubmitToggle');
      const autoTrack = document.getElementById('autoSubmitTrack');
      const autoKnob = document.getElementById('autoSubmitKnob');
      if(autoRow && G.isHost){
        autoRow.style.display = 'flex';
        // Set initial toggle state
        if(autoToggle) autoToggle.checked = G.autoSubmitTimer !== false;
        if(autoTrack) autoTrack.style.background = G.autoSubmitTimer !== false ? 'rgba(74,222,128,0.6)' : 'rgba(255,255,255,0.15)';
        if(autoKnob) autoKnob.style.left = G.autoSubmitTimer !== false ? '20px' : '2px';
        if(autoToggle) autoToggle.addEventListener('change', ()=>{
          G.autoSubmitTimer = autoToggle.checked;
          if(autoTrack) autoTrack.style.background = G.autoSubmitTimer ? 'rgba(74,222,128,0.6)' : 'rgba(255,255,255,0.15)';
          if(autoKnob) autoKnob.style.left = G.autoSubmitTimer ? '20px' : '2px';
        });
      }

      // Money Game toggle — host only
      const mgRow = document.getElementById('moneyGameRow');
      const mgToggle = document.getElementById('moneyGameToggle');
      const mgTrack = document.getElementById('moneyGameTrack');
      const mgKnob = document.getElementById('moneyGameKnob');
      if(mgRow && G.isHost){
        mgRow.style.display = 'flex';
        if(mgToggle) mgToggle.checked = G.moneyGame !== false;
        if(mgTrack) mgTrack.style.background = G.moneyGame !== false ? 'rgba(245,200,66,0.5)' : 'rgba(255,255,255,0.15)';
        if(mgKnob) mgKnob.style.left = G.moneyGame !== false ? '20px' : '2px';
        if(mgToggle) mgToggle.addEventListener('change', ()=>{
          G.moneyGame = mgToggle.checked;
          if(mgTrack) mgTrack.style.background = G.moneyGame ? 'rgba(245,200,66,0.5)' : 'rgba(255,255,255,0.15)';
          if(mgKnob) mgKnob.style.left = G.moneyGame ? '20px' : '2px';
          if(!G.moneyGame){ G.ledger = {}; G.lastGamePayouts = {}; }
          socket && socket.emit('set_money_game', { moneyGame: G.moneyGame });
        });
      }
      renderLobbyPlayers();
    }

    else if(name==='game'){
      c.innerHTML=`
        <div id="onlineTopbar"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;flex-shrink:0;gap:6px">
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
            <span class="tag deal" id="oTagDeal">Deal ${G.currentDeal}</span>
            <span class="tag carry" id="oTagCarry" style="display:${G.carryPoints>0?'':'none'}">Carry: ${G.carryPoints}</span>
            <span class="tag remain" id="oTagRemain">13 left</span>
            <span class="tag bonus" id="oTagBonus" style="display:none"></span>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0">
            <button id="oSortBtn" style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.06);color:rgba(122,158,130,1);font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0">⇅</button>
            <button id="oClearBtn" style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.06);color:rgba(122,158,130,1);font-size:0.7rem;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;font-weight:700" title="Clear hands">CLR</button>
            <button id="oAutoArrBtn" style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.06);color:rgba(122,158,130,1);font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0" title="Auto arrange">✦</button>
            <button id="oLeaveBtn" style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.06);color:rgba(122,158,130,1);font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0">←</button>
          </div>
        </div>
        <div id="onlineHandsArea"></div>
        <div style="flex:1;overflow-y:auto;padding:5px 10px"><div id="onlineCardsGrid"></div></div>
        <div id="onlinePlayerStatus" style="display:flex;gap:5px;flex-wrap:wrap;padding:4px 10px;flex-shrink:0"></div>\n        <div id=\"gameTimerBar\" style=\"display:none;align-items:center;justify-content:center;gap:10px;padding:6px 10px;flex-shrink:0\">\n          <span style=\"font-size:0.78rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.06em\">Auto-submitting in</span>\n          <span id=\"gameTimerNum\" style=\"font-family:'Bebas Neue',sans-serif;font-size:1.8rem;color:var(--gold);line-height:1\">20</span>\n        </div>
        <div id="onlineSubmitBar" style="display:flex;justify-content:center;padding:4px 28px calc(16px + env(safe-area-inset-bottom));flex-shrink:0">
          <button id="onlineSubmitBtn" style="width:100%;padding:14px;background:var(--gold);color:#0e1a12;border:0;border-radius:12px;font:inherit;font-size:1rem;font-weight:700;cursor:pointer">Submit hands</button>
        </div>`;
      document.getElementById('onlineSubmitBtn').addEventListener('click',()=>submitHands());
      // Initialise player status bar
      renderPlayerStatus([]);
      document.getElementById('oSortBtn').addEventListener('click',()=>{
        G.sortOrder=G.sortOrder==='none'?'asc':G.sortOrder==='asc'?'desc':'none';
        const btn=document.getElementById('oSortBtn');
        if(btn)btn.textContent=G.sortOrder==='asc'?'↑':G.sortOrder==='desc'?'↓':'⇅';
        renderCards();
      });
      document.getElementById('oClearBtn').addEventListener('click',()=>{
        if(G.submitted) return;
        G.myHands=[[],[],[],[]];
        G.selectedHand=0;
        G.sortOrder='none';
        const sb=document.getElementById('oSortBtn');if(sb)sb.textContent='⇅';
        renderHands();renderCards();renderStatus();
        toast('Hands cleared');
      });
      document.getElementById('oAutoArrBtn').addEventListener('click',()=>{
        if(G.submitted)return;
        // Only reorder filled hands — don't touch empty slots
        const filledO=G.myHands.filter(h=>h.length>0);
        if(filledO.length<2){toast('Add cards to at least 2 hands first');return;}
        filledO.sort((a,b)=>compareHands(evaluateHand(b),evaluateHand(a)));
        const emptyO=G.myHands.filter(h=>h.length===0).length;
        G.myHands=[...filledO,...Array.from({length:emptyO},()=>[])];
        renderHands();renderCards();renderStatus();
        toast('Hands reordered');
      });
      document.getElementById('oLeaveBtn').addEventListener('click',()=>{
        if(confirm('Leave game? You won\'t be able to rejoin.')){intentionallyLeave();}
      });
      renderScores();renderStatus();renderHands();
    }
  }

  function renderLobbyPlayers(){
    const list=document.getElementById('onlinePlayersList');
    if(!list)return;
    list.innerHTML='';
    const humanCount=G.players.length;
    const cpuCount=G.cpuCount||0;
    const totalShown=Math.max(humanCount+cpuCount,humanCount);
    for(let i=0;i<4;i++){
      const p=G.players[i];
      const isCpu=!p&&i<humanCount+cpuCount;
      const div=document.createElement('div');
      div.style.cssText='background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:10px 12px;display:flex;align-items:center;gap:8px;';
      if(p){
        if(p.id===G.myId)div.style.borderColor='rgba(74,222,128,0.3)';
        if(p.id===G.roomHostId)div.style.borderColor='rgba(245,200,66,0.3)';
        const canKick = G.isHost && p.id !== G.myId && p.id !== G.roomHostId;
        div.innerHTML=`<div style="font-size:1.1rem">${p.id===G.myId?'🫵':'👤'}</div>
          <div style="font-weight:700;flex:1;font-size:0.9rem">${p.name}</div>
          ${p.id===G.myId?'<div style="font-size:0.62rem;color:var(--accent);font-weight:700">You</div>':''}
          ${p.id===G.roomHostId?'<div style="font-size:0.62rem;color:var(--gold);font-weight:700">Host</div>':''}
          ${canKick?`<button data-kick="${p.id}" style="width:22px;height:22px;border-radius:50%;border:1px solid rgba(248,113,113,0.4);background:rgba(248,113,113,0.1);color:var(--danger);font-size:0.65rem;cursor:pointer;font:inherit;display:flex;align-items:center;justify-content:center;padding:0;flex-shrink:0">✕</button>`:''}` ;
        // Wire kick button
        const kickBtn = div.querySelector('[data-kick]');
        if(kickBtn) kickBtn.addEventListener('click', e=>{
          e.stopPropagation();
          if(confirm('Remove this player from the lobby?')){
            socket.emit('kick_player', { playerId: kickBtn.dataset.kick });
          }
        });
      } else if(isCpu){
        div.style.borderColor='rgba(103,199,255,0.25)';div.style.background='rgba(103,199,255,0.06)';
        div.innerHTML=`<div style="font-size:1.1rem">🤖</div><div style="font-weight:700;flex:1;font-size:0.9rem">CPU Player</div><div style="font-size:0.62rem;color:#67c7ff;font-weight:700">CPU</div>`;
      } else {
        div.style.opacity='0.4';div.style.borderStyle='dashed';
        div.innerHTML=`<div style="font-size:1.1rem">＋</div><div style="font-weight:700;flex:1;font-size:0.9rem;color:var(--muted)">Waiting…</div>`;
      }
      list.appendChild(div);
    }
    const startBtn=document.getElementById('onlineStartBtn');
    const waitMsg=document.getElementById('onlineLobbyWaiting');
    const totalReady=humanCount+(G.cpuCount||0);
    if(startBtn)startBtn.disabled=totalReady<2;
    if(waitMsg)waitMsg.textContent=totalReady>=4?'Ready to start!':`${totalReady}/4 slots filled`;
  }

  // showError defined above near connect()

  // ── Connect ──
  function intentionallyLeave(){
    G.intentionalLeave = true;
    G.ledger = {}; G.lastGamePayouts = {};
    G.roomCode = null; G.myName = '';
    if(socket) socket.disconnect();
    socket = null;
    G.cpuCount = 0;
    try{ sessionStorage.removeItem('crash_room'); sessionStorage.removeItem('crash_name'); }catch(e){}
    const er = document.getElementById('oEndRow'); if(er) er.remove();
    showScreen('homeScreen');
  }

  function doCreate(){
    const nameEl=document.getElementById('onlineNameInput');
    const errEl=document.getElementById('onlineHomeError');
    const name=(nameEl?nameEl.value:'').trim();
    if(!name){if(errEl)errEl.textContent='Enter your name first';return;}
    G.myName=name;
    try{localStorage.setItem('crash_player_name',name);}catch(e){}
    connect(()=>socket.emit('create_room',{name}));
  }
  function doJoin(){
    const nameEl=document.getElementById('onlineNameInput');
    const codeEl=document.getElementById('onlineCodeInput');
    const errEl=document.getElementById('onlineHomeError');
    const name=(nameEl?nameEl.value:'').trim();
    const code=(codeEl?codeEl.value:'').trim().toUpperCase();
    if(!name){if(errEl)errEl.textContent='Enter your name first';return;}
    if(code.length!==4){if(errEl)errEl.textContent='Enter a 4-character code';return;}
    G.myName=name;
    try{localStorage.setItem('crash_player_name',name);}catch(e){}
    connect(()=>socket.emit('join_room',{code,name}));
  }
  function showError(msg){
    const errEl=document.getElementById('onlineHomeError')||document.getElementById('onlineLobbyError');
    if(errEl){errEl.textContent=msg;setTimeout(()=>{errEl.textContent='';},4000);}
    toast(msg);
  }
  function _showConnectMsg(msg,colour){
    const el=document.getElementById('onlineHomeError');
    if(el){el.style.color=colour||'var(--muted)';el.textContent=msg;}
  }
  function _clearConnectMsg(){
    const el=document.getElementById('onlineHomeError');
    if(el){el.style.color='var(--danger)';el.textContent='';}
  }
  function connect(cb) {
    if(socket&&socket.connected){cb();return;}
    // Show connecting feedback — upgrade to 'waking up' after 3s
    _showConnectMsg('Connecting…','var(--muted)');
    const _wakeTimer=setTimeout(()=>{
      if(!socket||!socket.connected)
        _showConnectMsg('☕ Waking up server — please wait…','var(--gold)');
    },3000);
    const _origCb=cb;
    const _wrappedCb=()=>{
      clearTimeout(_wakeTimer);
      _clearConnectMsg();
      if(_origCb)_origCb();
    };
    if(!window.io){
      const s=document.createElement('script');
      s.src='https://cdn.socket.io/4.6.1/socket.io.min.js';
      s.onload=()=>{_connect(_wrappedCb);};
      document.head.appendChild(s);
    } else { _connect(_wrappedCb); }
  }

  function _connect(cb){
    socket=window.io(SERVER_URL,{transports:['websocket','polling']});
    if(cb)socket.once('connect',cb);
    socket.on('connect',()=>{G.myId=socket.id;});
    socket.on('active_games',({count})=>{
      const el=document.getElementById('activeGamesCount');
      const num=document.getElementById('activeGamesNum');
      const plural=document.getElementById('activeGamesPlural');
      if(el&&num){
        num.textContent=count;
        if(plural) plural.textContent=count===1?'':'s';
        el.style.display=count>0?'':'none';
      }
    });
    socket.on('disconnect',()=>{
      if(G.intentionalLeave){
        G.intentionalLeave = false; // reset for next session
        return; // intentional leave — don't try to rejoin
      }
      // Auto-attempt rejoin if we were in a game
      if(G.roomCode && G.myName){
        toast('Connection lost — attempting to reconnect…');
        setTimeout(()=>attemptRejoin(),2000);
      } else {
        toast('Connection lost');
      }
    });
    socket.on('room_created',({code})=>{G.roomCode=code;G.isHost=true;
      try{sessionStorage.setItem('crash_room',code);sessionStorage.setItem('crash_name',G.myName);}catch(e){}
      {const _cd=document.getElementById('onlineCodeDisplay');if(_cd)_cd.textContent=code;}showPanel('lobby');});
    socket.on('room_joined',({code,rejoin})=>{G.roomCode=code;
      try{sessionStorage.setItem('crash_room',code);sessionStorage.setItem('crash_name',G.myName);}catch(e){}
      {const _cd=document.getElementById('onlineCodeDisplay');if(_cd)_cd.textContent=code;}if(!rejoin)showPanel('lobby');});
    socket.on('rejoin_success',({code,phase,isHost,moneyGame,ledger,submitted,hands,scores,players})=>{
      G.isHost=isHost;
      if(typeof moneyGame !== 'undefined') G.moneyGame = moneyGame;
      if(ledger && typeof ledger === 'object') G.ledger = ledger;
      toast(`Reconnected to room ${code}!`);
      // Restore to correct screen based on phase
      if(phase==='lobby'){
        showPanel('lobby');
      } else if(phase==='building'){
        if(submitted){
          // Already submitted — go to waiting screen
          showPanel('waiting');
        } else {
          // Not yet submitted — their cards will arrive via your_cards event
          showPanel('game');
        }
      } else if(phase==='revealing'||phase==='between_deals'||phase==='gameover'){
        // Mid-reveal or between deals — show a toast, room_update will handle lobby/between state
        toast('Reconnected — waiting for next deal');
      }
    });
    socket.on('rejoin_failed',({msg})=>{
      toast(msg);
      showRejoinPrompt();
    });
    socket.on('room_update',data=>{if(data&&data.players)G.lastRoomPlayers=data.players;updateLobby(data);});
    socket.on('error',({msg})=>showError(msg));
    socket.on('player_disconnected',({name,code})=>{
      toast(`${name} disconnected — they can rejoin with code ${code}`);
    });
    socket.on('player_rejoined',({name})=>toast(`${name} rejoined!`));
    socket.on('bonus_awarded',({msg})=>toast(msg));
    socket.on('your_cards',data=>receivedCards(data));
    socket.on('submission_update',data=>updateWaiting(data));
    socket.on('deal_results',data=>showResults(data));
    socket.on('six_pairs_choice',({pairCount,dealNumber,dealCards})=>showSixPairsPrompt(pairCount,dealNumber,dealCards||[]));
    socket.on('auto_submit_countdown',({seconds,playerName})=>{
      // Update waiting overlay timer (for players who already submitted)
      const wrap = document.getElementById('waitingTimerWrap');
      const num = document.getElementById('waitingTimerNum');
      if(wrap && num){
        wrap.style.display = seconds > 0 ? 'flex' : 'none';
        num.textContent = seconds;
        num.style.color = seconds <= 10 ? 'var(--danger)' : 'var(--gold)';
      }
      // Update game panel timer (for the slow player still building hands)
      const gameBar = document.getElementById('gameTimerBar');
      const gameNum = document.getElementById('gameTimerNum');
      if(gameBar && gameNum){
        const isMe = playerName === G.myName;
        gameBar.style.display = (seconds > 0 && isMe) ? 'flex' : 'none';
        gameNum.textContent = seconds;
        gameNum.style.color = seconds <= 10 ? 'var(--danger)' : 'var(--gold)';
      }
      if(seconds === 20){
        if(playerName !== G.myName) toast(`⏱ ${playerName} has 20 seconds to submit…`);
      }
      // Tick every second while countdown is active
      if(seconds > 0 && seconds <= 20){
        playTone(seconds <= 5 ? 'timerUrgent' : 'timer');
      }
      // At seconds===1, auto-submit client-side with whatever valid hands exist
      if(seconds === 1 && playerName === G.myName && !G.submitted){
        // Clean hands: remove single cards and invalid pairs, fix gaps
        const cleanHands = G.myHands.map(h => {
          if(h.length === 0) return [];
          if(h.length === 1) return []; // single card — clear it
          if(h.length === 2){
            const c={}; h.forEach(x=>c[x.value]=(c[x.value]||0)+1);
            if(!Object.values(c).some(n=>n>=2)) return []; // not a pair — clear
          }
          return h;
        });
        // Fix gaps — shift filled hands to front
        const filled = cleanHands.filter(h=>h.length>0);
        const empty = cleanHands.filter(h=>h.length===0);
        const finalHands = [...filled, ...empty];
        while(finalHands.length < 4) finalHands.push([]);
        G.myHands = finalHands;
        G.submitted = true;
        const btn = document.getElementById('onlineSubmitBtn');
        if(btn){ btn.disabled=true; btn.textContent='Submitted ✓'; }
        socket.emit('submit_hands', { hands: G.myHands });
        toast('⏱ Hands auto-submitted!');
      }
    });
    socket.on('kicked_from_room',({msg})=>{ toast(msg); intentionallyLeave(); });
    socket.on('ledger_update',({ledger})=>{
      if(ledger && typeof ledger === 'object') G.ledger = ledger;
    });
    socket.on('host_transferred',({name})=>{
      G.isHost = (name === G.myName);
      if(G.isHost) toast('👑 You are now the host');
      else toast(`👑 ${name} is now the host`);
    });
    socket.on('game_ended',({msg})=>{
      toast(msg);
      setTimeout(()=>intentionallyLeave(), 2000);
    });
    socket.on('ready_update',({readyMap})=>renderReadyList(readyMap));
    socket.on('celebrate_selfie',({name,image})=>showSelfieFlash(name,image,false));
    socket.on('six_pairs_pending',({playerName})=>{
      toast(`${playerName} has 6 pairs — waiting for their decision…`);
    });
    socket.on('six_pairs_redeal',()=>toast('Re-dealing cards for everyone…'));
    socket.on('six_pairs_continue',()=>toast('Continuing with dealt cards…'));
  }

  // ── Lobby ──
  let _prevPlayerCount = 0;
  function updateLobby(data){
    const prevCount = _prevPlayerCount;
    G.players=data.players;
    G.isHost=data.hostId===G.myId;
    G.roomHostId=data.hostId;
    // Sync moneyGame and ledger from server state
    if(typeof data.moneyGame !== 'undefined') G.moneyGame = data.moneyGame;
    if(data.ledger && typeof data.ledger === 'object' && Object.keys(data.ledger).length > 0) G.ledger = data.ledger;
    // Play a sound when a new human player joins the lobby
    const humanPlayers = data.players.filter(p => !p.isCpu);
    if(humanPlayers.length > prevCount && prevCount > 0){
      playTone('handcomplete');
      toast(humanPlayers[humanPlayers.length-1].name + ' joined!');
    }
    _prevPlayerCount = humanPlayers.length;
    // Cap cpuCount so humans + CPUs never exceed 4
    const maxCpu = 4 - humanPlayers.length;
    if((G.cpuCount||0) > maxCpu) G.cpuCount = Math.max(0, maxCpu);
    if(data.phase==='building'||data.phase==='revealing'){
      const cardsGrid=document.getElementById('onlineCardsGrid');
      if(!cardsGrid){showPanel('game');}
      renderScores();
      return;
    }
    // Always re-render full lobby so CPU button updates correctly
    showPanel('lobby');
  }

  // ── Cards received ──
  async function receivedCards({dealCards,dealNumber,carryPoints,fourOfAKindValue,fourThrees}){
    G.lastGamePayouts={};G.myCards=dealCards;G.myHands=[[],[],[],[]];G.selectedHand=0;
    G.currentDeal=dealNumber;G.carryPoints=carryPoints;G.fourOfAKindValue=fourOfAKindValue;G.submitted=false;G.sortOrder='none';{const _tb=document.getElementById('onlineBonusBar');if(_tb)_tb.style.display='none';}
    const _wo=document.getElementById('onlineWaitingOverlay');if(_wo){_wo.classList.add('hidden');_wo.style.display='none';}
    const _ro=document.getElementById('onlineRevealOverlay');if(_ro)_ro.style.display='none';
    showPanel('game');
    renderScores();renderStatus();renderHands();
    await new Promise(r=>setTimeout(r,50)); // let DOM settle after innerHTML
    const grid=document.getElementById('onlineCardsGrid');
    if(!grid){console.error('onlineCardsGrid missing after showPanel');return;}
    grid.innerHTML='';
    const submitBtn=document.getElementById('onlineSubmitBtn');
    if(submitBtn){submitBtn.disabled=true;submitBtn.textContent='Submit hands';}
    for(let i=0;i<dealCards.length;i++){
      const card=dealCards[i];
      const div=document.createElement('div');
      div.className='card deal-in face-down'+(card.colour==='red'?' red':'');
      div.dataset.cid=card.id;
      div.innerHTML=cardFaceHTML(card);
      div.addEventListener('click',()=>tapCard(card.id));
      grid.appendChild(div);
      playTone('card');
      await new Promise(r=>setTimeout(r,55));
    }
    // Cards land face down; turn them over one by one
    if(window.CASINO_FX&&window.CASINO_FX.flipDeal)await window.CASINO_FX.flipDeal(grid);
    else grid.querySelectorAll('.face-down').forEach(c=>c.classList.remove('face-down'));
    if(fourThrees){
      // Four 3s: instant Crash. Stop the game for everyone.
      showFourThreesPrompt({you:true,name:G.myName,cards:dealCards.filter(c=>c.value==='3')}).then(()=>{if(socket)socket.emit('claim_crash');});
      return;
    }
    if(submitBtn)submitBtn.disabled=false;
    toast(`Deal ${dealNumber} dealt — build your 4 hands`);
  }

  // ── Render ──
  function renderScores(){
    const tb=document.getElementById('onlineTopbar');if(!tb)return;
    const leadScore=Math.max(0,...G.players.map(p=>p.score));
    tb.innerHTML=G.players.map(p=>`<div class="score-chip${p.id===G.myId?' you':''}${p.score>=11?' winner-top':''}">
      <div class="chip-name">${p.name}</div>
      <div class="chip-score${p.score>=11?' leading':''}">${p.score}</div>
    </div>`).join('');
  }
  function renderStatus(){
    const tagDeal=document.getElementById('oTagDeal');if(tagDeal)tagDeal.textContent=`Deal ${G.currentDeal}`;
    const ct=document.getElementById('oTagCarry');
    if(ct){if(G.carryPoints>0){ct.textContent=`Carry: ${G.carryPoints}`;ct.style.display='';}else ct.style.display='none';}
    const rem=13-G.myHands.flat().length;
    const tr=document.getElementById('oTagRemain');if(tr)tr.textContent=`${rem} left`;
    const tb=document.getElementById('oTagBonus');
    if(tb){if(G.fourOfAKindValue){const placed=G.myHands.flat().filter(c=>c.value===G.fourOfAKindValue).length;tb.textContent=placed>=4?`+1 bonus ready!`:`4×${G.fourOfAKindValue}s: ${placed}/4`;tb.style.display='';tb.style.color=placed>=4?'var(--accent)':'var(--gold)';}else tb.style.display='none';}
  }

  function dv(v){const D={'A':'A','K':'K','Q':'Q','J':'J','10':'10','9':'9','8':'8','7':'7','6':'6','5':'5','4':'4','3':'3','2':'2'};return D[v]||v;}
  function cardLabel(card){return`${dv(card.value)}${suitSVG(card.symbol,'pip-suit')}`;}

  function renderHands(){
    const area=document.getElementById('onlineHandsArea');if(!area)return;
    // Re-use the shared getHandOrderViolations from GAME module via window
    const violations=typeof getHandOrderViolations==='function'?getHandOrderViolations(G.myHands):[false,false,false,false];
    // Highlight auto-arrange button if hands are out of order
    const _oab=document.getElementById('oAutoArrBtn');
    if(_oab){
      const _ooo=violations.some((v,i)=>v&&G.myHands[i].length>0);
      _oab.style.background=_ooo?'rgba(245,200,66,0.2)':'rgba(255,255,255,0.06)';
      _oab.style.borderColor=_ooo?'rgba(245,200,66,0.6)':'rgba(255,255,255,0.1)';
      _oab.style.color=_ooo?'var(--gold)':'rgba(122,158,130,1)';
      _ooo?_oab.classList.add('arr-pulse'):_oab.classList.remove('arr-pulse');
    }
    area.innerHTML=G.myHands.map((hand,idx)=>{
      const ev=evaluateHand(hand);const isFull=hand.length===3;const isInvalid=hand.length===3&&!ev;const isOut=violations[idx];
      let cls='hand-slot';
      if(G.selectedHand===idx)cls+=' active';
      if(isFull&&ev&&!isOut)cls+=' full';
      if(isInvalid||isOut)cls+=' invalid';
      const typeStr=ev?ev.kind:isFull?'No hand':'—';
      const typeCls=ev?'hand-type':(isFull?'hand-type invalid-type':'hand-type none');
      const isGap = hand.length > 0 && G.myHands.slice(0,idx).some(h=>h.length===0);
      const isNoHandGap = !!ev && G.myHands.slice(0,idx).some(h=>h.length>0&&!evaluateHand(h));
      const isPartial = hand.length === 1;
      const isBadPair = hand.length === 2 && !evaluateHand(hand);
      if((isGap || isNoHandGap || isPartial || isBadPair) && !cls.includes('invalid')) cls+=' invalid';
      const warn=isPartial?`<div class="hand-order-warn">⚠ Needs 2-3 cards</div>`:isBadPair?`<div class="hand-order-warn">⚠ Not a valid Pair</div>`:isNoHandGap?`<div class="hand-order-warn">⚠ Move earlier — No Hand before valid hand</div>`:isGap?`<div class="hand-order-warn">⚠ Fill H${G.myHands.slice(0,idx).findIndex(h=>h.length===0)+1} first</div>`:isOut?`<div class="hand-order-warn">⚠ Wrong order</div>`:'';
      const pips=hand.map(card=>`<div class="hand-card-pip${card.colour==='red'?' red':card.suit==='S'?' spade':card.suit==='C'?' club':''}" onclick="ONLINE.removeCard(event,'${card.id}')"><span>${cardLabel(card)}</span><span class="pip-x">✕</span></div>`).join('');
      const swapCls = G.swapHand===idx ? ' swap-pending' : '';
      const swapBtn = `<button class="hand-swap-btn${swapCls}" onclick="event.stopPropagation();ONLINE.tapSwap(${idx})" title="Swap hand">⇌</button>`;
      return`<div class="${cls}" onclick="ONLINE.selectHand(${idx})"><div class="hand-num-row"><div class="hand-num">H${idx+1}·${hand.length}/3</div>${swapBtn}</div><div class="${typeCls}">${typeStr}</div>${warn}<div class="hand-cards-mini">${pips}</div></div>`;
    }).join('');
    // Disable submit button if any hand is invalid
    const submitBtn = document.getElementById('onlineSubmitBtn');
    if(submitBtn && !G.submitted){
      const hasInvalid = G.myHands.some((h,i) => {
        if(h.length===0) return false;
        if(h.length===1) return true;
        if(h.length===2){ const c={}; h.forEach(x=>c[x.value]=(c[x.value]||0)+1); if(!Object.values(c).some(n=>n>=2)) return true; }
        if(violations[i]) return true;
        if(h.length>0 && G.myHands.slice(0,i).some(prev=>prev.length===0)) return true;
        if(evaluateHand(h) && G.myHands.slice(0,i).some(prev=>prev.length>0&&!evaluateHand(prev))) return true;
        return false;
      });
      submitBtn.disabled = hasInvalid;
      submitBtn.style.opacity = hasInvalid ? '0.4' : '';
      submitBtn.title = hasInvalid ? 'Fix invalid hands before submitting' : '';
    }
  }

  function sortByValue(cards, order){
    const VO=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
    return cards.slice().sort((a,b)=>order==='asc'?VO.indexOf(a.value)-VO.indexOf(b.value):VO.indexOf(b.value)-VO.indexOf(a.value));
  }
  function renderCards(){
    const grid=document.getElementById('onlineCardsGrid');if(!grid)return;
    const assignedIds=new Set(G.myHands.flat().map(c=>c.id));
    let available=G.myCards.filter(c=>!assignedIds.has(c.id));
    if(G.sortOrder==='asc'||G.sortOrder==='desc')available=sortByValue(available,G.sortOrder);
    const availableIds=new Set(available.map(c=>c.id));
    const existing=grid.querySelectorAll('.card[data-cid]');
    let removing=0;
    existing.forEach(el=>{if(!availableIds.has(el.dataset.cid)){removing++;el.classList.add('removing');}});
    const doRender=()=>{
      const frag=document.createDocumentFragment();
      available.forEach((card,i)=>{
        const ex=grid.querySelector(`.card[data-cid="${card.id}"]`);
        if(ex&&!ex.classList.contains('removing')){ex.classList.remove('deal-in');frag.appendChild(ex);}
        else{const div=document.createElement('div');div.className='card deal-in'+(card.colour==='red'?' red':'');div.dataset.cid=card.id;div.innerHTML=cardFaceHTML(card);div.addEventListener('click',()=>tapCard(card.id));frag.appendChild(div);}
      });
      grid.innerHTML='';grid.appendChild(frag);
    };
    if(removing>0)setTimeout(doRender,80);else doRender();
  }

  function tapSwap(idx){
    if(G.submitted)return;
    if(G.swapHand===-1){
      G.swapHand=idx;
      renderHands();
      toast('Now tap another hand to swap with H'+(idx+1));
    } else if(G.swapHand===idx){
      G.swapHand=-1;
      renderHands();
    } else {
      const tmp=G.myHands[G.swapHand];
      G.myHands[G.swapHand]=G.myHands[idx];
      G.myHands[idx]=tmp;
      G.selectedHand=idx;
      G.swapHand=-1;
      if(window.playTone) playTone('card');
      renderHands();
      renderCards();
    }
  }
  function selectHand(idx){G.selectedHand=idx;renderHands();}
  function tapCard(cardId){
    if(G.submitted)return;
    const target=G.myHands[G.selectedHand];
    if(target.length>=3){
      const next=G.myHands.findIndex((h,i)=>i>G.selectedHand&&h.length<3);
      const any=G.myHands.findIndex(h=>h.length<3);
      const ni=next!==-1?next:(any!==-1?any:-1);
      if(ni===-1){toast('All hands full');return;}
      G.selectedHand=ni;G.myHands[G.selectedHand].push(G.myCards.find(c=>c.id===cardId));
    } else {
      target.push(G.myCards.find(c=>c.id===cardId));
      if(target.length===3){const next=G.myHands.findIndex((h,i)=>i>G.selectedHand&&h.length<3);const any=G.myHands.findIndex(h=>h.length<3);if(next!==-1)G.selectedHand=next;else if(any!==-1)G.selectedHand=any;playTone('handcomplete');}
    }
    playTone('card');renderHands();renderCards();renderStatus();
  }
  function removeCard(e,cardId){
    e.stopPropagation();if(G.submitted)return;
    for(let i=0;i<G.myHands.length;i++){
      const idx=G.myHands[i].findIndex(c=>c.id===cardId);
      if(idx!==-1){
        G.myHands[i].splice(idx,1);
        // Switch focus back to the hand the card was removed from
        G.selectedHand=i;
        break;
      }
    }
    playTone('untap');renderHands();renderCards();renderStatus();
  }

  // ── Submit ──
  function submitHands(){
    if(G.submitted)return;
    // ── Hard validation — runs before anything else ──
    for(let _i=0;_i<G.myHands.length;_i++){
      const _h=G.myHands[_i];
      if(!_h||_h.length===0) continue;
      if(_h.length===1){
        toast('H'+(_i+1)+' has only 1 card. You need at least 2 cards of the same value (a Pair).');
        return;
      }
      if(_h.length===2){
        const _c={};
        _h.forEach(c=>_c[c.value]=(_c[c.value]||0)+1);
        if(!Object.values(_c).some(n=>n>=2)){
          toast('H'+(_i+1)+' is not a valid Pair. Both cards must be the same value.');
          return;
        }
      }
    }
    const usedIds=G.myHands.flat().map(c=>c.id);
    if(new Set(usedIds).size!==usedIds.length){toast('A card is in more than one hand');return;}
    const violations=typeof getHandOrderViolations==='function'?getHandOrderViolations(G.myHands):[false,false,false,false];
    if(violations.some(v=>v)){toast('Hands must go strongest to weakest: Prial → On the Bounce → Run → Flush → Pair');return;}
    // Check for gaps and validate each hand
    for(let i=0;i<G.myHands.length;i++){
      const h=G.myHands[i];
      if(h.length===0) continue;
      if(h.length===1){toast(`H${i+1} has only 1 card — a minimum of 2 cards of the same value is needed`);return;}
      if(h.length===2){
        const counts={};h.forEach(c=>counts[c.value]=(counts[c.value]||0)+1);
        if(!Object.values(counts).some(n=>n>=2)){toast(`H${i+1} has 2 cards but they are not a pair`);return;}
      }
    }
    let foundEmpty=false;
    for(let i=0;i<G.myHands.length;i++){
      if(!G.myHands[i].length) foundEmpty=true;
      else if(foundEmpty){toast('Hands must be filled in order — no gaps (H1 first, then H2, etc.)');return;}
    }
    G.submitted=true;
    const btn=document.getElementById('onlineSubmitBtn');
    if(btn){btn.disabled=true;btn.textContent='Submitted ✓';}
    socket.emit('submit_hands',{hands:G.myHands});
    const wg=document.getElementById('onlineWaitingGrid');
    if(wg)wg.innerHTML=G.players.map(p=>`<div class="wait-chip${p.id===G.myId?' submitted':''}" id="owchip_${p.id}"><div class="wait-chip-name">${p.name}</div><div class="wait-chip-score" title="${p.score??0} point${(p.score??0)===1?'':'s'}">${p.score??0}</div><div class="wait-chip-status">${p.id===G.myId?'Ready ✓':'Waiting…'}</div></div>`).join('');
    renderPlayerStatus([]);
    const _woa=document.getElementById('onlineWaitingOverlay');if(_woa){_woa.classList.remove('hidden');_woa.style.display='flex';}
  }
  function renderPlayerStatus(submittedNames){
    const bar = document.getElementById('onlinePlayerStatus');
    if(!bar) return;
    bar.innerHTML = G.players.filter(p=>!p.isCpu).map(p=>{
      const done = p.id===G.myId && G.submitted || submittedNames.includes(p.name);
      const isMe = p.id===G.myId;
      return `<div style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:${done?'rgba(74,222,128,0.1)':'rgba(255,255,255,0.05)'};border:1px solid ${done?'rgba(74,222,128,0.3)':'rgba(255,255,255,0.1)'}">
        <span style="width:6px;height:6px;border-radius:50%;background:${done?'var(--accent)':'rgba(255,255,255,0.25)'}"></span>
        <span style="font-size:0.7rem;font-weight:700;color:${done?'var(--accent)':'var(--muted)'}">${isMe?'You':p.name}</span>
      </div>`;
    }).join('');
  }

  function updateWaiting({submittedNames}){
    // Update waiting overlay chips
    G.players.filter(p=>!p.isCpu).forEach(p=>{
      const chip=document.getElementById(`owchip_${p.id}`);if(!chip)return;
      const done=submittedNames.includes(p.name);
      chip.style.background=done?'rgba(74,222,128,0.1)':'rgba(255,255,255,0.06)';
      chip.style.borderColor=done?'rgba(74,222,128,0.4)':'rgba(255,255,255,0.1)';
      const st=chip.querySelector('.wait-chip-status');if(st)st.textContent=done?'Ready ✓':'Waiting…';
    });
    // Also update inline status bar above submit button
    renderPlayerStatus(submittedNames);
  }

  // ── Reveal (reuses shared evaluateHand, fanCardHTML, compareHands from GAME scope) ──
  function fanCardHTML(card,highlight){return`<div class="fan-card${card.colour==='red'?' red':''}${highlight?' fc-bonus':''}"><div class="fc-top">${dv(card.value)}</div><div class="fc-suit">${suitSVG(card.symbol)}</div>${highlight?'<div class="fc-bonus-star">★</div>':''}</div>`;}

  function buildPlayerCard(pData,showCards,showResult){
    const ev=evaluateHand(pData.cards||[]);
    const statusCls=showResult?(pData.status==='winner'?'rpc-winner':pData.status==='cancelled'?'rpc-cancelled':pData.status==='ignored'?'rpc-ignored':''):'';
    const badge=showResult?(pData.status==='winner'?'<span class="rpc-name-badge badge-win">Won</span>':pData.status==='cancelled'?'<span class="rpc-name-badge badge-cancel">Tied</span>':''):'';
    const handType=showCards?(ev?ev.kind:'No hand'):'…';
    const htCls=showCards?(ev?'rpc-hand-type':'rpc-hand-type rht-none'):'rpc-hand-type rht-none';
    const _bval=showCards&&pData.fourOfAKindValue&&pData.bonusApplied?pData.fourOfAKindValue:null;
    const shown=playedCards(pData.cards);const cards=showCards&&shown.length>0?`<div class="rv-hand">${shown.map(c=>revealCardHTML(c,_bval&&shown.filter(x=>x.value===_bval).length===1&&c.value===_bval)).join('')}</div>`:'';
    return`<div class="reveal-player-card ${statusCls}" id="orpc_${pData.playerId}"><div class="rpc-name"><span>${pData.player}</span>${badge}</div><div class="${htCls}">${handType}</div>${cards}</div>`;
  }

  function showKnockingAnimation(names){
    return new Promise(res=>{
      const el=document.createElement('div');
      el.style.cssText='position:fixed;inset:0;z-index:120;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(0,0,0,0.82);animation:fadeIn 0.3s ease';
      const knock=document.createElement('div');
      knock.style.cssText='font-family:"Bebas Neue",sans-serif;font-size:clamp(4rem,18vw,7rem);color:var(--gold);letter-spacing:0.06em;text-shadow:0 0 40px rgba(245,200,66,0.6);animation:knockPop 0.5s cubic-bezier(0.34,1.56,0.64,1)';
      knock.textContent='KNOCKING!';
      const emoji=document.createElement('div');
      emoji.style.cssText='font-size:clamp(2.5rem,10vw,4rem);animation:knockPop 0.5s 0.15s cubic-bezier(0.34,1.56,0.64,1) both';
      emoji.textContent=String.fromCodePoint(0x1F44A);
      const sub=document.createElement('div');
      sub.style.cssText='font-size:0.95rem;color:var(--text);font-weight:600;opacity:0.9;margin-top:4px';
      sub.textContent=names.join(' & ')+' used all four!';
      el.appendChild(knock);el.appendChild(emoji);el.appendChild(sub);
      document.body.appendChild(el);
      playTone('win');
      setTimeout(()=>{
        el.style.animation='fadeOut 0.35s ease forwards';
        setTimeout(()=>{el.remove();res();},350);
      },2200);
    });
  }

  async function showResults({roundResults,gameWinner,gameMsg,winningRound,scores,allHands,preDealScores}){
    // Use preDealScores from server if available — avoids cap/carry miscalculation
    scores.forEach(s=>{
      if(preDealScores&&preDealScores[s.id]!==undefined){
        G.revealScores[s.id]=preDealScores[s.id];
      } else {
        let gained=0;
        roundResults.forEach(r=>{if(r.winner&&r.winner.playerId===s.id)gained+=(1+(r.carryBefore||0));});
        const _ph=allHands.find(h=>h.id===s.id);
        const _bonusThis=_ph&&_ph.bonusApplied?1:0;
        G.revealScores[s.id]=Math.max(0,s.score-gained-_bonusThis);
      }
    });
    // Clear chip-eleven/sweep-pulse from previous deal
    document.querySelectorAll('.rscore-chip').forEach(c=>c.classList.remove('chip-eleven','sweep-pulse','winner-chip'));
    const _wor=document.getElementById('onlineWaitingOverlay');if(_wor){_wor.classList.add('hidden');_wor.style.display='none';}
    const overlay=document.getElementById('onlineRevealOverlay');
    overlay.classList.remove('hidden');overlay.style.display='flex';overlay.scrollTop=0;
    document.getElementById('oRevealNextBtn').style.display='none';
    document.getElementById('oRevealBody').innerHTML='';
    document.getElementById('oRevealTitle').textContent='Round by Round';
    document.getElementById('oRevealSub').textContent='';
    document.getElementById('oRevealDots').innerHTML=roundResults.map((_,i)=>`<div class="rp-dot" id="ordot_${i}"></div>`).join('');
    G.revealPips={};
    scores.forEach(s=>{
      const ph=allHands.find(h=>h.id===s.id);
      let _obr=-1;
      if(ph&&ph.bonusApplied&&ph.fourOfAKindValue){
        for(let _hi=0;_hi<ph.hands.length;_hi++){
          if(ph.hands[_hi].length>0&&ph.hands[_hi].filter(c=>c.value===ph.fourOfAKindValue).length===1){_obr=_hi;break;}
        }
      }
      G.revealPips[s.id]={wonRounds:[false,false,false,false],bonus:false,bonusRound:_obr,carry:0};
    });
    function _onlinePipHTML(id){
      const ps=G.revealPips[id]||{wonRounds:[false,false,false,false],bonus:false,carry:0};
      const wr=ps.wonRounds||[false,false,false,false];
      let h='';
      for(let i=0;i<4;i++) h+=`<div class="rpip${wr[i]?' rpip-won':''}"></div>`;
      for(let i=0;i<(ps.carry||0);i++) h+=`<div class="rpip rpip-carry"></div>`;
      if(ps.bonus) h+=`<div class="rpip rpip-bonus"></div>`;
      return h;
    }
    function buildOnlinePipRow(id){
      return`<div class="rpip-row" id="orpips_${id}">${_onlinePipHTML(id)}</div>`;
    }
    document.getElementById('oRevealScoresBar').innerHTML=scores.map(s=>`<div class="rscore-chip${s.id===G.myId?' you':''}" id="orscore_${s.id}"><div class="rscore-name">${s.name}</div><div class="rscore-val" id="orscoreval_${s.id}">${G.revealScores[s.id]??s.score}</div>${buildOnlinePipRow(s.id)}</div>`).join('');
    let animating=false;
    let _oAutoTimer=null;

    async function showRound(roundIdx){
      if(animating)return;animating=true;
      const r=roundResults[roundIdx];
      try{
      document.querySelectorAll('.rp-dot').forEach((d,i)=>{d.classList.remove('active','done-win','done-carry');if(i<roundIdx)d.classList.add(roundResults[i].winner?'done-win':'done-carry');if(i===roundIdx)d.classList.add('active');});
      document.getElementById('oRevealRoundLabel').textContent=`Round ${r.round}`;
      document.getElementById('oRevealRoundOutcome').textContent='';
      document.getElementById('oRevealRoundOutcome').className='reveal-round-outcome';

      const grid=document.getElementById('oRevealPlayersGrid');
      grid.innerHTML=r.played.map(p=>buildPlayerCard(p,true,false)).join('');
      revealFaceDown(grid);
      const cards=grid.querySelectorAll('.reveal-player-card');
      for(let i=0;i<cards.length;i++){await new Promise(res=>setTimeout(res,180));cards[i].classList.add('visible');playTone('card');}
      await new Promise(res=>setTimeout(res,500));
      // Turn the cards over: everyone's first card, then second, then third
      await revealFlipCards(grid,playTone);
      await new Promise(res=>setTimeout(res,400));
      grid.innerHTML=r.played.map(p=>buildPlayerCard(p,true,true)).join('');
      grid.querySelectorAll('.reveal-player-card').forEach(c=>c.classList.add('visible'));
      try{const _bp=r.played.filter(p=>p.fourOfAKindValue&&p.bonusApplied&&p.cards&&p.cards.filter(c=>c.value===p.fourOfAKindValue).length===1);
      if(_bp.length>0){await new Promise(res=>setTimeout(res,300));const _oel=document.getElementById('oRevealRoundOutcome');if(_oel){_oel.textContent='\u2605 '+_bp.map(p=>p.player).join(' & ')+' \u2014 bonus point!';_oel.className='reveal-round-outcome outcome-bonus';}playTone('tap');await new Promise(res=>setTimeout(res,700));}}catch(_bpe){console.warn('bonus pill error',_bpe);}
      const outcomeEl=document.getElementById('oRevealRoundOutcome');
      if(r.winner){
        let _hitEleven=false;
        const wc=document.getElementById(`orpc_${r.winner.playerId}`);if(wc)wc.classList.add('rpc-winner-pulse');
        await new Promise(res=>setTimeout(res,300));
        const ws=scores.find(s=>s.id===r.winner.playerId);
        if(ws){
          const gained=1+(r.carryBefore||0);
          const scoreEl=document.getElementById(`orscoreval_${ws.id}`);
          const chipEl=document.getElementById(`orscore_${ws.id}`);
          if(chipEl)chipEl.classList.add('scoring');
          // The dealer slides the winnings over to the player's pile
          if(scoreEl&&window.CASINO_FX&&window.CASINO_FX.slideChip)await window.CASINO_FX.slideChip(scoreEl,gained);
          if(scoreEl){let cur=G.revealScores[ws.id]||0;const tgt=Math.min(cur+gained,11);const step=Math.ceil(gained/3);while(cur<tgt){cur=Math.min(cur+step,tgt);G.revealScores[ws.id]=cur;scoreEl.textContent=cur;if(cur>=11){_hitEleven=true;G._gamewinPlayed=true;if(chipEl){chipEl.classList.remove('scoring');chipEl.classList.add('chip-eleven');}playTone('gamewin');}else{playTone('tap');}await new Promise(res=>setTimeout(res,120));}}
          await new Promise(res=>setTimeout(res,200));if(chipEl&&!_hitEleven)chipEl.classList.remove('scoring');
          // Pulse at 10 points
          if(!_hitEleven&&(G.revealScores[ws.id]||0)>=10){
            const _sc10o=document.getElementById(`orscore_${ws.id}`);
            if(_sc10o){_sc10o.classList.remove('sweep-pulse');void _sc10o.offsetWidth;_sc10o.classList.add('sweep-pulse');}
          }
        }
        // Update pip for this round win
        if(ws&&roundIdx<4){
          if(!G.revealPips)G.revealPips={};
          if(!G.revealPips[ws.id])G.revealPips[ws.id]={wonRounds:[false,false,false,false],bonus:false,bonusRound:-1,carry:0};
          G.revealPips[ws.id].wonRounds[roundIdx]=true;
          G.revealPips[ws.id].carry=(G.revealPips[ws.id].carry||0)+(r.carryBefore||0);
          const _pel2=document.getElementById(`orpips_${ws.id}`);
          if(_pel2)_pel2.innerHTML=_onlinePipHTML(ws.id);
          // Pulse score chip if player has won all rounds so far
          const _allWonO=G.revealPips[ws.id].wonRounds.slice(0,roundIdx+1).every(v=>v);
          if(roundIdx===2&&_allWonO){
            const _scO=document.getElementById(`orscore_${ws.id}`);
            if(_scO){_scO.classList.remove('sweep-pulse');void _scO.offsetWidth;_scO.classList.add('sweep-pulse');}
          }
        }
        // Light bonus pip for any player whose bonus card was in this round
        scores.forEach(s=>{
          if(G.revealPips&&G.revealPips[s.id]&&G.revealPips[s.id].bonusRound===roundIdx&&!G.revealPips[s.id].bonus){
            G.revealPips[s.id].bonus=true;
            const _bpel=document.getElementById(`orpips_${s.id}`);
            if(_bpel)_bpel.innerHTML=_onlinePipHTML(s.id);
          }
        });
                if(outcomeEl){outcomeEl.textContent=r.outcome;outcomeEl.classList.add('outcome-win');}
        if(!_hitEleven)playTone('win');
      } else {
        if(outcomeEl){outcomeEl.textContent=r.outcome;outcomeEl.classList.add('outcome-carry');}
        playTone('carry');
      }
      await new Promise(res=>setTimeout(res,300));
      const isLast=roundIdx>=roundResults.length-1;
      animating=false;
      if(isLast){
        _oAutoTimer = setTimeout(()=>showFinalResult(), 2000);
      } else {
        _oAutoTimer = setTimeout(()=>showRound(roundIdx+1), 2000);
      }
      }catch(e){console.error('showRound error',e);animating=false;
        // Recover: still advance to next round on error
        const isLastOnErr=roundIdx>=roundResults.length-1;
        if(isLastOnErr){_oAutoTimer=setTimeout(()=>showFinalResult(),2000);}else{_oAutoTimer=setTimeout(()=>showRound(roundIdx+1),2000);}
      }
    }

    function showFinalResult(){
      if(gameWinner){
        const isCrash = gameMsg && gameMsg.includes('Crash');
        const cpuImg = window.getCpuImage ? window.getCpuImage(gameWinner.name) : null;
        if(isCrash){
          playTone('crash');
          showCrashAnimation(
            gameWinner.name,
            gameMsg.includes('all four')?'Won all 4 hands!':'Four 3s dealt!',
            ()=>{ if(cpuImg && window.showCpuWinFlash) window.showCpuWinFlash(gameWinner.name, cpuImg, _showOnlineFinalContent); else _showOnlineFinalContent(); }
          );
        } else {
          if(!G._gamewinPlayed)playTone('gamewin');
          G._gamewinPlayed=false;
          showWinnerAnimation(gameWinner.name, `${gameWinner.score} points`,
            ()=>{ if(cpuImg && window.showCpuWinFlash) window.showCpuWinFlash(gameWinner.name, cpuImg, _showOnlineFinalContent); else _showOnlineFinalContent(); }
          );
        }
        return;
      }
      _showOnlineFinalContent();
    }
    function _showOnlineFinalContent(){
      const winBanner=gameWinner?`<div class="win-banner"><div class="win-banner-name">${gameWinner.name}</div><div class="win-banner-detail">${winningRound?`Won on round ${winningRound}`:'Wins the game'} · Score: ${gameWinner.score}</div><div class="win-banner-scores">${scores.map(s=>`<span class="wbs${s.id===gameWinner.id?' wbs-winner':''}"><span class="wbs-name">${s.name}</span><b class="wbs-pts">${s.score}</b></span>`).join('')}</div></div>`:'';
      document.getElementById('oRevealTitle').textContent=gameWinner?'🏆 Game Over':'Deal Complete';
      document.getElementById('oRevealSub').textContent=gameWinner?gameMsg:'';
      // Build all hands summary
      const statusMap={};roundResults.forEach(r=>r.played.forEach(p=>{statusMap[`${p.playerId}-${r.round}`]=p.status;}));
      const leadScore=Math.max(0,...scores.map(s=>s.score));
      const scoreBar=`<div class="result-score-bar">${scores.map(s=>{const isLead=!!(gameWinner&&s.id===gameWinner.id);const isWinner=isLead;const _ops=G.revealPips&&G.revealPips[s.id];const _opHTML=_ops?_onlinePipHTML(s.id):'';return`<div class="rsb-chip${s.id===G.myId?' rsb-you':''}${isLead?' rsb-lead':''}${isWinner?' rsb-winner':''}"><div class="rsb-name">${s.name}</div><div class="rsb-score">${s.score}</div>${isWinner?'<div class="rsb-crown">🏆</div>':isLead?'<div class="rsb-crown">👑</div>':''}${_opHTML?`<div class="rpip-row">${_opHTML}</div>`:''}</div>`;}).join('')}</div>`;
      const handsSection=allHands.map(ph=>{const isYou=ph.id===G.myId;const roundsWon=roundResults.filter(r=>r.winner&&r.winner.playerId===ph.id).length;const sc=scores.find(s=>s.id===ph.id);return`<div class="player-hands-row"><div class="player-hands-label"><span class="plabel-name">${ph.name}</span><span class="plabel-badge${isYou?' you-badge':''}">${sc?sc.score:0} pt${(sc?sc.score:0)===1?'':'s'}</span>${roundsWon>0?`<span class="plabel-badge deal-badge">${roundsWon} won</span>`:''}</div><div class="hands-fan-row">${ph.hands.map((hand,idx)=>{const round=idx+1;const ev=evaluateHand(hand);hand=playedCards(hand);const status=statusMap[`${ph.id}-${round}`]||'ignored';let wrapCls='hand-fan-wrap';let typeCls='hand-fan-type';let typeStr='—';if(status==='winner'){wrapCls+=' hfw-win';typeCls+=' hft-win';typeStr=ev?ev.kind:'?';}else if(status==='cancelled'){wrapCls+=' hfw-cancel';typeCls+=' hft-cancel';typeStr=ev?ev.kind:'?';}else if(ev){typeStr=ev.kind;}else{wrapCls+=' hfw-none';typeCls+=' hft-none';}const bonusVal=ph.fourOfAKindValue&&ph.bonusApplied?ph.fourOfAKindValue:null;let bonusMarked=false;const fanCards=hand.length>0?hand.map(c=>{const hl=bonusVal&&!bonusMarked&&c.value===bonusVal&&hand.filter(x=>x.value===bonusVal).length===1;if(hl)bonusMarked=true;return fanCardHTML(c,hl);}).join(''):'<div style="font-size:0.58rem;color:var(--muted);padding-top:14px;text-align:center">—</div>';const icon=status==='winner'?'✓':status==='cancelled'?'✕':'';return`<div class="${wrapCls}"><div class="hand-fan-label">R${round}${icon?` ${icon}`:''}</div><div class="${typeCls}">${typeStr}</div><div class="fan-cards">${fanCards}</div></div>`;}).join('')}</div></div>`;}).join('');
      document.getElementById('oRevealBody').innerHTML=winBanner+`<div class="all-hands-section">${scoreBar}${handsSection}</div>`;
      document.getElementById('oRevealPlayersGrid').innerHTML='';
      document.getElementById('oRevealDots').innerHTML='';
      document.getElementById('oRevealScoresBar').innerHTML='';
      document.getElementById('oRevealRoundLabel').textContent='';
      document.getElementById('oRevealRoundOutcome').textContent='';
      if(gameWinner){
        // Calculate payouts for this game (only if Money Game is on)
        if(gameWinner && G.moneyGame){
          const result = calculatePayouts(scores, gameWinner.id);
          G.lastGamePayouts = result;
          updateLedger(result.winner, result.payouts);
        } else {
          G.lastGamePayouts = {};
        }
        // Build end-of-game button row for ALL players
        const endRow = document.createElement('div');
        endRow.id = 'oEndRow';
        endRow.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:12px 0 4px';
        // Selfie button only for the winner
        if(gameWinner.id === G.myId){
          endRow.innerHTML += `<button id="selfieBtn" style="padding:12px 24px;background:linear-gradient(135deg,#f59e0b,#f97316);color:#fff;border:0;border-radius:14px;font:inherit;font-size:1rem;font-weight:700;cursor:pointer;letter-spacing:0.03em">📸 Celebrate Selfie!</button>`;
        }
        // Ready-up section
        endRow.innerHTML += `
          <div id="oReadySection" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px">
            <div style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.08em" id="oReadyHeader">Play again?</div>
            <div id="oReadyList" style="display:flex;flex-direction:column;gap:5px"></div>
            <div style="display:flex;gap:8px;margin-top:2px">
              <button id="oReadyYesBtn" style="flex:1;padding:11px;background:rgba(74,222,128,0.15);color:var(--accent);border:1px solid rgba(74,222,128,0.3);border-radius:10px;font:inherit;font-size:0.9rem;font-weight:700;cursor:pointer">👍 I'm in!</button>
              <button id="oReadyNoBtn" style="flex:1;padding:11px;background:rgba(255,255,255,0.06);color:var(--muted);border:1px solid rgba(255,255,255,0.1);border-radius:10px;font:inherit;font-size:0.9rem;font-weight:700;cursor:pointer">👋 Leave</button>
            </div>
            ${G.isHost ? `<button id="oStartNextBtn" style="padding:11px;background:var(--gold);color:#0e1a12;border:0;border-radius:10px;font:inherit;font-size:0.9rem;font-weight:700;cursor:pointer;display:none">Start game →</button>` : ''}
          </div>`;
        // Show as fixed overlay so no scrolling needed
        endRow.style.cssText = 'position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:min(480px,100%);z-index:50;background:linear-gradient(to top,rgba(7,15,10,0.98) 80%,transparent);padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;max-height:75vh;overflow-y:auto';
        document.body.appendChild(endRow);
        // Update ready-up header based on money game setting
        const _rh = document.getElementById('oReadyHeader');
        if(_rh) _rh.textContent = G.moneyGame ? '💰 Payout Pot' : 'Play again?';

        // Wire selfie
        const selfieBtn = document.getElementById('selfieBtn');
        if(selfieBtn) selfieBtn.addEventListener('click', ()=>{
          selfieBtn.disabled = true; selfieBtn.style.opacity = '0.5';
          takeCelebrationSelfie();
        });

        // Wire ready buttons safely
        const _yesBtn = endRow.querySelector('#oReadyYesBtn');
        const _noBtn  = endRow.querySelector('#oReadyNoBtn');
        if(_yesBtn) _yesBtn.addEventListener('click', ()=>{
          socket.emit('player_ready', { ready: true });
          if(_yesBtn){_yesBtn.disabled=true;_yesBtn.style.opacity='0.5';}
          if(_noBtn){_noBtn.disabled=true;_noBtn.style.opacity='0.5';}
        });
        if(_noBtn) _noBtn.addEventListener('click', ()=>intentionallyLeave());

        // Host start button
        const startNextBtn = endRow.querySelector('#oStartNextBtn');
        if(startNextBtn) startNextBtn.addEventListener('click', ()=>{
          socket.emit('next_deal');
          startNextBtn.disabled = true;
          startNextBtn.textContent = 'Starting…';
        });
        // Clean up overlay when a new deal arrives — use named handler so it can be removed
        function _onYourCards(){
          const er = document.getElementById('oEndRow'); if(er) er.remove();
        }
        socket.off('your_cards', _onYourCards);
        socket.once('your_cards', _onYourCards);

        // Initialise ready list
        renderReadyList({});
      } else {
        // Non-game-ending deal — show Next Deal overlay (same floating style)
        const nb = document.getElementById('oRevealNextBtn');
        const dealRow = document.createElement('div');
        dealRow.id = 'oEndRow';
        dealRow.style.cssText = 'position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:min(480px,100%);z-index:50;background:linear-gradient(to top,rgba(7,15,10,0.98) 80%,transparent);padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px';
        if(G.isHost){
          dealRow.innerHTML = `<button id="oNextDealBtn" style="padding:13px;background:var(--gold);color:#0e1a12;border:0;border-radius:12px;font:inherit;font-size:0.95rem;font-weight:700;cursor:pointer">Next deal →</button>`;
        } else {
          dealRow.innerHTML = `<div style="text-align:center;color:var(--muted);font-size:0.88rem;padding:8px">Waiting for host to start next deal…</div>`;
        }
        dealRow.innerHTML += `<button id="oLeaveBtn2" style="padding:11px;background:rgba(255,255,255,0.06);color:var(--muted);border:1px solid rgba(255,255,255,0.1);border-radius:12px;font:inherit;font-size:0.85rem;font-weight:700;cursor:pointer">👋 Leave game</button>`;
        document.body.appendChild(dealRow);
        const nextDealBtn = dealRow.querySelector('#oNextDealBtn');
        if(nextDealBtn) nextDealBtn.addEventListener('click', ()=>{
          socket.emit('next_deal'); nextDealBtn.disabled=true; nextDealBtn.textContent='Dealing…';
        });
        const leaveBtn2 = dealRow.querySelector('#oLeaveBtn2');
        if(leaveBtn2) leaveBtn2.addEventListener('click', ()=>{
          const er = document.getElementById('oEndRow'); if(er) er.remove();
          intentionallyLeave();
        });
        function _onYourCards2(){
          const er = document.getElementById('oEndRow'); if(er) er.remove();
        }
        socket.off('your_cards', _onYourCards2);
        socket.once('your_cards', _onYourCards2);
      }
    }
    const knockers=allHands.filter(ph=>ph.fourOfAKindValue&&ph.bonusApplied);
    if(knockers.length>0){await showKnockingAnimation(knockers.map(k=>k.name));}
    showRound(0);
  }

  // ── Init ──
  function takeCelebrationSelfie(){
    const overlay = document.createElement('div');
    overlay.id = 'selfieOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:200;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px';
    overlay.innerHTML = `
      <div style="font-family:'Bebas Neue',sans-serif;font-size:1.8rem;color:var(--gold);letter-spacing:0.06em">📸 Celebrate!</div>
      <div style="position:relative;width:min(320px,90vw);border-radius:18px;overflow:hidden;border:3px solid var(--gold)">
        <video id="selfieVideo" autoplay playsinline muted style="width:100%;display:block;transform:scaleX(-1)"></video>
        <canvas id="selfieCanvas" style="display:none"></canvas>
        <div id="selfieCountdown" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Bebas Neue',sans-serif;font-size:6rem;color:#fff;text-shadow:0 0 30px rgba(0,0,0,0.8);pointer-events:none;opacity:0"></div>
      </div>
      <div style="font-size:0.82rem;color:rgba(255,255,255,0.5)">Get ready…</div>`;
    document.body.appendChild(overlay);

    let stream = null;
    let countdownTimer = null;

    function stopCamera(){ 
      if(countdownTimer) clearInterval(countdownTimer);
      if(stream) stream.getTracks().forEach(t=>t.stop()); 
    }

    function snapPhoto(){
      const video = document.getElementById('selfieVideo');
      const canvas = document.getElementById('selfieCanvas');
      // Flash effect
      const flashEl = document.createElement('div');
      flashEl.style.cssText = 'position:fixed;inset:0;z-index:201;background:#fff;opacity:0.9;pointer-events:none';
      document.body.appendChild(flashEl);
      setTimeout(()=>flashEl.remove(), 150);
      // Capture at reduced resolution
      canvas.width = 320; 
      canvas.height = Math.round(320 * (video.videoHeight||320) / (video.videoWidth||320));
      const ctx = canvas.getContext('2d');
      ctx.save(); ctx.scale(-1,1); ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height); ctx.restore();
      const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
      stopCamera(); 
      overlay.remove();
      // Remove selfie button and show play again / leave buttons
      const selfieBtn = document.getElementById('selfieBtn');
      if(selfieBtn) selfieBtn.closest('div[style*="flex-direction:column"]')
        ? (() => { selfieBtn.style.display='none'; })() : null;
      // Send to all players and show on own screen
      if(socket) socket.emit('celebrate_selfie', { name: G.myName, image: dataUrl });
      showSelfieFlash(G.myName, dataUrl, true);
    }

    // Request front camera first, fall back to any camera (for desktops)
    const cameraRequest = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .catch(() => navigator.mediaDevices.getUserMedia({ video: true, audio: false }));
    cameraRequest
      .then(s => {
        stream = s;
        document.getElementById('selfieVideo').srcObject = s;
        // Wait a moment for camera to stabilise, then countdown
        setTimeout(()=>{
          const cdEl = document.getElementById('selfieCountdown');
          let count = 3;
          if(cdEl){ cdEl.textContent = count; cdEl.style.opacity = '1'; }
          countdownTimer = setInterval(()=>{
            count--;
            if(count > 0){
              if(cdEl) cdEl.textContent = count;
              playTone('tap');
            } else {
              clearInterval(countdownTimer);
              if(cdEl){ cdEl.textContent = '😄'; }
              setTimeout(()=>{ if(document.getElementById('selfieOverlay')) snapPhoto(); }, 300);
            }
          }, 1000);
        }, 800); // 800ms for camera to warm up
      })
      .catch(() => {
        overlay.remove();
        toast('Camera not available');
      });
  }

  function showSelfieFlash(name, dataUrl, isSelf){
    const flash = document.createElement('div');
    flash.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;animation:selfieFlashIn 0.3s ease both';
    flash.innerHTML = `
      <div style="font-family:'Bebas Neue',sans-serif;font-size:1.4rem;color:var(--gold);letter-spacing:0.08em">${isSelf ? '🏆 You won!' : `🏆 ${name} wins!`}</div>
      <img src="${dataUrl}" style="width:min(300px,85vw);border-radius:18px;border:3px solid var(--gold);box-shadow:0 0 40px rgba(245,200,66,0.4)"/>
      <div style="font-size:0.85rem;color:var(--muted)">Disappearing in 5 seconds…</div>`;
    document.body.appendChild(flash);
    // Dismiss after 5 seconds
    setTimeout(()=>{
      flash.style.animation='selfieFlashOut 0.4s ease both';
      setTimeout(()=>flash.remove(), 400);
    }, 5000);
    // Tap to dismiss early
    flash.addEventListener('click', ()=>{
      flash.style.animation='selfieFlashOut 0.3s ease both';
      setTimeout(()=>flash.remove(), 300);
    });
  }

  function calculatePayouts(scores, winnerId){
    // scores = [{id, name, score}, ...]
    // Each loser pays 10p per point short of 11
    // Any player on 0 pays double (£2.20 = 22 * 10p)
    const TARGET = 11;
    const STAKE = 0.10;
    const winner = scores.find(s => s.id === winnerId);
    if(!winner) return {};
    const payouts = {}; // name -> amount owed TO winner this game (positive = owes winner)
    scores.forEach(s => {
      if(s.id === winnerId){ payouts[s.name] = 0; return; }
      const shortfall = TARGET - s.score;
      const amount = s.score === 0 ? TARGET * STAKE * 2 : shortfall * STAKE;
      payouts[s.name] = Math.round(amount * 100) / 100;
    });
    return { winner: winner.name, payouts };
  }

  function updateLedger(winnerName, payouts){
    // payouts = { playerName: amountOwedToWinner }
    // ledger[A][B] = amount A owes B (net, can go negative = B owes A)
    if(!G.ledger) G.ledger = {};
    Object.entries(payouts).forEach(([loser, amount]) => {
      if(loser === winnerName) return;
      if(!G.ledger[loser]) G.ledger[loser] = {};
      if(!G.ledger[loser][winnerName]) G.ledger[loser][winnerName] = 0;
      G.ledger[loser][winnerName] = Math.round((G.ledger[loser][winnerName] + amount) * 100) / 100;
    });
    // Sync updated ledger to server so rejoining players get it
    if(socket) socket.emit('update_ledger', { ledger: G.ledger });
  }

  function formatMoney(amount){
    const abs = Math.abs(amount);
    return abs >= 1 ? `£${abs.toFixed(2)}` : `${Math.round(abs * 100)}p`;
  }

  function renderReadyList(readyMap){
    const listEl = document.getElementById('oReadyList');
    if(!listEl) return;
    const _allPlayers = (G.players && G.players.length > 0) ? G.players : (G.lastRoomPlayers || []);
    const humanPlayers = _allPlayers.filter(p => !p.isCpu);
    listEl.innerHTML = humanPlayers.map(p => {
      const state = readyMap[p.name];
      const dot = state === true
        ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--accent);flex-shrink:0"></span>'
        : '<span style="width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,0.15);flex-shrink:0"></span>';
      const label = state === true ? '<span style="font-size:0.72rem;color:var(--accent);font-weight:700">Ready!</span>'
                  : '<span style="font-size:0.72rem;color:var(--muted)">Deciding…</span>';
      const isMe = p.name === G.myName ? ' (you)' : '';
      // Money ledger info for this player
      let moneyHtml = '';
      if(G.lastGamePayouts && G.lastGamePayouts.payouts){
        const lp = G.lastGamePayouts;
        const isWinner = p.name === lp.winner;
        const payout = lp.payouts[p.name];
        if(isWinner){
          // Show total owed to winner this game
          const totalOwed = Object.values(lp.payouts).reduce((a,b)=>a+b,0);
          if(totalOwed > 0) moneyHtml = `<span style="font-size:0.68rem;color:var(--gold);font-weight:700">+${formatMoney(totalOwed)}</span>`;
        } else if(payout !== undefined){
          moneyHtml = `<span style="font-size:0.68rem;color:var(--danger);font-weight:700">-${formatMoney(payout)}</span>`;
        }
      }
      // Running ledger — per-person breakdown of who this player owes / is owed by
      let runningHtml = '';
      if(G.ledger && G.moneyGame){
        const lines = [];
        // Debts this player owes to others: G.ledger[p.name][creditor]
        if(G.ledger[p.name]){
          Object.entries(G.ledger[p.name]).forEach(([creditor, amount]) => {
            const net = Math.round(amount * 100) / 100;
            if(net > 0.005) lines.push(`<span style="color:rgba(248,113,113,0.85)">owes ${creditor} ${formatMoney(net)}</span>`);
            else if(net < -0.005) lines.push(`<span style="color:rgba(74,222,128,0.85)">${creditor} owes them ${formatMoney(-net)}</span>`);
          });
        }
        // Debts others owe to this player: G.ledger[debtor][p.name]
        Object.entries(G.ledger).forEach(([debtor, creditors]) => {
          if(debtor === p.name) return; // already handled above
          if(creditors[p.name]){
            const net = Math.round(creditors[p.name] * 100) / 100;
            if(net > 0.005) lines.push(`<span style="color:rgba(74,222,128,0.85)">${debtor} owes them ${formatMoney(net)}</span>`);
            else if(net < -0.005) lines.push(`<span style="color:rgba(248,113,113,0.85)">owes ${debtor} ${formatMoney(-net)}</span>`);
          }
        });
        if(lines.length > 0){
          runningHtml = lines.join(' · ');
        }
      }
      return `<div style="display:flex;align-items:center;gap:8px;padding:5px 0">
        ${dot}
        <div style="flex:1;min-width:0">
          <div style="font-size:0.88rem;font-weight:700;color:var(--text)">${p.name}${isMe}</div>
          ${runningHtml ? `<div style="font-size:0.6rem;color:var(--muted)">${runningHtml}</div>` : ''}
        </div>
        ${moneyHtml}
        ${label}
      </div>`;
    }).join('');
    // Show host start button only if at least 2 players are ready
    const readyCount = Object.values(readyMap).filter(v=>v===true).length;
    const startBtn = document.getElementById('oStartNextBtn');
    if(startBtn){
      startBtn.style.display = readyCount >= 2 ? '' : 'none';
      startBtn.textContent = `Start game (${readyCount} ready) →`;
    }
  }

  function showSixPairsPrompt(pairCount, dealNumber, dealCards){
    const c=document.getElementById('onlineContainer');
    if(!c)return;
    // Show over the current screen
    const overlay=document.createElement('div');
    overlay.id='onlineSixPairsOverlay';
    overlay.style.cssText='position:fixed;inset:0;z-index:50;background:rgba(8,16,10,0.95);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px';
    // Sort cards: pairs together, then by value
    const VALUE_ORDER=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
    const sorted=(dealCards||[]).slice().sort((a,b)=>{
      const ca=dealCards.filter(x=>x.value===a.value).length;
      const cb=dealCards.filter(x=>x.value===b.value).length;
      if(cb!==ca)return cb-ca; // pairs first
      return VALUE_ORDER.indexOf(b.value)-VALUE_ORDER.indexOf(a.value);
    });
    const suitSymbol={H:'♥',D:'♦',C:'♣',S:'♠'};
    const cardPips=sorted.map(c=>{
      const isRed=c.colour==='red';
      const isPair=sorted.filter(x=>x.value===c.value).length>=2;
      return `<div style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:34px;height:48px;background:white;border-radius:6px;border:${isPair?'2px solid var(--gold)':'1.5px solid rgba(0,0,0,0.12)'};font-size:0.7rem;font-weight:900;color:${isRed?'#c81e1e':'#111'};gap:1px;flex-shrink:0">`
        +`<span style="line-height:1">${c.value}</span>`
        +`${suitSVG(suitSymbol[c.suit]||c.symbol,'mini-suit')}`
        +`</div>`;
    }).join('');
    overlay.innerHTML=`
      <div style="background:linear-gradient(160deg,#1e3a28,#0e1a12);border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:24px;width:min(380px,100%);text-align:center">
        <div style="font-size:2rem;margin-bottom:8px">🃏</div>
        <div style="font-family:'Bebas Neue',sans-serif;font-size:1.6rem;color:var(--gold);letter-spacing:0.06em">6 Pairs Dealt!</div>
        <div style="font-size:0.88rem;color:var(--muted);margin-top:6px;line-height:1.5">You have <strong style="color:var(--text)">${pairCount} pairs</strong> in deal ${dealNumber}. Pairs are highlighted in gold.</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:14px 0;padding:12px;background:rgba(0,0,0,0.25);border-radius:12px">${cardPips}</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px">
          <button id="spRedealBtn" style="padding:13px;background:var(--gold);color:#0e1a12;border:0;border-radius:12px;font:inherit;font-size:0.95rem;font-weight:700;cursor:pointer">Re-deal for everyone</button>
          <button id="spContinueBtn" style="padding:13px;background:rgba(255,255,255,0.07);color:var(--text);border:1px solid rgba(255,255,255,0.1);border-radius:12px;font:inherit;font-size:0.95rem;font-weight:700;cursor:pointer">Continue with these cards</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    document.getElementById('spRedealBtn').addEventListener('click',()=>{
      overlay.remove();
      socket.emit('six_pairs_response',{redeal:true});
    });
    document.getElementById('spContinueBtn').addEventListener('click',()=>{
      overlay.remove();
      socket.emit('six_pairs_response',{redeal:false});
    });
  }

  function attemptRejoin(){
    if(!G.roomCode||!G.myName)return;
    if(!socket||!socket.connected){
      // Reconnect socket first, then rejoin
      connect(()=>socket.emit('rejoin_room',{code:G.roomCode,name:G.myName}));
    } else {
      socket.emit('rejoin_room',{code:G.roomCode,name:G.myName});
    }
  }

  function showRejoinPrompt(){
    // Show a rejoin UI in the container
    const c=document.getElementById('onlineContainer');
    if(!c)return;
    c.innerHTML=`
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;padding:24px 20px;gap:12px">
        <div style="font-size:2.5rem">📡</div>
        <div style="font-family:'Bebas Neue',sans-serif;font-size:1.8rem;color:var(--gold);letter-spacing:0.06em">Disconnected</div>
        <div style="font-size:0.85rem;color:var(--muted);text-align:center">You were disconnected from room <span style="color:var(--gold);font-family:'Bebas Neue',sans-serif;letter-spacing:0.2em;font-size:1.1rem">${G.roomCode}</span></div>
        <div style="font-size:0.82rem;color:var(--muted);text-align:center">Your game slot is still reserved. Tap below to rejoin.</div>
        <button id="rejoinBtn" style="width:100%;max-width:280px;padding:14px;background:var(--gold);color:#0e1a12;border:0;border-radius:12px;font:inherit;font-size:1rem;font-weight:700;cursor:pointer;margin-top:8px">Rejoin game</button>
        <button id="rejoinLeaveBtn" style="width:100%;max-width:280px;padding:11px;background:transparent;color:var(--muted);border:1px solid rgba(255,255,255,0.1);border-radius:12px;font:inherit;font-size:0.88rem;font-weight:700;cursor:pointer">Leave game</button>
      </div>`;
    document.getElementById('rejoinBtn').addEventListener('click',()=>attemptRejoin());
    document.getElementById('rejoinLeaveBtn').addEventListener('click',()=>{ intentionallyLeave(); });
    // Make sure online screen is showing
    showScreen('onlineScreen');
  }
  function autoRejoin(code, name) {
    G.roomCode = code;
    G.myName = name;
    // Show the rejoin screen with a clear message
    const c = document.getElementById('onlineContainer');
    if (!c) return;
    c.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;padding:24px 20px;gap:12px">
        <div style="font-size:2.5rem">🔄</div>
        <div style="font-family:'Bebas Neue',sans-serif;font-size:1.8rem;color:var(--gold);letter-spacing:0.06em">Reconnecting…</div>
        <div style="font-size:0.85rem;color:var(--muted);text-align:center">Rejoining room <span style="color:var(--gold);font-family:'Bebas Neue',sans-serif;letter-spacing:0.2em;font-size:1.1rem">${code}</span> as <strong style="color:var(--text)">${name}</strong></div>
        <button id="autoRejoinBtn" style="width:100%;max-width:280px;padding:14px;background:var(--gold);color:#0e1a12;border:0;border-radius:12px;font:inherit;font-size:1rem;font-weight:700;cursor:pointer;margin-top:8px">Rejoin game</button>
        <button id="autoRejoinCancelBtn" style="width:100%;max-width:280px;padding:11px;background:transparent;color:var(--muted);border:1px solid rgba(255,255,255,0.1);border-radius:12px;font:inherit;font-size:0.88rem;font-weight:700;cursor:pointer">Start fresh</button>
      </div>`;
    document.getElementById('autoRejoinBtn').addEventListener('click', () => {
      connect(() => socket.emit('rejoin_room', { code, name }));
    });
    document.getElementById('autoRejoinCancelBtn').addEventListener('click', () => {
      try { sessionStorage.removeItem('crash_room'); sessionStorage.removeItem('crash_name'); } catch(e) {}
      G.roomCode = null; G.myName = '';
      showPanel('home');
    });
  }

  function init(){
    // Button wiring is handled dynamically in showPanel() since content is rendered on demand
  }

  return { init, showPanel, selectHand, tapSwap, removeCard, autoRejoin };
})();

window.ONLINE = ONLINE;

// ══════════════════════════════════════
// LIVE SCOREBOARD MODULE
// ══════════════════════════════════════
const LIVE_SB = (() => {
  const SB_SERVER = location.origin;
  let socket = null;
  const S = {
    code: null, myName: '', isScorer: false,
    room: null, view: 'hidden' // hidden | setup | join | live
  };

  function panel() { return document.getElementById('sbLivePanel'); }
  function scoreContent() { return document.getElementById('scoreContent'); }

  function showView(v) {
    S.view = v;
    const p = panel(); const sc = scoreContent();
    if (!p || !sc) return;
    if (v === 'hidden') {
      p.classList.add('sb-hidden'); sc.classList.remove('sb-hidden');
      // Also show the mode picker again
      const picker = document.getElementById('sbModePicker');
      if (picker) picker.classList.remove('sb-hidden');
      return;
    }
    sc.classList.add('sb-hidden');
    p.classList.remove('sb-hidden');
    p.style.display = 'flex';
    if (v === 'setup')   renderSetup();
    if (v === 'join')    renderJoin();
    if (v === 'live')    renderLive();
  }

  // ── SETUP / LOBBY (single screen: shows code, players joining, manual add) ──
  let scorerName = '';

  function renderSetup() {
    const p = panel(); if (!p) return;

    // If no session yet, create one immediately when this view opens
    if (!S.code) {
      // Get scorer name from local scoreboard P1 input if available
      const nameInputs = document.querySelectorAll('.sb-name-input');
      scorerName = nameInputs.length ? (nameInputs[0].value.trim() || 'Player 1') : 'Player 1';
      S.myName = scorerName;
      connectSB(() => socket.emit('sb_create', {
        name: scorerName,
        players: [{ id:1, name: scorerName, score:0, active:true }]
      }));
      // Show loading state while connecting
      p.innerHTML = `
        <div class="lsb-header">
          <div class="lsb-title">Live Scoreboard</div>
          <button class="lsb-back" id="lsbBackSetup">✕</button>
        </div>
        <div class="lsb-setup" style="align-items:center;justify-content:center;flex:1">
          <div style="color:var(--muted);font-size:0.9rem">Creating session…</div>
        </div>`;
      document.getElementById('lsbBackSetup').addEventListener('click', () => { S.code=null; S.room=null; showView('hidden'); });
      return;
    }

    // Session exists — show lobby
    renderLobbyWaiting();
  }

  function renderLobbyWaiting() {
    const p = panel(); if (!p) return;
    const room = S.room;
    const players = room ? room.players.filter(pl => pl.active) : [{ id:1, name: scorerName, score:0, active:true }];
    const members = room ? room.members : [];
    const canAdd = players.length < 4;

    const playerRows = players.map((pl, i) => {
      const isMe = pl.id === 1 && S.isScorer; // host is always player 1 slot
      const joined = members.find(m => m.name === pl.name && m.connected);
      const borderCol = joined || isMe ? 'rgba(74,222,128,0.35)' : 'rgba(255,255,255,0.1)';
      const statusDot = joined || isMe
        ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--accent);flex-shrink:0"></span>'
        : '<span style="width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,0.2);flex-shrink:0"></span>';
      const statusText = isMe
        ? '<span style="font-size:0.7rem;color:var(--gold);font-weight:700">You (scorer)</span>'
        : joined
          ? '<span style="font-size:0.7rem;color:var(--accent);font-weight:700">Connected ✓</span>'
          : '<span style="font-size:0.7rem;color:var(--muted)">Waiting…</span>';
      // Host (P1) gets an editable name input; others are read-only
      const nameEl = isMe
        ? `<input id="lsbHostNameInput" style="flex:1;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,0.2);color:var(--text);font:inherit;font-weight:700;font-size:0.9rem;padding:2px 0;outline:none" value="${pl.name}" maxlength="14" placeholder="Your name"/>`
        : `<div style="flex:1;font-weight:700;font-size:0.9rem;color:var(--text)">${pl.name}</div>`;
      return `
        <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--panel);border:1px solid ${borderCol};border-radius:11px;transition:border-color 0.3s" data-pid="${pl.id}">
          ${statusDot}
          ${nameEl}
          ${statusText}
        </div>`;
    }).join('');

    p.innerHTML = `
      <div class="lsb-header">
        <div class="lsb-title">Live Scoreboard</div>
        <button class="lsb-back" id="lsbBackWaiting">✕ Cancel</button>
      </div>
      <div class="lsb-setup">
        <div style="text-align:center;margin-bottom:6px">
          <div style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px">Share this code</div>
          <div style="font-family:'Bebas Neue',sans-serif;font-size:clamp(2.4rem,12vw,3.5rem);color:var(--gold);letter-spacing:0.35em;padding:12px 16px;background:rgba(245,200,66,0.08);border:1px solid rgba(245,200,66,0.3);border-radius:14px">${S.code||'…'}</div>
        </div>
        <div>
          <div class="lsb-section-label">Players (${players.length}/4)</div>
          <div style="display:flex;flex-direction:column;gap:6px" id="lsbWaitingPlayers">
            ${playerRows}
          </div>
          ${canAdd ? `<button class="lsb-add-player-btn" id="lsbAddManualBtn">+ Add player manually</button>` : ''}
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:4px">
          <button class="lsb-create-btn" id="lsbStartScoringBtn">Start scoring →</button>
          <span style="color:var(--muted);font-size:0.8rem">or</span>
          <button class="lsb-join-link" id="lsbGoJoin">Join existing</button>
        </div>
      </div>`;

    document.getElementById('lsbBackWaiting').addEventListener('click', () => {
      S.code = null; S.room = null; S.isScorer = false;
      showView('hidden');
    });

    document.getElementById('lsbStartScoringBtn').addEventListener('click', () => showView('live'));
    document.getElementById('lsbGoJoin').addEventListener('click', () => showView('join'));
    // Wire host name input
    const hostInput = document.getElementById('lsbHostNameInput');
    if (hostInput) {
      hostInput.addEventListener('change', () => {
        const newName = hostInput.value.trim();
        if (!newName || !socket) return;
        S.myName = newName;
        scorerName = newName;
        socket.emit('sb_name_change', { playerId: 1, name: newName });
      });
    }

    const addBtn = document.getElementById('lsbAddManualBtn');
    if (addBtn) addBtn.addEventListener('click', () => {
      const nextNum = players.length + 1;
      const name = `Player ${nextNum}`;
      if (socket && S.code) socket.emit('sb_add_player', { name });
    });
  }

  // ── JOIN ──
  function renderJoin() {
    const p = panel(); if (!p) return;
    p.innerHTML = `
      <div class="lsb-header">
        <div class="lsb-title">Join Session</div>
        <button class="lsb-back" id="lsbBackJoin">← Back</button>
      </div>
      <div class="lsb-join">
        <div class="lsb-join-title">Join Live Scoreboard</div>
        <div style="font-size:0.82rem;color:var(--muted);text-align:center">Enter the 4-letter code from the scorer's screen</div>
        <div style="width:100%;max-width:300px;margin-top:8px">
          <div class="lsb-section-label">Your name</div>
          <input class="lsb-field" id="lsbJoinName" placeholder="Enter your name" maxlength="14" value="${S.myName||''}"/>
          <div class="lsb-section-label" style="margin-top:10px">Session code</div>
          <input class="lsb-field" id="lsbJoinCode" placeholder="CODE" maxlength="4"
            style="font-family:'Bebas Neue',sans-serif;font-size:clamp(1.6rem,7vw,2.2rem);letter-spacing:0.3em;text-align:center;text-transform:uppercase"/>
          <div id="lsbJoinError" style="color:var(--danger);font-size:0.82rem;text-align:center;margin-top:6px;min-height:18px"></div>
          <button class="lsb-btn gold" id="lsbJoinBtn" style="margin-top:12px">Join</button>
        </div>
      </div>`;
    document.getElementById('lsbBackJoin').addEventListener('click', () => showView('setup'));
    document.getElementById('lsbJoinCode').addEventListener('input', e => e.target.value = e.target.value.toUpperCase());
    document.getElementById('lsbJoinBtn').addEventListener('click', () => {
      const name = document.getElementById('lsbJoinName').value.trim();
      const code = document.getElementById('lsbJoinCode').value.trim().toUpperCase();
      if (!name) { toast('Enter your name'); return; }
      if (code.length !== 4) { toast('Enter a 4-letter code'); return; }
      S.myName = name;
      connectSB(() => socket.emit('sb_join', { code, name }));
    });
  }

  // ── LIVE VIEW ──
  function renderLive() {
    const p = panel(); if (!p) return;
    const room = S.room; if (!room) return;
    const isScorer = S.isScorer;
    const activePlayers = room.players.filter(pl => pl.active);
    const lead = Math.max(...activePlayers.map(pl => pl.score));
    const scorerMember = room.members.find(m => m.id === room.scorerId);
    const scorerName = scorerMember ? scorerMember.name : '?';

    const playerRows = activePlayers.map((pl, i) => {
      const isWinner = pl.id === room.winnerId;
      const isLead = !room.winnerId && pl.score === lead && lead > 0;
      const isDealer = pl.id === room.dealerStartId;
      const cls = isWinner ? 'lsb-player lsb-winner' : isLead ? 'lsb-player lsb-lead' : 'lsb-player';
      const badges = [
        isDealer ? '<span class="lsb-badge dealer">Dealer</span>' : '',
        isWinner ? '<span class="lsb-badge winner">🏆 Winner</span>' : ''
      ].filter(Boolean).join('');
      const nameHTML = isScorer
        ? `<input class="lsb-name-input" value="${pl.name}" maxlength="14" data-pid="${pl.id}"/>`
        : `<div class="lsb-name">${pl.name}</div>`;
      const minusBtn = isScorer && !isWinner
        ? `<button class="lsb-step" data-action="minus" data-pid="${pl.id}">−</button>` : `<button class="lsb-step hidden">−</button>`;
      const plusBtn = isScorer && !isWinner
        ? `<button class="lsb-step" data-action="plus" data-pid="${pl.id}">+</button>` : `<button class="lsb-step hidden">+</button>`;
      return `<div class="${cls}" data-pid="${pl.id}">
        <div class="lsb-name-wrap">${nameHTML}${badges?`<div style="margin-top:3px">${badges}</div>`:''}</div>
        <div class="lsb-score-wrap">
          ${minusBtn}
          <div class="lsb-score">${pl.score}</div>
          ${plusBtn}
        </div>
      </div>`;
    }).join('');

    // Connected members chips
    const memberChips = room.members.map(m => {
      const isMe = m.name === S.myName;
      const isSc = m.id === room.scorerId;
      let cls = 'lsb-member-chip';
      if (isSc) cls += ' scorer';
      if (!m.connected) cls += ' offline';
      return `<div class="${cls}">${isSc?'✏️ ':''}${m.name}${isMe?' (you)':''}${!m.connected?' ·offline':''}</div>`;
    }).join('');

    // Action buttons for scorer
    const connectedOthers = room.members.filter(m => m.connected && m.id !== room.scorerId);
    const passOptions = connectedOthers.map(m => `<option value="${m.name}">${m.name}</option>`).join('');
    const scorerActions = isScorer ? `
      <div class="lsb-action-row">
        <button class="lsb-btn gold" id="lsbNewGameBtn">New game</button>
        ${connectedOthers.length ? `<button class="lsb-btn" id="lsbPassBtn">Pass scorer ▾</button>` : ''}
      </div>` : '';

    // Claim scorer button if current user won
    const myPlayer = activePlayers.find(pl => pl.name === S.myName);
    const canClaim = !isScorer && room.winnerId && myPlayer && myPlayer.id === room.winnerId;
    const claimBtn = canClaim ? `<button class="lsb-btn gold" id="lsbClaimBtn">✏️ Take over as scorer</button>` : '';

    p.innerHTML = `
      <div class="lsb-header">
        <div>
          <div class="lsb-title">Live Scoreboard</div>
          <div class="lsb-code">${room.code}</div>
        </div>
        <button class="lsb-back" id="lsbBackLive">← Leave</button>
      </div>
      <div class="lsb-body">${playerRows}</div>
      <div class="lsb-members">${memberChips}</div>
      ${isScorer ? '<div class="lsb-scorer-badge">✏️ You are the scorer</div>' : `<div class="lsb-scorer-badge" style="color:var(--muted)">${scorerName} is scoring</div>`}
      <div class="lsb-footer">
        ${claimBtn}
        ${scorerActions}
        <button class="lsb-btn" id="lsbShareCodeBtn">Share code: ${room.code}</button>
      </div>`;

    // Wire score buttons
    p.querySelectorAll('.lsb-step:not(.hidden)').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = parseInt(btn.dataset.pid);
        const delta = btn.dataset.action === 'plus' ? 1 : -1;
        socket.emit('sb_score_change', { playerId: pid, delta });
      });
    });

    // Wire name inputs (scorer only)
    if (isScorer) {
      p.querySelectorAll('.lsb-name-input').forEach(inp => {
        inp.addEventListener('change', () => {
          socket.emit('sb_name_change', { playerId: parseInt(inp.dataset.pid), name: inp.value.trim() || inp.defaultValue });
        });
      });
    }

    // New game
    const ngBtn = document.getElementById('lsbNewGameBtn');
    if (ngBtn) ngBtn.addEventListener('click', () => {
      const winnerPl = activePlayers.find(pl => pl.id === room.winnerId);
      const dealerId = winnerPl ? winnerPl.id : activePlayers[0].id;
      socket.emit('sb_new_game', { dealerStartId: dealerId });
    });

    // Pass scorer
    const passBtn = document.getElementById('lsbPassBtn');
    if (passBtn) passBtn.addEventListener('click', () => {
      if (connectedOthers.length === 1) {
        socket.emit('sb_pass_scorer', { toName: connectedOthers[0].name });
      } else {
        const names = connectedOthers.map(m => m.name);
        const choice = names[0];
        if (choice) socket.emit('sb_pass_scorer', { toName: choice });
      }
    });

    // Claim scorer
    const claimBtnEl = document.getElementById('lsbClaimBtn');
    if (claimBtnEl) claimBtnEl.addEventListener('click', () => socket.emit('sb_claim_scorer'));

    // Share code
    document.getElementById('lsbShareCodeBtn').addEventListener('click', () => {
      if (navigator.share) {
        navigator.share({ title: 'Join my Crash scoreboard', text: `Join my live Crash scoreboard — code: ${room.code}` });
      } else {
        navigator.clipboard.writeText(room.code).then(() => toast('Code copied: ' + room.code));
      }
    });

    // Leave
    document.getElementById('lsbBackLive').addEventListener('click', () => {
      if (socket) socket.emit('sb_leave');
      S.code = null; S.room = null; S.isScorer = false;
      showView('hidden');
      // Return to mode picker
      const picker = document.getElementById('sbModePicker');
      if (picker) picker.style.display = 'flex';
    });
  }

  // ── Socket ──
  function connectSB(cb) {
    if (socket && socket.connected) { cb(); return; }
    if (!window.io) {
      const s = document.createElement('script');
      s.src = 'https://cdn.socket.io/4.6.1/socket.io.min.js';
      s.onload = () => _connectSB(cb);
      document.head.appendChild(s);
    } else { _connectSB(cb); }
  }

  function _connectSB(cb) {
    socket = window.io(SB_SERVER, { transports: ['websocket','polling'] });
    socket.on('connect', () => { if (cb) { cb(); cb = null; } });
    socket.on('sb_created', ({ code }) => {
      S.code = code; S.isScorer = true;
      toast('Session created — code: ' + code);
    });
    socket.on('sb_joined', ({ code, isScorer }) => {
      S.code = code; S.isScorer = isScorer;
    });
    socket.on('sb_update', room => {
      S.room = room;
      S.isScorer = room.scorerId === socket.id;
      if (S.view === 'live') renderLive();
      else if (S.view === 'setup') { S.code = room.code; renderLobbyWaiting(); }
      else showView('live');
    });
    socket.on('sb_scorer_changed', ({ newScorerName, auto }) => {
      toast((auto ? '📡 ' : '✏️ ') + newScorerName + ' is now the scorer');
    });
    socket.on('sb_member_joined', ({ name }) => {
      playTone('handcomplete');
      toast(name + ' joined the scoreboard');
    });
    socket.on('sb_error', ({ msg }) => toast(msg));
    socket.on('disconnect', () => toast('Scoreboard disconnected'));
  }

  // ── Init ──
  function init() {
    // Wired via event delegation in global click handler (more reliable with BS)
  }

  return { init, showView };
})();

window.LIVE_SB = LIVE_SB;

// Run as soon as possible — covers both deferred and non-deferred script loading
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp);
} else {
  // DOM already ready (script loaded with defer, or placed at end of body)
  bootApp();
}

// ── PWA Install Button ──────────────────────────────────────────────────────
(function(){
  // If already running as installed PWA, never show the button
  const isStandalone = window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  if (isStandalone) return;

  const btn = document.getElementById('installBtn');
  if (!btn) return;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let deferredPrompt = null;

  // Android/Chrome: capture the install prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btn.classList.remove('hidden');
  });

  btn.addEventListener('click', () => {
    if (deferredPrompt) {
      // Android: trigger native install dialog
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(() => {
        deferredPrompt = null;
        btn.classList.add('hidden');
      });
    } else if (isIOS) {
      // iOS: toggle a single instructions tooltip
      const existing = btn.parentElement.querySelector('.install-tip');
      if (existing) { existing.remove(); return; }
      const tip = document.createElement('div');
      tip.className = 'install-tip';
      tip.innerHTML = `Tap the <strong>Share</strong> button <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px" aria-label="Share"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg> then choose <strong>"Add to Home Screen"</strong>`;
      tip.addEventListener('click', () => tip.remove());
      btn.insertAdjacentElement('afterend', tip);
      setTimeout(() => tip.remove(), 6000);
    }
  });

  // Show button on iOS (no beforeinstallprompt fires there)
  if (isIOS) btn.classList.remove('hidden');

  // Hide button once installed
  window.addEventListener('appinstalled', () => btn.classList.add('hidden'));
})();

