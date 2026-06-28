import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme/ThemeProvider';
import manifest from '../data/manifest';
import { BOOKS } from '../data/booksIndex';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { scale, fontScale, wp } from '../utils/responsive';

interface SearchResult {
  bookFile: string;
  bookName: string;
  chapter: string;
  verse: number;
  text: string;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync('search_v2.db');
  return dbInstance;
}

function escapeSQL(val: string): string {
  return val.replace(/'/g, "''");
}

async function buildIndex(onProgress?: (pct: number) => void): Promise<void> {
  const db = await getDb();

  await db.execAsync(`DROP TABLE IF EXISTS verses;`);
  await db.execAsync(`
    CREATE VIRTUAL TABLE verses USING fts5(
      book_file, book_name, chapter, verse_num, text_plain,
      tokenize='unicode61 remove_diacritics 2'
    );
  `);

  const totalBooks = manifest.books.length;
  let processed = 0;

  for (const entry of manifest.books) {
    try {
      const book = BOOKS[entry.file];
      if (!book) { processed++; continue; }

      const rows: string[] = [];
      for (const ch of book.chapters) {
        for (const item of ch.items) {
          if (item.type === 'verse' || item.type === 'heading') {
            const plainText = item.text
              .replace(/⟦YHWH⟧/g, 'YHWH')
              .replace(/⟦MASHIAH⟧/g, 'MASHIAH');
            const verseNum = item.type === 'verse' ? item.n : 0;
            rows.push(
              `('${escapeSQL(entry.file)}', '${escapeSQL(entry.name)}', '${escapeSQL(String(ch.number))}', '${verseNum}', '${escapeSQL(plainText)}')`
            );
          }
        }
      }

      if (rows.length > 0) {
        const batchSize = 150;
        for (let i = 0; i < rows.length; i += batchSize) {
          const batch = rows.slice(i, i + batchSize);
          await db.execAsync(
            `INSERT INTO verses(book_file, book_name, chapter, verse_num, text_plain) VALUES ${batch.join(',')};`
          );
        }
      }
    } catch (e) {
      console.warn('Index build error for', entry.file, e);
    }

    processed++;
    onProgress?.(Math.round((processed / totalBooks) * 100));
  }

  await AsyncStorage.setItem('search.indexReady', 'v2');
}

async function ensureIndex(onProgress?: (pct: number) => void): Promise<void> {
  const db = await getDb();

  const flag = await AsyncStorage.getItem('search.indexReady');
  if (flag === 'v2') {
    try {
      const count = await db.getFirstAsync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM verses'
      );
      if (count && count.cnt > 1000) return;
    } catch {
      // table corrupted
    }
  }

  await buildIndex(onProgress);
}

