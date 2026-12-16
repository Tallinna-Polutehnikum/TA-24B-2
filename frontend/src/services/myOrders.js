const KEY = 'bradarOrderCodes';
const EMAIL_KEY = 'bradarLastEmail';

export function getSavedCodes() {
  try {
    const codes = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(codes) ? codes.filter(code => /^[a-f0-9]{24}$/.test(code)) : [];
  } catch {
    return [];
  }
}

export function saveCode(code) {
  const codes = getSavedCodes().filter(saved => saved !== code);
  codes.unshift(code);
  try { localStorage.setItem(KEY, JSON.stringify(codes.slice(0, 50))); } catch { /* storage blocked */ }
}

export function removeSavedCodes(codesToRemove) {
  const removed = new Set(codesToRemove);
  try { localStorage.setItem(KEY, JSON.stringify(getSavedCodes().filter(code => !removed.has(code)))); } catch { /* storage blocked */ }
}

export function getLastEmail() {
  try { return localStorage.getItem(EMAIL_KEY) || ''; } catch { return ''; }
}

export function saveLastEmail(email) {
  try { localStorage.setItem(EMAIL_KEY, email); } catch { /* storage blocked */ }
}
