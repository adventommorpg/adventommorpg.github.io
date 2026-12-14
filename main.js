// Advento: comportamento da página. Sem dependências.
// Tudo aqui melhora uma página que já funciona sem script: sem JS, o conteúdo inteiro fica visível.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Paints the fixed header with the ground of the section under it, so it never sits as a
 * light bar on a dark chapter. Sections declare their ground with data-theme.
 */
function followSectionTheme() {
  const grounds = {
    paper: ['#e8dfc9', '#353643'],
    card: ['#d9c29a', '#353643'],
    dark: ['#263f38', '#e8dfc9'],
  };
  const sections = document.querySelectorAll('[data-theme]');
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const [bg, ink] = grounds[entry.target.dataset.theme] || grounds.paper;
      document.documentElement.style.setProperty('--header-bg', bg);
      document.documentElement.style.setProperty('--header-ink', ink);
    }
  }, { rootMargin: '0px 0px -94% 0px', threshold: 0 });
  sections.forEach((section) => observer.observe(section));
}

/**
 * Tucks the header away while the visitor reads downward and brings it back as soon as they scroll up.
 * On phones and tablets the floating Vakinha button does the same, so it never sits on the text being read.
 */
function tuckHeaderOnScroll() {
  const nav = document.querySelector('.nav');
  const dock = document.querySelector('.dock');
  if (!nav) return;
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - lastY) < 6) return;
    const readingDown = y > lastY && y > innerHeight * 0.6;
    nav.classList.toggle('is-tucked', readingDown);
    if (dock) dock.classList.toggle('is-tucked', readingDown && innerWidth < 1024);
    lastY = y;
  }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('is-tucked'));
}

/** Hides the floating Vakinha button while the full call to action or the footer is on screen. */
function hideDockNearEnd() {
  const dock = document.querySelector('.dock');
  const ends = document.querySelectorAll('.cta, .footer');
  if (!dock || !ends.length) return;
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target); else visible.delete(entry.target);
    }
    dock.classList.toggle('is-hidden', visible.size > 0);
  });
  ends.forEach((end) => observer.observe(end));
}

/** Adds `is-in` once to elements as they enter the viewport, and deals the Adventus cards when their section arrives. */
function revealOnEnter() {
  const targets = document.querySelectorAll('[data-reveal], .deck, .place');
  const dealer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-dealt');
      dealer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
  document.querySelectorAll('[data-deal]').forEach((section) => dealer.observe(section));
  document.querySelectorAll('.deck li').forEach((item, index) => item.style.setProperty('--d', String(index)));
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  targets.forEach((target) => observer.observe(target));
}

/** Wraps each word of the purpose statement in a span so the scroll can light them one by one. */
function splitStatementWords() {
  const statement = document.querySelector('[data-words]');
  if (!statement) return [];
  const words = statement.textContent.trim().split(/\s+/);
  statement.textContent = '';
  return words.map((word, index) => {
    const span = document.createElement('span');
    span.className = 'w';
    span.textContent = word;
    statement.append(span);
    if (index < words.length - 1) statement.append(' ');
    return span;
  });
}

/**
 * Builds the per-frame scroll update: the purpose panel opening to full width, its words lighting
 * up, the pinned pillars, and the drifting cutouts and notes. Returns the function to call on scroll.
 */
function makeScrollScenes() {
  const panel = document.querySelector('[data-inset]');
  const words = splitStatementWords();
  const statement = document.querySelector('[data-words]');
  const pillars = document.querySelector('[data-pillars]');
  const pillarItems = pillars ? [...pillars.querySelectorAll('.pillars-list li')] : [];
  const floats = pillars ? [...pillars.querySelectorAll('.pillars-float')] : [];
  const drifting = [...document.querySelectorAll('[data-speed]')];

  return function update() {
    const vh = innerHeight;

    if (panel) {
      const t = clamp(panel.getBoundingClientRect().top / vh, 0, 1);
      panel.style.setProperty('--inset', `${(t * Math.max(16, innerWidth * 0.035)).toFixed(1)}px`);
      panel.style.setProperty('--round', `${(t * 14).toFixed(1)}px`);
    }

    if (statement && words.length) {
      const rect = statement.getBoundingClientRect();
      const progress = clamp((vh * 0.82 - rect.top) / (vh * 0.5), 0, 1);
      const lit = Math.round(progress * words.length);
      words.forEach((word, index) => { word.style.opacity = index < lit ? '1' : '0.22'; });
    }

    if (pillars && innerWidth >= 1024) {
      const rect = pillars.getBoundingClientRect();
      const progress = clamp(-rect.top / Math.max(1, rect.height - vh), 0, 1);
      const active = Math.min(pillarItems.length - 1, Math.floor(progress * pillarItems.length));
      pillarItems.forEach((item, index) => item.classList.toggle('is-active', index === active));
      floats.forEach((img, index) => {
        const direction = index % 2 ? -1 : 1;
        img.style.transform = `translateY(${((progress - 0.5) * direction * vh * 0.12).toFixed(1)}px) rotate(${(direction * (4 + index)).toFixed(0)}deg)`;
      });
    }

    const notesSideBySide = innerWidth >= 1024;
    for (const element of drifting) {
      if (!notesSideBySide) { element.style.transform = ''; continue; }
      const rect = element.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) continue;
      const offset = rect.top + rect.height / 2 - vh / 2;
      element.style.transform = `translateY(${(-offset * Number(element.dataset.speed)).toFixed(1)}px)`;
    }
  };
}

