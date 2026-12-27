// The free Business Snapshot form (snapshot.html). Questions and scoring are in snapshot-result.js.
// Nothing leaves the browser until the visitor asks for their snapshot. Then, in this order:
//   1. each document goes to netlify/functions/snapshot.mjs
//   2. the answers go to netlify/functions/snapshot-background.mjs, which writes the report
//   3. contact details, answers and the private code go through the hidden "snapshot" form (Netlify Forms)
//   4. the visitor is taken to their client portal page, clients/home.html, where the result appears.

let S = load();
const save = () => store(S);

/* ---------- Moving between screens ---------- */

const SCREENS = ['start', 'about', 'documents', ...QUESTIONS.map(() => 'question'), 'ready', 'details'];
const Q1 = SCREENS.indexOf('question'), LAST = SCREENS.length;
const LABELS = { about: 'About the business', documents: 'Your documents (optional)', ready: 'Ready to change?', details: 'Last step' };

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

const FIELDS = ['org', 'sector', 'turnover', 'what', 'size', 'stage', 'ownership', 'challenge', 's1', 'p1', 's0', 'p0', 'top', 'email', 'who', 'role'];
const FIGURES = ['s1', 'p1', 's0', 'p0'];

$('goals').innerHTML = Object.entries(GOALS).map(([k, g]) => `<button type="button" data-k="${k}">${g.name}</button>`).join('');
$('ready-rows').innerHTML = READY.map(x => `<div class="ready-row"><div><b>${x[0]}</b><span>${x[1]}</span></div><div class="tri" role="group" aria-label="${x[0]}">${[2, 1, 0].map(v => `<button type="button" data-v="${v}">${READY_WORDS[v]}</button>`).join('')}</div></div>`).join('');

function echo(id) {
  const v = readMoney($(id).value), out = $(id).nextElementSibling;
  out.textContent = v === null ? '' : Number.isNaN(v) ? 'Use a number, such as 850k or 2.4m' : v && Math.abs(v) < 1000 ? `That reads as £${v}. Add k or m if you mean more.` : money(v);
}
function fill() {
  FIELDS.forEach(i => { $(i).value = S[i] || ''; });
  $('ok').checked = !!S.ok;
  FIGURES.forEach(echo);
  if (FIGURES.some(i => S[i])) $('figures').open = true;
  all('#goals button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.goal));
  all('.tri').forEach((t, i) => all('button', t).forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.ready[i])));
}
FIELDS.forEach(i => $(i).addEventListener('input', () => { S[i] = $(i).value; save(); if (FIGURES.includes(i)) echo(i); }));
$('ok').onchange = () => { S.ok = $('ok').checked; save(); };
all('#goals button').forEach(b => b.onclick = () => { S.goal = b.dataset.k; save(); fill(); });
all('.tri').forEach((t, i) => all('button', t).forEach(b => b.onclick = () => { S.ready[i] = +b.dataset.v; save(); fill(); }));

/* ---------- Documents: kept in memory until the visitor asks for their snapshot ---------- */

const MAX_FILES = 8, MAX_MB = 4, TYPES = /\.(pdf|docx|pptx|xlsx|csv|txt|png|jpe?g)$/i;
let files = []; // { kind, file }

function addFiles(kind, list) {
  const problems = [];
  [...list].forEach(file => {
    if (!TYPES.test(file.name)) problems.push(`${file.name} isn’t a type we can read. Save it as a PDF and try again.`);
    else if (file.size > MAX_MB * 1024 * 1024) problems.push(`${file.name} is over ${MAX_MB}MB.`);
    else if (files.length >= MAX_FILES) problems.push(`You can add up to ${MAX_FILES} documents.`);
    else if (!files.some(f => f.file.name === file.name && f.file.size === file.size)) files.push({ kind, file });
  });
  all('.err', $('documents'))[0].textContent = [...new Set(problems)].join(' ');
  showFiles();
}
function showFiles() {
  all('.drop').forEach(z => {
    const list = all('ul', z.parentElement)[0];
    list.innerHTML = '';
    files.filter(f => f.kind === z.dataset.kind).forEach(f => {
      const li = document.createElement('li'), name = document.createElement('span'), remove = document.createElement('button');
      name.textContent = f.file.name;
      remove.type = 'button'; remove.textContent = 'Remove'; remove.setAttribute('aria-label', 'Remove ' + f.file.name);
      remove.onclick = () => { files = files.filter(x => x !== f); showFiles(); };
      li.append(name, remove); list.append(li);
    });
  });
  $('docs-next').textContent = files.length || FIGURES.some(i => S[i]) ? 'Next' : 'Skip for now';
}
all('.drop').forEach(z => {
  const input = all('input', z)[0];
  input.onchange = () => { addFiles(z.dataset.kind, input.files); input.value = ''; };
  z.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
  z.ondragleave = () => z.classList.remove('over');
  z.ondrop = e => { e.preventDefault(); z.classList.remove('over'); addFiles(z.dataset.kind, e.dataTransfer.files); };
});
FIGURES.forEach(i => $(i).addEventListener('input', showFiles));

