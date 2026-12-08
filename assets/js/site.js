// Andrea & Jeff website: entrances, counting numbers, the header, and every interactive piece (all year round).
// Without scripts the page still shows everything with its real numbers; only the planner needs scripts.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  // Safety net: if anything below fails, never leave content hidden.
  const showAll = () => $$('.reveal').forEach((el) => el.classList.add('is-in'));

  // A small message at the bottom of the screen.
  let toastTimer = 0;
  const toast = (text) => {
    const el = $('[data-toast]');
    if (!el) return;
    el.textContent = text;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 3200);
  };
  window.ajToast = toast;

  // Restart a one-off CSS animation on an element.
  const pop = (el, cls = 'is-pop') => {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };

  document.addEventListener('DOMContentLoaded', () => {
    root.classList.add('ready');
    try {
      // --- Entrances and counting numbers -------------------------------------------------------------------------
      $$('ul').forEach((list) => {
        list.querySelectorAll(':scope > li.reveal').forEach((li, i) => li.style.setProperty('--delay', `${Math.min(i, 6) * 80}ms`));
      });

      const countUp = (el) => {
        const target = Number(el.dataset.count);
        const decimals = Number(el.dataset.decimals ?? 0);
        const suffix = el.dataset.suffix ?? '';
        const final = el.textContent;
        el.setAttribute('aria-label', final);
        if (reduced || !Number.isFinite(target)) return;
        const start = performance.now();
        const duration = 1600;
        const step = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
          if (t < 1) requestAnimationFrame(step);
          else el.textContent = final;
        };
        requestAnimationFrame(step);
      };

      if (reduced || !('IntersectionObserver' in window)) {
        showAll();
      } else {
        const io = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              entry.target.classList.add('is-in');
              entry.target.querySelectorAll('[data-count]').forEach(countUp);
              io.unobserve(entry.target);
            }
          },
          { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
        );
        $$('.reveal').forEach((el) => io.observe(el));
      }

      // --- Header: a hairline once you scroll, and the current section highlighted --------------------------------
      const bar = $('[data-bar]');
      const onScroll = () => bar?.classList.toggle('is-scrolled', window.scrollY > 8);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();

      const links = $$('[data-nav] a');
      if ('IntersectionObserver' in window && links.length) {
        const spy = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              links.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${entry.target.id}`)));
            }
          },
          { rootMargin: '-45% 0px -50% 0px' },
        );
        $$('main section[id]').forEach((s) => spy.observe(s));
      }

      // --- Community number: tap to split it into the four platforms ----------------------------------------------
      $$('[data-split]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const li = btn.closest('.stat');
          const open = !li.classList.contains('is-open');
          li.classList.toggle('is-open', open);
          btn.setAttribute('aria-expanded', String(open));
        });
      });

      // --- Platform cards: a slight tilt that follows the pointer -------------------------------------------------
      if (finePointer && !reduced) {
        $$('[data-tilt]').forEach((card) => {
          card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            card.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
            card.style.setProperty('--rx', `${(-y * 10).toFixed(2)}deg`);
          });
          card.addEventListener('pointerleave', () => {
            card.style.setProperty('--ry', '0deg');
            card.style.setProperty('--rx', '0deg');
          });
        });
      }

      // --- Say hello in English, Spanish and Korean ---------------------------------------------------------------
      const helloWord = $('[data-hello-word]');
      $$('[data-hello]').forEach((btn) => {
        btn.addEventListener('click', () => {
          $$('[data-hello]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
          helloWord.textContent = btn.dataset.hello;
          if (btn.lang) helloWord.setAttribute('lang', btn.lang);
          else helloWord.removeAttribute('lang');
          if (!reduced) pop(helloWord);
        });
      });

      // --- Audience: tap a bar and it's read out underneath ------------------------------------------------------
      const readout = $('[data-readout-out]');
      $$('[data-readout]').forEach((btn) => {
        const show = () => {
          $$('[data-readout]').forEach((b) => b.classList.toggle('is-picked', b === btn));
          readout.textContent = btn.dataset.readout;
          if (!reduced) pop(readout);
        };
        btn.addEventListener('click', show);
        if (finePointer) btn.addEventListener('mouseenter', show);
      });

      // --- Photos: tap to see them bigger --------------------------------------------------------------------------
      const box = $('[data-lightbox]');
      const boxImg = $('[data-lightbox-img]');
      const boxCaption = $('[data-lightbox-caption]');
      if (box && typeof box.showModal === 'function') {
        $$('[data-zoom]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const img = btn.querySelector('img');
            boxImg.src = img.dataset.full || img.currentSrc || img.src;
            boxImg.alt = img.alt;
            boxCaption.textContent = img.alt;
            box.showModal();
          });
        });
        $('[data-lightbox-close]')?.addEventListener('click', () => box.close());
        box.addEventListener('click', (e) => {
          if (e.target === box) box.close();
        });
      } else {
        $$('[data-zoom]').forEach((btn) => (btn.style.cursor = 'default'));
      }

      // --- Contact: everything goes to Michelle --------------------------------------------------------------------
      // Michelle's address is stored in two halves (data-contact-user, data-contact-domain) so simple spam bots don't find it.
      const { contactUser = '', contactDomain = '' } = document.body.dataset;
      const email = contactUser.trim() && contactDomain.trim() ? `${contactUser.trim()}@${contactDomain.trim()}` : '';
      if (email) {
        $$('[data-contact-show]').forEach((show) => {
          const link = document.createElement('a');
          link.href = `mailto:${email}`;
          link.textContent = email;
          show.append(link);
        });
      }
      const notYet = "Michelle's contact details are coming soon. For now, use Copy brief.";
      // [data-contact] is the main button (and Mail's send arrow); [data-contact-link] are the Dynamic Island, alert and tab bar shortcuts.
      $$('[data-contact], [data-contact-link]').forEach((contact) => {
        if (email) {
          contact.href = `mailto:${email}?subject=${encodeURIComponent('Partnership with Andrea & Jeff')}`;
        } else if (contact.hasAttribute('data-contact')) {
          contact.classList.add('is-waiting');
          contact.addEventListener('click', (e) => {
            e.preventDefault();
            toast(notYet);
          });
        }
      });

      // --- Campaign planner -------------------------------------------------------------------------------------------
      const planner = $('[data-planner]');
      if (planner) {
        const summary = $('[data-summary]', planner);
        const brandInput = $('input[name="brand"]', planner);
        const send = $('[data-send]', planner);
        const copyBtn = $('[data-copy-brief]', planner);

        const picked = (group) => $$(`[data-group="${group}"] input:checked`, planner);
        const words = (list) => (list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
        // Lowercase a topic for the middle of a sentence, but keep names like Christmas capitalized.
        const lower = (s) => (/^(Christmas|New Year)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

        const read = () => {
          const where = picked('where').map((i) => i.value);
          const what = picked('what').map((i) => i.value);
          const whenInput = picked('when')[0];
          return {
            where,
            what,
            when: whenInput?.value ?? '',
            whenLabel: whenInput?.nextElementSibling?.textContent ?? '',
            brand: brandInput.value.trim(),
          };
        };

        const sentence = ({ where, what, when, brand }) => {
          if (!where.length) return 'Pick at least one platform.';
          if (!what.length) return 'Pick what the content should be about.';
          const start = brand ? `${brand}: a` : 'A';
          return `${start} ${words(what.map(lower))} campaign on ${words(where)}, ${when}.`;
        };

        const brief = (p) =>
          [
            'Hi Michelle,',
            '',
            `${p.brand || 'We'} would like to talk about a campaign with Andrea & Jeff (@andreayjeff).`,
            '',
            `Platforms: ${p.where.join(', ') || 'to discuss'}`,
            `Content: ${p.what.join(', ') || 'to discuss'}`,
            `Timing: ${p.whenLabel || 'to discuss'}`,
            '',
            "(Sent from Andrea & Jeff's website)",
          ].join('\n');

        const update = (animate = true) => {
          const p = read();
          summary.textContent = sentence(p);
          if (animate && !reduced) pop(summary);
          const ready = p.where.length && p.what.length;
          if (email) {
            const subject = `Campaign idea for Andrea & Jeff${p.brand ? ` (${p.brand})` : ''}`;
            send.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(brief(p))}`;
          }
          send.classList.toggle('is-waiting', !email || !ready);
          copyBtn.disabled = !ready;
        };

        planner.addEventListener('change', () => update());
        brandInput.addEventListener('input', () => update(false));
        send.addEventListener('click', (e) => {
          const p = read();
          if (!p.where.length || !p.what.length) {
            e.preventDefault();
            toast('Pick at least one platform and one topic first.');
          } else if (!email) {
            e.preventDefault();
            toast(notYet);
          }
        });
        copyBtn.addEventListener('click', async () => {
          const text = brief(read());
          try {
            await navigator.clipboard.writeText(text);
            toast('Brief copied. Paste it into an email to Michelle.');
          } catch {
            const area = document.createElement('textarea');
            area.value = text;
            area.style.cssText = 'position:fixed;opacity:0';
            document.body.append(area);
            area.select();
            const ok = document.execCommand('copy');
            area.remove();
            toast(ok ? 'Brief copied. Paste it into an email to Michelle.' : 'Copying didn’t work in this browser.');
          }
        });
        update(false);
      }
    } catch (err) {
      showAll();
      throw err;
    }
  });
})();
