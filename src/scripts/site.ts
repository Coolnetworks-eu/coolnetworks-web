// JS mínimo del sitio: menú, aparición al hacer scroll, CTA flotante, cookies y formularios.
// Todo el contenido es HTML estático: sin este script la web se lee igual.

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* modo privado */ } },
};

// ---------- menú de escritorio ----------
const dropdowns = [...document.querySelectorAll<HTMLElement>('[data-dropdown]')];
function setOpen(dd: HTMLElement, open: boolean) {
  const btn = dd.querySelector('button')!;
  const panel = dd.querySelector<HTMLElement>('[id^="nav-panel-"]')!;
  btn.setAttribute('aria-expanded', String(open));
  panel.hidden = !open;
  btn.querySelector('svg')?.classList.toggle('rotate-180', open);
}
const canHover = window.matchMedia('(hover: hover)').matches;
for (const dd of dropdowns) {
  const btn = dd.querySelector('button')!;
  dd.addEventListener('mouseenter', () => { if (canHover) setOpen(dd, true); });
  dd.addEventListener('mouseleave', () => { if (canHover) setOpen(dd, false); });
  btn.addEventListener('click', (e) => {
    // Con ratón el panel ya se abrió al pasar por encima: el clic lo deja abierto.
    // Con teclado (detail 0) o en pantalla táctil, el clic alterna.
    const byKeyboard = e.detail === 0;
    const open = canHover && !byKeyboard ? true : btn.getAttribute('aria-expanded') !== 'true';
    dropdowns.forEach((o) => o !== dd && setOpen(o, false));
    setOpen(dd, open);
  });
  dd.addEventListener('focusout', (e) => { if (!dd.contains(e.relatedTarget as Node)) setOpen(dd, false); });
}

// ---------- menú móvil ----------
const mobile = document.getElementById('mobile-menu');
const openBtn = document.querySelector<HTMLElement>('[data-mobile-open]');
// Mientras el menú está abierto, el resto de la página no recibe foco ni clics.
const behindMenu = [...document.querySelectorAll<HTMLElement>('header, main, footer, [data-floating-cta]')];
const setBehindInert = (on: boolean) => behindMenu.forEach((el) => { el.inert = on; });
function closeMobile() {
  if (!mobile || mobile.hidden) return;
  mobile.hidden = true;
  setBehindInert(false);
  document.body.style.overflow = '';
  openBtn?.setAttribute('aria-expanded', 'false');
  openBtn?.focus();
}
openBtn?.addEventListener('click', () => {
  if (!mobile) return;
  mobile.hidden = false;
  setBehindInert(true);
  document.body.style.overflow = 'hidden';
  openBtn.setAttribute('aria-expanded', 'true');
  mobile.querySelector<HTMLElement>('[data-mobile-close]')?.focus();
});
mobile?.querySelector('[data-mobile-close]')?.addEventListener('click', closeMobile);

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  dropdowns.forEach((d) => setOpen(d, false));
  closeMobile();
});

// ---------- aparición al hacer scroll ----------
const reveal = document.querySelectorAll<HTMLElement>('[data-reveal]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  reveal.forEach((el) => io.observe(el));
} else reveal.forEach((el) => el.classList.add('is-visible'));

// ---------- CTA flotante ----------
// Se enseña tras el primer tramo de scroll, y se retira mientras se ve el aviso de cookies
// o el pie, para no tapar sus enlaces.
const floating = document.querySelector<HTMLElement>('[data-floating-cta]');
const banner = document.querySelector<HTMLElement>('[data-cookie-banner]');
const pageFooter = document.querySelector('footer');
// En las páginas con formulario de diagnóstico, "Solicitar diagnóstico" (cabecera, menú móvil y
// barra flotante) lleva al formulario de esa misma página en vez de recargar /diagnosticos.
const pageForm = document.getElementById('solicitud');
if (pageForm) {
  document.querySelectorAll<HTMLAnchorElement>('a[data-analytics="diagnostic-request"][href="/diagnosticos"]').forEach((a) => {
    a.setAttribute('href', '#solicitud');
    if (mobile?.contains(a)) a.addEventListener('click', closeMobile);
  });
}
const updateFloating = () => {
  if (!floating) return;
  const footerInView = !!pageFooter && pageFooter.getBoundingClientRect().top < window.innerHeight;
  const formBox = pageForm?.getBoundingClientRect();
  const formInView = !!formBox && formBox.top < window.innerHeight && formBox.bottom > 0;
  const show = window.scrollY > 600 && !footerInView && !formInView && (!banner || banner.hidden);
  floating.classList.toggle('opacity-0', !show);
  floating.classList.toggle('translate-y-3', !show);
  floating.querySelectorAll('a').forEach((a) => a.classList.toggle('pointer-events-none', !show));
};
if (floating) {
  window.addEventListener('scroll', updateFloating, { passive: true });
  window.addEventListener('resize', updateFloating, { passive: true });
}

