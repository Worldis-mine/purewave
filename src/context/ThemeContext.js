import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { STORAGE_KEYS, THEME_MODES } from '../constants/app';
import { buildTheme } from '../theme';

export const ThemeContext = createContext(null);

const VALID_MODES = new Set(Object.values(THEME_MODES));

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState(THEME_MODES.SYSTEM);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSavedTheme() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEYS.THEME_MODE);
        if (active && saved && VALID_MODES.has(saved)) {
          setThemeModeState(saved);
        }
      } catch {
      } finally {
        if (active) {
          setIsReady(true);
        }
      }
    }
    loadSavedTheme();
    return () => {
      active = false;
    };
  }, []);

  const setThemeMode = useCallback(async (mode) => {
    if (!VALID_MODES.has(mode)) {
      return;
    }
    setThemeModeState(mode);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, mode);
    } catch {
    }
  }, []);

  const activeScheme =
    themeMode === THEME_MODES.SYSTEM
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themeMode;

  const toggleTheme = useCallback(() => {
    const nextMode = activeScheme === 'dark' ? THEME_MODES.LIGHT : THEME_MODES.DARK;
    setThemeMode(nextMode);
  }, [activeScheme, setThemeMode]);

  const theme = useMemo(() => buildTheme(activeScheme), [activeScheme]);

  const value = useMemo(
    () => ({
      theme,
      themeMode,
      activeScheme,
      isDark: theme.isDark,
      isReady,
      setThemeMode,
      toggleTheme,
    }),
    [theme, themeMode, activeScheme, isReady, setThemeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
