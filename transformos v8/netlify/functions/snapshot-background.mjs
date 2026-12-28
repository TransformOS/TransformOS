// TransformOS Insight, asked for by a company that already has its Snapshot: reads its answers, figures and any
// documents, and writes the report.
// Runs in the background (Netlify allows 15 minutes). The finished report has the status 'review', and the company
// can't see it until the operator approves it in clients/review.html, which makes it 'done'.
import Anthropic from '@anthropic-ai/sdk';
import { uploads, results, usage, findings, goodId, today, underLimit, visitor, alertOperator, canStartInsight } from '../lib/snapshot-store.mjs';
import { SYSTEM, SCHEMA, RESEARCH_SCHEMA, researchPrompt, checkedResearch, describe, toReport, cost } from '../lib/snapshot-ai.mjs';
import { toContent } from '../lib/read-office.mjs';

// The page is public and each report costs money, so these limits cap the bill.
const PER_DAY = 40;
const PER_VISITOR_PER_DAY = 3;
const DOLLARS_PER_DAY = 25; // no new report starts once the day's reports have cost this much

const MODELS = ['claude-opus-5-6', 'claude-opus-5']; // the second is used only if the first isn't available
const FRESH = 14 * 24 * 60 * 60 * 1000; // research on a sector is used again for two weeks
const SECTORS = ['Technology', 'Professional services', 'Healthcare', 'Manufacturing', 'Retail and consumer', 'Construction and property', 'Education', 'Public sector', 'Not-for-profit or social enterprise', 'Financial services', 'Hospitality and leisure'];

const longDate = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

const spentToday = async () => +(await usage().get(`${today()}/dollars`) || 0);
const addSpend = async dollars => usage().set(`${today()}/dollars`, String(await spentToday() + dollars));

// Sends one request and gives back its JSON answer, everything the AI returned, and what it cost.
async function ask(request, schema) {
  const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 9 * 60 * 1000, maxRetries: 1, ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) });
  for (const model of MODELS) {
    const messages = [...request.messages], content = [];
    let dollars = 0;
    try {
      for (let turn = 0; turn < 5; turn++) {
        const msg = await claude.messages.create({ ...request, model, messages, output_config: { effort: 'medium', format: { type: 'json_schema', schema } } });
        content.push(...msg.content);
        dollars += cost(model, msg.usage);
        if (msg.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: msg.content }); continue; } // a long search carries on where it stopped
        if (msg.stop_reason !== 'end_turn') throw new Error('Stopped early: ' + msg.stop_reason);
        return { model, content, dollars, result: JSON.parse(msg.content.filter(b => b.type === 'text').at(-1).text) };
      }
      throw new Error('The search did not finish');
    } catch (e) {
      e.dollars = dollars;
      if (!(e instanceof Anthropic.NotFoundError) || model === MODELS.at(-1)) throw e;
    }
  }
}

// What is heading towards the sector. The search is told the sector and nothing else about the company.
async function sectorResearch(chosen) {
  const sector = SECTORS.includes(chosen) ? chosen : 'all sectors', store = findings(), key = sector.toLowerCase().replace(/[^a-z]+/g, '-');
  const saved = await store.get(key, { type: 'json' });
  if (saved && Date.now() - saved.at < FRESH) return { items: saved.items, dollars: 0 };
  try {
    const { result, content, dollars } = await ask({
      max_tokens: 16000, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 8, user_location: { type: 'approximate', country: 'GB' } }],
      messages: [{ role: 'user', content: researchPrompt(sector, longDate()) }]
    }, RESEARCH_SCHEMA);
    const items = checkedResearch(result.items, content);
    if (items.length >= 5) { await store.setJSON(key, { at: Date.now(), items }); return { items, dollars }; }
    return { items: saved?.items || items, dollars };
  } catch (e) { // the report is still worth having without this page, or with older findings
    console.error('Sector research failed:', e.message);
    return { items: saved?.items || [], dollars: e.dollars || 0 };
  }
}

