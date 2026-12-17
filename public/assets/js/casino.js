// Crash v2.1.10
// Lively touches for the casino table theme (casino.css).
// Watches the page for what the game already does — a card placed, a
// score changing, a round won, a game won — and adds chip stacks, card
// flights, chip bursts and a chip-and-confetti shower. No game logic here.
(function () {
  'use strict';
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CHIP_COLOURS = ['#c4162f', '#1f5fbf', '#178a48', '#16161c', '#c98d12', '#6b2bb8'];
  const BIT_COLOURS = ['#f6cb4b', '#fff1b8', '#ec3b52', '#6fe59c', '#ffffff', '#e0a42a'];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];

  // ── Chip and confetti effects ───────────────────────────────
  let layer = null;
  function fxLayer() {
    if (!layer || !layer.isConnected) {
      layer = document.createElement('div');
      layer.className = 'fx-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
    }
    return layer;
  }
  function spawn(cls, vars, colour, size) {
    const el = document.createElement('div');
    el.className = cls;
    let style = `--c:${colour};`;
    if (size) style += `--size:${size}px;`;
    for (const k in vars) style += `--${k}:${vars[k]};`;
    el.style.cssText = style;
    fxLayer().appendChild(el);
    const life = (parseFloat(vars.dur) + parseFloat(vars.delay || 0)) * 1000 + 200;
    setTimeout(() => el.remove(), life);
  }
  // Chips pop up out of a point and fall back down
  function burst(x, y, n) {
    if (reduced) return;
    const h = window.innerHeight;
    for (let i = 0; i < n; i++) {
      const chip = i % 3 !== 2;
      const ang = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const dist = rand(60, 170);
      const xm = x + Math.cos(ang) * dist, ym = y + Math.sin(ang) * dist - rand(20, 70);
      const x1 = xm + rand(-60, 60), y1 = Math.min(h + 40, ym + rand(220, 420));
      spawn(chip ? 'fx-chip' : 'fx-bit', {
        x0: `${x}px`, y0: `${y}px`, xm: `${xm}px`, ym: `${ym}px`, x1: `${x1}px`, y1: `${y1}px`,
        rot: `${rand(-540, 540)}deg`, dur: `${rand(1.0, 1.5).toFixed(2)}s`, delay: `${rand(0, 0.12).toFixed(2)}s`
      }, chip ? pick(CHIP_COLOURS) : pick(BIT_COLOURS), chip ? rand(18, 28) : 0);
    }
  }
  // Chips and confetti rain down over the whole table
  function shower(n) {
    if (reduced) return;
    const w = window.innerWidth, h = window.innerHeight;
    const count = n || Math.round(Math.min(110, 40 + w / 18));
    for (let i = 0; i < count; i++) {
      const chip = i % 2 === 0;
      const x = rand(-20, w + 20);
      const xm = x + rand(-80, 80), x1 = xm + rand(-80, 80);
      spawn(chip ? 'fx-chip' : 'fx-bit', {
        x0: `${x}px`, y0: '-50px', xm: `${xm}px`, ym: `${rand(h * 0.3, h * 0.6)}px`, x1: `${x1}px`, y1: `${h + 60}px`,
        rot: `${rand(-720, 720)}deg`, dur: `${rand(1.8, 2.8).toFixed(2)}s`, delay: `${rand(0, 1.1).toFixed(2)}s`
      }, chip ? pick(CHIP_COLOURS) : pick(BIT_COLOURS), chip ? rand(20, 34) : 0);
    }
  }
  function burstFrom(el, n) {
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    burst(r.left + r.width / 2, r.top + r.height * 0.4, n);
  }

  // ── Score chips: a stack that grows with the score ──────────
  const lastScore = new Map();
  function stackChip(el, isNew) {
    const score = parseInt(el.textContent, 10) || 0;
    const layers = Math.min(5, Math.ceil(score / 2));
    const step = 2.2;
    // Alternate dark and bright chip edges; the colours come from the badge's own CSS
    const shadows = [];
    for (let i = 1; i <= layers; i++) shadows.push(`0 ${(i * step).toFixed(1)}px 0 var(${i % 2 ? '--chip-dark' : '--chip'})`);
    const stack = shadows.length ? shadows.join(',') : '0 2px 0 rgba(0,0,0,0.35)';
    // The board redraws its badges on every tap: only touch styles that changed
    if (el.style.getPropertyValue('--stack') !== stack) {
    el.style.setProperty('--stack', shadows.length ? shadows.join(',') : '0 2px 0 rgba(0,0,0,0.35)');
    el.style.setProperty('--stack-h', `${layers * step}px`);
    // The coin rises as the stack grows, so the badge keeps its height
    el.style.marginTop = `${2 + (5 - layers) * step}px`;
    }
    const chipEl = el.closest('.score-chip, .rscore-chip, .rsb-chip, .wait-chip, .sb-card, .lsb-row, [data-pid], .wbs');
    const nameEl = chipEl && chipEl.querySelector('.chip-name, .rscore-name, .rsb-name, .wait-chip-name, .lsb-name, .wbs-name');
    const inp = chipEl && chipEl.querySelector('.sb-name-input');
    const key = el.className.split(' ')[0] + '|' + (el.id || '') + '|' + (nameEl ? nameEl.textContent : inp ? inp.value : '');
    const prev = lastScore.get(key);
    lastScore.set(key, score);
    if (!reduced && prev !== undefined && prev !== score && !isNew) {
      el.classList.remove('chip-pop'); void el.offsetWidth; el.classList.add('chip-pop');
    } else if (!reduced && prev !== undefined && prev < score && isNew) {
      el.classList.add('chip-pop');
    }
  }
  function refreshChips(root, isNew) {
    (root.querySelectorAll ? root : document).querySelectorAll('.chip-score, .rscore-val, .rsb-score, .wait-chip-score, .lsb-score, .sb-points, .wbs-pts').forEach(el => stackChip(el, isNew));
    if (root.matches && root.matches('.chip-score, .rscore-val, .rsb-score, .wait-chip-score, .lsb-score, .sb-points, .wbs-pts')) stackChip(root, isNew);
  }

  // ── Fresh deals: turn the face-down cards over one by one ──
  // crash.js deals each card with .face-down, then awaits this. Cards turn
  // in the order they sit on the table: top left to bottom right.
  function flipDeal(grid) {
    if (!grid) return Promise.resolve();
    const cards = [...grid.querySelectorAll('.card.face-down')];
    const finish = c => { c.classList.remove('face-down', 'flip-up'); c.style.animationDelay = ''; };
    if (reduced || !cards.length) { cards.forEach(finish); return Promise.resolve(); }
    grid.classList.add('dealing');
    const PAUSE = 280, STEP = 110, TURN = 340;
    return new Promise(resolve => {
      cards.forEach((c, i) => setTimeout(() => {
        c.style.animationDelay = '';
        c.classList.add('flip-up');
        if (window.playTone) window.playTone('tap');
        setTimeout(() => finish(c), TURN + 20);
      }, PAUSE + i * STEP));
      setTimeout(() => { grid.classList.remove('dealing'); resolve(); }, PAUSE + (cards.length - 1) * STEP + TURN + 40);
    });
  }

  // ── A tapped card flies into its hand ───────────────────────
  let pending = null;
  document.addEventListener('pointerdown', e => {
    const card = e.target.closest && e.target.closest('#cards-grid > .card, #onlineCardsGrid > .card');
    if (!card) { pending = null; return; }
    const grid = card.parentElement;
    const slot = document.querySelector('#hands-area .hand-slot.active, #onlineHandsArea .hand-slot.active');
    pending = { card, rect: card.getBoundingClientRect(), html: card.outerHTML, slot: slot && slot.getBoundingClientRect() };
  }, true);
  document.addEventListener('click', () => {
    if (!pending || reduced) return;
    const p = pending; pending = null;
    setTimeout(() => {
      if (!p.slot || !p.card.classList.contains('removing')) return; // nothing was placed
      p.card.style.visibility = 'hidden';
      const ghost = document.createElement('div');
      ghost.innerHTML = p.html;
      const el = ghost.firstElementChild;
      el.classList.remove('selected', 'lift');
      el.style.cssText = `position:fixed;left:${p.rect.left}px;top:${p.rect.top}px;width:${p.rect.width}px;height:${p.rect.height}px;margin:0;z-index:9998;pointer-events:none;transition:none !important;animation:none;`;
      fxLayer().appendChild(el);
      const tx = p.slot.left + p.slot.width / 2 - (p.rect.left + p.rect.width / 2);
      const ty = p.slot.top + p.slot.height / 2 - (p.rect.top + p.rect.height / 2);
      const anim = el.animate([
        { transform: 'translate(0,-10px) scale(1.05)', opacity: 1 },
        { transform: `translate(${tx}px,${ty}px) scale(0.35) rotate(-8deg)`, opacity: 0.15 }
      ], { duration: 340, easing: 'cubic-bezier(0.4,0,0.2,1)' });
      anim.onfinish = () => el.remove();
    }, 0);
  }, true);

  // ── Round won: the dealer slides chips over to the winner's pile ──
  // crash.js awaits this before counting the score up. One chip per point;
  // each slides in from just below the bottom of the screen and glides across the felt into
  // the winner's score chip, which bumps as it lands.
  function slideChip(target, n) {
    if (!target || reduced) return Promise.resolve();
    const overlay = target.closest('#revealOverlay, #onlineRevealOverlay');
    // The dealer pushes it in from off the bottom edge of the screen, in the middle
    const box = overlay ? overlay.getBoundingClientRect() : { left: 0, width: window.innerWidth, bottom: window.innerHeight };
    const to = target.getBoundingClientRect();
    if (!to.width) return Promise.resolve();
    const from = { x: box.left + box.width / 2, y: window.innerHeight + to.height };
    const tx = to.left + to.width / 2, ty = to.top + to.height / 2;
    const size = to.width;
    const colour = getComputedStyle(target).getPropertyValue('--chip').trim() || '#c4162f';
    const count = Math.max(1, Math.min(n || 1, 5));
    const GAP = 220, DUR = 900;
    return new Promise(resolve => {
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          const c = document.createElement('div');
          c.className = 'fx-chip fx-slide';
          c.style.cssText = `--c:${colour};--size:${size}px;left:${from.x - size / 2}px;top:${from.y - size / 2}px;animation:none;`;
          fxLayer().appendChild(c);
          const dx = tx - from.x, dy = ty - from.y;
          // A dealer's slide: quick push, long glide, a little spin, settling flat
          const a = c.animate([
            { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
            { transform: `translate(${dx * 0.06}px,${dy * 0.06}px) scale(1.04) rotate(30deg)`, opacity: 1, offset: 0.14 },
            { transform: `translate(${dx * 0.92}px,${dy * 0.92}px) scale(1.02) rotate(160deg)`, opacity: 1, offset: 0.82 },
            { transform: `translate(${dx}px,${dy}px) scale(1) rotate(180deg)`, opacity: 1, offset: 1 }
          ], { duration: DUR, easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)', fill: 'forwards' });
          a.onfinish = () => {
            if (window.playTone) window.playTone('tap');
            target.classList.remove('chip-pop'); void target.offsetWidth; target.classList.add('chip-pop');
            c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).onfinish = () => c.remove();
            if (i === count - 1) resolve();
          };
        }, i * GAP);
      }
    });
  }

  let sbWinner = false;
  // ── Watch the page for what the game does ───────────────────
  const mo = new MutationObserver(list => {
    for (const m of list) {
      const t = m.target;
      if (m.type === 'attributes') {
        if (!(t instanceof Element)) continue;
        const was = m.oldValue || '';
        const has = c => t.classList.contains(c) && !(' ' + was + ' ').includes(' ' + c + ' ');
        // A won round is marked by the dealer's chip slide (slideChip), not a burst
        if (has('chip-eleven')) { burstFrom(t, 26); setTimeout(() => shower(), 250); }
        if (t.id === 'crashAnim' && has('show')) shower();
        if (m.attributeName === 'hidden' && t.id === 'sbCrashOverlay' && !t.hidden) shower();
        continue;
      }
      if (m.type === 'characterData') {
        const el = t.parentElement && t.parentElement.closest('.chip-score, .rscore-val, .rsb-score, .wait-chip-score, .lsb-score, .sb-points, .wbs-pts');
        if (el) stackChip(el, false);
        continue;
      }
      // childList
      if (t.id === 'sbBoard') {
        // The scoreboard redraws every change: celebrate when a winner first appears
        const w = t.querySelector('.sb-winner');
        if (w && !sbWinner) { burstFrom(w, 22); shower(); }
        sbWinner = !!w;
      }
      if (t.matches && t.matches('.chip-score, .rscore-val, .rsb-score, .wait-chip-score, .lsb-score, .sb-points, .wbs-pts')) { stackChip(t, false); continue; }
      for (const node of m.addedNodes) {
        if (node.nodeType !== 1) continue;
        refreshChips(node, true);
      }
    }
  });
  function start() {
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'], attributeOldValue: true });
    refreshChips(document, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.CASINO_FX = { burst, shower, flipDeal, slideChip };
})();
