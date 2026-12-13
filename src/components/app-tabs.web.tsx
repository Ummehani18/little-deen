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

import { BrandMark } from '@/components/brand/brand-mark';
import { MaxContentWidth, Spacing, TabBarColors } from '@/constants/theme';

import { ThemedText } from './themed-text';

export default function AppTabs() {
  const compact = useWindowDimensions().width < 560;
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList compact={compact}>
          <TabTrigger name="home" href="/home" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="achievements" href="/achievements" asChild>
            <TabButton>Achievements</TabButton>
          </TabTrigger>
          <TabTrigger name="parent-dashboard" href="/parent-dashboard" asChild>
            <TabButton>Parent Dashboard</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ref, ...props }: TabTriggerSlotProps) {
  const compact = useWindowDimensions().width < 560;
  return (
    <Pressable
      {...props}
      ref={ref as unknown as Ref<ComponentRef<typeof Pressable>>}
      style={({ pressed }) => [compact && styles.compactTabPressable, pressed && styles.pressed]}>
      <View style={[styles.tabButtonView, isFocused && styles.tabButtonActive, compact && styles.compactTabButtonView]}>
        <ThemedText
          type="smallBold"
          style={[styles.tabText, isFocused && styles.tabTextActive, compact && styles.compactTabText]}>
          {children}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export function CustomTabList({ compact = false, ...props }: TabListProps & { compact?: boolean }) {
  return (
    <View {...props} style={[styles.tabListContainer, compact && styles.compactTabList]}>
      <View style={[styles.innerContainer, compact && styles.compactInnerContainer]}>
        {!compact ? (
          <View style={styles.brandLockup}>
            <BrandMark size={32} />
            <View>
              <ThemedText type="smallBold" style={styles.brandText}>Little Deen</ThemedText>
              <ThemedText style={styles.brandCaption}>GROWING WITH GOODNESS</ThemedText>
            </View>
          </View>
        ) : null}

        {props.children}
      </View>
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
    borderColor: TabBarColors.border,
    backgroundColor: TabBarColors.background,
    shadowColor: TabBarColors.background,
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
    color: TabBarColors.activeText,
    lineHeight: 18,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 'auto',
  },
  brandCaption: {
    color: TabBarColors.inactiveText,
    fontSize: 7,
    lineHeight: 10,
    letterSpacing: 1,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  compactTabPressable: {
    flexShrink: 1,
  },
  compactTabButtonView: {
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  compactTabText: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  tabText: {
    color: TabBarColors.inactiveText,
  },
  tabTextActive: {
    color: TabBarColors.activeText,
  },
  tabButtonActive: {
    backgroundColor: TabBarColors.activeBackground,
  },
  tabButtonView: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
});
