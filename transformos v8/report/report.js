// Draws the TransformOS Insight report. insightReport(d) gives back the report as HTML, styled by report.css.
// The words and figures all come from the data (see example.js for the shape). Totals, trends and the
// titles that describe them are worked out here, so they always agree with the figures.
// Used by the client portal, and by build.cjs for reports TransformOS runs itself.

const insightReport = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const GOLD = '#E8B454', GREY = '#7F93A8', INK = '#0D1B2A', W = '#F2EDE4', MIST = '#B8C4D0';
  const MOST = 0.3; // the biggest yearly change that is carried forward, up or down

  const AREAS = ['Market position', 'Commercial health', 'Operational capability', 'Financial management', 'People and organisation', 'Innovation and readiness'];
  const LEVELS = ['Fragile', 'Stretched', 'Steady', 'Strong', 'Leading'];
  const TOM = ['Strategy and direction', 'Operating model and structure', 'Processes and capabilities', 'People and organisation', 'Technology and data', 'Governance and controls', 'Culture and behaviours', 'Customer experience', 'Commercial performance', 'Financial sustainability', 'Innovation and future readiness'];

  // The last two pages describe the products in the website's words. Nothing in them is about the company.
  const ROAD = [['Profit and cash', [1, 3], [4, 12], [13, 36]], ['Growth', [1, 5], [6, 18], [19, 36]], ['Operating model', [1, 4], [5, 18], [19, 36]], ['People', [1, 6], [7, 20], [21, 36]], ['Systems', [2, 9], [10, 24], [25, 36]]];
  const GATES = [['month 3', 'Steady', 'Profit and cash are under control.'], ['month 12', 'Shift', 'The new direction is proven.'], ['month 36', 'Scale', 'The new model is in place.']];
  const WITH = [
    ['Target operating model', 'The full TOM+ design, taking the first view on page 4 through to how the business will run.'],
    ['Board-ready business case', 'The financial and strategic case for the priority initiative, ready for a decision.'],
    ['Full financial model', 'A fully costed model: cash flow, projections and investment appraisal for the whole plan.']
  ];
  // Links are full addresses, because the report is also saved and sent as a PDF.
  const SITE = 'https://transformos.co.uk/';
  const link = (path, html, quiet) => `<a${quiet ? ' class="quiet"' : ''} href="${SITE}${path}" target="_blank" rel="noopener">${html}</a>`; // quiet: not underlined
  const NEXT = [
    ['Enterprise Transformation', 'The complete engagement, from diagnosis to the new business model in place, with a transformation advisor and hands-on analysis of the organisation’s data throughout.', 'enterprise-transformation.html'],
    ['Investment Readiness', 'An assessment against 33 investor criteria. It shows the gap to being fundable, and the priorities that would close it.', 'investment-readiness.html'],
    ['Exit Readiness', 'What the business is worth today and what it could command at exit, across 25 factors, with a review of due diligence readiness.', 'exit-readiness.html'],
    ['Board Simulation and Sandbox', 'A safe environment where a board can test a real decision, on real data, before committing to it.', 'board-simulation.html']
  ];

  /* ---------- Figures ---------- */

  function money(v, among = []) { // among: figures shown beside it, so they all use the same unit
    const a = Math.abs(v), sign = v < 0 ? '−' : '';
    if (a >= 999500 || (a >= 50000 && among.some(x => Math.abs(x) >= 999500))) return `${sign}£${(a / 1e6).toFixed(1)}m`;
    if (a >= 1000) return `${sign}£${Math.round(a / 1e3)}k`;
    return `${a >= 0.5 ? sign : ''}£${Math.round(a)}`;
  }
  const number = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][n] ?? n;
  const about = v => v >= 2950000 ? `About £${Math.round(v / 1e6)}m` : `About ${money(+v.toPrecision(2))}`;
  const last = a => a[a.length - 1];
  const complete = a => Array.isArray(a) && a.length > 1 && a.every(Number.isFinite);

  function trend(values) { // in words, for a title
    const steps = values.slice(1).map((v, i) => v - values[i]), up = steps.every(s => s > 0), down = steps.every(s => s < 0);
    if (values.length > 2 && (up || down)) return up ? 'has grown every year' : 'has fallen every year';
    const change = last(values) - values[0];
    if (Math.abs(change) <= Math.abs(values[0]) * 0.02) return 'is about where it was';
    return values.length === 2 ? (change > 0 ? 'grew' : 'fell') : change > 0 ? 'is up overall' : 'is down overall';
  }
  const nextYear = (label, n) => { const m = String(label).match(/^(.*?)(\d+)$/); return m ? m[1] + String(+m[2] + n).padStart(m[2].length, '0') : `Year ${n}`; };

  // Carries the average yearly change in sales and costs forward three years.
  function forecast(f) {
    const span = f.sales.length - 1, costs = f.sales.map((s, i) => s - f.profit[i]);
    if (!(f.sales[0] > 0 && costs[0] > 0 && last(f.sales) > 0 && last(costs) > 0)) return null;
    const rate = a => (last(a) / a[0]) ** (1 / span) - 1, hold = r => Math.max(-MOST, Math.min(MOST, r));
    const s = hold(rate(f.sales)), c = hold(rate(costs)), years = [1, 2, 3];
    return {
      s, c, held: Math.abs(rate(f.sales)) > MOST || Math.abs(rate(costs)) > MOST,
      same: years.map(n => last(f.sales) * (1 + s) ** n - last(costs) * (1 + c) ** n),
      margin: last(f.profit) > 0 ? years.map(n => last(f.profit) * (1 + s) ** n) : null,
      labels: years.map(n => nextYear(last(f.years), n)), better: 'If the margin holds'
    };
  }
  // For a listed company whose own guidance says more than its trend (figures.outlook in the data): the same yearly sales
  // at two margins, the one now expected and the average of its earlier years.
  function compare(h) {
    const { label, low, high, sales } = h.expected, mid = (low + high) / 2, sum = a => a.slice(0, h.earlier).reduce((x, y) => x + y), held = sales * sum(h.profit) / sum(h.sales);
    return {
      flat: true, range: [low, high], same: [mid, mid, mid], margin: [held, held, held], labels: [1, 2, 3].map(n => nextYear(label, n)),
      better: `${h.years[0]} to ${h.years[h.earlier - 1]} margin`, chart: { profitName: h.profitName, src: h.src, years: [...h.years, label], profit: [...h.profit, mid] }
    };
  }
  // The two outcomes and the gap between them, for the front of the report. The same figures as the chart on "If nothing changes".
  function stakes(f, o) {
    const now = last(o.same), by = `a year by ${last(o.labels)}`, box = (then, title, text, a, more) => {
      const all = [now, then];
      return [['If nothing changes', money(now, all), a], [title, money(then, all), text], ['The benefit', about(then - now), more]];
    };
    if (o.flat) return box(last(o.margin), 'At its earlier margin', `profit a year, at the average margin of ${o.better.replace(' margin', '')}`, `profit a year, at the margin now expected for ${last(o.chart.years)}`, 'more profit a year, on the same amount of work');
    const same = `${f.profitName} ${by}, if sales and costs keep moving as they have`;
    if (o.margin && last(o.margin) - now > Math.abs(now) * 0.05) return box(last(o.margin), 'If today’s margin holds', `${f.profitName} ${by}, on the same sales`, same, `more profit ${by}, on the same sales`);
    return box(now + last(f.sales) * (1 + o.s) ** 3 / 100, 'With one more point of margin', `${f.profitName} ${by}, on the same sales`, same, `more profit ${by}, for each point`);
  }
  function forecastTitle(f, o) {
    const now = last(f.profit), end = last(o.same), name = f.profitName, out = o.same.findIndex(v => v < 0);
    if (now > 0 && out >= 0) return `On its present path, ${name} runs out by ${o.labels[out]}`;
    if (now <= 0) return end > 0 ? `On its present path, it is back in profit by ${o.labels[o.same.findIndex(v => v > 0)]}` : end > now ? 'On its present path, losses shrink but do not end' : 'On its present path, losses get deeper';
    if (Math.abs(end - now) <= now * 0.05) return `On its present path, ${name} stays about where it is`;
    return `On its present path, ${name} ${end < now ? 'falls' : 'rises'} to ${money(end)} by ${last(o.labels)}`;
  }
  // What a change of direction is worth, from the company's own figures only.
  function levers(f, o) {
    const s = last(f.sales), list = [[money(s / 100), 'a year', 'One more point of margin', `What each extra penny kept from every £1 of sales is worth, on sales of ${money(s)}.`]];
    if (complete(f.tied) && last(f.tied) / s > f.tied[0] / f.sales[0]) {
      const pc = (v, t) => (100 * v / t).toFixed(1) + '%', before = f.tied[0] / f.sales[0];
      list.push([money(last(f.tied) - before * s), 'once', `Working capital back at its ${f.years[0]} level`, `It was ${pc(f.tied[0], f.sales[0])} of sales and is now ${pc(last(f.tied), s)}. The difference is cash that could fund the next stage.`]);
    }
    if (o?.margin && last(o.margin) > last(o.same)) list.push([money(last(o.margin) - last(o.same)), `a year by ${last(o.labels)}`, 'Costs growing no faster than sales', 'The gap between the two dotted lines above.']);
    return list;
  }

  /* ---------- Charts ---------- */

  const T = (x, y, t, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 14}" fill="${o.f || MIST}"${o.w ? ` font-weight="${o.w}"` : ''}>${esc(t)}</text>`;
  const bar = (x, y, w, h, f, down) => { h = Math.max(h, 1.5); const r = Math.min(3, h); return down ? `<path d="M${x} ${y}h${w}v${h - r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}z" fill="${f}"/>` : `<path d="M${x} ${y + h}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${f}"/>`; };
  const svg = (h, label, body) => `<svg viewBox="0 0 380 ${h}" role="img" aria-label="${esc(label)}">${body}</svg>`;
  const base = y => `<path d="M6 ${y}H374" stroke="${MIST}" stroke-opacity=".35"/>`;

  function columns(values, years, show = money) {
    const top = Math.max(0, ...values), low = Math.min(0, ...values), span = top - low || 1, H = low < 0 ? 100 : 122, y0 = 26 + H * top / span, step = 368 / values.length;
    return svg(low < 0 ? 188 : 178, years.map((y, i) => `${y} ${show(values[i], values)}`).join(', '), values.map((v, i) => {
      const h = H * Math.abs(v) / span, mid = 6 + step * (i + .5), end = i === values.length - 1;
      return bar(mid - 28, v < 0 ? y0 : y0 - h, 56, h, end ? GOLD : GREY, v < 0) + T(mid, v < 0 ? y0 + h + 17 : y0 - h - 8, show(v, values), { f: W, s: 15, w: end ? 600 : 400 }) + T(mid, low < 0 ? 182 : 170, years[i]);
    }).join('') + base(y0));
  }
  function bars(values, labels, show) { // the first two in gold
    const top = Math.max(...values);
    return svg(178, labels.map((n, i) => `${n} ${show(values[i], values)}`).join(', '), values.slice(0, 6).map((v, i) => {
      const y = 6 + i * 29, w = Math.max(196 * v / top, 2);
      return T(132, y + 14, labels[i], { a: 'end', f: W }) + `<rect x="142" y="${y}" width="${w}" height="19" rx="2" fill="${i < 2 ? GOLD : GREY}"/>` + T(149 + w, y + 14, show(v, values), { a: 'start', f: W, w: i < 2 ? 600 : 400 });
    }).join(''));
  }
  function pairs(divisions, years) {
    const all = divisions.flatMap(d => d.profit), top = Math.max(0, ...all), low = Math.min(0, ...all), H = 118, span = top - low || 1, y0 = 28 + H * top / span;
    return svg(196, divisions.map(d => `${d.name} profit ${money(d.profit[0], all)} to ${money(d.profit[1], all)}`).join('. '), divisions.map((d, k) => d.profit.map((v, i) => {
      const h = H * Math.abs(v) / span, x = 32 + k * 194 + i * 66;
      return bar(x, v < 0 ? y0 : y0 - h, 56, h, k ? GOLD : GREY, v < 0) + T(x + 28, v < 0 ? y0 - 6 : y0 - h - 8, money(v, all), { f: W, s: 15, w: i ? 600 : 400 }) + T(x + 28, 164, i ? last(years) : years[0]);
    }).join('') + T(93 + k * 194, 188, d.name, { f: W, s: 15 })).join('') + base(y0));
  }
  // Gold is the second division, as in pairs().
  function shares([other, lead]) {
    const rows = [['Share of sales', lead.sales, other.sales], ['Share of divisional profit', lead.profit[1], other.profit[1]], ['Share of capital spending', lead.capital, other.capital]].filter(([, a, b]) => a >= 0 && b >= 0 && a + b > 0);
    const h = rows.length * 60;
    return svg(h + 16, rows.map(([n, a, b]) => `${n}: ${lead.name} ${Math.round(100 * a / (a + b))}%`).join(', '), rows.map(([name, a, b], i) => {
      const y = 24 + i * 60, w = 368 * a / (a + b), pc = Math.round(100 * a / (a + b));
      return T(6, y - 9, name, { a: 'start', s: 15, f: W }) + `<rect x="6" y="${y}" width="${Math.max(w - 1, 0)}" height="26" rx="2" fill="${GOLD}"/><rect x="${7 + w}" y="${y}" width="${Math.max(367 - w, 0)}" height="26" rx="2" fill="${GREY}"/>`
        + (pc > 11 ? T(16, y + 18, pc + '%', { a: 'start', s: 15, f: INK, w: 600 }) : '') + (pc < 89 ? T(364, y + 18, 100 - pc + '%', { a: 'end', s: 15, f: INK, w: 600 }) : '');
    }).join('') + `<rect x="6" y="${h + 3}" width="11" height="11" fill="${GOLD}"/>` + T(23, h + 13, lead.name, { a: 'start', s: 13 }) + `<rect x="196" y="${h + 3}" width="11" height="11" fill="${GREY}"/>` + T(213, h + 13, other.name, { a: 'start', s: 13 }));
  }
  function outlook(f, o, narrow) {
    const n = f.years.length, years = [...f.years, ...o.labels], every = [0, ...f.profit, ...o.same, ...(o.margin || [])], top = Math.max(...every), low = Math.min(...every);
    const pound = v => money(v, every), w = narrow ? 380 : 780, H = narrow ? 300 : 268, fs = narrow ? 13 : 16, step = (narrow ? 306 : 582) / (years.length - 1);
    const X = i => +((narrow ? 24 : 44) + i * step).toFixed(1), Y = v => +(40 + (top - v) / (top - low || 1) * (H - 104)).toFixed(1);
    const line = (points, colour, dash) => `<path d="M${points.map(([i, v]) => X(i) + ' ' + Y(v)).join('L')}" fill="none" stroke="${colour}" stroke-width="2.5"${dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    const dot = (i, v, colour) => `<circle cx="${X(i)}" cy="${Y(v)}" r="5" fill="${colour}" stroke="#142236" stroke-width="2"/>`;
    const past = f.profit.map((v, i) => [i, v]), ahead = a => [[n - 1, last(f.profit)], ...a.map((v, i) => [n + i, v])];
    const a = ahead(o.same), b = o.margin && ahead(o.margin), over = b && last(o.margin) < last(o.same); // which line ends on top
    const end = n + 2, words = (v, text, colour, up) => {
      const close = b && Math.abs(Y(last(o.same)) - Y(last(o.margin))) < 38 ? (up ? -14 : 14) : 0;
      return narrow ? T(X(end) + 10, Y(v) + (up ? -13 : 24), pound(v), { a: 'end', s: fs, f: colour, w: 600 }) + T(up ? 374 : X(end - 1) - 6, up ? Y(v) - 32 : Y(v) + 24, text, { a: 'end', s: 13, f: colour })
        : T(X(end) + 14, Y(v) + 3 + close, pound(v), { a: 'start', s: fs, f: colour, w: 600 }) + T(X(end) + 14, Y(v) + 20 + close, text, { a: 'start', s: 13, f: colour });
    };
    const beside = (i, v) => { // a past figure, clear of the line: under a low point, to the right on the way down
      const falls = i > 0 && f.profit[i - 1] > v, rises = i < n - 1 && f.profit[i + 1] > v, low = rises && (falls || !i);
      return T(X(i) + (falls && !rises && i < n - 1 ? (narrow ? 12 : 22) : 0), Y(v) + (low ? 25 : -13), pound(v), { f: W, s: fs });
    };
    const labels = (points, colour, up) => points.slice(1).map(([i, v]) => dot(i, v, colour) + (i < end && !o.flat ? T(X(i) - (up ? 0 : 7), Y(v) + (up ? -13 : 24), pound(v), { f: colour, s: fs, w: up ? 400 : 600 }) : '')).join('');
    return `<svg class="${narrow ? 'narrow' : 'broad'}" viewBox="0 0 ${w} ${H}" role="img" aria-label="${esc(f.profitName)}: ${esc(past.map(([i, v]) => years[i] + ' ' + pound(v)).join(', '))}. If nothing changes: ${o.same.map(pound).join(', ')}${o.margin ? `. ${o.better}: ${o.margin.map(pound).join(', ')}` : ''}">
      <rect x="${X(n - 1)}" y="8" width="${X(end) - X(n - 1)}" height="${H - 34}" fill="#fff" opacity=".035"/>
      <path d="M6 ${Y(0)}H${X(end)}" stroke="${MIST}" stroke-opacity=".45"/>${T(6, Y(0) - 7, '£0', { a: 'start', s: 13 })}
      ${b ? line(b, MIST, 1) : ''}${line(a, GOLD, 1)}${line(past, W)}
      ${o.range ? `<path d="M${X(n - 1)} ${Y(o.range[0])}V${Y(o.range[1])}" stroke="${W}" stroke-width="9" stroke-linecap="round" opacity=".45"/>` : ''}
      ${past.map(([i, v]) => dot(i, v, W) + (o.range && i === n - 1 ? T(X(i), Y(o.range[0]) + 26, narrow ? `${pound(o.range[0]).slice(0, -1)}–${pound(o.range[1]).slice(1)}` : o.range.map(pound).join(' to '), { f: W, s: narrow ? 11 : fs }) : beside(i, v))).join('')}
      ${labels(a, GOLD, over)}${b ? labels(b, MIST, !over) : ''}
      ${b ? words(last(o.margin), o.better, MIST, !over) : ''}${words(last(o.same), 'If nothing changes', GOLD, over)}
      ${years.map((y, i) => T(X(i), H - 8, y, { s: narrow ? 12 : 14 })).join('')}</svg>`;
  }

  /* ---------- Pictures of what the next products produce ----------
     They hint at the output and say nothing about this company. When there is a real, anonymised
     client example, draw it here and change the note under them. */

  const pic = (label, body) => `<svg viewBox="0 0 240 172" role="img" aria-label="${label}">${body}</svg>`;
  const wins = () => pic('Illustration: quick wins, each with the result to expect', T(4, 14, 'Change now', { a: 'start', s: 13 }) + T(236, 14, 'Result', { a: 'end', s: 13 }) + [['Chase late payers', 'Cash in'], ['Clear slow stock', 'Cash freed'], ['Fix weak prices', 'Margin up'], ['Cut rework', 'Cost down']].map(([a, b], i) => { const y = 24 + i * 37; return `<rect x="4" y="${y}" width="124" height="29" rx="3" fill="#24364C"/><path d="M134 ${y + 14.5}h16m-5 -5l5 5l-5 5" fill="none" stroke="${GOLD}" stroke-width="2"/><rect x="157" y="${y}" width="79" height="29" rx="3" fill="${GOLD}"/>` + T(12, y + 19, a, { a: 'start', s: 13, f: W }) + T(196.5, y + 19, b, { s: 13, f: INK, w: 600 }); }).join(''));
  const ranked = () => pic('Illustration: eleven opportunities, ranked nearest first', [96, 91, 84, 78, 71, 66, 58, 52, 45, 39, 32].map((v, i) => `<rect x="24" y="${6 + i * 13.4}" width="${v * 2.1}" height="9.4" rx="2" fill="${i < 3 ? GOLD : i < 7 ? GREY : '#4A5F77'}"/>` + T(16, 14.6 + i * 13.4, i + 1, { a: 'end', s: 11 })).join('') + T(24, 168, 'Nearest first', { a: 'start', s: 13 }));
  const routes = () => pic('Illustration: three routes compared over three years', `<path d="M20 150H234" stroke="${MIST}" stroke-opacity=".35"/>
    <path d="M20 100C80 100 120 86 170 74" fill="none" stroke="${GREY}" stroke-width="3"/><path d="M20 100C80 100 120 72 170 48" fill="none" stroke="#C9D3DC" stroke-width="3"/><path d="M20 100C70 118 110 60 170 20" fill="none" stroke="${GOLD}" stroke-width="3"/><path d="M20 100C80 104 120 122 170 136" fill="none" stroke="${MIST}" stroke-width="2" stroke-dasharray="5 5"/>
    <circle cx="20" cy="100" r="5" fill="${W}"/>${T(177, 25, 'Route A', { a: 'start', s: 13, f: GOLD, w: 600 })}${T(177, 53, 'Route B', { a: 'start', s: 13 })}${T(177, 79, 'Route C', { a: 'start', s: 13 })}${T(174, 141, 'No change', { a: 'start', s: 12 })}${T(20, 168, 'Today', { a: 'start', s: 13 })}${T(170, 168, 'Year 3', { s: 13 })}`);

  /* ---------- Pages ---------- */

  const track = (label, cls) => `<div class="track" role="img" aria-label="${esc(label)}">${[1, 2, 3, 4, 5].map(i => `<i class="${cls(i)}"></i>`).join('')}</div>`;

  return function insightReport(d, logos) {
    const own = d.basis === 'own', f = d.figures && complete(d.figures.sales) && complete(d.figures.profit) ? { profitName: 'operating profit', ...d.figures } : null, o = f && (f.outlook ? compare(f.outlook) : forecast(f));
    // Source numbers: only sources that exist are shown, numbered by their place in the list.
    const place = Object.fromEntries((d.sources || []).map((s, i) => [s.id ?? i + 1, i + 1]));
    const src = ids => { const n = [...new Set([].concat(ids ?? []).map(id => place[id]).filter(Boolean))]; return n.length ? `<sup>${n.join(',')}</sup>` : ''; };
    const say = (text, ids) => esc(text).replace(/\s*\[([\w, ]+)\]/g, (m, x) => src(x.split(/[, ]+/)) || m) + src(ids); // [4] in the text is source 4
    // The company's own page in the client portal, opened by its private code.
    const insight = /^SNAP(-[A-Z2-9]{4}){3}$/.test(d.portal || '') ? link('clients/home.html#' + d.portal, 'TransformOS Insight', 1) : 'TransformOS Insight';
    const foot = d.example ? 'Example report. The company and its figures are made up.' : `${insight}. ${own ? 'Confidential. Prepared from the answers and documents supplied.' : 'Prepared from published information.'}`;
    const basis = own ? 'Prepared from the answers and documents supplied' : 'Prepared from published information';
    const panel = (t, sub, g, s) => `<figure class="panel"><figcaption><b>${esc(t)}</b><span>${esc(sub)}${src(s)}</span></figcaption>${g}</figure>`;
    const call = c => c?.text ? `<div class="call"><h3>${esc(c.title)}</h3><p>${say(c.text, c.src)}</p></div>` : '';
    const facts = list => list.map(x => `<div class="f"><strong>${esc(x.value)}</strong><p>${say(x.text, x.src)}</p></div>`).join('');

    const hill = d.hill || [], missing = hill.filter(x => x.plans === 'Not mentioned').length, plans = own ? 'In the plans supplied' : 'In its published plans';
    const outside = `${number(hill.length)} outside pressure${hill.length === 1 ? '' : 's'}`;
    const hillTitle = d.hillTitle ? d.hillTitle : !missing ? `${outside} heading this way` : missing === hill.length ? `${outside} missing from ${own ? 'the' : 'its'} plans` : `${outside}, and ${number(missing).toLowerCase()} ${missing === 1 ? 'is' : 'are'} missing from ${own ? 'the' : 'its'} plans`;

    const name = f && f.profitName[0].toUpperCase() + f.profitName.slice(1), t = f?.titles || {}, two = f?.divisions?.length === 2 ? f.divisions : null;
    const percent = v => v.toFixed(1) + '%', whole = v => Math.round(v) + '%';
    const panels = d.panels ? d.panels.map(x => { const show = x.unit !== '%' ? money : x.values.every(Number.isInteger) ? whole : percent; return panel(x.title, x.note, x.kind === 'bars' ? bars(x.values, x.labels, show) : columns(x.values, x.labels, show), x.src); }) : f && [
      panel(t.sales || `Sales ${trend(f.sales).replace(/^(has|is) /, m => ({ 'has ': 'have ', 'is ': 'are ' })[m]).replace('where it was', 'where they were')}`, f.salesNote || 'Sales for each full year', columns(f.sales, f.years), f.src),
      panel(t.profit || `${name} ${trend(f.profit)}`, f.profitNote || `${name} for each full year`, columns(f.profit, f.years), f.src),
      two && panel(t.divisions || 'Where the profit comes from', f.divisionsNote || 'Profit by division, before central costs', pairs(two, f.years), f.src),
      two && panel(t.shares || 'How the two divisions compare', `${last(f.years)}, share by division`, shares(two), f.sharesSrc || f.src),
      complete(f.tied) && panel(t.tied || `Cash tied up in the business ${trend(f.tied)}`, 'Stock and money owed by customers, less money owed to suppliers', columns(f.tied, f.years), f.src),
      complete(f.net) && panel(t.net || (last(f.net) < 0 ? (f.net[0] >= 0 ? 'Net cash has become net debt' : `Net debt ${last(f.net) > f.net[0] ? 'has come down' : 'has gone up'}`) : `Net cash ${trend(f.net)}`), 'Cash less borrowing at each year end', columns(f.net, f.years), f.src)
    ].filter(Boolean);
    const path = (d.path || []).map((x, i) => `<div><p class="kick">${esc(o ? o.labels[i] : `Year ${i + 1}`)}</p><h3>${esc(x.title)}</h3><p>${esc(x.detail)}</p></div>`).join('');
    const pc = v => (v * 100).toFixed(1) + '%';

    // The pages after the opening ones, in order: what each is called, and the headline on it. The report in brief repeats them and links to each one.
    const titles = Object.fromEntries([
      ['model', 'The operating model today', d.tomTitle],
      ['drivers', 'What is really driving it', d.driversTitle],
      hill.length && ['hill', 'Coming over the hill', hillTitle],
      f && ['numbers', 'The numbers', d.numbersTitle],
      ['areas', 'Six views of the business', d.areasTitle],
      ['path', 'If nothing changes', f?.outlook || !o ? d.pathTitle : forecastTitle(f, o)],
      d.answers?.length && ['answers', 'What needs to change', d.answersTitle],
      ['next', 'Further analysis and action', 'A deeper dive into the business']
    ].filter(Boolean).map(([key, name, title], i) => [key, { name, title, at: i + 4 }]));
    const brief = { ...d.brief, answers: `${number((d.answers || []).length)} answers, and what leaving each one alone would cost.`, next: `What a TransformOS Insight and a Transformation Business Case would give you.` };
    const go = key => `<p class="pg">Page ${titles[key].at}</p>`;

    const lines = t => esc(t).replace(/\. /, '.<br>');
    let n = 1;
    const page = (name, title, body, cls = '') => `<section class="page ${cls}" id="p${++n}"><header>${link('', `<img src="${logos.light}" alt="TransformOS">`)}<span>${esc(d.company)}</span></header>
      <div class="body"><p class="title">${name}</p><h2>${title === d.headline ? lines(title) : esc(title)}</h2>${body}</div><footer><span>${foot}</span><b>${n}</b></footer></section>`;
    const part = (key, body, cls) => page(titles[key].name, titles[key].title, body, cls);

    // The headline is two short sentences, on a line each. Each half is a heading on page 2, with the evidence for it underneath.
    const halves = String(d.headline).match(/^(.+?)\.\s+(.+?)\.?$/)?.slice(1) || ['Working in its favour', 'Under pressure'];
    const sums = o && stakes(f, o), numbered = !d.drivers.every(x => x.value);

    return `<div class="report">
    <section class="page cover">${d.example ? '<div class="flag">Example report. The company and its figures are made up.</div>' : ''}
      ${link('', `<img class="logo" src="${logos.dark}" alt="TransformOS">`)}<p class="tag">Tomorrow’s Hindsight. Today.</p>
      <div class="mid"><p class="kick">${insight}</p><h1>${esc(d.company)}</h1><p class="strap">${esc(d.strap)}</p></div>
      <div class="find"><p class="kick">What we found</p><p class="big">${lines(d.headline)}</p>
        ${sums || d.worth ? `<div class="worth"><p class="kick">What it is worth</p>${sums ? `<div class="duo">${sums.slice(0, 2).map(([t, v, x]) => `<div><p>${t}</p><strong>${v}</strong><span>${esc(x)}</span></div>`).join('')}</div>` : `<p>${say(d.worth)}</p>`}</div>` : ''}</div>
      <div class="foot"><span>${basis}</span><span>${esc(d.date)}</span></div></section>

    ${page('Insight', d.headline, `
      <p class="intro">${say(d.summary, d.summarySrc)}</p>
      <div class="two facts"><div class="up"><h3 class="sec">${esc(halves[0])}</h3>${facts(d.good || [])}</div><div class="dn"><h3 class="sec">${esc(halves[1])}</h3>${facts(d.bad || [])}</div></div>
      <div class="stake"><h3>What is at stake</h3>
      ${sums ? `<div class="sums">${sums.map(([t, v, x], i) => `<div${i === 2 ? ' class="gap"' : ''}><p>${t}</p><strong>${v}</strong><span>${esc(x)}</span></div>`).join('')}</div>` : `<p>${say(d.stake)}</p>`}
      ${d.gains?.length ? `<h3 class="gain">What the ${esc(d.called || 'business')} could gain</h3><div class="gains">${d.gains.map(x => `<div><b>${esc(x.title)}</b><p>${say(x.text, x.src)}</p></div>`).join('')}</div>` : ''}
      ${sums ? `<p class="note">This is arithmetic, not a forecast. The workings are on page ${titles.path.at}. ${say(d.stake)}</p>` : ''}</div>`)}

    ${page('Insight', 'The report in brief', `
      <a class="lead" href="#p${titles.drivers.at}"><p class="kick">${titles.drivers.name}</p><h3>${esc(titles.drivers.title)}</h3><div class="five" style="--n:${d.drivers.length}">${d.drivers.map((x, i) => `<div><strong>${numbered ? i + 1 : esc(x.value)}</strong><span>${esc(x.title)}</span></div>`).join('')}</div>${go('drivers')}</a>
      <div class="brief">${Object.keys(titles).filter(k => k !== 'drivers' && !(k === 'next' && titles.answers)).map(k => `<a href="#p${titles[k].at}"><p class="kick">${titles[k].name}</p><h3>${esc(titles[k].title)}</h3>${brief[k] ? `<p>${esc(brief[k])}</p>` : ''}${go(k)}</a>`).join('')}</div>`)}

    ${part('model', `
      <p class="intro">${say(d.tomIntro)}</p>
      <div class="tom"><p class="tkey"><span><i class="on"></i>Today</span><span><i class="gap"></i>Still to build</span></p>${TOM.map((t, k) => { const { today: a, needed, change } = d.tom[k], b = Math.max(a, needed); return `<div class="t"><h3>${t}</h3>${track(`${a ? 'Today ' + a : 'Today not known'}, needed ${b}, out of 5`, i => i <= a ? 'on' : i <= b ? (a ? 'gap' : 'unk') : '')}<p>${esc(change)}</p></div>`; }).join('')}</div>
      ${d.tomClose ? `<p class="intro tight">${say(d.tomClose)}</p>` : ''}`)}

    ${part('drivers', `
      <p class="intro">${say(d.driversIntro)}</p>
      <ol class="drive">${d.drivers.map(x => `<li><div><h3>${esc(x.title)}</h3><p>${say(x.detail, x.src)}</p></div>${x.value ? `<p class="num"><strong>${esc(x.value)}</strong>${esc(x.unit)}</p>` : ''}</li>`).join('')}</ol>
      ${call(d.not)}`, 'snug')}

    ${hill.length ? part('hill', `
      <p class="intro">${say(d.hillIntro)}</p>
      <div class="hill">${hill.map(x => `<div><div class="hd"><h3>${esc(x.title)}</h3><p class="wh">${esc(x.when)}</p>${x.plans ? `<p class="pl${x.plans === 'Not mentioned' ? ' no' : ''}"><span>${plans}</span>${esc(x.plans)}</p>` : ''}</div><p><b>What is happening</b>${say(x.happening, x.src)}</p><p><b>What it could mean here</b>${esc(x.meaning)}</p></div>`).join('')}</div>
      ${d.example ? '<p class="small">The company is made up, so what its plans say is too. What is happening outside is real, and the sources are listed on the last page.</p>' : d.hillNote ? `<p class="small">${say(d.hillNote)}</p>` : ''}`) : ''}

    ${f ? part('numbers', `<p class="intro">${say(d.numbersIntro)}</p><div class="grid">${panels.join('')}</div>`) : ''}

    ${part('areas', `
      <div class="areas">${AREAS.map((a, k) => { const x = d.areas[k]; return `<div class="area"><div><h3>${a}</h3>${track(`${LEVELS[x.level - 1]}, ${x.level} out of 5`, i => i <= x.level ? 'on' : '')}<p class="lev"><b>${LEVELS[x.level - 1]}</b> Evidence: ${esc(x.evidence).toLowerCase()}</p></div><p>${say(x.text, x.src)}</p></div>`; }).join('')}</div>
      <p class="key">The scale runs from fragile, stretched and steady to strong and leading. Where the evidence is low, treat the placing as a question.</p>
      ${call({ title: 'What connects them', text: d.connects })}`)}

    ${part('path', o ? `
      <figure class="panel full"><figcaption><b>${o.flat ? 'The same work at two different margins' : `Three more years of the last ${f.years.length === 2 ? 'year' : number(f.years.length - 1).toLowerCase() + ' years'}`}</b><span>${o.flat ? esc(o.chart.profitName[0].toUpperCase() + o.chart.profitName.slice(1)) + src(o.chart.src) : name + src(f.src)}. Dotted lines are arithmetic, not a forecast</span></figcaption>${outlook(o.chart || f, o)}${outlook(o.chart || f, o, 1)}</figure>
      <p class="small">${o.flat ? say(f.outlook.note) : `“If nothing changes” carries forward the ${f.years.length === 2 ? 'latest yearly change' : 'average yearly change'} in sales (${pc(o.s)}) and costs (${pc(o.c)}) since ${esc(f.years[0])}, for the business as a whole.${o.held ? ` Changes above ${MOST * 100}% a year are held at ${MOST * 100}%.` : ''}${o.margin ? ` “If the margin holds” keeps the ${esc(last(f.years))} margin of ${pc(last(f.profit) / last(f.sales))}.` : ''} ${f.years.length === 2 ? 'One unusual year will skew it.' : ''}${esc(f.latest || '')}${f.latest ? src(f.latestSrc) : ''}`}</p>
      <div class="three">${path}</div>
      <h3 class="sec worth">What a change of direction is worth</h3>
      <div class="levers">${(d.levers || levers(f, o)).map(([v, u, t, x]) => `<div><strong>${esc(v)}<small>${esc(u)}</small></strong><div><b>${esc(t)}</b><p>${esc(x)}</p></div></div>`).join('')}</div>` : `
      <p class="intro">${esc(d.pathIntro)}</p><div class="three">${path}</div>
      ${own ? '<div class="call"><h3>What two years of accounts would add</h3><p>With sales and profit for two full years, this page shows where profit is heading and what each point of margin is worth.</p></div>' : ''}`, 'snug')}

    ${d.answers?.length ? part('answers', `
      <ol class="drive answers">${d.answers.map(x => `<li><div><h3>${esc(x.title)}</h3><p>${say(x.why, x.src)}</p><p><b>If it is left alone</b> ${esc(x.cost)}</p></div>${x.value ? `<p class="num"><strong>${esc(x.value)}</strong>${esc(x.unit)}</p>` : ''}</li>`).join('')}</ol>
      ${d.social ? call({ title: 'What it means beyond the money', text: d.social, src: d.socialSrc }) : ''}
      <p class="intro tight">These are the answers. Which parts to change, in what order and at what cost is the work that comes next.</p>`, 'snug') : ''}

    ${part('next', `
      <p class="intro deep">This is only a first look at your business, taken from ${own ? 'the answers and documents supplied' : 'published information'}. We can carry out a much deeper dive, using your own data. A <b>TransformOS Insight</b> will give you a complete picture across eleven dimensions: the quick wins to act on now, the opportunities worth pursuing and the routes open to you. A <b>Transformation Business Case</b> will give you the system to alter the outcome: a sequenced roadmap, a target operating model and a costed case your board can decide on.</p>
      <h3 class="sec">${link('transformos.html#diagnostic', 'TransformOS Insight')}</h3>
      <div class="hints">${[[wins, 'Operational excellence', 'Quick wins: changes the business can make straight away, and the results it could expect to see.'], [ranked, 'Strategic opportunities', 'Where to grow, and which opportunities are worth pursuing. At least eleven options, ranked.'], [routes, 'Growth and transformation options', 'The routes open to the business, compared side by side, and what each would ask of it.']].map(([g, t, x]) => `<figure class="panel"><figcaption><b>${link('transformos.html#diagnostic', t, 1)}</b><span>${x}</span></figcaption>${g()}</figure>`).join('')}</div>
      <h3 class="sec case">${link('transformos.html#business-case', 'Transformation Business Case')}</h3>
      <div class="gantt"><p class="gt">36-month growth roadmap</p><div class="g head"><span></span><div class="lane">${[['Steady', 1, 3], ['Shift', 4, 12], ['Scale', 13, 36]].map(([t, a, b]) => `<i style="grid-column:${a}/${b + 1}">${t}</i>`).join('')}</div></div>
      ${ROAD.map(([t, ...b]) => `<div class="g"><h3>${t}</h3><div class="lane">${b.map(([s, e], i) => `<i class="b${i}" style="grid-column:${s}/${e + 1}"></i>`).join('')}</div></div>`).join('')}
      <div class="gates">${GATES.map(([w, t, x]) => `<div><p>Decision gate, ${w}</p><h3>${t}</h3><p>${x}</p></div>`).join('')}</div></div>
      <div class="three with">${WITH.map(([t, x]) => `<div><h3>${link('transformos.html#business-case', t, 1)}</h3><p>${x}</p></div>`).join('')}</div>
      <p class="small">The graphics on this page show the kind of output each one gives. They are not results for this company.</p>`, 'deeper')}

    ${page('Further analysis and action', 'Beyond the business case', `
      <div class="more">${NEXT.map(([t, x, page]) => `<div><h3>${link(page, t)}</h3><p>${x}</p></div>`).join('')}</div>
      <h3 class="sec based">What this Insight is based on, and what it is not</h3>
      <ol class="srcs all">${d.sources.map(s => { const url = /^https:\/\//.test(s.url || ''); return `<li>${url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">` : ''}${esc(s.text ?? s)}${url ? '</a>' : ''}</li>`; }).join('')}</ol><p class="small">Small numbers in the text point to this list.</p>
      <div class="two about end"><div><p>${own ? 'It uses the answers and documents supplied to us, and published sources for what is happening outside. It has not been tested against anything else' : 'It uses published information only. No one at the company has been interviewed'}, so it may miss work already under way. Percentages are rounded. Where we infer rather than report, we say “suggests”, “could” or “likely”.</p><p>It is not investment advice, a valuation or an audit. It was produced by ${link('', 'TransformOS', 1)}, an integrated AI operating system with a human in the loop.</p></div>
      <div><p class="sign"><span><b>Kris Hicks</b></span><span>Executive Director</span><span>${link('', 'TransformOS')}<br>07891 174550</span></p></div></div>`)}</div>`;
  };
})();

if (typeof module === 'object') module.exports = insightReport;
