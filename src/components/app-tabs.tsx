import { NativeTabs } from 'expo-router/native-tabs';

import { TabBarColors } from '@/constants/theme';

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={TabBarColors.background}
      indicatorColor={TabBarColors.activeBackground}
      iconColor={{ default: TabBarColors.inactiveText, selected: TabBarColors.activeText }}
      labelStyle={{
        default: { color: TabBarColors.inactiveText },
        selected: { color: TabBarColors.activeText },
      }}>
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="achievements">
        <NativeTabs.Trigger.Label>Achievements</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/achievements.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="parent-dashboard">
        <NativeTabs.Trigger.Label>Parent Dashboard</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/parent.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
