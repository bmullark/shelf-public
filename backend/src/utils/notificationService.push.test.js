const mockSend = jest.fn();
jest.mock('expo-server-sdk', () => {
  const Expo = jest.fn().mockImplementation(() => ({
    chunkPushNotifications: (messages) => [messages],
    sendPushNotificationsAsync: mockSend,
  }));
  Expo.isExpoPushToken = () => true;
  return { Expo };
});
jest.mock('../models/User', () => ({ findById: jest.fn() }));
jest.mock('../models/Notification', () => ({ create: jest.fn() }));
jest.mock('./emailService', () => ({ sendNotificationEmail: jest.fn() }));

const User = require('../models/User');
const Notification = require('../models/Notification');
const { createNotification } = require('./notificationService');

describe('createNotification push payload', () => {
  it('includes the notification type so the app can route the tap', async () => {
    User.findById.mockResolvedValue({ pushTokens: [{ token: 'ExponentPushToken[x]' }], notificationPreferences: {} });
    Notification.create.mockResolvedValue({ sentVia: {}, save: jest.fn() });
    mockSend.mockResolvedValue([]);

    await createNotification({
      recipientId: 'u1',
      type: 'trainer_invitation',
      title: 'Jordan wants to coach you',
      message: 'Accept…',
      data: { token: 'tok' },
    });

    expect(mockSend).toHaveBeenCalledWith([
      expect.objectContaining({ data: { token: 'tok', type: 'trainer_invitation' } }),
    ]);
  });
});
