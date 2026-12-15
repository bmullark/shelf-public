jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-constants', () => ({ expoConfig: { extra: { eas: { projectId: 'p1' } } } }));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
}));

import * as Notifications from 'expo-notifications';
import { unregisterFromPush } from '../pushNotifications';

const mocked = Notifications as jest.Mocked<typeof Notifications>;
const unregisterMock = (result: Promise<unknown>) => jest.fn(() => ({ unwrap: () => result }));

describe('unregisterFromPush (UX audit F7)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('unregisters this device token', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ status: 'granted' } as never);
    mocked.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[x]' } as never);
    const unregister = unregisterMock(Promise.resolve({}));
    await unregisterFromPush(unregister as never);
    expect(unregister).toHaveBeenCalledWith({ token: 'ExponentPushToken[x]' });
  });

  it('skips when notifications were never allowed', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ status: 'denied' } as never);
    const unregister = unregisterMock(Promise.resolve({}));
    await unregisterFromPush(unregister as never);
    expect(unregister).not.toHaveBeenCalled();
  });

  it('never throws, so logout still goes ahead', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ status: 'granted' } as never);
    mocked.getExpoPushTokenAsync.mockResolvedValue({ data: 't' } as never);
    const unregister = unregisterMock(Promise.reject(new Error('offline')));
    await expect(unregisterFromPush(unregister as never)).resolves.toBeUndefined();
  });
});
