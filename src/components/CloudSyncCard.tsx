import { useState } from 'react';
import { View } from 'react-native';
import Cloud from 'lucide-react-native/icons/cloud';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme';
import { t } from '@/locales';
import { Button, Card, Label, ui } from '@/components/ui';
import { confirm, report } from '@/components/ui/dialogs';
export function CloudSyncCard({ uid, disabled }: { uid: string; disabled?: boolean }) {
  const { colors } = useTheme();
  const selected = useAppStore((s) => s.settings.syncAccountId === uid);
  const active = useAppStore((s) => s.scope === uid);
  const status = useAppStore((s) => s.syncStatus);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  async function run(work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card style={{ gap: 13 }}>
      <View style={[ui.row, { justifyContent: 'flex-start' }]}>
        <Cloud size={21} color={colors.primary} />
        <Label weight="700">{t.sync.title}</Label>
      </View>
      <Label muted size={13} accessibilityLiveRegion="polite">
        {t.sync[selected ? status : 'off']}
      </Label>
      {!selected ? (
        <Button
          title={t.sync.enable}
          disabled={disabled}
          busy={busy}
          onPress={() =>
            confirm(
              t.sync.enableTitle,
              t.sync.enableBody,
              () => void run(() => useAppStore.getState().setSyncAccount(uid)),
              false,
              t.sync.enable,
            )
          }
        />
      ) : (
        <>
          {active && (
            <Button
              title={t.sync.copy}
              disabled={disabled || status !== 'synced'}
              busy={busy}
              variant="secondary"
              onPress={() =>
                confirm(
                  t.sync.copyTitle,
                  t.sync.copyBody,
                  () =>
                    void run(async () => {
                      await useAppStore.getState().copyGuestPromises();
                      setCopied(true);
                    }),
                  false,
                  t.sync.copy,
                )
              }
            />
          )}
          {copied && (
            <Label size={12} style={{ color: colors.success }}>
              {t.sync.copied}
            </Label>
          )}
          {(status === 'error' || status === 'waiting') && (
            <Button
              title={t.sync.retry}
              disabled={disabled || busy}
              variant="ghost"
              onPress={() => useAppStore.getState().retrySync()}
            />
          )}
          <Button
            title={t.sync.disable}
            disabled={disabled || busy}
            variant="ghost"
            onPress={() => void run(() => useAppStore.getState().setSyncAccount(undefined))}
          />
        </>
      )}
    </Card>
  );
}
