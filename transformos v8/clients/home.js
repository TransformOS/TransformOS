// The client portal page for one organisation, opened with its private code: clients/home.html#SNAP-....
// Nothing about a Snapshot arrives here until the operator has checked its scores. Until then the page says it is on its way.
// A TransformOS Insight comes from the server in the same way. A company can start its Insight once the server says it is open; until then the buttons lead to
// the order link, or to the enquiry form while payments are off. Later stages of the journey will open from here too.

const EVERY = 60 * 1000, FOR = 2 * 60 * 60 * 1000; // while something is being checked: how often to look for it, and for how long
let client, showing;

// Only a Snapshot whose scores have been checked is drawn.
const clean = d => d?.card ? d : null;

function wait() {
  $('message').hidden = true;
  $('page').hidden = false;
  $('report-title').textContent = 'Your TransformOS score is on its way';
  $('report-note').textContent = 'Thank you, we have everything we need. A transformation expert checks every score. We’ll email you when yours is ready, within one working day, and it will be on this page.';
  $('stage-snapshot').className = 'now'; $('stage1').textContent = 'Being checked';
  $('stage-insight').className = '';
  $('pdf').hidden = $('next').hidden = $('buy-insight').hidden = true;
}

function show(which) {
  const { saved, status, report, unread, code } = client, insight = 'insight.html#' + code, asked = status !== 'snapshot', start = !asked && client.open;
  showing = which;
  $('message').hidden = true;
  $('page').hidden = $('pdf').hidden = false;
  $('stage-snapshot').className = 'done'; $('stage1').textContent = 'Ready';
  if (which === 'insight') drawReport(report); else drawSnapshot(saved, asked ? '' : start ? insight : $('buy-insight').getAttribute('href'));
  $('report-title').textContent = `Your TransformOS ${which === 'insight' ? 'Insight' : 'Snapshot'}`;
  $('report-note').textContent = which === 'insight' ? (unread?.length ? `We couldn’t use ${unread.join(', ')}. Saving it as a smaller PDF usually fixes this.` : `Written by TransformOS from ${report.basis === 'published' ? 'published information' : 'your answers and documents'}, and checked by a transformation expert before you saw it.`)
    : asked && !report && status !== 'failed' ? 'We’re preparing your TransformOS Insight. A transformation expert checks every one, and we’ll email you when yours is ready, within one working day.'
    : status === 'failed' ? 'Something went wrong on our side with your TransformOS Insight. Email kris@transformos.co.uk with your code and we’ll put it right.'
    : 'From your own answers and figures. A transformation expert at TransformOS checked the scores.';

  $('stage-snapshot').hidden = !clean(saved); // a company whose Insight was made from published information has no Snapshot
  $('see-snapshot').hidden = !report || which === 'snapshot';
  $('see-insight').hidden = !report || which === 'insight';
  $('stage-insight').className = report ? 'done' : 'now';
  $('stage2').textContent = report ? 'Ready' : status === 'failed' ? 'Not ready' : asked ? 'Being prepared' : start ? 'Ready to start' : '£250';
  $('stage-case').className = report ? 'now' : '';
  $('get-insight').hidden = $('next-insight').hidden = !start;
  $('buy-insight').hidden = $('next-buy').hidden = asked || start;
  $('get-insight').href = $('next-insight').href = insight;
  $('ask-case').hidden = $('next-case').hidden = !report;
  $('next').hidden = asked && !report;
  $('next-title').textContent = report ? 'Next: the plan to make it happen' : 'Next: how to get there';
  $('next-text').textContent = report ? 'Your Insight says what needs to change. The Transformation Business Case turns it into a roadmap, a target operating model and a costed case your board can decide on.' : 'Your Snapshot shows where you’re heading and what the difference is worth. Your TransformOS Insight is the full diagnostic, and shows you how to get there: your strategic opportunities, operational excellence and the options open to you.';
}
// The report is drawn apart from the page, so its button is told here which product the enquiry form should choose.
$('report').addEventListener('click', e => { if (e.composedPath()[0].closest?.('.who .btn') && !client.open) try { sessionStorage.setItem('product', 'diagnostic'); } catch (err) {} });
$('see-snapshot').onclick = () => { show('snapshot'); $('report-title').focus(); };
$('see-insight').onclick = () => { show('insight'); $('report-title').focus(); };

async function ask(code) {
  const res = await fetch('/api/snapshot?id=' + code, { cache: 'no-store' });
  if (!res.ok) throw new Error('Not available');
  return res.json();
}

// clients/home.html#example is a made-up Snapshot, and #example-insight the parked report that the Insight will
// be built from, which no page links to.
function example(which) {
  const script = document.createElement('script');
  script.src = '../report/example.js';
  script.onload = () => {
    client = { saved: EXAMPLE_SNAPSHOT, status: 'done', report: EXAMPLE_REPORT, code: '' };
    show(which);
    $('code-box').hidden = $('journey').hidden = $('next').hidden = true;
    $('leave').textContent = 'Back to the snapshot'; $('leave').href = '../snapshot.html';
    $('report-title').textContent = `Example TransformOS ${which === 'insight' ? 'Insight' : 'Snapshot'}`;
    $('report-note').innerHTML = which === 'insight' ? 'A made-up company. Yours is written from your own answers and documents. <a href="#example">See its Snapshot</a>' : 'A made-up company. Yours is worked out from your own answers and figures.';
  };
  document.body.append(script);
}

async function open(code) {
  if (code.startsWith('EXAMPLE')) return example(code === 'EXAMPLE' ? 'snapshot' : 'insight');
  if (sessionStorage.getItem('tos-clients')) { $('leave').textContent = 'All clients'; $('leave').href = 'all.html'; }
  $('code').textContent = code;
  $('message').textContent = 'Opening your page';

  // Checking can take a day, so most people come back for it.
  const started = Date.now();
  const check = async () => {
    let reply = null;
    try { reply = await ask(code); } catch (e) {} // no connection just now, so try again
    if (reply?.status === 'waiting') { $('message').innerHTML = 'We couldn’t find that code. <a href="./">Try again</a>, or email <a href="mailto:kris@transformos.co.uk">kris@transformos.co.uk</a>.'; return; }
    if (reply?.status === 'scoring') wait();
    else if (reply) {
      const saved = clean(reply.saved);
      if (!saved && !reply.report) $('message').textContent = 'This page isn’t ready yet. Please come back to it later.';
      else if (reply.status === 'snapshot' && !client?.asked && sessionStorage.getItem('tos-asked') === code) { client = { ...reply, saved, status: 'working', asked: true, code }; show('snapshot'); return setTimeout(check, 5000); } // just asked for, and not started yet
      else if (!client || client.status !== reply.status || !!client.open !== !!reply.open) {
        const had = client?.report;
        client = { ...reply, saved: saved && { ...saved, at: reply.at }, code };
        show(reply.report && !had ? 'insight' : showing || 'snapshot');
      }
      if (['snapshot', 'done', 'failed'].includes(reply.status)) return;
    }
    if (Date.now() - started < FOR) setTimeout(check, client || reply?.status === 'scoring' ? EVERY : 5000);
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
