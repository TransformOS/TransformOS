// The scores on a Snapshot, for the operator to question and change, on review.html. TransformOS gives each one first. The
// operator can open it to see the answer behind it, and move it up or down with a reason. The first score and the reason are
// kept with the client's record, and the company is never sent either.

const mark = v => v == null ? '–' : v.toFixed(1);

// Why TransformOS gave a score: the question, the answer they chose, and what a stronger answer would have been.
function why(item) {
  const asked = QUESTIONS.filter(q => item.from.includes(q.key) && client.saved.ans[q.key]);
  return asked.map(q => {
    const n = client.saved.ans[q.key];
    return `<p><b>${esc(q.text)}</b><br>They chose: “${esc(q.answers[n - 1])}” That is ${n} out of 5.${n < 5 ? `<br>One step up would be: “${esc(q.answers[n])}”` : ' That is the top answer.'}</p>`;
  }).join('') + `<p>${asked.length ? `${asked.length > 1 ? 'The score is the average of these answers, doubled.' : 'The score is that answer, doubled.'} The only evidence is their own answer. Nothing else has been checked.` : 'They didn’t answer anything about this, so it isn’t scored.'}</p>`;
}

function scoreRow(x) {
  const mine = client.changes?.[x.key], now = mine || x;
  return `<details class="sc${mine ? ' mine' : ''}" data-key="${x.key}"><summary><b>${esc(x.name)}</b>${mine ? '<em>Changed by you</em>' : ''}<span class="t">${mark(now.today)}</span><span class="c">${mark(now.could)}</span></summary>
    <div class="sc-in"><div><h3>Why this score?</h3>${why(x)}${mine ? `<p class="first">TransformOS first gave ${mark(x.today)} today and ${mark(x.could)} could be.</p>` : ''}</div>
    <form novalidate><h3>${mine ? 'Your score' : 'Change it'}</h3>
      <div class="two"><label class="f">Today<input name="today" type="number" inputmode="decimal" min="0" max="10" step="0.1" value="${now.today == null ? '' : mark(now.today)}"></label><label class="f">Could be<input name="could" type="number" inputmode="decimal" min="0" max="10" step="0.1" value="${now.could == null ? '' : mark(now.could)}"></label></div>
      <label class="f">Your reason. Only you can see it<textarea name="note" rows="3" maxlength="1000">${esc(mine?.note || '')}</textarea></label>
      <p class="err" role="alert"></p>
      <div class="row"><button class="btn-primary">Save this score</button>${mine ? '<button type="button" class="btn-secondary" data-undo>Put the first score back</button>' : ''}</div></form></div></details>`;
}

function showScores(openKey) {
  const T = client.card, groups = [...new Set(client.scores.map(x => x.group))], n = Object.keys(client.changes || {}).length;
  $('scores').hidden = false;
  $('scores').innerHTML = `<div class="total" role="status"><p>TransformOS score</p><p><strong>${mark(T.today)}</strong> today</p><p class="up"><strong>${mark(T.could)}</strong> could be</p><p class="note">${n ? `You have changed ${n} ${n === 1 ? 'score' : 'scores'}.` : 'These are TransformOS’s own scores. You haven’t changed any yet.'}</p></div>
    ${groups.map((g, i) => `<h2>${esc(g)} <span>${mark(T.groups[i].today)} today, ${mark(T.groups[i].could)} could be</span></h2>${client.scores.filter(x => x.group === g).map(scoreRow).join('')}`).join('')}
    <h2 class="see">What they will see</h2>`;
  const back = openKey && all(`[data-key="${openKey}"]`, $('scores'))[0];
  if (back) { back.open = true; all('summary', back)[0].focus({ preventScroll: true }); }
  drawSnapshot({ ...client.saved, at: client.at, card: T }, '');
}

async function changeOne(box, change) {
  const error = all('.err', box)[0], buttons = all('button', box);
  error.textContent = $('error').textContent = '';
  buttons.forEach(b => { b.disabled = true; });
  try {
    const { changes, card } = await api({ method: 'POST', body: JSON.stringify({ id: code, score: { key: box.dataset.key, ...change } }) });
    Object.assign(client, { changes, card });
    typing.delete(box.dataset.key);
    const y = box.getBoundingClientRect().top;
    showScores(box.dataset.key);
    scrollBy({ top: all(`[data-key="${box.dataset.key}"]`, $('scores'))[0].getBoundingClientRect().top - y, behavior: 'instant' }); // stay on the same row
  } catch (e) { error.textContent = e.message; buttons.forEach(b => { b.disabled = false; }); }
}
const typing = new Set(); // scores with something typed and not saved yet
$('scores').addEventListener('input', e => typing.add(e.target.closest('.sc').dataset.key));
$('scores').addEventListener('submit', e => {
  e.preventDefault();
  const { today, could, note } = e.target.elements;
  changeOne(e.target.closest('.sc'), { today: parseFloat(today.value), could: parseFloat(could.value), note: note.value });
});
$('scores').addEventListener('click', e => { if (e.target.closest('[data-undo]')) changeOne(e.target.closest('.sc'), { undo: true }); });
addEventListener('beforeunload', e => { if (typing.size) e.preventDefault(); });
