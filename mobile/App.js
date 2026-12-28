import privacy from './privacy';
import Launch from './Launch';
import wordnetLicense from './wordnetLicense';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  Keyboard,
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
import styles from './styles';

export default function App() {
  return (
    <SafeAreaProvider>
      <Home />
    </SafeAreaProvider>
  );
}

function Home() {
  const { width, height: screenHeight } = useWindowDimensions();
  const [slide] = useState(() => new Animated.Value(0));
  const drawerWidth = Math.min(380, width * 0.86);

  const insets = useSafeAreaInsets();
  const sceneHeight = Math.min(220, Math.round(screenHeight * 0.26));
  const [word, setWord] = useState('');
  const [typing, setTyping] = useState(false);
  const [menu, setMenu] = useState('');
  const [date, setDate] = useState(new Date());
  const [response, setData] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [speed, setSpeed] = useState(0.65);
  const [letter, setLetter] = useState('');
  const [page, setPage] = useState(1);
  const home = !word.trim() && !letter;
  const today = dailyWord(date);
  // Suggestions and entries have different shapes. Only show the current request.
  const requestKey = JSON.stringify([home ? today : word, typing, letter, page, home]);
  const data = response?.key === requestKey ? response.result : null;
  const tall = home || typing;
  const height = tall
    ? Math.min(400, Math.max(266, width * 0.82)) + insets.top
    : 140 + insets.top;

  useEffect(() => {
    Storage.getItem('history').then((value) => setHistory(JSON.parse(value || '[]')));
    Storage.getItem('favorites').then((value) => setFavorites(JSON.parse(value || '[]')));
    Storage.getItem('speed').then((value) => setSpeed(Number(value) || 0.65));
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

  const returnHome = useCallback(() => {
    Keyboard.dismiss();
    setMenu('');
    setWord('');
    setLetter('');
    setTyping(false);
    setPage(1);
    setDate(new Date());
    pageScroll.current?.scrollTo({ y: 0, animated: false });
  }, []);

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
          <LinearGradient colors={['transparent', '#fdf9f6']} style={styles.fade} />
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
            accessibilityLabel="Dictionary home"
            onPress={() => search('')}
            style={[styles.brand, { top: insets.top + (tall ? 70 : 18) }]}
          >
            {tall && <Icon name="Book" size={44} />}
            <Text
              style={[
                styles.title,
                { fontSize: tall ? Math.min(width * 0.072, 34) : 19 },
              ]}
            >
              English ↔ Chin
            </Text>
            {tall && <Text style={styles.subtitle}>Dictionary</Text>}
          </Pressable>
        </View>
        <View style={[styles.bar, tall && { marginTop: -52 }]}>
          <TextInput
            style={styles.input}
            placeholder="Search English or Chin"
            placeholderTextColor="#727780"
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
              <Icon name="Close" size={18} />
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
              {!data.items.length && <Text>No results found.</Text>}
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
            <View style={styles.menuHeader}>
              {menu !== 'Menu' && (
                <Pressable
                  accessibilityLabel="Back"
                  style={styles.menuControl}
                  onPress={() => setMenu('Menu')}
                >
                  <Icon name="Back" color="#141414" />
                </Pressable>
              )}
              <Text
                style={[styles.menuTitle, menu !== 'Menu' && { textAlign: 'center' }]}
              >
                {menu === 'Menu' ? 'English ↔ Chin' : menu}
              </Text>
              <Pressable
                accessibilityLabel="Close menu"
                style={styles.menuControl}
                onPress={closeMenu}
              >
                <Icon name="Close" color="#141414" size={20} />
              </Pressable>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 18 }}>
              {menu === 'Menu' &&
                ['Search', 'History', 'Favorites', 'Browse A–Z', 'Settings'].map(
                  (name) => {
                    const selected = name === (letter ? 'Browse A–Z' : 'Search');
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
                        {name === 'Browse A–Z' ? (
                          <Text style={styles.az}>A-Z</Text>
                        ) : (
                          <Icon name={name} size={21} color="#141414" />
                        )}
                        <Text style={styles.menuText}>{name}</Text>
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
                <Text selectable style={{ color: '#141414', fontSize: 16, lineHeight: 24 }}>{privacy}</Text>
              )}
              {menu === 'Settings' && (
                <>
                  <Text>Voice speed</Text>
                  {[0.5, 0.65, 0.8, 1].map((rate) => (
                    <Pressable
                      key={rate}
                      onPress={() => {
                        setSpeed(rate);
                        Storage.setItem('speed', String(rate));
                      }}
                    >
                      <Text style={styles.link}>
                        {rate}× {speed === rate ? '✓' : ''}
                      </Text>
                    </Pressable>
                  ))}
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
                  <Text>No words yet.</Text>
                ))}
            </ScrollView>
            {menu === 'Menu' && (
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
                  colors={['#fbf4ea', '#fbf4ea00']}
                  style={styles.menuFade}
                />
              </View>
            )}
          </Animated.View>
          <Pressable style={{ flex: 1 }} onPress={closeMenu} />
        </View>
      </Modal>
      <Launch onReturn={returnHome} />
    </View>
  );
}
