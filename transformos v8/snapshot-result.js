// Free Business Snapshot: the questions, the scoring and the results page.
// The twelve questions, five readiness checks and scoring come from the TransformOS Growth Check.
// snapshot.js (the form) and clients/home.js (the client portal) both use this file.
// Scores and the three-year sums are worked out here. The written assessment comes from the AI, in
// netlify/functions/snapshot-background.mjs, and is added when it arrives.

const $ = id => document.getElementById(id);
const all = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Content ---------- */

const LEVELS = ['', 'Chaotic', 'Basic', 'Defined', 'Managed', 'Optimising'];

// q: question and its answers, scored 1 to 5. years: the usual pattern if this area is left alone.
const AREAS = [
  { k: 'commercial', name: 'Commercial health', short: 'Commercial', q: [
    ['How predictable is your new business?', 'Mostly word of mouth and luck.', 'A few regular sources, but no real pipeline.', 'A defined pipeline, but forecasts often miss.', 'A measured pipeline. Forecasts are usually close.', 'Known conversion rates. We forecast within 10%.'],
    ['How well do you understand why customers buy, and why they leave?', 'We assume. We rarely ask.', 'We hear things, but nobody collects them.', 'We gather feedback but rarely act on it.', 'We review it regularly and act on the big points.', 'We track it and it shapes decisions.']],
    years: ['New business stays unpredictable, so every quarter starts from scratch.', 'Hiring and investment get put off, because nobody can say what is coming in.', 'Competitors with a steady pipeline can plan and invest. You are still reacting.'] },
  { k: 'operational', name: 'Operational capability', short: 'Operations', q: [
    ['How consistently does work get delivered?', 'It depends who does it. Firefighting is normal.', 'Some routines, but plenty of rework.', 'Documented processes, mostly followed.', 'Consistent, and we measure the important parts.', 'Measured, reliable and always improving.'],
    ['What happens if a key person is off for a month?', 'Things stall or break.', 'Important work slips.', 'We cope, with strain.', 'Others step in, with small delays.', 'Nothing material changes.']],
    years: ['More work brings more firefighting, and good people spend their time on rework.', 'Growth adds pressure faster than it adds profit. Customers start to notice.', 'The business is as big as its processes can carry. More sales no longer help.'] },
  { k: 'financial', name: 'Financial management', short: 'Finance', q: [
    ['How well do you know your cash position three months ahead?', 'We check the bank balance.', 'We have a feel for it, but nothing written down.', 'Monthly accounts and a rough forecast.', 'A cash forecast we update every month.', 'A rolling 13-week cash flow with scenarios.'],
    ['Do you know your margin by product, service or customer?', 'No.', 'We have a rough idea for the big ones.', 'At a high level.', 'Yes, for most of what we sell.', 'Yes, and pricing decisions use it.']],
    years: ['Decisions carry on without a clear view of cash or margin.', 'Problems show up late, when they cost most to fix. Some work loses money unseen.', 'A bad quarter becomes a cash problem, and lenders ask questions you can’t answer quickly.'] },
  { k: 'people', name: 'People and organisation', short: 'People', q: [
    ['How clear are roles and decision rights?', 'The founder or chief executive decides most things.', 'Roles exist, but people still check everything.', 'Clear roles, but decisions stick at the top.', 'Managers decide most things in their own area.', 'A leadership team runs the business.'],
    ['Can you hire and keep the people you need?', 'We struggle to do either.', 'We can hire, but people don’t stay.', 'Mixed results.', 'We usually get who we want, and most stay.', 'We attract, develop and keep good people.']],
    years: ['Decisions keep queuing at the top.', 'Good people leave for somewhere they can get on. The load on those who stay goes up.', 'The business can only grow as far as a few people can stretch.'] },
  { k: 'innovation', name: 'Innovation and future-readiness', short: 'Innovation', q: [
    ['How do new products, services or ways of working come about?', 'Rarely, or by accident.', 'When a customer pushes us.', 'Occasional projects when there is time.', 'Regular projects with an owner and a budget.', 'A deliberate pipeline of small, fast tests.'],
    ['How well does your technology support growth?', 'Spreadsheets and workarounds.', 'A few systems, with a lot of re-typing.', 'Core systems, poorly connected.', 'Mostly connected systems and usable data.', 'Integrated systems and good data.']],
    years: ['The market keeps moving while the offer stays still.', 'Rivals do the same work faster and cheaper. Manual effort eats your margin.', 'Catching up now costs far more than keeping up would have.'] },
  { k: 'market', name: 'Market position', short: 'Market', q: [
    ['Why do customers choose you over competitors?', 'Not sure, or it comes down to price.', 'Mostly habit and relationships.', 'Reasons competitors could also claim.', 'A real difference, though we don’t always get it across.', 'A clear difference customers repeat back.'],
    ['How visible and credible are you in your market?', 'Barely known beyond existing customers.', 'Known to a few people who refer us.', 'Known locally or in a niche.', 'Well known to most of the buyers we want.', 'Recognised and sought out.']],
    years: ['More conversations come down to price.', 'Margin takes the strain, and winning each customer costs more.', 'You are one of several similar options, and the cheapest one sets the price.'] }
];
const QUESTIONS = AREAS.flatMap(a => a.q.map((q, i) => ({ area: a, key: a.k + i, text: q[0], answers: q.slice(1) })));
// When areas share the lowest score, the first in this order is the one to look at first.
const TIE = ['commercial', 'financial', 'operational', 'people', 'market', 'innovation'];

