// The client portal page for one organisation, opened with its private code: clients/home.html#SNAP-....
// Shows the snapshot now. Later stages of the journey will open from here too.

const EVERY = 4000, GIVE_UP = 10 * 60 * 1000; // how often to ask for the assessment, and for how long

// Saved answers can come from anywhere, so only well-formed ones are drawn.
function clean(d) {
  const ok = d && QUESTIONS.every(q => [1, 2, 3, 4, 5].includes(d.ans?.[q.key])) && READY.every((x, i) => [0, 1, 2].includes(d.ready?.[i]));
  return ok ? d : null;
}

function show(d, first) {
  $('message').hidden = true;
  $('page').hidden = false;
  result(d, $('result'));
  const ai = d.ai?.status === 'done' ? d.ai.result : null;
  if (ai?.questions?.length) {
    $('q-title').textContent = 'Questions it would answer for you';
    $('questions').innerHTML = ai.questions.map(q => `<li>${esc(q)}</li>`).join('');
  }
  if (first) scrollTo({ top: 0, behavior: 'instant' });
}

async function ask(code) {
  const res = await fetch('/api/snapshot?id=' + code, { cache: 'no-store' });
  if (!res.ok) throw new Error('Not available');
  return res.json();
}

async function open(code) {
  if (sessionStorage.getItem('tos-clients')) { $('leave').textContent = 'All clients'; $('leave').href = 'all.html'; }
  if (code === 'EXAMPLE') {
    $('code-box').hidden = true;
    $('leave').textContent = 'Back to the snapshot'; $('leave').href = '../snapshot.html';
    return show(EXAMPLE, true);
  }
  $('code').textContent = code;
  // The browser that filled it in already has the answers, so the scores appear at once.
  const mine = load(), local = mine.code === code ? clean(mine) : null;
  if (local) { show(local, true); if (local.ai?.status === 'done') return; }
  else $('message').textContent = 'Opening your page';

  const started = Date.now();
  let shown = local;
  const check = async () => {
    let reply;
    try { reply = await ask(code); } catch (e) { reply = { status: 'waiting' }; }
    const d = shown || clean(reply.saved);
    if (!d && reply.status === 'waiting') { $('message').innerHTML = 'We couldn’t find that code. <a href="./">Try again</a>, or email <a href="mailto:hello@transformos.co.uk">hello@transformos.co.uk</a>.'; return; }
    const done = ['done', 'failed'].includes(reply.status), late = Date.now() - started > GIVE_UP;
    if (d && (done || late || !shown)) {
      d.ai = done ? { status: reply.status, result: reply.result, unread: reply.unread } : { status: late ? 'failed' : 'working' };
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
addEventListener('hashchange', () => location.reload());

const code = decodeURIComponent(location.hash.slice(1)).toUpperCase();
if (code) open(code); else location.replace('./');
