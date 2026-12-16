// Small enhancements only. Everything on the site still reads fine with this file turned off.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hand-drawn "boil": nudge the turbulence seed a few times a second so doodle lines wobble.
  const turb = document.getElementById('wobble-noise');
  if (turb && !reduce) {
    let seed = 1;
    setInterval(() => {
      seed = (seed % 4) + 1;
      turb.setAttribute('seed', seed);
    }, 140);
  }

  // Hero builds in once fonts are ready, so the name doesn't jump.
  const hero = document.querySelector('.hero');
  if (hero) {
    const go = () => requestAnimationFrame(() => hero.classList.add('ready'));
    (document.fonts && document.fonts.ready) ? document.fonts.ready.then(go) : go();
    setTimeout(go, 1200);
  }

  // Doodles drift around the hero and bounce off its edges and off an invisible box
  // around the name. Hover one to stop it so it's easy to click; drag one to throw it.
  const doodles = hero ? [...hero.querySelectorAll('.doodle')] : [];
  const nameEls = hero ? [...hero.querySelectorAll('.hello, h1, .thread-under')] : [];
  if (doodles.length && !reduce) {
    const PAD = 14;                       // breathing room around the name box
    let W = 0, H = 0, box = null;
    const bodies = [];

    const measure = () => {
      const hr = hero.getBoundingClientRect();
      W = hero.clientWidth; H = hero.clientHeight;
      const rs = nameEls.map(e => e.getBoundingClientRect()).filter(r => r.width);
      // the box hugs the actual letters, not the full-width block elements
      const h1 = hero.querySelector('h1');
      const range = document.createRange(); range.selectNodeContents(h1);
      const tr = range.getBoundingClientRect();
      const left = Math.min(tr.left, ...rs.filter(r => r.width < hr.width * .9).map(r => r.left));
      const right = Math.max(tr.right, ...rs.filter(r => r.width < hr.width * .9).map(r => r.right));
      box = {
        x1: left - hr.left - PAD, x2: right - hr.left + PAD,
        y1: Math.min(...rs.map(r => r.top)) - hr.top - PAD,
        y2: Math.max(...rs.map(r => r.bottom)) - hr.top + PAD,
      };
    };

    const start = () => {
      measure();
      const hr = hero.getBoundingClientRect();
      doodles.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const b = { el, img: el.querySelector('img'), x: r.left - hr.left, y: r.top - hr.top,
          w: r.width, h: r.height, held: false, hover: false, drag: null };
        const speed = 10 + Math.random() * 8, ang = Math.random() * Math.PI * 2;
        b.vx = Math.cos(ang) * speed; b.vy = Math.sin(ang) * speed; b.cruise = speed;
        bodies.push(b);
      });
      hero.classList.add('roam');
      bodies.forEach(place);
      bind();
      requestAnimationFrame(tick);
    };

    const place = b => { b.el.style.transform = `translate(${b.x}px, ${b.y}px)`; };
    const squash = (b, axis) => {
      if (!b.img.animate) return;
      const s = axis === 'x' ? ['0.82 1.14', '1.06 0.96'] : ['1.14 0.82', '0.96 1.06'];
      b.img.animate([{ scale: '1 1' }, { scale: s[0] }, { scale: s[1] }, { scale: '1 1' }],
        { duration: 380, easing: 'ease-out' });
    };

    const collide = b => {
      // edges of the hero
      if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx); squash(b, 'x'); }
      if (b.x + b.w > W) { b.x = W - b.w; b.vx = -Math.abs(b.vx); squash(b, 'x'); }
      if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy); squash(b, 'y'); }
      if (b.y + b.h > H) { b.y = H - b.h; b.vy = -Math.abs(b.vy); squash(b, 'y'); }
      // the box around the name: push out along the shallowest side and bounce
      if (box && b.x < box.x2 && b.x + b.w > box.x1 && b.y < box.y2 && b.y + b.h > box.y1) {
        const dl = b.x + b.w - box.x1, dr = box.x2 - b.x, dt = b.y + b.h - box.y1, db = box.y2 - b.y;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) { b.x = box.x1 - b.w; b.vx = -Math.abs(b.vx); squash(b, 'x'); }
        else if (m === dr) { b.x = box.x2; b.vx = Math.abs(b.vx); squash(b, 'x'); }
        else if (m === dt) { b.y = box.y1 - b.h; b.vy = -Math.abs(b.vy); squash(b, 'y'); }
        else { b.y = box.y2; b.vy = Math.abs(b.vy); squash(b, 'y'); }
      }
    };

    // doodles bounce off each other too: treat each as a circle and swap their
    // speeds along the line between them (an equal-mass elastic bounce)
    const bump = () => {
      for (let i = 0; i < bodies.length; i++) for (let k = i + 1; k < bodies.length; k++) {
        const a = bodies[i], c = bodies[k];
        const ra = Math.min(a.w, a.h) * .46, rc = Math.min(c.w, c.h) * .46;
        const dx = (c.x + c.w / 2) - (a.x + a.w / 2), dy = (c.y + c.h / 2) - (a.y + a.h / 2);
        const dist = Math.hypot(dx, dy) || .01, overlap = ra + rc - dist;
        if (overlap <= 0) continue;
        const nx = dx / dist, ny = dy / dist;
        const aFree = !a.drag && !a.hover, cFree = !c.drag && !c.hover;
        if (!aFree && !cFree) continue;
        // push apart (only the one that's free to move, if the other is held)
        const sa = aFree && cFree ? .5 : aFree ? 1 : 0, sc = 1 - sa;
        a.x -= nx * overlap * sa; a.y -= ny * overlap * sa;
        c.x += nx * overlap * sc; c.y += ny * overlap * sc;
        // bounce only if they're moving toward each other
        const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rel < 0) {
          if (aFree) { a.vx += rel * nx; a.vy += rel * ny; }
          if (cFree) { c.vx -= rel * nx; c.vy -= rel * ny; }
          const axis = Math.abs(nx) > Math.abs(ny) ? 'x' : 'y';
          if (aFree) squash(a, axis);
          if (cFree) squash(c, axis);
        }
        if (aFree) collide(a);
        if (cFree) collide(c);
      }
    };

    let last = performance.now(), visible = true;
    const tick = now => {
      const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
      if (visible) for (const b of bodies) {
        if (b.drag || b.hover) continue;
        // a thrown doodle eases back down to its cruising speed
        const sp = Math.hypot(b.vx, b.vy) || 1, k = 1 + (b.cruise / sp - 1) * Math.min(1, dt * 1.5);
        b.vx *= k; b.vy *= k;
        b.x += b.vx * dt; b.y += b.vy * dt;
        collide(b);
      }
      if (visible) { bump(); bodies.forEach(place); }
      requestAnimationFrame(tick);
    };

    const bind = () => {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
      addEventListener('resize', () => { measure(); bodies.forEach(b => { collide(b); place(b); }); });
      for (const b of bodies) {
        const el = b.el;
        el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') b.hover = true; });
        el.addEventListener('pointerleave', () => { b.hover = false; });
        el.addEventListener('dragstart', e => e.preventDefault());
        el.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          b.drag = { px: e.clientX, py: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false, vx: 0, vy: 0 };
        });
        el.addEventListener('pointermove', e => {
          const d = b.drag; if (!d) return;
          if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) { d.moved = true; el.setPointerCapture(e.pointerId); el.classList.add('grabbed'); }
          if (!d.moved) return;
          const now = performance.now(), ddt = Math.max((now - d.t) / 1000, 1 / 240);
          const mx = e.clientX - d.px, my = e.clientY - d.py;
          d.vx = d.vx * .6 + (mx / ddt) * .4; d.vy = d.vy * .6 + (my / ddt) * .4;
          b.x += mx; b.y += my; d.px = e.clientX; d.py = e.clientY; d.t = now;
          collide(b); place(b);
        });
        const end = () => {
          const d = b.drag; if (!d) return;
          b.drag = null; el.classList.remove('grabbed');
          if (d.moved) {
            const sp = Math.hypot(d.vx, d.vy), max = 1400, f = sp > max ? max / sp : 1;
            b.vx = d.vx * f; b.vy = d.vy * f; b.hover = false;
            // swallow the click that follows a throw
            el.addEventListener('click', ev => ev.preventDefault(), { once: true, capture: true });
          }
        };
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
      }
    };

    // start once the name has its real size and the pop-in has finished
    const begin = () => setTimeout(start, 1300);
    (document.fonts && document.fonts.ready) ? document.fonts.ready.then(begin) : begin();
  }

  // The rack: click a hanging item to open its panel; close with ×, Esc, or a click outside.
  document.querySelectorAll('.hang[data-open]').forEach(btn => {
    const dlg = document.getElementById(btn.dataset.open);
    if (!dlg || !dlg.showModal) return;
    btn.addEventListener('click', () => dlg.showModal());
    dlg.querySelector('.rack-close')?.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  });

  // Draw a path in by animating its dash offset along its real length.
  function sew(path, { duration = 1400, delay = 0 } = {}) {
    if (!path.getTotalLength) return;
    const len = Math.ceil(path.getTotalLength());
    if (reduce || !path.animate) return;
    path.style.strokeDasharray = `${len} ${len}`;
    path.animate(
      [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
      { duration, delay, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' }
    ).onfinish = () => { path.style.strokeDasharray = ''; };
  }
  document.querySelectorAll('.thread-under path').forEach(p => sew(p, { duration: 1800, delay: 700 }));

  // Fade sections up the first time they scroll into view.
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }) : null;

  document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  // The hang tag is a pendulum hanging from the thread. Drag it to swing it; a click (no drag) flips it.
  const hang = document.getElementById('hero-tag');
  const flip = document.getElementById('tag-flip');
  if (hang && flip) {
    const hint = hang.querySelector('.tag-hint');
    let angle = 0, vel = 0;            // radians, radians per second
    let dragging = false, last = 0, running = false;
    let pivot = null, grabAngle = 0, startAngle = 0, downX = 0, downY = 0, moved = false;
    const STIFF = 9, DAMP = 1.1, MAX = 1.25;

    const draw = () => { hang.style.rotate = `${angle}rad`; };
    const pointerAngle = (x, y) => -Math.atan2(x - pivot.x, y - pivot.y);

    function step(t) {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
      last = t;
      if (!dragging) {
        vel += (-STIFF * Math.sin(angle) - DAMP * vel) * dt;
        angle += vel * dt;
        // a little breeze now and then so it never looks frozen
        if (Math.abs(vel) < 0.02 && Math.random() < 0.004) vel += (Math.random() - 0.5) * 0.35;
      }
      draw();
      if (running) requestAnimationFrame(step);
    }
    const start = () => { if (!running && !reduce) { running = true; last = performance.now(); requestAnimationFrame(step); } };
    const stop = () => { running = false; };
    // Only run the loop while the hero is on screen.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(hang);
    } else start();

    const hideHint = () => hint && hint.classList.add('gone');

    function doFlip() {
      const on = !flip.classList.contains('flipped');
      const swap = () => { flip.classList.toggle('flipped', on); flip.setAttribute('aria-pressed', String(on)); };
      hideHint();
      if (reduce || !flip.animate) return swap();
      flip.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 140, easing: 'ease-in' })
        .onfinish = () => {
          swap();
          flip.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' });
        };
      vel += 0.6; // flipping it gives it a little nudge
    }

    flip.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      // The pivot is the top-centre of the tag (where the string meets the thread); it doesn't move when the tag rotates.
      const prev = hang.style.rotate;
      hang.style.rotate = '0rad';
      const r = hang.getBoundingClientRect();
      hang.style.rotate = prev;
      pivot = { x: r.left + r.width / 2, y: r.top };
      grabAngle = pointerAngle(e.clientX, e.clientY);
      startAngle = angle;
      downX = e.clientX; downY = e.clientY; moved = false;
      dragging = !reduce;
      flip.setPointerCapture(e.pointerId);
    });
    flip.addEventListener('pointermove', e => {
      if (!pivot) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) { moved = true; hideHint(); }
      if (!dragging || !moved) return;
      const next = Math.max(-MAX, Math.min(MAX, startAngle + pointerAngle(e.clientX, e.clientY) - grabAngle));
      const now = performance.now();
      vel = (next - angle) / Math.max(0.008, (now - (flip._t || now - 16)) / 1000);
      flip._t = now;
      angle = next;
    });
    const release = () => {
      if (!pivot) return;
      if (!moved) doFlip();
      vel = Math.max(-8, Math.min(8, vel));
      dragging = false; pivot = null;
    };
    flip.addEventListener('pointerup', release);
    flip.addEventListener('pointercancel', () => { dragging = false; pivot = null; });
    flip.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doFlip(); }
      else if (e.key === 'ArrowLeft') { vel -= 2; hideHint(); }
      else if (e.key === 'ArrowRight') { vel += 2; hideHint(); }
    });
    if (reduce && hint) hint.textContent = 'click to flip';
  }

  // Shuffle the smaller project cards.
  // Each card glides from its old spot to its new one (FLIP), so the shuffle reads as a dig, not a jump.
  const bin = document.getElementById('bin');
  const dig = document.getElementById('dig');
  if (bin && dig) {
    dig.addEventListener('click', () => {
      const cards = [...bin.children];
      const before = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
      // Fisher–Yates. The grid packs densely, so wide cards never leave holes.
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
      cards.forEach(c => bin.appendChild(c));
      if (reduce) return;
      cards.forEach((c, i) => {
        const a = before.get(c), b = c.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        c.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 700, delay: i * 30, easing: 'cubic-bezier(.23,1,.32,1)' }
        );
      });
    });
  }

  // Hairline under the nav once the page has scrolled.
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Beanie process videos play in a small dialog instead of leaving the page.
  const player = document.getElementById('player');
  if (player && player.showModal) {
    const video = document.getElementById('player-video');
    const title = document.getElementById('player-title');
    document.querySelectorAll('[data-video]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      title.textContent = a.dataset.video;
      video.src = a.getAttribute('href');
      player.showModal();
      video.play().catch(() => {});
    }));
    const close = () => player.close();
    document.getElementById('player-close').addEventListener('click', close);
    player.addEventListener('click', e => { if (e.target === player) close(); });
    player.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); });
  }

  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
