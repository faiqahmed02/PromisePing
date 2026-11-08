import { View } from 'react-native';
import { Label } from './index';
import { useTheme } from '@/theme';
import type { DateFieldProps } from './DateField';
export function DateField({ label, value, onChange, error, withTime = true }: DateFieldProps) {
  const { colors } = useTheme();
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, withTime ? 16 : 10);
  return (
    <View style={{ gap: 8 }}>
      <Label size={14} weight="600">
        {label}
      </Label>
      <input
        aria-label={label}
        type={withTime ? 'datetime-local' : 'date'}
        value={local}
        onChange={(e) => {
          if (!e.target.value) return;
          const d = new Date(withTime ? e.target.value : `${e.target.value}T00:00`);
          if (Number.isFinite(d.getTime())) onChange(d.toISOString());
        }}
        style={{
          minHeight: 54,
          boxSizing: 'border-box',
          width: '100%',
          border: `1px solid ${error ? colors.danger : colors.border}`,
          borderRadius: 15,
          padding: 15,
          fontFamily: 'inherit',
          fontSize: 16,
          color: colors.text,
          background: colors.surface,
          colorScheme: colors.background === '#111420' ? 'dark' : 'light',
        }}
      />
      {error && (
        <Label size={13} style={{ color: colors.danger }}>
          {error}
        </Label>
      )}
    </View>
  );
}
