// The operator's list of every client, for clients/all.html. GET returns the list, or one client
// with its Insight report, or one document the company uploaded; POST corrects a report, approves it for the company
// to see, changes one score on a Snapshot, or adds a report made by hand; PUT saves the operator's stage, next step and notes for one client;
// DELETE removes one snapshot's documents, or everything held about it.
// The password is OPERATOR_PASSWORD in Netlify's environment variables. It is checked here, on the
// server, because this returns every client's contact details.
import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { uploads, results, notes, noteOf, SNAPSHOT, goodId, reply, keptUntil, deleteDocuments, deleteSnapshot } from '../lib/snapshot-store.mjs';
import { scoreCard, changeScore } from '../lib/snapshot-score.mjs';

const MIN_PASSWORD = 12;
const isCompany = id => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id || '');
const hash = text => createHash('sha256').update(text).digest();

async function snapshots() {
  const store = results(), { blobs } = await store.list();
  const all = await Promise.all(blobs.map(async ({ key }) => {
    const s = await store.get(key, { type: 'json' });
    return s && { id: key, type: 'snapshot', name: s.saved?.org, code: key, at: s.at, status: s.status, stage: SNAPSHOT, dollars: s.dollars, saved: s.saved, contact: s.contact, documents: s.documents, card: s.score && scoreCard(s.score, s.changes) };
  }));
  return all.filter(Boolean);
}

// Clients already in the eight-stage workspace.
async function companies() {
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
  const [list, stages] = await Promise.all([
    db.from('companies').select('id, company_name, sector, portal_code, portal_live, created_at'),
    db.from('transformation_stages').select('company_id').eq('status', 'complete')
  ]);
  if (list.error || stages.error) throw new Error((list.error || stages.error).message);
  const done = {};
  stages.data.forEach(s => { done[s.company_id] = (done[s.company_id] || 0) + 1; });
  return list.data.filter(c => c.company_name).map(c => ({ id: c.id, type: 'workspace', name: c.company_name, sector: c.sector, code: c.portal_live ? c.portal_code : null, at: c.created_at, done: done[c.id] || 0 }));
}