const READY = [
  ['Vision', 'A clear picture of the future that the team shares.', 'a clear vision', 'confusion'],
  ['Skills', 'The capability to deliver, in house or within reach.', 'the skills', 'anxiety'],
  ['Incentives', 'People are motivated, and rewarded, to change.', 'incentives', 'resistance'],
  ['Resources', 'Time, money and people set aside for the change.', 'resources', 'frustration'],
  ['Action plan', 'Owners and dates that are actually followed.', 'an action plan', 'false starts']
];
const READY_WORDS = ['Missing', 'Partly', 'In place'];

// What matters most, from the original intake page. kind groups them for the findings below.
const GOALS = {
  growth: { name: 'Accelerate growth', kind: 'grow' }, team: { name: 'Scale the team', kind: 'grow' }, market: { name: 'Expand into new markets', kind: 'grow' },
  operations: { name: 'Improve operations', kind: 'change' }, digital: { name: 'Digital transformation', kind: 'change' }, stability: { name: 'Financial stability', kind: 'protect' },
  invest: { name: 'Get ready for investment', kind: 'invest' }, exit: { name: 'Prepare for a sale or exit', kind: 'exit' }
};

// Made-up company, the same one as the worked example on the TransformOS page.
const EXAMPLE = {
  example: true, org: 'Example engineering firm', sector: 'Manufacturing', size: '26 to 50', goal: 'growth',
  ans: { commercial0: 3, commercial1: 3, operational0: 2, operational1: 3, financial0: 4, financial1: 3, people0: 2, people1: 1, innovation0: 3, innovation1: 2, market0: 4, market1: 4 },
  ready: [2, 1, 1, 0, 1], s1: '6m', p1: '500k', s0: '5.88m', p0: '597k', top: '25',
  ai: {
    status: 'done', result: {
      headline: 'Customers trust you. The business behind that trust is running out of people.',
      today: 'You win work on reputation and keep a good eye on cash. But decisions wait for a few people at the top, hiring is a struggle, and delivery depends on who is doing the job. You named slow quotes as your biggest challenge. Your organisation chart suggests why: every quote goes through two people.',
      strengths: [{ title: 'A name people come back to', detail: 'Repeat customers bring in most of your sales, and they can say why they chose you.' }, { title: 'A clear view of cash', detail: 'You know where cash stands three months out. Many decisions are easier because of it.' }],
      pressures: [{ title: 'Everything goes through two people', detail: 'Quotes, hiring and customer problems all wait for the same two directors.' }, { title: 'Costs are outpacing sales', detail: 'Sales grew by about 2% last year. Costs grew by about 4%.' }, { title: 'Nothing set aside for change', detail: 'You want to grow, but no time or money has been put behind it.' }],
      documents: [{ title: 'Profit fell while sales rose', detail: 'Profit went from £597k to £500k on slightly higher sales. (Accounts)' }, { title: 'Eleven people report to one director', detail: 'That is likely to be where decisions get stuck. (Organisation chart)' }, { title: 'Maintenance is barely mentioned', detail: 'It is one line on page six, though you already do the work. (Company brochure)' }],
      outlook: 'Carry on as you are and sales keep edging up while profit drains away. The two directors get busier, quotes get slower, and the good people below them see no room to move up. You would still be a respected firm in three years, but with little left to invest and few choices about what to do next.',
      questions: ['Which customers and jobs make money, and which only keep you busy?', 'What would it take to get quotes out in three days without the directors?', 'How much is maintenance worth if you sold it on purpose?'],
      figures: { sales_latest: 6000000, profit_latest: 500000, sales_previous: 5880000, profit_previous: 597000, source: 'Accounts' }
    }
  }
};

