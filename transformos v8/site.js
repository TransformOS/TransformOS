// Shared by every public page: menu, scroll reveal, contact form, order link.

// PAYMENTS (Stripe). Payments are off while these are empty: every priced button opens the
// enquiry form with that product already chosen. To switch one on, paste its Stripe payment
// link between the quotes. Its buttons then go to Stripe and change to their order wording.
const PAYMENT_LINKS = {
  diagnostic: '',   // Business Diagnostic, £250
  investment: '',   // Investment Readiness, £1,000
  exit: '',         // Exit Readiness, £1,000
  board: ''         // Board Simulation, £2,000 for 50 credits
};
document.querySelectorAll('[data-product]').forEach(a => {
  const link = PAYMENT_LINKS[a.dataset.product];
  if (link) {
    a.href = link;
    a.textContent = a.dataset.payLabel + ' ';
  } else {
    a.addEventListener('click', () => {
      try { sessionStorage.setItem('product', a.dataset.product); } catch (e) {}
      chooseProduct();
    });
  }
});

// On the contact page, choose the product the visitor came from.
function chooseProduct() {
  const select = document.getElementById('product');
  if (!select) return;
  let key = null;
  try { key = sessionStorage.getItem('product'); sessionStorage.removeItem('product'); } catch (e) {}
  const option = key && select.querySelector(`[data-key="${key}"]`);
  if (option) option.selected = true;
}
chooseProduct();

const menuBtn = document.querySelector('.nav-menu');
if (menuBtn) menuBtn.addEventListener('click', () => {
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

// Send a Netlify form. The form must have data-netlify="true" in the page's HTML.
// Netlify emails each one to the address set under Forms > Submission notifications.
async function sendLead(form) {
  const res = await fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(new FormData(form)).toString()
  });
  if (!res.ok) throw new Error('Form not accepted: ' + res.status);
}

async function handleSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('.csubmit');
  const status = document.getElementById('form-status');
  btn.disabled = true;
  btn.textContent = 'Sending';
  try {
    await sendLead(form);
    form.reset();
    status.textContent = 'Thank you — we will be in touch shortly.';
  } catch (err) {
    status.innerHTML = 'Sorry, that didn’t send. Please email <a href="mailto:hello@transformos.co.uk">hello@transformos.co.uk</a>.';
  }
  btn.disabled = false;
  btn.textContent = 'Request briefing';
}
