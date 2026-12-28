// Starts the TransformOS Insight: clients/insight.html#SNAP-....
// The company already has its Snapshot. Here it can add documents and a few more answers. In this order:
//   1. each document goes to netlify/functions/snapshot.mjs
//   2. the answers go to netlify/functions/snapshot-background.mjs, which writes the report for the operator to check
//   3. the visitor goes back to their portal page, clients/home.html.

const code = decodeURIComponent(location.hash.slice(1)).toUpperCase(), home = 'home.html#' + code;
let S; // the answers behind their Snapshot
const ready = [];

$('ready-rows').innerHTML = READY.map(x => `<div class="ready-row"><div><b>${x[0]}</b><span>${x[1]}</span></div><div class="tri" role="group" aria-label="${x[0]}">${[2, 1, 0].map(v => `<button type="button" data-v="${v}" aria-pressed="false">${READY_WORDS[v]}</button>`).join('')}</div></div>`).join('');
all('.tri').forEach((t, i) => all('button', t).forEach((b, n, list) => b.onclick = () => { ready[i] = +b.dataset.v; list.forEach(x => x.setAttribute('aria-pressed', x === b)); all('.err')[0].textContent = ''; }));

/* ---------- Documents: kept in memory until the visitor presses the button ---------- */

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
  all('.err')[0].textContent = [...new Set(problems)].join(' ');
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
}
all('.drop').forEach(z => {
  const input = all('input', z)[0];
  input.onchange = () => { addFiles(z.dataset.kind, input.files); input.value = ''; };
  z.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
  z.ondragleave = () => z.classList.remove('over');
  z.ondrop = e => { e.preventDefault(); z.classList.remove('over'); addFiles(z.dataset.kind, e.dataTransfer.files); };
});

/* ---------- Asking for the Insight ---------- */

const TOP = { 0: 'Under 10%', 10: '10% to 25%', 25: '25% to 50%', 50: 'Over 50%' };
function brief(d) {
  const r = score(d), given = (name, v) => v ? { [name]: v } : {};
  return {
    about: { Sector: d.sector, ...given('What it does', $('what').value.trim()), Turnover: d.turnover, 'People employed': d.staff || d.size, Stage: d.stage, Ownership: d.ownership, 'What matters most': GOALS[d.goal]?.name, 'Share of sales from biggest customer': TOP[d.top] || 'Not given' },
    challenge: $('challenge').value.trim(),
    scores: Object.fromEntries(r.areas.map(a => [a.name, a.v])),
    answers: Object.fromEntries(QUESTIONS.filter(q => d.ans[q.key]).map(q => [q.text, `${d.ans[q.key]} of 5. ${q.answers[d.ans[q.key] - 1]}`])),
    ready: Object.fromEntries(READY.map((x, i) => [x[0], READY_WORDS[ready[i]]])),
    figures: { ...(readFigures(d) && { 'Sales, last full year': d.s1, 'Profit, last full year': d.p1, 'Sales, the year before': d.s0, 'Profit, the year before': d.p0 }), ...given('Total wage bill, last full year', d.wages), ...given('People who left, last full year', d.left), ...given('People helped, last full year', d.people) }
  };
}

async function start() {
  for (const [i, { kind, file }] of files.entries()) {
    if (file.sent) continue; // sent before a try that failed later on
    $('sending').textContent = `Sending document ${i + 1} of ${files.length}`;
    const res = await fetch('/api/snapshot?' + new URLSearchParams({ id: code, name: file.name, kind }), { method: 'POST', body: file });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'The document didn’t send');
    file.sent = true;
  }
  $('sending').textContent = 'Starting your Insight';
  const res = await fetch('/.netlify/functions/snapshot-background', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: code, readiness: ready, what: $('what').value.trim(), ...brief(S) }) });
  if (!res.ok) throw new Error('Your Insight didn’t start');
}

$('insight').onsubmit = async e => {
  e.preventDefault();
  const left = READY.filter((x, i) => ready[i] == null).length, error = all('.err')[0];
  if (left) { error.textContent = `${left} of the five conditions still to answer.`; return; }
  $('get').disabled = true;
  try { await start(); }
  catch (err) {
    $('sending').textContent = ''; $('get').disabled = false;
    error.textContent = `${err.message.replace(/\.$/, '')}. Please try again.`;
    return;
  }
  sessionStorage.setItem('tos-asked', code); // the server may not have caught up by the time the portal opens
  location.href = home;
};

(async () => {
  $('leave').href = $('back').href = home;
  addEventListener('hashchange', () => location.reload());
  if (!code) { location.replace('./'); return; }
  try {
    const reply = await (await fetch('/api/snapshot?id=' + encodeURIComponent(code), { cache: 'no-store' })).json();
    if (reply.status !== 'snapshot' || !reply.open) { location.replace(home); return; } // already asked for, not open to them yet, or no such code
    S = reply.saved;
  } catch (e) { $('message').textContent = 'This page didn’t load. Please check your connection and try again.'; return; }
  $('listed').hidden = S.ownership !== 'Listed company';
  $('message').hidden = true; $('insight').hidden = false;
})();
