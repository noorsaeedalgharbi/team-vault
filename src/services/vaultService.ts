import type {
  AdminDashboardSummary,
  FileAccessResult,
  FileRecipient,
  SharedFileItem,
  UserProfile,
  VaultFile,
} from '../domain/types';

export interface IVaultService {
  readonly mode: 'supabase' | 'sandbox';

  getCurrentSessionUser(): Promise<UserProfile | null>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signOut(): Promise<void>;

  listMyFiles(): Promise<VaultFile[]>;
  uploadPdf(
    file: File,
    onProgress: (percent: number) => void
  ): Promise<VaultFile>;
  downloadFile(fileId: string, fileName: string): Promise<void>;
  deleteFile(fileId: string): Promise<void>;

  listFileRecipients(fileId: string): Promise<FileRecipient[]>;
  shareFileByEmail(fileId: string, recipientEmail: string): Promise<FileRecipient>;
  revokeShare(shareId: string): Promise<void>;

  listSharedWithMe(): Promise<SharedFileItem[]>;
  checkFileAccess(fileId: string): Promise<FileAccessResult>;

  getAdminDashboardSummary(): Promise<AdminDashboardSummary>;
}
