// Andrea & Jeff website: the Christmas extras. Runs only while <html> has the "holiday" class (set in index.html:
// 1 December – 6 January by default). The greeting in three languages and the countdown in the Dynamic Island.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('holiday')) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  // What to say, depending on the day.
  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  const year = now.getFullYear();
  const greetings =
    month === 0
      ? [
          ['Happy New Year from Andrea & Jeff', 'en'],
          ['¡Feliz Año Nuevo!', 'es'],
          ['새해 복 많이 받으세요', 'ko'],
        ]
      : day > 25
        ? [
            ['Happy holidays from Andrea & Jeff', 'en'],
            ['¡Felices fiestas!', 'es'],
            ['즐거운 연말 보내세요', 'ko'],
          ]
        : [
            ['Merry Christmas from Andrea & Jeff', 'en'],
            ['¡Feliz Navidad!', 'es'],
            ['메리 크리스마스', 'ko'],
          ];

  const daysUntil = (y, m, d) => Math.round((new Date(y, m, d) - new Date(year, month, day)) / 86400000);
  const countdown = () => {
    if (month === 0) return `Happy ${year}!`;
    if (day < 24) {
      const n = daysUntil(year, 11, 25);
      return `${n} days to Christmas`;
    }
    if (day === 24) return 'Christmas Eve';
    if (day === 25) return 'Merry Christmas!';
    const n = daysUntil(year + 1, 0, 1);
    return n === 1 ? '1 day to ' + (year + 1) : `${n} days to ${year + 1}`;
  };

  const countdownShort = () => {
    if (month === 0) return String(year);
    if (day < 24) return `${daysUntil(year, 11, 25)}d 🎄`;
    if (day === 24) return 'Eve 🎄';
    if (day === 25) return 'Xmas 🎄';
    return `${daysUntil(year + 1, 0, 1)}d ✨`;
  };

  document.addEventListener('DOMContentLoaded', () => {
    // --- Notification: rotate the greeting through English, Spanish and Korean -------------------------------------
    const greetingBox = $('[data-greeting-box]');
    const greetingEl = $('[data-greeting]');
    if (greetingBox && greetingEl) {
      // Screen readers get the whole greeting once, not a new announcement every few seconds.
      greetingBox.setAttribute('aria-live', 'off');
      greetingBox.setAttribute('aria-label', greetings.map((g) => g[0]).join(' · '));
      let i = 0;
      const show = () => {
        const [text, lang] = greetings[i];
        greetingEl.textContent = text;
        greetingEl.setAttribute('lang', lang);
        greetingEl.setAttribute('aria-hidden', 'true');
        if (!reduced) {
          greetingEl.classList.remove('is-swap');
          void greetingEl.offsetWidth;
          greetingEl.classList.add('is-swap');
        }
      };
      show();
      if (!reduced) {
        setInterval(() => {
          i = (i + 1) % greetings.length;
          show();
        }, 3800);
      }
    }
    $$('[data-countdown]').forEach((el) => (el.textContent = countdown()));
    // The Dynamic Island has room for a few characters only.
    $$('[data-countdown-short]').forEach((el) => (el.textContent = countdownShort()));
  });
})();
