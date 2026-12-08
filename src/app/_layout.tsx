import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic/400Regular';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { JourneyProvider, useJourney } from '@/providers/journey-provider';
import { useColorScheme } from '@/hooks/use-color-scheme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ NotoNaskhArabic_400Regular });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
    if (fontError) {
      console.error(
        'The Arabic font failed to load. Arabic text will use the platform fallback.',
        fontError,
      );
    }
  }, [fontError, fontsLoaded]);

  return (
    <JourneyProvider>
      <RootNavigator />
    </JourneyProvider>
  );
}

function RootNavigator() {
  const colorScheme = useColorScheme();
  const { journey, status } = useJourney();
  const hasSelectedProfile =
    Boolean(journey.session) &&
    Boolean(
      journey.selectedProfileId &&
        journey.profiles.some((profile) => profile.id === journey.selectedProfileId),
    );

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FFF8E9' } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={status === 'ready' && !journey.session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'ready' && Boolean(journey.session) && !hasSelectedProfile}>
          <Stack.Screen name="(parent)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'ready' && hasSelectedProfile}>
          <Stack.Screen name="(child)" />
          <Stack.Screen name="switch-profile" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
