// 3D scenes load when they come near the screen
const near = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  near.unobserve(e.target);
  import('./stage').then((s) => s.mount(e.target as HTMLElement)).catch(() => {});
}), { rootMargin: '300px' });
document.querySelectorAll<HTMLElement>('[data-scene]').forEach((s) => near.observe(s));

// Slider that takes a 3D model apart
document.querySelectorAll<HTMLInputElement>('[data-open]').forEach((r) => {
  const scene = r.closest<HTMLElement>('[data-scene]')!;
  r.addEventListener('input', () => { scene.dataset.p = String(Number(r.value) / 100); });
});

// Paint picker
document.querySelectorAll<HTMLButtonElement>('[data-paint]').forEach((b) => b.addEventListener('click', () => {
  b.parentElement!.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  b.closest('section')!.dispatchEvent(new CustomEvent('paint', { detail: b.dataset.paint }));
}));

// Reveal on scroll, one after another inside a row
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -5% 0px' });
document.querySelectorAll<HTMLElement>('.rv').forEach((x) => { const sib = [...x.parentElement!.children].filter((c) => c.classList.contains('rv')); x.style.setProperty('--i', String(Math.min(sib.indexOf(x) % 4, 3))); seen.observe(x); });

// Count up
const counts = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  counts.unobserve(e.target);
  const el = e.target as HTMLElement, full = el.textContent!, n = Number(full.replace(/\D/g, ''));
  if (still || !n) return;
  const t0 = performance.now();
  const step = (t: number) => { const k = Math.min(1, (t - t0) / 1600); el.textContent = k < 1 ? Math.round(n * (1 - Math.pow(1 - k, 4))).toLocaleString('en-US') : full; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}));
document.querySelectorAll('[data-count]').forEach((x) => counts.observe(x));

// Cards lean towards the pointer
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !still) document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((c) => {
  c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--rx', `${(0.5 - y) * 9}deg`); c.style.setProperty('--ry', `${(x - 0.5) * 11}deg`); c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`); });
  c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
});

// 360-degree check. Desktop: walks through the points by itself, any point can be clicked.
// Phone: tap a point and the page scrolls up to the car, which turns to it.
for (const box of document.querySelectorAll<HTMLElement>('[data-checks]')) {
  const items = [...box.querySelectorAll<HTMLElement>('.checks li')], scene = box.querySelector<HTMLElement>('[data-scene]')!;
  const phone = matchMedia('(max-width: 860px)');
  let now = -1, auto = !still, shown = false;
  const go = (k: number) => { now = k; items.forEach((it, n) => it.classList.toggle('on', n === k)); if (scene.dataset.ready !== undefined) scene.dispatchEvent(new CustomEvent('focus-part', { detail: items[k].dataset.focus })); };
  scene.addEventListener('ready', () => setTimeout(() => go(Math.max(0, now)), 1200));
  items.forEach((it, k) => {
    it.tabIndex = 0; it.setAttribute('role', 'button');
    const pick = () => { auto = false; go(k); if (phone.matches) scene.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    it.addEventListener('click', pick);
    it.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  scene.addEventListener('pointerdown', () => { auto = false; });
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; }, { threshold: 0.35 }).observe(scene);
  setInterval(() => { if (auto && shown && !phone.matches && scene.dataset.ready !== undefined) go((now + 1) % items.length); }, 3600);
}

// Review carousel: one step at a time, moves by itself every 3.5 seconds
for (const c of document.querySelectorAll<HTMLElement>('[data-carousel]')) {
  const track = c.querySelector<HTMLElement>('.carousel__track')!;
  let hold = still, shown = false;
  const move = (d: number) => {
    const w = (track.firstElementChild as HTMLElement).offsetWidth + parseFloat(getComputedStyle(track).columnGap), max = track.scrollWidth - track.clientWidth;
    const x = track.scrollLeft + d * w;
    track.scrollTo({ left: x > max + 4 ? 0 : x < -4 ? max : x, behavior: 'smooth' });
  };
  c.querySelector('[data-next]')!.addEventListener('click', () => move(1));
  c.querySelector('[data-prev]')!.addEventListener('click', () => move(-1));
  for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout'], ['touchstart', 'touchend']] as const) { c.addEventListener(on, () => { hold = true; }, { passive: true }); c.addEventListener(off, () => { hold = still; }); }
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; }, { threshold: 0.4 }).observe(c);
  setInterval(() => { if (!hold && shown) move(1); }, 3500);
}

