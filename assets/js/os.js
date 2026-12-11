// Andrea & Jeff website: the iPhone (phones) and iPad (bigger screens) screen. Status bar clock, the Dynamic Island
// menu, the tab bar / Dock, pieces you can drag around on big screens, widgets and a little music box. Each piece is an extra: without scripts everything
// still shows.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = window.matchMedia('(min-width: 1100px)');
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const toast = (text) => window.ajToast?.(text);
  const pop = (el, cls = 'is-pop') => {
    if (reduced) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };
  document.addEventListener('DOMContentLoaded', () => {
    for (const run of [clock, island, tabBar, dragging, bubble, alertBox, contextMenu, reminders, brandFilter, albums, brandReels, musicBox]) {
      try {
        run();
      } catch (err) {
        console.error(err);
      }
    }
  });

  // --- Status bar clock: Andrea & Jeff's time in Vancouver. An iPhone shows 3:25; an iPad adds AM/PM and the date
  // (3:25 PM Fri Dec 11). The calendar widget shows the same day. ---------------------------------------------------
  function clock() {
    const el = $('[data-clock]');
    if (!el) return;
    const tz = 'America/Vancouver';
    let fmt, dayFmt, weekFmt, numFmt;
    try {
      fmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
      dayFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' });
      weekFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' });
      numFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, day: 'numeric' });
    } catch {
      return;
    }
    const hm = document.createElement('span');
    const ampm = document.createElement('span');
    const date = document.createElement('span');
    ampm.className = 'statusbar__ampm';
    date.className = 'statusbar__date';
    el.replaceChildren(hm, ampm, date);
    const tick = () => {
      const now = new Date();
      const full = fmt.format(now);
      const parts = /^(.*?)\s?([AP]M)$/i.exec(full);
      hm.textContent = parts ? parts[1] : full;
      ampm.textContent = parts ? ` ${parts[2]}` : '';
      date.textContent = dayFmt.format(now).replace(',', '');
      el.setAttribute('aria-label', `${full} in Vancouver. Back to the top`);
      $$('[data-cal-week]').forEach((n) => (n.textContent = weekFmt.format(now)));
      $$('[data-cal-day]').forEach((n) => (n.textContent = numFmt.format(now)));
    };
    tick();
    setInterval(tick, 15000);
  }

  // --- Dynamic Island: tap it and it grows into a black card with the sections --------------------------------------
  function island() {
    const btn = $('[data-island-toggle]');
    const menu = $('[data-island-menu]');
    if (!btn || !menu) return;
    const set = (open, focusBack) => {
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (!open && focusBack) btn.focus();
    };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      set(menu.hidden);
      if (!menu.hidden) $('a', menu)?.focus({ preventScroll: true });
    });
    document.addEventListener('click', (e) => {
      if (!menu.hidden && !menu.contains(e.target)) set(false);
    });
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) set(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) set(false, true);
    });
    window.addEventListener('scroll', () => !menu.hidden && set(false), { passive: true });
  }

  // --- Tab bar: shows where you are; shrinks to that tab while you scroll down and comes back when you scroll up ---
  function tabBar() {
    const bar = $('[data-tabbar]');
    if (!bar) return;
    const tabs = $$('.tab', bar);
    if ('IntersectionObserver' in window) {
      const spy = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            // Sections without a tab of their own (Why us, Let's work together) light none up.
            const match = tabs.find((a) => a.hash === `#${entry.target.id}`);
            tabs.forEach((a) => a.setAttribute('aria-current', String(a === match)));
          }
        },
        { rootMargin: '-45% 0px -50% 0px' },
      );
      $$('main section[id]').forEach((s) => spy.observe(s));
    }
    let lastY = window.scrollY;
    let queued = false;
    // On iPad sizes the bar is a Dock, which always stays full size.
    const dock = window.matchMedia('(min-width: 768px)');
    const expand = () => bar.classList.remove('is-min');
    const check = () => {
      queued = false;
      const y = window.scrollY;
      if (dock.matches) {
        expand();
        lastY = y;
        return;
      }
      const hasCurrent = tabs.some((a) => a.getAttribute('aria-current') === 'true');
      if (y > lastY + 6 && y > 400 && hasCurrent) bar.classList.add('is-min');
      else if (y < lastY - 6 || y < 200) expand();
      lastY = y;
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(check);
        }
      },
      { passive: true },
    );
    bar.addEventListener('pointerenter', expand);
    bar.addEventListener('focusin', expand);
    // A tap on the shrunk bar opens it again (instead of jumping to the section straight away).
    bar.addEventListener(
      'click',
      (e) => {
        if (bar.classList.contains('is-min') && e.target.closest('.tab')) {
          e.preventDefault();
          expand();
        }
      },
      { capture: true },
    );
  }

  // --- Big screens: drag anything on the desktop around (windows by their title bar) -------------------------------
  function dragging() {
    const desk = $('[data-desk]');
    if (!desk || !fine) return;
    let z = 20;
    const front = () => ++z;
    window.ajFront = front;
    desk.classList.add('can-drag');
    $$('[data-drag]', desk).forEach((el) => {
      // Links and pictures would otherwise start the browser's own drag-and-drop.
      [el, ...$$('a, img', el)].forEach((n) => {
        if (n.matches('a, img')) n.draggable = false;
      });
      el.addEventListener('pointerdown', (e) => {
        if (!wide.matches || e.button !== 0) return;
        el.style.zIndex = String(front());
        if (e.target.closest('input, textarea, select')) return;
        const handle = $('[data-drag-handle]', el);
        if (handle && !handle.contains(e.target)) return;
        const sx = e.clientX;
        const sy = e.clientY;
        const ox = parseFloat(el.style.getPropertyValue('--dx')) || 0;
        const oy = parseFloat(el.style.getPropertyValue('--dy')) || 0;
        let moved = false;
        const move = (ev) => {
          const dx = ev.clientX - sx;
          const dy = ev.clientY - sy;
          if (!moved && Math.hypot(dx, dy) < 5) return;
          if (!moved) {
            moved = true;
            el.classList.add('is-dragging');
          }
          el.style.setProperty('--dx', `${Math.round(ox + dx)}px`);
          el.style.setProperty('--dy', `${Math.round(oy + dy)}px`);
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
          if (!moved) return;
          el.classList.remove('is-dragging');
          // The click that ends a drag must not also open the link or press the button underneath.
          const block = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
          };
          el.addEventListener('click', block, { capture: true, once: true });
          setTimeout(() => el.removeEventListener('click', block, { capture: true }), 0);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      });
    });
  }

  // --- iMessage bubble: hello in their three languages -------------------------------------------------------------
  function bubble() {
    const btn = $('[data-bubble]');
    const text = $('[data-bubble-text]');
    if (!btn || !text) return;
    const hellos = [
      ['Hello! 👋', 'en'],
      ['¡Hola! 👋', 'es'],
      ['안녕하세요! 👋', 'ko'],
    ];
    let i = 0;
    let paused = false;
    const next = () => {
      i = (i + 1) % hellos.length;
      text.textContent = hellos[i][0];
      text.setAttribute('lang', hellos[i][1]);
      pop(text, 'is-swap');
    };
    btn.addEventListener('click', next);
    btn.addEventListener('pointerenter', () => (paused = true));
    btn.addEventListener('pointerleave', () => (paused = false));
    if (!reduced) setInterval(() => !paused && !document.hidden && next(), 4200);
  }

  // --- The alert: "Not now" puts it away ---------------------------------------------------------------------------
  function alertBox() {
    const box = $('[data-alert]');
    $('[data-alert-close]', box ?? document)?.addEventListener('click', () => {
      box.classList.add('is-closed');
      toast('No problem. Michelle is one tap away: the blue envelope at the bottom.');
    });
  }

  // --- The wedding photo: tap it to see it bigger. On a computer, right-click (or long-press) it for the iPad menu ---
  function contextMenu() {
    const file = $('.file');
    const menu = file && $('.ctx', file);
    const open = $('[data-file-open]');
    open?.addEventListener('click', () => $('#photo-wedding')?.click());
    if (file && menu) {
      const close = (focusBack) => {
        if (!file.classList.contains('is-menu')) return;
        file.classList.remove('is-menu');
        if (focusBack) open?.focus();
      };
      file.addEventListener('contextmenu', (e) => {
        if (!wide.matches) return;
        e.preventDefault();
        // Bring it in front of the widgets around it, so the menu isn't hidden underneath.
        file.style.zIndex = String(window.ajFront?.() ?? 60);
        file.classList.add('is-menu');
        $('button', menu)?.focus({ preventScroll: true });
      });
      document.addEventListener('pointerdown', (e) => !menu.contains(e.target) && close(false));
      document.addEventListener('keydown', (e) => e.key === 'Escape' && close(true));
      menu.addEventListener('click', () => close(false));
      menu.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const items = $$('button', menu);
        const at = items.indexOf(document.activeElement);
        items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      });
    }
    $$('[data-ctx]').forEach((item) => {
      item.addEventListener('click', async () => {
        const what = item.dataset.ctx;
        if (what === 'open') {
          $('#photo-wedding')?.click();
        } else if (what === 'photos') {
          document.dispatchEvent(new CustomEvent('aj:album', { detail: 'wedding' }));
          document.getElementById('about')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        } else if (what === 'copy') {
          const url = location.href.split('#')[0];
          try {
            await navigator.clipboard.writeText(url);
            toast('Link copied.');
          } catch {
            toast(url);
          }
        }
      });
    });
  }

  // --- Reminders: tick the reasons off -----------------------------------------------------------------------------
  function reminders() {
    const list = $('[data-reminders]');
    if (!list) return;
    const count = $('[data-rem-count]');
    const items = $$('.rem', list);
    items.forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true'));
        const left = items.filter((b) => b.getAttribute('aria-pressed') !== 'true').length;
        if (count) {
          count.textContent = String(left);
          pop(count);
        }
        if (!left) toast('All five ticked. Ready to plan a campaign?');
      });
    });
  }

  // --- Files: search the brands -------------------------------------------------------------------------------------
  function brandFilter() {
    const input = $('[data-brand-filter]');
    if (!input) return;
    const items = $$('[data-brands] li');
    const countEl = $('[data-brands-count]');
    const empty = $('[data-brands-empty]');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let n = 0;
      items.forEach((li) => {
        const hit = !q || li.dataset.brand.includes(q) || li.textContent.toLowerCase().includes(q);
        li.hidden = !hit;
        if (hit) n++;
      });
      if (countEl) countEl.textContent = `${n} ${n === 1 ? 'item' : 'items'}`;
      if (empty) empty.hidden = n > 0;
    });
  }

  // --- Photos: albums in the sidebar -------------------------------------------------------------------------------
  function albums() {
    const tabs = $$('[data-album-tab]');
    if (!tabs.length) return;
    const items = $$('[data-album]');
    const countEl = $('[data-album-count]');
    const select = (name) => {
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.albumTab === name)));
      let n = 0;
      items.forEach((li) => {
        const show = name === 'all' || li.dataset.album === name;
        li.hidden = !show;
        li.classList.remove('is-big');
        if (show && n++ === 0 && name !== 'wedding') li.classList.add('is-big');
      });
      if (countEl) countEl.textContent = `${n} ${n === 1 ? 'photo' : 'photos'}`;
    };
    tabs.forEach((t) => t.addEventListener('click', () => select(t.dataset.albumTab)));
    document.addEventListener('aj:album', (e) => select(e.detail));
    select('all');
  }

  // --- Brand videos: an iOS-style video player for their sponsored reels -----------------------------------------
  // The list in the page says which videos there are (data-file = assets/video/<name>.mp4 and .webp). Nothing loads
  // until someone presses play. Only one thing plays at a time: the video and the music box stop each other.
  function brandReels() {
    const box = $('[data-reel]');
    const video = $('[data-reel-video]', box || document);
    const items = box ? $$('[data-reel-list] a', box) : [];
    if (!box || !video || !items.length) return;
    const screen = $('[data-reel-screen]', box);
    const list = $('[data-reel-list]', box);
    const menuBtn = $('[data-reel-menu]', box);
    const toggle = $('[data-reel-toggle]', box);
    const mute = $('[data-reel-mute]', box);
    const seek = $('[data-reel-seek]', box);
    const ui = $('[data-reel-ui]', box);
    const out = {
      brand: $('[data-reel-brand]', box),
      what: $('[data-reel-what]', box),
      count: $('[data-reel-count]', box),
      now: $('[data-reel-now]', box),
      left: $('[data-reel-left]', box),
      ig: $('[data-reel-ig]', box),
    };
    video.removeAttribute('controls');
    box.classList.add('is-custom');

    let index = Math.max(0, items.findIndex((a) => a.hasAttribute('data-start')));
    let hideTimer = 0;
    const time = (s) => {
      const t = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0));
      return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    };
    const paint = () => {
      const d = video.duration;
      const p = Number.isFinite(d) && d > 0 ? video.currentTime / d : 0;
      seek.value = String(Math.round(p * 1000));
      seek.style.setProperty('--p', `${(p * 100).toFixed(2)}%`);
      out.now.textContent = time(video.currentTime);
      out.left.textContent = `-${time((Number.isFinite(d) ? d : 0) - video.currentTime)}`;
    };
    const showUi = () => {
      box.classList.add('is-ui');
      clearTimeout(hideTimer);
      if (!video.paused) hideTimer = setTimeout(() => box.classList.remove('is-ui'), 2600);
    };
    const load = (n, autoplay) => {
      index = (n + items.length) % items.length;
      const a = items[index];
      const file = a.dataset.file;
      video.poster = `assets/video/${file}.webp`;
      video.src = `assets/video/${file}.mp4`;
      out.brand.textContent = $('strong', a).textContent;
      out.what.textContent = $('span', a).textContent;
      out.count.textContent = `${index + 1} / ${items.length}`;
      out.ig.href = a.href;
      video.setAttribute('aria-label', `${$('strong', a).textContent} video: ${$('span', a).textContent}`);
      items.forEach((x, k) => x.setAttribute('aria-current', k === index ? 'true' : 'false'));
      paint();
      if (autoplay) video.play().catch(() => {});
    };
    const closeList = (focusBack) => {
      if (list.hidden) return;
      list.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
      if (focusBack) menuBtn.focus();
    };

    toggle.addEventListener('click', () => (video.paused ? video.play().catch(() => {}) : video.pause()));
    $('[data-reel-prev]', box).addEventListener('click', () => load(index - 1, !video.paused));
    $('[data-reel-next]', box).addEventListener('click', () => load(index + 1, !video.paused));
    mute.addEventListener('click', () => {
      video.muted = !video.muted;
      mute.setAttribute('aria-pressed', String(video.muted));
      mute.setAttribute('aria-label', video.muted ? 'Sound on' : 'Sound off');
      $('use', mute)?.setAttribute('href', video.muted ? '#speaker-off' : '#speaker');
    });
    $('[data-reel-full]', box).addEventListener('click', () => {
      if (screen.requestFullscreen) screen.requestFullscreen().catch(() => {});
      else if (screen.webkitRequestFullscreen) screen.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone
    });
    seek.addEventListener('input', () => {
      const d = video.duration;
      if (Number.isFinite(d) && d > 0) video.currentTime = (Number(seek.value) / 1000) * d;
      paint();
      showUi();
    });
    menuBtn.addEventListener('click', () => {
      const open = list.hidden;
      list.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        showUi();
        clearTimeout(hideTimer);
        items[index].scrollIntoView({ block: 'nearest' });
        items[index].focus({ preventScroll: true });
      }
    });
    items.forEach((a, k) =>
      a.addEventListener('click', (e) => {
        e.preventDefault();
        closeList(false);
        load(k, true);
        toggle.focus({ preventScroll: true });
      }),
    );
    list.addEventListener('keydown', (e) => {
      const at = items.indexOf(document.activeElement);
      if (e.key === 'Escape') closeList(true);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (!list.hidden && !list.contains(e.target) && !menuBtn.contains(e.target)) closeList(false);
    });

    // Tapping the video while it plays brings the controls back (and a second tap pauses it).
    ui.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, .reel__brand, .reel__scrub')) return;
      if (!video.paused && box.classList.contains('is-ui')) video.pause();
      else showUi();
    });
    box.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && showUi());
    box.addEventListener('focusin', showUi);

    video.addEventListener('play', () => {
      box.classList.add('is-playing');
      toggle.setAttribute('aria-label', 'Pause');
      $('use', toggle)?.setAttribute('href', '#pause');
      document.dispatchEvent(new CustomEvent('aj:media', { detail: 'reel' }));
      showUi();
    });
    video.addEventListener('pause', () => {
      box.classList.remove('is-playing');
      toggle.setAttribute('aria-label', 'Play');
      $('use', toggle)?.setAttribute('href', '#play');
      showUi();
    });
    video.addEventListener('ended', () => load(index + 1, true));
    video.addEventListener('timeupdate', paint);
    video.addEventListener('loadedmetadata', paint);
    document.addEventListener('aj:media', (e) => e.detail !== 'reel' && video.pause());
    document.addEventListener('visibilitychange', () => document.hidden && video.pause());
    // Like iOS: a video you scroll away from stops.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => !entry.isIntersecting && video.pause(), { threshold: 0.15 }).observe(box);
    }
    load(index, false);
  }

  // --- Music box: a short tune on the five-note scale that Korean folk songs and many Andean melodies share -------
  // Made in the browser (no sound file); it only plays after a tap.
  function musicBox() {
    const btn = $('[data-play]');
    const player = $('[data-player]');
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!btn || !player || !Ctx) {
      if (btn) btn.hidden = true;
      return;
    }
    const N = { G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };
    // [note, length in beats]
    const tune = [
      ['E5', 1], ['G5', 1], ['A5', 2], ['G5', 1], ['E5', 1], ['D5', 2],
      ['C5', 1], ['D5', 1], ['E5', 1], ['G5', 1], ['E5', 4],
      ['A5', 1], ['C6', 1], ['A5', 1], ['G5', 1], ['E5', 2], ['D5', 2],
      ['C5', 1], ['D5', 1], ['E5', 1], ['D5', 1], ['C5', 4],
    ];
    const beat = 0.24;
    const length = tune.reduce((s, [, b]) => s + b, 0) * beat;
    let ctx = null;
    let master = null;
    let timer = 0;
    let playing = false;
    const use = $('use', btn);

    const bell = (freq, at) => {
      for (const [mult, vol, type] of [
        [1, 0.22, 'sine'],
        [2, 0.05, 'triangle'],
        [3.01, 0.02, 'sine'],
      ]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq * mult;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 1.3);
        osc.connect(g).connect(master);
        osc.start(at);
        osc.stop(at + 1.4);
      }
    };
    const phrase = (start) => {
      let t = start;
      for (const [note, beats] of tune) {
        bell(N[note], t);
        t += beats * beat;
      }
    };
    const stop = () => {
      playing = false;
      clearInterval(timer);
      if (master && ctx) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        master = null;
      }
      player.classList.remove('is-playing');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Play a little music box tune');
      use?.setAttribute('href', '#play');
    };
    const play = async () => {
      ctx ??= new Ctx();
      if (ctx.state === 'suspended') await ctx.resume();
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
      let next = ctx.currentTime + 0.05;
      phrase(next);
      next += length;
      timer = setInterval(() => {
        if (ctx.currentTime > next - 1) {
          phrase(next);
          next += length;
        }
      }, 400);
      playing = true;
      document.dispatchEvent(new CustomEvent('aj:media', { detail: 'music' }));
      player.classList.add('is-playing');
      btn.setAttribute('aria-pressed', 'true');
      btn.setAttribute('aria-label', 'Pause the music box');
      use?.setAttribute('href', '#pause');
    };
    btn.addEventListener('click', () => (playing ? stop() : play()));
    document.addEventListener('visibilitychange', () => document.hidden && playing && stop());
    document.addEventListener('aj:media', (e) => e.detail !== 'music' && playing && stop());
  }
})();
