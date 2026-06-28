import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AppTheme, LightTheme, DarkTheme } from './colors';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ThemeContextType {
  theme: AppTheme;
  isDark: boolean;
  toggleTheme: () => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  showNotes: boolean;
  setShowNotes: (v: boolean) => void;
  showDeutero: boolean;
  setShowDeutero: (v: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: LightTheme,
  isDark: false,
  toggleTheme: () => {},
  fontSize: 17,
  setFontSize: () => {},
  showNotes: false,
  setShowNotes: () => {},
  showDeutero: true,
  setShowDeutero: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [fontSize, setFontSizeState] = useState(17);
  const [showNotes, setShowNotesState] = useState(false);
  const [showDeutero, setShowDeuteroState] = useState(true);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const [t, fs, sn, sd] = await Promise.all([
        AsyncStorage.getItem('settings.theme'),
        AsyncStorage.getItem('settings.fontSize'),
        AsyncStorage.getItem('settings.showNotes'),
        AsyncStorage.getItem('settings.showDeutero'),
      ]);
      if (t === 'dark') setIsDark(true);
      if (fs) setFontSizeState(Number(fs));
      if (sn === 'true') setShowNotesState(true);
      if (sd === 'false') setShowDeuteroState(false);
      setLoaded(true);
    })();
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark(prev => {
      const next = !prev;
      AsyncStorage.setItem('settings.theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const setFontSize = useCallback((size: number) => {
    setFontSizeState(size);
    AsyncStorage.setItem('settings.fontSize', String(size));
  }, []);

  const setShowNotes = useCallback((v: boolean) => {
    setShowNotesState(v);
    AsyncStorage.setItem('settings.showNotes', String(v));
  }, []);

  const setShowDeutero = useCallback((v: boolean) => {
    setShowDeuteroState(v);
    AsyncStorage.setItem('settings.showDeutero', String(v));
  }, []);

  if (!loaded) return null;

  return (
    <ThemeContext.Provider
      value={{
        theme: isDark ? DarkTheme : LightTheme,
        isDark,
        toggleTheme,
        fontSize,
        setFontSize,
        showNotes,
        setShowNotes,
        showDeutero,
        setShowDeutero,
      }}>
      {children}
    </ThemeContext.Provider>
  );
}
