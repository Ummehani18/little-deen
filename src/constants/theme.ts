/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Palette = {
  sunshine: '#FFD45C',
  coral: '#FF806D',
  garden: '#65B889',
  sky: '#79C9ED',
  lavender: '#B8A5E8',
  peach: '#FFB98E',
  cream: '#FFF8E9',
  plum: '#403453',
  white: '#FFFFFF',
  border: '#E9E1D4',
  muted: '#746D7F',
} as const;

export const CategoryColors = {
  islamicKnowledge: Palette.sky,
  wordQuest: Palette.coral,
  tasbeehGarden: Palette.garden,
  storyGarden: Palette.lavender,
  duaGarden: Palette.peach,
  quranCorner: Palette.sunshine,
} as const;

// Keep the previous token names available while existing routes are migrated.
export const BrandColors = {
  paper: Palette.cream,
  ink: Palette.plum,
  muted: Palette.muted,
  teal: Palette.garden,
  yellow: Palette.sunshine,
  coral: Palette.coral,
  lilac: Palette.lavender,
  white: Palette.white,
  border: Palette.border,
} as const;

export const Colors = {
  light: {
    text: Palette.plum,
    background: Palette.cream,
    backgroundElement: Palette.white,
    backgroundSelected: '#F7EECF',
    textSecondary: Palette.muted,
  },
  dark: {
    text: '#FFF9EF',
    background: '#30273F',
    backgroundElement: '#403453',
    backgroundSelected: '#584568',
    textSecondary: '#D3C7E5',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'ui-rounded',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
    arabic: 'NotoNaskhArabic_400Regular',
  },
  android: {
    sans: 'sans-serif-rounded',
    serif: 'serif',
    rounded: 'sans-serif-rounded',
    mono: 'monospace',
    arabic: 'NotoNaskhArabic_400Regular',
  },
  web: {
    sans: 'var(--font-rounded)',
    serif: 'serif',
    rounded: 'var(--font-rounded)',
    mono: 'monospace',
    arabic: 'NotoNaskhArabic_400Regular',
  },
  default: {
    sans: 'system',
    serif: 'serif',
    rounded: 'system',
    mono: 'monospace',
    arabic: 'NotoNaskhArabic_400Regular',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
