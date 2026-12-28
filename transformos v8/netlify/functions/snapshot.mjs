// The TransformOS Snapshot and Insight. POST with JSON saves a new Snapshot's details, figures and answers. POST with a
// file takes one document for a TransformOS Insight. GET gives back what was saved to anyone who has its private code.
// The Snapshot is worked out from that in the browser (report/snapshot.js). The Insight's report is held back until the
// operator approves it. Contact details are left out: only netlify/functions/clients.mjs returns those.
//
// open: whether this company can start its Insight yet. See INSIGHT_BUILT in snapshot-store.mjs.
// A record's status: snapshot (no Insight asked for), working, review (waiting for the operator), done, or failed.
import { uploads, results, goodId, reply, underLimit, visitor, alertOperator, canStartInsight } from '../lib/snapshot-store.mjs';
import { ALLOWED, extension } from '../lib/read-office.mjs';

const MAX_BYTES = 4 * 1024 * 1024; // one file. Netlify refuses requests over about 6MB
const MAX_FILES = 8;
const PER_VISITOR_PER_DAY = 10;

async function save(req, context) {
  const text = await req.text();
  let d = null;
  try { d = JSON.parse(text); } catch (e) {} // answered below
  const answers = Object.values(d?.saved?.ans || {});
  if (text.length > 6000 || !goodId(d?.id) || typeof d.saved?.org !== 'string' || answers.length !== 15 || !answers.every(v => [1, 2, 3, 4, 5].includes(v))) return reply(400, { error: 'Some answers are missing. Please go back and check them.' });
  if (!await underLimit('snapshot-' + visitor(context), PER_VISITOR_PER_DAY)) return reply(429, { error: 'You have had several Snapshots today. Please try again tomorrow.' });
  const { modified } = await results().setJSON(d.id, { saved: d.saved, contact: d.contact, at: new Date().toISOString(), status: 'snapshot' }, { onlyIfNew: true });
  if (!modified) return reply(409, { error: 'That Snapshot has already been sent.' });
  await alertOperator(new URL(req.url).origin, 'A company has just had its TransformOS Snapshot', d.saved.org.slice(0, 100), '/clients/all.html').catch(e => console.error('Could not send the alert:', e.message));
  return reply(200, { ok: true });
}

export default async (req, context) => {
  if (req.method === 'POST' && req.headers.get('content-type')?.startsWith('application/json')) return save(req, context);
  const url = new URL(req.url), id = url.searchParams.get('id');
  if (!goodId(id)) return reply(400, { error: 'Unknown snapshot' });

  if (req.method === 'GET') {
    const saved = await results().get(id, { type: 'json' });
    if (!saved) return reply(200, { status: 'waiting' });
    return reply(200, { status: saved.status, at: saved.at, saved: saved.saved, open: saved.status === 'snapshot' && await canStartInsight(id), ...(saved.status === 'done' && { report: saved.report, unread: saved.unread }) });
  }
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed' });

  const name = (url.searchParams.get('name') || '').slice(0, 120), kind = (url.searchParams.get('kind') || 'Document').slice(0, 60);
  if (!ALLOWED.includes(extension(name))) return reply(415, { error: 'File type not accepted' });
  const bytes = await req.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) return reply(413, { error: 'Each file must be under 4MB' });

  if ((await results().get(id, { type: 'json' }))?.status !== 'snapshot') return reply(409, { error: 'Your Insight has already been asked for' });
  if (!await canStartInsight(id)) return reply(403, { error: 'Your Insight isn’t open yet' });
  const store = uploads(), { blobs } = await store.list({ prefix: id + '/' });
  if (blobs.length >= MAX_FILES) return reply(429, { error: 'Too many files' });
  await store.set(`${id}/${Date.now()}-${blobs.length}`, bytes, { metadata: { name, kind, size: bytes.byteLength } });
  return reply(200, { ok: true });
};

export const config = { path: '/api/snapshot', rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
