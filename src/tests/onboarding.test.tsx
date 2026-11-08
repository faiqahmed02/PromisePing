import { fireEvent, render } from '@testing-library/react-native';
import { Onboarding } from '@/components/Onboarding';
import { t } from '@/locales';
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: jest.requireActual('react-native').View },
  FadeIn: { duration: () => ({ reduceMotion: () => undefined }) },
  ReduceMotion: { System: 'system' },
}));
const mockUpdate = jest.fn(async () => {});
jest.mock('@/theme', () => ({
  useTheme: () => ({
    colors: {
      background: '#F8F9FD',
      surface: '#fff',
      primary: '#5265E8',
      secondary: '#73798D',
      text: '#171B2B',
      tint: '#EEF0FF',
      border: '#EAECF4',
    },
  }),
}));
jest.mock('@/store/useAppStore', () => ({
  useAppStore: { getState: () => ({ updateSettings: mockUpdate }) },
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
afterEach(() => mockUpdate.mockClear());
test('continues through three steps and persists completion', async () => {
  const screen = await render(<Onboarding />);
  expect(screen.getByText(t.onboardingTitles[0])).toBeTruthy();
  await fireEvent.press(screen.getByText(t.continue));
  expect(screen.getByText(t.onboardingTitles[1])).toBeTruthy();
  await fireEvent.press(screen.getByText(t.continue));
  expect(screen.getByText(t.onboardingTitles[2])).toBeTruthy();
  await fireEvent.press(screen.getByText(t.getStarted));
  expect(mockUpdate).toHaveBeenCalledWith({ onboarding: true });
});
test('skip persists completion', async () => {
  const screen = await render(<Onboarding />);
  await fireEvent.press(screen.getByText(t.skip));
  expect(mockUpdate).toHaveBeenCalledWith({ onboarding: true });
});
