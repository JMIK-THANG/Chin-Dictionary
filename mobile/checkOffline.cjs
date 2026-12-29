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
  for (const [input, target] of Object.entries({
    watter: 'water', wtaer: 'water', tohkhamm: 'chair', ihkhunn: 'bed', tidaii: 'water',
  })) {
    const { corrections, items } = await search(local, input);
    assert.equal(corrections[0].english, target, input);
    assert.ok(corrections.length <= 3);
    if (input === 'watter') assert.ok(items.length, 'keep partial matches');
    for (const choice of corrections) {
      assert.ok((await search(local, choice.english)).items.length, choice.english);
    }
  }
  assert.deepEqual((await search(local, 'zzzzzzz')).corrections, []);
  assert.equal((await search(local, 'water')).corrections, undefined);
  const result = await search(local, 'guit', { typing: true });
  assert.ok(result.suggestions.includes('guitarist'));
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const page = await search(local, '', { letter });
    assert.ok(page.items.length, letter);
  }
  const { normalize } = require('../dictionary-backend/search');
  const heads = new Set(db.prepare('SELECT key FROM heads').all().map(h => h.key));
  const covered = new Set();
  const related = new Set();
  function checkWords(row) {
    const word = row.english.replace(/\d+$/, '').toLowerCase();
    let words = row.definition.flatMap(d => d.synonyms || []);
    if (!words.length) words = row.synonyms || [];
    if (words.length) covered.add(word);
    const links = row.definition.flatMap(d => d.relatedWords || []);
    if (links.length) related.add(word);
    for (const target of [...words, ...links]) assert.ok(heads.has(normalize(target)), word + ' -> ' + target);
    for (const child of [...(row.related || []), ...(row.compounds || [])]) checkWords(child);
  }
  for (const card of db.prepare('SELECT body FROM cards').iterate()) checkWords(JSON.parse(card.body));
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') assert.ok([...covered].some(w => w.startsWith(letter)), letter);
  const food = (await search(local, 'food')).items[0];
  assert.ok(food.definition.some(d => d.synonyms?.includes('nourishment')));
  const cup = (await search(local, 'cup')).items[0];
  assert.equal(cup.english, 'cup1');
  assert.deepEqual(cup.definition[0].relatedWords, ['mug', 'teacup', 'glass', 'goblet']);
  assert.deepEqual(cup.definition[1].synonyms, ['trophy']);
  assert.ok(!cup.definition[0].synonyms);
  for (const target of [...cup.definition[0].relatedWords, 'trophy']) {
    assert.ok((await search(local, target)).items.length, target);
  }
  console.log(related.size, 'distinct words with related words');
  console.log(covered.size, 'distinct words with synonyms');
  db.close();
  console.log('Local database, searches, suggestions and all 26 letters passed.');
}
check();
