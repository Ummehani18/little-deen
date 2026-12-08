import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import type { ComponentRef, Ref } from 'react';
import { Pressable, View, StyleSheet, useWindowDimensions } from 'react-native';

import { BrandColors, MaxContentWidth, Palette, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export default function AppTabs() {
  const compact = useWindowDimensions().width < 420;
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList compact={compact}>
          <TabTrigger name="home" href="/home" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>Explore</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ref, ...props }: TabTriggerSlotProps) {
  return (
    <Pressable
      {...props}
      ref={ref as unknown as Ref<ComponentRef<typeof Pressable>>}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView
        type={isFocused ? 'backgroundSelected' : 'backgroundElement'}
        style={styles.tabButtonView}>
        <ThemedText
          type="smallBold"
          style={{ color: isFocused ? Palette.ocean : Palette.muted }}
          themeColor={isFocused ? 'text' : 'textSecondary'}>
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

export function CustomTabList({ compact = false, ...props }: TabListProps & { compact?: boolean }) {
  return (
    <View {...props} style={[styles.tabListContainer, compact && styles.compactTabList]}>
      <ThemedView
        type="backgroundElement"
        style={[styles.innerContainer, compact && styles.compactInnerContainer]}>
        {!compact ? (
          <View style={styles.brandLockup}>
            <View style={styles.brandMark}>
              <ThemedText style={styles.brandMarkText}>L</ThemedText>
            </View>
            <View>
              <ThemedText type="smallBold" style={styles.brandText}>Little Deen</ThemedText>
              <ThemedText style={styles.brandCaption}>GROWING WITH GOODNESS</ThemedText>
            </View>
          </View>
        ) : null}

        {props.children}
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    alignSelf: 'stretch',
    bottom: 12,
    padding: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    width: '100%',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.paper,
    shadowColor: Palette.ocean,
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  compactTabList: {
    paddingHorizontal: 10,
  },
  compactInnerContainer: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  brandText: {
    color: BrandColors.ink,
    lineHeight: 18,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 'auto',
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 11,
    backgroundColor: BrandColors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    color: BrandColors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  brandCaption: {
    color: BrandColors.muted,
    fontSize: 7,
    lineHeight: 10,
    letterSpacing: 1,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
});
