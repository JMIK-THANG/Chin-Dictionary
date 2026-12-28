export function lookupKey(row) {
  const parts = (row.definition || []).map(d => d.partOfSpeech).filter(Boolean);
  return row.english + ':' + [...new Set(parts)].sort().join(',');
}
