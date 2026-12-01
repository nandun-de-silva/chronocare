// "LOGIN_FAILED" -> "Login failed" (CC-57).
export function actionLabel(action) {
  const text = action.replace(/[_:]+/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// What the Record column shows. A patient search has no record of its own: it stores the
// number of matches ("results=20"), never the typed words (CC-112, SEC-LOG-03).
export function recordText({ action, recordType, recordId }) {
  const matches = action === 'PATIENT_SEARCH' && /^results=(\d+)$/.exec(recordId || '');
  if (matches) {
    const count = Number(matches[1]);
    return `Patient search (${count} ${count === 1 ? 'match' : 'matches'})`;
  }
  return recordId ? `${recordType} #${recordId}` : recordType || '–';
}
