// Shared by every public page: menu, scroll reveal, contact form, order link.

// Where the £250 diagnostic is ordered. Paste the online payment link here to switch every
// diagnostic order button on the site to it.
const DIAGNOSTIC_ORDER_URL = 'gate.html';
document.querySelectorAll('[data-order="diagnostic"]').forEach(a => { a.href = DIAGNOSTIC_ORDER_URL; });

const menuBtn = document.querySelector('.nav-menu');
menuBtn.addEventListener('click', () => {
  const open = document.getElementById('nav-links').classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});

const revealEls = document.querySelectorAll('.reveal');
const obs = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => e.target.classList.add('visible'), i * 55);
      obs.unobserve(e.target);
    }
  });
}, { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });
revealEls.forEach(el => obs.observe(el));

// TODO before launch: this only shows "Sent". It does not send or store the email address.
function handleSubmit(e) {
  e.preventDefault();
  const btn = e.target.querySelector('.csubmit');
  const inp = e.target.querySelector('.cinput');
  btn.textContent = 'Sent';
  btn.style.background = '#3B6D11';
  btn.style.color = '#fff';
  inp.value = '';
  inp.placeholder = 'Thank you — we will be in touch shortly.';
  setTimeout(() => {
    btn.textContent = 'Request briefing';
    btn.style.background = '';
    btn.style.color = '';
    inp.placeholder = 'Your email address';
  }, 5000);
}
