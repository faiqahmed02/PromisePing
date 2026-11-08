import { Pressable, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import House from 'lucide-react-native/icons/house';
import Clock3 from 'lucide-react-native/icons/clock-3';
import Settings2 from 'lucide-react-native/icons/settings-2';
import Plus from 'lucide-react-native/icons/plus';
import { useTheme } from '@/theme';
import { Label } from '@/components/ui';
import { t } from '@/locales';
export function PromiseTabBar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const items = [
    { href: '/' as const, title: t.home, icon: House },
    { href: '/history' as const, title: t.history, icon: Clock3 },
    { href: '/settings' as const, title: t.settings, icon: Settings2 },
  ];
  return (
    <View style={{ backgroundColor: colors.background, paddingTop: 25 }}>
      <View
        style={{
          backgroundColor: colors.nav,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingTop: 39,
          paddingBottom: Math.max(insets.bottom, 12),
          paddingHorizontal: Math.max(insets.left, 10),
          flexDirection: 'row',
        }}
      >
        {items.map((item) => {
          const selected = path === item.href;
          return (
            <Pressable
              key={item.href}
              accessibilityRole="tab"
              accessibilityLabel={item.title}
              accessibilityState={{ selected }}
              onPress={() => router.navigate(item.href)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 48,
                gap: 4,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <item.icon
                size={21}
                color={selected ? '#FFFFFF' : '#C6CDF7'}
                strokeWidth={selected ? 2.2 : 1.7}
              />
              <Label
                size={11}
                weight={selected ? '700' : '400'}
                style={{ color: selected ? '#FFFFFF' : '#C6CDF7' }}
              >
                {item.title}
              </Label>
            </Pressable>
          );
        })}
        <Pressable
          testID="add-promise"
          accessibilityRole="button"
          accessibilityLabel={t.add}
          onPress={() => router.push('/promises/new')}
          style={({ pressed }) => ({
            position: 'absolute',
            left: '50%',
            top: -27,
            marginLeft: -33,
            height: 66,
            width: 66,
            borderRadius: 33,
            borderWidth: 5,
            borderColor: colors.background,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0px 4px 15px rgba(20,29,100,0.18)',
            transform: [{ scale: pressed ? 0.95 : 1 }],
          })}
        >
          <Plus size={31} strokeWidth={1.5} color={colors.nav} />
        </Pressable>
      </View>
    </View>
  );
}
