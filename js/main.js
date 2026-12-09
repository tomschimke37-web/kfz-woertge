{
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* Jahr im Footer */
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* Betriebsferien-Hinweis: nur bis 03.01.2027 zeigen, schließbar */
  const notice = $('#notice');
  if (notice) {
    const end = new Date(2027, 0, 4);
    let hidden = false;
    try { hidden = localStorage.getItem('notice-ferien-2026') === '1'; } catch (e) {}
    if (new Date() >= end || hidden) notice.remove();
    else $('button', notice).addEventListener('click', () => {
      notice.remove();
      try { localStorage.setItem('notice-ferien-2026', '1'); } catch (e) {}
    });
  }

  /* Hero-Einstieg: Foto zoomt beim Laden sanft auf */
  const hero = $('.hero');
  requestAnimationFrame(() => requestAnimationFrame(() => hero && hero.style.setProperty('--in', 1)));

  /* Mobiles Menü */
  const nav = $('#nav'), menuBtn = $('.menu-btn');
  const closeMenu = () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Menü öffnen'); document.body.style.overflow = ''; };
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    document.body.style.overflow = open ? 'hidden' : '';
  });
  $$('#menu a').forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menuBtn.focus(); } });

  /* Reveal beim Scrollen */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: .14, rootMargin: '0px 0px -6% 0px' });
  $$('.rv, .hv-visual').forEach(el => io.observe(el));

  /* Aktiver Menüpunkt */
  const links = $$('#menu a');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* Statement: Wörter leuchten nacheinander auf */
  const stmt = $('[data-words]');
  let words = [];
  if (stmt) {
    const wrapWords = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.append(t);
            else { const s = document.createElement('span'); s.className = 'w' + (node.classList && node.classList.contains('acc') ? ' acc' : ''); s.textContent = t; frag.append(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) { n.style.fontStyle = 'normal'; wrapWords(n); }
      });
    };
    wrapWords(stmt);
    words = $$('.w', stmt);
    if (reduce) words.forEach(w => w.classList.add('on'));
  }

  /* Zertifizierungen: horizontal gepinnt auf Desktop, Wischen auf Mobil */
  const certs = $('.certs'), track = $('#certs-track');
  let pinMode = false;
  const setupCerts = () => {
    if (!certs) return;
    pinMode = !reduce && innerWidth > 900;
    certs.classList.toggle('static', !pinMode);
    if (pinMode) {
      track.style.transform = '';
      const dist = Math.max(0, track.scrollWidth - innerWidth);
      certs.style.height = (innerHeight + dist) + 'px';
      certs.dataset.dist = dist;
    } else {
      certs.style.height = '';
      track.style.transform = '';
    }
  };
  $$('.cert-nav button').forEach(b => b.addEventListener('click', () => {
    const w = $('.cert', track).getBoundingClientRect().width + 20;
    track.scrollBy({ left: w * Number(b.dataset.dir), behavior: reduce ? 'auto' : 'smooth' });
  }));
  track && track.addEventListener('keydown', e => {
    if (pinMode) return;
    if (e.key === 'ArrowRight') track.scrollBy({ left: 300, behavior: 'smooth' });
    if (e.key === 'ArrowLeft') track.scrollBy({ left: -300, behavior: 'smooth' });
  });

  /* Ein Scroll-Loop für alles Scroll-Abhängige */
  const bar = $('.progress'), portrait = $('.portrait img'), callbar = $('#callbar');
  let lastY = scrollY, ticking = false;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const onScroll = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    root.style.setProperty('--sp', clamp(y / (document.documentElement.scrollHeight - vh)));
    bar.style.setProperty('--sp', clamp(y / (document.documentElement.scrollHeight - vh)));

    /* Navigation beim Runterscrollen ausblenden */
    if (!nav.classList.contains('open')) nav.classList.toggle('hide', y > lastY && y > 400);
    lastY = y;
    if (callbar) callbar.classList.toggle('show', y > vh * .7);

    if (reduce) return;
    if (hero) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--hp', clamp(-r.top / r.height).toFixed(4));
    }
    if (words.length) {
      const r = stmt.getBoundingClientRect();
      const p = clamp((vh * .82 - r.top) / (r.height + vh * .35));
      const n = Math.round(p * words.length * 1.08);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }
    if (portrait) {
      const r = portrait.getBoundingClientRect();
      portrait.style.setProperty('--pp', clamp((r.top - vh / 2) / vh, -1, 1).toFixed(3));
    }
    if (pinMode) {
      const r = certs.getBoundingClientRect();
      const dist = Number(certs.dataset.dist || 0);
      const p = clamp(-r.top / Math.max(1, certs.offsetHeight - vh));
      track.style.transform = `translate3d(${-p * dist}px,0,0)`;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { setupCerts(); onScroll(); });
  addEventListener('load', () => { setupCerts(); onScroll(); });
  setupCerts(); onScroll();

  /* Lichtkegel folgt der Maus auf den Karten */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  /* Live-Status: geöffnet / geschlossen (Zeit in Deutschland) */
  const statusEls = $$('.js-status');
  if (statusEls.length) {
    const update = () => {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hour12: false })
        .formatToParts(new Date()).map(p => [p.type, p.value]));
      const day = parts.weekday.replace('.', '');
      const mins = Number(parts.hour) * 60 + Number(parts.minute);
      const dateNum = Number(parts.year + parts.month + parts.day);
      const ferien = dateNum >= 20261224 && dateNum <= 20270103;
      const workday = ['Mo', 'Di', 'Mi', 'Do', 'Fr'].includes(day);
      const open = !ferien && workday && mins >= 480 && mins < 1020;
      const days = ['So','Mo','Di','Mi','Do','Fr','Sa'], idx = days.indexOf(day);
      let next = '';
      if (!open && !ferien) {
        if (workday && mins < 480) next = 'öffnet heute um 8 Uhr';
        else { const nd = idx >= 5 || idx === 0 ? 'Mo' : (idx === 4 ? 'Fr' : days[idx + 1]); next = (idx >= 1 && idx <= 4 ? 'öffnet morgen' : 'öffnet ' + nd) + ' um 8 Uhr'; }
      }
      const txt = ferien ? 'Betriebsferien · ab 04.01. wieder da' : open ? 'Jetzt geöffnet · bis 17 Uhr' : 'Geschlossen · ' + next;
      statusEls.forEach(el => { el.classList.remove('open','closed'); el.classList.add(open ? 'open' : 'closed'); el.textContent = txt; });
    };
    update(); setInterval(update, 60000);
  }
}

