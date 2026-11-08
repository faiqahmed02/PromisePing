import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Check from 'lucide-react-native/icons/check';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Pencil from 'lucide-react-native/icons/pencil';
import UserRound from 'lucide-react-native/icons/user-round';
import Circle from 'lucide-react-native/icons/circle';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { useAppStore } from '@/store/useAppStore';
import { dateTimeLabel } from '@/features/promises/dates';
import { statusOf } from '@/features/promises/model';
import { useTheme } from '@/theme';
import { t } from '@/locales';
import {
  Button,
  Card,
  Label,
  Notice,
  Page,
  ScreenHeader,
  SectionHeading,
  ui,
} from '@/components/ui';
import { confirm, report } from '@/components/ui/dialogs';
export default function Details() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useAppStore((s) => s.promises.find((p) => p.id === id));
  const events = useAppStore((s) => s.events),
    now = useAppStore((s) => s.now),
    format = useAppStore((s) => s.settings.timeFormat),
    warning = useAppStore((s) => s.warning);
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  if (!p)
    return (
      <Page>
        <ScreenHeader title={t.notFound} />
      </Page>
    );
  const status = statusOf(p, now);
  const active = status === 'pending' || status === 'overdue';
  return (
    <Page>
      <ScreenHeader title={t.details} />
      {warning && (
        <Notice message={warning} onClose={() => useAppStore.getState().dismissWarning()} />
      )}
      <Card style={{ padding: 24, gap: 18 }}>
        <View style={ui.row}>
          <View
            style={{
              width: 55,
              height: 55,
              borderRadius: 18,
              backgroundColor: colors.tint,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserRound color={colors.primary} size={26} />
          </View>
          <View
            style={{
              backgroundColor: status === 'overdue' ? colors.dangerTint : colors.tint,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 10,
            }}
          >
            <Label
              size={12}
              weight="600"
              style={{ color: status === 'overdue' ? colors.danger : colors.primary }}
            >
              {t[status]}
            </Label>
          </View>
        </View>
        <Label size={27} weight="700" style={{ letterSpacing: -0.7 }}>
          {p.title}
        </Label>
        <Label muted size={16}>
          {p.personName}
        </Label>
        <View style={{ height: 1, backgroundColor: colors.border }} />
        {[
          { icon: CalendarDays, label: t.recorded, value: dateTimeLabel(p.promisedAt, format) },
          { icon: CalendarDays, label: t.deadline, value: dateTimeLabel(p.dueAt, format) },
          {
            icon: Bell,
            label: t.reminder,
            value: p.reminderAt
              ? `${dateTimeLabel(p.reminderAt, format)} · ${p.notificationId ? t.reminderSaved : t.reminderNotScheduled}`
              : t.none,
          },
        ].map((row) => (
          <View key={row.label} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <row.icon color={colors.secondary} size={17} style={{ marginTop: 3 }} />
            <View style={{ flex: 1, gap: 3 }}>
              <Label muted size={12}>
                {row.label}
              </Label>
              <Label size={14}>{row.value}</Label>
            </View>
          </View>
        ))}
      </Card>
      {!!p.notes && (
        <Card style={{ marginTop: 16, gap: 8 }}>
          <Label muted size={12}>
            {t.notes}
          </Label>
          <Label>{p.notes}</Label>
        </Card>
      )}
      <View style={{ gap: 10, marginTop: 24 }}>
        <Button
          title={t.followUp}
          onPress={() => router.push({ pathname: '/promises/follow-up', params: { id } })}
          icon={<MessageCircle color="white" size={18} />}
        />
        {active ? (
          <Button
            title={t.complete}
            variant="secondary"
            busy={busy}
            onPress={() => void action(() => useAppStore.getState().changeStatus(id, 'completed'))}
            icon={<Check size={18} color={colors.primary} />}
          />
        ) : (
          <Button
            title={t.restore}
            variant="secondary"
            busy={busy}
            onPress={() => void action(() => useAppStore.getState().changeStatus(id, 'pending'))}
          />
        )}
        <Button
          title={t.editPromise}
          variant="ghost"
          disabled={busy}
          onPress={() => router.push({ pathname: '/promises/new', params: { id } })}
          icon={<Pencil size={16} color={colors.primary} />}
        />
        {active && (
          <Button
            title={t.changeDeadline}
            variant="ghost"
            disabled={busy}
            onPress={() => router.push({ pathname: '/promises/new', params: { id } })}
          />
        )}
        {active && (
          <Button
            title={t.cancelPromise}
            variant="ghost"
            disabled={busy}
            onPress={() =>
              confirm(
                t.confirmCancel,
                t.cancelBody,
                () => void action(() => useAppStore.getState().changeStatus(id, 'cancelled')),
                false,
              )
            }
          />
        )}
      </View>
      <SectionHeading title={t.timeline} />
      <Card style={{ gap: 22 }}>
        {events
          .filter((e) => e.promiseId === id)
          .sort((a, b) => b.at.localeCompare(a.at))
          .map((event, index) => (
            <View key={event.id} style={{ flexDirection: 'row', gap: 13 }}>
              <View style={{ paddingTop: 5 }}>
                <Circle
                  size={10}
                  color={index === 0 ? colors.primary : colors.secondary}
                  fill={index === 0 ? colors.primary : 'transparent'}
                />
              </View>
              <View style={{ gap: 3, flex: 1 }}>
                <Label size={14} weight="500">
                  {t.events[event.type]}
                </Label>
                <Label size={12} muted>
                  {dateTimeLabel(event.at, format)}
                </Label>
              </View>
            </View>
          ))}
      </Card>
      <View style={{ marginTop: 26 }}>
        <Button
          title={t.delete}
          variant="danger"
          disabled={busy}
          icon={<Trash2 size={17} color={colors.danger} />}
          onPress={() =>
            confirm(
              t.confirmDelete,
              t.deleteBody,
              () =>
                void action(async () => {
                  await useAppStore.getState().remove(id);
                  router.replace('/');
                }),
            )
          }
        />
      </View>
    </Page>
  );
}
