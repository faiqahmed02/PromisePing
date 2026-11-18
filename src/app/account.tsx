import { CloudSyncCard } from '@/components/CloudSyncCard';
import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import UserRound from 'lucide-react-native/icons/user-round';
import { useTheme } from '@/theme';
import { t } from '@/locales';
import { Button, Card, Chip, Field, Label, Notice, Page, ScreenHeader, ui } from '@/components/ui';
import { emulatorUrl } from '@/features/auth/config';
import { useAccountSession } from '@/features/auth/useAccountSession';
import {
  accountError,
  emailSchema,
  signInSchema,
  signUpSchema,
  type Credentials,
} from '@/features/auth/validation';

export default function AccountScreen() {
  const { session, refresh, retry } = useAccountSession();
  const { colors } = useTheme();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setErrorMessage] = useState('');
  const {
    control,
    getValues,
    handleSubmit,
    setError,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Credentials>({
    resolver: zodResolver(mode === 'signUp' ? signUpSchema : signInSchema),
    defaultValues: { email: '', password: '' },
  });
  const waiting = busy || isSubmitting;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings'));
  function choose(next: typeof mode) {
    setMode(next);
    setMessage('');
    setErrorMessage('');
    setValue('password', '');
    setShowPassword(false);
    clearErrors();
  }
  async function run(
    work: (service: typeof import('@/features/auth/service')) => Promise<void>,
    feedback?: string,
  ) {
    setBusy(true);
    setMessage('');
    setErrorMessage('');
    try {
      const service = await import('@/features/auth/service');
      await work(service);
      if (feedback) setMessage(feedback);
    } catch (failure) {
      setErrorMessage(accountError(failure));
    } finally {
      setBusy(false);
    }
  }
  async function submit(credentials: Credentials) {
    await run(async (service) => {
      await service.authenticate(mode, credentials);
      setValue('password', '');
      setShowPassword(false);
    });
  }
  function reset() {
    const email = emailSchema.safeParse(getValues('email'));
    if (!email.success) {
      setError('email', { message: t.auth.invalidEmail });
      return;
    }
    void run((service) => service.resetPassword(email.data), t.auth.resetSent);
  }
  const user = session.status === 'ready' ? session.user : null;
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Page surface>
        <ScreenHeader title={t.auth.account} />
        {!!emulatorUrl && <Notice message={t.auth.development} />}
        {!!error && <Notice message={error} onClose={() => setErrorMessage('')} />}
        {!!message && (
          <Label
            accessibilityLiveRegion="polite"
            style={{ color: colors.success, marginBottom: 18 }}
          >
            {message}
          </Label>
        )}
        {session.status === 'loading' ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : session.status === 'disabled' ? (
          <Card style={{ gap: 16 }}>
            <ShieldCheck size={26} color={colors.primary} />
            <Label>{t.auth.unavailable}</Label>
            <Button title={t.auth.continueLocal} onPress={back} />
          </Card>
        ) : session.status === 'error' ? (
          <Card style={{ gap: 16 }}>
            <Label>{t.auth.genericError}</Label>
            <Button title={t.retry} onPress={retry} />
            <Button title={t.auth.continueLocal} variant="ghost" onPress={back} />
          </Card>
        ) : user ? (
          <View style={{ gap: 18 }}>
            <Card style={{ gap: 13 }}>
              <UserRound size={24} color={colors.primary} />
              <Label weight="700">{t.auth.signedIn}</Label>
              <Label>{user.email}</Label>
              <Label
                size={13}
                style={{ color: user.emailVerified ? colors.success : colors.warning }}
              >
                {user.emailVerified ? t.auth.verified : t.auth.unverified}
              </Label>
              <Label muted size={13}>
                {t.auth.localData}
              </Label>
            </Card>
            {!user.emailVerified && (
              <>
                <Button
                  title={t.auth.verify}
                  variant="secondary"
                  disabled={waiting}
                  onPress={() =>
                    void run((service) => service.verifyEmail(), t.auth.verificationSent)
                  }
                />
                <Button
                  title={t.auth.refreshVerification}
                  variant="ghost"
                  disabled={waiting}
                  onPress={() =>
                    void run(async (service) => {
                      refresh(await service.refreshAccount());
                    })
                  }
                />
              </>
            )}
            <CloudSyncCard uid={user.uid} disabled={waiting} />
            <Button
              title={t.auth.signOut}
              variant="secondary"
              disabled={waiting}
              onPress={() =>
                void run(async (service) => {
                  setDeletePassword('');
                  setDeleting(false);
                  await useAppStore.getState().setSyncAccount(undefined);
                  await service.signOutAccount();
                })
              }
            />
            {deleting ? (
              <Card style={{ gap: 12 }}>
                <Label weight="700">{t.auth.deleteTitle}</Label>
                <Label muted size={13}>
                  {t.auth.deleteBody}
                </Label>
                <Field
                  minimal
                  label={t.auth.password}
                  value={deletePassword}
                  onChangeText={setDeletePassword}
                  autoComplete="current-password"
                  secureTextEntry
                  editable={!waiting}
                />
                <Button
                  title={t.auth.deleteAccount}
                  variant="danger"
                  busy={waiting}
                  disabled={!deletePassword}
                  onPress={() =>
                    void run(async (service) => {
                      await service.deleteAccount(deletePassword);
                      setDeletePassword('');
                      setDeleting(false);
                      await useAppStore.getState().eraseAccountCache(user.uid);
                    })
                  }
                />
                <Button
                  title={t.cancel}
                  variant="ghost"
                  disabled={waiting}
                  onPress={() => {
                    setDeletePassword('');
                    setDeleting(false);
                  }}
                />
              </Card>
            ) : (
              <Button
                title={t.auth.deleteAccount}
                variant="danger"
                disabled={waiting}
                onPress={() => setDeleting(true)}
              />
            )}
          </View>
        ) : (
          <View style={{ gap: 22 }}>
            <View style={ui.wrap}>
              <Chip
                title={t.auth.signIn}
                selected={mode === 'signIn'}
                onPress={() => {
                  if (!waiting) choose('signIn');
                }}
              />
              <Chip
                title={t.auth.signUp}
                selected={mode === 'signUp'}
                onPress={() => {
                  if (!waiting) choose('signUp');
                }}
              />
            </View>
            <View style={{ gap: 7 }}>
              <Label size={27} weight="700" style={{ letterSpacing: -0.6 }}>
                {mode === 'signUp' ? t.auth.signUpTitle : t.auth.signInTitle}
              </Label>
              <Label muted>{t.auth.localData}</Label>
            </View>
            <Controller
              control={control}
              name="email"
              render={({ field: { value, onChange, onBlur } }) => (
                <Field
                  minimal
                  label={t.auth.email}
                  placeholder={t.auth.emailPlaceholder}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  keyboardType="email-address"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={254}
                  editable={!waiting}
                />
              )}
            />
            <View style={{ gap: 3 }}>
              <Controller
                control={control}
                name="password"
                render={({ field: { value, onChange, onBlur } }) => (
                  <Field
                    minimal
                    label={t.auth.password}
                    placeholder={t.auth.passwordPlaceholder}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.password?.message}
                    secureTextEntry={!showPassword}
                    autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={4096}
                    editable={!waiting}
                  />
                )}
              />
              <View style={{ alignSelf: 'flex-end' }}>
                <Button
                  compact
                  title={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                  variant="ghost"
                  onPress={() => setShowPassword(!showPassword)}
                />
              </View>
            </View>
            <Button
              title={t.auth[mode]}
              busy={waiting}
              onPress={() => void handleSubmit(submit)()}
            />
            {mode === 'signIn' && (
              <Button title={t.auth.reset} variant="secondary" disabled={waiting} onPress={reset} />
            )}
            <Button title={t.auth.continueLocal} variant="ghost" onPress={back} />
            <Label muted size={12}>
              {t.auth.onlineRequired}
            </Label>
          </View>
        )}
      </Page>
    </KeyboardAvoidingView>
  );
}
