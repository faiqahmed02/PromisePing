import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { NotificationResponse } from 'expo-notifications';
import { useNotificationRouting } from '@/features/reminders/useNotificationRouting';
const mockPush = jest.fn();
const mockRemove = jest.fn();
let mockInitial: NotificationResponse | null = null;
let mockListener: (response: NotificationResponse) => void = () => {};
jest.mock('expo-router', () => ({ router: { push: (...args: unknown[]) => mockPush(...args) } }));
jest.mock('@/store/useAppStore', () => ({
  useAppStore: { getState: () => ({ promises: [{ id: 'exists' }] }) },
}));
jest.mock('expo-notifications', () => ({
  getLastNotificationResponseAsync: jest.fn(async () => mockInitial),
  clearLastNotificationResponseAsync: jest.fn(async () => {}),
  addNotificationResponseReceivedListener: jest.fn((listener) => {
    mockListener = listener;
    return { remove: mockRemove };
  }),
}));
const response = (id: string): NotificationResponse =>
  ({
    notification: {
      date: 1,
      request: { identifier: 'local-test', content: { data: { promiseId: id } } },
    },
    actionIdentifier: 'default',
  }) as unknown as NotificationResponse;
beforeEach(() => {
  jest.clearAllMocks();
  mockInitial = null;
});
test('opens the matching promise on cold start once, ignoring duplicate live responses', async () => {
  mockInitial = response('exists');
  await renderHook(() => useNotificationRouting(true));
  await waitFor(() =>
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/promises/[id]', params: { id: 'exists' } }),
  );
  await act(async () => {
    mockListener(mockInitial!);
  });
  expect(mockPush).toHaveBeenCalledTimes(1);
});
test('opens a valid foreground response', async () => {
  await renderHook(() => useNotificationRouting(true));
  await act(async () => {
    mockListener(response('exists'));
  });
  await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));
});
test('ignores missing promises and removes its listener on unmount', async () => {
  mockInitial = response('deleted');
  const hook = await renderHook(() => useNotificationRouting(true));
  await act(async () => {});
  expect(mockPush).not.toHaveBeenCalled();
  await hook.unmount();
  expect(mockRemove).toHaveBeenCalledTimes(1);
  await act(async () => {
    mockListener(response('exists'));
  });
  expect(mockPush).not.toHaveBeenCalled();
});
test('waits until storage and onboarding are ready', async () => {
  mockInitial = response('exists');
  await renderHook(() => useNotificationRouting(false));
  expect(mockPush).not.toHaveBeenCalled();
});
