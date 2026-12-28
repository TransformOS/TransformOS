// Draws the free TransformOS Snapshot: three pages, from the company's own answers and figures and
// from d.card, the scores the operator has checked (netlify/lib/snapshot-score.mjs). It follows three rules:
//   - every amount is a sum the reader can repeat from what they typed in, and the page says how it was reached;
//   - where there isn't enough to work out an amount, it says so in words;
//   - it names what would need to change, never how to do it.
// It opens with what the hindsight is worth in money, then the TransformOS score, then the impact of getting there. The score
// is never tied to an amount of profit, and the page never shows which answers made it.
// Needs snapshot-result.js, and is styled by snapshot.css. No AI is used.

const snapshotPages = (() => {
  const SITE = 'https://transformos.co.uk/';
  const SAME = 0.5; // pence in each £1. A margin that moved by less than this is treated as unchanged
  const MOST = 5;   // pence in each £1. A bigger one-year rise than this isn't assumed to happen twice
  const pence = v => { const t = Math.abs(v * 100).toFixed(1).replace('.0', ''); return `${v < 0 ? '−' : ''}${t}p`; };
  const last = a => a[a.length - 1];

  // What each turnover band says one penny in every £1 is worth, for a visitor who gave no figures.
  const BANDS = { 'Under £500k': [0, 5e3], '£500k to £1m': [5e3, 1e4], '£1m to £3m': [1e4, 3e4], '£3m to £10m': [3e4, 1e5], '£10m to £25m': [1e5, 25e4], '£25m to £50m': [25e4, 5e5], '£50m to £100m': [5e5, 1e6], 'Over £100m': [1e6, 0] };
  const penny = band => { const [a, b] = BANDS[band] || []; return !BANDS[band] ? '' : !a ? `Up to ${money(b)}` : !b ? `${money(a)} or more` : `${money(a)} to ${money(b)}`; };

  // Where the figures lead if nothing changes, and where they could lead instead.
  // left and right: the two amounts, or words. gain: the difference in a year. to: the profit it could be.
  function outlook(f, w) {
    const { s1, p1, now, before } = f, moved = (now - before) * 100, one = s1 / 100;
    const odd = f.unusual ? ` ${w.Sales} or costs moved by more than ${LIMIT}% last year, which is too unusual to carry forward.` : '';
    const small = { // the smallest claim there is: one more penny kept
      kind: 'penny', left: [money(p1), `${w.profit} a year if things stay as they are. That is last year’s figure.${odd}`],
      right: [money(p1 + one), `${w.profit} a year, by keeping one more penny of each £1 of ${w.sales}.`],
      to: p1 + one, gain: one,
      line: `Every penny kept from each £1 of ${w.sales} is worth ${money(one)} a year.`,
      how: `One penny in every £1 of last year’s ${money(s1)} of ${w.sales} is ${money(one)}. Added to last year’s ${money(p1)}, that makes ${money(p1 + one)}. Each further penny adds the same again.`
    };

    if (p1 < 0) {
      const back = before > 0 && !f.unusual, to = back ? s1 * before : 0;
      return { kind: back ? 'restore' : 'even', left: [money(p1), `a year. That is the loss you made last year, and what continues if nothing changes.${odd}`],
        right: back ? [money(to), `${w.profit} a year, on last year’s ${w.sales}, at the margin you kept the year before.`] : ['Break even', `would be ${money(-p1)} a year better than last year.`],
        to, gain: to - p1,
        line: `The whole difference is ${pence((to - p1) / s1)} in every £1 of ${w.sales}.`,
        how: back ? `The year before, you kept ${pence(before)} of each £1 of ${w.sales}. On last year’s ${money(s1)}, that is ${money(to)}.` : `Last year’s loss of ${money(-p1)} is ${pence(-now)} of each £1 of ${w.sales}. Saving or earning that much more in each £1 would close it.` };
    }
    if (moved <= -SAME && !f.unusual) {
      const path = [1, 2, 3].map(n => s1 * f.sales ** n - (s1 - p1) * f.costs ** n), loss = path.findIndex(v => v < 0) + 1;
      const holds = f.sales < 1, sales = holds ? s1 : s1 * f.sales ** 3, to = sales * before, gain = to - last(path);
      const why = `The year before, you kept ${pence(before)} of each £1 of ${w.sales}. Last year you kept ${pence(now)}.`;
      return { kind: 'restore', ahead: true, left: [loss ? `A loss by year ${loss}` : money(last(path)), `${loss ? '' : `${w.profit} in year three `}if ${w.sales} and costs keep moving as they did last year. Last year you made ${money(p1)}.`],
        right: [money(to), `${w.profit} a year by year three, ${holds ? `if ${w.sales} ${w.hold} at last year’s level` : `on the same ${w.sales}`}, at the margin you kept the year before.`],
        to, gain: loss ? to - p1 : gain,
        line: loss ? why : `About ${money(gain)} more ${w.profit} a year${holds ? '.' : `. The whole difference is ${pence(gain / sales)} in every £1 of ${w.sales}.`}`,
        how: `${why} ${holds ? `On last year’s ${money(s1)}` : `If ${w.sales} ${w.grow} ${money(sales)} in year three, and at that margin`}, ${holds ? `the earlier margin gives ${money(to)}` : `that gives ${money(to)}`}.` };
    }
    if (moved >= SAME && moved <= MOST && !f.unusual) {
      const more = s1 * (now - before);
      return { kind: 'repeat', left: [money(p1), `${w.profit} a year if you stop where you are. That is last year’s figure.`],
        right: [money(p1 + more), `${w.profit} a year, on last year’s ${w.sales}, if the margin improves once more by as much as it did last year.`],
        to: p1 + more, gain: more,
        line: `You have done it once. The same again is worth ${money(more)} a year.`,
        how: `You kept ${pence(before)} of each £1 of ${w.sales} the year before and ${pence(now)} last year. The same improvement again, on last year’s ${money(s1)}, adds ${money(more)} to ${money(p1)}.` };
    }
    return small;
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
      let value, unit;
      if (f && o.kind === 'restore' && q.key === 'financial1') { value = pence(f.before - f.now); unit = `less kept from each £1 of ${w.sales} than the year before`; }
      if (f && q.key === 'operational0') { value = money(f.s1 / 100); unit = `a year, for each extra penny kept from every £1 of ${w.sales}`; }
      list.push({ title: q.fix[0], said: `You said: “${q.answers[d.ans[q.key] - 1]}”`, why: q.fix[1], value, unit });
    }
    return list;
  }

  const one = v => v.toFixed(1), better = x => one(x.could) !== one(x.today);
  const bar = (x, big) => `<span class="bar${big ? ' big' : ''}"><i class="c" style="width:${x.could * 10}%"></i><i class="t" style="width:${x.today * 10}%"></i></span>`;
  const card = (title, half) => `<div class="card"><div class="ch"><h3>${title}</h3><p><strong>${one(half.today)}</strong> today<strong class="to">${one(half.could)}</strong> could be</p></div>${half.items.map(x => x.today != null ? `<div class="r"><span>${x.name}</span>${bar(x)}<b>${one(x.today)}</b><u>${one(x.could)}</u></div>` : `<div class="r"><span>${x.name}</span><em>Not scored yet</em></div>`).join('')}</div>`;
  // Where the operating model is strongest and where it has furthest to go, in words.
  function verdict(model) {
    const known = model.items.filter(x => x.today != null), by = [...known].sort((a, b) => b.today - a.today), high = by[0], low = known.reduce((a, b) => b.today < a.today ? b : a);
    return high.today === low.today ? 'An even picture across the operating model.' : `Strongest in ${high.name.toLowerCase()}. Furthest to go in ${low.name.toLowerCase()}.`;
  }

  const link = (path, html) => `<a href="${SITE}${path}" target="_blank" rel="noopener">${html}</a>`;

  // next: where the button for the TransformOS Insight leads, or nothing once it has been asked for.
  return function snapshotPages(d, logos, next) {
    const kind = isSocial(d), w = kind ? { profit: 'surplus', Profit: 'Surplus', sales: 'income', Sales: 'Income', customer: 'funder', hold: 'holds', grow: 'grows as it did last year it reaches' } : { profit: 'profit', Profit: 'Profit', sales: 'sales', Sales: 'Sales', customer: 'customer', hold: 'hold', grow: 'grow as they did last year they reach' };
    const f = readFigures(d), r = score(d), o = f && outlook(f, w), org = esc(d.org || 'Your business'), list = changes(d, f, o, w), steady = r.min >= 4;
    // What the gain could mean for people, where they gave enough to work it out. Requirements for public contracts differ
    // from buyer to buyer and across the UK, so nothing more exact is said about them here.
    const share = (cost, number) => cost > 0 && number > 0 && o?.gain >= cost / number ? { each: cost / number, more: Math.floor(o.gain / (cost / number)) } : null;
    const helped = kind && f && share(f.s1 - f.p1, readMoney(d.people)), staff = readMoney(d.staff), jobs = f && share(readMoney(d.wages), staff);
    const about = n => n.toLocaleString('en-GB'), people = helped && `${about(helped.more)} more ${helped.more === 1 ? 'person' : 'people'}`;
    const T = d.card, work = QUESTIONS.find(q => q.key === 'operational0'), level = d.ans.operational0, left = readMoney(d.left);
    // The impact: [kind, measure, today, could be, note]. A figure is shown only where it follows from what they typed in.
    const TAX = 0.25, FULL = 25e4; // the main rate of corporation tax, and the profit above which all of it is due. Checked 28 December 2026
    const taxed = !kind && d.ownership !== 'Partnership' && o && f.p1 > FULL && o.to > FULL;
    const impact = [
      ['Commercial', `${w.Profit} a year`, f ? money(f.p1) : '', o ? (o.to ? money(o.to) : 'Break even') : '', o ? `${o.ahead ? 'Last year, and by year three. ' : 'Last year, and what it could be. '}${o.kind === 'restore' && f.p1 > 0 ? `If nothing changes: ${/^A/.test(o.left[0]) ? o.left[0].toLowerCase() : `${o.left[0]} in year three`}.` : ''}` : `Two years of ${w.sales} and ${w.profit} would show this.`],
      ['Operational', 'Work that has to be done twice', '', '', level > 3 ? 'You say delivery is consistent. The figure would prove it.' : `You said: “${work.answers[level - 1].replace(/\.$/, '')}”.${f ? ` Each penny saved from every £1 of ${w.sales} is worth ${money(f.s1 / 100)} a year.` : ''}`],
      taxed ? ['Economic', 'Corporation tax a year', money(f.p1 * TAX), money(o.to * TAX), 'About, on those two profits at the 25% main rate.']
        : ['Economic', 'Wages paid a year', d.wages ? money(readMoney(d.wages)) : '', '', 'What you pay locally is part of your value to the area.'],
      kind ? ['Social', 'People helped a year', d.people ? about(readMoney(d.people)) : '', helped ? about(readMoney(d.people) + helped.more) : '', `${helped ? 'At last year’s cost for each person. ' : ''}Funders want to see what their money does for people.`]
        : ['Social', 'Jobs', staff ? about(staff) : '', jobs ? `+${about(jobs.more)}` : '', `${jobs ? 'The most the extra could pay for, at your average pay. ' : ''}Public buyers often score bidders on jobs and skills.`],
      ['Behaviours and culture', 'Staff turnover', left != null && staff ? `${Math.round(left / staff * 100)}%` : '', '', left != null && staff ? 'People who left last year, as a share of those you employ.' : 'The number who left in a year, as a share of those you employ.']
    ];
    const date = new Date(d.at || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const worth = penny(d.turnover), count = ['', 'One', 'Two', 'Three'][list.length];
    const side = ([v, t], cls, k) => `<div class="${cls}"><p class="k">${k}</p><strong${/^[−£]/.test(v) ? '' : ' class="say"'}>${v}</strong><p>${t}</p></div>`;
    const heading = `<h1>Tomorrow’s hindsight.<br>Today.</h1>`;

    const scored = `<div class="score"><p class="k">Your TransformOS score, out of 10</p>
        <div class="nums"><p><strong>${one(T.today)}</strong>today</p>${better(T) ? `<p class="up"><strong>${one(T.could)}</strong>could be</p>` : ''}</div>${bar(T, 1)}
        <p class="sm">One score for how the business runs today, across its operating model and six views of the business.</p></div>`;

    const front = o ? `${heading}
      <div class="pair">${side(o.left, '', 'What the data is telling us')}${side(o.right, 'up', 'Where you could be instead')}</div>
      ${scored}
      <p class="line">${helped ? `${money(o.gain)} a year could reach about ${people}.` : o.line}</p>`
    : `${heading}
      <div class="pair">${side([steady ? 'No weak area today' : `${r.low.name} is holding you back`, steady ? 'By your own answers, nothing is pulling the business down. The risk is standing still while the market moves.' : r.low.years[2]], 'words', 'What your answers are telling us')}
      ${worth ? side([worth, `a year, for every extra penny ${kind ? 'saved' : 'kept'} from each £1 of ${w.sales}. That comes from the turnover you gave.`], 'up range', kind ? 'What each penny could free for your services' : 'What each penny is worth to you') : side([r.low.could, ''], 'up words', 'Where you could be instead')}</div>
      ${scored}
      <p class="line">${steady ? 'Strong today. The next move decides whether it stays that way.' : `Where you could be instead: ${r.low.could[0].toLowerCase()}${r.low.could.slice(1)}`}</p>`;

    const top = `<div class="top">${link('', `<img src="${logos.light}" alt="TransformOS">`)}<p>${org}</p></div>`;
    return `<div class="snapshot">
    <section class="page front${o ? '' : ' noted'}" id="p1">
      <div class="top">${link('', `<img src="${logos.dark}" alt="TransformOS">`)}<p>TransformOS Snapshot<b>${org}</b></p></div>
      ${front}
      <footer><span>From what you told us, checked by a transformation expert</span><span>${date}</span></footer>
    </section>
    <section class="page" id="p2">
      ${top}
      <p class="title">Your TransformOS score</p>
      <h2>${verdict(T.groups[0])}</h2>
      <p class="key"><span><i class="t"></i>Today</span><span><i class="c"></i>What it could be</span></p>
      ${T.groups.map(g => card(g.name, g)).join('')}
      <p class="note">“Could be” is every area brought up to a well-managed standard. The scores start from your own answers on ${date}. A transformation expert at TransformOS has checked them, and may have moved some up or down. They are private to you. If you’d like to know how your competitors would score, ask for a private competitor analysis: <a href="mailto:kris@transformos.co.uk">kris@transformos.co.uk</a>.</p>
      <footer><span>From what you told us, checked by a transformation expert</span><span>${date}</span></footer>
    </section>
    <section class="page" id="p3">
      ${top}
      <p class="title">The impact of getting there</p>
      <h2>What would change, and what it is worth</h2>
      <div class="imp"><div class="ih"><span></span><span></span><span>Today</span><span>Could be</span><span></span></div>${impact.map(([k, x, a, b, n]) => `<div><h3>${k}</h3><p>${x}</p><strong${a ? '' : ' class="q"'}>${a || 'To measure'}</strong><strong class="g${b && b !== 'Break even' ? '' : ' q'}">${b || 'To agree'}</strong><p class="n">${n}</p></div>`).join('')}</div>
      ${list.length ? `<h3 class="four">${count} ${list.length === 1 ? 'change' : 'changes'} that would get you there</h3>
      <ol>${list.map(x => `<li><b>${x.title}</b><p>${x.value ? `<strong>${x.value}</strong> ${x.unit}. ` : ''}${x.why}</p></li>`).join('')}</ol>` : '<p class="only">You chose the top two answers on every question. That is rare, and it is your own view. Would your customers, your team and your accounts score it the same way?</p>'}
      <p class="adds">${o ? `<b>How we worked it out.</b> ${o.how} ${list.length > 1 ? 'We can’t tell from this how much each change would add. ' : ''}It uses only the figures you typed in, so one unusual year would skew it. A higher score does not guarantee a profit.`
        : `<b>What we couldn’t work out.</b> You didn’t give ${w.sales} and ${w.profit} for two years, so there isn’t enough here to say where ${w.profit} is heading. Your TransformOS Insight goes deeper, using your own accounts.`}</p>
      <div class="who"><div><h2>Knowing what to change is one thing. Making it happen is what I do.</h2>
        <p>Your TransformOS Insight comes next. It is the full diagnostic, and shows you how to get there: your strategic opportunities, operational excellence and the options open to you.</p></div>
        <div class="sig"><b>Kris Hicks</b>Executive Director<br>TransformOS<br><a href="tel:+447891174550">07891 174550</a>${next ? `<a class="btn" href="${esc(next)}">Get my Insight</a>` : ''}</div></div>
      <div class="src"><p>This Snapshot was worked out from your answers${f ? ' and figures' : ''} on ${date}, and a transformation expert at TransformOS checked the scores before you saw it. Your figures are as you gave them. It is not a forecast, a valuation or financial advice.</p></div>
    </section></div>`;
  };
})();
