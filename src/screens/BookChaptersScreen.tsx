import React, { useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  StatusBar,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { BOOKS } from '../data/booksIndex';
import { BookEntry, Book, Chapter } from '../data/types';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { scale, fontScale, chapterGridColumns, chapterCellSize, wp } from '../utils/responsive';

type Props = NativeStackScreenProps<{
  BookChapters: { bookEntry: BookEntry };
  ChapterReader: { bookFile: string; chapterIndex: number };
}>;

export default function BookChaptersScreen({ route, navigation }: Props) {
  const { bookEntry } = route.params as { bookEntry: BookEntry };
  const { theme } = useTheme();

  const book: Book = useMemo(() => BOOKS[bookEntry.file], [bookEntry.file]);
  const chapters = book.chapters;
  const numCols = chapterGridColumns();
  const cellSize = chapterCellSize();

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerSlide = useRef(new Animated.Value(-15)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.spring(headerSlide, {
        toValue: 0,
        useNativeDriver: true,
        speed: 14,
        bounciness: 6,
      }),
    ]).start();
  }, []);

  const renderChapter = ({ item, index }: { item: Chapter; index: number }) => (
    <AnimatedPressable
      style={[
        styles.chapterCell,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          width: cellSize,
          height: cellSize,
          borderRadius: scale(16),
        },
      ]}
      onPress={() =>
        navigation.navigate('ChapterReader' as any, {
          bookFile: bookEntry.file,
          chapterIndex: index,
        })
      }
      scaleDown={0.9}>
      <Text style={[styles.chapterNumber, { color: theme.primary, fontSize: fontScale(18) }]}>
        {item.number}
      </Text>
    </AnimatedPressable>
  );

  const hPad = wp(4);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.barStyle} backgroundColor={theme.primary} />
      <Animated.View
        style={[
          styles.header,
          {
            backgroundColor: theme.card,
            opacity: headerOpacity,
            transform: [{ translateY: headerSlide }],
            paddingVertical: scale(18),
            paddingHorizontal: hPad,
          },
        ]}>
        <View style={[styles.headerIcon, { backgroundColor: theme.primary + '15', width: scale(52), height: scale(52), borderRadius: scale(16) }]}>
          <Ionicons name="book-outline" size={scale(26)} color={theme.primary} />
        </View>
        <Text style={[styles.bookName, { color: theme.text, fontSize: fontScale(21) }]}>{bookEntry.name}</Text>
        {bookEntry.translation && (
          <Text style={[styles.translation, { color: theme.textSecondary, fontSize: fontScale(14) }]}>
            {bookEntry.translation}
          </Text>
        )}
        <View style={[styles.chapterBadge, { backgroundColor: theme.primary + '12', paddingHorizontal: scale(14), paddingVertical: scale(5), borderRadius: scale(12), marginTop: scale(10) }]}>
          <Text style={[styles.chapterCount, { color: theme.primary, fontSize: fontScale(13) }]}>
            {chapters.length} toko
          </Text>
        </View>
      </Animated.View>
      <FlatList
        data={chapters}
        keyExtractor={(item) => String(item.number)}
        renderItem={renderChapter}
        numColumns={numCols}
        key={`grid-${numCols}`}
        columnWrapperStyle={[styles.row, { gap: scale(10) }]}
        contentContainerStyle={{ padding: scale(12), paddingBottom: scale(24) }}
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        removeClippedSubviews
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    alignItems: 'center',
    marginBottom: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  headerIcon: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: scale(10),
  },
  bookName: { fontWeight: '800' },
  translation: { marginTop: 3, fontWeight: '400' },
  chapterBadge: {},
  chapterCount: { fontWeight: '700' },
  row: { justifyContent: 'flex-start', marginBottom: scale(10) },
  chapterCell: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    minHeight: 44,
    minWidth: 44,
  },
  chapterNumber: { fontWeight: '800' },
});
