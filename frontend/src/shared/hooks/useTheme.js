import { createContext, useContext } from 'react';
import { THEMES } from '../../config/constants.js';

export const ThemeContext = createContext({
  theme: THEMES.LIGHT,
  isDark: false,
  toggleTheme: () => {},
  setTheme: () => {},
});

/**
 * Accesses the active color theme (`light` / `dark`) and toggle handler.
 */
export function useTheme() {
  return useContext(ThemeContext);
}
