/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Palette = {
  ocean: '#174E78',
  teal: '#16485B',
  cream: '#FFF7E8',
  coral: '#FF9878',
  sunshine: '#FFC94A',
  garden: '#A8C77A',
  mint: '#DDECCB',
  sky: '#9BDCF2',
  pink: '#FFC4C5',
  peach: '#FFE1C2',
  plum: '#16485B',
  white: '#FFFCF5',
  border: '#E8DCC8',
  muted: '#617781',
  lavender: '#D9D5EF',
} as const;

export const CategoryColors = {
  islamicKnowledge: Palette.ocean,
  wordQuest: Palette.coral,
  tasbeehGarden: Palette.garden,
  storyGarden: Palette.pink,
  duaGarden: Palette.peach,
  quranCorner: Palette.mint,
  activities: Palette.sky,
} as const;

// Keep the previous token names available while existing routes are migrated.
export const BrandColors = {
  paper: Palette.cream,
  ink: Palette.ocean,
  muted: Palette.muted,
  teal: Palette.teal,
  yellow: Palette.sunshine,
  coral: Palette.coral,
  lilac: Palette.lavender,
  white: Palette.white,
  border: Palette.border,
} as const;

export const Colors = {
  light: {
    text: Palette.ocean,
    background: Palette.cream,
    backgroundElement: Palette.white,
    backgroundSelected: Palette.peach,
    textSecondary: Palette.muted,
  },
  dark: {
    text: Palette.cream,
    background: Palette.teal,
    backgroundElement: Palette.ocean,
    backgroundSelected: '#286577',
    textSecondary: '#C9DCE0',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'Nunito_400Regular',
    bold: 'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
    serif: 'ui-serif',
    rounded: 'Quicksand_600SemiBold',
    mono: 'ui-monospace',
    arabic: 'NotoNaskhArabic_400Regular',
  },
  android: {
    sans: 'Nunito_400Regular',
    bold: 'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
    serif: 'serif',
    rounded: 'Quicksand_600SemiBold',
    mono: 'monospace',
    arabic: 'NotoNaskhArabic_400Regular',
  },
  web: {
    sans: 'Nunito_400Regular',
    bold: 'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
    serif: 'serif',
    rounded: 'Quicksand_600SemiBold',
    mono: 'monospace',
    arabic: 'NotoNaskhArabic_400Regular',
  },
  default: {
    sans: 'Nunito_400Regular',
    bold: 'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
    serif: 'serif',
    rounded: 'Quicksand_600SemiBold',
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
