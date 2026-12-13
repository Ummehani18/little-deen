import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic/400Regular';
import {
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import { Quicksand_600SemiBold } from '@expo-google-fonts/quicksand';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Palette } from '@/constants/theme';
import { JourneyProvider, useJourney } from '@/providers/journey-provider';
import { ProgressProvider } from '@/providers/progress-provider';
import { useColorScheme } from '@/hooks/use-color-scheme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoNaskhArabic_400Regular,
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Quicksand_600SemiBold,
  });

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
    // Needed for drag gestures (the Arrange Pictures in Order activity) on Android and iOS.
    <GestureHandlerRootView style={styles.root}>
      <JourneyProvider>
        <ProgressProvider>
          <RootNavigator />
        </ProgressProvider>
      </JourneyProvider>
    </GestureHandlerRootView>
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
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Palette.canvas } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={status === 'ready' && !journey.session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'ready' && Boolean(journey.session) && !hasSelectedProfile}>
          <Stack.Screen name="(parent)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'ready' && hasSelectedProfile}>
          <Stack.Screen name="(child)" />
          <Stack.Screen name="learn" />
          <Stack.Screen name="azkar" />
          <Stack.Screen name="surah" />
          <Stack.Screen name="switch-profile" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
