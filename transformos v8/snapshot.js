// The free TransformOS Snapshot form (snapshot.html). Questions and scoring are in snapshot-result.js.
// Nothing leaves the browser until the visitor asks for their Snapshot. Then their details, figures and answers go to
// netlify/functions/snapshot.mjs, and they are taken to their client portal page, clients/home.html, where it is
// worked out and shown at once. Documents are asked for later, in clients/insight.html.

let S = load();
const save = () => store(S);

/* ---------- Moving between screens ---------- */

const SCREENS = ['start', 'about', 'money', ...QUESTIONS.map(() => 'question'), 'details'];
const Q1 = SCREENS.indexOf('question'), LAST = SCREENS.length;
const LABELS = { about: 'About the business', money: 'Your figures (optional)', details: 'Last step' };

function go(n, focus = true) {
  S.step = n; save();
  const id = SCREENS[n];
  all('.screen').forEach(s => { s.hidden = s.id !== id; });
  all('.err').forEach(e => { e.textContent = ''; });
  $('bar').hidden = n === 0;
  $('fill').style.width = n / LAST * 100 + '%';
  $('where').textContent = id === 'question' ? `Question ${n - Q1 + 1} of ${QUESTIONS.length}` : LABELS[id] || '';
  if (id === 'question') question(QUESTIONS[n - Q1]);
  if (focus) { scrollTo({ top: 0, behavior: 'instant' }); all('h1', $(id))[0].focus({ preventScroll: true }); }
}

let moving; // short pause so the chosen answer is seen before the next question
function question(q) {
  clearTimeout(moving);
  $('q-area').textContent = q.area.name;
  $('q-text').textContent = q.text;
  $('q-next').hidden = !S.ans[q.key];
  $('q-answers').innerHTML = q.answers.map((t, i) => `<button type="button" aria-pressed="${S.ans[q.key] === i + 1}"><b>${i + 1}</b><span>${t}</span></button>`).join('');
  all('button', $('q-answers')).forEach((b, i, list) => b.onclick = () => {
    S.ans[q.key] = i + 1; save();
    list.forEach(x => x.setAttribute('aria-pressed', x === b));
    clearTimeout(moving);
    moving = setTimeout(() => go(S.step + 1), 260);
  });
}
$('q-next').onclick = () => { clearTimeout(moving); go(S.step + 1); };
addEventListener('keydown', e => {
  if (!$('question').hidden && /^[1-5]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) all('button', $('q-answers'))[e.key - 1].click();
});

/* ---------- Form screens ---------- */

const FIELDS = ['org', 'sector', 'turnover', 'size', 'stage', 'ownership', 's1', 'p1', 's0', 'p0', 'top', 'staff', 'wages', 'left', 'people', 'email', 'who', 'role'];
const FIGURES = ['s1', 'p1', 's0', 'p0'], COUNTS = ['staff', 'left', 'people'], AMOUNTS = [...FIGURES, 'wages', ...COUNTS];

$('goals').innerHTML = Object.entries(GOALS).map(([k, g]) => `<button type="button" data-k="${k}">${g.name}</button>`).join('');

