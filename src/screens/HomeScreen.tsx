import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  StyleSheet,
  Image,
  StatusBar,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import manifest from '../data/manifest';
import { BookEntry, Bookmark } from '../data/types';
import { getBookmark } from '../store/bookmarks';
import { BOOKS } from '../data/booksIndex';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { scale, fontScale, wp } from '../utils/responsive';

type HomeStackParamList = {
  Home: undefined;
  BookChapters: { bookEntry: BookEntry };
  ChapterReader: { bookFile: string; chapterIndex: number; verse?: number };
  Settings: undefined;
};

const SECTION_LABELS: Record<string, string> = {
  tanakh: 'Tanakh',
  deuterocanonical: 'Deutérocanonique',
  brit_hadashah: 'Brit Hadashah',
};

const SECTION_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  tanakh: 'book',
  deuterocanonical: 'library',
  brit_hadashah: 'sparkles',
};

function FadeInView({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {children}
    </Animated.View>
  );
}

function normalize(str: string): string {
  return str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export default function HomeScreen() {
  const { theme, showDeutero } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const [bookmark, setBookmark] = useState<Bookmark | null>(null);
  const [search, setSearch] = useState('');

  useFocusEffect(
    useCallback(() => {
      getBookmark().then(setBookmark);
    }, [])
  );

  const allBooks = showDeutero
    ? manifest.books
    : manifest.books.filter(b => b.section !== 'deuterocanonical');

  const filteredBooks = useMemo(() => {
    if (!search.trim()) return allBooks;
    const q = normalize(search.trim());
    return allBooks.filter(b =>
      normalize(b.name).includes(q) ||
      (b.translation && normalize(b.translation).includes(q))
    );
  }, [allBooks, search]);

  const isSearching = search.trim().length > 0;

  const flatData: ({ type: 'section'; title: string; section: string } | { type: 'book'; entry: BookEntry })[] = [];
  if (isSearching) {
    for (const b of filteredBooks) {
      flatData.push({ type: 'book', entry: b });
    }
  } else {
    let currentSection = '';
    for (const book of filteredBooks) {
      if (book.section !== currentSection) {
        currentSection = book.section;
        flatData.push({ type: 'section', title: SECTION_LABELS[book.section], section: book.section });
      }
      flatData.push({ type: 'book', entry: book });
    }
  }

  const handleContinue = () => {
    if (!bookmark) return;
    const bookEntry = manifest.books.find(b => b.file === bookmark.bookFile);
    if (!bookEntry) return;
    const bookData = BOOKS[bookmark.bookFile];
    if (!bookData) return;
    const chapterIndex = bookData.chapters.findIndex(
      (c: any) => c.number === bookmark.chapter
    );
    navigation.navigate('ChapterReader', {
      bookFile: bookmark.bookFile,
      chapterIndex: chapterIndex >= 0 ? chapterIndex : 0,
      verse: bookmark.verse,
    });
  };

  const hPad = wp(4);

  const renderItem = ({ item }: { item: typeof flatData[0] }) => {
    if (item.type === 'section') {
      return (
        <View style={[styles.sectionHeader, { backgroundColor: theme.primary + '10', paddingHorizontal: hPad }]}>
          <View style={[styles.sectionIcon, { backgroundColor: theme.primary + '20', width: scale(28), height: scale(28), borderRadius: scale(8) }]}>
            <Ionicons
              name={SECTION_ICONS[item.section] || 'book'}
              size={scale(15)}
              color={theme.primary}
            />
          </View>
          <Text style={[styles.sectionTitle, { color: theme.primary, fontSize: fontScale(13) }]}>{item.title}</Text>
          <View style={[styles.sectionLine, { backgroundColor: theme.primary + '30' }]} />
        </View>
      );
    }
    const b = item.entry;
    return (
      <AnimatedPressable
        style={[styles.bookItem, { backgroundColor: theme.card, borderBottomColor: theme.border, paddingHorizontal: hPad }]}
        onPress={() => navigation.navigate('BookChapters', { bookEntry: b })}
        scaleDown={0.98}>
        <View style={[styles.bookOrderBadge, { backgroundColor: theme.primary + '12', width: scale(32), height: scale(32), borderRadius: scale(10) }]}>
          <Text style={[styles.bookOrder, { color: theme.primary, fontSize: fontScale(12) }]}>{b.order}</Text>
        </View>
        <View style={styles.bookInfo}>
          <Text style={[styles.bookName, { color: theme.text, fontSize: fontScale(15) }]}>{b.name}</Text>
          {b.translation && (
            <Text style={[styles.bookTranslation, { color: theme.textSecondary, fontSize: fontScale(12) }]}>
              {b.translation}
            </Text>
          )}
        </View>
        <View style={[styles.chapBadge, { backgroundColor: theme.primary + '10', paddingHorizontal: scale(8), paddingVertical: scale(3), borderRadius: scale(8) }]}>
          <Text style={[styles.chapBadgeText, { color: theme.primary, fontSize: fontScale(11) }]}>{b.chapters}</Text>
        </View>
        <Ionicons name="chevron-forward" size={scale(18)} color={theme.border} />
      </AnimatedPressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.barStyle} backgroundColor={theme.primary} />
      <FlatList
        data={flatData}
        keyExtractor={(item) =>
          item.type === 'section' ? `s-${item.title}` : `b-${item.entry.order}`
        }
        renderItem={renderItem}
        ListHeaderComponent={
          <View>
            <FadeInView delay={0}>
              <View style={[styles.heroCard, { backgroundColor: theme.card, margin: hPad, padding: scale(22), borderRadius: scale(20) }]}>
                <Image
                  source={require('../../assets/logoBaiboly.png')}
                  style={{ width: scale(110), height: scale(110), marginBottom: scale(8), borderRadius: scale(55) }}
                  resizeMode="cover"
                />
                <Text style={[styles.heroTitle, { color: theme.text, fontSize: fontScale(21) }]}>
                  BAIBOLY MANÀNA FINOANA
                </Text>
                <Text style={[styles.heroEdition, { color: theme.primary, fontSize: fontScale(12) }]}>
                  Sacred Name Edition
                </Text>
                <View style={[styles.statsRow, { gap: scale(10), marginTop: scale(18) }]}>
                  {[
                    { n: manifest.meta.books, l: 'boky' },
                    { n: manifest.meta.chapters, l: 'toko' },
                    { n: manifest.meta.verses, l: 'andininy' },
                  ].map(({ n, l }) => (
                    <View key={l} style={[styles.statItem, { backgroundColor: theme.primary + '10', borderRadius: scale(12), paddingVertical: scale(10) }]}>
                      <Text style={[styles.statNumber, { color: theme.primary, fontSize: fontScale(19) }]}>{n}</Text>
                      <Text style={[styles.statLabel, { color: theme.textSecondary, fontSize: fontScale(11) }]}>{l}</Text>
                    </View>
                  ))}
                </View>
                <View style={[styles.badgeRow, { marginTop: scale(14), gap: scale(8) }]}>
                  {[
                    { icon: 'cloud-offline-outline' as const, label: 'Offline' },
                    { icon: 'search-outline' as const, label: 'Recherche' },
                    { icon: 'bookmark-outline' as const, label: 'Epingler' },
                  ].map(({ icon, label }) => (
                    <View key={label} style={[styles.badge, { backgroundColor: theme.primary + '15', paddingHorizontal: scale(10), paddingVertical: scale(5), borderRadius: scale(20) }]}>
                      <Ionicons name={icon} size={scale(13)} color={theme.primary} />
                      <Text style={[styles.badgeText, { color: theme.primary, fontSize: fontScale(11) }]}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </FadeInView>

            {bookmark && (
              <FadeInView delay={100}>
                <AnimatedPressable
                  style={[styles.continueBtn, { backgroundColor: theme.primary, marginHorizontal: hPad, padding: scale(14), borderRadius: scale(16), gap: scale(12) }]}
                  onPress={handleContinue}
                  scaleDown={0.97}>
                  <View style={[styles.continueBtnIcon, { width: scale(38), height: scale(38), borderRadius: scale(12) }]}>
                    <Ionicons name="book" size={scale(20)} color="#FFF" />
                  </View>
                  <View style={styles.continueBtnContent}>
                    <Text style={[styles.continueBtnTitle, { fontSize: fontScale(15) }]}>Hanohy famakiana</Text>
                    <Text style={[styles.continueBtnSub, { fontSize: fontScale(12) }]}>
                      {manifest.books.find(b => b.file === bookmark.bookFile)?.name || ''}{' '}
                      {bookmark.chapter}:{bookmark.verse}
                    </Text>
                  </View>
                  <Ionicons name="arrow-forward-circle" size={scale(26)} color="rgba(255,255,255,0.7)" />
                </AnimatedPressable>
              </FadeInView>
            )}

            <FadeInView delay={200}>
              <Text style={[styles.listTitle, { color: theme.text, fontSize: fontScale(19), marginHorizontal: hPad }]}>
                Lisitry ny Boky rehetra
              </Text>
              <View style={[styles.searchBar, { backgroundColor: theme.card, marginHorizontal: hPad, paddingHorizontal: scale(12), paddingVertical: scale(8), borderRadius: scale(12), gap: scale(8) }]}>
                <Ionicons name="search" size={scale(18)} color={theme.textSecondary} />
                <TextInput
                  style={[styles.searchInput, { color: theme.text, fontSize: fontScale(15) }]}
                  placeholder="Tadiavo boky…"
                  placeholderTextColor={theme.textSecondary}
                  value={search}
                  onChangeText={setSearch}
                  autoCorrect={false}
                  returnKeyType="search"
                />
                {search.length > 0 && (
                  <AnimatedPressable onPress={() => setSearch('')} scaleDown={0.85}>
                    <Ionicons name="close-circle" size={scale(18)} color={theme.textSecondary} />
                  </AnimatedPressable>
                )}
              </View>
              {isSearching && (
                <Text style={[styles.searchCount, { color: theme.textSecondary, fontSize: fontScale(13), marginHorizontal: hPad }]}>
                  {filteredBooks.length} boky hita
                </Text>
              )}
            </FadeInView>
          </View>
        }
        contentContainerStyle={{ paddingBottom: scale(24) }}
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        removeClippedSubviews
        maxToRenderPerBatch={20}
        windowSize={15}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroCard: {
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  heroImageWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: scale(14),
  },
  heroTitle: { fontWeight: '800', textAlign: 'center', letterSpacing: 0.5 },
  heroEdition: { fontWeight: '600', marginTop: 4, letterSpacing: 2, textTransform: 'uppercase' },
  statsRow: { flexDirection: 'row' },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: { fontWeight: '800' },
  statLabel: { marginTop: 2, fontWeight: '500' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: { fontWeight: '600' },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(18),
    elevation: 3,
    shadowColor: '#1B49A8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  continueBtnIcon: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueBtnContent: { flex: 1 },
  continueBtnTitle: { color: '#FFF', fontWeight: '700' },
  continueBtnSub: { color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  listTitle: {
    fontWeight: '800',
    marginBottom: scale(6),
    letterSpacing: 0.3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scale(10),
    marginTop: scale(6),
    gap: scale(8),
  },
  sectionIcon: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: { fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.5 },
  sectionLine: { flex: 1, height: 1, marginLeft: scale(8) },
  bookItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scale(12),
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: scale(12),
    minHeight: 48,
  },
  bookOrderBadge: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookOrder: { fontWeight: '700' },
  bookInfo: { flex: 1 },
  bookName: { fontWeight: '700' },
  bookTranslation: { marginTop: 2, fontWeight: '400' },
  chapBadge: {},
  chapBadgeText: { fontWeight: '700' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: scale(10),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  searchInput: { flex: 1, paddingVertical: scale(4) },
  searchCount: { fontWeight: '600', marginTop: scale(8) },
});
