import { useCloudSync } from '@/features/sync/useCloudSync';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme';
import { configureNotifications } from '@/features/reminders/service';
import { Onboarding } from '@/components/Onboarding';
import { Button, Label } from '@/components/ui';
import { t } from '@/locales';
import { useNotificationRouting } from '@/features/reminders/useNotificationRouting';
configureNotifications();
export default function RootLayout() {
  const ready = useAppStore((s) => s.ready),
    error = useAppStore((s) => s.error),
    onboarding = useAppStore((s) => s.settings.onboarding);
  const { colors, isDark } = useTheme();
  const restoringWorkspace = useAppStore((s) => s.restoringWorkspace);
  useNotificationRouting(ready && onboarding && !restoringWorkspace);
  useCloudSync(ready && onboarding);
  useEffect(() => {
    void useAppStore.getState().initialize();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void useAppStore.getState().refresh();
    });
    const timer = setInterval(() => useAppStore.setState({ now: Date.now() }), 30000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {!ready || restoringWorkspace ? (
          <View
            style={{
              flex: 1,
              backgroundColor: colors.background,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
              padding: 24,
            }}
          >
            {error ? (
              <>
                <Label>{error}</Label>
                <Button title={t.retry} onPress={() => void useAppStore.getState().initialize()} />
              </>
            ) : (
              <ActivityIndicator color={colors.primary} size="large" />
            )}
          </View>
        ) : !onboarding ? (
          <Onboarding />
        ) : (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="promises/new" options={{ presentation: 'modal' }} />
            <Stack.Screen name="promises/[id]" />
            <Stack.Screen name="promises/follow-up" />
            <Stack.Screen name="account" />
          </Stack>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
