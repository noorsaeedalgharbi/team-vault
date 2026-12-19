export type UserRole = 'student' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface VaultFile {
  id: string;
  ownerId: string;
  fileName: string;
  sizeBytes: number;
  mimeType: 'application/pdf';
  storagePath: string;
  createdAt: string;
}

export interface FileRecipient {
  shareId: string;
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  createdAt: string;
}

export interface SharedFileItem {
  shareId: string;
  fileId: string;
  fileName: string;
  sizeBytes: number;
  uploadedAt: string;
  sharedAt: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
}

export interface FileAccessResult {
  status: 'authorized' | 'denied' | 'not_found';
  file?: {
    id: string;
    fileName: string;
    sizeBytes: number;
    uploadedAt: string;
    ownerName: string;
    isOwner: boolean;
  };
}

export interface AdminAccountSummary {
  accountId: string;
  fullName: string;
  email: string;
  fileCount: number;
  totalBytes: number;
}

export interface AdminDashboardSummary {
  studentCount: number;
  totalFilesCount: number;
  totalBytesUsed: number;
  accounts: AdminAccountSummary[];
}

export type AppErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'AUTHENTICATION_REQUIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'USER_NOT_FOUND'
  | 'SELF_SHARE_NOT_ALLOWED'
  | 'ADMIN_SHARE_NOT_ALLOWED'
  | 'ALREADY_SHARED'
  | 'INVALID_FILE'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export class AppServiceError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'AppServiceError';
    this.code = code;
  }
}
