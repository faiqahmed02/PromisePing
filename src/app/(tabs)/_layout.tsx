import { Tabs } from 'expo-router';
import { PromiseTabBar } from '@/components/PromiseTabBar';
import { useTheme } from '@/theme';
import { t } from '@/locales';
export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={() => <PromiseTabBar />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
    >
      <Tabs.Screen name="index" options={{ title: t.home }} />
      <Tabs.Screen name="history" options={{ title: t.history }} />
      <Tabs.Screen name="settings" options={{ title: t.settings }} />
    </Tabs>
  );
}