// Writes the report. If the documents are too long to read together, the biggest is left out until they fit.
async function write(d, research, documents) {
  const left = [...documents], dropped = [];
  for (;;) {
    try {
      const answer = await ask({ max_tokens: 32000, system: SYSTEM, messages: [{ role: 'user', content: [...left.flatMap(x => x.content), { type: 'text', text: describe(d, research, left) }] }] }, SCHEMA);
      return { ...answer, documents: left, dropped };
    } catch (e) {
      if (!left.length || !(e instanceof Anthropic.BadRequestError || e.status === 413)) throw e;
      const biggest = left.reduce((a, b) => b.size > a.size ? b : a);
      left.splice(left.indexOf(biggest), 1);
      dropped.push(biggest.name);
    }
  }
}

// What the company uploaded, listed with its snapshot so the operator can open each one from the client list.
async function library(id) {
  const store = uploads(), { blobs } = await store.list({ prefix: id + '/' });
  return Promise.all(blobs.map(async ({ key }) => ({ key, ...(await store.getMetadata(key))?.metadata })));
}

export default async (req, context) => {
  const d = await req.json().catch(() => null);
  if (!d || !goodId(d.id) || JSON.stringify(d).length > 30000) return;
  const store = results(), found = goodId(d.id) && await store.getWithMetadata(d.id, { type: 'json' }), before = found?.data;
  if (before?.status !== 'snapshot') return; // no Snapshot yet, or its Insight is already running or finished
  if (!await canStartInsight(d.id)) return; // not built, or not bought yet
  // The time it was asked for replaces the time of the Snapshot, so everything is kept for the full period from here.
  const text = (v, max) => String(v || '').slice(0, max);
  const entry = { saved: { ...before.saved, ready: Array.isArray(d.readiness) ? d.readiness.slice(0, 5) : [] }, contact: { ...before.contact, what: text(d.what, 200), challenge: text(d.challenge, 1000) }, at: new Date().toISOString(), documents: await library(d.id) };
  const { modified } = await store.setJSON(d.id, { ...entry, status: 'working' }, { onlyIfMatch: found.etag });
  if (!modified) return; // asked for twice at the same moment

  // Nothing may be thrown from here: Netlify would run the whole thing again.
  let dollars = 0, written = false;
  try {
    if (await spentToday() >= DOLLARS_PER_DAY || !await underLimit(visitor(context), PER_VISITOR_PER_DAY) || !await underLimit('all', PER_DAY)) throw new Error('Daily limit reached');

    const documents = [], unread = [];
    for (const { key, name, kind } of entry.documents) {
      const data = await uploads().get(key, { type: 'arrayBuffer' }), id = `D${documents.length + 1}`;
      try { documents.push({ id, name, kind, size: data.byteLength, content: toContent(name, `${id}. ${kind}`, new Uint8Array(data)) }); } catch (e) { unread.push(name); }
    }

    const { items: research, dollars: spent } = await sectorResearch(d.about?.Sector);
    dollars += spent;
    const answer = await write(d, research, documents);
    dollars += answer.dollars;
    const report = toReport(answer.result, { company: String(before.saved.org || 'Your business').slice(0, 100), date: longDate(), portal: d.id, research, documents: answer.documents });
    await store.setJSON(d.id, { ...entry, status: 'review', report, unread: [...unread, ...answer.dropped], model: answer.model, dollars });
    written = true;
  } catch (e) {
    dollars += e.dollars || 0;
    console.error('TransformOS Insight failed:', e.message);
    await store.setJSON(d.id, { ...entry, status: 'failed', dollars }).catch(() => {});
  } finally {
    await addSpend(dollars).catch(e => console.error('Could not record the cost:', e.message));
    await alertOperator(new URL(req.url).origin, written ? 'A TransformOS Insight is ready for you to check' : 'A TransformOS Insight could not be written', text(before.saved.org, 100) || 'No name given', written ? '/clients/review.html#' + d.id : '/clients/all.html').catch(e => console.error('Could not send the alert:', e.message));
  }
};
