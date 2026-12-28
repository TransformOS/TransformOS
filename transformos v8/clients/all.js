// The operator's working list of every client, A to Z. The password is checked by
// netlify/functions/clients.mjs and kept only until this browser tab is closed.

const STAGES = ['TransformOS Snapshot', 'TransformOS Insight', 'Transformation Business Case', 'Enterprise Transformation', 'Investment Readiness', 'Exit Readiness', 'Board Simulation & Sandbox', 'Not going ahead'];
const PASS = 'tos-clients';
let clients = [];

async function api(options = {}, query = '') {
  const res = await fetch('/api/clients' + query, { cache: 'no-store', ...options, headers: { 'Content-Type': 'application/json', 'x-operator-password': encodeURIComponent(sessionStorage.getItem(PASS) || '') } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || (res.status === 429 ? 'Too many tries. Wait a minute, then try again.' : 'The list didn’t load. Please try again.'));
  return body;
}

const day = at => at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const REPORT = { working: 'Being written', review: 'Waiting for you to check it', done: 'Approved, they can see it', failed: 'Did not complete' };
const progressOf = c => c.status === 'working' && Date.now() - new Date(c.at) > 20 * 60 * 1000 ? 'failed' : c.status; // Netlify stops it after 15 minutes
// The stage the operator chose or, until then, the one the server gives.
const stageOf = c => c.record?.stage || c.stage || 'Eight-stage workspace';
const initial = name => /^[a-z]/i.test(name) ? name[0].toUpperCase() : '0–9';

function facts(c) {
  const p = c.contact || {}, rows = [];
  if (p.email) rows.push(['Contact', `${[p.who, p.role].filter(Boolean).map(esc).join(', ')} <a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`]);
  if (c.contact) rows.push(['Happy to be contacted', p.ok ? 'Yes' : 'No']);
  if (c.card) {
    const low = c.card.groups.flatMap(g => g.items).filter(x => x.today != null).reduce((a, b) => b.today < a.today ? b : a);
    rows.push(['TransformOS score', `${c.card.today.toFixed(1)} out of 10 today, ${c.card.could.toFixed(1)} could be. Lowest: ${esc(low.name.toLowerCase())}, ${low.today.toFixed(1)}`]);
    rows.push(['Snapshot', c.status === 'scoring' ? 'Waiting for you to check it' : 'Approved, they can see it']);
  }
  if (REPORT[c.status]) rows.push(['Full report', REPORT[progressOf(c)]]);
  if (c.dollars) rows.push(['Cost of the Insight', `$${c.dollars.toFixed(2)} of AI use`]);
  if (c.type === 'workspace') rows.push(['Progress', `${c.done} of 8 stages complete`]);
  if (p.challenge) rows.push(['Biggest challenge', esc(p.challenge)]);
  const about = [c.saved?.sector || c.sector, c.saved?.size && c.saved.size + ' people', c.saved?.turnover || p.turnover, c.saved?.stage || p.stage, c.saved?.ownership || p.ownership].filter(Boolean).map(esc).join(' · ');
  if (about) rows.push(['About', about]);
  if (c.code) rows.push(['Portal code', esc(c.code)]);
  if (c.type === 'snapshot') rows.push(['Kept until', c.keptUntil ? `${day(c.keptUntil)}, or longer if you move them to a later stage` : 'They stop being a client']);
  if (c.documents?.length) rows.push(['Their documents', documentList(c.documents)]);
  return `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

// Deleting takes two presses: the first shows what will go, the second does it.
const remove = c => c.type !== 'snapshot' ? '' : `<details class="more remove"><summary>Delete</summary><div class="more-in"><p>If a company asks you to delete what you hold, do it here. It can’t be undone.</p>
  <p class="row">${c.documents?.length ? '<button type="button" class="btn-secondary" data-delete="documents">Delete their documents</button>' : ''}<button type="button" class="btn-secondary" data-delete="everything">Delete everything about them</button></p><p class="err" role="alert"></p></div></details>`;

function card(c, i) {
  const stage = stageOf(c), options = STAGES.includes(stage) ? STAGES : [stage, ...STAGES];
  return `<details class="client" data-i="${i}"><summary><b>${esc(c.name)}</b><span class="at">${esc(stage)}</span><span class="next-step">${esc(c.record?.next || '')}</span><span class="date">${day(c.at)}</span></summary>
    <div class="client-in"><div>${facts(c)}
      <p class="row">${c.type === 'snapshot' ? `${c.card ? `<a class="btn-primary" href="review.html#${esc(c.code)}">${c.status === 'scoring' ? 'Check the scores' : 'See the scores'}</a>` : ''}${c.status === 'review' || c.status === 'done' ? `<a class="btn-primary" href="review.html#${esc(c.code)}">${c.status === 'review' ? 'Check the Insight' : 'Open the Insight'}</a>` : ''}<a class="btn-secondary" href="home.html#${esc(c.code)}">See what they see</a>`
        : `<button type="button" class="btn-primary" data-workspace>Open workspace</button>${c.code ? `<a class="btn-secondary" href="portal.html?code=${encodeURIComponent(c.code)}">See what they see</a>` : ''}`}</p>${remove(c)}</div>
    <div><label class="f">Stage<select data-f="stage">${options.map(s => `<option${s === stage ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      <label class="f">Next step<input data-f="next" maxlength="300" value="${esc(c.record?.next || '')}"></label>
      <label class="f">Your notes<textarea data-f="notes" rows="6" maxlength="10000">${esc(c.record?.notes || '')}</textarea></label>
      <p class="note" data-saved role="status">Only you can see this. It saves as you type.</p></div></div></details>`;
}

function draw() {
  const words = $('find').value.trim().toLowerCase(), stage = $('at-stage').value;
  const shown = clients.map((c, i) => [c, i]).filter(([c]) => (!stage || stageOf(c) === stage) && [c.name, c.contact?.who, c.contact?.email, c.code].join(' ').toLowerCase().includes(words));
  let letter = '';
  $('list').innerHTML = shown.map(([c, i]) => {
    const l = initial(c.name), head = l !== letter ? `<h2 class="letter">${l}</h2>` : '';
    letter = l;
    return head + card(c, i);
  }).join('') || `<p class="body-text">${clients.length ? 'No client matches that.' : 'No clients yet. Each new snapshot will appear here by itself.'}</p>`;
  $('count').textContent = `${clients.length} ${clients.length === 1 ? 'client' : 'clients'}${shown.length < clients.length ? `, ${shown.length} shown` : ''}`;
}

const waiting = {}; // one save timer for each client
$('list').addEventListener('input', e => {
  const field = e.target.dataset.f, box = e.target.closest('.client');
  if (!field) return;
  const c = clients[box.dataset.i], saved = all('[data-saved]', box)[0];
  c.record = { ...c.record, [field]: e.target.value };
  all('.at', box)[0].textContent = stageOf(c);
  all('.next-step', box)[0].textContent = c.record.next || '';
  saved.textContent = 'Saving';
  clearTimeout(waiting[c.id]);
  waiting[c.id] = setTimeout(async () => {
    delete waiting[c.id];
    try { await api({ method: 'PUT', body: JSON.stringify({ id: c.id, ...c.record }) }); if (!waiting[c.id]) saved.textContent = 'Saved'; }
    catch (err) { saved.textContent = 'Not saved. Check your connection, then type again.'; waiting[c.id] = 'failed'; }
  }, 1200);
});
$('list').addEventListener('click', e => {
  if (!e.target.closest('[data-workspace]')) return;
  localStorage.setItem('tos_company_id', clients[e.target.closest('.client').dataset.i].id); // how workspace.html picks its client
  location.href = '../workspace.html';
});
$('list').addEventListener('click', async e => {
  const button = e.target.closest('[data-delete]');
  if (!button) return;
  const box = button.closest('.client'), c = clients[box.dataset.i], what = button.dataset.delete;
  if (!button.dataset.sure) { button.dataset.sure = 'yes'; button.textContent = what === 'documents' ? 'Yes, delete the documents' : 'Yes, delete everything'; return; }
  button.disabled = true;
  try {
    clearTimeout(waiting[c.id]); delete waiting[c.id]; // a note still waiting to save would bring the record back
    await api({ method: 'DELETE' }, `?id=${encodeURIComponent(c.id)}&what=${what}`);
    if (what === 'everything') clients = clients.filter(x => x !== c); else c.documents = [];
    showWaiting(); draw();
  } catch (err) { all('.remove .err', box)[0].textContent = err.message; button.disabled = false; }
});
addEventListener('beforeunload', e => { if (Object.keys(waiting).length) e.preventDefault(); });

function showWaiting() {
  const ready = clients.filter(c => ['scoring', 'review'].includes(c.status));
  $('to-check').hidden = !ready.length;
  $('to-check').innerHTML = `<h2>${ready.length === 1 ? 'One client is' : ready.length + ' clients are'} waiting for you to check</h2><ul>${ready.map(c => `<li><a href="review.html#${esc(c.code)}">${esc(c.name)}</a> <span class="note">${day(c.at)}</span></li>`).join('')}</ul>`;
}

async function openList() {
  const error = all('.err', $('signin'))[0];
  error.textContent = '';
  try {
    const d = await api();
    clients = d.clients.map(c => ({ ...c, name: c.name || 'No name given' })).sort((a, b) => a.name.trim().localeCompare(b.name.trim(), 'en', { sensitivity: 'base', numeric: true }));
    $('missing').textContent = d.missing.length ? `Your ${d.missing.join(' and ')} didn’t load, so this list is incomplete. Reload to try again.` : '';
    $('signin').hidden = true; $('clients').hidden = $('out').hidden = false;
    showWaiting();
    if (location.hash) location.replace('review.html' + location.hash); // came from the email about one Insight
    draw();
  } catch (err) {
    sessionStorage.removeItem(PASS);
    error.textContent = err.message;
  }
}

$('at-stage').innerHTML += STAGES.map(s => `<option>${esc(s)}</option>`).join('') + '<option>Eight-stage workspace</option>';
// A report made with report/build.cjs. Its snapshot.json gives it a page of its own, which then waits to be checked.
$('add').onchange = async e => {
  const [file] = e.target.files, error = $('add-error');
  e.target.value = '';
  if (!file) return;
  error.textContent = '';
  let report;
  try { report = JSON.parse(await file.text()); insightReport(report, {}); } // drawing it proves nothing is missing
  catch (err) { error.textContent = 'That isn’t a report file. Choose the snapshot.json made with the report.'; return; }
  try { location.href = 'review.html#' + (await api({ method: 'POST', body: JSON.stringify({ add: report }) })).id; }
  catch (err) { error.textContent = err.message; }
};
$('find').oninput = $('at-stage').onchange = draw;
$('signin').onsubmit = e => { e.preventDefault(); sessionStorage.setItem(PASS, $('password').value); openList(); };
$('out').onclick = () => { sessionStorage.removeItem(PASS); location.reload(); };
if (sessionStorage.getItem(PASS)) openList();
