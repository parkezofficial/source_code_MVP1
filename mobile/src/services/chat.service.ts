import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  ChatMessagesQueryParams,
  ChatMessagesResponse,
  ChatThreadDTO,
  SendChatMessageInput,
} from '@/types/TypesApi';
import type { ChatMessage } from '@/types/TypesDomain';

/**
 * Home Parking chat service for listing threads, fetching messages, and sending replies.
 * Commercial Lots do not use in-app chat.
 */
export const chatService = {
  /**
   * Fetches all active Home Parking chat threads for the signed-in driver or homeowner.
   */
  getThreads(): Promise<ChatThreadDTO[]> {
    return apiClient.get<ChatThreadDTO[]>(ENDPOINTS.CHAT.THREADS);
  },

  /**
   * Fetches cursor-paginated messages within a specific Home Parking chat thread.
   */
  getMessages(
    threadId: string,
    params?: ChatMessagesQueryParams,
  ): Promise<ChatMessagesResponse> {
    return apiClient.get<ChatMessagesResponse>(ENDPOINTS.CHAT.MESSAGES(threadId), {
      query: params as Record<string, string | number | boolean | undefined>,
    });
  },

  /**
   * Sends a new text message to a Home Parking chat thread.
   */
  sendMessage(threadId: string, input: SendChatMessageInput): Promise<ChatMessage> {
    return apiClient.post<ChatMessage>(ENDPOINTS.CHAT.MESSAGES(threadId), input);
  },
};
