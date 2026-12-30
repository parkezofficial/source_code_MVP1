import { HTTP_METHODS } from '@/constants/ConstantsDomain';
import { apiClient, isMockApiEnabled } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  PresignUploadInput,
  PresignUploadResponse,
  UploadPurpose,
} from '@/types/TypesApi';

/**
 * Infers a safe MIME type from a local file URI extension for pre-signed uploads.
 */
function inferContentType(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/**
 * Extracts a clean filename from a local picker URI or generates a timestamped fallback.
 */
function extractFileName(uri: string): string {
  const segment = uri.split('/').pop()?.split('?')[0];
  if (segment && segment.includes('.')) {
    return segment;
  }
  return `upload-${Date.now()}.jpg`;
}

/**
 * Direct-to-storage upload service using backend pre-signed URLs (`POST /uploads/presign`)
 * so large images never travel as base64 through the API server.
 */
export const uploadsService = {
  /**
   * Requests a short-lived pre-signed PUT URL and resulting public asset URL from the backend.
   */
  presignUpload(input: PresignUploadInput): Promise<PresignUploadResponse> {
    return apiClient.post<PresignUploadResponse>(ENDPOINTS.UPLOADS.PRESIGN, input);
  },

  /**
   * Uploads a locally picked image via pre-signed URL and returns its persisted URL.
   * In `__DEV__` mock mode, skips the remote binary PUT and preserves the local preview URI
   * so newly selected photos render immediately in Expo Go / simulators.
   */
  async uploadPhotoWithPresign(localUri: string, purpose: UploadPurpose): Promise<string> {
    const contentType = inferContentType(localUri);
    const fileName = extractFileName(localUri);

    const presign = await this.presignUpload({
      fileName,
      contentType,
      purpose,
    });

    if (__DEV__ && isMockApiEnabled()) {
      return localUri;
    }

    const fileResponse = await fetch(localUri);
    const blob = await fileResponse.blob();

    const putResponse = await fetch(presign.uploadUrl, {
      method: HTTP_METHODS.PUT,
      headers: {
        'Content-Type': contentType,
      },
      body: blob,
    });

    if (!putResponse.ok) {
      throw new Error(`Upload failed with status ${putResponse.status}`);
    }

    return presign.publicUrl;
  },
};
