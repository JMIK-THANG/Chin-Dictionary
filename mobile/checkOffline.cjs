const { DatabaseSync } = require('node:sqlite');
const assert = require('node:assert/strict');
const { search } = require('./offlineSearch');

async function check() {
  const db = new DatabaseSync('assets/dictionary.db', { readOnly: true });
  const local = {
    getAllAsync: (sql, ...args) => db.prepare(sql).all(...args),
    getFirstAsync: (sql, ...args) => db.prepare(sql).get(...args),
  };
  assert.equal(db.prepare('PRAGMA quick_check').get().quick_check, 'ok');
  const tests = {
    'ih khun': 'bed1', tohkham: 'chair', 'song tingtang': 'guitar',
    'TI DAI': 'water1', 'vai nim': 'maize', structural: 'structure',
    ricepaper: 'rice-paper',
  };
  for (const [input, expected] of Object.entries(tests)) {
    const result = await search(local, input);
    assert.equal(result.items[0].english, expected, input);
  }
  const result = await search(local, 'guit', { typing: true });
  assert.ok(result.suggestions.includes('guitarist'));
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const page = await search(local, '', { letter });
    assert.ok(page.items.length, letter);
  }
  db.close();
  console.log('Local database, searches, suggestions and all 26 letters passed.');
}
check();
