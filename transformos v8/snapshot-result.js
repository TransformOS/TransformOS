// The questions and scoring behind the free Business Snapshot and Business Insight, used by the forms and the client portal.
// The first twelve questions, five readiness checks and scoring come from the TransformOS Growth Check.
// The Snapshot itself is worked out and drawn by report/snapshot.js, and the Insight by report/report.js.

const $ = id => document.getElementById(id);
const all = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Content ---------- */

const LEVELS = ['', 'Chaotic', 'Basic', 'Defined', 'Managed', 'Optimising'];

// q: question and its answers, scored 1 to 5. years: the usual pattern if this area is left alone. could: how it looks when it works.
// The Snapshot also uses fix: for each question, the change that a low answer points to, and why it matters.
const AREAS = [
  { k: 'commercial', name: 'Commercial health', short: 'Commercial',
    could: 'You can see what is coming in, so you can hire and invest with confidence.', q: [
    ['How predictable is your new business?', 'Mostly word of mouth and luck.', 'A few regular sources, but no real pipeline.', 'A defined pipeline, but forecasts often miss.', 'A measured pipeline. Forecasts are usually close.', 'Known conversion rates. We forecast within 10%.'],
    ['How well do you understand why customers buy, and why they leave?', 'We assume. We rarely ask.', 'We hear things, but nobody collects them.', 'We gather feedback but rarely act on it.', 'We review it regularly and act on the big points.', 'We track it and it shapes decisions.']],
    fix: [['Make new business predictable', 'Until you can see what is coming in, every plan to hire or invest is a guess.'],
      ['Find out why customers buy, and why they leave', 'What you learn from both is the cheapest route to more of the right work.']],
    years: ['New business stays unpredictable, so every quarter starts from scratch.', 'Hiring and investment get put off, because nobody can say what is coming in.', 'Competitors with a steady pipeline can plan and invest. You are still reacting.'] },
  { k: 'operational', name: 'Operational capability', short: 'Operations',
    could: 'Work goes out right the first time, and more sales bring more profit.', q: [
    ['How consistently does work get delivered?', 'It depends who does it. Firefighting is normal.', 'Some routines, but plenty of rework.', 'Documented processes, mostly followed.', 'Consistent, and we measure the important parts.', 'Measured, reliable and always improving.'],
    ['What happens if a key person is off for a month?', 'Things stall or break.', 'Important work slips.', 'We cope, with strain.', 'Others step in, with small delays.', 'Nothing material changes.']],
    fix: [['Get work right the first time, every time', 'Rework is paid for twice, and the second time comes straight out of profit.'],
      ['Take the business off a few key people', 'When one absence slows the work, growth makes the risk bigger.']],
    years: ['More work brings more firefighting, and good people spend their time on rework.', 'Growth adds pressure faster than it adds profit. Customers start to notice.', 'The business is as big as its processes can carry. More sales no longer help.'] },
  { k: 'financial', name: 'Financial management', short: 'Finance',
    could: 'You see trouble months ahead, and put your effort into the work that pays.', q: [
    ['How well do you know your cash position three months ahead?', 'We check the bank balance.', 'We have a feel for it, but nothing written down.', 'Monthly accounts and a rough forecast.', 'A cash forecast we update every month.', 'A rolling 13-week cash flow with scenarios.'],
    ['Do you know your margin by product, service or customer?', 'No.', 'We have a rough idea for the big ones.', 'At a high level.', 'Yes, for most of what we sell.', 'Yes, and pricing decisions use it.']],
    fix: [['See cash problems three months before they arrive', 'A problem seen early has several answers. The same problem seen late has one or two.'],
      ['Know which work makes money', 'Without that, it is easy to be busy and not profitable.']],
    years: ['Decisions carry on without a clear view of cash or margin.', 'Problems show up late, when they cost most to fix. Some work loses money unseen.', 'A bad quarter becomes a cash problem, and lenders ask questions you can’t answer quickly.'] },
  { k: 'people', name: 'People and organisation', short: 'People',
    could: 'Decisions are made where the work is, and good people stay.', q: [
    ['How clear are roles and decision rights?', 'The founder or chief executive decides most things.', 'Roles exist, but people still check everything.', 'Clear roles, but decisions stick at the top.', 'Managers decide most things in their own area.', 'A leadership team runs the business.'],
    ['Can you hire and keep the people you need?', 'We struggle to do either.', 'We can hire, but people don’t stay.', 'Mixed results.', 'We usually get who we want, and most stay.', 'We attract, develop and keep good people.']],
    fix: [['Move decisions down from the top', 'A business can only move as fast as the person everything waits for.'],
      ['Keep the people you need', 'Each good person who leaves takes knowledge, and puts more on those who stay.']],
    years: ['Decisions keep queuing at the top.', 'Good people leave for somewhere they can get on. The load on those who stay goes up.', 'The business can only grow as far as a few people can stretch.'] },
  { k: 'innovation', name: 'Innovation and future-readiness', short: 'Innovation',
    could: 'Better systems and new ideas pay their way, and you set the pace.', q: [
    ['How do new products, services or ways of working come about?', 'Rarely, or by accident.', 'When a customer pushes us.', 'Occasional projects when there is time.', 'Regular projects with an owner and a budget.', 'A deliberate pipeline of small, fast tests.'],
    ['How well does your technology support growth?', 'Spreadsheets and workarounds.', 'A few systems, with a lot of re-typing.', 'Core systems, poorly connected.', 'Mostly connected systems and usable data.', 'Integrated systems and good data.']],
    fix: [['Give new ideas an owner and a budget', 'Without both, today’s offer has to last for as long as the market lets it.'],
      ['Let systems do the manual work', 'Time spent typing things twice is paid for and earns nothing.']],
    years: ['The market keeps moving while the offer stays still.', 'Rivals do the same work faster and cheaper. Manual effort eats your margin.', 'Catching up now costs far more than keeping up would have.'] },
  { k: 'market', name: 'Market position', short: 'Market',
    could: 'Customers choose you for a clear reason, and price stops being the argument.', q: [
    ['Why do customers choose you over competitors?', 'Not sure, or it comes down to price.', 'Mostly habit and relationships.', 'Reasons competitors could also claim.', 'A real difference, though we don’t always get it across.', 'A clear difference customers repeat back.'],
    ['How visible and credible are you in your market?', 'Barely known beyond existing customers.', 'Known to a few people who refer us.', 'Known locally or in a niche.', 'Well known to most of the buyers we want.', 'Recognised and sought out.']],
    fix: [['Give customers a reason that isn’t price', 'If the reason is price, someone cheaper can always take the work.'],
      ['Be known before the buyer is looking', 'The firm that comes to mind first is rarely the one asked to discount.']],
    years: ['More conversations come down to price.', 'Margin takes the strain, and winning each customer costs more.', 'You are one of several similar options, and the cheapest one sets the price.'] }
];
// Three parts of the operating model that the six areas above don't ask about. Records from before 28 December 2026 don't have these.
const MODEL = [
  { k: 'strategy', name: 'Strategy and direction', q: [['How clear is where the business is going?', 'We take it as it comes.', 'The owner or chief executive knows, but it isn’t written down.', 'There is a plan, but it rarely guides decisions.', 'A clear plan that managers work to.', 'Everyone knows the plan, and it decides what we say no to.']],
    fix: [['Give everyone the same direction', 'When people pull different ways, effort goes up and results don’t.']] },
  { k: 'governance', name: 'Governance and controls', q: [['How do you know whether the business is on track?', 'We find out when something goes wrong.', 'We look at the accounts once a year.', 'We see figures now and then, but they arrive late.', 'Monthly figures, and someone acts on them.', 'Live figures, clear owners, and risks reviewed regularly.']],
    fix: [['Know you’re off track while there’s time to act', 'A figure that arrives late can explain a problem, but it can’t prevent one.']] },
  { k: 'culture', name: 'Culture and behaviours', q: [['What happens when someone sees a better way of doing things?', 'They keep it to themselves.', 'They mention it, and nothing happens.', 'It depends on their manager.', 'It usually gets tried.', 'It is expected, and people see their ideas used.']],
    fix: [['Get people’s ideas used', 'The people doing the work usually see the waste first. If nobody acts, they stop saying so.']] }
];
const toQuestions = areas => areas.flatMap(a => a.q.map((q, i) => ({ area: a, key: a.k + i, text: q[0], answers: q.slice(1), fix: a.fix[i] })));
const CORE = toQuestions(AREAS), QUESTIONS = [...CORE, ...toQuestions(MODEL)];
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

