export interface AttachmentFile {
  id: string;
  tripId: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
  createdAt: string;
}
