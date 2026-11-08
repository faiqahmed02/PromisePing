import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import Copy from 'lucide-react-native/icons/copy';
import Mail from 'lucide-react-native/icons/mail';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Share2 from 'lucide-react-native/icons/share-2';
import Sparkles from 'lucide-react-native/icons/sparkles';
import { useAppStore } from '@/store/useAppStore';
import { generateMessage } from '@/features/templates/generate';
import { Tone, tones } from '@/features/promises/model';
import { interpolate, t } from '@/locales';
import { useTheme } from '@/theme';
import { Button, Card, Chip, Field, Label, Page, ScreenHeader, ui } from '@/components/ui';
import { confirm, notify } from '@/components/ui/dialogs';
export default function FollowUp() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useAppStore((s) => s.promises.find((p) => p.id === id));
  const preferred = useAppStore((s) => s.settings.tone);
  const [tone, setTone] = useState<Tone>(preferred);
  const [message, setMessage] = useState(() => (p ? generateMessage(p, preferred) : ''));
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const { colors } = useTheme();
  function choose(next: Tone) {
    if (!p || next === tone) return;
    const replace = () => {
      setTone(next);
      setMessage(generateMessage(p, next));
      setEdited(false);
    };
    if (edited) confirm(t.discardTitle, t.discardBody, replace, false);
    else replace();
  }
  async function perform(fn: () => Promise<unknown>) {
    if (!message.trim()) {
      notify(t.errors.noMessage);
      return;
    }
    setBusy(true);
    try {
      await fn();
    } catch {
      notify(t.errors.share);
    } finally {
      setBusy(false);
    }
  }
  async function share() {
    if (Platform.OS === 'web') {
      if (navigator.share) await navigator.share({ text: message });
      else {
        await Clipboard.setStringAsync(message);
        notify(t.copied);
      }
    } else await Share.share({ message });
  }
  async function open(kind: 'sms' | 'email' | 'whatsapp') {
    const text = encodeURIComponent(message);
    const phone = (p?.contactPhone ?? '').replace(/[^+\d]/g, '');
    const safePhone = /^\+?\d{3,15}$/.test(phone) ? phone : '';
    const url =
      kind === 'sms'
        ? `sms:${encodeURIComponent(safePhone)}${Platform.OS === 'ios' ? '&' : '?'}body=${text}`
        : kind === 'email'
          ? `mailto:${encodeURIComponent(p?.contactEmail ?? '')}?subject=${encodeURIComponent(interpolate(t.followSubject, { promise: p?.title ?? '' }))}&body=${text}`
          : `https://wa.me/?text=${text}`;
    await Linking.openURL(url);
  }
  if (!p)
    return (
      <Page>
        <ScreenHeader title={t.notFound} />
      </Page>
    );
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Page>
        <ScreenHeader title={t.followTitle} subtitle={t.followSubtitle} />
        <Card style={{ flexDirection: 'row', gap: 12, marginBottom: 25 }}>
          <Sparkles color={colors.primary} size={21} />
          <View style={{ flex: 1, gap: 3 }}>
            <Label size={13} muted>
              {p.personName}
            </Label>
            <Label size={15} weight="600">
              {p.title}
            </Label>
          </View>
        </Card>
        <View style={[ui.wrap, { marginBottom: 22 }]}>
          {tones.map((key) => (
            <Chip key={key} title={t[key]} selected={tone === key} onPress={() => choose(key)} />
          ))}
        </View>
        <Field
          label={t.message}
          value={message}
          onChangeText={(value) => {
            setMessage(value);
            setEdited(true);
          }}
          multiline
          maxLength={10000}
          style={{ minHeight: 230, textAlignVertical: 'top', lineHeight: 26, padding: 20 }}
        />
        <View style={{ gap: 12, marginTop: 24 }}>
          <Button
            title={t.copy}
            busy={busy}
            onPress={() =>
              void perform(async () => {
                await Clipboard.setStringAsync(message);
                notify(t.copied);
              })
            }
            icon={<Copy color="white" size={18} />}
          />
          <Button
            title={t.share}
            variant="secondary"
            disabled={busy}
            onPress={() => void perform(share)}
            icon={<Share2 color={colors.primary} size={18} />}
          />
          <View style={[ui.wrap, { justifyContent: 'center' }]}>
            <Button
              compact
              title={t.sms}
              variant="ghost"
              disabled={busy}
              onPress={() => void perform(() => open('sms'))}
              icon={<MessageCircle size={16} color={colors.primary} />}
            />
            <Button
              compact
              title={t.email}
              variant="ghost"
              disabled={busy}
              onPress={() => void perform(() => open('email'))}
              icon={<Mail size={16} color={colors.primary} />}
            />
            <Button
              compact
              title={t.whatsapp}
              variant="ghost"
              disabled={busy}
              onPress={() => void perform(() => open('whatsapp'))}
            />
          </View>
          <Label muted size={12} style={{ textAlign: 'center', marginTop: 8 }}>
            {t.shareNote}
          </Label>
        </View>
      </Page>
    </KeyboardAvoidingView>
  );
}
