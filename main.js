(() => {
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero entrance ---------- */
  const startHero = () => requestAnimationFrame(() => body.classList.add('loaded'));

  /* ---------- opening · שטח · מחיר · מיצוי ----------
     Figma prototype: each frame waits 1s (AFTER_DELAY), then Smart Animate 0.7s ease-in-out
     to the next: שטח → מחיר → מיצוי → site. Shown once per browser session. */
  const intro = document.getElementById('intro');
  const HOLD = 1000, MOVE = 700;
  let seen = null; try { seen = sessionStorage.getItem('introSeen'); } catch (e) {}
  const forced = /[?&]intro\b/.test(location.search);

  const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = res; i.src = src; });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  if (!intro || reduce || (seen && !forced)) {
    root.classList.add('no-intro');
    const heroImg = document.querySelector('.hero__band img');
    if (heroImg && !heroImg.complete) {
      heroImg.addEventListener('load', startHero, { once: true });
      setTimeout(startHero, 1200);
    } else startHero();
  } else {
    root.classList.add('intro-lock');
    const words = [...intro.querySelectorAll('.intro__word')];
    const num = intro.querySelector('.intro__n');
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
      intro.classList.add('is-done');
      root.classList.remove('intro-lock');
      scrollTo(0, 0);
      setTimeout(startHero, 250);
      setTimeout(() => intro.remove(), MOVE + 100);
    };
    intro.querySelector('.intro__skip').addEventListener('click', finish);
    addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(); });

    (async () => {
      // don't start until the fonts and the word images are ready (max 2.5s)
      await Promise.race([
        Promise.all([document.fonts.ready, ...['assets/intro-shetach.jpg', 'assets/model-talk.png', 'assets/intro-mitzui.jpg', 'assets/hero-band.png'].map(loadImg)]),
        wait(2500),
      ]);
      for (let i = 0; i < words.length; i++) {
        if (finished) return;
        if (i > 0) words[i - 1].classList.replace('is-in', 'is-out');
        num.style.opacity = 0;
        setTimeout(() => { num.textContent = String(i + 1).padStart(2, '0'); num.style.opacity = 1; }, MOVE / 2);
        words[i].classList.add('is-in');
        await wait(MOVE + HOLD);
      }
      if (finished) return;
      words[words.length - 1].classList.replace('is-in', 'is-out');
      await wait(MOVE * 0.6);
      finish();
    })();
  }

  /* ---------- scroll reveals ---------- */
  // clip-path hides .reveal-img from IntersectionObserver, so watch its parent instead
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (el.classList.contains('reveal')) el.classList.add('in');
      el.querySelectorAll(':scope > .reveal-img').forEach((img) => img.classList.add('in'));
      if (el.classList.contains('founders')) setTimeout(() => el.classList.add('in-float'), 1600);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  new Set([...document.querySelectorAll('.reveal-img')].map((el) => el.parentElement)).forEach((p) => io.observe(p));

  /* ---------- hero parallax ---------- */
  const band = document.querySelector('.hero__band');
  const hero = document.querySelector('.hero');
  if (band && !reduce) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = scrollY;
        if (y < hero.offsetHeight) band.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
        ticking = false;
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- menu ---------- */
  const menuBtn = document.getElementById('menuBtn');
  const nav = document.getElementById('nav');
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.setAttribute('aria-hidden', String(!open));
    menuBtn.querySelector('.menu-btn__label').textContent = open ? 'סגירה' : 'תפריט';
  };
  menuBtn.addEventListener('click', () => {
    setMenu(true);
    setTimeout(() => nav.querySelector('.nav__close').focus(), 50);
  });
  nav.querySelectorAll('[data-close]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- campaigns · tilted band ---------- */
  const TYPES = {
    dinner:   { label: 'דינר',         cls: 'ccard__type--dinner' },
    standing: { label: 'הוראות קבע',   cls: 'ccard__type--standing' },
    crowd:    { label: 'גיוס המונים',  cls: 'ccard__type--crowd' },
  };
  // Replace with real campaigns: { type, live, name, logo? }
  const CAMPAIGNS = [
    { type: 'dinner',   live: true,  name: 'שם המוסד' },
    { type: 'standing', live: false, name: 'שם המוסד' },
    { type: 'crowd',    live: false, name: 'שם המוסד' },
    { type: 'dinner',   live: true,  name: 'שם המוסד' },
    { type: 'standing', live: false, name: 'שם המוסד' },
    { type: 'crowd',    live: false, name: 'שם המוסד' },
    { type: 'dinner',   live: true,  name: 'שם המוסד' },
  ];

  const track = document.getElementById('tiltTrack');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const card = (c) => `
    <article class="ccard">
      <div class="ccard__logo">${c.logo ? `<img src="${esc(c.logo)}" alt="" loading="lazy">` : 'לוגו המוסד'}</div>
      <div class="ccard__meta">
        <span class="ccard__type ${TYPES[c.type].cls}">${TYPES[c.type].label}</span>
        <span class="ccard__st ${c.live ? 'ccard__st--live' : ''}"><i></i>${c.live ? 'פעיל' : 'הסתיים'}</span>
      </div>
      <h3 class="ccard__name">${esc(c.name)}</h3>
    </article>`;

  const render = (filter) => {
    let list = CAMPAIGNS.filter((c) => filter === 'all' || c.type === filter);
    // fill one "lap" wide enough for the screen, with an even count so the zig-zag continues seamlessly
    let lap = [];
    while (lap.length < 10) lap = lap.concat(list);
    if (lap.length % 2) lap = lap.concat(list[0]);
    track.innerHTML = lap.concat(lap).map(card).join('');
    track.style.setProperty('--dur', `${lap.length * 6}s`);
  };
  render('all');

  document.querySelectorAll('.filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('is-active')) return;
      document.querySelectorAll('.filter').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      track.classList.add('is-switching');
      setTimeout(() => { render(btn.dataset.filter); track.classList.remove('is-switching'); }, 350);
    });
  });

  /* ---------- "talk to us about X" preselects the campaign type ---------- */
  document.querySelectorAll('.plink[data-type]').forEach((a) => {
    a.addEventListener('click', () => {
      const r = document.querySelector(`.ctype input[value="${a.dataset.type}"]`);
      if (r) r.checked = true;
    });
  });

  /* ---------- contact form ---------- */
  const form = document.getElementById('contactForm');
  const msg = form.querySelector('.form__msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('input[required]').forEach((inp) => {
      const bad = !inp.value.trim() || (inp.type === 'tel' && inp.value.replace(/\D/g, '').length < 9);
      inp.closest('.field').classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) {
      msg.className = 'form__msg';
      msg.textContent = 'נא למלא שם וטלפון תקין.';
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    // TODO: send `data` to the real endpoint (CRM / email service)
    console.info('lead', data);
    msg.className = 'form__msg ok';
    msg.textContent = 'תודה! נחזור אליכם בהקדם.';
    form.reset();
  });
  form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-invalid'));
})();
