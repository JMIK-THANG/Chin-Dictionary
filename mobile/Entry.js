import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import Icon from './Icon';

export const serif = Platform.OS === 'ios' ? 'Georgia' : 'serif';

export default function Entry({ row, daily = false, openWord, favorites, save, speed }) {
  const word = row.english.replace(/\d+$/, '');
  const saved = favorites.includes(row.english);
  const first = row.definition.find(
    (item) => item.falamMeaning && item.examples?.[0]?.english,
  );
  const meanings = daily ? [first || row.definition[0]].filter(Boolean) : row.definition;

  async function listen() {
    await Speech.stop();
    Speech.speak(word, {
      language: 'en-US',
      rate: speed,
      onError: () => Alert.alert('Audio unavailable'),
    });
  }

  return (
    <View style={styles.entry}>
      <View style={styles.row}>
        <Pressable onPress={() => openWord(word)} disabled={!daily}>
          <Text style={styles.word}>{word}</Text>
        </Pressable>
        <Pressable
          onPress={listen}
          accessibilityLabel={'Listen to ' + word}
          hitSlop={5}
          style={styles.sound}
        >
          <Icon name="Listen" color="#0757dc" size={19} />
        </Pressable>
        {row.phonetic && <Text style={styles.pron}>/{row.phonetic}/</Text>}
        {daily && <Text style={styles.type}>{first?.partOfSpeech}</Text>}
        <Pressable
          accessibilityLabel={saved ? 'Remove from favorites' : 'Add to favorites'}
          style={styles.star}
          hitSlop={10}
          onPress={() => save(row.english)}
        >
          <Icon name="Favorites" color={saved ? '#0757dc' : '#171717'} filled={saved} />
        </Pressable>
      </View>
      {meanings.map((item, index) => (
        <View key={index}>
          {!daily && <Text style={styles.type}>{item.partOfSpeech}</Text>}
          <Text style={styles.meaning}>{item.falamMeaning}</Text>
          {item.examples?.slice(0, daily ? 1 : undefined).map((example, i) => (
            <Text key={i} style={styles.example}>
              {example.english}
            </Text>
          ))}
        </View>
      ))}
      {!daily && [...(row.related || []), ...(row.compounds || [])].map((child, i) => (
        <Entry key={i} row={child} openWord={openWord} favorites={favorites} save={save} speed={speed} />
      ))}
      {!daily && row._id && (
        <Pressable onPress={() => openWord(row.english)}>
          <Text style={styles.more}>Full entry on the website ↗</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  entry: { marginVertical: 12, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  word: { fontFamily: serif, fontWeight: 'bold', fontSize: 27, color: '#141414' },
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
  more: { color: '#0757dc', paddingVertical: 10 },
});