// ---------- cookies ----------
if (banner && !store.get('cn-cookie-consent')) banner.hidden = false;
banner?.querySelectorAll<HTMLElement>('[data-cookie-choice]').forEach((b) =>
  b.addEventListener('click', () => { store.set('cn-cookie-consent', b.dataset.cookieChoice!); banner.hidden = true; updateFloating(); }),
);
updateFloating();

// ---------- formularios (contacto y diagnósticos) ----------
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-cn-form]')) {
  const ts = form.querySelector<HTMLInputElement>('input[name="ts"]');
  if (ts) ts.value = String(Math.floor(Date.now() / 1000));
  const src = form.querySelector<HTMLInputElement>('input[name="source_path"]');
  if (src) src.value = location.pathname;
  const err = form.querySelector<HTMLElement>('[data-cn-form-error]');
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const showError = (msg: string) => { if (err) { err.textContent = msg; err.classList.remove('hidden'); } };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err?.classList.add('hidden');
    // validación nativa (el formulario lleva novalidate para mostrar un mensaje propio)
    const fields = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]), textarea')];
    const invalid = fields.find((el) => !el.checkValidity());
    if (invalid) {
      invalid.focus();
      const label = form.querySelector(`label[for="${invalid.id}"]`)?.textContent ?? invalid.name;
      showError(invalid.type === 'checkbox'
        ? 'Necesitamos tu consentimiento para tratar la solicitud.'
        : `Revisa el campo «${label}».`);
      return;
    }
    const data = new FormData(form);
    // etiquetas visibles, para que el correo que llega al equipo se lea igual que el formulario
    const labels: Record<string, string> = {};
    form.querySelectorAll<HTMLLabelElement>('label[for]').forEach((l) => {
      const el = document.getElementById(l.htmlFor) as HTMLInputElement | null;
      if (el?.name) labels[el.name] = l.textContent?.trim() ?? el.name;
    });
    data.set('labels', JSON.stringify(labels));
    if (submit) submit.disabled = true;
    try {
      const r = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'error');
      const box = document.createElement('div');
      box.className = 'border border-border bg-card p-8';
      box.setAttribute('role', 'status');
      box.tabIndex = -1;
      box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" class="h-8 w-8 text-primary" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg>'
        + '<h3 class="mt-4 font-display text-xl font-semibold text-[hsl(var(--ink))]">Solicitud recibida</h3>'
        + '<p class="mt-2 text-base leading-relaxed text-muted-foreground">Te contactamos en un plazo máximo de 24 horas laborables para concretar el alcance del diagnóstico.</p>'
        + '<button type="button" class="mt-6 min-h-[44px] border border-border px-4 text-xs font-semibold uppercase tracking-[0.1em] transition-colors hover:border-primary hover:text-primary">Enviar otra solicitud</button>';
      // mismo comportamiento que LeadForm.jsx: "Enviar otra solicitud" vuelve al formulario vacío
      box.querySelector('button')!.addEventListener('click', () => {
        form.reset();
        if (ts) ts.value = String(Math.floor(Date.now() / 1000));
        if (submit) submit.disabled = false;
        box.replaceWith(form);
      });
      form.replaceWith(box);
      box.focus();
    } catch {
      showError('No hemos podido enviar la solicitud. Escríbenos a info@coolnetworks.it y la gestionamos igualmente.');
      if (submit) submit.disabled = false;
    }
  });
}
