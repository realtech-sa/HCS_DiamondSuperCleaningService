/* ==========================================================
   Site script — WhatsApp-based booking website
   Business data lives in js/site.js (window.SITE).
   Bangla text lives in js/i18n.js (window.SITE_BN / SITE_BN_DATA).
   ========================================================== */
(() => {
  'use strict';

  const SITE = window.SITE;
  const { WA_NUMBER, BRAND, SERVICES, PAIRS = {}, AREAS = [] } = SITE;
  const STORE_KEY = `${SITE.ID}-lang`;

  const waLink = (msg) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Loader ---------- */
  window.addEventListener('load', () => setTimeout(() => $('#loader')?.classList.add('is-done'), 250));
  setTimeout(() => $('#loader')?.classList.add('is-done'), 2500); // fail-safe

  /* ---------- Year ---------- */
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Language (English / বাংলা) ---------- */
  const BN = window.SITE_BN || {};
  const BN_DATA = window.SITE_BN_DATA || { services: {}, pairs: {}, areas: {} };
  const EN_TITLE = document.title;
  let lang = 'en';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    lang = q === 'bn' || q === 'en' ? q : (localStorage.getItem(STORE_KEY) || 'en');
  } catch (e) { /* storage blocked */ }

  const t = (en) => (lang === 'bn' && en in BN ? BN[en] : en);
  const bnDigits = (s) => String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const areaName = (a) => {
    if (lang !== 'bn') return a;
    const m = a.match(/^(.*?)(?:\s(\d+))?$/);
    const base = (BN_DATA.areas || {})[m[1]] || m[1];
    return m[2] ? `${base} ${bnDigits(m[2])}` : base;
  };

  /* ---------- Render services ---------- */
  const grid = $('#servicesGrid');
  let servicesRendered = false;
  const renderServices = () => {
    const revealCls = servicesRendered ? 'reveal is-in' : 'reveal';
    grid.innerHTML = SERVICES.map((s) => {
      const bn = (BN_DATA.services || {})[s.name] || {};
      const isBn = lang === 'bn';
      return `
    <article class="svc ${revealCls}">
      <div class="svc__top">
        <span class="svc__icon"><i class="${s.icon}"></i></span>
        <span class="svc__tag">${isBn && bn.tag ? bn.tag : s.tag}</span>
      </div>
      <h3>${isBn ? s.bn : s.name}</h3>
      <div class="svc__bn">${isBn ? s.name : s.bn}</div>
      <p>${isBn && bn.desc ? bn.desc : s.desc}</p>
      <a class="svc__book" target="_blank" rel="noopener"
         href="${waLink(`Hello ${BRAND}! I want to book: ${s.name}. Please share the price and available time.`)}">
        <i class="ri-whatsapp-line"></i> ${t('Book this service')} <i class="ri-arrow-right-line svc__arrow"></i>
      </a>
    </article>`;
    }).join('');
    servicesRendered = true;
  };

  // Fill service selects (values stay English so WhatsApp messages are consistent)
  const fillSelects = () => {
    $$('select[data-services]').forEach((sel) => {
      const keep = sel.value;
      sel.innerHTML = '';
      sel.add(new Option(t('Choose service'), ''));
      SERVICES.forEach((s) => sel.add(new Option(lang === 'bn' ? s.bn : s.name, s.name)));
      (SITE.EXTRA_OPTIONS || []).forEach((o) => sel.add(new Option(lang === 'bn' ? o.bn : o.name, o.name)));
      sel.add(new Option(t('Other / Multiple services'), 'Other / Multiple services'));
      sel.value = keep;
    });
  };

  /* ---------- Render areas ---------- */
  const renderAreas = () => {
    const el = $('#areas-list');
    if (!el) return;
    el.innerHTML = AREAS.map((a, i) =>
      `<span class="area${i === 0 ? ' area--main' : ''}"><i class="ri-map-pin-2-fill"></i>${areaName(a)}</span>`).join('');
  };

  /* ---------- Translate static text ---------- */
  const originals = new WeakMap();
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const translateStatic = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('script,style,svg,#servicesGrid,#areas-list,#baList,#baTag,#baTitle,select,[data-no-i18n]')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let node;
    while ((node = walker.nextNode())) {
      if (!originals.has(node)) originals.set(node, node.nodeValue);
      const orig = originals.get(node);
      const key = norm(orig);
      if (!key) continue;
      if (lang === 'bn' && key in BN) {
        const lead = orig.match(/^\s*/)[0];
        const trail = orig.match(/\s*$/)[0];
        node.nodeValue = lead + BN[key] + trail;
      } else {
        node.nodeValue = orig;
      }
    }
    $$('[placeholder]').forEach((el) => {
      if (!el.dataset.phEn) el.dataset.phEn = el.placeholder;
      el.placeholder = t(el.dataset.phEn);
    });
    $$('[aria-label]').forEach((el) => {
      if (!el.dataset.alEn) el.dataset.alEn = el.getAttribute('aria-label');
      el.setAttribute('aria-label', t(el.dataset.alEn));
    });
  };

  let renderPairCurrent = () => {};
  const applyLang = (next, initial = false) => {
    lang = next;
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* ignore */ }
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    document.body.classList.toggle('lang-bn', lang === 'bn');
    document.title = lang === 'bn' && BN_DATA.title ? BN_DATA.title : EN_TITLE;
    $$('[data-lang]').forEach((b) => {
      const on = b.dataset.lang === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (!initial) {
      renderServices();
      fillSelects();
      renderAreas();
      renderPairCurrent();
    }
    translateStatic();
  };
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.lang !== lang) applyLang(b.dataset.lang);
  }));

  renderServices();
  fillSelects();
  renderAreas();

  /* ---------- Header: scroll state + active link ---------- */
  const header = $('#header');
  const toTop = $('#toTop');
  const navLinks = $$('.nav a[href^="#"]:not(.btn)');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 10);
    toTop.classList.toggle('is-visible', y > 700);
    let current = null;
    sections.forEach((sec) => { if (sec.getBoundingClientRect().top < 140) current = sec.id; });
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${current}`));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Mobile menu ---------- */
  const burger = $('#burger');
  const nav = $('#nav');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target) && !burger.contains(e.target)) setMenu(false);
  });

  /* ---------- Hero word rotator ---------- */
  const words = $$('#rotator span');
  if (words.length > 1) {
    let wi = 0;
    setInterval(() => {
      const cur = words[wi];
      cur.classList.remove('is-active');
      cur.classList.add('is-out');
      setTimeout(() => cur.classList.remove('is-out'), 500);
      wi = (wi + 1) % words.length;
      words[wi].classList.add('is-active');
    }, 2200);
  }

  /* ---------- Bubbles ---------- */
  const bubbles = $('#bubbles');
  if (bubbles) {
    const count = window.matchMedia('(max-width: 640px)').matches ? 10 : 20;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('span');
      const size = 8 + Math.random() * 38;
      b.style.cssText = `width:${size}px;height:${size}px;left:${Math.random() * 100}%;` +
        `animation-duration:${9 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s;`;
      bubbles.appendChild(b);
    }
  }

  /* ---------- Before/After sliders ---------- */
  const initBA = (el) => {
    const range = $('.ba__range', el);
    const set = (v) => el.style.setProperty('--pos', `${v}%`);
    range.addEventListener('input', () => { el.dataset.touched = '1'; set(range.value); });
    set(range.value);

    if (el.hasAttribute('data-autoplay')) {
      // Gentle sweep to show the effect until the user interacts
      let ph = 0, raf;
      const tick = () => {
        if (el.dataset.touched) return cancelAnimationFrame(raf);
        ph += 0.012;
        const v = 50 + Math.sin(ph) * 32;
        range.value = v; set(v);
        raf = requestAnimationFrame(tick);
      };
      setTimeout(() => { raf = requestAnimationFrame(tick); }, 900);
      ['pointerdown', 'touchstart'].forEach((ev) => el.addEventListener(ev, () => { el.dataset.touched = '1'; }, { passive: true }));
    }
  };
  $$('[data-ba]').forEach(initBA);

  /* ---------- Before/After tabs ---------- */
  const baBig = $('#baBig');
  const pairKeys = Object.keys(PAIRS);
  if (baBig && pairKeys.length) {
    let currentPair = pairKeys[0];
    const fitRatio = (p) => Math.min(2, Math.max(0.8, p.ratio || 1.2));
    const renderPair = (key) => {
      currentPair = key;
      const p = PAIRS[key];
      const v = lang === 'bn' && (BN_DATA.pairs || {})[key] ? BN_DATA.pairs[key] : p;
      $('#baTag').textContent = v.tag;
      $('#baTitle').textContent = v.title;
      $('#baList').innerHTML = v.list.map((li) => `<li>${li}</li>`).join('');
      $('#baBook').href = waLink(`Hello ${BRAND}! I saw your ${p.tag} result and want to book: ${p.service}.`);
    };
    renderPairCurrent = () => renderPair(currentPair);
    $$('#baTabs .tab').forEach((tab) => tab.addEventListener('click', () => {
      if (tab.classList.contains('is-active')) return;
      $$('#baTabs .tab').forEach((x) => { x.classList.remove('is-active'); x.setAttribute('aria-selected', 'false'); });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      const key = tab.dataset.pair;
      const p = PAIRS[key];
      baBig.classList.add('is-swapping');
      setTimeout(() => {
        $('.ba__img', baBig).src = p.after;
        $('.ba__before img', baBig).src = p.before;
        baBig.style.aspectRatio = fitRatio(p);
        const r = $('.ba__range', baBig); r.value = 50; baBig.style.setProperty('--pos', '50%');
        renderPair(key);
        setTimeout(() => baBig.classList.remove('is-swapping'), 60);
      }, 250);
    }));
    baBig.style.aspectRatio = fitRatio(PAIRS[currentPair]);
    renderPair(currentPair);
  }
  applyLang(lang, true);

  /* ---------- Modal (videos + lightbox) ---------- */
  const modal = $('#modal');
  const modalBody = $('#modalBody');
  let lastFocus = null;
  const openModal = (html) => {
    lastFocus = document.activeElement;
    modalBody.innerHTML = html;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('#modalClose').focus();
  };
  const closeModal = () => {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    $('video', modalBody)?.pause();
    setTimeout(() => { modalBody.innerHTML = ''; }, 300);
    lastFocus?.focus?.();
  };
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  $$('[data-video]').forEach((card) => card.addEventListener('click', (e) => {
    e.preventDefault();
    openModal(`<video src="${card.dataset.video}" controls autoplay playsinline></video>`);
  }));
  $$('[data-lightbox]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    openModal(`<img src="${a.getAttribute('href')}" alt="${$('img', a).alt}" />`);
  }));

  // Hover-preview videos on desktop
  if (window.matchMedia('(hover: hover)').matches) {
    $$('.video-card').forEach((card) => {
      const v = $('video', card);
      if (!v) return;
      card.addEventListener('mouseenter', () => { v.play().catch(() => {}); });
      card.addEventListener('mouseleave', () => { v.pause(); });
    });
  }

  /* ---------- WhatsApp forms ---------- */
  const validate = (form) => {
    let ok = true;
    $$('[required]', form).forEach((input) => {
      const field = input.closest('.field');
      const bad = !input.value.trim();
      field.classList.toggle('is-invalid', bad);
      if (bad && ok) { input.focus(); ok = false; }
    });
    return ok;
  };
  $$('.field input, .field select').forEach((i) =>
    i.addEventListener('input', () => i.closest('.field').classList.remove('is-invalid')));

  const line = (label, v) => (v && v.trim() ? `• ${label}: ${v.trim()}\n` : '');

  $('#quoteForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    if (!validate(f)) return;
    const d = Object.fromEntries(new FormData(f));
    const msg = `Hello ${BRAND}! I'd like a price quotation.\n\n` +
      line('Service', d.service) + line('Size', d.size ? `${d.size} sq ft` : '') +
      line('Rooms/units', d.rooms) + line('Area', d.area) + line('Phone', d.phone) +
      `\nPlease share the price. Thank you!`;
    window.open(waLink(msg), '_blank', 'noopener');
  });

  $('#bookingForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    if (!validate(f)) return;
    const d = Object.fromEntries(new FormData(f));
    const msg = `Hello ${BRAND}! I want to book a cleaning service.\n\n` +
      line('Name', d.name) + line('Phone', d.phone) + line('Service', d.service) +
      line('Area', d.area) + line('Preferred date', d.date) + line('Size/rooms', d.size) +
      line('Details', d.notes) + `\nPlease confirm availability and price.`;
    window.open(waLink(msg), '_blank', 'noopener');
  });

  // Don't allow past dates
  const dateInput = $('#bookingForm input[type="date"]');
  if (dateInput) {
    const d = new Date();
    dateInput.min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /* ---------- Count-up stats ---------- */
  const countUp = (el) => {
    const end = parseFloat(el.dataset.count);
    const dec = (el.dataset.count.split('.')[1] || '').length;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1400);
      const v = end * (1 - Math.pow(1 - k, 3));
      el.textContent = v.toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      $$('[data-count]', en.target).forEach(countUp);
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => {
    const sibs = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
    const idx = sibs.indexOf(el);
    if (idx > 0) el.style.transitionDelay = `${Math.min(idx, 6) * 70}ms`;
    io.observe(el);
  });

  /* ---------- WhatsApp tip nudge ---------- */
  const wa = $('.wa-float');
  setTimeout(() => { wa.classList.add('show-tip'); setTimeout(() => wa.classList.remove('show-tip'), 4000); }, 6000);
})();
