import { useColorScheme } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
export const light = {
  background: '#F5F5FB',
  surface: '#FFFFFF',
  text: '#171B2B',
  secondary: '#646C80',
  primary: '#4556CB',
  brand: '#303DAD',
  tint: '#EEF0FF',
  border: '#EAECF4',
  success: '#10745C',
  successTint: '#E8F7F1',
  danger: '#B33E51',
  dangerTint: '#F7DFE4',
  warning: '#8F5A10',
  warningTint: '#FFF5DE',
  muted: '#F3F3F8',
  nav: '#26349A',
  segment: '#E8E7F2',
  search: '#EEEDF5',
  dangerBorder: '#EBCBD3',
  dangerTrack: '#E9BAC5',
  backdrop: '#DDD9F4',
};
export const dark: typeof light = {
  background: '#111420',
  surface: '#1C2031',
  text: '#F2F3FC',
  secondary: '#A4ABC1',
  primary: '#A0ACFF',
  brand: '#5265E8',
  tint: '#2B3253',
  border: '#30374B',
  success: '#70D7B6',
  successTint: '#183B34',
  danger: '#FF9BA9',
  dangerTint: '#472632',
  warning: '#F1CD82',
  warningTint: '#413622',
  muted: '#272D40',
  nav: '#26349A',
  segment: '#30344B',
  search: '#252A40',
  dangerBorder: '#633844',
  dangerTrack: '#6F3A4A',
  backdrop: '#322B55',
};
export function useTheme() {
  const scheme = useColorScheme();
  const preference = useAppStore((s) => s.settings.theme);
  const isDark = preference === 'dark' || (preference === 'system' && scheme === 'dark');
  return { colors: isDark ? dark : light, isDark };
}
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };
