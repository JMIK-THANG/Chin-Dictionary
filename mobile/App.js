import privacy from './privacy';
import Launch from './Launch';
import wordnetLicense from './wordnetLicense';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  Keyboard,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Storage from '@react-native-async-storage/async-storage';
import Icon from './Icon';
import Results from './Results';
import Entry from './Entry';
import { dailyWord, lookup } from './dictionary';
import base from './styles';
import { PreferenceProvider, SettingsControls, usePreferences, useReaderStyles } from './Preferences';

export default function App() {
  return (
    <SafeAreaProvider>
      <PreferenceProvider><Home /></PreferenceProvider>
    </SafeAreaProvider>
  );
}

function SearchHelp({ query, data, search }) {
  const styles = useReaderStyles(base);
  const choices = data.corrections || [];
  const partial = data.items.length > 0;
  if (partial && !choices.length) return null;
  function suggest() {
    const subject = encodeURIComponent('Suggest a word: ' + query);
    Linking.openURL('mailto:support@smdictionary.com?subject=' + subject)
      .catch(() => Alert.alert('Suggest a word', 'Email support@smdictionary.com with the word you would like to add.'));
  }
  return (
    <View>
      {!partial && <Text style={styles.miss}>No results for “{query}”</Text>}
      {choices.length > 0 && <Text style={styles.didYouMean}>Did you mean?</Text>}
      {choices.map(item => (
        <Pressable key={item.text} accessibilityRole="button" style={styles.choice} onPress={() => search(item.english)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.choiceWord}>{item.text}</Text>
            <Text style={styles.choiceMeaning}>{item.meaning}</Text>
          </View>
          <Text style={styles.choiceArrow}>›</Text>
        </Pressable>
      ))}
      {partial ? <Text style={styles.miss}>Partial matches</Text> :
        <Pressable accessibilityRole="link" onPress={suggest} style={{ paddingVertical: 16 }}>
          <Text style={styles.miss}>Still can’t find it? <Text style={{ color: styles.choiceArrow.color }}>Suggest a word</Text></Text>
        </Pressable>}
    </View>
  );
}

