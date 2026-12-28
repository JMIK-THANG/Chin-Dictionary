// Run from the repository root with Node 24 and an extracted Princeton WordNet 3.0 folder.
// node scripts/build-synonyms.cjs mobile/.expo/wordnet/WordNet-3.0
const fs = require('node:fs');
const path = require('node:path');
const { buildIndex, normalize } = require('../dictionary-backend/search');
const { data, heads } = buildIndex(require('./output/AZ_pdf_checked_v2.json'));
const source = process.argv[2];
const parts = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb' };
const vocabulary = new Map();
function key(word) {
  return word.replace(/\d+$/, '').replace(/[-_ ]+/g, ' ').toLowerCase();
}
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
// Secondary senses need independent evidence from the local translations.
const { lookupKey } = require('../client/src/data/lookupKey.mjs');
const entries = {};
const synonyms = {};
const related = {};
const reviewed = require('../client/src/data/synonyms.json');
const reviewedRelated = require('../client/src/data/relatedWords.json');
const candidates = new Set();
const accepted = new Set();
function add(table, id, word) {
  const list = table[id] ||= [];
  if (!list.includes(word)) list.push(word);
}
function meanings(row, type) {
  return row.definition.filter(d => d.sourceKey && d.partOfSpeech === type);
}
function translations(d) {
  return (d.falamMeaning || '').toLowerCase().split(/[,;]/)
    .map(s => s.trim().replace(/[.]$/, ''))
    .filter(s => s.length >= 4 && !/[()[\]:]/.test(s));
}
function matchSense(row, other, type) {
  const targets = new Set(meanings(other,type).flatMap(translations));
  const matches = meanings(row,type).filter(d => translations(d).some(s => targets.has(s)));
  if (matches.length === 1) return matches[0];
}

for (const [file,type] of Object.entries(parts)) {
  const primary = new Map();
  const singleSense = new Set();
  const tagged = new Map();
  const index = fs.readFileSync(path.join(source, 'dict', 'index.' + file), 'utf8');
  for (const line of index.split('\n')) {
    if (!line || line.startsWith(' ')) continue;
    const fields = line.trim().split(/\s+/);
    // WordNet lists the offsets with recorded usage first.
    const start = 6 + Number(fields[3]);
    primary.set(fields[0], fields[start]);
    if (fields[2] === '1') singleSense.add(fields[0]);
    tagged.set(fields[0], fields.slice(start, start + Number(fields[start - 1])));
  }
  const sets = new Map();
  const lines = fs.readFileSync(path.join(source, 'dict', 'data.' + file), 'utf8').split('\n');
  for (const line of lines) {
    if (!/^\d{8} /.test(line)) continue;
    const [record, gloss] = line.split(' | ');
    if (/\b(vulgar|offensive|obscene|derogatory|slang|disparaging)\b/i.test(gloss)) continue;
    const fields = record.split(/\s+/);
    const rows = [];
    const end = 4 + parseInt(fields[3], 16) * 2;
    for (let i = 4; i < end; i += 2) {
      const lemma = fields[i].replace(/\((?:a|p|ip)\)$/, '');
      if (/^[A-Z]/.test(lemma)) continue;
      const matches = vocabulary.get(type + ':' + key(lemma));
      if (!matches) continue;
      for (const row of matches) {
        const word = row.english.replace(/\d+$/, '');
        if (/(?:^|[- ])(?:fuck\w*|shit\w*|bugger\w*|bullshit|crap|piss|cunt|asshole|bitch)(?:$|[- ])/.test(word)) continue;
        if (heads.has(normalize(word))) rows.push({
          row, word, singleSense: singleSense.has(lemma), tagged: tagged.get(lemma)?.includes(fields[0]),
          first: primary.get(lemma) === fields[0], unique: matches.size === 1
        });
      }
    }
    if (!rows.length) continue;
    // Direct broader/narrower nouns only. Never present these as synonyms.
    const neighbors = [];
    if (file === 'noun') {
      for (let i = end + 1; i < end + 1 + Number(fields[end]) * 4; i += 4) {
        if (['@','~'].includes(fields[i]) && fields[i+3] === '0000') neighbors.push(fields[i+1]);
      }
    }
    // Large categories have too many arbitrary children to suggest.
    sets.set(fields[0], {rows, neighbors: neighbors.length > 12 ? [] : neighbors});
  }
  for (const {rows, neighbors} of sets.values()) {
    for (const {row, word, first, unique, singleSense: unambiguous} of rows) {
      const defs = meanings(row,type);
      const single = first && unique && defs.length === 1 ? defs[0] : null;
      for (const target of rows) {
        if (key(word) === key(target.word)) continue;
        if (!first) candidates.add(word);
        const matched = matchSense(row,target.row,type);
        const sense = matched || single;
        if (!first && (!target.first || !target.unique)) continue;
        if (!target.first && !target.unique && !matched) continue;
        if (!sense) {
          // Keep primary headword links unnumbered when the local sense is uncertain.
          const supported = target.first || (unambiguous && target.unique && target.tagged);
          if (first && unique && supported) add(entries,lookupKey(row),target.word);
          continue;
        }
        const id = row.english + ':' + sense.sourceKey;
        if (reviewed[id]) continue;
        add(synonyms,id,target.word);
        if (!first) accepted.add(word);
      }
      if (!single) continue;
      const id = row.english + ':' + single.sourceKey;
      if (reviewedRelated[id]) continue;
      for (const offset of neighbors) {
        for (const target of sets.get(offset)?.rows || []) {
          if (target.first && target.unique && key(word) !== key(target.word)) {
            add(related,id,target.word);
          }
        }
      }
    }
  }
}
for (const [id,words] of Object.entries(related)) {
  const exclude = reviewed[id] || synonyms[id] || [];
  related[id] = words.filter(w => !exclude.includes(w)).slice(0,5);
  if (!related[id].length) delete related[id];
}
Object.assign(related,reviewedRelated);
console.log(candidates.size,'words with secondary candidates,',accepted.size,'with translation matches');
console.log(Object.keys(synonyms).length,'sense lists,',Object.keys(related).length,'related lists');
const license = fs.readFileSync(path.join(source,'LICENSE'),'utf8').replace(/[ \t]+$/gm,'').trim();
fs.writeFileSync('client/src/data/wordnet.json', JSON.stringify({license,entries,synonyms,related}) + '\n');
fs.writeFileSync('mobile/wordnetLicense.js', 'export default ' + JSON.stringify(license) + ';\n');
