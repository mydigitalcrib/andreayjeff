// Andrea & Jeff website: motion effects inspired by the Snapblocks component library, written from scratch for this
// site. Each one is an extra: without scripts (or with "reduce motion") the page shows the same content, still.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // Run a function once per frame while something needs it.
  const onFrame = (fn) => {
    let queued = false;
    return () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        fn();
      });
    };
  };

  document.addEventListener('DOMContentLoaded', () => {
    for (const run of [velocityMarquees, magneticButtons, inkReveal, scrambleLabels, hoverList, photoStack, spotlights]) {
      try {
        run();
      } catch (err) {
        console.error(err);
      }
    }
  });

  // --- Velocity marquee: drifts at rest, races with scrolling, flips direction when you scroll up, leans in ---------
  function velocityMarquees() {
    const rows = $$('[data-vmarquee]').map((el) => {
      const track = $('.vmarquee__track', el);
      const item = $('.vmarquee__item', track);
      return { el, track, item, dir: Number(el.dataset.dir) || -1, x: 0, w: 0, visible: false, hover: false };
    });
    if (!rows.length) return;

    // One copy is measured; just enough copies follow it to cover the width, so the loop never shows a seam.
    const fill = (r) => {
      $$('.is-clone', r.track).forEach((n) => n.remove());
      r.w = r.item.getBoundingClientRect().width;
      if (!r.w) return;
      const copies = Math.ceil(r.el.clientWidth / r.w) + 1;
      for (let i = 0; i < copies; i++) {
        const c = r.item.cloneNode(true);
        c.classList.add('is-clone');
        r.track.append(c);
      }
      r.x = r.dir < 0 ? 0 : -r.w;
    };
    rows.forEach(fill);
    const ro = new ResizeObserver(() => rows.forEach(fill));
    rows.forEach((r) => ro.observe(r.el));
    document.fonts?.ready.then(() => rows.forEach(fill));
    if (reduced) return;

    let lastY = window.scrollY;
    let last = performance.now();
    let vel = 0;
    let flip = 1;
    let skew = 0;
    let running = false;

    const tick = (now) => {
      const dt = Math.min(0.064, (now - last) / 1000);
      last = now;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (Math.abs(dy) > 0.5) flip = dy > 0 ? 1 : -1;
      vel += (dy / Math.max(dt, 0.001) - vel) * 0.12;
      const boost = clamp(Math.abs(vel) / 900, 0, 1) * 3;
      const speed = 60 * (1 + boost);
      skew += (clamp(vel / 140, -8, 8) - skew) * 0.1;

      let any = false;
      for (const r of rows) {
        if (!r.visible || !r.w) continue;
        any = true;
        const s = r.hover ? speed * 0.15 : speed;
        r.x += r.dir * flip * s * dt;
        if (r.x <= -r.w) r.x += r.w;
        if (r.x > 0) r.x -= r.w;
        r.track.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0) skewX(${(-skew * r.dir * flip * 0.5).toFixed(2)}deg)`;
      }
      if (any) requestAnimationFrame(tick);
      else running = false;
    };
    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      lastY = window.scrollY;
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const r = rows.find((row) => row.el === e.target);
        if (r) r.visible = e.isIntersecting;
      }
      if (rows.some((r) => r.visible)) start();
    });
    rows.forEach((r) => {
      io.observe(r.el);
      r.el.addEventListener('pointerenter', () => (r.hover = true));
      r.el.addEventListener('pointerleave', () => (r.hover = false));
    });
  }

  // --- Magnetic buttons: they lean toward the pointer, and colour floods in from where it entered ----------------
  function magneticButtons() {
    const buttons = $$('.btn');
    buttons.forEach((btn) => {
      if (btn.querySelector('.btn__label')) return;
      const label = document.createElement('span');
      label.className = 'btn__label';
      while (btn.firstChild) label.append(btn.firstChild);
      const fillEl = document.createElement('span');
      fillEl.className = 'btn__fill';
      fillEl.setAttribute('aria-hidden', 'true');
      btn.append(fillEl, label);
      btn.classList.add('is-magnetic');
      btn.style.setProperty('--btn-bg', getComputedStyle(btn).backgroundColor);
    });
    if (!fine || reduced) return;

    const at = (btn, e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--fx', `${e.clientX - r.left}px`);
      btn.style.setProperty('--fy', `${e.clientY - r.top}px`);
      btn.style.setProperty('--fd', `${Math.hypot(r.width, r.height) * 2.2}px`);
    };
    buttons.forEach((btn) => {
      btn.addEventListener('pointerenter', (e) => {
        at(btn, e);
        btn.classList.add('is-filled');
      });
      btn.addEventListener('pointerleave', (e) => {
        at(btn, e);
        btn.classList.remove('is-filled');
      });
    });

    // The pull starts a little before the pointer reaches the button.
    let px = -9999;
    let py = -9999;
    const pull = onFrame(() => {
      for (const btn of buttons) {
        const r = btn.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = px - cx;
        const dy = py - cy;
        const reach = Math.max(r.width, r.height) / 2 + 60;
        const d = Math.hypot(dx, dy);
        const k = d < reach ? 1 - d / reach : 0;
        btn.style.setProperty('--bx', `${(dx * 0.28 * k).toFixed(1)}px`);
        btn.style.setProperty('--by', `${(dy * 0.4 * k).toFixed(1)}px`);
        btn.style.setProperty('--lx', `${(dx * 0.14 * k).toFixed(1)}px`);
        btn.style.setProperty('--ly', `${(dy * 0.2 * k).toFixed(1)}px`);
      }
    });
    window.addEventListener(
      'pointermove',
      (e) => {
        px = e.clientX;
        py = e.clientY;
        pull();
      },
      { passive: true },
    );
  }

  // --- Ink reveal: every word starts faint and inks in as you scroll through it ----------------------------------
  function inkReveal() {
    const blocks = $$('[data-ink]');
    if (!blocks.length || reduced) return;
    const all = blocks.map((el) => {
      const words = [];
      const wrap = (node, accent) => {
        for (const child of [...node.childNodes]) {
          if (child.nodeType === Node.TEXT_NODE) {
            const frag = document.createDocumentFragment();
            for (const part of child.textContent.split(/(\s+)/)) {
              if (!part) continue;
              if (/^\s+$/.test(part)) {
                frag.append(part);
                continue;
              }
              const w = document.createElement('span');
              w.className = accent ? 'ink-word is-accent' : 'ink-word';
              w.textContent = part;
              words.push(w);
              frag.append(w);
            }
            child.replaceWith(frag);
          } else if (child.nodeType === Node.ELEMENT_NODE) {
            wrap(child, accent || child.classList.contains('red'));
          }
        }
      };
      wrap(el, false);
      return { el, words };
    });

    const update = onFrame(() => {
      const vh = window.innerHeight;
      for (const { el, words } of all) {
        const r = el.getBoundingClientRect();
        const p = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.35), 0, 1);
        const n = words.length;
        words.forEach((w, i) => {
          const local = clamp(p * (n + 4) - i, 0, 1);
          w.style.setProperty('--o', (0.16 + 0.84 * local).toFixed(3));
          if (w.classList.contains('is-accent')) w.style.setProperty('--hl', `${Math.round(clamp(local * 1.4 - 0.4, 0, 1) * 100)}%`);
        });
      }
    });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // --- Scramble: the Hangul and Spanish labels decode out of flickering characters when they come into view ------
  function scrambleLabels() {
    const labels = $$('.native');
    if (!labels.length || reduced || !('IntersectionObserver' in window)) return;
    const sets = {
      ko: '가나다라마바사아자차카타파하한국사랑문화가족우리',
      es: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ¿¡ÁÉÍÓÚ',
    };
    const run = (el) => {
      const final = el.dataset.final;
      const glyphs = sets[el.lang] ?? sets.es;
      const start = performance.now();
      const duration = 260 + final.length * 45;
      const step = (now) => {
        const t = clamp((now - start) / duration, 0, 1);
        const done = Math.floor(t * final.length);
        let out = '';
        for (let i = 0; i < final.length; i++) {
          const ch = final[i];
          out += i < done || ch === ' ' || ch === '?' ? ch : glyphs[(Math.random() * glyphs.length) | 0];
        }
        el.textContent = out;
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = final;
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          setTimeout(() => run(e.target), 250);
        }
      },
      { threshold: 0.6 },
    );
    labels.forEach((el) => {
      el.dataset.final = el.textContent;
      el.setAttribute('aria-label', el.textContent);
      el.style.minWidth = `${el.getBoundingClientRect().width}px`;
      io.observe(el);
    });
  }

  // --- Hover list: the row you point at (or tap) opens; one at a time -------------------------------------------
  function hoverList() {
    const list = $('[data-hlist]');
    if (!list) return;
    const items = $$('[data-hlist-item]', list);
    const open = (item) => {
      items.forEach((it) => {
        const on = it === item;
        it.classList.toggle('is-open', on);
        $('.hlist__row', it).setAttribute('aria-expanded', String(on));
      });
    };
    items.forEach((item) => {
      const row = $('.hlist__row', item);
      row.addEventListener('click', () => open(item.classList.contains('is-open') && !fine ? null : item));
      if (fine) item.addEventListener('pointerenter', () => open(item));
    });
  }

  // --- Photo stack: each tap swings the top print out and tucks it under the pile --------------------------------
  function photoStack() {
    const stack = $('[data-pstack]');
    if (!stack) return;
    let order = $$('.pstack__card', stack);
    const poses = [
      { r: '-3deg', tx: '0px', ty: '0px' },
      { r: '5deg', tx: '14px', ty: '8px' },
      { r: '-9deg', tx: '-16px', ty: '14px' },
    ];
    const layout = () => {
      order.forEach((card, i) => {
        const pose = poses[Math.min(i, poses.length - 1)];
        card.style.zIndex = String(10 - i);
        card.style.setProperty('--r', pose.r);
        card.style.setProperty('--tx', pose.tx);
        card.style.setProperty('--ty', pose.ty);
        card.tabIndex = i === 0 ? 0 : -1;
        card.setAttribute('aria-hidden', String(i !== 0));
      });
    };
    let busy = false;
    const next = () => {
      if (busy) return;
      const top = order[0];
      if (reduced) {
        order = [...order.slice(1), top];
        layout();
        order[0].focus({ preventScroll: true });
        return;
      }
      busy = true;
      top.classList.add('is-leaving');
      setTimeout(() => {
        order = [...order.slice(1), top];
        layout();
        top.classList.remove('is-leaving');
        if (document.activeElement === top) order[0].focus({ preventScroll: true });
        setTimeout(() => (busy = false), 250);
      }, 380);
    };
    order.forEach((card) => card.addEventListener('click', () => card === order[0] && next()));
    layout();
  }

  // --- Spotlight and tilt glare: lights that follow the pointer ---------------------------------------------------
  function spotlights() {
    if (!fine || reduced) return;
    $$('[data-spotlight]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`);
        el.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`);
      });
    });
  }
})();