/* ---------- Saved in the visitor's browser ---------- */

const KEY = 'tos-snapshot-2';
const blank = () => ({ step: 0, ans: {}, ready: [] });
function load() { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { return blank(); } }
const store = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };

/* ---------- Scoring ---------- */

function score(d) {
  const areas = AREAS.map(a => ({ ...a, v: (d.ans[a.k + 0] + d.ans[a.k + 1]) / 2 }));
  const values = areas.map(a => a.v), min = Math.min(...values), max = Math.max(...values);
  return {
    areas, min, max,
    overall: values.reduce((x, y) => x + y, 0) / areas.length,
    low: TIE.map(k => areas.find(a => a.k === k)).find(a => a.v === min),
    high: areas.find(a => a.v === max),
    tied: values.filter(v => v === min).length > 1
  };
}

// "£2.4m", "850k", "-50,000" to a number. Blank gives null, anything unreadable gives NaN.
function readMoney(text) {
  const t = String(text || '').toLowerCase().replace(/[£,\s]/g, '').replace(/^[−–]/, '-').replace(/^\((.+)\)$/, '-$1');
  if (!t) return null;
  const m = t.match(/^(-?\d*\.?\d+)(k|thousand|m|mn|million)?$/);
  return m ? +m[1] * (!m[2] ? 1 : /^(k|t)/.test(m[2]) ? 1e3 : 1e6) : NaN;
}
function money(v) {
  const a = Math.abs(v), sign = v < 0 ? '−' : '';
  if (a >= 999500) return sign + '£' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'm';
  if (a >= 10000) return sign + '£' + Math.round(a / 1e3) + 'k';
  return (Math.round(a / 100) ? sign : '') + '£' + (Math.round(a / 100) * 100).toLocaleString('en-GB');
}

// Works only from the visitor's own two years: how sales and costs moved, carried forward.
// Figures the AI read from their accounts come first, then any they typed in.
const LIMIT = 30; // most a yearly change can be carried forward, in per cent
function readFigures(d) {
  const read = d.ai?.status === 'done' && d.ai.result.figures;
  const fromAccounts = read ? [read.sales_latest, read.profit_latest, read.sales_previous, read.profit_previous] : [];
  const usable = ([s1, p1, s0, p0]) => [s1, p1, s0, p0].every(Number.isFinite) && s1 > 0 && s0 > 0 && p1 < s1 && p0 < s0;
  const typed = [d.s1, d.p1, d.s0, d.p0].map(readMoney), accounts = usable(fromAccounts);
  if (!accounts && !usable(typed)) return null;
  const [s1, p1, s0, p0] = accounts ? fromAccounts : typed;
  const change = (now, before) => (now / before - 1) * 100;
  const hold = v => Math.round(Math.max(-LIMIT, Math.min(LIMIT, v)) * 10) / 10;
  const sales = change(s1, s0), costs = change(s1 - p1, s0 - p0);
  return { s1, p1, p0, sales: hold(sales), costs: hold(costs), source: accounts ? read.source : '', held: Math.abs(sales) > LIMIT || Math.abs(costs) > LIMIT };
}
const project = (f, sales, costs) => [1, 2, 3].map(n => f.s1 * (1 + sales / 100) ** n - (f.s1 - f.p1) * (1 + costs / 100) ** n);

