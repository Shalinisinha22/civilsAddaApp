import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  background: string;
  surface: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  primary: string;
  primaryContainer: string;
  danger: string;
  success: string;
  inputBg: string;
}

const lightPalette: ThemePalette = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  primary: '#2563EB',
  primaryContainer: '#EFF6FF',
  danger: '#EF4444',
  success: '#10B981',
  inputBg: '#F8FAFC',
};

const darkPalette: ThemePalette = {
  background: '#0B1120',
  surface: '#111827',
  card: '#1E293B',
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  border: '#334155',
  primary: '#3B82F6',
  primaryContainer: '#1E3A8A',
  danger: '#F87171',
  success: '#34D399',
  inputBg: '#0F172A',
};

interface ThemeContextType {
  mode: ThemeMode;
  isDark: boolean;
  palette: ThemePalette;
  toggleTheme: () => Promise<void>;
  setMode: (next: ThemeMode) => Promise<void>;
}

const STORAGE_KEY = 'appThemeMode';

const ThemeContext = createContext<ThemeContextType>({
  mode: 'light',
  isDark: false,
  palette: lightPalette,
  toggleTheme: async () => {},
  setMode: async () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'dark' || saved === 'light') {
          setModeState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setMode = async (next: ThemeMode) => {
    setModeState(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, next);
    } catch {}
  };

  const toggleTheme = async () => {
    await setMode(mode === 'light' ? 'dark' : 'light');
  };

  const value = useMemo<ThemeContextType>(
    () => ({
      mode,
      isDark: mode === 'dark',
      palette: mode === 'dark' ? darkPalette : lightPalette,
      toggleTheme,
      setMode,
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
