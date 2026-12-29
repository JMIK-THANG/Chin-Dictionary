const { vocabulary } = require('./spelling');
const { lookupKey } = require('../client/src/data/lookupKey.mjs');
const { entries, synonyms: automatic, related: relatedWords } = require('../client/src/data/wordnet.json');
// Run with Node 24 from mobile after updating the private A-Z data.
const { DatabaseSync } = require('node:sqlite');
const { buildIndex, normalize } = require('../dictionary-backend/search');
const synonyms = require('../client/src/data/synonyms.json');
const rows = require('../scripts/output/AZ_pdf_checked_v2.json');
const { index, groups, compounds, nested, heads } = buildIndex(rows);
const db = new DatabaseSync('assets/dictionary.db');
db.exec(`
  BEGIN;
  DROP TABLE IF EXISTS spellings;
  CREATE TABLE spellings(key TEXT, language TEXT, text TEXT, english TEXT, meaning TEXT, PRIMARY KEY(key, language)) WITHOUT ROWID;
  DROP TABLE IF EXISTS cards;
  DROP TABLE IF EXISTS heads;
  DROP TABLE IF EXISTS terms;
  CREATE TABLE cards(id INTEGER PRIMARY KEY, letter TEXT, body TEXT);
  CREATE TABLE heads(key TEXT, word TEXT, card INTEGER);
  CREATE TABLE terms(value TEXT, kind TEXT, card INTEGER, position INTEGER);
`);
const writeSpelling = db.prepare('INSERT INTO spellings VALUES(?,?,?,?,?)');
for (const item of vocabulary(index, normalize)) {
  writeSpelling.run(item.key, item.language, item.text, item.english, item.meaning);
}
const writeCard = db.prepare('INSERT INTO cards VALUES(?,?,?)');
const writeHead = db.prepare('INSERT INTO heads VALUES(?,?,?)');
const writeTerm = db.prepare('INSERT INTO terms VALUES(?,?,?,?)');
const ids = new Map();
function entry(row) {
  const { english, phonetic, definition = [], related } = row;
  return {
    english, phonetic,
    definition: definition.map(d => ({
      ...d,
      synonyms: synonyms[english + ':' + d.sourceKey] || d.synonyms || automatic[english + ':' + d.sourceKey],
      relatedWords: relatedWords[english + ':' + d.sourceKey],
    })),
    related: related?.map(entry),
    text: row.text, noPhonetic: row.noPhonetic, pdfBlocks: row.pdfBlocks,
    phrases: row.phrases, entryExamples: row.entryExamples,
    references: row.references, synonyms: row.synonyms?.length ? row.synonyms : entries[lookupKey(row)],
  };
}
for (const [position, item] of index.entries()) {
  const { row, keys, falam, qualified, meanings, all } = item;
  const card = groups.get(row) || row;
  if (!ids.has(card)) {
    const id = ids.size + 1;
    ids.set(card, id);
    const body = { ...entry(card), _id: id, compounds: compounds.get(card)?.map(entry) };
    writeCard.run(id, nested.has(card) ? null : card.letter, JSON.stringify(body));
  }
  function add(kind, values) {
    for (const value of new Set(values)) {
      if (value) writeTerm.run(value, kind, ids.get(card), position);
    }
  }
  add('english', keys);
  add('falam', falam);
  add('exact', [...qualified, ...falam.map(s => s.replace(/[.,;!?]$/, ''))]);
  add('meaning', meanings);
  add('manual', [all]);
}
for (const [key, matches] of heads) {
  for (const row of matches) writeHead.run(key, row.english, ids.get(groups.get(row) || row));
}
db.exec('CREATE INDEX byWord ON heads(key); CREATE INDEX byLetter ON cards(letter); COMMIT;');
db.close();
console.log(rows.length, 'source records,', ids.size, 'cards');
