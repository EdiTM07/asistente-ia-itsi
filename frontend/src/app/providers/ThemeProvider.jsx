import { useCallback, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import { THEMES } from '../../config/constants.js';
import { useLocalStorage } from '../../shared/hooks/useLocalStorage.js';
import { ThemeContext } from '../../shared/hooks/useTheme.js';

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('itsi_theme', THEMES.LIGHT);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === THEMES.DARK) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK));
  }, [setTheme]);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === THEMES.DARK,
      toggleTheme,
      setTheme,
    }),
    [theme, toggleTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

ThemeProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
