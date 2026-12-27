// The client portal page for one organisation, opened with its private code: clients/home.html#SNAP-....
// Shows the snapshot report now. Later stages of the journey will open from here too.

const EVERY = 60 * 1000, FOR = 2 * 60 * 60 * 1000; // while the page is open: how often to look for the report, and for how long

// Saved answers can come from anywhere, so only well-formed ones are drawn.
function clean(d) {
  const ok = d && QUESTIONS.every(q => [1, 2, 3, 4, 5].includes(d.ans?.[q.key])) && READY.every((x, i) => [0, 1, 2].includes(d.ready?.[i]));
  return ok ? d : null;
}

function show(d, first) {
  $('message').hidden = true;
  $('stage1').textContent = d.report ? 'Complete' : d.status === 'failed' ? 'Report not ready' : 'Being checked';
  $('page').hidden = false;
  if (d.report) {
    drawReport(d.report);
    $('result').innerHTML = '';
    $('report-head').hidden = false;
    $('report-note').textContent = d.unread?.length ? `We couldn’t use ${d.unread.join(', ')}. Saving it as a smaller PDF usually fixes this.` : `Written by TransformOS from ${d.report.basis === 'published' ? 'published information' : 'your answers and documents'}, and checked by a person before you saw it.`;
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
  if (local) { show(local, true); }
  else $('message').textContent = 'Opening your page';

  // The report arrives once it has been checked, which can be a day later, so most people come back for it.
  const started = Date.now();
  let shown = local;
  const check = async () => {
    let reply = null;
    try { reply = await ask(code); } catch (e) {} // no connection just now, so try again
    const d = shown || (reply?.report ? reply.saved : clean(reply?.saved)); // a report made by hand has no answers
    if (!d && reply?.status === 'review') $('message').textContent = 'This snapshot isn’t ready yet. Please come back to this page later.';
    if (!d && reply?.status === 'waiting') { $('message').innerHTML = 'We couldn’t find that code. <a href="./">Try again</a>, or email <a href="mailto:kris@transformos.co.uk">kris@transformos.co.uk</a>.'; return; }
    const over = ['done', 'failed'].includes(reply?.status);
    if (d && (over || !shown)) {
      d.status = reply.status;
      if (reply.report) { d.report = reply.report; d.unread = reply.unread; }
      show(d, !shown);
      shown = d;
    }
    if (!over && Date.now() - started < FOR) setTimeout(check, shown ? EVERY : 5000);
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
