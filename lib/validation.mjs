export function validateEntry(key, value) {
  if (typeof key !== 'string' || key.length > 60) return false;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const allowed = (keys) => Object.keys(value).every(k => keys.includes(k));
  const short = (s, n) => typeof s === 'string' && s.length <= n;
  const flags = (a, n) => Array.isArray(a) && a.length <= n && a.every(v => typeof v === 'boolean');
  if (/^note:(0[1-9]|[12][0-9]|3[0-2])$/.test(key)) return allowed(['text']) && short(value.text, 20000);
  if (/^lesson:(0[1-9]|[12][0-9]|3[0-2])$/.test(key)) {
    return allowed(['read','checks','answer','mastered','evidence']) && typeof value.read === 'boolean' && typeof value.mastered === 'boolean' && flags(value.checks,3) && Number.isInteger(value.answer) && value.answer >= -1 && value.answer <= 2 && short(value.evidence,3000);
  }
  if (/^interview:(0[1-9]|[12][0-9]|3[0-2])$/.test(key)) return allowed(['rating','answer']) && Number.isInteger(value.rating) && value.rating >= 0 && value.rating <= 3 && short(value.answer,10000);
  if (/^project:(knowledge|ticket|release)$/.test(key)) return allowed(['checks']) && flags(value.checks,6);
  if (key === 'profile') return allowed(['goal','lastLesson']) && ['full','practice','job'].includes(value.goal) && /^(0[1-9]|[12][0-9]|3[0-2])$/.test(value.lastLesson);
  return false;
}

export function validateMutation(body) {
  return body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).every(k=>['key','value','baseRevision','mutationId'].includes(k)) && validateEntry(body.key,body.value) && Number.isSafeInteger(body.baseRevision) && body.baseRevision>=0 && typeof body.mutationId==='string' && /^[a-zA-Z0-9-]{16,80}$/.test(body.mutationId);
}

export function validateBackup(body) {
  return body && body.schema === 'agent-fieldguide/1' && body.entries && typeof body.entries === 'object' && !Array.isArray(body.entries) && Object.keys(body.entries).length <= 150 && Object.entries(body.entries).every(([k,v])=>validateEntry(k,v));
}
