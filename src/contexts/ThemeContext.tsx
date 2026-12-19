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
  background: '#FAFAFA',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#212121',
  textSecondary: '#757575',
  border: '#E0E0E0',
  primary: '#2196F3',
  primaryContainer: '#E3F2FD',
  danger: '#F44336',
  success: '#4CAF50',
  inputBg: '#FFFFFF',
};

const darkPalette: ThemePalette = {
  background: '#0F172A',
  surface: '#1E293B',
  card: '#1E293B',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  border: '#334155',
  primary: '#60A5FA',
  primaryContainer: '#1E3A5F',
  danger: '#F87171',
  success: '#4ADE80',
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
