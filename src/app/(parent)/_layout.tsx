import { Stack } from 'expo-router';

export default function ParentLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="profiles/index" />
      <Stack.Screen name="profiles/new" />
      <Stack.Screen name="profiles/[id]" />
    </Stack>
  );
}
