import { useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Clock3 from 'lucide-react-native/icons/clock-3';
import { useTheme } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { dateLabel, hour12Preference } from '@/features/promises/dates';
import { Button, Label, ui } from './index';
import { t } from '@/locales';
export type DateFieldProps = {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  error?: string;
  withTime?: boolean;
};
export function DateField({ label, value, onChange, error, withTime = true }: DateFieldProps) {
  const [mode, setMode] = useState<'date' | 'time' | null>(null);
  const { colors, isDark } = useTheme();
  const format = useAppStore((s) => s.settings.timeFormat);
  const date = new Date(value);
  const hour12 = hour12Preference(format);
  const picker = mode ? (
    <DateTimePicker
      value={date}
      mode={mode}
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      themeVariant={isDark ? 'dark' : 'light'}
      is24Hour={hour12 === undefined ? undefined : !hour12}
      onDismiss={() => setMode(null)}
      onValueChange={(_, next) => {
        onChange(next.toISOString());
        if (Platform.OS === 'android') setMode(null);
      }}
    />
  ) : null;
  return (
    <View style={{ gap: 8 }}>
      <Label weight="600" size={14}>
        {label}
      </Label>
      <View style={ui.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => setMode('date')}
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            padding: 15,
            borderWidth: 1,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: 15,
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
            minHeight: 54,
          }}
        >
          <CalendarDays color={colors.primary} size={18} />
          <Label size={14}>{dateLabel(value, false)}</Label>
        </Pressable>
        {withTime && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${t.timeFormat}`}
            onPress={() => setMode('time')}
            style={{
              minHeight: 54,
              padding: 15,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 15,
              backgroundColor: colors.surface,
              flexDirection: 'row',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <Clock3 size={17} color={colors.primary} />
            <Label size={13}>
              {new Intl.DateTimeFormat(undefined, {
                hour: 'numeric',
                minute: '2-digit',
                hour12,
              }).format(date)}
            </Label>
          </Pressable>
        )}
      </View>
      {error && (
        <Label size={13} style={{ color: colors.danger }}>
          {error}
        </Label>
      )}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={!!mode}
          transparent
          animationType="none"
          onRequestClose={() => setMode(null)}
        >
          <View style={{ flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end' }}>
            <View
              style={{
                backgroundColor: colors.surface,
                padding: 24,
                paddingBottom: 40,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
              }}
            >
              <Label weight="600">{label}</Label>
              {picker}
              <Button title={t.done} onPress={() => setMode(null)} />
            </View>
          </View>
        </Modal>
      ) : (
        picker
      )}
    </View>
  );
}
