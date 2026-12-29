/* ===== Fyll inn her. Det som er tomt, vises ikke på siden. ===== */
const KLUBB = {
  skjema: '',     // adressen fra en skjematjeneste, f.eks. 'https://formspree.io/f/abcdefgh'
  epost: '',      // f.eks. 'post@klubben.no'. Uten «skjema» åpner knappen en e-post hit.
  telefon: '',    // f.eks. '22 00 00 00'
  instagram: '',  // full adresse
  facebook: '',   // full adresse
};

document.documentElement.classList.add('js');
const $ = (q, ctx = document) => ctx.querySelector(q);
const $$ = (q, ctx = document) => Array.from(ctx.querySelectorAll(q));

/* ===== Meny på mobil ===== */
{
  const toggle = $('.nav-toggle'), nav = $('#site-nav');
  const set = open => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Lukk' : 'Meny';
  };
  toggle.addEventListener('click', () => set(!nav.classList.contains('is-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); toggle.focus(); }
  });
}

/* ===== Bildekarusell: bytter selv, stopper når du peker på den eller bruker den ===== */
{
  const slider = $('.slider'), slides = $$('.slide'), dots = $$('.dot');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0, timer = null, brukt = false;

  const goTo = i => {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle('is-active', n === index));
    dots.forEach((d, n) => {
      d.classList.toggle('is-active', n === index);
      if (n === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  };
  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => { stop(); if (!still && !brukt) timer = setInterval(() => goTo(index + 1), 6000); };
  const velg = i => { brukt = true; stop(); goTo(i); };   // etter et eget valg blir bildet stående

  $('[data-next]').addEventListener('click', () => velg(index + 1));
  $('[data-prev]').addEventListener('click', () => velg(index - 1));
  dots.forEach(d => d.addEventListener('click', () => velg(Number(d.dataset.goto))));
  slider.addEventListener('mouseenter', stop);
  slider.addEventListener('mouseleave', start);
  slider.addEventListener('focusin', stop);
  slider.addEventListener('focusout', start);
  slider.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') velg(index + 1);
    if (e.key === 'ArrowLeft') velg(index - 1);
  });

  let x0 = null, y0 = 0;
  slider.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  slider.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) velg(index + (dx < 0 ? 1 : -1));
  });

  // Faller et bilde fra nettet ut, brukes et lokalt bilde
  $$('img[data-reserve]').forEach(img => {
    const bytt = () => { if (!img.src.endsWith(img.dataset.reserve)) img.src = img.dataset.reserve; };
    img.addEventListener('error', bytt);
    if (img.complete && !img.naturalWidth) bytt();
  });
  start();
}

/* ===== Timeplan: marker dagen i dag ===== */
{
  const dag = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', weekday: 'short' }).format(new Date());
  const rad = $(`tr[data-dag="${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(dag)}"]`);
  if (rad) { rad.classList.add('idag'); rad.setAttribute('aria-current', 'date'); }
}

/* ===== Skjema ===== */
{
  const form = $('.contact-form'), melding = $('#message'), svar = $('.answer'), knapp = $('button', form);
  let forslag = '';
  $$('[data-velg]').forEach(a => a.addEventListener('click', () => {
    if (melding.value && melding.value !== forslag) return;   // ikke skriv over noe du har skrevet selv
    melding.value = forslag = `Hei! Jeg vil bli medlem (${a.dataset.velg}).`;
  }));
  const vis = (tekst, type) => { svar.textContent = tekst; svar.className = 'answer ' + type; svar.focus({ preventScroll: true }); svar.scrollIntoView({ block: 'nearest' }); };

  const knappetekst = KLUBB.skjema ? 'Send' : 'Skriv e-post';
  if (KLUBB.skjema || KLUBB.epost) {
    form.hidden = false;
    knapp.textContent = knappetekst;
    $('#contact-intro').textContent = 'Vil du prøve en time eller har du spørsmål? Send oss en melding da vel! Vi gleder oss til å høre fra deg.';
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = new FormData(form);
    if (!KLUBB.skjema) {   // åpne e-postprogrammet med meldingen ferdig skrevet
      const tekst = `${data.get('message')}\n\nHilsen ${data.get('name')}\n${data.get('email')}`;
      location.href = `mailto:${KLUBB.epost}?subject=${encodeURIComponent('Melding fra nettsiden')}&body=${encodeURIComponent(tekst)}`;
      vis(`E-postprogrammet ditt åpnes med meldingen. Trykk send der. Skjer det ingenting, skriv til ${KLUBB.epost}.`, 'ok');
      return;
    }
    knapp.disabled = true; knapp.textContent = 'Sender'; svar.textContent = '';
    try {
      const r = await fetch(KLUBB.skjema, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      vis(`Takk, ${data.get('name')}! Meldingen er sendt, og vi svarer deg på ${data.get('email')}.`, 'ok');
    } catch {
      const andre = [KLUBB.epost && `send e-post til ${KLUBB.epost}`, KLUBB.telefon && `ring ${KLUBB.telefon}`].filter(Boolean).join(' eller ');
      vis(`Meldingen ble ikke sendt. Prøv igjen om litt${andre ? ', eller ' + andre : ''}.`, 'feil');
    } finally {
      knapp.disabled = false; knapp.textContent = knappetekst;
    }
  });
}

/* ===== Kart, kontaktinfo og bunn ===== */
{
  document.addEventListener('securitypolicyviolation', e => {
    if (e.violatedDirective.startsWith('frame')) $('.map').classList.add('uten-kart');
  });
  const direkte = $('#direkte');
  const legg = (href, tekst) => { const a = document.createElement('a'); a.href = href; a.textContent = tekst; direkte.append(document.createElement('br'), a); };
  if (KLUBB.epost) legg('mailto:' + KLUBB.epost, KLUBB.epost);
  if (KLUBB.telefon) legg('tel:' + KLUBB.telefon.replace(/\s/g, ''), KLUBB.telefon);
  $$('[data-sosial]').forEach(a => { const url = KLUBB[a.dataset.sosial]; if (url) { a.href = url; a.hidden = false; } });
  $('#year').textContent = new Date().getFullYear();
}