// Changes text and figures that are already in the report. Anything else asked for is ignored.
const FIXED = ['src', 'summarySrc', 'id', 'url', 'basis', 'portal'];
function correct(report, edits) {
  for (const [path, value] of Object.entries(edits && typeof edits === 'object' ? edits : {}).slice(0, 400)) {
    const keys = path.split('.'), last = keys.pop();
    if ([...keys, last].some(k => FIXED.includes(k))) continue;
    const place = keys.reduce((o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : null, report);
    if (!place || typeof place !== 'object' || !Object.hasOwn(place, last) || typeof place[last] !== typeof value) continue;
    if (typeof value === 'string') place[last] = value.slice(0, 2000);
    else if (Number.isFinite(value)) place[last] = ['figures', 'panels'].includes(keys[0]) ? value : Math.round(Math.max(0, Math.min(5, value)));
  }
}

// Gives a report made by hand, from report/build.cjs, its own page in the client portal. It waits for approval like
// the others. Adding it again replaces it, but it can never replace a report made from a company's own answers.
async function add(store, report) {
  if (!goodId(report.portal) || report.basis !== 'published' || typeof report.company !== 'string' || JSON.stringify(report).length > 200000) return reply(400, { error: 'That isn’t a report file. Choose the snapshot.json made with the report.' });
  const before = await store.get(report.portal, { type: 'json' });
  if (before && before.report?.basis !== 'published') return reply(409, { error: 'That code already belongs to another client.' });
  await store.setJSON(report.portal, { saved: { org: report.company.slice(0, 100) }, at: before?.at || new Date().toISOString(), status: 'review', report });
  return reply(200, { id: report.portal });
}

// Sends one uploaded document to the operator, always as a download, so nothing a stranger uploaded can run on this site.
async function download(key) {
  const [id, file] = key.split('/'), found = goodId(id) && file && await uploads().getWithMetadata(key, { type: 'arrayBuffer' });
  if (!found) return reply(404, { error: 'That document has been deleted.' });
  return new Response(found.data, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' } });
}

export default async req => {
  const password = process.env.OPERATOR_PASSWORD || '';
  if (password.length < MIN_PASSWORD) return reply(503, { error: 'This page isn’t switched on yet. Its password still has to be set in Netlify.' });
  const given = decodeURIComponent(req.headers.get('x-operator-password') || '');
  if (!timingSafeEqual(hash(given), hash(password))) return reply(401, { error: 'That password isn’t right.' });

  const asked = new URL(req.url).searchParams, one = asked.get('id');
  if (req.method === 'GET' && asked.has('document')) return download(asked.get('document'));
  if (req.method === 'GET' && one) {
    const s = goodId(one) && await results().get(one, { type: 'json' });
    if (!s?.report && !s?.score) return reply(404, { error: 'There is nothing to check with that code.' });
    return reply(200, { status: s.status, at: s.at, name: s.saved?.org || 'No name given', scores: s.score, changes: s.changes, card: s.score && scoreCard(s.score, s.changes), saved: s.saved, contact: s.contact, report: s.report, unread: s.unread, documents: s.documents });
  }

  if (req.method === 'POST') {
    const d = await req.json().catch(() => null), store = results(), s = goodId(d?.id) && await store.get(d.id, { type: 'json' });
    if (d?.add) return add(store, d.add);
    if (!s?.report && !s?.score) return reply(404, { error: 'There is nothing to check with that code.' });
    if (d.score) {
      const { changes, error } = s.score ? changeScore(s.score, s.changes, d.score) : { error: 'This one has no scores to change.' };
      if (error) return reply(400, { error });
      s.changes = changes;
    }
    if (s.report) correct(s.report, d.edits);
    if (d.release === true && s.status === 'scoring') { s.status = 'snapshot'; s.checked = new Date().toISOString(); }
    if (d.release === true && s.status === 'review') { s.status = 'done'; s.approved = new Date().toISOString(); }
    await store.setJSON(d.id, s);
    return reply(200, { status: s.status, ...(s.score && { changes: s.changes, card: scoreCard(s.score, s.changes) }) });
  }

  if (req.method === 'GET') {
    const missing = [];
    const [a, b] = await Promise.all([
      snapshots(),
      companies().catch(e => { console.error('Could not list workspaces:', e.message); missing.push('eight-stage workspaces'); return []; })
    ]);
    const clients = await Promise.all([...a, ...b].map(async c => ({ ...c, record: await noteOf(c.id) })));
    clients.forEach(c => { if (c.type === 'snapshot') c.keptUntil = keptUntil(c.at, c.record?.stage); });
    return reply(200, { clients, missing });
  }

  if (req.method === 'PUT') {
    const d = await req.json().catch(() => null);
    if (!d || !(goodId(d.id) || isCompany(d.id))) return reply(400, { error: 'Unknown client' });
    const text = (v, max) => String(v || '').slice(0, max);
    await notes().setJSON(d.id, { stage: text(d.stage, 60), next: text(d.next, 300), notes: text(d.notes, 10000), at: new Date().toISOString() });
    return reply(200, { ok: true });
  }
  if (req.method === 'DELETE') {
    const store = results(), s = goodId(one) && await store.get(one, { type: 'json' });
    if (!s) return reply(404, { error: 'That client has already been deleted.' });
    if (s.status === 'working' && Date.now() - new Date(s.at) < 20 * 60 * 1000) return reply(409, { error: 'Its report is still being written. Try again in a few minutes.' });
    if (asked.get('what') === 'everything') await deleteSnapshot(one);
    else if (asked.get('what') === 'documents') { await deleteDocuments(one); await store.setJSON(one, { ...s, documents: [] }); }
    else return reply(400, { error: 'Choose what to delete' });
    return reply(200, { ok: true });
  }
  return reply(405, { error: 'Method not allowed' });
};

export const config = { path: '/api/clients', rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