function Home() {
  const { width, height: screenHeight } = useWindowDimensions();
  const [slide] = useState(() => new Animated.Value(0));
  const drawerWidth = Math.min(380, width * 0.86);

  const insets = useSafeAreaInsets();
  const sceneHeight = Math.max(0, Math.min(213, screenHeight - insets.top - 455));
  const [word, setWord] = useState('');
  const [typing, setTyping] = useState(false);
  const [menu, setMenu] = useState('');
  const [date, setDate] = useState(new Date());
  const [response, setData] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const styles = useReaderStyles(base);
  const { speed, ink, dark, paper, drawer } = usePreferences();
  const [letter, setLetter] = useState('');
  const [page, setPage] = useState(1);
  const home = !word.trim() && !letter;
  const today = dailyWord(date);
  // Suggestions and entries have different shapes. Only show the current request.
  const requestKey = JSON.stringify([home ? today : word, typing, letter, page, home]);
  const data = response?.key === requestKey ? response.result : null;
  const tall = home || typing;
  const titleSize = tall ? Math.min(width * 0.0923, 44) : 22;
  const height = tall
    ? Math.min(400, Math.max(266, width * 0.82)) + insets.top
    : 140 + insets.top;

  useEffect(() => {
    Storage.getItem('history').then((value) => setHistory(JSON.parse(value || '[]')));
    Storage.getItem('favorites').then((value) => setFavorites(JSON.parse(value || '[]')));
    const timer = setInterval(() => setDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Wait briefly while typing. Cancel old searches when the word changes.
  useEffect(() => {
    setData(null);
    setError(false);
    const controller = new AbortController();
    const option = { home, typing, page, letter };
    const timer = setTimeout(
      async () => {
        try {
          const result = await lookup(
            home ? today : word.trim(),
            option,
            controller.signal,
          );
          if (!controller.signal.aborted) setData({ key: requestKey, result });
        } catch {
          if (!controller.signal.aborted) setError(true);
        }
      },
      typing ? 180 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [word, typing, today, home, retry, letter, page, requestKey]);

  function closeMenu() {
    if (!menu) return;
    Animated.timing(slide, {
      toValue: 0,
      duration: 210,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setMenu('');
    });
  }

  const pageScroll = useRef(null);

  function search(text, initial = '') {
    pageScroll.current?.scrollTo({ y: 0, animated: false });
    Keyboard.dismiss();
    closeMenu();
    setWord(text);
    setLetter(initial);
    setPage(1);
    setTyping(false);
    if (!text.trim()) return;
    const recent = [text, ...history.filter((item) => item !== text)].slice(0, 30);
    setHistory(recent);
    Storage.setItem('history', JSON.stringify(recent));
  }

  function save(text) {
    const list = favorites.includes(text)
      ? favorites.filter((item) => item !== text)
      : [text, ...favorites];
    setFavorites(list);
    Storage.setItem('favorites', JSON.stringify(list));
  }

  const entryProps = { favorites, save, speed };
  const daily = data?.items?.find((row) =>
    row.definition.some((item) => item.falamMeaning && item.examples?.[0]?.english),
  );
  const items = menu === 'History' ? history : favorites;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView ref={pageScroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={{ height }}>
          <Image
            source={require('./assets/chin-sunrise.webp')}
            resizeMode="stretch"
            style={{ width: '100%', height: '100%' }}
          />
          <LinearGradient colors={['transparent', paper]} style={styles.fade} />
          <Pressable
            accessibilityLabel="Menu"
            onPress={() => {
              Keyboard.dismiss();
              setMenu('Menu');
            }}
            style={[styles.menuButton, { top: insets.top + 8 }]}
          >
            <Icon name="Menu" color="white" size={26} />
          </Pressable>
          <Pressable
            accessibilityLabel="SM Dictionary – English ↔ Chin (Falam), home"
            onPress={() => search('')}
            style={[styles.brand, { width: tall ? width - 36 : width - 124, top: insets.top + (tall ? (height - insets.top) * 0.291 : 10), gap: tall ? 9 : 3 }]}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit
              style={[styles.title, { fontSize: titleSize, letterSpacing: -0.025 * titleSize }]}>
              SM Dictionary
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit
              style={[styles.subtitle, { fontSize: tall ? titleSize * 0.53 : 14 }]}>
              English ↔ Chin (Falam)
            </Text>
          </Pressable>
        </View>
        <View style={[styles.bar, tall && { marginTop: -52 }]}>
          <TextInput
            style={styles.input}
            placeholder="Search English or Chin"
            placeholderTextColor={dark ? "#c6d1e1" : "#727780"}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            maxLength={150}
            value={word}
            onChangeText={(text) => {
              setWord(text);
              setLetter('');
              setTyping(Boolean(text.trim()));
              setPage(1);
            }}
            onSubmitEditing={() => search(word)}
          />
          {!!word && (
            <Pressable accessibilityLabel="Clear" hitSlop={8} onPress={() => search('')}>
              <Icon name="Close" color={ink} size={18} />
            </Pressable>
          )}
          <Pressable
            accessibilityLabel="Search"
            onPress={() => search(word)}
            style={styles.submit}
          >
            <Icon name="Search" color="white" size={23} />
          </Pressable>
        </View>
        <View style={styles.content}>
          {home && (
            <View style={styles.label}>
              <Icon name="Sunrise" size={20} color="#2467dd" />
              <Text style={styles.heading}>Word of the day</Text>
              <View style={styles.rule} />
              <Text style={styles.date}>
                {date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
              </Text>
            </View>
          )}
          {error ? (
            <Pressable onPress={() => setRetry(retry + 1)}>
              <Text style={styles.link}>Could not load. Tap to retry.</Text>
            </Pressable>
          ) : !data ? (
            <Text style={styles.date}>Loading…</Text>
          ) : home ? (
            daily && <Entry row={daily} daily openWord={search} {...entryProps} />
          ) : typing ? (
            data.suggestions.map((text) => (
              <Pressable key={text} onPress={() => search(text)}>
                <Text style={styles.link}>{text}</Text>
              </Pressable>
            ))
          ) : (
            <>
              {word.trim() ? <SearchHelp query={word.trim()} data={data} search={search} /> :
                !data.items.length && <Text style={{color:ink}}>No results found.</Text>}
              <Results onWord={search} rows={data.items} query={word.trim()} {...entryProps} />
              <View style={styles.label}>
                {page > 1 && (
                  <Pressable onPress={() => setPage(page - 1)}>
                    <Text style={styles.link}>Previous</Text>
                  </Pressable>
                )}
                {page < data.pages && (
                  <Pressable onPress={() => setPage(page + 1)}>
                    <Text style={styles.link}>Next</Text>
                  </Pressable>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
      <Modal
        visible={!!menu}
        transparent
        onRequestClose={closeMenu}
        onShow={() => {
          slide.setValue(0);
          Animated.timing(slide, {
            toValue: 1,
            duration: 290,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        }}
      >
        <View style={styles.overlay}>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: '#0006', opacity: slide }]}
          />
          <Animated.View
            style={[
              styles.drawer,
              {
                width: drawerWidth,
                paddingTop: insets.top + 6,
                paddingBottom: menu === 'Menu' ? 0 : insets.bottom + 16,
                transform: [
                  {
                    translateX: slide.interpolate({
                      inputRange: [0, 1],
                      outputRange: [drawerWidth, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={[styles.menuHeader, menu === 'Menu' && { paddingVertical: 16, borderBottomColor: dark ? "#64738a" : "#d9c8a6" }, menu === 'Settings' && { backgroundColor: '#187bc0', borderBottomColor: '#187bc0', marginHorizontal: -16, paddingHorizontal: 16 }]}>
              {menu !== 'Menu' && (
                <Pressable
                  accessibilityLabel="Back"
                  style={styles.menuControl}
                  onPress={() => setMenu('Menu')}
                >
                  <Icon name="Back" color={menu === 'Settings' ? "white" : ink} />
                </Pressable>
              )}
              {menu === 'Menu' ? (
                <View style={{ flex: 1, gap: 6, paddingLeft: 4 }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.menuBrand}>SM Dictionary</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.menuPair}>English ↔ Chin (Falam)</Text>
                </View>
              ) : (
                <Text numberOfLines={1} adjustsFontSizeToFit
                  style={[styles.menuTitle, { textAlign: 'center' }, menu === 'Settings' && { color: 'white' }]}>
                  {menu}
                </Text>
              )}
              <Pressable
                accessibilityLabel="Close menu"
                style={styles.menuControl}
                onPress={closeMenu}
              >
                <Icon name="Close" color={menu === 'Settings' ? "white" : ink} size={20} />
              </Pressable>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: menu === 'Settings' ? 0 : 18 }}>
              {menu === 'Menu' &&
                ['Search', 'History', 'Favorites', 'Browse A–Z', 'Settings'].map(
                  (name) => {
                    const selected = name === (letter ? 'Browse A–Z' : 'Search');
                    const rowColor = dark ? ink : selected ? '#0759ad' : '#09224b';
                    return (
                      <Pressable
                        key={name}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={({ pressed }) => [
                          styles.menuRow,
                          name === 'Settings' && styles.settingsRow,
                          (selected || pressed) && styles.selectedRow,
                        ]}
                        onPress={() => (name === 'Search' ? search('') : setMenu(name))}
                      >
                        <View style={styles.menuIcon}>
                          {name === 'Browse A–Z' ? (
                            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.az, { color: rowColor }]}>A–Z</Text>
                          ) : (
                            <Icon name={name} size={23} color={rowColor} />
                          )}
                        </View>
                        <Text style={[styles.menuText, { color: rowColor }]}>{name}</Text>
                      </Pressable>
                    );
                  },
                )}
              {menu === 'Browse A–Z' && (
                <View style={styles.letters}>
                  {[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((value) => (
                    <Pressable key={value} onPress={() => search('', value)}>
                      <Text style={styles.link}>{value}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {menu === 'Privacy' && (
                <Text selectable style={{ color: ink, fontSize: 16, lineHeight: 24 }}>{privacy}</Text>
              )}
              {menu === 'Settings' && (
                <>
                  <SettingsControls />
                  <Pressable accessibilityRole="button" onPress={() => setMenu('Privacy')}>
                    <Text style={styles.link}>Privacy Policy</Text>
                  </Pressable>
                  <Pressable onPress={() => Alert.alert('WordNet license', wordnetLicense)}>
                    <Text style={styles.link}>WordNet license</Text>
                  </Pressable>
                </>
              )}
              {(menu === 'Favorites' || menu === 'History') &&
                (items.length ? (
                  items.map((text) => (
                    <Pressable key={text} onPress={() => search(text)}>
                      <Text style={styles.link}>{text}</Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={{color:ink}}>No words yet.</Text>
                ))}
            </ScrollView>
            {menu === 'Menu' && sceneHeight > 0 && (
              <View style={[styles.village, { height: sceneHeight }]}>
                <Image
                  source={require('./assets/chin-panorama.webp')}
                  resizeMode="cover"
                  style={{
                    height: sceneHeight,
                    width: Math.max(drawerWidth, sceneHeight * 3),
                  }}
                />
                <LinearGradient
                  colors={[drawer, drawer + '00']}
                  style={styles.menuFade}
                />
              </View>
            )}
          </Animated.View>
          <Pressable style={{ flex: 1 }} onPress={closeMenu} />
        </View>
      </Modal>
      <Launch />
    </View>
  );
}
