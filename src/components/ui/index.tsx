import React, { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Check from 'lucide-react-native/icons/check';
import X from 'lucide-react-native/icons/x';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/theme';
import { t } from '@/locales';
export function Label({
  children,
  muted,
  size = 15,
  weight = '400',
  style,
  ...props
}: TextProps & {
  children?: ReactNode;
  muted?: boolean;
  size?: number;
  weight?: '400' | '500' | '600' | '700' | '800';
}) {
  const { colors } = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          color: muted ? colors.secondary : colors.text,
          fontSize: size,
          fontWeight: weight,
          lineHeight: size * 1.45,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Page({
  children,
  scroll = true,
  tinted = false,
  surface = false,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  tinted?: boolean;
  surface?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: surface ? colors.surface : colors.background }}
    >
      {tinted && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="promise-wash" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.backdrop} stopOpacity={0.9} />
                <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#promise-wash)" />
          </Svg>
        </View>
      )}
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page, style]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[ui.page, { flex: 1 }, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}
export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  busy,
  compact,
  testID,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: ReactNode;
  disabled?: boolean;
  busy?: boolean;
  compact?: boolean;
  testID?: string;
}) {
  const { colors } = useTheme();
  const color =
    variant === 'primary' ? '#FFFFFF' : variant === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      testID={testID}
      accessibilityState={{ disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: compact ? 44 : 54,
          paddingHorizontal: compact ? 15 : 20,
          paddingVertical: 12,
          borderRadius: 17,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
          backgroundColor:
            variant === 'primary'
              ? colors.brand
              : variant === 'secondary'
                ? colors.tint
                : variant === 'danger'
                  ? colors.dangerTint
                  : 'transparent',
          opacity: disabled || busy ? 0.5 : pressed ? 0.75 : 1,
        },
      ]}
    >
      {busy ? <ActivityIndicator color={color} /> : icon}
      <Label weight="600" style={{ color }} size={compact ? 13 : 15}>
        {title}
      </Label>
    </Pressable>
  );
}
export function IconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 46,
        height: 46,
        borderRadius: 16,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: 22,
          padding: 20,
          borderWidth: 1,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Field({
  label,
  error,
  style,
  minimal = false,
  ...props
}: TextInputProps & { label?: string; error?: string; minimal?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {label && (
        <Label
          weight="600"
          size={minimal ? 11 : 14}
          style={
            minimal
              ? { textTransform: 'uppercase', letterSpacing: 1, color: colors.secondary }
              : undefined
          }
        >
          {label}
        </Label>
      )}
      <TextInput
        {...props}
        accessibilityLabel={label ?? props.accessibilityLabel}
        placeholderTextColor={colors.secondary}
        style={[
          {
            minHeight: 54,
            borderWidth: minimal ? 0 : 1,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: 15,
            backgroundColor: minimal ? colors.muted : colors.surface,
            color: colors.text,
            paddingHorizontal: 16,
            paddingVertical: 14,
            fontSize: 16,
            textAlign: 'auto',
          },
          style,
        ]}
      />
      {error && (
        <Label accessibilityRole="alert" size={13} style={{ color: colors.danger }}>
          {error}
        </Label>
      )}
    </View>
  );
}
export function Chip({
  title,
  selected,
  onPress,
}: {
  title: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: 16,
        paddingVertical: 11,
        borderRadius: 14,
        backgroundColor: selected ? colors.tint : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Label
        size={13}
        weight={selected ? '600' : '500'}
        style={{ color: selected ? colors.primary : colors.secondary }}
      >
        {title}
      </Label>
    </Pressable>
  );
}
export function ScreenHeader({
  title,
  subtitle,
  back = true,
  action,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 22, marginBottom: 25 }}>
      {back && (
        <View style={ui.row}>
          <IconButton
            label={t.back}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          >
            <ArrowLeft size={21} color={colors.text} />
          </IconButton>
          {action}
        </View>
      )}
      <View style={{ gap: 8 }}>
        <Label size={29} weight="700" style={{ letterSpacing: -0.9 }}>
          {title}
        </Label>
        {subtitle && <Label muted>{subtitle}</Label>}
      </View>
    </View>
  );
}
export function Empty({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 42, paddingHorizontal: 12, gap: 13 }}>
      <View
        style={{
          width: 74,
          height: 74,
          borderRadius: 26,
          backgroundColor: colors.tint,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 8,
        }}
      >
        <Check size={30} color={colors.primary} />
      </View>
      <Label size={20} weight="600" style={{ textAlign: 'center' }}>
        {title}
      </Label>
      <Label muted style={{ textAlign: 'center', maxWidth: 300 }}>
        {body}
      </Label>
      {action && <View style={{ marginTop: 10 }}>{action}</View>}
    </View>
  );
}
export function Notice({ message, onClose }: { message: string; onClose?: () => void }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        padding: 16,
        backgroundColor: colors.warningTint,
        borderRadius: 16,
        flexDirection: 'row',
        gap: 10,
        alignItems: 'center',
        marginBottom: 16,
      }}
    >
      <Label size={13} style={{ flex: 1, color: colors.warning }}>
        {message}
      </Label>
      {onClose && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.close}
          onPress={onClose}
          style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <X color={colors.warning} size={18} />
        </Pressable>
      )}
    </View>
  );
}
export function SectionHeading({
  title,
  right,
  onPress,
}: {
  title: string;
  right?: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[ui.row, { marginBottom: 14, marginTop: 26 }]}>
      <Label size={19} weight="700">
        {title}
      </Label>
      {right && (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={{ minHeight: 44, flexDirection: 'row', gap: 5, alignItems: 'center' }}
        >
          <Label size={13} style={{ color: colors.primary }}>
            {right}
          </Label>
          <ArrowRight size={14} color={colors.primary} />
        </Pressable>
      )}
    </View>
  );
}
export const ui = StyleSheet.create({
  page: { padding: 24, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stack: { gap: 20 },
});
