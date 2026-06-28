import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  StatusBar,
  Animated,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { BOOKS } from '../data/booksIndex';
import manifest from '../data/manifest';
import { Book, Chapter, Item, Verse } from '../data/types';
import { SacredText } from '../components/SacredText';
import { saveLastRead, isPinned as checkPinned, addPin, removePin } from '../store/bookmarks';
import { addFavorite, removeFavorite, getFavorites } from '../store/favorites';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { VersePickerModal } from '../components/VersePickerModal';
import { scale, fontScale, wp } from '../utils/responsive';
import * as Clipboard from 'expo-clipboard';

type Props = NativeStackScreenProps<{
  ChapterReader: { bookFile: string; chapterIndex: number; verse?: number };
}>;

export default function ChapterReaderScreen({ route, navigation }: Props) {
  const { bookFile, chapterIndex: initialChapterIndex, verse: targetVerse } = route.params as {
    bookFile: string;
    chapterIndex: number;
    verse?: number;
  };
  const { theme, fontSize, setFontSize, showNotes } = useTheme();

  const book: Book = useMemo(() => BOOKS[bookFile], [bookFile]);
  const bookEntry = useMemo(
    () => manifest.books.find(b => b.file === bookFile)!,
    [bookFile]
  );

  const [chapterIndex, setChapterIndex] = useState(initialChapterIndex);
  const chapter: Chapter = book.chapters[chapterIndex];
  const flatListRef = useRef<FlatList>(null);

  const verses = useMemo(
    () => chapter.items.filter((it): it is Verse => it.type === 'verse'),
    [chapter]
  );
  const verseNumbers = useMemo(() => verses.map(v => v.n), [verses]);
  const minVerse = verseNumbers.length > 0 ? Math.min(...verseNumbers) : 1;
  const maxVerse = verseNumbers.length > 0 ? Math.max(...verseNumbers) : 1;

  const [rangeStart, setRangeStart] = useState(minVerse);
  const [rangeEnd, setRangeEnd] = useState(maxVerse);
  const [isPinned, setIsPinned] = useState(false);
  const [highlightVerse, setHighlightVerse] = useState<number | undefined>(targetVerse);
  const [pickerMode, setPickerMode] = useState<'start' | 'end' | null>(null);
  const [controlExpanded, setControlExpanded] = useState(false);
  const [favoriteVerses, setFavoriteVerses] = useState<Set<number>>(new Set());

  const pinScale = useRef(new Animated.Value(1)).current;

  // Load favorites for current chapter
  useEffect(() => {
    getFavorites().then(favs => {
      const set = new Set<number>();
      for (const f of favs) {
        if (f.bookFile === bookFile && f.chapter === chapter.number) {
          set.add(f.n);
        }
      }
      setFavoriteVerses(set);
    });
  }, [bookFile, chapter.number]);

  useEffect(() => {
    setRangeStart(minVerse);
    setRangeEnd(maxVerse);
  }, [minVerse, maxVerse]);

  // Auto-save reading position (silent, no pin)
  useEffect(() => {
    saveLastRead({ bookFile, chapter: chapter.number, verse: minVerse });
  }, [bookFile, chapter.number, minVerse]);

  // Check if THIS chapter is explicitly pinned
  useEffect(() => {
    checkPinned(bookFile, chapter.number).then(setIsPinned);
  }, [bookFile, chapter.number]);

  useEffect(() => {
    if (targetVerse && highlightVerse) {
      const timer = setTimeout(() => setHighlightVerse(undefined), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const filteredItems = useMemo(() => {
    return chapter.items.filter(item => {
      if (item.type === 'verse') {
        return item.n >= rangeStart && item.n <= rangeEnd;
      }
      if (item.type === 'note') return showNotes;
      return true;
    });
  }, [chapter.items, rangeStart, rangeEnd, showNotes]);

  const isFiltered = rangeStart !== minVerse || rangeEnd !== maxVerse;

  const headerTitle = `${book.name}${bookEntry.translation ? ` (${bookEntry.translation})` : ''} ${chapter.number}`;

  useEffect(() => {
    navigation.setOptions({
      title: headerTitle,
      headerRight: () => (
        <TouchableOpacity
          onPress={handlePin}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Animated.View style={{ transform: [{ scale: pinScale }] }}>
            <Ionicons
              name={isPinned ? 'bookmark' : 'bookmark-outline'}
              size={scale(24)}
              color="#FFF"
            />
          </Animated.View>
        </TouchableOpacity>
      ),
    });
  }, [headerTitle, isPinned]);

  const handlePin = useCallback(async () => {
    Animated.sequence([
      Animated.spring(pinScale, { toValue: 1.4, useNativeDriver: true, speed: 50 }),
      Animated.spring(pinScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 12 }),
    ]).start();

    if (isPinned) {
      await removePin(bookFile, chapter.number);
      setIsPinned(false);
    } else {
      await addPin({
        bookFile,
        chapter: chapter.number,
        verse: rangeStart,
      });
      setIsPinned(true);
    }
  }, [isPinned, bookFile, chapter.number, rangeStart]);

  const navigateChapter = useCallback(
    (dir: -1 | 1) => {
      let newIndex = chapterIndex + dir;
      let newBookFile = bookFile;
      let newBook = book;

      if (newIndex < 0) {
        const currentBookIdx = manifest.books.findIndex(b => b.file === bookFile);
        if (currentBookIdx > 0) {
          const prevEntry = manifest.books[currentBookIdx - 1];
          newBookFile = prevEntry.file;
          newBook = BOOKS[newBookFile];
          newIndex = newBook.chapters.length - 1;
        } else {
          return;
        }
      } else if (newIndex >= newBook.chapters.length) {
        const currentBookIdx = manifest.books.findIndex(b => b.file === bookFile);
        if (currentBookIdx < manifest.books.length - 1) {
          const nextEntry = manifest.books[currentBookIdx + 1];
          newBookFile = nextEntry.file;
          newBook = BOOKS[newBookFile];
          newIndex = 0;
        } else {
          return;
        }
      }

      if (newBookFile !== bookFile) {
        navigation.replace('ChapterReader' as any, {
          bookFile: newBookFile,
          chapterIndex: newIndex,
        });
      } else {
        setChapterIndex(newIndex);
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      }
    },
    [chapterIndex, bookFile, book, navigation]
  );

  const handleVerseLongPress = useCallback(
    (item: Verse) => {
      const ref = `${book.name} ${chapter.number}:${item.n}`;
      const plainText = item.text.replace(/⟦YHWH⟧/g, 'YHWH').replace(/⟦MASHIAH⟧/g, 'MASHIAH');
      const shareText = `${ref} — ${plainText}`;
      const isFav = favoriteVerses.has(item.n);

      Alert.alert(ref, '', [
        {
          text: isFav ? 'Esory amin\'ny tiana' : 'Ampidiro amin\'ny tiana',
          onPress: async () => {
            if (isFav) {
              await removeFavorite(bookFile, chapter.number, item.n);
              setFavoriteVerses(prev => { const s = new Set(prev); s.delete(item.n); return s; });
            } else {
              await addFavorite({
                bookName: book.name,
                translation: bookEntry.translation,
                chapter: chapter.number,
                n: item.n,
                text: item.text,
                bookFile,
              });
              setFavoriteVerses(prev => new Set(prev).add(item.n));
            }
          },
        },
        {
          text: 'Partager',
          onPress: () => Share.share({ message: shareText }),
        },
        {
          text: 'Copier',
          onPress: () => {
            if (Clipboard && Clipboard.setStringAsync) {
              Clipboard.setStringAsync(shareText);
            }
          },
        },
        { text: 'Annuler', style: 'cancel' },
      ]);
    },
    [book.name, chapter.number, bookFile, bookEntry.translation, favoriteVerses]
  );

  const highlightAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (highlightVerse) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(highlightAnim, { toValue: 0.3, duration: 600, useNativeDriver: true }),
          Animated.timing(highlightAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]),
        { iterations: 3 }
      ).start(() => setHighlightVerse(undefined));
    }
  }, [highlightVerse]);

  const hPad = wp(4);

  const startOptions = useMemo(() => verseNumbers.filter(n => n <= rangeEnd), [verseNumbers, rangeEnd]);
  const endOptions = useMemo(() => verseNumbers.filter(n => n >= rangeStart), [verseNumbers, rangeStart]);

  const renderItem = useCallback(
    ({ item }: { item: Item }) => {
      if (item.type === 'heading') {
        return (
          <View style={[styles.headingContainer, { borderLeftColor: theme.primary, paddingLeft: scale(12), borderLeftWidth: scale(3) }]}>
            <SacredText text={item.text} size={fontSize} color={theme.text} bold />
          </View>
        );
      }
      if (item.type === 'note') {
        return (
          <View style={[styles.noteContainer, { backgroundColor: theme.primary + '08', borderRadius: scale(8), gap: scale(6), paddingVertical: scale(6), paddingHorizontal: scale(10) }]}>
            <Ionicons name="information-circle-outline" size={scale(14)} color={theme.textSecondary} style={{ marginTop: 4 }} />
            <SacredText text={item.text} size={fontSize - 2} color={theme.textSecondary} italic />
          </View>
        );
      }
      const isHighlighted = highlightVerse === item.n;
      const isFav = favoriteVerses.has(item.n);
      return (
        <AnimatedPressable
          onLongPress={() => handleVerseLongPress(item)}
          style={[
            styles.verseContainer,
            { gap: scale(6), paddingVertical: scale(4), paddingHorizontal: scale(4), borderRadius: scale(8) },
            isHighlighted && { backgroundColor: theme.primary + '18' },
            isFav && { backgroundColor: '#e74c3c10' },
          ]}
          scaleDown={0.99}>
          {isHighlighted && (
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: theme.primary + '15', borderRadius: scale(8), opacity: highlightAnim },
              ]}
            />
          )}
          <View style={{ alignItems: 'center', minWidth: scale(22) }}>
            <Text
              style={[
                styles.verseNumber,
                { color: isFav ? '#e74c3c' : theme.verseNumber, fontSize: fontSize * 0.65 },
              ]}>
              {item.n}
            </Text>
            {isFav && (
              <Ionicons name="heart" size={scale(10)} color="#e74c3c" style={{ marginTop: 2 }} />
            )}
          </View>
          <View style={styles.verseTextWrap}>
            <SacredText text={item.text} size={fontSize} color={theme.text} />
          </View>
        </AnimatedPressable>
      );
    },
    [fontSize, theme, highlightVerse, handleVerseLongPress, highlightAnim, favoriteVerses]
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.barStyle} backgroundColor={theme.primary} />

      {/* Control card — compact by default, expandable */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setControlExpanded(prev => !prev)}
        style={[styles.controlCard, { backgroundColor: theme.card, marginHorizontal: scale(12), marginTop: scale(6), borderRadius: scale(14) }]}>
        {/* Compact header — always visible */}
        <View style={[styles.controlHeader, { paddingHorizontal: scale(12), paddingVertical: scale(8) }]}>
          <View style={[styles.chapterIcon, { backgroundColor: theme.primary + '15', width: scale(34), height: scale(34), borderRadius: scale(10) }]}>
            <Text style={[styles.chapterIconText, { color: theme.primary, fontSize: fontScale(15) }]}>
              {chapter.number}
            </Text>
          </View>
          <View style={{ flex: 1, marginLeft: scale(8) }}>
            <Text style={[styles.controlTitle, { color: theme.text, fontSize: fontScale(14) }]} numberOfLines={1}>
              {book.name} {bookEntry.translation ? `(${bookEntry.translation})` : ''}
            </Text>
          </View>
          {isFiltered && (
            <View style={[styles.filteredBadge, { backgroundColor: theme.primary + '20', paddingHorizontal: scale(6), paddingVertical: scale(2), borderRadius: scale(6) }]}>
              <Text style={{ color: theme.primary, fontSize: fontScale(10), fontWeight: '700' }}>{rangeStart}–{rangeEnd}</Text>
            </View>
          )}
          <Ionicons
            name={controlExpanded ? 'chevron-up' : 'options-outline'}
            size={scale(18)}
            color={theme.textSecondary}
            style={{ marginLeft: scale(8) }}
          />
        </View>

        {/* Expanded controls */}
        {controlExpanded && (
          <View>
            {/* Font size slider */}
            <View style={[styles.fontRow, { paddingHorizontal: scale(12), paddingBottom: scale(8), gap: scale(8) }]}>
              <View style={[styles.fontIcon, { backgroundColor: theme.primary + '12', width: scale(26), height: scale(26), borderRadius: scale(7) }]}>
                <Text style={[styles.fontIconText, { color: theme.primary, fontSize: fontScale(11) }]}>Aa</Text>
              </View>
              <Slider
                style={styles.slider}
                minimumValue={14}
                maximumValue={32}
                step={1}
                value={fontSize}
                onValueChange={setFontSize}
                minimumTrackTintColor={theme.primary}
                maximumTrackTintColor={theme.border}
                thumbTintColor={theme.primary}
              />
              <View style={[styles.fontBadge, { backgroundColor: theme.primary + '12', paddingHorizontal: scale(8), paddingVertical: scale(3), borderRadius: scale(8) }]}>
                <Text style={[styles.fontBadgeText, { color: theme.primary, fontSize: fontScale(13) }]}>{fontSize}</Text>
              </View>
            </View>

            {/* Verse range selector */}
            <View style={[styles.rangeRow, { paddingHorizontal: scale(12), paddingBottom: scale(10), gap: scale(8) }]}>
              <Text style={[styles.rangeLabel, { color: theme.textSecondary, fontSize: fontScale(11) }]}>Andininy:</Text>
              <AnimatedPressable
                style={[styles.rangePill, { backgroundColor: theme.primary + '12', paddingHorizontal: scale(14), paddingVertical: scale(6), borderRadius: scale(10) }]}
                onPress={() => setPickerMode('start')}
                scaleDown={0.93}>
                <Text style={[styles.rangeValue, { color: theme.primary, fontSize: fontScale(15) }]}>{rangeStart}</Text>
              </AnimatedPressable>
              <Ionicons name="arrow-forward" size={scale(14)} color={theme.textSecondary} />
              <AnimatedPressable
                style={[styles.rangePill, { backgroundColor: theme.primary + '12', paddingHorizontal: scale(14), paddingVertical: scale(6), borderRadius: scale(10) }]}
                onPress={() => setPickerMode('end')}
                scaleDown={0.93}>
                <Text style={[styles.rangeValue, { color: theme.primary, fontSize: fontScale(15) }]}>{rangeEnd}</Text>
              </AnimatedPressable>
              {isFiltered && (
                <AnimatedPressable
                  style={[styles.resetBtn, { backgroundColor: theme.textSecondary + '15', paddingHorizontal: scale(10), paddingVertical: scale(5), borderRadius: scale(8) }]}
                  onPress={() => { setRangeStart(minVerse); setRangeEnd(maxVerse); }}
                  scaleDown={0.9}>
                  <Ionicons name="refresh" size={scale(14)} color={theme.textSecondary} />
                  <Text style={[styles.resetText, { color: theme.textSecondary, fontSize: fontScale(11) }]}>Rehetra</Text>
                </AnimatedPressable>
              )}
            </View>
          </View>
        )}
      </TouchableOpacity>

      {/* Verse picker modals */}
      <VersePickerModal
        visible={pickerMode === 'start'}
        title="Manomboka amin'ny"
        options={startOptions}
        selected={rangeStart}
        onSelect={setRangeStart}
        onClose={() => setPickerMode(null)}
      />
      <VersePickerModal
        visible={pickerMode === 'end'}
        title="Hatramin'ny"
        options={endOptions}
        selected={rangeEnd}
        onSelect={setRangeEnd}
        onClose={() => setPickerMode(null)}
      />

      {/* Verses list */}
      <FlatList
        ref={flatListRef}
        data={filteredItems}
        keyExtractor={(item, i) => {
          if (item.type === 'verse') return `v-${item.n}`;
          if (item.type === 'heading') return `h-${i}`;
          return `n-${i}`;
        }}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: hPad, paddingBottom: scale(16), paddingTop: scale(8) }}
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        removeClippedSubviews
        maxToRenderPerBatch={15}
        windowSize={10}
      />

      {/* Navigation bar */}
      <View style={[styles.navBar, { backgroundColor: theme.card, borderTopColor: theme.border, paddingBottom: scale(12), paddingTop: scale(10), paddingHorizontal: scale(12) }]}>
        <AnimatedPressable
          style={[styles.navBtn, { backgroundColor: theme.primary + '10', paddingVertical: scale(10), paddingHorizontal: scale(16), borderRadius: scale(12), gap: scale(4) }]}
          onPress={() => navigateChapter(-1)}
          scaleDown={0.92}>
          <Ionicons name="chevron-back" size={scale(20)} color={theme.primary} />
          <Text style={[styles.navBtnText, { color: theme.primary, fontSize: fontScale(14) }]}>Aloha</Text>
        </AnimatedPressable>

        <View style={[styles.navCenter, { backgroundColor: theme.primary + '10', width: scale(40), height: scale(40), borderRadius: scale(12) }]}>
          <Text style={[styles.navChapter, { color: theme.primary, fontSize: fontScale(16) }]}>{chapter.number}</Text>
        </View>

        <AnimatedPressable
          style={[styles.navBtn, { backgroundColor: theme.primary + '10', paddingVertical: scale(10), paddingHorizontal: scale(16), borderRadius: scale(12), gap: scale(4) }]}
          onPress={() => navigateChapter(1)}
          scaleDown={0.92}>
          <Text style={[styles.navBtnText, { color: theme.primary, fontSize: fontScale(14) }]}>Manaraka</Text>
          <Ionicons name="chevron-forward" size={scale(20)} color={theme.primary} />
        </AnimatedPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  controlCard: {
    marginBottom: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  controlHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  chapterIcon: { justifyContent: 'center', alignItems: 'center' },
  chapterIconText: { fontWeight: '800' },
  controlTitle: { fontWeight: '700' },
  controlSub: { marginTop: 1 },
  fontRow: { flexDirection: 'row', alignItems: 'center' },
  fontIcon: { justifyContent: 'center', alignItems: 'center' },
  fontIconText: { fontWeight: '800' },
  slider: { flex: 1, height: 36 },
  fontBadge: {},
  fontBadgeText: { fontWeight: '700' },
  rangeRow: { flexDirection: 'row', alignItems: 'center' },
  rangeLabel: { fontWeight: '600' },
  rangePill: { minHeight: 36, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  rangeValue: { fontWeight: '800' },
  filteredBadge: {},
  resetBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 },
  resetText: { fontWeight: '600' },
  headingContainer: { marginTop: scale(22), marginBottom: scale(10) },
  noteContainer: { flexDirection: 'row', marginVertical: 4 },
  verseContainer: { flexDirection: 'row', marginBottom: 2 },
  verseNumber: { fontWeight: '800', marginTop: 6, textAlign: 'right' },
  verseTextWrap: { flex: 1 },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: scale(8),
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: scale(10),
    minHeight: 48,
  },
  navBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  navBtnText: { fontWeight: '700' },
  navCenter: { justifyContent: 'center', alignItems: 'center' },
  navChapter: { fontWeight: '800' },
});
