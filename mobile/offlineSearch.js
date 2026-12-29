const { variants, closest } = require('./spelling');
function spelling(text) {
  return text.normalize('NFC').toLowerCase().trim()
    .replace(/[‘’ʼ＇]/g, "'").replace(/[‐‑‒–—−]/g, '-').replace(/\s+/g, ' ');
}

function normalize(text) {
  return spelling(text).normalize('NFD').replace(/[\p{M}'\s\u00ad\u200b]/gu, '')
    .replace(/([\p{L}\p{N}])-(?=[\p{L}\p{N}])/gu, '$1').slice(0, 150);
}

async function search(db, word, { typing = false, home = false, page = 1, letter = '' } = {}) {
  let q = normalize(word);
  if (typing) {
    if (!q) return { suggestions: [] };
    const rows = await db.getAllAsync(
      'SELECT word FROM heads WHERE key >= ? AND key < ? ORDER BY key LIMIT 36',
      q, q + '\uffff'
    );
    return { suggestions: [...new Set(rows.map(r => r.word))].slice(0, 12) };
  }
  if (!home && q === 'songtingtang') q = 'tingtang';
  let hits = [];
  let partial = false;
  if (!q && !word.trim()) {
    hits = await db.getAllAsync('SELECT id AS card FROM cards WHERE letter = ? ORDER BY id', letter);
  } else if (q) {
    hits = await db.getAllAsync('SELECT word, card FROM heads WHERE key = ?', q);
    const typed = spelling(word);
    const exact = hits.filter(r => spelling(r.word) === typed || spelling(r.word).replace(/\d+$/, '') === typed);
    if (exact.length) hits = exact;
    if (!hits.length) ({ hits, partial } = await translations(db, q, home));
  }
  const ids = [...new Set(hits.map(r => r.card))];
  let corrections;
  if (q && !home && (!ids.length || (page === 1 && partial && q.length >= 5))) {
    const scores = variants(q);
    const keys = [...scores.keys()];
    const matches = [];
    // Stay below the SQLite parameter limit.
    for (let i = 0; i < keys.length; i += 500) {
      const batch = keys.slice(i, i + 500);
      const sql = 'SELECT * FROM spellings WHERE key IN (' + batch.map(() => '?').join(',') + ')';
      matches.push(...await db.getAllAsync(sql, ...batch));
    }
    corrections = closest(scores, matches);
  }
  const selected = ids.slice((page - 1) * 12, page * 12);
  const items = [];
  for (const id of selected) {
    const row = await db.getFirstAsync('SELECT body FROM cards WHERE id = ?', id);
    items.push(JSON.parse(row.body));
  }
  return { items, corrections, pages: Math.ceil(ids.length / 12) };
}

// Lower scores come first. Keep the original PDF order for ties.
async function translations(db, q, englishOnly) {
  const rows = await db.getAllAsync(
    'SELECT card, kind, value, position FROM terms WHERE instr(value, ?) > 0', q
  );
  const found = [];
  for (const row of rows) {
    const { kind, value } = row;
    const exact = value === q;
    const prefix = value.startsWith(q);
    let rank;
    if (kind === 'english') rank = exact ? 0 : prefix ? 2 : 5;
    else if (englishOnly) continue;
    else if (kind === 'falam') rank = exact ? 1 : prefix ? 3 : 4;
    else if (kind === 'manual') rank = 6;
    else if (exact) rank = kind === 'meaning' ? 1.5 : 1;
    else continue;
    found.push({ card: row.card, position: row.position, rank });
  }
  found.sort((a,b) => a.rank - b.rank || a.position - b.position);
  const best = found[0]?.rank;
  let hits;
  if (best < 2) hits = found.filter(r => r.rank <= Math.max(1, best));
  else {
    const prefixes = await db.getAllAsync(
      'SELECT card FROM heads WHERE key >= ? AND key < ? ORDER BY rowid', q, q + '\uffff'
    );
    hits = prefixes.length ? prefixes : found.filter(r => r.rank <= (best <= 3 ? 3 : 7));
  }
  if (!englishOnly && (q === 'tokham' || q === 'tohkham')) {
    hits.unshift(...await db.getAllAsync('SELECT card FROM heads WHERE key = ?', 'chair'));
  }
  return { hits, partial: best >= 3 && q !== 'tokham' && q !== 'tohkham' };
}

module.exports = { search };