export default function SearchScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [indexReady, setIndexReady] = useState(false);
  const [indexProgress, setIndexProgress] = useState(0);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hPad = wp(4);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await ensureIndex(pct => { if (!cancelled) setIndexProgress(pct); });
        if (!cancelled) setIndexReady(true);
      } catch (e) {
        console.warn('Index build failed:', e);
        if (!cancelled) setIndexReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const doSearch = useCallback(
    async (text: string) => {
      if (!text.trim() || !indexReady) {
        setResults([]);
        setSearched(false);
        return;
      }

      setLoading(true);
      setSearched(true);

      try {
        const db = await getDb();
        const sanitized = text.replace(/['";\-\\]/g, '').trim();

        if (!sanitized) {
          setResults([]);
          setLoading(false);
          return;
        }

        let rows: any[] = [];

        try {
          const terms = sanitized.split(/\s+/).filter(t => t.length > 0);
          const ftsQuery = terms.map(t => `"${t}"*`).join(' ');

          rows = await db.getAllAsync(
            `SELECT book_file, book_name, chapter, verse_num, text_plain
             FROM verses
             WHERE text_plain MATCH ?
             ORDER BY rank
             LIMIT 100`,
            [ftsQuery]
          );
        } catch {
          const like = `%${sanitized}%`;
          rows = await db.getAllAsync(
            `SELECT book_file, book_name, chapter, verse_num, text_plain
             FROM verses
             WHERE text_plain LIKE ?
             LIMIT 100`,
            [like]
          );
        }

        setResults(
          rows.map((r: any) => ({
            bookFile: r.book_file,
            bookName: r.book_name,
            chapter: r.chapter,
            verse: Number(r.verse_num),
            text: r.text_plain,
          }))
        );
      } catch (e) {
        console.warn('Search error:', e);
        setResults([]);
      }
      setLoading(false);
    },
    [indexReady]
  );

  const handleTextChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(text), 400);
  };

  const openResult = (item: SearchResult) => {
    const book = BOOKS[item.bookFile];
    if (!book) return;
    const chNum = isNaN(Number(item.chapter)) ? item.chapter : Number(item.chapter);
    const chapterIndex = book.chapters.findIndex((c: any) => c.number === chNum);
    navigation.navigate('HomeTab', {
      screen: 'ChapterReader',
      params: {
        bookFile: item.bookFile,
        chapterIndex: chapterIndex >= 0 ? chapterIndex : 0,
        verse: item.verse,
      },
    });
  };

  const getExcerpt = (text: string, term: string): string => {
    if (!term.trim()) return text.substring(0, 120) + (text.length > 120 ? '…' : '');
    const lower = text.toLowerCase();
    const termLower = term.toLowerCase().split(/\s+/)[0] || '';
    const idx = lower.indexOf(termLower);
    if (idx === -1) return text.substring(0, 120) + (text.length > 120 ? '…' : '');
    const start = Math.max(0, idx - 40);
    const end = Math.min(text.length, idx + term.length + 80);
    return (start > 0 ? '…' : '') + text.substring(start, end) + (end < text.length ? '…' : '');
  };

  if (!indexReady) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <StatusBar barStyle={theme.barStyle} backgroundColor={theme.primary} />
        <View style={[styles.progressContainer, { backgroundColor: theme.card, margin: scale(32), padding: scale(32), borderRadius: scale(20) }]}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.indexTitle, { color: theme.text, fontSize: fontScale(16) }]}>
            Fanamboarana ny fikarohana…
          </Text>
          <View style={[styles.progressBar, { backgroundColor: theme.border, height: scale(6), borderRadius: scale(3), marginTop: scale(16) }]}>
            <View
              style={[
                styles.progressFill,
                { backgroundColor: theme.primary, width: `${indexProgress}%`, borderRadius: scale(3) },
              ]}
            />
          </View>
          <Text style={[styles.indexPct, { color: theme.primary, fontSize: fontScale(20), marginTop: scale(8) }]}>{indexProgress}%</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.barStyle} backgroundColor={theme.primary} />

      <View style={[styles.searchBar, { backgroundColor: theme.card, margin: scale(12), paddingHorizontal: scale(10), paddingVertical: scale(8), borderRadius: scale(14), gap: scale(8) }]}>
        <View style={[styles.searchIcon, { backgroundColor: theme.primary + '12', width: scale(34), height: scale(34), borderRadius: scale(10) }]}>
          <Ionicons name="search" size={scale(18)} color={theme.primary} />
        </View>
        <TextInput
          style={[styles.searchInput, { color: theme.text, fontSize: fontScale(16), paddingVertical: scale(4) }]}
          placeholder="Fikarohana teny na andininy…"
          placeholderTextColor={theme.textSecondary}
          value={query}
          onChangeText={handleTextChange}
          autoCorrect={false}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <AnimatedPressable
            onPress={() => { setQuery(''); setResults([]); setSearched(false); }}
            scaleDown={0.85}>
            <View style={[styles.clearBtn, { backgroundColor: theme.textSecondary + '20', width: scale(28), height: scale(28), borderRadius: scale(14) }]}>
              <Ionicons name="close" size={scale(16)} color={theme.textSecondary} />
            </View>
          </AnimatedPressable>
        )}
      </View>

      {loading && <ActivityIndicator style={{ marginTop: scale(16) }} color={theme.primary} />}

      {!searched && !loading && (
        <View style={[styles.emptyState, { marginTop: scale(80), paddingHorizontal: hPad }]}>
          <Ionicons name="search" size={scale(56)} color={theme.border} />
          <Text style={[styles.emptyTitle, { color: theme.textSecondary, fontSize: fontScale(17), marginTop: scale(16) }]}>
            Mitadiava teny na andininy
          </Text>
          <Text style={[styles.emptySub, { color: theme.border, fontSize: fontScale(14), marginTop: scale(6) }]}>
            Ohatra: "lanitra", "fitiavana"…
          </Text>
        </View>
      )}

      {searched && results.length === 0 && !loading && (
        <View style={[styles.emptyState, { marginTop: scale(80) }]}>
          <Ionicons name="alert-circle-outline" size={scale(56)} color={theme.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.textSecondary, fontSize: fontScale(17), marginTop: scale(16) }]}>
            Tsy misy valiny
          </Text>
          <Text style={[styles.emptySub, { color: theme.border, fontSize: fontScale(14), marginTop: scale(6) }]}>
            Ovao ny teny fikarohana
          </Text>
        </View>
      )}

      {searched && results.length > 0 && (
        <Text style={[styles.resultCount, { color: theme.textSecondary, fontSize: fontScale(13), marginHorizontal: hPad }]}>
          {results.length} valiny{results.length >= 100 ? '+' : ''}
        </Text>
      )}

      <FlatList
        data={results}
        keyExtractor={(item, i) => `${item.bookFile}-${item.chapter}-${item.verse}-${i}`}
        renderItem={({ item }) => (
          <AnimatedPressable
            style={[styles.resultItem, { backgroundColor: theme.card, borderBottomColor: theme.border, paddingHorizontal: hPad, paddingVertical: scale(14) }]}
            onPress={() => openResult(item)}
            scaleDown={0.98}>
            <View style={[styles.resultHeader, { marginBottom: scale(6) }]}>
              <View style={[styles.resultRefBadge, { backgroundColor: theme.primary + '15', paddingHorizontal: scale(8), paddingVertical: scale(3), borderRadius: scale(8), gap: scale(4) }]}>
                <Ionicons name="book-outline" size={scale(12)} color={theme.primary} />
                <Text style={[styles.resultRef, { color: theme.primary, fontSize: fontScale(13) }]}>
                  {item.bookName} {item.chapter}:{item.verse}
                </Text>
              </View>
            </View>
            <Text style={[styles.resultText, { color: theme.text, fontSize: fontScale(14), lineHeight: fontScale(21) }]} numberOfLines={2}>
              {getExcerpt(item.text, query)}
            </Text>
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
  center: { justifyContent: 'center', alignItems: 'center' },
  progressContainer: {
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    width: '80%',
    maxWidth: 400,
  },
  indexTitle: { fontWeight: '600', textAlign: 'center' },
  progressBar: { width: '100%', overflow: 'hidden' },
  progressFill: { height: '100%' },
  indexPct: { fontWeight: '800' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  searchIcon: { justifyContent: 'center', alignItems: 'center' },
  searchInput: { flex: 1 },
  clearBtn: { justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center' },
  emptyTitle: { fontWeight: '600' },
  emptySub: {},
  resultCount: { fontWeight: '600', marginBottom: scale(4) },
  resultItem: { borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 48 },
  resultHeader: { flexDirection: 'row' },
  resultRefBadge: { flexDirection: 'row', alignItems: 'center' },
  resultRef: { fontWeight: '700' },
  resultText: {},
});