// Public bodies and charities: their Snapshot talks about a surplus and people helped, not only profit.
const isSocial = d => ['Public sector', 'Not-for-profit or social enterprise'].includes(d.sector) || d.ownership === 'Public sector or charity';

/* ---------- Saved in the visitor's browser ---------- */

const KEY = 'tos-snapshot-2';
const blank = () => ({ step: 0, ans: {}, ready: [] });
function load() { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { return blank(); } }
const store = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };

/* ---------- Scoring ---------- */

// The TransformOS score, out of 10. The same sums as a snapshot run by hand, so change both together: scoring-method/score.cjs
// in the project's files. Every answer is a level from 1 to 5. An area scores the average of its answers, times two. Each half,
// the operating model and the six views, is the average of its areas, and the score is the average of the halves. Everything
// counts equally. "could" is the same again with every answer below 4 raised to 4. Round only when showing a number.
const DIMENSIONS = { // each part of the operating model, and the questions that cover it
  'Strategy and direction': ['strategy0'], 'Operating model and structure': ['people0'], 'Processes and capabilities': ['operational0'],
  'People and organisation': ['people1', 'operational1'], 'Technology and data': ['innovation1'], 'Governance and controls': ['governance0'],
  'Culture and behaviours': ['culture0'], 'Customer experience': ['commercial1'], 'Commercial performance': ['commercial0', 'financial1'],
  'Financial sustainability': ['financial0'], 'Innovation and future readiness': ['innovation0']
};
function transformScore(ans) {
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const item = (name, keys) => {
    const known = keys.map(k => ans[k]).filter(Boolean); // older records have no answer for some
    return known.length ? { name, today: mean(known) * 2, could: mean(known.map(v => Math.max(v, 4))) * 2 } : { name };
  };
  const half = items => { const known = items.filter(i => i.today); return { items, today: mean(known.map(i => i.today)), could: mean(known.map(i => i.could)) }; };
  const model = half(Object.entries(DIMENSIONS).map(([name, keys]) => item(name, keys))), views = half(AREAS.map(a => item(a.name, [a.k + 0, a.k + 1])));
  return { model, views, today: (model.today + views.today) / 2, could: (model.could + views.could) / 2 };
}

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

