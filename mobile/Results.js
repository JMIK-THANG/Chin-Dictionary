import { useReaderStyles } from './Preferences';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Heading, serif, title } from './Entry';
import Icon from './Icon';

function children(row) {
  return [...(row.related || []), ...(row.compounds || [])];
}

function lengthOf(row) {
  const senses = [...row.definition, ...(row.pdfBlocks || [])];
  return senses.reduce((n, d) => n + 1 + (d.examples?.length || 0), 0)
    + (row.phrases?.length || 0) + (row.entryExamples?.length || 0)
    + children(row).reduce((n, child) => n + 1 + lengthOf(child), 0);
}

function keyOf(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\p{M}\s'’‐‑–—-]/gu, '').replace(/\d+$/, '');
}

function matchesSearch(english, query) {
  const clean = text => text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'");
  const typed = clean(query || '');
  if (!typed) return false;
  if (typed === clean(english)) return true;
  if (['MI5', 'MI6', 'QE2'].includes(english)) return false;
  return typed === clean(english.replace(/[1-5]$/, ''));
}

function matchesChild(row, query) {
  return query && children(row).some(child =>
    keyOf(child.english) === keyOf(query) || matchesChild(child, query));
}

export default function Results({ rows, query, favorites, save, speed, onWord }) {
  const groups = [];
  for (const row of rows) {
    const previous = groups.at(-1);
    const base = row.english.replace(/\d+$/, '');
    if (query && previous?.base === base && base !== row.english) previous.rows.push(row);
    else groups.push({ base, rows: [row] });
  }
  return groups.map(group => (
    <Group key={query + ':' + group.rows[0]._id} rows={group.rows} query={query} onWord={onWord} favorites={favorites} save={save} speed={speed} />
  ));
}

function Toggle({ label, open, onPress, all = false }) {
  const s = useReaderStyles(base, true);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
      onPress={onPress} style={[s.toggle, all && s.all]}>
      <Icon name={open ? 'Up' : 'Down'} size={18} color={s.link.color} />
      <Text style={s.link}>{label}</Text>
    </Pressable>
  );
}

