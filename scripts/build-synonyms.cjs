// Run from the repository root with Node 24 and an extracted Princeton WordNet 3.0 folder.
// node scripts/build-synonyms.cjs mobile/.expo/wordnet/WordNet-3.0
const fs = require('node:fs');
const path = require('node:path');
const { buildIndex, normalize } = require('../dictionary-backend/search');
const { data, heads } = buildIndex(require('./output/AZ_pdf_checked_v2.json'));
const source = process.argv[2];
const parts = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb' };
const vocabulary = new Map();
const links = new Map();
function key(word) {
  return word.replace(/\d+$/, '').replace(/[-_ ]+/g, ' ').toLowerCase();
}
const { lookupKey } = require('../client/src/data/lookupKey.mjs');
function types(row) {
  const tags = row.definition.map(d => d.partOfSpeech);
  const tag = row.text?.replace(/^[▷□]\s*/, '').slice(row.english.length).trim()
    .match(/^(?:\/[^/]+\/\s+)?(n|v|adj|adv)(?=\s|[.,:])/)?.[1];
  const fallback = {n:'noun',v:'verb',adj:'adjective',adv:'adverb'}[tag];
  if (fallback && !tags.some(t => Object.values(parts).includes(t))) tags.push(fallback);
  return [...new Set(tags.filter(t => Object.values(parts).includes(t)))];
}
for (const row of data) {
  if (!row.english || /^[A-Z-]|-$/.test(row.english)) continue;
  for (const type of types(row)) {
    const id = type + ':' + key(row.english);
    if (!vocabulary.has(id)) vocabulary.set(id, new Set());
    vocabulary.get(id).add(row);
  }
}
// Only co-members of a WordNet synset qualify. Never follow related-word pointers.
for (const [file,type] of Object.entries(parts)) {
  // Ignore secondary senses so uncommon uses do not dominate the suggestions.
  const primary = new Map();
  const index = fs.readFileSync(path.join(source, 'dict', 'index.' + file), 'utf8');
  for (const line of index.split('\n')) {
    if (!line || line.startsWith(' ')) continue;
    const fields = line.trim().split(/\s+/);
    primary.set(fields[0], fields[6 + Number(fields[3])]);
  }
  const lines = fs.readFileSync(path.join(source, 'dict', 'data.' + file), 'utf8').split('\n');
  for (const line of lines) {
    if (!/^\d{8} /.test(line)) continue;
    const fields = line.split(' | ')[0].split(/\s+/);
    const rows = [];
    for (let i = 0; i < parseInt(fields[3], 16); i++) {
      const word = fields[4 + i * 2].replace(/\((?:a|p|ip)\)$/, '');
      if (/^[A-Z]/.test(word)) continue;
      const matches = vocabulary.get(type + ':' + key(word));
      if (matches) rows.push(...[...matches].map(row => ({row, word})));
    }
    for (const {row,word:lemma} of rows) {
      if (primary.get(lemma) !== fields[0]) continue;
      for (const {row:other} of rows) {
        const word = other.english.replace(/\d+$/, '');
        if (key(word) === key(row.english) || !heads.has(normalize(word))) continue;
        const id = lookupKey(row);
        if (!links.has(id)) links.set(id, new Set());
        links.get(id).add(word);
      }
    }
  }
}
const license = fs.readFileSync(path.join(source,'LICENSE'),'utf8').replace(/[ \t]+$/gm,'').trim();
const entries = Object.fromEntries([...links].sort().map(([id,words]) => [id,[...words].sort()]));
fs.writeFileSync('client/src/data/wordnet.json', JSON.stringify({license,entries}) + '\n');
fs.writeFileSync('mobile/wordnetLicense.js', 'export default ' + JSON.stringify(license) + ';\n');
const counts = {};
for (const row of data) {
  const hits = entries[lookupKey(row)] || [];
  if (hits.length) counts[row.english[0]] = (counts[row.english[0]] || 0) + 1;
}
console.log(counts, links.size, 'lists', Object.values(entries).flat().length, 'links');