/* Bewertungen: Laufband anhalten + Sternwert hochzählen */
{
  const sec = document.querySelector('.reviews');
  const btn = document.querySelector('.rev-pause');
  if (btn) btn.addEventListener('click', () => {
    const p = sec.classList.toggle('paused');
    btn.setAttribute('aria-pressed', String(p));
    btn.textContent = p ? 'Laufband fortsetzen' : 'Laufband anhalten';
  });
  const sc = document.querySelector('.score');
  if (sc && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; o.disconnect();
      const t0 = performance.now(), end = 4.9;
      const step = t => { const k = Math.min(1, (t - t0) / 1400), v = end * (1 - Math.pow(1 - k, 3));
        sc.textContent = v.toFixed(1).replace('.', ','); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: .6 });
    o.observe(sc);
  }
}

/* Route: auf iPhone/iPad Apple Karten, sonst Google Maps (öffnet die App, wenn installiert) */
{
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) {
    const apple = 'https://maps.apple.com/?daddr=' + encodeURIComponent('Engelbert-Wörz-Straße 5, 64354 Reinheim') + '&q=' + encodeURIComponent('KFZ-Meisterwerkstatt Max Wörtge') + '&dirflg=d';
    document.querySelectorAll('a[data-route]').forEach(a => { a.href = apple; });
  }
}
