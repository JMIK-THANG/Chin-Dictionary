// Shared by the search server and the offline dictionary builder.
function vocabulary(index, normalize) {
  const words = new Map();
  function add(text, language, english, meaning) {
    const key = normalize(text);
    if (!/^[a-z]{2,24}$/.test(key)) return;
    const id = language + ':' + key;
    if (!words.has(id)) words.set(id, { key, language, text, english, meaning });
  }
  for (const { row } of index) {
    const english = row.english.replace(/([a-z])[1-5]$/i, '$1');
    const defs = row.definition.filter(d => d.falamMeaning);
    if (!defs.length) continue;
    add(english, 'en', english, defs[0].falamMeaning);
    for (const d of defs) {
      for (const part of d.falamMeaning.split(/[,;]/)) {
        const text = part.trim().replace(/[.!?]+$/, '').replace(/\s*\([^()]*\)$/, '').trim();
        if (/^[\p{L}\p{M}’'-]+(?:[ -][\p{L}\p{M}’'-]+)?$/u.test(text)) {
          add(text, 'fa', english, english);
        }
      }
    }
  }
  // Prefer everyday translations when several entries share a short meaning.
  for (const [text, english] of [['tohkham', 'chair'], ['tidai', 'water']]) {
    if (words.has('en:' + english)) {
      words.set('fa:' + text, { key: text, language: 'fa', text, english, meaning: english });
    }
  }
  return words.values();
}

// Try a missing, extra, changed or swapped letter. Prefer a repeated letter
// and edits that keep the beginning of the word intact.
function variants(q) {
  const scores = new Map();
  if (!/^[a-z]{3,24}$/.test(q)) return scores;
  function tryKey(key, score) {
    if (key !== q && score < (scores.get(key) ?? Infinity)) scores.set(key, score);
  }
  for (let i = 0; i <= q.length; i++) {
    const left = q.slice(0, i);
    const right = q.slice(i);
    const cost = i === 0 ? 6 : i === 1 ? 3 : 2;
    if (right) tryKey(left + right.slice(1), q[i] === q[i + 1] ? 0 : cost);
    if (right.length > 1) tryKey(left + right[1] + right[0] + right.slice(2), 1);
    for (const c of 'abcdefghijklmnopqrstuvwxyz') {
      tryKey(left + c + right, cost);
      if (right) tryKey(left + c + right.slice(1), cost);
    }
  }
  return scores;
}

function closest(scores, matches) {
  const seen = new Set();
  const result = [];
  matches.sort((a,b) => scores.get(a.key) - scores.get(b.key)
    || a.language.localeCompare(b.language) || a.key.localeCompare(b.key));
  for (const {key, text, english, meaning} of matches) {
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ text, english, meaning });
    if (result.length === 3) break;
  }
  return result;
}

module.exports = { vocabulary, variants, closest };
