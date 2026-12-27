// Where the snapshot keeps things, in Netlify Blobs. Uploaded files are deleted as soon as they have
// been read. The answers and finished assessment are kept under the visitor's private code,
// so they can come back to them through the client portal.
import { getStore } from '@netlify/blobs';

const open = name => getStore({ name, consistency: 'strong', region: 'eu-central-1' });
export const uploads = () => open('snapshot-uploads');
export const results = () => open('snapshot-results');
export const usage = () => open('snapshot-usage');
export const findings = () => open('sector-research'); // what is heading towards each sector, nothing about any client
export const notes = () => open('client-notes'); // the operator's own notes, never sent to clients

export const goodId = id => /^SNAP(-[A-HJ-NP-Z2-9]{4}){3}$/.test(id || '');
export const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
