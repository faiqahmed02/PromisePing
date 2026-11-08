import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useState } from 'react';
import { View } from 'react-native';
import BellRing from 'lucide-react-native/icons/bell-ring';
import HeartHandshake from 'lucide-react-native/icons/heart-handshake';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { Button, Label, Page } from './ui';
import { useTheme } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { t } from '@/locales';
import { report } from './ui/dialogs';
export function Onboarding() {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const { colors } = useTheme();
  const icons = [HeartHandshake, BellRing, MessageCircle];
  const Icon = icons[step];
  async function finish() {
    setBusy(true);
    try {
      await useAppStore.getState().updateSettings({ onboarding: true });
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page style={{ flexGrow: 1, justifyContent: 'space-between', paddingTop: 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ backgroundColor: colors.brand, padding: 10, borderRadius: 14 }}>
          <BellRing size={21} color="white" />
        </View>
        <Label size={20} weight="700">
          {t.app}
        </Label>
      </View>
      <Animated.View
        key={step}
        entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}
        style={{ alignItems: 'center', gap: 24, paddingVertical: 35 }}
      >
        <View
          style={{
            width: 230,
            height: 230,
            borderRadius: 115,
            backgroundColor: colors.tint,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 150,
              height: 150,
              borderRadius: 49,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: '-8deg' }],
              boxShadow: '0px 12px 40px rgba(82,101,232,0.12)',
            }}
          >
            <Icon size={70} color={colors.primary} strokeWidth={1.4} />
          </View>
        </View>
        <Label
          size={34}
          weight="700"
          style={{ textAlign: 'center', letterSpacing: -1, maxWidth: 330 }}
        >
          {t.onboardingTitles[step]}
        </Label>
        <Label muted size={16} style={{ textAlign: 'center', maxWidth: 330 }}>
          {t.onboardingBodies[step]}
        </Label>
        <View style={{ flexDirection: 'row', gap: 7, marginTop: 10 }}>
          {icons.map((_, i) => (
            <View
              key={i}
              style={{
                height: 6,
                width: i === step ? 28 : 6,
                borderRadius: 3,
                backgroundColor: i === step ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>
      </Animated.View>
      <View style={{ gap: 10 }}>
        <Button
          title={step === 2 ? t.getStarted : t.continue}
          busy={busy}
          onPress={() => (step === 2 ? void finish() : setStep(step + 1))}
          icon={<ArrowRight size={19} color="white" />}
        />
        <Button title={t.skip} variant="ghost" onPress={() => void finish()} />
        <View
          style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', paddingVertical: 12 }}
        >
          <ShieldCheck color={colors.secondary} size={15} />
          <Label muted size={11}>
            {t.onboardingFoot}
          </Label>
        </View>
      </View>
    </Page>
  );
}
