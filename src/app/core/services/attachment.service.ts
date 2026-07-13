import { Injectable } from '@angular/core';
import { AttachmentFile } from '../models/attachment.model';
import { DbService } from './db.service';
import { generateId } from './id.util';

@Injectable({ providedIn: 'root' })
export class AttachmentService {
  constructor(private db: DbService) {}

  async save(tripId: string, file: File): Promise<AttachmentFile> {
    const attachment: AttachmentFile = {
      id: generateId(),
      tripId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      blob: file,
      createdAt: new Date().toISOString(),
    };
    await this.db.putAttachment(attachment);
    return attachment;
  }

  async get(fileId: string): Promise<AttachmentFile | undefined> {
    return this.db.getAttachment(fileId);
  }

  async remove(fileId: string): Promise<void> {
    await this.db.deleteAttachment(fileId);
  }

  /** BlobをobjectURL化して新規タブで開く。閲覧用のfire-and-forgetヘルパー。 */
  async openInNewTab(fileId: string): Promise<void> {
    const attachment = await this.get(fileId);
    if (!attachment) return;
    const url = URL.createObjectURL(attachment.blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
