import { memo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Clock3 from 'lucide-react-native/icons/clock-3';
import Share2 from 'lucide-react-native/icons/share-2';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { PromiseRecord, statusOf } from '@/features/promises/model';
import { snoozeInput } from '@/features/promises/snooze';
import { dateLabel } from '@/features/promises/dates';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme';
import { Label, ui } from './ui';
import { confirm, report } from './ui/dialogs';
import { interpolate, t } from '@/locales';
export const PromiseCard = memo(function PromiseCard({
  promise: p,
  now,
}: {
  promise: PromiseRecord;
  now: number;
}) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const status = statusOf(p, now);
  const overdue = status === 'overdue';
  const active = status === 'pending' || overdue;
  const tint = overdue
    ? colors.dangerTint
    : status === 'completed'
      ? colors.successTint
      : colors.surface;
  const accent = overdue ? colors.danger : status === 'completed' ? colors.success : colors.primary;
  const days = Math.floor((now - Date.parse(p.dueAt)) / 86400000);
  const duration =
    days > 0
      ? interpolate(days === 1 ? t.dayCount : t.daysCount, { count: String(days) })
      : t.lessThanADay;
  const span = Date.parse(p.dueAt) - Date.parse(p.promisedAt);
  const progress = overdue
    ? 100
    : span <= 0
      ? 0
      : Math.round(Math.min(1, Math.max(0, (now - Date.parse(p.promisedAt)) / span)) * 100);
  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }
  const open = () => router.push({ pathname: '/promises/[id]', params: { id: p.id } });
  return (
    <View
      style={{
        backgroundColor: tint,
        borderWidth: 1,
        borderColor: overdue ? colors.dangerBorder : colors.border,
        borderRadius: 23,
        padding: 16,
        marginBottom: 15,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${p.title}, ${p.personName}, ${t[status]}, ${dateLabel(p.dueAt)}`}
        onPress={open}
        style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1, minHeight: 64 })}
      >
        <View style={[ui.row, { alignItems: 'flex-start', gap: 10 }]}>
          <View
            style={{
              height: 35,
              width: 35,
              borderRadius: 12,
              backgroundColor: overdue ? colors.surface : colors.tint,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CalendarDays size={18} color={overdue ? colors.secondary : accent} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Label size={16} weight="700" numberOfLines={2}>
              {p.title}
            </Label>
            <Label size={12} muted>
              {interpolate(t.dueLabel, { date: dateLabel(p.dueAt, false) })}
            </Label>
            <Label size={12} muted>
              {p.personName}
            </Label>
          </View>
          <Label
            size={10}
            weight="700"
            style={{ color: accent, textTransform: 'uppercase', marginTop: 4 }}
          >
            {t[status]}
          </Label>
        </View>
      </Pressable>
      {active && (
        <View style={{ marginTop: 20 }}>
          <View style={[ui.row, { marginBottom: 9 }]}>
            <Label size={12} muted>
              {overdue ? t.overdueBy : t.deadlineProgress}
            </Label>
            <Label size={12} weight="500">
              {overdue ? duration : dateLabel(p.dueAt)}
            </Label>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={t.deadlineProgress}
            accessibilityValue={{ min: 0, max: 100, now: progress }}
            style={{
              height: 6,
              backgroundColor: overdue ? colors.dangerTrack : colors.segment,
              borderRadius: 3,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${progress}%`,
                height: 6,
                backgroundColor: overdue ? colors.danger : colors.brand,
                borderRadius: 3,
              }}
            />
          </View>
        </View>
      )}
      <View
        style={{
          marginTop: 16,
          borderTopWidth: 1,
          borderTopColor: overdue ? colors.dangerBorder : colors.border,
          paddingTop: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}
      >
        {active ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.complete}
              disabled={busy}
              onPress={() => void run(() => useAppStore.getState().changeStatus(p.id, 'completed'))}
              style={({ pressed }) => ({
                flex: 1.25,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                minHeight: 44,
                paddingHorizontal: 5,
                borderRadius: 14,
                backgroundColor: colors.surface,
                opacity: busy || pressed ? 0.6 : 1,
              })}
            >
              {busy ? (
                <ActivityIndicator size="small" color={accent} />
              ) : (
                <CircleCheck size={15} color={colors.text} />
              )}
              <Label size={12} weight="600">
                {t.markDone}
              </Label>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.snoozeDay}
              disabled={busy}
              onPress={() => void run(() => useAppStore.getState().save(snoozeInput(p, now), p.id))}
              style={({ pressed }) => ({
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                minHeight: 44,
                paddingHorizontal: 5,
                borderRadius: 14,
                backgroundColor: colors.surface,
                opacity: busy || pressed ? 0.6 : 1,
              })}
            >
              <Clock3 size={15} color={colors.text} />
              <Label size={12} weight="600">
                {t.snooze}
              </Label>
            </Pressable>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.restore}
            disabled={busy}
            onPress={() => void run(() => useAppStore.getState().changeStatus(p.id, 'pending'))}
            style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}
          >
            <Label size={12} weight="600" style={{ color: colors.primary }}>
              {t.restore}
            </Label>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.followUp}
          onPress={() => router.push({ pathname: '/promises/follow-up', params: { id: p.id } })}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Share2 size={19} color={colors.text} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.delete}
          disabled={busy}
          onPress={() =>
            confirm(
              t.confirmDelete,
              t.deleteBody,
              () => void run(() => useAppStore.getState().remove(p.id)),
            )
          }
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Trash2 size={19} color={colors.danger} />
        </Pressable>
      </View>
    </View>
  );
});
