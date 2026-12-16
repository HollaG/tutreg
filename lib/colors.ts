// Helpers for theme-aware colors without JS color-mode checks (which cause
// hydration mismatches). Mantine sets `color-scheme` on <html>, so the native
// CSS light-dark() function follows the active Mantine color scheme.

/**
 * Converts a palette token to a CSS value.
 * "gray.2" -> var(--mantine-color-gray-2). Anything else is passed through.
 */
export const color = (token: string) => {
  const match = /^([a-z]+)\.(\d)$/.exec(token);
  return match ? `var(--mantine-color-${match[1]}-${match[2]})` : token;
};

/** CSS value that resolves to `light` in light mode and `dark` in dark mode. */
export const lightDark = (light: string, dark: string) =>
  `light-dark(${color(light)}, ${color(dark)})`;
