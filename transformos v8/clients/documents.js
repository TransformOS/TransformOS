// The documents a company uploaded, listed for the operator in all.html and review.html.
// netlify/functions/clients.mjs checks the password before it sends one.

const size = bytes => !bytes ? '' : bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))}KB` : `${(bytes / 1024 / 1024).toFixed(1)}MB`;
const documentList = docs => `<ul class="library">${docs.map(d => `<li><button type="button" data-document="${esc(d.key)}" data-name="${esc(d.name)}">${esc(d.name)}</button><span>${[d.kind, size(d.size)].filter(Boolean).map(esc).join(', ')}</span></li>`).join('')}</ul>`;

document.addEventListener('click', async e => {
  const button = e.target.closest('[data-document]');
  if (!button) return;
  const { document: key, name } = button.dataset;
  button.disabled = true;
  try {
    const res = await fetch('/api/clients?document=' + encodeURIComponent(key), { cache: 'no-store', headers: { 'x-operator-password': encodeURIComponent(sessionStorage.getItem('tos-clients') || '') } });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'That didn’t open. Please try again.');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await res.blob());
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    button.textContent = name;
  } catch (err) { button.textContent = `${name}: ${err.message}`; }
  button.disabled = false;
});