/* ---------- Asking for the snapshot ---------- */

// A private code with 60 random bits, without letters and numbers that look alike.
function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(12));
  return 'SNAP-' + [0, 4, 8].map(i => [...r.slice(i, i + 4)].map(n => letters[n % 32]).join('')).join('-');
}

const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] != null && o[k] !== '').map(k => [k, o[k]]));
function brief(d) {
  const r = score(d), figures = FIGURES.every(i => d[i]);
  return {
    about: { Sector: d.sector, ...(d.what && { 'What it does': d.what }), Turnover: d.turnover, 'People employed': d.size, Stage: d.stage, Ownership: d.ownership, 'What matters most': GOALS[d.goal].name, 'Share of sales from biggest customer': d.top ? all(`#top option[value="${d.top}"]`)[0].textContent : 'Not given' },
    challenge: d.challenge,
    scores: Object.fromEntries(r.areas.map(a => [a.name, a.v])),
    answers: Object.fromEntries(QUESTIONS.map(q => [q.text, `${d.ans[q.key]} of 5. ${q.answers[d.ans[q.key] - 1]}`])),
    ready: Object.fromEntries(READY.map((x, i) => [x[0], READY_WORDS[d.ready[i]]])),
    ...(figures && { figures: { 'Sales, last full year': d.s1, 'Profit, last full year': d.p1, 'Sales, the year before': d.s0, 'Profit, the year before': d.p0 } })
  };
}

// Sends the documents and answers, and starts the report.
async function startReport(d) {
  for (const [i, { kind, file }] of files.entries()) {
    $('sending').textContent = `Sending document ${i + 1} of ${files.length}`;
    const res = await fetch('/api/snapshot?' + new URLSearchParams({ id: d.code, name: file.name, kind }), { method: 'POST', body: file });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'The document didn’t send');
  }
  $('sending').textContent = 'Starting your report';
  const saved = pick(d, ['org', 'sector', 'size', 'goal', 'ans', 'ready', 's1', 'p1', 's0', 'p0', 'top']);
  const contact = { ...pick(d, ['who', 'role', 'email', 'turnover', 'stage', 'ownership', 'what', 'challenge']), ok: !!d.ok };
  const res = await fetch('/.netlify/functions/snapshot-background', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: d.code, saved: { ...saved, files: files.length }, contact, ...brief(d) }) });
  if (!res.ok) throw new Error('The report didn’t start');
}

async function sendDetails(d) {
  const r = score(d), e = $('lead').elements;
  const values = {
    name: d.who, role: d.role, email: d.email, organisation: d.org, sector: d.sector, people: d.size, turnover: d.turnover, stage: d.stage, ownership: d.ownership,
    goal: GOALS[d.goal].name, what: d.what, challenge: d.challenge, can_contact: d.ok ? 'Yes' : 'No', portal_code: d.code, documents: files.length,
    overall_score: r.overall.toFixed(1) + ' out of 5', main_constraint: r.low.name,
    answers: [...QUESTIONS.map(q => `${q.text} ${d.ans[q.key]}/5: ${q.answers[d.ans[q.key] - 1]}`), ...READY.map((x, i) => `${x[0]}: ${READY_WORDS[d.ready[i]]}`)].join('\n')
  };
  Object.entries(values).forEach(([k, v]) => { e[k].value = v ?? ''; });
  await sendLead($('lead'));
}

const openPortal = code => { location.href = 'clients/home.html#' + code; };

async function finish() {
  const button = $('get'), error = all('.err', $('details'))[0];
  button.disabled = true;
  S.code = makeCode(); S.files = files.length; // a new code each time, so an earlier snapshot is never overwritten
  try {
    await startReport(S);
    S.status = 'working'; delete S.report;
  } catch (e) {
    $('sending').textContent = ''; button.disabled = false;
    error.textContent = `${e.message}. Please check your connection and try again.`;
    return;
  }
  await sendDetails(S).catch(() => {}); // only brings the email alert: the details are already saved with the snapshot
  S.step = 0; save();
  openPortal(S.code);
}

// Each check returns the message to show, or nothing when the screen is complete.
const CHECKS = {
  about: () => !$('org').value.trim() ? 'Please add the name of your organisation.' : !S.goal && 'Choose what matters most, so the results fit your plans.',
  documents: () => {
    const given = FIGURES.filter(i => $(i).value.trim());
    return given.length && (given.length < 4 ? 'Add all four figures, or clear them.' : !readFigures(S) && 'Please check your figures. Sales must be above zero, and profit must be less than sales.');
  },
  ready: () => { const left = READY.filter((x, i) => S.ready[i] == null).length; return left && `${left} still to answer.`; },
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

const listed = () => { $('listed').hidden = S.ownership !== 'Listed company'; };
$('ownership').addEventListener('input', listed);
$('begin').onclick = () => go(1);
if (S.code) { $('return').hidden = false; $('return-link').href = 'clients/home.html#' + S.code; }

fill();
listed();
showFiles();
go(S.step < SCREENS.length ? S.step : 0, false);