// Patterns across answers, strongest first. The first three that apply are shown.
function findings(d, r) {
  const a = d.ans, goal = GOALS[d.goal]?.kind, v = Object.fromEntries(r.areas.map(x => [x.k, x.v]));
  const list = [
    [goal === 'exit' && (a.operational1 <= 3 || a.people0 <= 3), 'A buyer will see how much rests on you', 'You want to sell or hand over, but the business still leans on a few people. Buyers pay less when the knowledge walks out of the door with the owner.'],
    [goal === 'invest' && v.financial <= 3, 'Investors will start with the numbers', 'You want to raise investment, but your view of cash and margin isn’t yet as clear as an investor will expect it to be.'],
    [a.operational1 <= 2 && a.people0 <= 2, 'The business leans on a few people', 'Decisions sit at the top, and work slips when a key person is away. Those two feed each other.'],
    [v.market - v.operational >= 1.5, 'Your reputation is ahead of your delivery', 'Customers rate you, but the work behind the scenes is stretched. That gap is what damages a good name.'],
    [goal === 'grow' && Math.min(v.people, v.operational) <= 2.5, 'You want to grow, but the business isn’t built for it yet', 'More sales would land on a team and processes that are already under strain.'],
    [a.commercial0 <= 2 && a.financial0 <= 2, 'You can’t see far enough ahead', 'Neither sales nor cash can be predicted with confidence, so any surprise arrives without warning.'],
    [a.market0 <= 2 && a.financial1 <= 2, 'You may be giving margin away', 'Customers choose you on price or habit, and you can’t see which work makes money. It is easy to be busy and not profitable.'],
    [a.market0 >= 4 && a.financial1 <= 3, 'You may be charging too little', 'Customers see a real difference in you, but you don’t have a full view of margin. There could be room on price that you haven’t tested.'],
    [a.people1 <= 2 && a.operational0 <= 2, 'Staffing and firefighting feed each other', 'Inconsistent work wears people out, and losing people makes the work less consistent.'],
    [v.market >= 3.5 && v.innovation <= 2.5, 'You are living on today’s position', 'The market values what you do now, but little is being built to replace it.'],
    [['grow', 'change'].includes(goal) && d.ready[3] === 0, 'The ambition has nothing behind it yet', 'You know what you want to do, but no time, money or people are set aside for it.'],
    [a.commercial0 >= 3 && a.commercial1 <= 2, 'You know what you sell, but not why', 'New business is coming in, but you aren’t learning why customers buy or leave, so it is hard to repeat on purpose.'],
    [r.max - r.min <= 0.5, 'No single area stands out', 'Your scores are close together, so one fix won’t transform the business. The order you tackle things in matters more.'],
    [r.max >= 3.5 && r.max - r.min > 0.5, `Build on ${r.high.name.toLowerCase()}`, 'It is your strongest area by your own scores, and the best place to stand while you fix the rest.'],
    [r.max < 3.5, 'There is a lot of room to improve', 'No area is yet strong enough to carry the others. Early, simple fixes should show results quickly.']
  ];
  return list.filter(x => x[0]).slice(0, 3);
}

/* ---------- Graphics ---------- */

function gauge(v) {
  const R = 100, arc = f => { const t = Math.PI * (1 - f); return `${(130 + R * Math.cos(t)).toFixed(1)} ${(122 - R * Math.sin(t)).toFixed(1)}`; };
  const path = f => `M30 122A${R} ${R} 0 0 1 ${arc(f)}`;
  return `<svg viewBox="0 0 260 146" role="img" aria-label="Overall score ${v.toFixed(1)} out of 5">
    <path d="${path(1)}" fill="none" stroke="rgba(184,196,208,.18)" stroke-width="13"/>
    <path d="${path((v - 1) / 4 || 0.01)}" fill="none" stroke="#E8B454" stroke-width="13"/>
    <text x="130" y="112" text-anchor="middle" class="big" font-size="72">${v.toFixed(1)}</text>
    <text x="130" y="140" text-anchor="middle" font-size="15">out of 5</text></svg>`;
}

