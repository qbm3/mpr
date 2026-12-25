(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll ---------- */
  let lenis;
  if (!calm) {
    lenis = new Lenis({ lerp: .12 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const nav = $('.nav');
  let hold;
  const goTo = target => {
    // The partnerships section is held in place while it scrolls, so aim for the start of that hold.
    const y = typeof target === 'number' ? target
      : hold && target.id === 'partnerships' ? hold.start + 1
      : target.getBoundingClientRect().top + scrollY - nav.offsetHeight + 1;
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo(0, y);
  };

  /* ---------- Navigation ---------- */
  const panel = $('.nav__panel'), toggle = $('.nav__toggle'), items = $$('.nav__item').filter(i => $('.nav__sub', i));
  const hovers = matchMedia('(hover: hover) and (min-width: 1101px)');
  const openItem = item => items.forEach(i => {
    i.classList.toggle('is-open', i === item);
    $('button', i).setAttribute('aria-expanded', i === item);
  });
  const setPanel = open => {
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    if (!open) openItem();
  };
  toggle.addEventListener('click', () => setPanel(!panel.classList.contains('is-open')));
  items.forEach(i => {
    // A mouse opens the menu by hovering, so its click must not close it again.
    $('button', i).addEventListener('click', e => openItem(i.classList.contains('is-open') && !(hovers.matches && e.detail) ? null : i));
    i.addEventListener('mouseenter', () => hovers.matches && openItem(i));
    i.addEventListener('mouseleave', () => hovers.matches && openItem());
    i.addEventListener('focusout', e => hovers.matches && !i.contains(e.relatedTarget) && openItem());
  });
  const stick = () => nav.classList.toggle('is-stuck', scrollY > 40);
  addEventListener('scroll', stick, { passive: true });
  stick();

  /* ---------- Search this page ---------- */
  const search = $('.search'), box = $('input', search), list = $('.search__list');
  const places = [];
  $$('main h2:not(.about__text), .policy h3 button, .energy h3, .news__title, .report__name, .pcard h3').forEach(el => {
    const text = el.textContent.replace(/\[ 0 \d \]/, '').trim();
    places.push({ text, el });
  });
  $$('.agencies img').forEach(el => places.push({ text: el.alt, el }));
  const showResults = () => {
    const q = box.value.trim().toLowerCase();
    list.replaceChildren();
    list.hidden = !q;
    if (!q) return;
    const hits = places.filter(p => p.text.toLowerCase().includes(q)).slice(0, 6);
    hits.forEach(({ text, el }) => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '#';
      a.textContent = text.length > 60 ? text.slice(0, 58) + '…' : text;
      a.addEventListener('click', e => { e.preventDefault(); visit(el); });
      li.append(a);
      list.append(li);
    });
    if (!hits.length) list.innerHTML = '<li><span>No matches on this page</span></li>';
  };
  const visit = el => {
    list.hidden = true;
    box.value = '';
    box.blur();
    setPanel(false);
    const policy = el.closest('.policy'), card = el.closest('.pcard');
    if (policy) return visitPolicy(policy);
    if (card) return showPartner($$('.pcard').indexOf(card));
    goTo(el.closest('article, .report, li') || el.closest('section'));
  };
  box.addEventListener('input', showResults);
  box.addEventListener('focus', showResults);
  search.addEventListener('submit', e => { e.preventDefault(); $('a', list)?.click(); });
  document.addEventListener('click', e => search.contains(e.target) || (list.hidden = true));

  /* ---------- Hero pictures ---------- */
  const slides = $$('.hero__slide'), dots = $$('.hero__dots button');
  let slide = 2, slideTimer;
  const showSlide = n => {
    slide = n;
    slides.forEach((s, i) => s.classList.toggle('is-on', i === n));
    dots.forEach((d, i) => { d.classList.toggle('is-on', i === n); d.setAttribute('aria-current', i === n); });
    slideTimer?.kill();
    const bar = $('i', dots[n]);
    if (calm) return bar.style.setProperty('--p', 1);
    gsap.fromTo($('img', slides[n]), { scale: 1.12 }, { scale: 1, duration: 8.5, ease: 'power1.out', overwrite: true });
    slideTimer = gsap.fromTo(bar, { '--p': 0 }, { '--p': 1, duration: 7, ease: 'none', onComplete: () => showSlide((n + 1) % slides.length) });
  };
  dots.forEach((d, i) => d.addEventListener('click', () => showSlide(i)));
  showSlide(2);
  if (!calm) ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: s => s.isActive ? slideTimer.play() : slideTimer.pause() });

  /* ---------- Policies ---------- */
  const policies = $$('.policy'), pics = $$('.policies__pics img');
  let policyTimer, policyHeld = calm, policySeen = false;
  const showPolicy = n => {
    policies.forEach((p, i) => {
      p.classList.toggle('is-on', i === n);
      $('button', p).setAttribute('aria-expanded', i === n);
    });
    pics.forEach((p, i) => p.classList.toggle('is-on', i === n));
    policyTimer?.kill();
    const bar = $('.policy__bar i', policies[n]);
    if (policyHeld) return bar.style.setProperty('--p', 1);
    policyTimer = gsap.fromTo(bar, { '--p': 0 }, { '--p': 1, duration: 7, ease: 'none', paused: !policySeen, onComplete: () => showPolicy((n + 1) % policies.length) });
  };
  // Once someone picks a policy it stays open.
  const pickPolicy = n => { policyHeld = true; showPolicy(n); };
  policies.forEach((p, i) => $('button', p).addEventListener('click', () => pickPolicy(i)));
  function visitPolicy(p) {
    pickPolicy(policies.indexOf(p));
    goTo($('.policies'));
  }
  showPolicy(0);
  new IntersectionObserver(([e]) => {
    policySeen = e.isIntersecting;
    if (!policyHeld) policySeen ? policyTimer.play() : policyTimer.pause();
  }, { threshold: .4 }).observe($('.policies'));
  const list2 = $('.policies__list');
  list2.addEventListener('mouseenter', () => policyHeld || policyTimer.pause());
  list2.addEventListener('mouseleave', () => policyHeld || policyTimer.play());

  /* ---------- Partnerships: the active card moves along the tabs while the section is held ---------- */
  const tabs = $$('.ptab'), cards = $$('.pcard');
  let partner = 0;
  const setPartner = n => {
    partner = n;
    tabs.forEach((t, i) => { t.classList.toggle('is-on', i === n); t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
    cards.forEach((c, i) => c.classList.toggle('is-on', i === n));
  };
  function showPartner(n) {
    if (hold) goTo(hold.start + (hold.end - hold.start) * (n + .5) / tabs.length);
    else if (innerWidth <= 900) { goTo($('.partners')); $('.partners__stage').scrollTo({ left: cards[n].offsetLeft - cards[0].offsetLeft, behavior: 'smooth' }); }
    else { setPartner(n); goTo($('.partners')); }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => hold ? showPartner(i) : setPartner(i));
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const n = (i + step + tabs.length) % tabs.length;
      tabs[n].focus({ preventScroll: true });
      tabs[n].click();
    });
  });
  setPartner(0);

  /* ---------- Links inside the page ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id.length > 1 && $(id);
    if (!el || a.classList.contains('skip')) return;
    e.preventDefault();
    setPanel(false);
    openItem();
    if (el.classList.contains('policy')) return visitPolicy(el);
    goTo(id === '#top' ? 0 : el);
  }));

  /* ---------- Pictures and stories ---------- */
  const viewer = $('.viewer');
  $$('[data-open]').forEach(b => b.addEventListener('click', () => {
    const title = $('.news__title', b), img = $('img', viewer);
    img.src = $('img', b).src;
    img.alt = title ? '' : $('img', b).alt;
    $('.viewer__text').hidden = !title;
    if (title) {
      $('.viewer__date').textContent = $('.news__meta', b).firstElementChild.textContent;
      $('h3', viewer).textContent = title.textContent;
      $('.viewer__copy').textContent = $('.news__text', b).textContent;
    }
    viewer.showModal();
    lenis?.stop();
  }));
  $('.viewer__close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => e.target === viewer && viewer.close());
  viewer.addEventListener('close', () => lenis?.start());

  /* ---------- Reports ---------- */
  const toast = $('.toast');
  let toastTimer;
  const say = text => {
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 3200);
  };
  const closeMenus = except => $$('.report__more').forEach(b => {
    if (b === except) return;
    b.setAttribute('aria-expanded', false);
    b.nextElementSibling.hidden = true;
  });
  $$('.report').forEach(r => {
    const more = $('.report__more', r), menu = $('.report__menu', r), name = $('.report__name', r).textContent;
    $('.report__get', r).addEventListener('click', () => {
      r.classList.remove('is-done');
      void r.offsetWidth;
      r.classList.add('is-done');
      say('No file is attached to this report yet.');
    });
    more.addEventListener('click', () => {
      closeMenus(more);
      menu.hidden = !menu.hidden;
      more.setAttribute('aria-expanded', !menu.hidden);
    });
    menu.addEventListener('click', async e => {
      closeMenus();
      if (e.target.dataset.act === 'contact') {
        $('.form textarea').value = `Please send me a copy of the ${name}.`;
        return goTo($('.contact'));
      }
      try {
        await navigator.clipboard.writeText(location.href.split('#')[0] + '#reports');
        say('Link copied.');
      } catch { say('The link could not be copied.'); }
    });
  });
  document.addEventListener('click', e => e.target.closest('.report__acts') || closeMenus());
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closeMenus();
    setPanel(false);
    list.hidden = true;
  });

  /* ---------- Contact form: checks the fields, sends nothing ---------- */
  const form = $('.form'), note = $('.form__note');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = $$('input, textarea', form).filter(f => {
      const wrong = !f.value.trim() || !f.checkValidity();
      f.classList.toggle('is-bad', wrong);
      f.setAttribute('aria-invalid', wrong);
      return wrong;
    });
    if (bad.length) {
      note.textContent = bad[0].name === 'email' && bad[0].value.trim() ? 'Enter a full email address, such as name@example.com.' : 'Fill in the highlighted fields.';
      return bad[0].focus();
    }
    form.reset();
    note.textContent = 'This page is a design concept, so your message was not sent.';
  });
  form.addEventListener('input', e => { e.target.classList.remove('is-bad'); e.target.removeAttribute('aria-invalid'); });

  /* ---------- Motion ---------- */
  if (calm) return;

  // Wraps each word so that it can move or change colour on its own.
  const words = el => {
    el.innerHTML = el.textContent.trim().split(/ +/).map(w => `<span class="w">${w}</span>`).join(' ');
    const w = $$('.w', el);
    w.forEach(s => s.style.display = 'inline-block');
    return w;
  };

  gsap.from(words($('.hero h1')), { yPercent: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: .05, delay: .15 });
  gsap.from('.hero p, .hero__dots', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: .12, delay: .6 });
  gsap.to('.hero__slides', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: () => `top ${nav.offsetHeight}px`, end: 'bottom top', scrub: true } });

  gsap.from(words($('.about__text')), { opacity: .14, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.about__text', start: 'top 82%', end: 'bottom 55%', scrub: .4 } });
  gsap.fromTo('.about__rig', { y: 60 }, { y: -30, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });

  gsap.fromTo('.stats__bg', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.stats', start: 'top bottom', end: 'bottom top', scrub: true } });
  const stats = gsap.timeline({ scrollTrigger: { trigger: '.stats__panel', start: 'top 72%' } });
  stats.from('.stats__panel', { y: 60, scale: .97, duration: 1, ease: 'power3.out' })
    .from('.stat .label, .stat__num, .stat__text', { y: 26, opacity: 0, duration: .8, ease: 'power3.out', stagger: .05 }, .2)
    .fromTo('.stat', { '--l': 0 }, { '--l': 1, duration: 1.2, ease: 'power3.inOut' }, .2);
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, places = end % 1 ? 1 : 0, v = { n: 0 };
    stats.to(v, { n: end, duration: 1.8, ease: 'power2.out', onUpdate: () => el.textContent = v.n.toFixed(places) }, .3);
  });

  gsap.fromTo('.quote__mark', { yPercent: 14 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.quote', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('.contact__pic > img', { yPercent: -2.5 }, { yPercent: 2.5, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from(words($('.contact h2')), { yPercent: 50, opacity: 0, duration: .9, ease: 'power3.out', stagger: .06, scrollTrigger: { trigger: '.contact h2', start: 'top 80%' } });

  gsap.matchMedia().add('(min-width: 901px)', () => {
    const section = $('.partners');
    hold = ScrollTrigger.create({
      trigger: section,
      // Centres the section when the screen is taller than it, and lines the tabs up under the nav when it is not.
      start: () => {
        const free = innerHeight - nav.offsetHeight - section.offsetHeight;
        return `top ${nav.offsetHeight + (free > 0 ? free / 2 : Math.max(free, -$('.partners__in').offsetHeight * .07))}px`;
      },
      end: () => '+=' + innerHeight * 1.8, pin: true, invalidateOnRefresh: true,
      onUpdate: s => {
        const n = Math.min(tabs.length - 1, Math.floor(s.progress * tabs.length));
        if (n !== partner) setPartner(n);
      }
    });
    return () => { hold = null; };
  });

  // The two rows drift in opposite directions and speed up with the scroll.
  const rows = $$('.media__row').map(el => ({ el, dir: +el.dataset.dir, x: 0, held: false }));
  let mediaSeen = false;
  new IntersectionObserver(([e]) => mediaSeen = e.isIntersecting).observe($('.media__rows'));
  rows.forEach((r, i) => {
    r.set = r.el.firstElementChild;
    // Same starting offsets as the design.
    r.x = -(i ? .0638 : .1596) * r.set.offsetWidth;
    r.el.addEventListener('pointerenter', e => r.held = e.pointerType === 'mouse');
    r.el.addEventListener('pointerleave', () => r.held = false);
    r.el.addEventListener('focusin', () => r.held = true);
    r.el.addEventListener('focusout', () => r.held = false);
    r.speed = 1;
  });
  const drift = (t, dt) => {
    if (!mediaSeen) return;
    rows.forEach(r => {
      const w = r.set.offsetWidth;
      r.speed += ((r.held ? 0 : 1) - r.speed) * .08;
      r.x += r.dir * r.speed * (dt * .04 + Math.abs(lenis.velocity) * .12);
      if (r.x <= -w) r.x += w;
      if (r.x > 0) r.x -= w;
      r.el.style.transform = `translate3d(${r.x}px,0,0)`;
    });
  };
  gsap.ticker.add(drift);

  gsap.set('[data-reveal]', { y: 44, opacity: 0 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%', once: true,
    onEnter: els => gsap.to(els, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: .09, overwrite: true, clearProps: 'transform' })
  });
  ScrollTrigger.sort();
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
