export const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
export function loadState(storage) {
  try {
    storage ??= localStorage;
    const value = JSON.parse(storage.getItem('de-atlas-state') || '{}');
    return { read: new Set(Array.isArray(value.read) ? value.read.filter(id => typeof id === 'string') : []), last: typeof value.last === 'string' ? value.last : '', theme: value.theme === 'light' ? 'light' : 'dark' };
  } catch { return { read: new Set(), last: '', theme: 'dark' }; }
}
export function persist(state) {
  try { localStorage.setItem('de-atlas-state', JSON.stringify({ read: [...state.read], last: state.last, theme: state.theme })); return true; }
  catch { return false; }
}
export function resolveLocal(documentId, href) {
  try {
    const url = new URL(href, `https://de-atlas.invalid/${documentId}`);
    if (url.origin !== 'https://de-atlas.invalid') return null;
    return { path: decodeURIComponent(url.pathname.slice(1)), fragment: decodeURIComponent(url.hash.slice(1)) };
  } catch { return null; }
}
export function findDocuments(documents, query) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return documents.map(doc => {
    const title = normalize(doc.title), body = normalize(doc.content);
    const matches = words.every(word => title.includes(word) || body.includes(word));
    return { doc, score: words.reduce((sum, word) => sum + (title.includes(word) ? 5 : 0), 0), matches };
  }).filter(item => item.matches).sort((a,b) => b.score - a.score).map(item => item.doc);
}
export function toast(message) {
  document.querySelector('.toast')?.remove();
  const element = document.createElement('div'); element.className = 'toast'; element.setAttribute('role','status'); element.textContent = message;
  document.body.append(element); setTimeout(() => element.remove(), 4000);
}
