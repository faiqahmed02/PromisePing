import { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Search from 'lucide-react-native/icons/search';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import BellRing from 'lucide-react-native/icons/bell-ring';
import { useAppStore } from '@/store/useAppStore';
import { statusOf } from '@/features/promises/model';
import { useTheme } from '@/theme';
import { interpolate, t } from '@/locales';
import { Button, Empty, Field, Label, Notice, Page, ui } from '@/components/ui';
import { PromiseCard } from '@/components/PromiseCard';
type Filter = 'overdue' | 'pending' | 'completed';
export default function Home() {
  const { colors } = useTheme();
  const promises = useAppStore((s) => s.promises);
  const now = useAppStore((s) => s.now);
  const warning = useAppStore((s) => s.warning);
  const scope = useAppStore((s) => s.scope);
  const [filter, setFilter] = useState<Filter>(() =>
    promises.some((p) => statusOf(p, now) === 'overdue') ? 'overdue' : 'pending',
  );
  const [search, setSearch] = useState('');
  const [recent, setRecent] = useState(false);
  const counts = useMemo(
    () => ({
      overdue: promises.filter((p) => statusOf(p, now) === 'overdue').length,
      pending: promises.filter((p) => statusOf(p, now) === 'pending').length,
      completed: promises.filter((p) => p.status === 'completed').length,
    }),
    [promises, now],
  );
  const data = useMemo(
    () =>
      promises
        .filter((p) => {
          const status = statusOf(p, now);
          return (
            status === filter &&
            `${p.title} ${p.personName}`.toLowerCase().includes(search.toLowerCase())
          );
        })
        .sort((a, b) =>
          recent ? b.createdAt.localeCompare(a.createdAt) : a.dueAt.localeCompare(b.dueAt),
        ),
    [promises, filter, now, recent, search],
  );
  const section =
    filter === 'overdue'
      ? t.overduePromises
      : filter === 'pending'
        ? t.upcomingPromises
        : filter === 'completed'
          ? t.completedPromises
          : t.yourPromises;
  return (
    <Page tinted scroll={false} style={{ paddingHorizontal: 20, paddingBottom: 0 }}>
      <FlatList
        data={data}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PromiseCard promise={item} now={now} />}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 36 }}
        ListHeaderComponent={
          <View>
            <View style={[ui.row, { marginTop: 14, marginBottom: 24 }]}>
              <View>
                <Label size={30} weight="700" style={{ letterSpacing: -0.8 }}>
                  {t.promisesHeading}
                </Label>
                <Label muted size={12} style={{ marginTop: 3 }}>
                  {scope ? t.sync.workspace : t.tagline}
                </Label>
              </View>
              <View
                style={{
                  width: 43,
                  height: 43,
                  borderRadius: 16,
                  backgroundColor: colors.segment,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BellRing size={21} color={colors.primary} />
              </View>
            </View>
            <View
              style={{
                flexDirection: 'row',
                padding: 4,
                borderRadius: 20,
                backgroundColor: colors.segment,
                marginBottom: 22,
              }}
            >
              {(['overdue', 'pending', 'completed'] as const).map((key) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === key }}
                  onPress={() => setFilter(key)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: 16,
                    backgroundColor: filter === key ? colors.nav : 'transparent',
                    paddingHorizontal: 3,
                  }}
                >
                  <Label
                    size={12}
                    weight="600"
                    style={{ color: filter === key ? '#FFFFFF' : colors.text }}
                  >{`${key === 'pending' ? t.upcoming : t[key]} (${counts[key]})`}</Label>
                </Pressable>
              ))}
            </View>
            <View style={{ marginBottom: 24 }}>
              <View
                pointerEvents="none"
                style={{ position: 'absolute', left: 15, top: 16, zIndex: 1 }}
              >
                <Search size={18} color={colors.secondary} />
              </View>
              <Field
                accessibilityLabel={t.search}
                placeholder={t.search}
                value={search}
                onChangeText={setSearch}
                style={{
                  paddingStart: 43,
                  borderRadius: 17,
                  backgroundColor: colors.search,
                  borderWidth: 0,
                }}
              />
            </View>
            {!!warning && (
              <Notice message={warning} onClose={() => useAppStore.getState().dismissWarning()} />
            )}
            <View style={[ui.row, { marginBottom: 16 }]}>
              <Label size={17} weight="700">
                {section}
              </Label>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={recent ? t.newest : t.sortDeadline}
                onPress={() => setRecent(!recent)}
                style={{
                  minHeight: 44,
                  paddingStart: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <Label size={12} muted>
                  {recent ? t.newest : t.filter}
                </Label>
                <SlidersHorizontal size={16} color={colors.secondary} />
              </Pressable>
            </View>
            {promises.length > 0 && (
              <Label muted size={12} style={{ marginBottom: 16 }}>
                {interpolate(t.activeSummary, {
                  active: String(counts.pending + counts.overdue),
                  overdue: String(counts.overdue),
                })}
              </Label>
            )}
          </View>
        }
        ListEmptyComponent={
          <Empty
            title={promises.length ? t.quietTitle : t.emptyTitle}
            body={promises.length ? t.quietBody : t.emptyBody}
            action={
              !promises.length ? (
                <Button title={t.firstPromise} onPress={() => router.push('/promises/new')} />
              ) : undefined
            }
          />
        }
      />
    </Page>
  );
}
