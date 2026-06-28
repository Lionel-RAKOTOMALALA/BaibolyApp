import React from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { scale, fontScale, wp } from '../utils/responsive';

export default function SettingsScreen() {
  const {
    theme,
    isDark,
    toggleTheme,
    fontSize,
    setFontSize,
    showNotes,
    setShowNotes,
    showDeutero,
    setShowDeutero,
  } = useTheme();
  const insets = useSafeAreaInsets();
  const hPad = wp(3.5);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, scale(24)) }}
      showsVerticalScrollIndicator={false}>
      <StatusBar barStyle={theme.barStyle} backgroundColor={theme.primary} />

      <View style={[styles.section, { backgroundColor: theme.card, margin: scale(12), borderRadius: scale(16), padding: scale(16) }]}>
        <Text style={[styles.sectionTitle, { color: theme.text, fontSize: fontScale(18) }]}>Endrika</Text>

        <View style={styles.row}>
          <Text style={[styles.label, { color: theme.text, fontSize: fontScale(16) }]}>Mode alina</Text>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: '#ccc', true: theme.primary }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: theme.text, fontSize: fontScale(16) }]}>Haben'ny soratra</Text>
          <Text style={[styles.fontValue, { color: theme.primary, fontSize: fontScale(16) }]}>{fontSize}</Text>
        </View>
        <Slider
          style={[styles.slider, { height: scale(40) }]}
          minimumValue={14}
          maximumValue={32}
          step={1}
          value={fontSize}
          onValueChange={setFontSize}
          minimumTrackTintColor={theme.primary}
          maximumTrackTintColor={theme.border}
          thumbTintColor={theme.primary}
        />
      </View>

      <View style={[styles.section, { backgroundColor: theme.card, margin: scale(12), borderRadius: scale(16), padding: scale(16) }]}>
        <Text style={[styles.sectionTitle, { color: theme.text, fontSize: fontScale(18) }]}>Votoaty</Text>

        <View style={styles.row}>
          <View style={styles.labelWrap}>
            <Text style={[styles.label, { color: theme.text, fontSize: fontScale(16) }]}>Asehoy ny fanamarihana</Text>
            <Text style={[styles.sublabel, { color: theme.textSecondary, fontSize: fontScale(12) }]}>
              Renvois éditoriaux (notes)
            </Text>
          </View>
          <Switch
            value={showNotes}
            onValueChange={setShowNotes}
            trackColor={{ false: '#ccc', true: theme.primary }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.row}>
          <View style={styles.labelWrap}>
            <Text style={[styles.label, { color: theme.text, fontSize: fontScale(16) }]}>Asehoy ny Deutérocanonique</Text>
            <Text style={[styles.sublabel, { color: theme.textSecondary, fontSize: fontScale(12) }]}>
              9 boky fanampiny
            </Text>
          </View>
          <Switch
            value={showDeutero}
            onValueChange={setShowDeutero}
            trackColor={{ false: '#ccc', true: theme.primary }}
            thumbColor="#fff"
          />
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: theme.card, margin: scale(12), borderRadius: scale(16), padding: scale(16) }]}>
        <Text style={[styles.sectionTitle, { color: theme.text, fontSize: fontScale(18) }]}>Mombamomba</Text>
        <Text style={[styles.aboutText, { color: theme.textSecondary, fontSize: fontScale(14), lineHeight: fontScale(22) }]}>
          BAIBOLY MANÀNA FINOANA{'\n'}
          Tanakh + Brit Hadashah (Malagasy, Sacred Name edition){'\n\n'}
          Ity app ity dia mandeha offline tanteraka.{'\n'}
          Tsy mila connexion internet.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  section: {
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionTitle: { fontWeight: 'bold', marginBottom: scale(16) },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: scale(12),
    minHeight: 48,
  },
  label: {},
  labelWrap: { flex: 1, marginRight: scale(12) },
  sublabel: { marginTop: 2 },
  fontValue: { fontWeight: '700' },
  slider: { marginBottom: scale(8) },
  aboutText: {},
});