// The visitor's own two years, with how sales and costs moved between them. Null unless all four figures make sense.
const LIMIT = 30; // a year with a bigger change than this, in per cent, is too unusual to carry forward
function readFigures(d) {
  const [s1, p1, s0, p0] = [d.s1, d.p1, d.s0, d.p0].map(readMoney);
  if (![s1, p1, s0, p0].every(Number.isFinite) || s1 <= 0 || s0 <= 0 || p1 >= s1 || p0 >= s0) return null;
  const sales = s1 / s0, costs = (s1 - p1) / (s0 - p0); // each year's figure as a share of the year before
  return { s1, p1, p0, sales, costs, now: p1 / s1, before: p0 / s0, unusual: [sales, costs].some(x => Math.abs(x - 1) > LIMIT / 100) };
}

/* ---------- Drawing a report on the page ---------- */

// Draws a report into the page's #report. It sits in its own shadow root, so its styles and the website's can't affect
// each other. drawReport shows a Business Insight and needs report/report.js; drawSnapshot needs report/snapshot.js.
const LOGOS = { light: '../assets/logo-light.svg', dark: '../assets/logo.svg' };
const drawReport = d => draw('report', insightReport(d, LOGOS));
const drawSnapshot = (d, next) => draw('snapshot', snapshotPages(d, LOGOS, next));
function draw(css, html) {
  const host = $('report'), root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  root.innerHTML = `<link rel="stylesheet" href="../report/${css}.css">${html}`;
  // Links from one page of the report to another, such as #p5. The browser only finds such a place outside the shadow root,
  // so each page holds a slot for a marker that is outside. A click must not change the address, which holds the client's code.
  host.replaceChildren(...[...root.querySelectorAll('.page[id]')].map(page => {
    const marker = Object.assign(document.createElement('i'), { id: page.id, slot: page.id });
    page.prepend(Object.assign(document.createElement('slot'), { name: page.id }));
    return marker;
  }));
  root.addEventListener('click', toPage); // adding it again on a redraw does nothing
}
function toPage(e) {
  const a = e.target.closest('a[href^="#p"]');
  if (!a) return;
  e.preventDefault();
  a.getRootNode().querySelector(a.getAttribute('href')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
