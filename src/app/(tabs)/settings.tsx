import { useState } from 'react';
import { Platform, View } from 'react-native';
import { router } from 'expo-router';
import UserRound from 'lucide-react-native/icons/user-round';
import { accountConfigured } from '@/features/auth/config';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';
import BellRing from 'lucide-react-native/icons/bell-ring';
import Download from 'lucide-react-native/icons/download';
import Upload from 'lucide-react-native/icons/upload';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { useAppStore } from '@/store/useAppStore';
import { Settings, tones } from '@/features/promises/model';
import { exportFile, pickBackup } from '@/features/backup/files';
import { t, interpolate } from '@/locales';
import { useTheme } from '@/theme';
import { Button, Card, Chip, Label, Page, ScreenHeader, SectionHeading, ui } from '@/components/ui';
import { confirm, notify, report } from '@/components/ui/dialogs';
export default function SettingsScreen() {
  const settings = useAppStore((s) => s.settings),
    permission = useAppStore((s) => s.permission);
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  const update = (patch: Partial<Settings>) =>
    void run(() => useAppStore.getState().updateSettings(patch));
  async function importData() {
    try {
      setBusy(true);
      const raw = await pickBackup();
      if (raw)
        confirm(
          t.importTitle,
          t.importBody,
          () =>
            void run(async () => {
              await useAppStore.getState().importBackup(raw);
              notify(t.imported);
            }),
          false,
        );
    } catch {
      notify(t.errors.invalidBackup);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <ScreenHeader title={t.settingsTitle} subtitle={t.settingsSubtitle} back={false} />
      <Card style={{ gap: 10 }}>
        <Label muted size={13}>
          {t.auth.accountSubtitle}
        </Label>
        <Button
          title={t.auth.account}
          variant="secondary"
          onPress={() => router.push('/account')}
          icon={<UserRound size={17} color={colors.primary} />}
        />
      </Card>
      <SectionHeading title={t.preferences} />
      <Card style={{ gap: 22 }}>
        <View style={{ gap: 10 }}>
          <Label weight="600" size={14}>
            {t.defaultReminder}
          </Label>
          <View style={ui.wrap}>
            {(['due', 'dayBefore', 'threeBefore', 'none'] as const).map((key) => (
              <Chip
                key={key}
                title={t[key]}
                selected={settings.defaultReminder === key}
                onPress={() => update({ defaultReminder: key })}
              />
            ))}
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <Label weight="600" size={14}>
            {t.preferredTone}
          </Label>
          <View style={ui.wrap}>
            {tones.map((key) => (
              <Chip
                key={key}
                title={t[key]}
                selected={settings.tone === key}
                onPress={() => update({ tone: key })}
              />
            ))}
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <Label weight="600" size={14}>
            {t.theme}
          </Label>
          <View style={ui.wrap}>
            {(['light', 'dark', 'system'] as const).map((key) => (
              <Chip
                key={key}
                title={t[key]}
                selected={settings.theme === key}
                onPress={() => update({ theme: key })}
              />
            ))}
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <Label weight="600" size={14}>
            {t.timeFormat}
          </Label>
          <View style={ui.wrap}>
            {(['device', 'twelve', 'twentyFour'] as const).map((key) => (
              <Chip
                key={key}
                title={t[key]}
                selected={settings.timeFormat === key}
                onPress={() => update({ timeFormat: key })}
              />
            ))}
          </View>
        </View>
        <View style={ui.row}>
          <Label weight="600" size={14}>
            {t.language}
          </Label>
          <Label muted size={14}>
            {t.english}
          </Label>
        </View>
      </Card>
      <SectionHeading title={t.notifications} />
      <Card style={{ gap: 15 }}>
        <View style={ui.row}>
          <Label size={14} weight="600">
            {t.permission}
          </Label>
          <Label muted size={13}>
            {t[permission]}
          </Label>
        </View>
        <Label muted size={12}>
          {t.notificationInfo} {t.capacityInfo}
        </Label>
        {permission !== 'granted' && (
          <Button
            title={t.enableNotifications}
            variant="secondary"
            busy={busy}
            disabled={Platform.OS === 'web'}
            onPress={() => void run(() => useAppStore.getState().requestPermission())}
            icon={<BellRing size={17} color={colors.primary} />}
          />
        )}
        <Button
          title={t.openSettings}
          variant="ghost"
          disabled={Platform.OS === 'web' || busy}
          onPress={() => void run(() => Linking.openSettings())}
        />
      </Card>
      <SectionHeading title={t.data} />
      <Card style={{ gap: 14 }}>
        <Label muted size={12}>
          {t.backupInfo}
        </Label>
        <Button
          title={t.export}
          variant="secondary"
          disabled={busy}
          onPress={() => void run(() => exportFile(useAppStore.getState().exportBackup()))}
          icon={<Download size={17} color={colors.primary} />}
        />
        <Button
          title={t.import}
          variant="secondary"
          disabled={busy}
          onPress={() => void importData()}
          icon={<Upload size={17} color={colors.primary} />}
        />
        <Button
          title={t.clear}
          variant="danger"
          disabled={busy}
          onPress={() =>
            confirm(
              t.clearTitle,
              accountConfigured
                ? `${t.clearBody} ${t.auth.clearSession} ${t.sync.clearCloudNote}`
                : t.clearBody,
              () =>
                void run(async () => {
                  if (accountConfigured)
                    await (await import('@/features/auth/service')).signOutAccount();
                  await useAppStore.getState().clear();
                }),
              true,
              t.clear,
            )
          }
          icon={<Trash2 size={17} color={colors.danger} />}
        />
      </Card>
      <Card
        style={{ marginTop: 25, gap: 12, backgroundColor: colors.tint, borderColor: colors.tint }}
      >
        <ShieldCheck color={colors.primary} size={25} />
        <Label weight="600">{t.privacy}</Label>
        <Label muted size={12}>
          {t.privacyBody}
        </Label>
      </Card>
      <Label muted size={11} style={{ textAlign: 'center', marginTop: 25 }}>
        {t.app} · {interpolate(t.version, { version: Constants.expoConfig?.version ?? '1.0.0' })}
      </Label>
    </Page>
  );
}
