import { useReaderStyles } from './Preferences';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import Icon from './Icon';

export const serif = Platform.OS === 'ios' ? 'Georgia' : 'serif';

export function title(word) {
  if (['MI5', 'MI6', 'QE2'].includes(word)) return word;
  return word.replace(/([1-5])$/, digit => '⁰¹²³⁴⁵'[Number(digit)]);
}

export function Heading({ row, daily = false, nested = false, compound = false,
  openWord = (text) => {}, partOfSpeech = '', favorites, save, speed }) {
  const styles = useReaderStyles(base, true);
  const word = row.english.replace(/\d+$/, '');
  const saved = favorites.includes(row.english);

  async function listen() {
    await Speech.stop();
    Speech.speak(word, {
      language: 'en-US',
      rate: speed,
      onError: () => Alert.alert('Audio unavailable'),
    });
  }

  return (
      <View style={styles.row}>
        <Pressable onPress={() => openWord(word)} disabled={!daily}>
          <Text style={[styles.word, !daily && { fontSize: nested ? 19 : 22 }]}>{compound ? '\u25a1 ' : ''}{daily ? word : title(row.english)}</Text>
        </Pressable>
        <Pressable
          onPress={listen}
          accessibilityLabel={'Listen to ' + word}
          hitSlop={5}
          style={styles.sound}
        >
          <Icon name="Listen" color={styles.action.color} size={19} />
        </Pressable>
        {daily && !!row.phonetic && <Text style={styles.pron}>/{row.phonetic}/</Text>}
        {daily && <Text style={styles.type}>{partOfSpeech}</Text>}
        {!nested && <Pressable
          accessibilityLabel={saved ? 'Remove from favorites' : 'Add to favorites'}
          style={styles.star}
          hitSlop={10}
          onPress={() => save(row.english)}
        >
          <Icon name="Favorites" color={saved ? styles.action.color : styles.word.color} filled={saved} />
        </Pressable>}
      </View>
  );
}

export default function Entry({ row, daily, favorites, save, speed, openWord = undefined }) {
  const styles = useReaderStyles(base, true);
  const first = row.definition.find(
    (item) => item.falamMeaning && item.examples?.[0]?.english,
  );
  const meanings = daily ? [first || row.definition[0]].filter(Boolean) : row.definition;

  return (
    <View style={styles.entry}>
      <Heading row={row} daily partOfSpeech={first?.partOfSpeech} favorites={favorites} save={save} speed={speed} openWord={openWord} />
      {meanings.map((item, index) => (
        <View key={index}>
          <Text style={styles.meaning}>{item.falamMeaning}</Text>
          {item.examples?.slice(0, daily ? 1 : undefined).map((example, i) => (
            <Text key={i} style={styles.example}>
              {example.english}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

const base = StyleSheet.create({
  entry: { marginVertical: 12, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  word: { fontFamily: serif, fontWeight: 'bold', fontSize: 27, color: '#141414' },
  action: { color: '#0757dc' },
  sound: { backgroundColor: '#e7efff', padding: 8, borderRadius: 20 },
  pron: { color: '#464646', fontSize: 13 },
  type: { fontFamily: serif, fontStyle: 'italic', color: '#38624f', fontSize: 15 },
  star: { marginLeft: 'auto', padding: 4 },
  meaning: { fontFamily: serif, fontSize: 17, lineHeight: 25, color: '#141414' },
  example: {
    fontFamily: serif,
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
    borderLeftWidth: 3,
    borderLeftColor: '#2467dd',
    paddingLeft: 11,
    marginTop: 9,
    color: '#222',
  },
});
