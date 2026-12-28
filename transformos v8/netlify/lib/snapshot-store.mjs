// Where the Snapshot and Insight keep things, in Netlify Blobs. The answers and finished Insight are kept under the visitor's
// private code, so they can come back to them through the client portal. The documents they uploaded are kept with them
// as a library for the operator, and only netlify/functions/clients.mjs, behind the password, ever returns those.
import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const open = name => getStore({ name, consistency: 'strong', region: 'eu-central-1' });
export const uploads = () => open('snapshot-uploads');
export const results = () => open('snapshot-results');
export const usage = () => open('snapshot-usage');
export const findings = () => open('sector-research'); // what is heading towards each sector, nothing about any client
export const notes = () => open('client-notes'); // the operator's own notes, never sent to clients

// Counts one use against a daily limit. False once the limit has been reached. snapshot-tidy.mjs clears old counts.
export const today = () => new Date().toISOString().slice(0, 10);
export async function underLimit(name, limit) {
  const store = usage(), key = `${today()}/${name}`, used = +(await store.get(key) || 0);
  if (used >= limit) return false;
  await store.set(key, String(used + 1));
  return true;
}
// Stands for a visitor in those counts without keeping their address.
export const visitor = context => createHash('sha256').update(String(context?.ip)).digest('hex').slice(0, 16);

// Tells the operator about a client through a Netlify form, so it is emailed like every other form.
export async function alertOperator(origin, subject, organisation, path) {
  const res = await fetch(origin + '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ 'form-name': 'snapshot-check', subject, organisation, link: origin + path }) });
  if (!res.ok) throw new Error('The form answered ' + res.status);
}

// How long a snapshot and its documents are kept. snapshot-tidy.mjs deletes them after this, unless the client has gone on
// to a paid stage. The same period is promised in snapshot.html, clients/insight.html and the privacy notice, so change those too.
export const KEEP_MONTHS = 12;

// The TransformOS Insight, £250, is still to be built, so nobody can start one. The full report here is its parked outline.
// Once it is ready, set this to true: a company can then start one after the operator moves it to a paid stage in the client list.
const INSIGHT_BUILT = false;
export const SNAPSHOT = 'TransformOS Snapshot';
const INSIGHT = 'TransformOS Insight';
const RENAMED = { 'Business Snapshot': SNAPSHOT, 'Business Insight': INSIGHT, 'Business Diagnostic': INSIGHT }; // names saved before then
export async function noteOf(id) {
  const n = await notes().get(id, { type: 'json' });
  return n && { ...n, stage: RENAMED[n.stage] || n.stage };
}
const NOT_CLIENTS = [SNAPSHOT, 'Not going ahead'];
const isClient = stage => !!stage && !NOT_CLIENTS.includes(stage);
export const canStartInsight = async id => INSIGHT_BUILT && isClient((await noteOf(id))?.stage);
export function keptUntil(at, stage) {
  if (isClient(stage)) return null; // kept for as long as they are a client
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
