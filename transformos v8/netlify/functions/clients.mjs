// The operator's list of every client, for clients/all.html. GET returns the list; PUT saves the
// operator's stage, next step and notes for one client.
// The password is OPERATOR_PASSWORD in Netlify's environment variables. It is checked here, on the
// server, because this returns every client's contact details.
import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { results, notes, goodId, reply } from '../lib/snapshot-store.mjs';

const MIN_PASSWORD = 12;
const isCompany = id => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id || '');
const hash = text => createHash('sha256').update(text).digest();

async function snapshots() {
  const store = results(), { blobs } = await store.list();
  const all = await Promise.all(blobs.map(async ({ key }) => {
    const s = await store.get(key, { type: 'json' });
    return s && { id: key, type: 'snapshot', name: s.saved?.org, code: key, at: s.at, status: s.status, dollars: s.dollars, saved: s.saved, contact: s.contact };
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

export default async req => {
  const password = process.env.OPERATOR_PASSWORD || '';
  if (password.length < MIN_PASSWORD) return reply(503, { error: 'This page isn’t switched on yet. Its password still has to be set in Netlify.' });
  const given = decodeURIComponent(req.headers.get('x-operator-password') || '');
  if (!timingSafeEqual(hash(given), hash(password))) return reply(401, { error: 'That password isn’t right.' });

  if (req.method === 'GET') {
    const store = notes(), missing = [];
    const [a, b] = await Promise.all([
      snapshots(),
      companies().catch(e => { console.error('Could not list workspaces:', e.message); missing.push('eight-stage workspaces'); return []; })
    ]);
    const clients = await Promise.all([...a, ...b].map(async c => ({ ...c, record: await store.get(c.id, { type: 'json' }) })));
    return reply(200, { clients, missing });
  }

  if (req.method === 'PUT') {
    const d = await req.json().catch(() => null);
    if (!d || !(goodId(d.id) || isCompany(d.id))) return reply(400, { error: 'Unknown client' });
    const text = (v, max) => String(v || '').slice(0, max);
    await notes().setJSON(d.id, { stage: text(d.stage, 60), next: text(d.next, 300), notes: text(d.notes, 10000), at: new Date().toISOString() });
    return reply(200, { ok: true });
  }
  return reply(405, { error: 'Method not allowed' });
};

export const config = { path: '/api/clients', rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
