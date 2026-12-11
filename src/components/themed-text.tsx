import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, Palette, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'default'
    | 'title'
    | 'small'
    | 'smallBold'
    | 'subtitle'
    | 'link'
    | 'linkPrimary'
    | 'code'
    | 'arabic';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const customStyle = StyleSheet.flatten(style);
  const fontWeight = customStyle?.fontWeight;
  const boldWeight = fontWeight === 'bold' || Number(fontWeight) >= 700;
  const heavyWeight = fontWeight === '900' || Number(fontWeight) >= 800;
  const fontFamily =
    type === 'arabic'
      ? Fonts.arabic
      : type === 'code'
        ? Fonts.mono
        : type === 'small' || type === 'smallBold'
          ? Fonts.rounded
          : heavyWeight
            ? Fonts.extraBold
            : boldWeight
              ? Fonts.bold
              : Fonts.sans;

  return (
    <Text
      style={[{ color: theme[themeColor ?? 'text'], fontFamily }, styles[type], style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  title: {
    fontSize: 48,
    fontWeight: 600,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: 32,
    lineHeight: 44,
    fontWeight: 600,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    color: Palette.brandPrimary,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
  arabic: {
    fontSize: 24,
    lineHeight: 40,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
