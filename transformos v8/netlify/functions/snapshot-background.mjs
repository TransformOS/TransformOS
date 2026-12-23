// Free Business Snapshot: reads the answers and any documents, and writes the assessment.
// Runs in the background (Netlify allows 15 minutes), and the page asks snapshot.mjs for the result.
import Anthropic from '@anthropic-ai/sdk';
import { createHash } from 'node:crypto';
import { uploads, results, usage, goodId } from '../lib/snapshot-store.mjs';
import { SYSTEM, SCHEMA, describe } from '../lib/snapshot-ai.mjs';
import { toContent } from '../lib/read-office.mjs';

// The page is public and each assessment costs money, so these limits cap the bill.
const PER_DAY = 100;
const PER_VISITOR_PER_DAY = 5;

const MODELS = ['claude-opus-5-6', 'claude-opus-5']; // the second is used only if the first isn't available
const STALE = 60 * 60 * 1000; // an upload whose snapshot never ran is deleted after an hour

async function underLimit(name, limit) {
  const store = usage(), key = `${new Date().toISOString().slice(0, 10)}/${name}`;
  const used = +(await store.get(key) || 0);
  if (used >= limit) return false;
  await store.set(key, String(used + 1));
  return true;
}

async function ask(content) {
  const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, ...(process.env.ANTHROPIC_BASE_URL ? { baseURL: process.env.ANTHROPIC_BASE_URL } : {}) });
  for (const model of MODELS) {
    try {
      const msg = await claude.messages.create({
        model, max_tokens: 12000, system: SYSTEM,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
        messages: [{ role: 'user', content }]
      });
      if (msg.stop_reason !== 'end_turn') throw new Error('Stopped early: ' + msg.stop_reason);
      return { model, result: JSON.parse(msg.content.filter(b => b.type === 'text').map(b => b.text).join('')) };
    } catch (e) {
      if (!(e instanceof Anthropic.NotFoundError) || model === MODELS.at(-1)) throw e;
    }
  }
}

async function clearUploads(id) {
  const store = uploads(), { blobs } = await store.list();
  const old = key => Date.now() - parseInt(key.split('/')[1]) > STALE;
  await Promise.all(blobs.filter(b => b.key.startsWith(id + '/') || old(b.key)).map(b => store.delete(b.key)));
}

export default async (req, context) => {
  const d = await req.json().catch(() => null);
  if (!d || !goodId(d.id) || JSON.stringify(d).length > 30000) return;
  const store = results(), entry = { saved: d.saved, contact: d.contact, at: new Date().toISOString() };
  const { modified } = await store.setJSON(d.id, { ...entry, status: 'working' }, { onlyIfNew: true });
  if (!modified) return; // already running or finished

  // Nothing may be thrown from here: Netlify would run the whole thing again.
  try {
    const visitor = createHash('sha256').update(String(context?.ip)).digest('hex').slice(0, 16);
    if (!await underLimit(visitor, PER_VISITOR_PER_DAY) || !await underLimit('all', PER_DAY)) throw new Error('Daily limit reached');

    const files = uploads(), { blobs } = await files.list({ prefix: d.id + '/' });
    const documents = [], unread = [];
    for (const { key } of blobs) {
      const { data, metadata } = await files.getWithMetadata(key, { type: 'arrayBuffer' });
      try { documents.push(...toContent(metadata.name, metadata.kind, new Uint8Array(data))); } catch (e) { unread.push(metadata.name); }
    }
    const note = documents.length ? 'Their documents are above.' : 'They supplied no documents.';
    const { model, result } = await ask([...documents, { type: 'text', text: `${describe(d)}\n\n${note}` }]);
    await store.setJSON(d.id, { ...entry, status: 'done', result, unread, model });
  } catch (e) {
    console.error('Snapshot assessment failed:', e.message);
    await store.setJSON(d.id, { ...entry, status: 'failed' }).catch(() => {});
  } finally {
    await clearUploads(d.id).catch(e => console.error('Could not clear uploads:', e.message));
  }
};
