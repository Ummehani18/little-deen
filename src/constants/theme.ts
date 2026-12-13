/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/**
 * Little Deen color system (60-30-10).
 *
 * Use these semantic tokens instead of hexadecimal values in components.
 * Contrast ratios noted here were computed with the WCAG 2.x formula.
 *
 * Pairing rules:
 * - Text on brandPrimary: textOnBrand (white). Never textPrimary (2.7:1).
 * - Text on actionPrimary, accentBlue, accentLavender, achievement and the tints: textPrimary.
 * - accentBlue with textPrimary is 4.1:1. Use it only for large text (18.66px bold or
 *   24px regular), borders and graphics. For small text use a tint surface instead.
 * - achievement (gold) is only for stars, points, badges, achievements and level-ups.
 */
export const Palette = {
  // 60% canvas
  canvas: '#FFFDF7',
  canvasSecondary: '#F6EFE0',
  canvasAlternate: '#E4F2FF',
  /** Cards, inputs and other raised surfaces on a canvas. */
  surface: '#FFFFFF',

  // 30% structure
  brandPrimary: '#187A62',
  accentBlue: '#3E8EDE',
  accentLavender: '#A78BDA',
  surfaceMint: '#DDF3EA',
  surfaceSky: '#DCEEFF',
  surfaceLavender: '#EEE8FB',
  /** Foliage of the brand tree. Decorative only; never use for text. */
  leafGreen: '#A8C77A',
  leafGreenLight: '#C3D99A',
  leafGreenMid: '#97B86B',
  leafGreenDark: '#86AB5E',

  // 10% actions
  actionPrimary: '#FF8A3D',
  actionPressed: '#E8742A',
  /** Disabled buttons: sand fill with textSecondary text (4.9:1). */
  actionDisabled: '#E9DDCB',

  // Achievement only
  achievement: '#FFC83D',

  /**
   * Earthy bark brown for the bottom navigation. textOnBark on barkBrown is 7.8:1,
   * textOnBarkMuted on barkBrown is 5.6:1, and textOnBark on barkBrownLight is 5.1:1.
   */
  barkBrown: '#6B4A2E',
  barkBrownLight: '#8A6646',
  textOnBark: '#FFFDF7',
  textOnBarkMuted: '#E3D8C2',

  // Text
  textPrimary: '#2B2A3A',
  textSecondary: '#5B5B70',
  textPlaceholder: '#6B6B80',
  textOnBrand: '#FFFFFF',
  textOnAction: '#2B2A3A',
  textOnAccent: '#2B2A3A',

  // Lines and overlays
  border: '#E3D8C2',
  borderStrong: '#CFC3AC',
  /** Borders of text inputs: 3.3:1 against canvas and surface. */
  borderInput: '#8A8AA0',
  /** textPrimary at 55% for modal backdrops. */
  scrim: 'rgba(43, 42, 58, 0.55)',
  /** canvas at 94% for captions laid over illustrations. */
  overlayCanvas: 'rgba(255, 253, 247, 0.94)',

  // Feedback
  feedbackCorrect: '#2FB36D',
  feedbackRetry: '#FFB020',
  feedbackError: '#E5484D',
  feedbackHint: '#FFD966',
  /**
   * feedbackError is 3.9:1 on canvas, so it is for borders and icons. Error text and
   * error banners use these two (5.6:1 together).
   */
  feedbackErrorText: '#B3282D',
  feedbackErrorSurface: '#FDECEC',
} as const;

/**
 * Feedback for games and learning activities. Every state needs an icon and a
 * message in addition to color, and the copy stays encouraging.
 * - Incorrect answers are retry (amber). Error red is for parent-area errors and timer alerts only.
 * - Text on correct, retry and hint uses textPrimary (5.2, 7.7 and 10.3:1).
 */
export const FeedbackColors = {
  correct: { background: Palette.feedbackCorrect, text: Palette.textPrimary, icon: '✓' },
  retry: { background: Palette.feedbackRetry, text: Palette.textPrimary, icon: '↻' },
  hint: { background: Palette.feedbackHint, text: Palette.textPrimary, icon: '💡' },
  error: {
    background: Palette.feedbackErrorSurface,
    text: Palette.feedbackErrorText,
    border: Palette.feedbackError,
    icon: '!',
  },
} as const;

/** Background and accent for each screen. Gradients are limited to the Tasbeeh Bird scene. */
export const ScreenColors = {
  /**
   * Sprout Land: the soft green of the garden band, used as the full background of the child
   * Home screen and the splash screen only. brandPrimary on it is 4.5:1, textSecondary is 5.7:1
   * and textPrimary is 12.1:1.
   */
  sproutLand: { background: Palette.surfaceMint },
  home: { background: Palette.surfaceMint, accent: Palette.brandPrimary, action: Palette.actionPrimary },
  guessThePlace: { background: Palette.canvasAlternate, accent: Palette.accentBlue },
  wordJumble: { background: Palette.surfaceLavender, accent: Palette.accentLavender },
  storyGarden: { background: Palette.surfaceLavender, accent: Palette.accentLavender },
  quranCorner: { background: Palette.canvas, accent: Palette.surfaceMint, accentStrong: Palette.brandPrimary },
  duaCorner: { background: Palette.canvas, accent: Palette.canvasSecondary, accentStrong: Palette.brandPrimary },
  badges: { background: Palette.canvas, accent: Palette.achievement },
  parent: { background: Palette.canvasSecondary, accent: Palette.brandPrimary },
} as const;

/** The bottom navigation, on native and on web. Components read these instead of hex values. */
export const TabBarColors = {
  background: Palette.barkBrown,
  border: Palette.barkBrownLight,
  activeBackground: Palette.barkBrownLight,
  activeText: Palette.textOnBark,
  inactiveText: Palette.textOnBarkMuted,
} as const;

export const SceneColors = {
  tasbeehBird: {
    gradient: ['#BFE6FF', '#FFF3D6'],
    treeLight: '#2E9E6B',
    treeDark: Palette.brandPrimary,
  },
} as const;

export const CategoryColors = {
  islamicKnowledge: Palette.surfaceSky,
  wordQuest: Palette.surfaceLavender,
  tasbeehGarden: Palette.surfaceMint,
  storyGarden: Palette.accentLavender,
  duaGarden: Palette.canvasSecondary,
  quranCorner: Palette.surfaceMint,
  activities: Palette.canvasAlternate,
} as const;

/**
 * Evening theme for bedtime duas and Tasbeeh. It is the `dark` entry of `Colors`
 * and follows the device color scheme. No screen is forced into it.
 */
export const NightPalette = {
  background: '#1B2238',
  surface: '#252E4A',
  surfaceSelected: '#303B5E',
  text: '#F3EFE6',
  textSecondary: '#B7BCD0',
  primary: '#5CC2A5',
  action: '#FFB066',
  textOnAction: '#1B2238',
} as const;

export const Colors = {
  light: {
    text: Palette.textPrimary,
    background: Palette.canvas,
    backgroundElement: Palette.surface,
    backgroundSelected: Palette.surfaceMint,
    textSecondary: Palette.textSecondary,
  },
  dark: {
    text: NightPalette.text,
    background: NightPalette.background,
    backgroundElement: NightPalette.surface,
    backgroundSelected: NightPalette.surfaceSelected,
    textSecondary: NightPalette.textSecondary,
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
