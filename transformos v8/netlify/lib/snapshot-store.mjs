// Where the snapshot keeps things, in Netlify Blobs. The answers and finished report are kept under the visitor's
// private code, so they can come back to them through the client portal. The documents they uploaded are kept with them
// as a library for the operator, and only netlify/functions/clients.mjs, behind the password, ever returns those.
import { getStore } from '@netlify/blobs';

const open = name => getStore({ name, consistency: 'strong', region: 'eu-central-1' });
export const uploads = () => open('snapshot-uploads');
export const results = () => open('snapshot-results');
export const usage = () => open('snapshot-usage');
export const findings = () => open('sector-research'); // what is heading towards each sector, nothing about any client
export const notes = () => open('client-notes'); // the operator's own notes, never sent to clients

// How long a snapshot and its documents are kept. snapshot-tidy.mjs deletes them after this, unless the client has gone on
// to a paid stage. The same period is promised in snapshot.html (twice) and the privacy notice, so change those too.
export const KEEP_MONTHS = 12;
const NOT_CLIENTS = ['Business Snapshot', 'Not going ahead'];
export function keptUntil(at, stage) {
  if (stage && !NOT_CLIENTS.includes(stage)) return null; // kept for as long as they are a client
  const date = new Date(at);
  date.setUTCMonth(date.getUTCMonth() + KEEP_MONTHS);
  return date.toISOString();
}

export async function deleteDocuments(id) {
  const store = uploads(), { blobs } = await store.list({ prefix: id + '/' });
  await Promise.all(blobs.map(b => store.delete(b.key)));
}
// Deletes everything held about one snapshot. The record goes last, so a failure part way can be tried again.
export async function deleteSnapshot(id) {
  await deleteDocuments(id);
  await notes().delete(id);
  await results().delete(id);
}

export const goodId = id => /^SNAP(-[A-HJ-NP-Z2-9]{4}){3}$/.test(id || '');
export const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
