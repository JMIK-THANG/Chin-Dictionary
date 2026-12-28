import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Storage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import { shouldPlay } from './launchTime';

const key = 'dictionaryLastLeft';
const source = { html: require('./garden').default };

export default function Launch({ onReturn }) {
  const [show, setShow] = useState(null);

  useEffect(() => {
    let live = true;
    let left = null;
    function open(time) {
      setShow(shouldPlay(time, Date.now()));
      Storage.removeItem(key).catch(() => {});
    }
    Storage.getItem(key).catch(() => null).then(time => {
      if (live && left === null) open(time);
    });
    const listener = AppState.addEventListener('change', state => {
      if (state === 'background' && !left) {
        left = Date.now();
        setShow(false);
        Storage.setItem(key, String(left)).catch(() => {});
      } else if (state === 'active' && left) {
        onReturn();
        open(left);
        left = 0;
      }
    });
    return () => {
      live = false;
      listener.remove();
    };
  }, [onReturn]);

  // Never block the dictionary if the animation cannot start.
  useEffect(() => {
    if (!show) return;
    const timeout = setTimeout(() => setShow(false), 5000);
    return () => clearTimeout(timeout);
  }, [show]);

  if (!show) return null;
  const finish = () => setShow(false);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 10 }]} accessibilityViewIsModal>
      <WebView
        originWhitelist={['*']}
        source={source}
        incognito
        scrollEnabled={false}
        contentInsetAdjustmentBehavior="never"
        style={{ backgroundColor: 'transparent' }}
        onMessage={finish}
        onError={finish}
        onContentProcessDidTerminate={finish}
        onRenderProcessGone={finish}
      />
    </View>
  );
}
