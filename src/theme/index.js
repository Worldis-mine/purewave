import { darkColors, lightColors, radii, shadows, spacing, typography } from './tokens';

export function buildTheme(scheme) {
  const isDark = scheme === 'dark';
  return {
    scheme: isDark ? 'dark' : 'light',
    isDark,
    colors: isDark ? darkColors : lightColors,
    spacing,
    radii,
    typography,
    shadows,
  };
}

export { darkColors, lightColors, radii, shadows, spacing, typography };
