// Runs once a day and deletes what the site has promised not to keep: snapshots and documents past KEEP_MONTHS,
// documents whose snapshot was never asked for, and old daily counts.
import { uploads, results, usage, notes, keptUntil, deleteSnapshot } from '../lib/snapshot-store.mjs';

const UNUSED = 60 * 60 * 1000; // documents sent an hour ago with no snapshot to go with them

export default async () => {
  const kept = new Set(), now = new Date().toISOString();
  for (const { key } of (await results().list()).blobs) {
    const s = await results().get(key, { type: 'json' }), until = s && keptUntil(s.at, (await notes().get(key, { type: 'json' }))?.stage);
    if (until && until < now) await deleteSnapshot(key);
    else kept.add(key);
  }
  for (const { key } of (await uploads().list()).blobs) {
    const [id, file] = key.split('/');
    if (!kept.has(id) && Date.now() - parseInt(file) > UNUSED) await uploads().delete(key);
  }
  for (const { key } of (await usage().list()).blobs) if (key.slice(0, 10) < now.slice(0, 10)) await usage().delete(key);
};

export const config = { schedule: '@daily' };
