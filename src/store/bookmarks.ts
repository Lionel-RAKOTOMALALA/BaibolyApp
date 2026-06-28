import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bookmark } from '../data/types';

const LAST_READ_KEY = 'bookmark.lastRead';
const PINS_KEY = 'bookmark.pins';

export async function getLastRead(): Promise<Bookmark | null> {
  const raw = await AsyncStorage.getItem(LAST_READ_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function saveLastRead(b: Bookmark): Promise<void> {
  await AsyncStorage.setItem(LAST_READ_KEY, JSON.stringify(b));
}

export async function getPins(): Promise<Bookmark[]> {
  const raw = await AsyncStorage.getItem(PINS_KEY);
  return raw ? JSON.parse(raw) : [];
}

function samePin(a: Bookmark, b: Bookmark): boolean {
  return a.bookFile === b.bookFile && a.chapter === b.chapter;
}

export async function addPin(b: Bookmark): Promise<Bookmark[]> {
  const list = await getPins();
  if (!list.some(p => samePin(p, b))) {
    list.push(b);
  }
  await AsyncStorage.setItem(PINS_KEY, JSON.stringify(list));
  return list;
}

export async function removePin(bookFile: string, chapter: number | string): Promise<Bookmark[]> {
  let list = await getPins();
  list = list.filter(p => !(p.bookFile === bookFile && p.chapter === chapter));
  await AsyncStorage.setItem(PINS_KEY, JSON.stringify(list));
  return list;
}

export async function isPinned(bookFile: string, chapter: number | string): Promise<boolean> {
  const list = await getPins();
  return list.some(p => p.bookFile === bookFile && p.chapter === chapter);
}

// Used by HomeScreen to get the resume point (last read)
export async function getBookmark(): Promise<Bookmark | null> {
  return getLastRead();
}

export async function setBookmark(b: Bookmark): Promise<void> {
  await saveLastRead(b);
}