// Areas: pick one and the map shows Google's route from there to the workshop
for (const a of document.querySelectorAll<HTMLElement>('[data-areas]')) {
  const frame = a.querySelector<HTMLIFrameElement>('[data-area-frame]')!, wa = a.querySelector<HTMLAnchorElement>('[data-area-wa]')!, map = a.querySelector<HTMLElement>('.areas__map')!;
  const out = (k: string) => a.querySelector<HTMLElement>(`[data-area-${k}]`)!;
  a.querySelectorAll<HTMLButtonElement>('.areas__list button').forEach((b, _, all) => b.addEventListener('click', () => {
    all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    frame.src = b.dataset.embed!; wa.href = b.dataset.wa!; out('wa-name').textContent = b.dataset.name!;
    out('name').textContent = b.dataset.name!; out('km').textContent = `${b.dataset.km} km`; out('min').textContent = `${b.dataset.min} min drive`;
    if (map.getBoundingClientRect().top < 60 || map.getBoundingClientRect().bottom > innerHeight) map.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }));
}

// Call and WhatsApp bar appears after the hero
const quick = document.querySelector<HTMLElement>('.bar'), heroEl = document.querySelector('main > section');
if (quick && heroEl) new IntersectionObserver(([e]) => quick.classList.toggle('is-on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(heroEl);

// Symptom gauge: tabs choose a system, symptoms move the needle
for (const box of document.querySelectorAll<HTMLElement>('[data-gauge]')) {
  const tabs = [...box.querySelectorAll<HTMLButtonElement>('[role=tab]')], needle = box.querySelector<HTMLElement>('.gauge__needle')!;
  const strip = box.querySelector<HTMLElement>('.cluster__tabs'), cause = box.querySelector<HTMLElement>('[data-out=cause]')!, act = box.querySelector<HTMLElement>('[data-out=act]')!;
  const choose = (b: HTMLButtonElement) => {
    box.querySelectorAll('.sym').forEach((x) => { x.setAttribute('aria-pressed', String(x === b)); x.setAttribute('aria-expanded', String(x === b)); });
    box.dataset.level = b.dataset.level;
    needle.style.setProperty('--turn', `${[-90, -58, 0, 60][Number(b.dataset.level)]}deg`);
    cause.textContent = b.dataset.cause!; act.textContent = b.dataset.act!;
  };
  const pick = (t: HTMLButtonElement, focus = false) => {
    for (const x of tabs) { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')!)!.hidden = !on; }
    if (focus) t.focus();
    strip?.scrollTo({ left: t.offsetLeft - strip.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
    const first = document.getElementById(t.getAttribute('aria-controls')!)!.querySelector<HTMLButtonElement>('.sym');
    if (first) choose(first);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { const s = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (s) { e.preventDefault(); pick(tabs[(i + s + tabs.length) % tabs.length], true); } });
  });
  box.querySelectorAll<HTMLButtonElement>('[data-scroll]').forEach((b) => b.addEventListener('click', () => { const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'); pick(tabs[(i + Number(b.dataset.scroll) + tabs.length) % tabs.length]); }));
  box.querySelectorAll<HTMLButtonElement>('.sym').forEach((b) => b.addEventListener('click', () => choose(b)));
  const first = box.querySelector<HTMLButtonElement>('.sym'); if (first) choose(first);
}

// Menus
const mega = document.getElementById('mega'), megaBtn = document.querySelector<HTMLButtonElement>('.nav__dd');
if (mega && megaBtn) {
  // Panel sits under the Services button, only as wide as its content; the notch points at the button.
  const place = () => {
    const host = mega.offsetParent as HTMLElement | null, b = megaBtn.getBoundingClientRect(), h = host?.getBoundingClientRect() ?? { left: 0, width: innerWidth };
    const w = mega.offsetWidth, x = Math.max(16, Math.min(b.left - h.left - 24, h.width - w - 16));
    mega.style.setProperty('--mx', `${x}px`);
    mega.style.setProperty('--nx', `${b.left - h.left + b.width / 2 - x}px`);
  };
  const set = (o: boolean) => { if (o) place(); mega.classList.toggle('is-open', o); megaBtn.setAttribute('aria-expanded', String(o)); };
  megaBtn.addEventListener('click', () => set(!mega.classList.contains('is-open')));
  document.addEventListener('click', (e) => { if (!mega.contains(e.target as Node) && !megaBtn.contains(e.target as Node)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mega.classList.contains('is-open')) { set(false); megaBtn.focus(); } });
  mega.addEventListener('focusout', (e) => { if (!mega.contains(e.relatedTarget as Node) && e.relatedTarget !== megaBtn) set(false); });
  // Mouse: open on hover, close as soon as the pointer leaves both the button and the panel.
  if (matchMedia('(hover: hover)').matches) {
    let t = 0;
    const open = () => { clearTimeout(t); set(true); }, close = () => { clearTimeout(t); t = window.setTimeout(() => set(false), 120); };
    for (const el of [megaBtn, mega]) { el.addEventListener('pointerenter', open); el.addEventListener('pointerleave', close); }
  }
  const rail = mega.querySelector<HTMLElement>('.mega__rail')!, stage = mega.querySelector<HTMLAnchorElement>('.mega__stage')!;
  const links = [...rail.querySelectorAll<HTMLAnchorElement>('a')], shots = [...stage.querySelectorAll('figure')];
  const pick = (i: number) => { rail.style.setProperty('--k', String(i)); stage.href = links[i].href; links.forEach((a, k) => a.classList.toggle('on', k === i)); shots.forEach((f, k) => f.classList.toggle('on', k === i)); };
  links.forEach((a, i) => { for (const ev of ['pointerenter', 'focus']) a.addEventListener(ev, () => pick(i)); });
}
const drawer = document.getElementById('drawer');
drawer?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) drawer.hidePopover(); });

// Estimate form: posts to the mail endpoint when one is set, otherwise opens an email with the details
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-mail]')) {
  const err = form.querySelector<HTMLElement>('.form__err')!, ok = form.querySelector<HTMLElement>('.form__ok')!, btn = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const messages: Record<string, string> = { name: 'Please enter your name.', mobile: 'Please enter a valid mobile number.', service: 'Please choose a service.' };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input:not(.form__trap), select')].find((el) => !el.checkValidity());
    err.hidden = !bad; ok.hidden = true;
    if (bad) { err.textContent = messages[bad.name] ?? 'Please check the form.'; bad.focus(); return; }
    const d = new FormData(form);
    if ((d.get('company') as string)?.trim()) return;
    if (form.dataset.endpoint) {
      btn.disabled = true;
      try { const r = await fetch(form.dataset.endpoint, { method: 'POST', body: d, headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error(); ok.hidden = false; form.reset(); }
      catch { err.hidden = false; err.textContent = 'The request could not be sent. Please call or WhatsApp the workshop.'; }
      btn.disabled = false;
      return;
    }
    const lines = [`Name: ${d.get('name')}`, `Mobile: ${d.get('mobile')}`, `Mercedes: ${d.get('model') || '-'}`, `Service: ${d.get('service')}`, `Details: ${d.get('message') || '-'}`];
    location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(`Mercedes estimate request: ${d.get('service')}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
    ok.hidden = false; ok.textContent = 'Your email app has opened with the details. Press send to deliver the request.';
  });
}

// Scroll bars that stay visible on phones, under tables and tab strips and beside the symptom list
for (const box of document.querySelectorAll<HTMLElement>('.table, .cluster__tabs')) {
  const up = box.classList.contains('cluster__list'), sb = document.createElement('div'), thumb = document.createElement('i');
  sb.className = up ? 'sb sb--v' : 'sb'; sb.setAttribute('aria-hidden', 'true'); sb.append(thumb);
  (box.classList.contains('cluster__tabs') ? box.parentElement! : box).after(sb);
  const full = () => (up ? box.scrollHeight : box.scrollWidth), view = () => (up ? box.clientHeight : box.clientWidth);
  const paint = () => {
    const r = view() / full(); sb.hidden = r > 0.995;
    if (up) { sb.style.top = box.offsetTop + 'px'; sb.style.height = view() + 'px'; }
    thumb.style[up ? 'height' : 'width'] = r * 100 + '%'; thumb.style[up ? 'top' : 'left'] = ((up ? box.scrollTop : box.scrollLeft) / full()) * 100 + '%';
  };
  box.addEventListener('scroll', paint, { passive: true }); new ResizeObserver(paint).observe(box);
  if (up) box.addEventListener('click', () => setTimeout(paint, 50));
  box.closest('[data-gauge]')?.addEventListener('click', () => setTimeout(paint, 50));
  const drag = (e: PointerEvent) => { const b = sb.getBoundingClientRect(), k = up ? (e.clientY - b.top) / b.height : (e.clientX - b.left) / b.width; box.scrollTo({ [up ? 'top' : 'left']: k * full() - view() / 2, behavior: 'instant' }); };
  sb.addEventListener('pointerdown', (e) => { sb.setPointerCapture(e.pointerId); drag(e); });
  sb.addEventListener('pointermove', (e) => { if (e.buttons) drag(e); });
  paint();
}


// FAQ: only one answer open at a time (fallback for browsers without <details name>)
document.querySelectorAll('.faq').forEach((faq) => {
  const all = [...faq.querySelectorAll('details')];
  all.forEach((d) => d.addEventListener('toggle', () => { if (d.open) all.forEach((o) => { if (o !== d && o.open) o.open = false; }); }));
});
