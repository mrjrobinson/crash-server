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

  function cardLabel(card){return`${dv(card.value)}${card.symbol}`;}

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
          div.innerHTML=`<div class="c-corner">${dv(card.value)}${card.symbol}</div><div class="c-suit">${card.symbol}</div><div class="c-bot">${dv(card.value)}${card.symbol}</div>`;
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
          div.innerHTML=`<div class="c-corner">${dv(card.value)}${card.symbol}</div><div class="c-suit">${card.symbol}</div><div class="c-bot">${dv(card.value)}${card.symbol}</div>`;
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

  function fanCardHTML(card,highlight){return`<div class="fan-card${card.colour==='red'?' red':''}${highlight?' fc-bonus':''}"><div class="fc-top">${dv(card.value)}</div><div class="fc-suit">${card.symbol}</div>${highlight?'<div class="fc-bonus-star">★</div>':''}</div>`;}

  function buildAllHandsHTML(roundResults){
    const statusMap={};roundResults.forEach(r=>{r.played.forEach(p=>{statusMap[`${p.playerId}-${r.round}`]=p.status;});});
    const leadScore=Math.max(...STATE.players.map(p=>p.score));
    const gameOver=STATE.gameOver;
    const scoreBar=`<div class="result-score-bar">${STATE.players.map(p=>{const isLead=gameOver&&p.score===leadScore&&p.score>=11;const isWinner=isLead;const _fps=revealPips[p.id];const _fpHTML=_fps?_pipHTML(_fps):'';return`<div class="rsb-chip${p.isHuman?' rsb-you':''}${isLead?' rsb-lead':''}${isWinner?' rsb-winner':''}"><div class="rsb-name">${p.name}</div><div class="rsb-score">${p.score}</div>${isWinner?'<div class="rsb-crown">🏆</div>':isLead?'<div class="rsb-crown">👑</div>':''}${_fpHTML?`<div class="rpip-row">${_fpHTML}</div>`:''}</div>`;}).join('')}</div>`;
    const handsSection=STATE.players.map(player=>{
      const isYou=player.isHuman;const roundsWon=roundResults.filter(r=>r.winner&&r.winner.playerId===player.id).length;
      return`<div class="player-hands-row"><div class="player-hands-label"><span class="plabel-name">${player.name}</span><span class="plabel-badge${isYou?' you-badge':''}">${player.score} pts</span>${roundsWon>0?`<span class="plabel-badge deal-badge">${roundsWon} won</span>`:''}</div><div class="hands-fan-row">${player.hands.map((hand,idx)=>{const round=idx+1;const ev=evaluateHand(hand);const status=statusMap[`${player.id}-${round}`]||'ignored';let wrapCls='hand-fan-wrap';let typeCls='hand-fan-type';let typeStr='—';if(status==='winner'){wrapCls+=' hfw-win';typeCls+=' hft-win';typeStr=ev?ev.kind:'?';}else if(status==='cancelled'){wrapCls+=' hfw-cancel';typeCls+=' hft-cancel';typeStr=ev?ev.kind:'?';}else if(ev){typeStr=ev.kind;}else{wrapCls+=' hfw-none';typeCls+=' hft-none';}const statusIcon=status==='winner'?'✓':status==='cancelled'?'✕':'';const bonusVal=player.fourOfAKindValue&&player.bonusApplied?player.fourOfAKindValue:null;let bonusMarked=false;const fanCards=hand.length>0?hand.map(c=>{const hl=bonusVal&&!bonusMarked&&c.value===bonusVal&&hand.filter(x=>x.value===bonusVal).length===1;if(hl)bonusMarked=true;return fanCardHTML(c,hl);}).join(''):'<div style="font-size:0.6rem;color:var(--muted);padding-top:16px;text-align:center">—</div>';return`<div class="${wrapCls}"><div class="hand-fan-label">R${round}${statusIcon?` <span class="hf-icon">${statusIcon}</span>`:''}</div><div class="${typeCls}">${typeStr}</div><div class="fan-cards">${fanCards}</div></div>`;}).join('')}</div></div>`;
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
    return`<div class="reveal-scores-bar">${STATE.players.map(p=>`<div class="rscore-chip${p.isHuman?' you':''}${STATE.gameOver&&p.score>=11?' winner-chip':''}${p.id===scoringPlayerId?' scoring':''}" id="rscore_${p.id}">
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
    const cards=showCards&&pData.cards&&pData.cards.length>0
      ?`<div class="fan-cards" style="margin-top:6px">${pData.cards.map(c=>fanCardHTML(c)).join('')}</div>`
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
      'CPU 1': 'data:image/jpeg;base64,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',
      'CPU 2': 'data:image/jpeg;base64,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',
      'CPU 3': 'data:image/jpeg;base64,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',
      'CPU 4': 'data:image/jpeg;base64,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'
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
      grid.innerHTML=r.played.map(p=>buildRevealPlayerCard(p,false,false)).join('');

      // Flip in each player card one by one
      const cards=grid.querySelectorAll('.reveal-player-card');
      for(let i=0;i<cards.length;i++){
        await new Promise(res=>setTimeout(res,180));
        cards[i].classList.add('visible');
        playTone('card');
      }

      // Pause for tension
      await new Promise(res=>setTimeout(res,500));

      // Show hand type text on each card
      // (already shown — now reveal cards)
      const updatedGrid=document.getElementById('revealPlayersGrid');
      if(!updatedGrid)return;
      updatedGrid.innerHTML=r.played.map(p=>buildRevealPlayerCard(p,true,false)).join('');
      // Re-make visible immediately (cards just got re-rendered)
      updatedGrid.querySelectorAll('.reveal-player-card').forEach(c=>{
        c.classList.add('visible');
      });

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
        <div class="win-banner-scores">${STATE.players.map(p=>`<span class="wbs${p.id===gameWinner.id?' wbs-winner':''}">${p.name}: ${p.score}</span>`).join('')}</div>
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
    for(const p of STATE.players){if(hasFourThrees(p.dealCards)){p.score=11;STATE.gameOver=true;renderAll();document.getElementById('endTitle').textContent=`${p.name} wins!`;document.getElementById('endMessage').textContent=`${p.name} was dealt four 3s — instant Crash!`;const _eo=document.getElementById('endOverlay');if(_eo){_eo.classList.remove('hidden');_eo.style.display='';}saveState();STATE.resolvingDeal=false;return;}}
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
    if(humanPairs>=6){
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
          return `<div style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:34px;height:48px;background:white;border-radius:6px;border:${isPair?'2px solid var(--gold)':'1.5px solid rgba(0,0,0,0.12)'};font-size:0.7rem;font-weight:900;color:${isRed?'#c81e1e':'#111'};gap:1px;flex-shrink:0"><span style="line-height:1">${c.value}</span><span style="font-size:1rem;line-height:1">${_ss[c.suit]||c.symbol}</span></div>`;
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
      div.className='card deal-in'+(card.colour==='red'?' red':'');
      div.dataset.cid=card.id;
      div.innerHTML=`<div class="c-corner">${dv(card.value)}${card.symbol}</div><div class="c-suit">${card.symbol}</div><div class="c-bot">${dv(card.value)}${card.symbol}</div>`;
      div.addEventListener('click',()=>GAME.tapCard(card.id));
      grid.appendChild(div);
      playTone('card');
      await new Promise(r=>setTimeout(r,60));
    }

    STATE.resolvingDeal=false;
    document.getElementById('playBtn').disabled=false;
    saveState();
    toast(`Deal ${STATE.currentDeal} dealt — build your hands`);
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
      if(ok){document.getElementById('difficultySelect').value=STATE.difficulty||'normal';document.getElementById('difficultyToolbar').value=STATE.difficulty||'normal';renderAll();toast('Game resumed');}else startNewGame();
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
    const bg=primary?'var(--gold)':'rgba(255,255,255,0.07)';
    const col=primary?'#0e1a12':'var(--text)';
    const border=primary?'none':'1px solid rgba(255,255,255,0.1)';
    return`<button id="${id}" style="display:block;width:100%;padding:12px 16px;margin-top:8px;background:${bg};color:${col};border:${border};border-radius:12px;font-family:inherit;font-size:0.95rem;font-weight:700;cursor:pointer;${extraStyle||''}">${label}</button>`;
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
        <div style="padding:4px 28px calc(16px + env(safe-area-inset-bottom));flex-shrink:0">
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
  async function receivedCards({dealCards,dealNumber,carryPoints,fourOfAKindValue}){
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
      div.className='card deal-in'+(card.colour==='red'?' red':'');
      div.dataset.cid=card.id;div.style.animationDelay=i*55+'ms';
      div.innerHTML=`<div class="c-corner">${dv(card.value)}${card.symbol}</div><div class="c-suit">${card.symbol}</div><div class="c-bot">${dv(card.value)}${card.symbol}</div>`;
      div.addEventListener('click',()=>tapCard(card.id));
      grid.appendChild(div);
      playTone('card');
      await new Promise(r=>setTimeout(r,55));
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
  function cardLabel(card){return`${dv(card.value)}${card.symbol}`;}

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
        else{const div=document.createElement('div');div.className='card deal-in'+(card.colour==='red'?' red':'');div.dataset.cid=card.id;div.innerHTML=`<div class="c-corner">${dv(card.value)}${card.symbol}</div><div class="c-suit">${card.symbol}</div><div class="c-bot">${dv(card.value)}${card.symbol}</div>`;div.addEventListener('click',()=>tapCard(card.id));frag.appendChild(div);}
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
    if(wg)wg.innerHTML=G.players.map(p=>`<div class="wait-chip${p.id===G.myId?' submitted':''}" id="owchip_${p.id}"><div class="wait-chip-name">${p.name}</div><div class="wait-chip-score">${p.score??0} pt${(p.score??0)===1?'':'s'}</div><div class="wait-chip-status">${p.id===G.myId?'Ready ✓':'Waiting…'}</div></div>`).join('');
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
  function fanCardHTML(card,highlight){return`<div class="fan-card${card.colour==='red'?' red':''}${highlight?' fc-bonus':''}"><div class="fc-top">${dv(card.value)}</div><div class="fc-suit">${card.symbol}</div>${highlight?'<div class="fc-bonus-star">★</div>':''}</div>`;}

  function buildPlayerCard(pData,showCards,showResult){
    const ev=evaluateHand(pData.cards||[]);
    const statusCls=showResult?(pData.status==='winner'?'rpc-winner':pData.status==='cancelled'?'rpc-cancelled':pData.status==='ignored'?'rpc-ignored':''):'';
    const badge=showResult?(pData.status==='winner'?'<span class="rpc-name-badge badge-win">Won</span>':pData.status==='cancelled'?'<span class="rpc-name-badge badge-cancel">Tied</span>':''):'';
    const handType=showCards?(ev?ev.kind:'No hand'):'…';
    const htCls=showCards?(ev?'rpc-hand-type':'rpc-hand-type rht-none'):'rpc-hand-type rht-none';
    const _bval=showCards&&pData.fourOfAKindValue&&pData.bonusApplied?pData.fourOfAKindValue:null;
    const cards=showCards&&pData.cards&&pData.cards.length>0?`<div class="fan-cards" style="margin-top:5px">${pData.cards.map(c=>fanCardHTML(c,_bval&&pData.cards.filter(x=>x.value===_bval).length===1&&c.value===_bval)).join('')}</div>`:'';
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
      grid.innerHTML=r.played.map(p=>buildPlayerCard(p,false,false)).join('');
      const cards=grid.querySelectorAll('.reveal-player-card');
      for(let i=0;i<cards.length;i++){await new Promise(res=>setTimeout(res,180));cards[i].classList.add('visible');playTone('card');}
      await new Promise(res=>setTimeout(res,500));
      grid.innerHTML=r.played.map(p=>buildPlayerCard(p,true,false)).join('');
      grid.querySelectorAll('.reveal-player-card').forEach(c=>c.classList.add('visible'));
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
      const winBanner=gameWinner?`<div class="win-banner"><div class="win-banner-name">${gameWinner.name}</div><div class="win-banner-detail">${winningRound?`Won on round ${winningRound}`:'Wins the game'} · Score: ${gameWinner.score}</div><div class="win-banner-scores">${scores.map(s=>`<span class="wbs${s.id===gameWinner.id?' wbs-winner':''}">${s.name}: ${s.score}</span>`).join('')}</div></div>`:'';
      document.getElementById('oRevealTitle').textContent=gameWinner?'🏆 Game Over':'Deal Complete';
      document.getElementById('oRevealSub').textContent=gameWinner?gameMsg:'';
      // Build all hands summary
      const statusMap={};roundResults.forEach(r=>r.played.forEach(p=>{statusMap[`${p.playerId}-${r.round}`]=p.status;}));
      const leadScore=Math.max(0,...scores.map(s=>s.score));
      const scoreBar=`<div class="result-score-bar">${scores.map(s=>{const isLead=!!(gameWinner&&s.id===gameWinner.id);const isWinner=isLead;const _ops=G.revealPips&&G.revealPips[s.id];const _opHTML=_ops?_onlinePipHTML(s.id):'';return`<div class="rsb-chip${s.id===G.myId?' rsb-you':''}${isLead?' rsb-lead':''}${isWinner?' rsb-winner':''}"><div class="rsb-name">${s.name}</div><div class="rsb-score">${s.score}</div>${isWinner?'<div class="rsb-crown">🏆</div>':isLead?'<div class="rsb-crown">👑</div>':''}${_opHTML?`<div class="rpip-row">${_opHTML}</div>`:''}</div>`;}).join('')}</div>`;
      const handsSection=allHands.map(ph=>{const isYou=ph.id===G.myId;const roundsWon=roundResults.filter(r=>r.winner&&r.winner.playerId===ph.id).length;const sc=scores.find(s=>s.id===ph.id);return`<div class="player-hands-row"><div class="player-hands-label"><span class="plabel-name">${ph.name}</span><span class="plabel-badge${isYou?' you-badge':''}">${sc?sc.score:0} pts</span>${roundsWon>0?`<span class="plabel-badge deal-badge">${roundsWon} won</span>`:''}</div><div class="hands-fan-row">${ph.hands.map((hand,idx)=>{const round=idx+1;const ev=evaluateHand(hand);const status=statusMap[`${ph.id}-${round}`]||'ignored';let wrapCls='hand-fan-wrap';let typeCls='hand-fan-type';let typeStr='—';if(status==='winner'){wrapCls+=' hfw-win';typeCls+=' hft-win';typeStr=ev?ev.kind:'?';}else if(status==='cancelled'){wrapCls+=' hfw-cancel';typeCls+=' hft-cancel';typeStr=ev?ev.kind:'?';}else if(ev){typeStr=ev.kind;}else{wrapCls+=' hfw-none';typeCls+=' hft-none';}const bonusVal=ph.fourOfAKindValue&&ph.bonusApplied?ph.fourOfAKindValue:null;let bonusMarked=false;const fanCards=hand.length>0?hand.map(c=>{const hl=bonusVal&&!bonusMarked&&c.value===bonusVal&&hand.filter(x=>x.value===bonusVal).length===1;if(hl)bonusMarked=true;return fanCardHTML(c,hl);}).join(''):'<div style="font-size:0.58rem;color:var(--muted);padding-top:14px;text-align:center">—</div>';const icon=status==='winner'?'✓':status==='cancelled'?'✕':'';return`<div class="${wrapCls}"><div class="hand-fan-label">R${round}${icon?` ${icon}`:''}</div><div class="${typeCls}">${typeStr}</div><div class="fan-cards">${fanCards}</div></div>`;}).join('')}</div></div>`;}).join('');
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
        +`<span style="font-size:1rem;line-height:1">${suitSymbol[c.suit]||c.symbol}</span>`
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
      // iOS: show instructions tooltip
      const tip = document.createElement('div');
      tip.className = 'install-tip';
      tip.innerHTML = `Tap the <strong>Share</strong> button <span style="font-size:1.4em;vertical-align:middle">⎙</span> then choose <strong>"Add to Home Screen"</strong>`;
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

