import { fireEvent, render, waitFor } from '@testing-library/react-native';
import PromiseForm from '@/app/promises/new';
import { defaultSettings } from '@/features/promises/model';
import { t } from '@/locales';
const mockSave = jest.fn(async () => 'test-promise');
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    back: jest.fn(),
    canGoBack: () => false,
  },
}));
jest.mock('@/store/useAppStore', () => ({
  useAppStore: Object.assign(
    (select: (s: unknown) => unknown) =>
      select({
        promises: [],
        settings: jest.requireActual('@/features/promises/model').defaultSettings,
      }),
    { getState: () => ({ save: mockSave, scope: null }) },
  ),
}));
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
jest.mock('expo-contacts', () => ({
  Contact: { presentPicker: jest.fn() },
  requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
}));
jest.mock('@/components/ui/DateField', () => ({ DateField: () => null }));
test('validates empty fields and saves the core two-field journey', async () => {
  const screen = await render(<PromiseForm />);
  await fireEvent.press(screen.getByText(t.save));
  expect(mockSave).not.toHaveBeenCalled();
  expect(screen.getByText(t.errors.title)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(t.titleLabel), 'Send the brief');
  await fireEvent.changeText(screen.getByLabelText(t.personLabel), 'Alex');
  await fireEvent.press(screen.getByText(t.none));
  await fireEvent.press(screen.getByText(t.save));
  await waitFor(() =>
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/promises/[id]',
      params: { id: 'test-promise' },
    }),
  );
  expect(mockSave).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Send the brief', personName: 'Alex', reminder: 'none' }),
    undefined,
    expect.any(Object),
    null,
  );
  expect(defaultSettings.language).toBe('en');
});