function echo(id) {
  const v = readMoney($(id).value), out = $(id).nextElementSibling;
  out.textContent = v === null ? '' : Number.isNaN(v) ? `Use a number, such as ${COUNTS.includes(id) ? '48' : '850k or 2.4m'}` : COUNTS.includes(id) ? '' : v && Math.abs(v) < 1000 ? `That reads as £${v}. Add k or m if you mean more.` : money(v);
}
// Public bodies and charities have income, a surplus and funders. Everyone else has sales, profit and customers.
const WORDS = { Sales: 'Income', sales: 'income', Profit: 'Surplus', customer: 'funder' };
function words() {
  const social = isSocial(S);
  all('[data-word]').forEach(e => { e.textContent = social ? WORDS[e.dataset.word] : e.dataset.word; });
  $('helped').hidden = !social;
  $('listed').hidden = S.ownership !== 'Listed company';
  $('money-next').textContent = AMOUNTS.concat('top').some(i => S[i]) ? 'Next' : 'Skip for now';
}
function fill() {
  FIELDS.forEach(i => { $(i).value = S[i] || ''; });
  $('ok').checked = !!S.ok;
  AMOUNTS.forEach(echo);
  words();
  all('#goals button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.goal));
}
FIELDS.forEach(i => $(i).addEventListener('input', () => { S[i] = $(i).value; save(); if (AMOUNTS.includes(i)) echo(i); words(); }));
$('ok').onchange = () => { S.ok = $('ok').checked; save(); };
all('#goals button').forEach(b => b.onclick = () => { S.goal = b.dataset.k; save(); fill(); });

/* ---------- Asking for the snapshot ---------- */

// A private code with 60 random bits, without letters and numbers that look alike.
function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(12));
  return 'SNAP-' + [0, 4, 8].map(i => [...r.slice(i, i + 4)].map(n => letters[n % 32]).join('')).join('-');
}

const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] != null && o[k] !== '').map(k => [k, o[k]]));
async function send(d) {
  const saved = pick(d, ['org', 'sector', 'turnover', 'size', 'stage', 'ownership', 'goal', 'ans', 'top', ...AMOUNTS]);
  const res = await fetch('/api/snapshot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: d.code, saved, contact: { ...pick(d, ['who', 'role', 'email']), ok: !!d.ok } }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'That didn’t send. Please check your connection and try again.');
}

const openPortal = code => { location.href = 'clients/home.html#' + code; };

async function finish() {
  const button = $('get'), error = all('.err', $('details'))[0];
  button.disabled = true;
  $('sending').textContent = 'Working it out';
  S.code = makeCode(); // a new code each time, so an earlier Snapshot is never overwritten
  try { await send(S); }
  catch (e) {
    $('sending').textContent = ''; button.disabled = false;
    error.textContent = e instanceof TypeError ? 'That didn’t send. Please check your connection and try again.' : e.message;
    return;
  }
  S.status = 'snapshot'; S.at = new Date().toISOString();
  S.step = 0; save();
  openPortal(S.code);
}

// Each check returns the message to show, or nothing when the screen is complete.
const CHECKS = {
  about: () => !$('org').value.trim() ? 'Please add the name of your organisation.' : !S.turnover ? 'Choose your annual turnover. It lets us show what each change is worth.' : !S.goal && 'Choose what matters most, so the results fit your plans.',
  money: () => {
    const given = FIGURES.filter(i => $(i).value.trim());
    if (given.length && given.length < 4) return 'Add all four figures, or clear them.';
    if (given.length && !readFigures(S)) return 'Please check your figures. The first of each pair must be above zero, and more than the second.';
    if (['staff', 'wages', 'people'].some(i => $(i).value.trim() && !(readMoney($(i).value) > 0))) return 'Please check the number of people and the wage bill, or clear them.';
    if ($('left').value.trim() && !(readMoney($('left').value) >= 0)) return 'Please check the number of people who left, or clear it.';
    return $('wages').value.trim() && !$('staff').value.trim() && 'Add the number of people you employ, or clear the wage bill.';
  },
  details: () => (!$('email').value.trim() || !$('email').checkValidity()) && 'Please add a valid email address.'
};
all('.snap form').forEach(form => form.addEventListener('submit', e => {
  e.preventDefault();
  const message = CHECKS[form.id]();
  if (message) all('.err', form)[0].textContent = message;
  else if (form.id === 'details') finish();
  else go(S.step + 1);
}));
all('.snap form').forEach(form => form.addEventListener('input', () => { all('.err', form)[0].textContent = ''; }));
all('[data-back]').forEach(b => b.onclick = () => go(S.step - 1));

$('begin').onclick = () => go(1);
if (S.code) { $('return').hidden = false; $('return-link').href = 'clients/home.html#' + S.code; }

fill();
go(S.step < SCREENS.length ? S.step : 0, false);
