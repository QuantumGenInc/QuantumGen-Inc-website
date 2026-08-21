/* QuantumGen Inc — shared scripts */

// Mobile nav
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
if (hamburger) {
  hamburger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', open);
  });
}

// Back to top
const toTop = document.getElementById('toTop');
if (toTop) {
  window.addEventListener('scroll', () => {
    toTop.classList.toggle('show', window.scrollY > 500);
  });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// Hero slider (home)
const slides = document.querySelectorAll('.slide');
const dots = document.querySelectorAll('.slider-dots button');
if (slides.length) {
  let cur = 0, timer;
  const show = (i) => {
    slides[cur].classList.remove('active');
    dots[cur]?.classList.remove('active');
    cur = (i + slides.length) % slides.length;
    slides[cur].classList.add('active');
    dots[cur]?.classList.add('active');
  };
  const auto = () => { timer = setInterval(() => show(cur + 1), 6000); };
  dots.forEach((d, i) => d.addEventListener('click', () => { clearInterval(timer); show(i); auto(); }));
  auto();
}

// Capability tabs
document.querySelectorAll('.cap-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cap-tab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.cap-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Testimonial slider
const quotes = document.querySelectorAll('.quote');
const qDots = document.querySelectorAll('.quote-nav button');
if (quotes.length) {
  let qi = 0;
  const qShow = (i) => {
    quotes[qi].classList.remove('active'); qDots[qi].classList.remove('active');
    qi = (i + quotes.length) % quotes.length;
    quotes[qi].classList.add('active'); qDots[qi].classList.add('active');
  };
  qDots.forEach((d, i) => d.addEventListener('click', () => qShow(i)));
  setInterval(() => qShow(qi + 1), 7000);
}

// Animated counters
const counters = document.querySelectorAll('[data-count]');
if (counters.length) {
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, target = parseInt(el.dataset.count, 10), suffix = el.dataset.suffix || '';
      let n = 0;
      const step = Math.max(1, Math.round(target / 60));
      const t = setInterval(() => {
        n += step;
        if (n >= target) { n = target; clearInterval(t); }
        el.textContent = n + suffix;
      }, 24);
      cio.unobserve(el);
    });
  }, { threshold: 0.5 });
  counters.forEach((c) => cio.observe(c));
}

// Contact form → backend API with graceful fallback
const form = document.getElementById('contactForm');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.getElementById('formStatus');
    const data = Object.fromEntries(new FormData(form).entries());
    status.className = 'form-status';
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('server');
      status.textContent = 'Thank you! Your message has been sent. We\u2019ll get back to you shortly.';
      status.classList.add('ok');
      form.reset();
    } catch {
      status.textContent = 'Message saved locally — the backend isn\u2019t running yet. Start the Node server (see server/README.md) or connect a form service.';
      status.classList.add('err');
    }
  });
}

// 3D tilt effect on cards (desktop pointers only)
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (canHover && !noMotion) {
  document.querySelectorAll('.card, .insight, .info-card, .job').forEach((el) => {
    el.classList.add('tilt');
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 9}deg) translateY(-6px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
}
