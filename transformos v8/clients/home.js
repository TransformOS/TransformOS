// The client portal page for one organisation, opened with its private code: clients/home.html#SNAP-....
// Shows the snapshot report now. Later stages of the journey will open from here too.

const EVERY = 5000, GIVE_UP = 14 * 60 * 1000; // how often to ask for the report, and for how long

// Saved answers can come from anywhere, so only well-formed ones are drawn.
function clean(d) {
  const ok = d && QUESTIONS.every(q => [1, 2, 3, 4, 5].includes(d.ans?.[q.key])) && READY.every((x, i) => [0, 1, 2].includes(d.ready?.[i]));
  return ok ? d : null;
}

// The report sits in its own shadow root, so its styles and the website's can't affect each other.
function showReport(d) {
  const host = $('report'), root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  root.innerHTML = `<link rel="stylesheet" href="../report/report.css">${snapshotReport(d, { light: '../assets/logo-light.svg', dark: '../assets/logo.svg' })}`;
  $('result').innerHTML = '';
  $('report-head').hidden = false;
  document.body.classList.add('has-report');
}

function show(d, first) {
  $('message').hidden = true;
  $('stage1').textContent = d.report ? 'Complete' : d.status === 'working' ? 'Being written' : 'Report not ready';
  $('page').hidden = false;
  if (d.report) {
    showReport(d.report);
    $('report-note').textContent = d.unread?.length ? `We couldn’t use ${d.unread.join(', ')}. Saving it as a smaller PDF usually fixes this.` : 'Written by the TransformOS AI from your answers and documents. Check it against what you know before you act on it.';
  } else result(d, $('result'));
  if (first) scrollTo({ top: 0, behavior: 'instant' });
}

async function ask(code) {
  const res = await fetch('/api/snapshot?id=' + code, { cache: 'no-store' });
  if (!res.ok) throw new Error('Not available');
  return res.json();
}

function example() {
  const script = document.createElement('script');
  script.src = '../report/example.js';
  script.onload = () => {
    $('code-box').hidden = $('journey').hidden = $('next').hidden = true;
    $('leave').textContent = 'Back to the snapshot'; $('leave').href = '../snapshot.html';
    show({ report: EXAMPLE_REPORT }, true);
    $('report-title').textContent = 'Example Business Snapshot';
    $('report-note').textContent = 'A made-up company. Yours is written from your own answers and documents.';
  };
  document.body.append(script);
}

async function open(code) {
  if (code === 'EXAMPLE') return example();
  if (sessionStorage.getItem('tos-clients')) { $('leave').textContent = 'All clients'; $('leave').href = 'all.html'; }
  $('code').textContent = code;
  // The browser that filled it in already has the answers, so the scores appear at once.
  const mine = load(), local = mine.code === code ? clean(mine) : null;
  if (local) { show(local, true); if (local.report) return; }
  else $('message').textContent = 'Opening your page';

  const started = Date.now();
  let shown = local;
  const check = async () => {
    let reply = null;
    try { reply = await ask(code); } catch (e) {} // no connection just now, so try again
    const d = shown || clean(reply?.saved), late = Date.now() - started > GIVE_UP;
    if (!d && reply?.status === 'waiting') { $('message').innerHTML = 'We couldn’t find that code. <a href="./">Try again</a>, or email <a href="mailto:kris@transformos.co.uk">kris@transformos.co.uk</a>.'; return; }
    const done = ['done', 'failed'].includes(reply?.status);
    if (d && (done || late || !shown)) {
      d.status = done ? reply.status : late ? 'failed' : 'working';
      if (reply?.report) { d.report = reply.report; d.unread = reply.unread; }
      show(d, !shown);
      shown = d;
      if (local && done) store(d);
    }
    if (!done && !late) setTimeout(check, EVERY);
  };
  check();
}

$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('code').textContent); $('copy').textContent = 'Copied'; } catch (e) { getSelection().selectAllChildren($('code')); }
};
$('pdf').onclick = () => print();
addEventListener('hashchange', () => location.reload());

const code = decodeURIComponent(location.hash.slice(1)).toUpperCase();
if (code) open(code); else location.replace('./');
