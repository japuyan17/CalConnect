import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { dark, light, type Palette } from './index';

type Preference = 'system' | 'light' | 'dark';
type Ctx = { palette: Palette; scheme: 'light' | 'dark'; toggle: () => void };

const KEY = 'calconnect.theme';
const ThemeCtx = createContext<Ctx>({ palette: light, scheme: 'light', toggle: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<Preference>('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark') setPreference(v);
      })
      .catch(() => {});
  }, []);

  const scheme: 'light' | 'dark' = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const toggle = useCallback(() => {
    const next: Preference = scheme === 'dark' ? 'light' : 'dark';
    setPreference(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }, [scheme]);

  const value = useMemo<Ctx>(() => ({ palette: scheme === 'dark' ? dark : light, scheme, toggle }), [scheme, toggle]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
