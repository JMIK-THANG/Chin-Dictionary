import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Text, View, Pressable, useColorScheme, Platform } from 'react-native';
import Icon from './Icon';
import { useWindowDimensions } from 'react-native';
import Slider from '@react-native-community/slider';
import Storage from '@react-native-async-storage/async-storage';

const modes = ['Light', 'Dark', 'System'];
const Preferences = createContext(null);
export const usePreferences = () => useContext(Preferences);

export function PreferenceProvider({ children }) {
  const system = useColorScheme();
  const [prefs, setPrefs] = useState({ theme: 'Light', size: 16, speed: 0.65 });
  const [warning, warn] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all(['theme','size','speed'].map(key => Storage.getItem(key)))
      .then(([theme,size,speed]) => {
        if (active) setPrefs({
          theme: modes.includes(theme) ? theme : 'Light',
          size: Number.isInteger(+size) && +size >= 14 && +size <= 26 ? +size : 16,
          speed: +speed >= 0.5 && +speed <= 1.5 ? +speed : 0.65,
        });
      }).catch(() => warn(true));
    return () => { active = false; };
  }, []);
  function adjust(key, value) {
    setPrefs(current => ({ ...current, [key]: value }));
    Storage.setItem(key, String(value)).catch(() => warn(true));
  }
  const dark = prefs.theme === 'System' ? system === 'dark' : prefs.theme === 'Dark';
  return <Preferences.Provider value={{...prefs, dark, adjust, warning,
    ink: dark ? '#f1f5ff' : '#141414', accent: dark ? '#92bcff' : '#0757dc',
    card: dark ? '#202e43' : 'white', drawer: dark ? '#142134' : '#fbf4ea',
    paper: dark ? '#101a2a' : '#fdf9f6'}}>
    {children}
  </Preferences.Provider>;
}

export function useReaderStyles(base, reader = false) {
  const { dark, ink, accent, card, drawer, paper, size } = usePreferences();
  return useMemo(() => {
    const result = {};
    for (const [key, original] of Object.entries(base)) {
      const style = { ...original };
      if (reader || ['choiceMeaning','choiceWord'].includes(key)) {
        if (style.fontSize) style.fontSize += size - 16;
        if (style.lineHeight) style.lineHeight += Math.round((size - 16) * 1.4);
      }
      if (dark) {
        if (['screen','drawer','bar','group','selectedRow','synonym','sound','rule'].includes(key))
          style.backgroundColor = ({screen:paper,drawer,selectedRow:'#334762',synonym:'#273c59',sound:'#273c59',rule:'#40526a'})[key] || card;
        if ((style.color || style.fontSize) && !['title','subtitle'].includes(key)) {
          style.color = ['type','pos'].includes(key) ? '#98d9ba'
            : ['action','link','choiceArrow','synonymText'].includes(key) ? accent
            : ['note','example','date','pron','number','miss'].includes(key) ? '#c6d1e1' : ink;
        }
      }
      result[key] = style;
    }
    return result;
  }, [base,reader,dark,ink,accent,card,drawer,paper,size]);
}

export function SettingsControls() {
  const {theme,size,speed,adjust,ink,dark,warning} = usePreferences();
  const {width, fontScale} = useWindowDimensions();
  const panel = dark ? '#152c42' : '#edf5ff';
  const accent = '#1687e2';
  const label = { color:ink, fontWeight:'500', fontSize:17 };
  const row = {flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap',marginTop:24};
  const track = {minimumTrackTintColor:accent, maximumTrackTintColor:'#8796ab',thumbTintColor:accent,style:{height:44}};
  return <View style={{paddingTop:24}}>
    <Text style={label}>Appearance</Text>
    <View style={{flexDirection:'row',marginTop:12,borderColor:'#218ade',borderWidth:1,borderRadius:9,overflow:'hidden',backgroundColor:panel}}>
      {modes.map(mode => <Pressable key={mode} accessibilityRole="button"
        accessibilityState={{selected:mode===theme}} onPress={()=>adjust('theme',mode)}
        style={{flex:1,minHeight:48,alignItems:'center',justifyContent:'center',gap:4,flexDirection:width/fontScale<=350?'column':'row',
          backgroundColor:mode===theme?'#0875cf':panel}}>
        <Icon name={mode} size={16} color={mode===theme?'white':ink}/>
        <Text style={{color:mode===theme?'white':ink,fontSize:14,fontWeight:'500'}}>{mode}</Text>
      </Pressable>)}
    </View>
    <View style={row}><Text style={label}>Font size</Text><Text style={label}>{size} px</Text></View>
    <Slider {...track} accessibilityLabel="Font size" minimumValue={14} maximumValue={26}
      step={1} value={size} onValueChange={v=>adjust('size',Math.round(v))}/>
    <View style={{paddingTop:12,paddingBottom:20,backgroundColor:panel,borderBottomWidth:1,borderBottomColor:dark?'#40526a':'#d9d4ce'}}>
      <Text style={{color:ink,fontFamily:Platform.OS==='ios'?'Georgia':'serif',fontSize:size}}>
        <Text style={{fontWeight:'bold',fontSize:size*2}}>car</Text>{'\n'}<Text style={{fontStyle:'italic'}}>noun</Text> mawṭawka
      </Text>
    </View>
    <View style={row}><Text style={label}>Voice speed</Text><Text style={label}>{speed.toFixed(2)}×</Text></View>
    <Slider {...track} accessibilityLabel="Voice speed" minimumValue={0.5} maximumValue={1.5}
      step={0.05} value={speed} onValueChange={v=>adjust('speed',Math.round(v*20)/20)}/>
    {warning && <Text style={{color:ink}}>Device storage unavailable. Changes may only last this session.</Text>}
  </View>;
}