function Group({ rows, query, favorites, save, speed, onWord }) {
  const s = useReaderStyles(base, true);
  const compact = rows.reduce((n, row) => n + lengthOf(row), 0) >= 6;
  const [changes, setChanges] = useState({});
  // Register nested sections too, so Expand all works even inside closed groups.
  const sections = {};
  function fold(id, label, content, initial = false) {
    const open = changes[id] ?? initial;
    sections[id] = open;
    return (
      <View key={id}>
        <Toggle label={label} open={open}
          onPress={() => setChanges(old => ({ ...old, [id]: !open }))} />
        {open && content}
      </View>
    );
  }

  function entry(row, id, nested = false, compound = false) {
    const defs = row.definition;
    const header = (row.text || '').replace(/^[▷□]\s*/, '');
    const info = header.startsWith(row.english + ' ') ? header.slice(row.english.length).trim() : '';
    const phonetic = !row.noPhonetic && (row.phonetic || header.match(/^[^/]{1,70} \/([^/]+)\//)?.[1]);
    const usage = info.match(/^\([^)]+\)/)?.[0];
    const tag = info.match(/^(?:\/[^/]+\/\s+)?(\w+)(?=\s|[.,:])/)?.[1];
    const printed = { n:'noun', v:'verb', adj:'adjective', adv:'adverb', prep:'preposition',
      pron:'pronoun', conj:'conjunction', interj:'interjection', abbr:'abbreviation',
      symb:'symbol', det:'determiner', art:'article', pref:'prefix', suff:'suffix' }[tag];
    const label = info.match(/(?:^|\s)\w+\s+(\[[^\]]+\])\s+1\s/)?.[1];
    const phrase = defs.findIndex(d => d.partOfSpeech === 'phrase');
    const split = compact && phrase > 0 && defs.slice(phrase).every(d => d.partOfSpeech === 'phrase')
      ? phrase : defs.length;
    const grammar = !defs.length && row.pdfBlocks?.every(b => b.kind === 'grammar');
    const blocks = grammar ? [] : (row.pdfBlocks || []);
    const refs = (row.references || []).filter(ref => !blocks.some(b => b.sourceText === ref));
    const related = children(row).map((child, i) =>
      entry(child, id + '.' + i, true, i >= (row.related?.length || 0)));

    function sense(d, i, block = false) {
      const meaning = d.falamMeaning || d.englishMeaning;
      const examples = <Examples items={d.examples} source={d.sourceText} />;
      const count = d.examples?.length;
      const number = block || row.pdfBlocks ? d.sense || '·' : defs.length > 1 ? i + 1 : '·';
      const type = d.partOfSpeech || printed;
      const showType = !block && type && (!i || type !== (defs[i - 1].partOfSpeech || printed));
      return (
        <View key={(block ? 'block' : 'sense') + i}>
          {showType && <Text style={s.pos}>{type.toUpperCase()}
            {!i && label ? <Text style={s.note}> {label}</Text> : null}</Text>}
          <View style={s.sense}>
            <Text style={s.number}>{number}</Text>
            <View style={{ flex: 1 }}>
              {!!(meaning || d.headword || d.phraseContext) && <Text style={s.body}>
                {d.headword && d.headword !== row.english && <Text style={s.bold}>{title(d.headword)} </Text>}
                {!!d.phraseContext && <Text style={s.bold}>{d.phraseContext} </Text>}
                {row.english === 'chair' && meaning === 'kalaṭheng, tohkham sang (kutkaih nei khal a um)'
                  ? 'tohkham, tohkham sang (kutkaih nei khal a um), kalaṭheng' : meaning}
              </Text>}
              {!!d.usage && <Text style={s.note}>{d.usage}</Text>}
              {!!d.falamMeaning && !!d.englishMeaning && <Text style={s.body}>{d.englishMeaning}</Text>}
              {compact && (i > 0 || (block && defs.length > 0)) && meaning && count > 0
                ? fold(id + (block ? ':block' : ':sense') + i, count + (count === 1 ? ' example' : ' examples'), examples)
                : examples}
            </View>
          </View>
        </View>
      );
    }

    function wordLinks(field, label) {
      const groups = defs.map((d, i) => ({ number: i + 1, words: d[field] }))
        .filter(group => group.words?.length);
      if (field === 'synonyms' && !groups.length && row.synonyms?.length) {
        groups.push({ number: 0, words: row.synonyms });
      }
      if (!groups.length) return null;
      return fold(id + ':' + field, label,
        groups.map(({ number, words }) => (
          <View key={number} style={s.synonyms}>
            {number > 0 && defs.length > 1 && <Text style={s.number}>{number}</Text>}
            {words.map(word => (
              <Pressable key={word} accessibilityRole="button" onPress={() => onWord(word)}
                style={s.synonym}>
                <Text style={s.synonymText}>{word}</Text>
              </Pressable>
            ))}
          </View>
        ))
      );
    }
    const senses = defs.map((d, i) => sense(d, i));
    return (
      <View key={id} style={nested ? s.child : s.entry}>
        <Heading row={row} nested={nested} compound={compound} favorites={favorites} save={save} speed={speed} />
        {!!usage && !defs[0]?.sourceText?.startsWith(usage) && <Text style={s.note}>{usage}</Text>}
        {!!phonetic && <Text style={s.note}>/{phonetic}/</Text>}
        {!defs.length && !!printed && <Text style={s.pos}>{printed.toUpperCase()}</Text>}
        {senses.slice(0, split)}
        {split < defs.length && fold(id + ':phrases', 'Phrases', senses.slice(split))}
        {blocks.map((b, i) => sense(pdfSense(b), i, true))}
        {!defs.length && !blocks.length && <Text style={s.body}>{row.text}</Text>}
        <Examples items={row.entryExamples} />
        {defs.length > 0 && refs.length > 0 && <Text style={s.body}>See also {refs.join('\n')}</Text>}
        {defs.length > 0 && row.phrases?.length > 0 && fold(id + ':idioms', 'Idioms & phrasal verbs',
          row.phrases.map((p, i) => <Text key={i} style={s.body}>{p.text}</Text>), !compact && !!query && id === '0')}
        {matchesSearch(row.english, query) && wordLinks('synonyms', 'Synonyms')}
        {wordLinks('relatedWords', 'Related words')}
        {compact && related.length > 0
          ? fold(id + ':children', 'Derived words & compounds', related, !!matchesChild(row, query))
          : related}
      </View>
    );
  }

  const entries = rows.map((row, i) => {
    const content = entry(row, String(i));
    return compact && i > 0
      ? fold('word' + i, title(row.english) + ' ' + (row.definition[0]?.partOfSpeech || ''), content)
      : content;
  });
  const ids = Object.keys(sections);
  const expanded = ids.every(id => sections[id]);
  return (
    <View style={s.group}>
      {compact && ids.length > 0 && <Toggle all label={expanded ? 'Collapse all' : 'Expand all'}
        open={expanded} onPress={() => setChanges(Object.fromEntries(ids.map(id => [id, !expanded])))} />}
      {entries}
    </View>
  );
}

