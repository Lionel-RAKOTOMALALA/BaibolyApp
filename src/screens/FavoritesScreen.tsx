import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  SectionList,
  StyleSheet,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { Favorite, Bookmark } from '../data/types';
import { getFavorites, removeFavorite } from '../store/favorites';
import { getLastRead, getPins, removePin } from '../store/bookmarks';
import { SacredText } from '../components/SacredText';
import { BOOKS } from '../data/booksIndex';
import { AnimatedPressable } from '../components/AnimatedPressable';
import manifest from '../data/manifest';
import { scale, fontScale, wp } from '../utils/responsive';

export default function FavoritesScreen() {
  const { theme, fontSize } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [lastRead, setLastRead] = useState<Bookmark | null>(null);
  const [pins, setPins] = useState<Bookmark[]>([]);

  useFocusEffect(
    useCallback(() => {
      getFavorites().then(setFavorites);
      getLastRead().then(setLastRead);
      getPins().then(setPins);
    }, [])
  );

  const handleRemoveFav = (fav: Favorite) => {
    Alert.alert('Hamafa?', `${fav.bookName} ${fav.chapter}:${fav.n}`, [
      {
        text: 'Eny',
        style: 'destructive',
        onPress: async () => {
          const updated = await removeFavorite(fav.bookFile, fav.chapter, fav.n);
          setFavorites(updated);
        },
      },
      { text: 'Tsia', style: 'cancel' },
    ]);
  };

  const handleRemovePin = (pin: Bookmark) => {
    const entry = manifest.books.find(b => b.file === pin.bookFile);
    const label = entry ? `${entry.name} ${pin.chapter}` : `${pin.chapter}`;
    Alert.alert('Hamafa ny epinglina?', label, [
      {
        text: 'Eny',
        style: 'destructive',
        onPress: async () => {
          const updated = await removePin(pin.bookFile, pin.chapter);
          setPins(updated);
        },
      },
      { text: 'Tsia', style: 'cancel' },
    ]);
  };

  const openChapter = (bookFile: string, chapter: number | string, verse: number) => {
    const book = BOOKS[bookFile];
    if (!book) return;
    const chapterIndex = book.chapters.findIndex(c => c.number === chapter);
    navigation.navigate('HomeTab', {
      screen: 'ChapterReader',
      params: {
        bookFile,
        chapterIndex: chapterIndex >= 0 ? chapterIndex : 0,
        verse,
      },
    });
  };

  const lastReadEntry = lastRead
    ? manifest.books.find(b => b.file === lastRead.bookFile)
    : null;

  const hPad = wp(4);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.barStyle} backgroundColor={theme.primary} />

      <FlatList
        data={favorites}
        keyExtractor={(item, i) => `${item.bookFile}-${item.chapter}-${item.n}-${i}`}
        ListHeaderComponent={
          <View>
            {/* Last read */}
            {lastRead && lastReadEntry && (
              <AnimatedPressable
                style={[styles.lastReadCard, { backgroundColor: theme.card, margin: scale(12), padding: scale(14), borderRadius: scale(14), gap: scale(10) }]}
                onPress={() => openChapter(lastRead.bookFile, lastRead.chapter, lastRead.verse)}
                scaleDown={0.97}>
                <Ionicons name="time-outline" size={scale(22)} color={theme.primary} />
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardLabel, { color: theme.textSecondary, fontSize: fontScale(11) }]}>
                    Farany novakiana
                  </Text>
                  <Text style={[styles.cardTitle, { color: theme.text, fontSize: fontScale(15) }]}>
                    {lastReadEntry.name} {lastRead.chapter}:{lastRead.verse}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={scale(18)} color={theme.textSecondary} />
              </AnimatedPressable>
            )}

            {/* Pinned chapters */}
            <Text style={[styles.sectionTitle, { color: theme.text, fontSize: fontScale(17), marginHorizontal: hPad }]}>
              Toko epinglina ({pins.length})
            </Text>

            {pins.length === 0 ? (
              <View style={[styles.emptySmall, { marginHorizontal: hPad }]}>
                <Text style={[styles.emptySmallText, { color: theme.textSecondary, fontSize: fontScale(13) }]}>
                  Tsy mbola misy toko epinglina
                </Text>
              </View>
            ) : (
              <View style={{ marginBottom: scale(8) }}>
                {pins.map((pin, i) => {
                  const entry = manifest.books.find(b => b.file === pin.bookFile);
                  if (!entry) return null;
                  return (
                    <AnimatedPressable
                      key={`${pin.bookFile}-${pin.chapter}`}
                      style={[styles.pinItem, { backgroundColor: theme.card, borderBottomColor: theme.border, paddingHorizontal: hPad }]}
                      onPress={() => openChapter(pin.bookFile, pin.chapter, pin.verse)}
                      onLongPress={() => handleRemovePin(pin)}
                      scaleDown={0.98}>
                      <Ionicons name="bookmark" size={scale(18)} color={theme.primary} />
                      <View style={styles.pinInfo}>
                        <Text style={[styles.pinName, { color: theme.text, fontSize: fontScale(15) }]}>
                          {entry.name} — Toko {pin.chapter}
                        </Text>
                        {entry.translation && (
                          <Text style={[styles.pinSub, { color: theme.textSecondary, fontSize: fontScale(12) }]}>
                            {entry.translation}
                          </Text>
                        )}
                      </View>
                      <Ionicons name="chevron-forward" size={scale(16)} color={theme.border} />
                    </AnimatedPressable>
                  );
                })}
              </View>
            )}

            {/* Favorites header */}
            <Text style={[styles.sectionTitle, { color: theme.text, fontSize: fontScale(17), marginHorizontal: hPad, marginTop: scale(8) }]}>
              Andininy tiana ({favorites.length})
            </Text>

            {favorites.length === 0 && (
              <View style={styles.emptyState}>
                <Ionicons name="heart-outline" size={scale(48)} color={theme.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.textSecondary, fontSize: fontScale(14) }]}>
                  Tsy mbola misy andininy tiana
                </Text>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <AnimatedPressable
            style={[styles.favItem, { backgroundColor: theme.card, borderBottomColor: theme.border, paddingHorizontal: hPad }]}
            onPress={() => openChapter(item.bookFile, item.chapter, item.n)}
            onLongPress={() => handleRemoveFav(item)}
            scaleDown={0.98}>
            <View style={styles.favContent}>
              <Text style={[styles.favRef, { color: theme.primary, fontSize: fontScale(14) }]}>
                {item.bookName} {item.chapter}:{item.n}
              </Text>
              <SacredText
                text={item.text}
                size={fontSize - 2}
                color={theme.text}
                style={{ marginTop: 4 }}
              />
            </View>
            <Ionicons name="heart" size={scale(18)} color="#e74c3c" />
          </AnimatedPressable>
        )}
        contentContainerStyle={{ paddingBottom: scale(24) }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lastReadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  cardInfo: { flex: 1 },
  cardLabel: { fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardTitle: { fontWeight: '700', marginTop: 2 },
  sectionTitle: { fontWeight: '800', marginBottom: scale(8), marginTop: scale(12) },
  emptySmall: { paddingVertical: scale(12) },
  emptySmallText: { fontStyle: 'italic' },
  pinItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scale(12),
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: scale(10),
    minHeight: 48,
  },
  pinInfo: { flex: 1 },
  pinName: { fontWeight: '600' },
  pinSub: { marginTop: 1 },
  emptyState: { alignItems: 'center', marginTop: scale(40), marginBottom: scale(16) },
  emptyText: { marginTop: scale(10) },
  favItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scale(12),
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
  },
  favContent: { flex: 1 },
  favRef: { fontWeight: '700' },
});
