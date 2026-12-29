import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
const source = { html: require('./garden').default };

export default function Launch() {
  const [show, setShow] = useState(true);

  // Never block the dictionary if the animation cannot start.
  useEffect(() => {
    if (!show) return;
    const listener = AppState.addEventListener('change', state => {
      if (state === 'background') setShow(false);
    });
    const timeout = setTimeout(() => setShow(false), 5000);
    return () => { clearTimeout(timeout); listener.remove(); };
  }, [show]);

  if (!show) return null;
  const finish = () => setShow(false);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 10 }]} accessibilityViewIsModal>
      <WebView
        pointerEvents="none"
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
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button"
        accessibilityLabel="Skip opening animation" onPress={finish} />
    </View>
  );
}
