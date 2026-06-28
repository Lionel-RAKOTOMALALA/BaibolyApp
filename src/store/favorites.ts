import AsyncStorage from '@react-native-async-storage/async-storage';
import { Favorite } from '../data/types';

const KEY = 'favorites';

export async function getFavorites(): Promise<Favorite[]> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function addFavorite(fav: Favorite): Promise<Favorite[]> {
  const list = await getFavorites();
  const exists = list.some(
    f => f.bookFile === fav.bookFile && f.chapter === fav.chapter && f.n === fav.n
  );
  if (!exists) list.push(fav);
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
  return list;
}

export async function removeFavorite(bookFile: string, chapter: number | string, n: number): Promise<Favorite[]> {
  let list = await getFavorites();
  list = list.filter(
    f => !(f.bookFile === bookFile && f.chapter === chapter && f.n === n)
  );
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
  return list;
}

export async function isFavorite(bookFile: string, chapter: number | string, n: number): Promise<boolean> {
  const list = await getFavorites();
  return list.some(
    f => f.bookFile === bookFile && f.chapter === chapter && f.n === n
  );
}
