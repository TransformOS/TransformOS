// Where the operator checks a client's results and approves them: clients/review.html#SNAP-....
// For a Snapshot that means the scores, in scores.js. For a full report, the wording and figures.
// The company can't see any of it until then. netlify/functions/clients.mjs checks the password and holds the report back.

const PASS = 'tos-clients', code = decodeURIComponent(location.hash.slice(1)).toUpperCase();
const PARTS = { // the report's data, in page order, by the title of the page it is on
  Cover: ['company', 'strap', 'headline'], Insight: ['summary', 'worth', 'good', 'bad', 'stake', 'gains', 'brief'],
  'The operating model today': ['tomTitle', 'tomIntro', 'tom', 'tomClose'], 'What is really driving it': ['driversTitle', 'driversIntro', 'drivers', 'not'],
  'Coming over the hill': ['hillTitle', 'hillIntro', 'hill', 'hillNote'], 'The numbers': ['numbersTitle', 'numbersIntro', 'figures', 'panels'],
  'Six views of the business': ['areasTitle', 'areas', 'connects'], 'If nothing changes': ['pathTitle', 'pathIntro', 'path', 'levers'], 'What needs to change': ['answersTitle', 'answersIntro', 'answers', 'social'], Sources: ['sources']
};
const FIXED = ['src', 'summarySrc', 'id', 'url', 'portal']; // these tie the text to its sources
const NAMES = { worth: 'What it is worth', cost: 'If it is left alone', social: 'Beyond the money', today: 'Today, 0 to 5', needed: 'Needed, 1 to 5', level: 'Level, 1 to 5', tied: 'Cash tied up', net: 'Net cash', plans: 'In the plans', what: 'What', happening: 'What is happening', meaning: 'What it could mean', stake: 'What is at stake', path: 'If nothing changes', model: 'Operating model', hill: 'Over the hill', numbers: 'The numbers', areas: 'Six views', not: 'What it is not' };
let client, edits = {};

async function api(options = {}, query = '') {
  const res = await fetch('/api/clients' + query, { cache: 'no-store', ...options, headers: { 'Content-Type': 'application/json', 'x-operator-password': encodeURIComponent(sessionStorage.getItem(PASS) || '') } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'That didn’t work. Please try again.');
  return body;
}

// Every piece of text and every figure in the report, with its place in the data, such as drivers.0.title.
function leaves(v, path, out = []) {
  if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (!FIXED.includes(k)) leaves(x, `${path}.${k}`, out); });
  else if (typeof v === 'number' || (typeof v === 'string' && v)) out.push([path, v]);
  return out;
}
function label(path) {
  const parts = path.split('.'), last = [...parts].reverse().find(p => !/^\d+$/.test(p)), n = parts.find(p => /^\d+$/.test(p));
  const name = NAMES[last] || last.replace(/([A-Z])/g, ' $1').toLowerCase();
  return `${n === undefined ? '' : +n + 1 + '. '}${name[0].toUpperCase()}${name.slice(1)}`;
}
function put(target, path, value) {
  const keys = path.split('.'), last = keys.pop();
  keys.reduce((o, k) => o[k], target)[last] = value;
}

function told() {
  const { saved = {}, contact = {}, unread = [], documents = [] } = client;
  const rows = [['Sector', saved.sector], ['What it does', contact.what], ['People', saved.size], ['Turnover', saved.turnover || contact.turnover], ['Ownership', saved.ownership || contact.ownership], ['Biggest challenge', contact.challenge], ['Figures typed in', saved.s1 && `Sales ${saved.s1}, profit ${saved.p1}. Year before: sales ${saved.s0}, profit ${saved.p0}`], ['Wage bill', saved.wages && `${saved.wages} for ${saved.staff} people`], ['People who left', saved.left], ['People helped', saved.people], ['Not used', unread.join(', ')],
    ...QUESTIONS.map(q => [q.text, saved.ans?.[q.key] && `${saved.ans[q.key]} of 5`])];
  return `<dl>${rows.filter(r => r[1]).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${documents.length ? `<h3>Their documents</h3><p>Only you can open these.</p>${documentList(documents)}` : ''}`;
}