function radar(r) {
  const cx = 200, cy = 158, R = 104;
  const at = (i, v) => { const t = -Math.PI / 2 + i * Math.PI / 3; return [cx + R * v / 5 * Math.cos(t), cy + R * v / 5 * Math.sin(t)]; };
  const poly = f => r.areas.map((a, i) => at(i, f(a)).map(n => n.toFixed(1)).join(',')).join(' ');
  const labels = r.areas.map((a, i) => {
    const [x, y] = at(i, 5.75), side = i % 3 === 0 ? 'middle' : i < 3 ? 'start' : 'end', dy = i === 0 ? -14 : i === 3 ? 12 : -2;
    const low = a === r.low ? ' class="au"' : '';
    return `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${side}" font-size="15"${low}>${a.short}</text><text x="${x.toFixed(1)}" y="${(y + dy + 21).toFixed(1)}" text-anchor="${side}" font-size="19" class="${a === r.low ? 'au' : 'w'}">${a.v.toFixed(1)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 400 316" role="img" aria-label="${r.areas.map(a => `${a.name} ${a.v.toFixed(1)} out of 5`).join(', ')}">
    ${[1, 2, 3, 4, 5].map(n => `<polygon class="web" points="${poly(() => n)}"/>`).join('')}
    ${r.areas.map((a, i) => { const [x, y] = at(i, 5); return `<path class="web" d="M${cx} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}"/>`; }).join('')}
    <polygon class="shape" points="${poly(a => a.v)}"/>
    ${r.areas.map((a, i) => { const [x, y] = at(i, a.v); return `<circle class="pt${a === r.low ? ' low' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6"/>`; }).join('')}${labels}</svg>`;
}

function bars(f, future) {
  const v = [f.p0, f.p1, ...future], names = ['Year before', 'Last year', 'Year 1', 'Year 2', 'Year 3'];
  const top = Math.max(0, ...v), bottom = Math.min(0, ...v), H = 150, y0 = 34 + H * top / (top - bottom || 1);
  const under = bottom < 0 ? 24 : 0;
  return `<svg viewBox="0 0 440 ${232 + under}" role="img" aria-label="${names.map((n, i) => `${n}: profit ${money(v[i])}`).join(', ')}">
    ${v.map((x, i) => {
      const h = Math.max(2, H * Math.abs(x) / (top - bottom || 1)), left = 10 + i * 88;
      return `<rect class="${x < 0 ? 'loss' : i < 2 ? 'past' : 'next'}" x="${left}" y="${(x < 0 ? y0 : y0 - h).toFixed(1)}" width="60" height="${h.toFixed(1)}"/>
      <text x="${left + 30}" y="${(x < 0 ? y0 + h + 20 : y0 - h - 9).toFixed(1)}" text-anchor="middle" font-size="17" class="w">${money(x)}</text>
      <text x="${left + 30}" y="${216 + under}" text-anchor="middle" font-size="14">${names[i]}</text>`;
    }).join('')}<path class="zero" d="M0 ${y0.toFixed(1)}H432"/></svg>`;
}

/* ---------- Result page ---------- */

function projectionWords(f, sales, costs) {
  const p = project(f, sales, costs), end = p[2], own = sales === f.sales && costs === f.costs;
  const lossYear = f.p1 > 0 ? p.findIndex(x => x < 0) + 1 : 0, close = Math.abs(end - f.p1) <= Math.abs(f.p1) * 0.05;
  const head = lossYear ? `${own ? 'On your current path, the' : 'The'} business starts losing money in year ${lossYear}`
    : close ? 'Profit stays about where it is'
    : f.p1 <= 0 && end <= 0 ? (end > f.p1 ? 'Losses shrink, but don’t end within three years' : 'Losses get deeper')
    : `Profit ${end < f.p1 ? 'falls' : 'rises'} from ${money(f.p1)} to ${money(end)} in three years`;
  const why = costs > sales ? 'Costs are rising faster than sales, so each year you keep less of what you earn.'
    : costs < sales ? 'Sales are growing faster than costs. The question is whether the business can carry that growth.'
    : 'Sales and costs are moving together.';
  return { p, head, why };
}

// The AI's part of the page: a waiting message, the assessment, or a plain note if it didn't work.
function assessment(d) {
  const ai = d.ai || {};
  if (ai.status === 'working') return `<div class="card wide key" role="status"><h2>${d.files ? 'Reading your documents' : 'Writing your assessment'}<span class="dots"><i></i><i></i><i></i></span></h2><p>Your scores are ready below. Your written assessment will appear here, usually within a couple of minutes. You can leave this page and come back with your code.</p></div>`;
  if (ai.status !== 'done') return ai.status === 'failed' ? '<div class="card wide"><h2>Your written assessment isn’t ready</h2><p>Something went wrong on our side. Your scores below are complete. For your written assessment, email <a href="mailto:hello@transformos.co.uk">hello@transformos.co.uk</a> with your code.</p></div>' : '';
  const r = ai.result, list = items => `<ul class="points">${(items || []).map(x => `<li><b>${esc(x.title)}</b>${esc(x.detail)}</li>`).join('')}</ul>`;
  return `<div class="card wide key"><h2 class="lead">${esc(r.headline)}</h2><p class="today">${esc(r.today)}</p>
      <div class="split sides"><div><h3>Working in your favour</h3>${list(r.strengths)}</div><div><h3>Under pressure</h3>${list(r.pressures)}</div></div></div>
    ${r.documents?.length ? `<div class="card wide"><h2>What your documents show</h2><div class="docs">${r.documents.map(x => `<div><h3>${esc(x.title)}</h3><p>${esc(x.detail)}</p></div>`).join('')}</div></div>` : ''}
    ${ai.unread?.length ? `<p class="note wide">We couldn’t read ${esc(ai.unread.join(', '))}. Saving it as a PDF usually fixes this.</p>` : ''}`;
}

// Draws the whole results page into the element given. Safe to call again when the assessment arrives.
function result(d, into) {
  const r = score(d), f = readFigures(d), level = LEVELS[Math.round(r.overall)], ai = d.ai?.status === 'done' ? d.ai.result : null;
  const about = [d.sector, d.size && d.size + ' people', GOALS[d.goal] && 'Aim: ' + GOALS[d.goal].name.toLowerCase()].filter(Boolean).map(esc).join(' · ');
  const lowQ = QUESTIONS.filter(q => q.area.k === r.low.k);
  const missing = READY.filter((x, i) => d.ready[i] === 0), partly = READY.filter((x, i) => d.ready[i] === 1);
  const names = l => l.map(x => x[0].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const headline = r.max - r.min <= 0.5 ? `An even picture, at the “${level}” level` : `Strong${r.max < 3.5 ? 'est' : ''} in ${r.high.name.toLowerCase()}, held back by ${r.low.name.toLowerCase()}`;
  const share = +d.top || 0;
  const customer = f && share >= 25 ? `<p><b class="tname">One customer matters a great deal.</b> Your biggest is worth ${share === 50 ? `more than ${money(f.s1 / 2)}` : `roughly ${money(f.s1 / 4)} to ${money(f.s1 / 2)}`} a year in sales. The projection assumes you keep them.</p>` : '';
  const pattern = `<div class="years">${r.low.years.map((t, i) => `<div><h3>Year ${i + 1}</h3><p>${t}</p></div>`).join('')}</div>`;
  const outlook = ai ? `<p class="today">${esc(ai.outlook)}</p>`
    : r.min >= 4 ? '<p>By your own scores there is no weak area pulling the business down. The risk is standing still while the market moves.</p>'
    : `<p>This is the usual pattern when ${r.low.name.toLowerCase()} is left alone:</p>${pattern}`;

  into.innerHTML = `
  <div class="res-head"><div><h1 class="hero-title" tabindex="-1">${d.example ? 'Example snapshot' : esc(d.org || 'Your business')}</h1>
    <p class="note">${d.example ? 'A made-up engineering firm with 48 people and £6m turnover. All figures are illustrative.' : about}</p></div>
    ${d.example ? '' : '<button type="button" class="btn-secondary no-print" id="pdf">Save as PDF</button>'}</div>
  <div class="cards">
    ${assessment(d)}
    <div class="card overall">${gauge(r.overall)}<h2>${headline}</h2></div>
    <div class="card radar">${radar(r)}</div>

    <div class="card wide"><div class="split">
      <div><h2>${r.min >= 4 ? 'Where to look next' : 'Your main constraint'}: ${r.low.name.toLowerCase()}</h2>
        <p>${r.tied ? 'This is one of your joint lowest scores, and the one to look at first.' : 'This is your lowest score.'} ${r.min >= 4 ? 'It is still strong, so this is about staying ahead.' : 'It is where growth is most likely to stall first, whatever you spend elsewhere.'}</p></div>
      <ul class="said">${lowQ.map(q => `<li><b>${q.text}</b>You said: ${q.answers[d.ans[q.key] - 1]}</li>`).join('')}</ul></div></div>

    <div class="card wide"><h2>If nothing changes</h2>${f ? `
      <h3 id="p-head"></h3><p id="p-why"></p><div class="proj"><div id="p-bars"></div>
        <div class="sliders no-print"><p>Move these to see what a different path would do to profit.</p>
          <label>Sales, each year<output id="o-sales"></output><input type="range" id="r-sales" min="-${LIMIT}" max="${LIMIT}" step="0.1"></label>
          <label>Costs, each year<output id="o-costs"></output><input type="range" id="r-costs" min="-${LIMIT}" max="${LIMIT}" step="0.1"></label>
          <button type="button" class="link" id="p-reset">Back to ${d.example ? 'the starting' : 'my own'} path</button></div></div>
      <p class="note">This carries last year’s change in sales and costs forward for three years. It is simple arithmetic on two years of figures${f.source && !d.example ? ` (${esc(f.source)})` : ''}, not a forecast, and one unusual year will skew it.${f.held ? ` Changes above ${LIMIT}% a year are held at ${LIMIT}%.` : ''}</p>${customer}` : ''}
      <div class="outlook">${outlook}</div></div>

    ${ai ? '' : `<div class="card wide"><h2>What your answers say together</h2><div class="finds">${findings(d, r).map(x => `<div><h3>${x[1]}</h3><p>${x[2]}</p></div>`).join('')}</div></div>`}

    <div class="card wide"><h2>${missing.length ? 'You are not ready to change yet' : partly.length ? 'You are nearly ready to change' : 'You are ready to change'}</h2>
      <ul class="five">${READY.map((x, i) => `<li class="v${d.ready[i]}"><b>${x[0]}</b><span>${READY_WORDS[d.ready[i]]}</span></li>`).join('')}</ul>
      <p>${missing.length ? missing.map(m => `Without ${m[2]}, expect ${m[3]}.`).join(' ') : partly.length ? `Strengthen ${names(partly)} before you start.` : 'All five conditions are in place. The question is where to aim the effort.'}</p></div>
    ${ai && !d.example ? '<p class="note wide">The written assessment is produced by AI from your answers and documents. Check it against what you know before you act on it.</p>' : ''}
  </div>`;

  if ($('pdf')) $('pdf').onclick = () => print();
  if (!f) return;
  const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
  const draw = () => {
    const s = +$('r-sales').value, c = +$('r-costs').value, w = projectionWords(f, s, c);
    $('o-sales').textContent = pct(s); $('o-costs').textContent = pct(c);
    $('p-head').textContent = w.head; $('p-why').textContent = w.why; $('p-bars').innerHTML = bars(f, w.p);
  };
  const reset = () => { $('r-sales').value = f.sales; $('r-costs').value = f.costs; draw(); };
  $('r-sales').oninput = $('r-costs').oninput = draw;
  $('p-reset').onclick = reset;
  onbeforeprint = reset; // the PDF always shows the visitor's own path
  reset();
}
