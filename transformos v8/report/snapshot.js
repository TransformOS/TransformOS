// Draws the free Business Snapshot: two pages, worked out here from the company's own answers and figures.
// Nobody checks it before the company sees it, so it follows three rules:
//   - every amount is a sum the reader can repeat from what they typed in, and the page says how it was reached;
//   - where there isn't enough to work out an amount, it says so in words;
//   - it names what would need to change, never how to do it.
// It opens with what the hindsight is worth in money, then says what that could mean for people.
// Needs snapshot-result.js, and is styled by snapshot.css. No AI is used.

const snapshotPages = (() => {
  const GOLD = '#E8B454', GREY = '#9FB0C1', WHITE = '#F2EDE4', SITE = 'https://transformos.co.uk/';
  const SAME = 0.5; // pence in each £1. A margin that moved by less than this is treated as unchanged
  const MOST = 5;   // pence in each £1. A bigger one-year rise than this isn't assumed to happen twice
  const pence = v => { const t = Math.abs(v * 100).toFixed(1).replace('.0', ''); return `${v < 0 ? '−' : ''}${t}p`; };
  const last = a => a[a.length - 1];

  // What each turnover band says one penny in every £1 is worth, for a visitor who gave no figures.
  const BANDS = { 'Under £500k': [0, 5e3], '£500k to £1m': [5e3, 1e4], '£1m to £3m': [1e4, 3e4], '£3m to £10m': [3e4, 1e5], '£10m to £25m': [1e5, 25e4], '£25m to £50m': [25e4, 5e5], '£50m to £100m': [5e5, 1e6], 'Over £100m': [1e6, 0] };
  const penny = band => { const [a, b] = BANDS[band] || []; return !BANDS[band] ? '' : !a ? `Up to ${money(b)}` : !b ? `${money(a)} or more` : `${money(a)} to ${money(b)}`; };

  // Where the figures lead if nothing changes, and where they could lead instead.
  // left and right: the two amounts, or words. path: profit for the next three years on each course.
  function outlook(f, w) {
    const { s1, p1, now, before } = f, moved = (now - before) * 100, one = s1 / 100, level = [p1, p1, p1];
    const rise = to => [1, 2, 3].map(n => p1 + (to - p1) * n / 3);
    const odd = f.unusual ? ` ${w.Sales} or costs moved by more than ${LIMIT}% last year, which is too unusual to carry forward.` : '';
    const small = { // the smallest claim there is: one more penny kept
      kind: 'penny', left: [money(p1), `${w.profit} a year if things stay as they are. That is last year’s figure.${odd}`],
      right: [money(p1 + one), `${w.profit} a year, by keeping one more penny of each £1 of ${w.sales}.`],
      flat: level, could: rise(p1 + one), gain: one,
      line: `Every penny kept from each £1 of ${w.sales} is worth ${money(one)} a year.`,
      how: `One penny in every £1 of last year’s ${money(s1)} of ${w.sales} is ${money(one)}. Added to last year’s ${money(p1)}, that makes ${money(p1 + one)}. Each further penny adds the same again.`
    };

    if (p1 < 0) {
      const back = before > 0 && !f.unusual, to = back ? s1 * before : 0;
      return { kind: back ? 'restore' : 'even', left: [money(p1), `a year. That is the loss you made last year, and what continues if nothing changes.${odd}`],
        right: back ? [money(to), `${w.profit} a year, on last year’s ${w.sales}, at the margin you kept the year before.`] : ['Break even', `would be ${money(-p1)} a year better than last year.`],
        flat: level, could: rise(to), gain: to - p1,
        line: `The whole difference is ${pence((to - p1) / s1)} in every £1 of ${w.sales}.`,
        how: back ? `The year before, you kept ${pence(before)} of each £1 of ${w.sales}. On last year’s ${money(s1)}, that is ${money(to)}.` : `Last year’s loss of ${money(-p1)} is ${pence(-now)} of each £1 of ${w.sales}. Saving or earning that much more in each £1 would close it.` };
    }
    if (moved <= -SAME && !f.unusual) {
      const path = [1, 2, 3].map(n => s1 * f.sales ** n - (s1 - p1) * f.costs ** n), loss = path.findIndex(v => v < 0) + 1;
      const holds = f.sales < 1, sales = holds ? s1 : s1 * f.sales ** 3, to = sales * before, gain = to - last(path);
      const why = `The year before, you kept ${pence(before)} of each £1 of ${w.sales}. Last year you kept ${pence(now)}.`;
      return { kind: 'restore', left: [loss ? `A loss by year ${loss}` : money(last(path)), `${loss ? '' : `${w.profit} in year three `}if ${w.sales} and costs keep moving as they did last year. Last year you made ${money(p1)}.`],
        right: [money(to), `${w.profit} a year by year three, ${holds ? `if ${w.sales} ${w.hold} at last year’s level` : `on the same ${w.sales}`}, at the margin you kept the year before.`],
        flat: loss ? path.slice(0, loss) : path, could: rise(to), gain: loss ? to - p1 : gain,
        line: loss ? why : `About ${money(gain)} more ${w.profit} a year${holds ? '.' : `. The whole difference is ${pence(gain / sales)} in every £1 of ${w.sales}.`}`,
        how: `${why} ${holds ? `On last year’s ${money(s1)}` : `If ${w.sales} ${w.grow} ${money(sales)} in year three, and at that margin`}, ${holds ? `the earlier margin gives ${money(to)}` : `that gives ${money(to)}`}.` };
    }
    if (moved >= SAME && moved <= MOST && !f.unusual) {
      const more = s1 * (now - before);
      return { kind: 'repeat', left: [money(p1), `${w.profit} a year if you stop where you are. That is last year’s figure.`],
        right: [money(p1 + more), `${w.profit} a year, on last year’s ${w.sales}, if the margin improves once more by as much as it did last year.`],
        flat: level, could: rise(p1 + more), gain: more,
        line: `You have done it once. The same again is worth ${money(more)} a year.`,
        how: `You kept ${pence(before)} of each £1 of ${w.sales} the year before and ${pence(now)} last year. The same improvement again, on last year’s ${money(s1)}, adds ${money(more)} to ${money(p1)}.` };
    }
    return small;
  }

  const text = (x, y, t, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 14}" fill="${o.f || '#B8C4D0'}"${o.w ? ` font-weight="${o.w}"` : ''} stroke="#0D1B2A" stroke-width="5" paint-order="stroke">${t}</text>`;
  function chart(f, o, w, narrow) {
    const W = narrow ? 380 : 780, H = narrow ? 300 : 236, left = narrow ? 30 : 46, step = narrow ? 67 : 134, size = narrow ? 14 : 16;
    const past = [f.p0, f.p1], flat = [f.p1, ...o.flat], could = [f.p1, ...o.could], every = [0, ...past, ...flat, ...could];
    const top = Math.max(...every), low = Math.min(...every), span = top - low || 1, high = 40, deep = H - 58;
    const X = i => left + i * step, Y = v => high + (top - v) / span * (deep - high);
    const line = (p, i, c, dash) => `<path d="M${p.map((v, n) => `${X(i + n).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}" fill="none" stroke="${c}" stroke-width="${dash ? 2.5 : 3}"${dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    const dot = (i, v, c) => `<circle cx="${X(i)}" cy="${Y(v).toFixed(1)}" r="5" fill="${c}" stroke="#0D1B2A" stroke-width="2"/>`;
    const years = ['Year before', 'Last year', 'Year 1', 'Year 2', 'Year 3'], over = f.p0 >= f.p1 ? 1 : -1;
    // The two courses are named where they end, kept apart when they end close together.
    const end = flat.length, a = Y(last(could)), b = Math.max(Y(last(flat)), end === 4 ? a + (narrow ? 44 : 22) : 0);
    const name = (i, y, t, c, up) => narrow ? text(Math.min(X(i) + 8, W), y + (up ? -13 : 24), t, { a: 'end', s: 13, f: c, w: 600 }) : text(X(i) + 14, y + 5, t, { a: 'start', s: 14, f: c, w: 600 });
    return `<svg class="${narrow ? 'narrow' : 'broad'}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${w.Profit}: year before ${money(f.p0)}, last year ${money(f.p1)}. If nothing changes, ${o.flat.map((v, i) => `year ${i + 1} ${money(v)}`).join(', ')}. Where it could be by year 3: ${money(last(could))}.">
      <path d="M${could.map((v, i) => `${X(1 + i)} ${Y(v).toFixed(1)}`).join('L')}L${flat.map((v, i) => `${X(1 + i)} ${Y(v).toFixed(1)}`).reverse().join('L')}z" fill="${GOLD}" opacity=".13"/>
      <path d="M6 ${Y(0).toFixed(1)}H${X(4)}" stroke="#B8C4D0" stroke-opacity=".4"/>${text(6, Y(0) - 6, '£0', { a: 'start', s: 12 })}
      ${line(flat, 1, GREY, 1)}${line(could, 1, GOLD, 1)}${line(past, 0, WHITE)}
      ${flat.slice(1).map((v, i) => dot(i + 2, v, GREY)).join('')}${could.slice(1).map((v, i) => dot(i + 2, v, GOLD)).join('')}${past.map((v, i) => dot(i, v, WHITE)).join('')}
      ${text(X(0), Y(f.p0) + (over > 0 ? -13 : 26), money(f.p0), { f: WHITE, s: size })}${text(X(1), Y(f.p1) + (over > 0 ? 26 : -13), money(f.p1), { f: WHITE, s: size })}
      ${name(4, a, narrow ? 'Where it could be' : 'Could be', GOLD, 1)}${name(end, b, narrow ? 'If nothing changes' : 'No change', GREY, 0)}
      ${years.map((y, i) => text(X(i), H - 6, narrow && !i ? 'Before' : y, { s: narrow ? 12 : 14 })).join('')}</svg>`;
  }

  // The lowest answers, no more than one from each area, as changes. A heavy reliance on one customer always counts.
  function changes(d, f, o, w) {
    const share = +d.top || 0, list = [];
    if (share >= 25) list.push({ title: `Depend less on one ${w.customer}`, said: `Your biggest ${w.customer} brings in ${share === 50 ? 'more than half' : 'between a quarter and a half'} of your ${w.sales}.`, why: 'If they leave, or ask for a lower price, there is little time to replace them.', value: f ? (share === 50 ? `Over ${money(f.s1 / 2)}` : `${money(f.s1 / 4)} to ${money(f.s1 / 2)}`) : share === 50 ? 'Over half' : '25% to 50%', unit: f ? `a year of ${w.sales} resting on one ${w.customer}` : `of ${w.sales} resting on one ${w.customer}` });
    const rank = q => (TIE.indexOf(q.area.k) + 9) % 9; // the operating model questions come after the six areas
    const order = [...QUESTIONS].filter(q => d.ans[q.key] <= 3).sort((a, b) => d.ans[a.key] - d.ans[b.key] || rank(a) - rank(b)), used = new Set();
    for (const q of order) {
      if (list.length === 3) break;
      if (used.has(q.area.k)) continue;
      used.add(q.area.k);
      let value = `${d.ans[q.key]} of 5`, unit = 'your own answer';
      if (f && o.kind === 'restore' && q.key === 'financial1') { value = pence(f.before - f.now); unit = `less kept from each £1 of ${w.sales} than the year before`; }
      if (f && q.key === 'operational0') { value = money(f.s1 / 100); unit = `a year, for each extra penny kept from every £1 of ${w.sales}`; }
      list.push({ title: q.fix[0], said: `You said: “${q.answers[d.ans[q.key] - 1]}”`, why: q.fix[1], value, unit });
    }
    return list;
  }

  const link = (path, html) => `<a href="${SITE}${path}" target="_blank" rel="noopener">${html}</a>`;

  // next: where the button for the Business Insight leads, or nothing once it has been asked for.
  return function snapshotPages(d, logos, next) {
    const kind = isSocial(d), w = kind ? { profit: 'surplus', Profit: 'Surplus', sales: 'income', Sales: 'Income', customer: 'funder', hold: 'holds', grow: 'grows as it did last year it reaches' } : { profit: 'profit', Profit: 'Profit', sales: 'sales', Sales: 'Sales', customer: 'customer', hold: 'hold', grow: 'grow as they did last year they reach' };
    const f = readFigures(d), r = score(d), o = f && outlook(f, w), org = esc(d.org || 'Your business'), list = changes(d, f, o, w), steady = r.min >= 4;
    // What the gain could mean for people, where they gave enough to work it out. Requirements for public contracts differ
    // from buyer to buyer and across the UK, so nothing more exact is said about them here.
    const share = (cost, number) => cost > 0 && number > 0 && o?.gain >= cost / number ? { each: cost / number, more: Math.floor(o.gain / (cost / number)) } : null;
    const helped = kind && f && share(f.s1 - f.p1, readMoney(d.people)), jobs = f && share(readMoney(d.wages), readMoney(d.staff));
    const exact = v => v < 1000 ? '£' + v.toFixed(v < 10 ? 2 : 0) : money(v), about = n => n.toLocaleString('en-GB');
    const beyond = [
      helped && `Last year it cost you about ${exact(helped.each)} for each person you helped. At that cost, ${money(o.gain)} a year would reach about ${about(helped.more)} more ${helped.more === 1 ? 'person' : 'people'}.`,
      jobs && `Your average pay is about ${exact(jobs.each)} a job, before the other costs of employing someone. ${money(o.gain)} a year would pay for about ${about(jobs.more)} more ${jobs.more === 1 ? 'job' : 'jobs'} at that rate.`,
      kind ? 'Funders and public bodies want to see what their money does for people, so being able to show it helps you win more of it.' : `${jobs ? '' : 'More profit is also more to put into jobs, skills and your local area. '}Public bodies often score bidders on the jobs, skills and other benefits they bring, so being able to show yours could help you win contracts.`
    ].filter(Boolean).join(' ');
    const date = new Date(d.at || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const worth = penny(d.turnover), count = ['', 'One', 'Two', 'Three'][list.length];
    const side = ([v, t], cls, k) => `<div class="${cls}"><p class="k">${k}</p><strong${/^[−£]/.test(v) ? '' : ' class="say"'}>${v}</strong><p>${t}</p></div>`;
    const heading = `<h1>Tomorrow’s hindsight.<br>Today.</h1>`;

    const front = o ? `${heading}
      <div class="pair">${side(o.left, '', 'What the data is telling us')}${side(o.right, 'up', 'Where you could be instead')}</div>
      <figure><figcaption>${w.Profit} each year. Dotted lines are arithmetic, not a forecast</figcaption>${chart(f, o, w)}${chart(f, o, w, 1)}</figure>
      <p class="line">${helped ? `${money(o.gain)} a year could reach about ${about(helped.more)} more ${helped.more === 1 ? 'person' : 'people'}.` : o.line}</p>`
    : `${heading}
      <div class="pair">${side([steady ? 'No weak area today' : `${r.low.name} is holding you back`, steady ? 'By your own answers, nothing is pulling the business down. The risk is standing still while the market moves.' : r.low.years[2]], 'words', 'What your answers are telling us')}
      ${worth ? side([worth, `a year, for every extra penny ${kind ? 'saved' : 'kept'} from each £1 of ${w.sales}. That comes from the turnover you gave.`], 'up range', kind ? 'What each penny could free for your services' : 'What each penny is worth to you') : side([r.low.could, ''], 'up words', 'Where you could be instead')}</div>
      ${steady ? '' : `<div class="steps"><p class="k">If ${r.low.name.toLowerCase()} is left alone, this is the usual pattern</p><div>${r.low.years.map((t, i) => `<div><b>Year ${i + 1}</b><p>${t}</p></div>`).join('')}</div></div>`}
      <p class="line">${steady ? 'Strong today. The next move decides whether it stays that way.' : `Where you could be instead: ${r.low.could[0].toLowerCase()}${r.low.could.slice(1)}`}</p>`;

    return `<div class="snapshot">
    <section class="page front" id="p1">
      <div class="top">${link('', `<img src="${logos.dark}" alt="TransformOS">`)}<p>Business Snapshot<b>${org}</b></p></div>
      ${front}
      <footer><span>Worked out from what you told us</span><span>${date}</span></footer>
    </section>
    <section class="page" id="p2">
      <div class="top">${link('', `<img src="${logos.light}" alt="TransformOS">`)}<p>${org}</p></div>
      <p class="title">${list.length ? 'The changes that get you there' : 'Staying ahead'}</p>
      <h2>${list.length ? `${count} ${list.length === 1 ? 'change stands' : 'changes stand'} out from your answers.` : 'You scored four or five on every question.'}</h2>
      ${list.length ? `<ol>${list.map(x => `<li><div><h3>${x.title}</h3><p>${x.said} ${x.why}</p></div><p class="v"><strong>${x.value}</strong>${x.unit}</p></li>`).join('')}</ol>` : '<p class="only">That is rare, and it is your own view. The question worth asking is whether your customers, your team and your accounts would score it the same way.</p>'}
      <div class="adds"><h3>${o ? 'How we worked it out' : 'What we couldn’t work out'}</h3><p>${o ? `${o.how} ${list.length > 1 ? 'We can’t tell from this how much each change would add, so we haven’t split it between them. ' : ''}It uses only the figures you typed in, so one unusual year would skew it.`
        : `You didn’t give ${w.sales} and ${w.profit} for two years, so there isn’t enough here to say where ${w.profit} is heading. Your Business Insight can read your accounts and answer that.`}</p></div>
      <div class="beyond"><h3>What it means beyond the money</h3><p>${beyond}</p></div>
      <div class="who"><div><h2>Knowing what to change is one thing. Making it happen is what I do.</h2>
        <p>Your Business Insight comes next, and it’s free. It reads your accounts and other documents, and gives you the answers for your own business: what to change, why, and what leaving it alone would cost. I check every one before you see it.</p></div>
        <div class="sig"><b>Kris Hicks</b>Executive Director<br>TransformOS<br><a href="tel:+447891174550">07891 174550</a>${next ? `<a class="btn" href="${esc(next)}">Get my Insight</a>` : ''}</div></div>
      <div class="src"><p>This Snapshot was worked out automatically from your answers${f ? ' and figures' : ''} on ${date}. Nobody at TransformOS has checked it. It is not a forecast, a valuation or financial advice.</p></div>
    </section></div>`;
  };
})();
