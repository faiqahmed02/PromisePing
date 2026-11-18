import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Contact, requestPermissionsAsync } from 'expo-contacts';
import UserRound from 'lucide-react-native/icons/user-round';
import {
  PromiseInput,
  PromiseRecord,
  inputSchema,
  reminderFor,
  reminderOptions,
} from '@/features/promises/model';
import { inDays } from '@/features/promises/dates';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme';
import { t } from '@/locales';
import { Button, Chip, Field, Label, Page, ScreenHeader, ui } from '@/components/ui';
import { DateField } from '@/components/ui/DateField';
import { confirm, notify, report } from '@/components/ui/dialogs';
export default function PromiseForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useAppStore((s) => s.promises.find((p) => p.id === id));
  const defaults = useAppStore((s) => s.settings.defaultReminder);
  const { colors } = useTheme();
  const [workspace] = useState(() => useAppStore.getState().scope);
  const [contact, setContact] = useState<
    Partial<Pick<PromiseRecord, 'contactId' | 'contactEmail' | 'contactPhone'>>
  >({
    contactId: existing?.contactId ?? null,
    contactEmail: existing?.contactEmail ?? null,
    contactPhone: existing?.contactPhone ?? null,
  });
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  const due = existing?.dueAt ?? inDays(1);
  const inferred = existing?.reminderAt
    ? ((['due', 'dayBefore', 'threeBefore'] as const).find(
        (option) => reminderFor(due, option) === existing.reminderAt,
      ) ?? 'custom')
    : 'none';
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PromiseInput>({
    resolver: zodResolver(inputSchema),
    defaultValues: {
      title: existing?.title ?? '',
      personName: existing?.personName ?? '',
      promisedAt: existing?.promisedAt ?? date.toISOString(),
      dueAt: due,
      notes: existing?.notes ?? '',
      reminder: existing ? inferred : defaults,
      customReminderAt: existing?.reminderAt ?? due,
    },
  });
  const reminder = useWatch({ control, name: 'reminder' });
  const dueAt = useWatch({ control, name: 'dueAt' });
  const back = () => {
    const go = () => (router.canGoBack() ? router.back() : router.replace('/'));
    if (isDirty) confirm(t.discardTitle, t.discardBody, go, false);
    else go();
  };
  async function pickContact() {
    try {
      if (Platform.OS === 'web') {
        notify(t.errors.contact);
        return;
      }
      const permission = await requestPermissionsAsync();
      if (!permission.granted) {
        notify(t.errors.contact);
        return;
      }
      const selected = await Contact.presentPicker();
      if (!selected) return;
      const detail = await selected.getDetails();
      setValue(
        'personName',
        detail.fullName ?? [detail.givenName, detail.familyName].filter(Boolean).join(' '),
        { shouldDirty: true, shouldValidate: true },
      );
      setContact({
        contactId: selected.id,
        contactPhone: detail.phones?.[0]?.number ?? null,
        contactEmail: detail.emails?.[0]?.address ?? null,
      });
    } catch {
      notify(t.errors.contact);
    }
  }
  async function submit(input: PromiseInput) {
    try {
      const savedId = await useAppStore.getState().save(input, id, contact, workspace);
      if (id && router.canGoBack()) {
        router.back();
      } else {
        router.replace({ pathname: '/promises/[id]', params: { id: savedId } });
      }
    } catch (e) {
      report(e);
    }
  }
  if (id && !existing)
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
      <Page surface style={{ paddingHorizontal: 22, paddingTop: 14 }}>
        <View style={[ui.row, { marginBottom: 40 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.cancel}
            onPress={back}
            style={{ minWidth: 58, minHeight: 44, justifyContent: 'center' }}
          >
            <Label size={14} style={{ color: colors.primary }}>
              {t.cancel}
            </Label>
          </Pressable>
          <Label size={16} weight="700" style={{ flex: 1, textAlign: 'center' }}>
            {existing ? t.editPromise : t.newPromiseTitle}
          </Label>
          <Button
            compact
            title={t.saveShort}
            busy={isSubmitting}
            onPress={() => void handleSubmit(submit)()}
          />
        </View>
        <View style={{ gap: 30 }}>
          <Controller
            control={control}
            name="title"
            render={({ field: { value, onChange } }) => (
              <Field
                minimal
                label={t.titleLabel}
                placeholder={t.titlePlaceholder}
                value={value}
                onChangeText={onChange}
                multiline
                maxLength={200}
                error={errors.title?.message}
                autoFocus={!existing}
                style={{ minHeight: 92, textAlignVertical: 'top', fontSize: 18, lineHeight: 27 }}
              />
            )}
          />
          <View style={{ gap: 8 }}>
            <Controller
              control={control}
              name="personName"
              render={({ field: { value, onChange } }) => (
                <Field
                  minimal
                  label={t.personLabel}
                  placeholder={t.personPlaceholder}
                  value={value}
                  onChangeText={(text) => {
                    onChange(text);
                    setContact({ contactId: null, contactPhone: null, contactEmail: null });
                  }}
                  maxLength={100}
                  error={errors.personName?.message}
                  autoCapitalize="words"
                />
              )}
            />
            <View style={ui.row}>
              <Button
                compact
                title={t.contacts}
                variant="ghost"
                onPress={() => void pickContact()}
                icon={<UserRound size={16} color={colors.primary} />}
              />
              {!!contact.contactId && (
                <Button
                  compact
                  title={t.clearContact}
                  variant="ghost"
                  onPress={() =>
                    setContact({ contactId: null, contactPhone: null, contactEmail: null })
                  }
                />
              )}
            </View>
            {!!contact.contactId && (
              <Label muted size={12}>
                {t.selectedContact}
              </Label>
            )}
          </View>
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <Controller
            control={control}
            name="promisedAt"
            render={({ field: { value, onChange } }) => (
              <DateField
                label={t.promisedAt}
                value={value}
                onChange={onChange}
                withTime={false}
                error={errors.promisedAt?.message}
              />
            )}
          />
          <View style={{ gap: 14 }}>
            <Controller
              control={control}
              name="dueAt"
              render={({ field: { value, onChange } }) => (
                <DateField
                  label={t.dueAt}
                  value={value}
                  onChange={onChange}
                  error={errors.dueAt?.message}
                />
              )}
            />
            <View style={ui.wrap}>
              {[
                { label: t.tomorrow, days: 1 },
                { label: t.threeDays, days: 3 },
                { label: t.nextWeek, days: 7 },
              ].map((o) => (
                <Chip
                  key={o.days}
                  title={o.label}
                  selected={
                    new Date(dueAt).toDateString() === new Date(inDays(o.days)).toDateString()
                  }
                  onPress={() =>
                    setValue('dueAt', inDays(o.days), { shouldDirty: true, shouldValidate: true })
                  }
                />
              ))}
            </View>
          </View>
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <View style={{ gap: 14 }}>
            <Label
              size={11}
              weight="700"
              muted
              style={{ letterSpacing: 1, textTransform: 'uppercase' }}
            >
              {t.reminder}
            </Label>
            <View style={ui.wrap}>
              {reminderOptions.map((option) => (
                <Chip
                  key={option}
                  title={option === 'custom' ? t.customReminder : t[option]}
                  selected={reminder === option}
                  onPress={() => setValue('reminder', option, { shouldDirty: true })}
                />
              ))}
            </View>
            {reminder === 'custom' && (
              <Controller
                control={control}
                name="customReminderAt"
                render={({ field: { value, onChange } }) => (
                  <DateField
                    label={t.customReminder}
                    value={value}
                    onChange={onChange}
                    error={errors.customReminderAt?.message}
                  />
                )}
              />
            )}
          </View>
          <Controller
            control={control}
            name="notes"
            render={({ field: { value, onChange } }) => (
              <Field
                minimal
                label={t.notes}
                placeholder={t.notesPlaceholder}
                multiline
                numberOfLines={4}
                maxLength={4000}
                value={value}
                onChangeText={onChange}
                error={errors.notes?.message}
                style={{ minHeight: 110, textAlignVertical: 'top' }}
              />
            )}
          />
          <Button
            title={existing ? t.saveChanges : t.save}
            busy={isSubmitting}
            onPress={() => void handleSubmit(submit)()}
          />
          <Label muted size={11} style={{ textAlign: 'center' }}>
            {t.localOnly}
          </Label>
        </View>
      </Page>
    </KeyboardAvoidingView>
  );
}