function pdfSense(block) {
  const { sourceText, spans, examples, sense, kind } = block;
  const before = spans.length ? sourceText.slice(0, spans[0][0]).replace(/[:○ ]+$/, '') : sourceText;
  return {
    sense,
    falamMeaning: (kind === 'reference' ? 'See also ' : '') + before,
    examples: examples.map((english, i) => ({
      english,
      tail: sourceText.slice(spans[i][1], spans[i + 1]?.[0]).replace(/○ *$/, '').trim(),
    })),
  };
}

function Examples({ items, source = '' }) {
  const s = useReaderStyles(base, true);
  const parts = source.split('○');
  return items?.map((item, i) => {
    const example = item.english || (typeof item === 'string' ? item : '');
    const part = parts.length === items.length ? parts[i].trim() : '';
    const at = part.indexOf(example);
    const prefix = at > 0 ? part.slice(0, at).split(':').pop().trim() : '';
    const tail = item.tail || (at >= 0 ? part.slice(at + example.length) : '');
    return (
      <View key={i} style={s.bullet}>
        <Text style={s.example}>•</Text>
        <Text style={[s.example, { flex: 1 }]}>
          {/^\[[^\]]+\]$/.test(prefix) && <Text style={s.note}>{prefix} </Text>}
          {example}
          {!!tail && <Text style={s.normal}>{item.tail ? ' ' : ''}{tail}</Text>}
          {!!item.falam && <Text style={s.normal}> · {item.falam}</Text>}
        </Text>
      </View>
    );
  });
}

const base = StyleSheet.create({
  synonyms: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  synonym: { backgroundColor: '#eff5ff', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  synonymText: { color: '#0753bd', fontFamily: serif, fontSize: 15 },
  group: { backgroundColor: 'white', borderRadius: 14, padding: 12, marginBottom: 12 },
  entry: { paddingVertical: 6 },
  child: { marginTop: 10, paddingTop: 6, borderTopWidth: 1, borderColor: '#ddd' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 34 },
  all: { flexDirection: 'row-reverse', alignSelf: 'flex-end' },
  link: { color: '#0757dc', fontSize: 14, flexShrink: 1 },
  sense: { flexDirection: 'row', gap: 4, marginTop: 8 },
  number: { minWidth: 14, fontSize: 13, lineHeight: 21, color: '#555', fontWeight: '700' },
  body: { fontFamily: serif, fontSize: 16, lineHeight: 22, color: '#141414' },
  bold: { fontWeight: 'bold' },
  note: { color: '#555', fontSize: 13, fontStyle: 'normal', lineHeight: 18 },
  pos: { color: '#38624f', fontFamily: serif, fontStyle: 'italic', fontSize: 13, marginTop: 5 },
  bullet: { flexDirection: 'row', gap: 6, marginTop: 3 },
  example: { color: '#555', fontFamily: serif, fontSize: 15, fontStyle: 'italic', lineHeight: 21 },
  normal: { color: '#141414', fontStyle: 'normal' },
});