function state() {
  const done = client.status === (client.report ? 'done' : 'snapshot'), p = client.contact || {}, published = client.report?.basis === 'published', name = client.report ? 'TransformOS Insight' : 'TransformOS Snapshot';
  $('state').textContent = done ? 'Approved. They can see it now' : 'Waiting for you';
  $('advice').textContent = done && !p.email ? 'The links in their PDF now open this report on their own page.' : done && !client.report ? 'Tell them it’s ready. The button opens an email for you to read and send. If you move a score now, their page changes too.' : !client.report ? 'They can’t see their score until you approve it. Open any score below to see why it was given, and move it up or down.' : done ? 'Tell them it’s ready. The button opens an email for you to read and send.' : `They can’t see this report until you approve it. Read it through, check the figures ${published ? 'against the published sources on the last page' : `against what they told us${client.documents?.length ? ' and the documents they sent' : ''}`}, and correct anything that is wrong.${published ? ' If you change anything here, save a new PDF to send.' : ''}`;
  $('approve').hidden = done;
  $('email').hidden = !done || !p.email;
  $('email').href = `mailto:${encodeURIComponent(p.email || '')}?subject=${encodeURIComponent(`Your ${name} is ready`)}&body=${encodeURIComponent(`Hello${p.who ? ' ' + p.who : ''},

The ${name} for ${client.name} is ready. You can read it here and save it as a PDF:
${new URL('home.html#' + code, location.href)}

Your private code is ${code}. Anyone with the code can open the page, so keep it safe.

Kris Hicks
Executive Director
TransformOS
07891 174550`)}`;
}

async function send(release) {
  const buttons = [$('approve'), $('save')];
  buttons.forEach(b => { b.disabled = true; });
  $('error').textContent = '';
  try {
    client.status = (await api({ method: 'POST', body: JSON.stringify({ id: code, edits, release }) })).status;
    edits = {};
    $('saved').textContent = release ? '' : 'Saved';
    state();
  } catch (e) { $('error').textContent = e.message; $('save').disabled = !Object.keys(edits).length; }
  $('approve').disabled = false;
}

let timer;
$('edits').addEventListener('input', e => {
  const path = e.target.dataset.path, number = e.target.type === 'number', value = number ? parseFloat(e.target.value) : e.target.value;
  if (!path || (number && !Number.isFinite(value))) return;
  edits[path] = value;
  put(client.report, path, value);
  $('save').disabled = false;
  $('saved').textContent = 'You have changes to save';
  clearTimeout(timer);
  timer = setTimeout(() => drawReport(client.report), 500);
});
$('approve').onclick = () => {
  if (typing.size) { $('error').textContent = 'You have typed a score and not saved it. Save it first, or reload the page to drop it.'; return; }
  send(true);
};
$('save').onclick = () => send(false);
$('pdf').onclick = () => print();
addEventListener('beforeunload', e => { if (Object.keys(edits).length) e.preventDefault(); });
addEventListener('hashchange', () => location.reload());

(async () => {
  if (!sessionStorage.getItem(PASS)) { location.replace('all.html#' + code); return; } // sign in there, then come back
  try {
    client = await api({}, '?id=' + encodeURIComponent(code));
    $('who').textContent = client.name;
    $('about').textContent = [client.contact?.who, client.contact?.role, client.contact?.email].filter(Boolean).join(', ');
    $('told').innerHTML = told();
    $('told').parentElement.hidden = client.report?.basis === 'published';
    if (!client.report) {
      $('edits').parentElement.hidden = $('save').hidden = true;
      showScores(); state();
      $('message').hidden = true; $('page').hidden = false;
      return;
    }
    $('edits').innerHTML = '<p>The report below changes as you type. Save or approve to keep it.</p>' + Object.entries(PARTS).map(([title, keys]) => {
      const fields = keys.flatMap(k => client.report[k] ? leaves(client.report[k], k) : []);
      return fields.length ? `<h3>${title}</h3>` + fields.map(([p, v]) => `<label class="f">${esc(label(p))}${typeof v === 'number' ? `<input type="number" step="any" data-path="${p}" value="${v}">` : `<textarea rows="${Math.min(6, Math.ceil(v.length / 60))}" data-path="${p}">${esc(v)}</textarea>`}</label>`).join('') : '';
    }).join('');
    state();
    drawReport(client.report);
    $('message').hidden = true; $('page').hidden = false;
  } catch (e) { $('message').textContent = e.message; }
})();