/** Runs the scroll scenes once per animation frame while the page scrolls or resizes. */
function runScrollScenes() {
  if (reduceMotion) return;
  const update = makeScrollScenes();
  let queued = false;
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  update();
}

/**
 * The Dons deck: fans the cards, lets the visitor pick one to fill the large card above, and
 * switches every card between the male and female concept.
 */
function setupDons() {
  const feature = document.querySelector('[data-feature]');
  const cards = [...document.querySelectorAll('.card')];
  const switches = [...document.querySelectorAll('[data-sex]')];
  if (!feature || !cards.length) return;
  const field = (name) => feature.querySelector(`[data-f="${name}"]`);
  const featurePic = feature.querySelector('.feature-pic');
  let sex = 'm';
  let current = cards.find((card) => card.classList.contains('is-current')) || cards[0];

  const middle = (cards.length - 1) / 2;
  cards.forEach((card, index) => {
    const k = index - middle;
    card.style.setProperty('--fr', `${(k * 3).toFixed(1)}deg`);
    card.style.setProperty('--fy', `${(k * k * 1.6).toFixed(1)}px`);
  });

  const imageFor = (card) => `assets/img/dons/${card.dataset.dom}-${sex}.webp`;
  const altFor = (card) => `Concept: ${card.dataset.nome}, versão ${sex === 'm' ? 'masculina' : 'feminina'}`;

  function fillFeature(card) {
    field('nome').textContent = card.dataset.nome;
    field('evolui').textContent = card.dataset.evolui;
    field('frase').textContent = card.dataset.frase;
    field('verso').textContent = card.dataset.verso;
    field('ref').textContent = card.dataset.ref;
    const isBack = card.classList.contains('is-back');
    featurePic.classList.toggle('is-back', isBack);
    if (!isBack) {
      field('img').src = imageFor(card);
      field('img').alt = altFor(card);
    }
  }

  function show(card) {
    current.classList.remove('is-current');
    current.removeAttribute('aria-current');
    current = card;
    current.classList.add('is-current');
    current.setAttribute('aria-current', 'true');
    if (reduceMotion) { fillFeature(card); return; }
    feature.classList.add('is-swapping');
    setTimeout(() => { fillFeature(card); feature.classList.remove('is-swapping'); }, 260);
    if (feature.getBoundingClientRect().top < 0) feature.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  cards.forEach((card) => card.addEventListener('click', () => show(card)));
  current.setAttribute('aria-current', 'true');

  switches.forEach((button) => button.addEventListener('click', () => {
    sex = button.dataset.sex;
    switches.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    cards.forEach((card) => {
      const img = card.querySelector('img');
      if (img) img.src = imageFor(card);
    });
    fillFeature(current);
  }));
}

/** Shows a large concept of a Jasper place at the left edge, level with the pointer, while it rests on that row. */
function setupPlacePreview() {
  const list = document.querySelector('[data-places]');
  const preview = document.querySelector('.place-preview');
  if (!list || !preview || !finePointer) return;
  const img = preview.querySelector('img');
  list.addEventListener('pointermove', (event) => {
    preview.style.top = `${event.clientY}px`;
  });
  list.querySelectorAll('.place').forEach((row) => {
    row.addEventListener('pointerenter', () => {
      img.src = row.dataset.img;
      preview.classList.add('is-on');
    });
  });
  list.addEventListener('pointerleave', () => preview.classList.remove('is-on'));
}

/** Plays the gameplay clip only while it is on screen; with reduced motion it waits for a click. */
function setupClip() {
  const video = document.querySelector('.today-clip video');
  if (!video) return;
  if (reduceMotion) {
    video.removeAttribute('autoplay');
    video.pause();
    video.controls = true;
    return;
  }
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) video.play().catch(() => {}); else video.pause();
  }, { threshold: 0.2 }).observe(video);
}

followSectionTheme();
tuckHeaderOnScroll();
hideDockNearEnd();
revealOnEnter();
runScrollScenes();
setupDons();
setupPlacePreview();
setupClip();
