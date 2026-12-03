import React, { createContext, useContext, useEffect, useState } from 'react';

export type MindwellTheme = 'midnight' | 'forest' | 'rose' | 'paper';

const VALID_THEMES: MindwellTheme[] = ['midnight', 'forest', 'rose', 'paper'];

interface ThemeContextValue {
  theme: MindwellTheme;
  setTheme: (theme: MindwellTheme) => void;
}

const THEME_STORAGE_KEY = 'mindwell_appearance_theme';
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<MindwellTheme>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as MindwellTheme | null;
    return saved && VALID_THEMES.includes(saved) ? saved : 'midnight';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = (next: MindwellTheme) => {
    setThemeState(next);
  };

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
