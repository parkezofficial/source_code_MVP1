import { CHAT_SENDERS } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { chatService } from '@/services/chat.service';
import type { ChatMessagesResponse, ChatThreadDTO } from '@/types/TypesApi';
import type { ChatMessage } from '@/types/TypesDomain';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn(() => ({
    getString: () => undefined,
    getNumber: () => undefined,
    getBoolean: () => undefined,
    set: () => undefined,
    remove: () => false,
    clearAll: () => undefined,
  })),
}));

describe('chatService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches threads and paginated messages', async () => {
    const threads: ChatThreadDTO[] = [
      {
        id: 'thread-1',
        bookingId: 'bk-1',
        participantName: 'Rohan Mehta',
        spotName: 'Greenwood Driveway',
        lastMessage: 'Gate is open',
        updatedAt: '2026-12-22T10:15:00.000Z',
        unreadCount: 1,
      },
    ];
    const messagesPage: ChatMessagesResponse = {
      items: [
        {
          id: 'msg-1',
          sender: CHAT_SENDERS.HOST,
          text: 'Gate is open',
          time: '10:15 AM',
        },
      ],
      nextCursor: null,
    };

    const getSpy = jest
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce(threads)
      .mockResolvedValueOnce(messagesPage);

    expect(await chatService.getThreads()).toEqual(threads);
    expect(await chatService.getMessages('thread-1', { limit: 30 })).toEqual(messagesPage);

    expect(getSpy).toHaveBeenNthCalledWith(1, ENDPOINTS.CHAT.THREADS);
    expect(getSpy).toHaveBeenNthCalledWith(2, ENDPOINTS.CHAT.MESSAGES('thread-1'), {
      query: { limit: 30 },
    });
  });

  it('sends a message to ENDPOINTS.CHAT.MESSAGES', async () => {
    const sent: ChatMessage = {
      id: 'msg-2',
      sender: CHAT_SENDERS.DRIVER,
      text: 'Arriving in 5 mins',
      time: '10:16 AM',
    };

    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValueOnce(sent);

    expect(await chatService.sendMessage('thread-1', { text: 'Arriving in 5 mins' })).toEqual(
      sent,
    );
    expect(postSpy).toHaveBeenCalledWith(ENDPOINTS.CHAT.MESSAGES('thread-1'), {
      text: 'Arriving in 5 mins',
    });
  });
});
