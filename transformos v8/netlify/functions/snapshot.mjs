// Free Business Snapshot. POST takes one uploaded file at a time; GET gives back
// a saved snapshot, and its assessment once that is ready, to anyone who has its private code.
// Contact details are left out: only netlify/functions/clients.mjs returns those.
import { uploads, results, goodId, reply } from '../lib/snapshot-store.mjs';
import { ALLOWED, extension } from '../lib/read-office.mjs';

const MAX_BYTES = 4 * 1024 * 1024; // one file. Netlify refuses requests over about 6MB
const MAX_FILES = 8;

export default async req => {
  const url = new URL(req.url), id = url.searchParams.get('id');
  if (!goodId(id)) return reply(400, { error: 'Unknown snapshot' });

  if (req.method === 'GET') {
    const saved = await results().get(id, { type: 'json' });
    return reply(200, saved ? { status: saved.status, saved: saved.saved, result: saved.result, unread: saved.unread } : { status: 'waiting' });
  }
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed' });

  const name = (url.searchParams.get('name') || '').slice(0, 120), kind = (url.searchParams.get('kind') || 'Document').slice(0, 60);
  if (!ALLOWED.includes(extension(name))) return reply(415, { error: 'File type not accepted' });
  const bytes = await req.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) return reply(413, { error: 'Each file must be under 4MB' });

  const store = uploads(), { blobs } = await store.list({ prefix: id + '/' });
  if (blobs.length >= MAX_FILES) return reply(429, { error: 'Too many files' });
  await store.set(`${id}/${Date.now()}-${blobs.length}`, bytes, { metadata: { name, kind } });
  return reply(200, { ok: true });
};

export const config = { path: '/api/snapshot', rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
