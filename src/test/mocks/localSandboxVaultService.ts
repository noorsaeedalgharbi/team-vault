import {
  AppServiceError,
  type AdminAccountSummary,
  type AdminDashboardSummary,
  type FileAccessResult,
  type FileRecipient,
  type SharedFileItem,
  type UserProfile,
  type VaultFile,
} from '../../domain/types';
import { sanitizeFileName } from '../../domain/validation';
import type { IVaultService } from '../../services/vaultService';

interface SandboxAccount extends UserProfile {
  password: string;
}

interface SandboxShare {
  id: string;
  fileId: string;
  sharedWithId: string;
  sharedById: string;
  createdAt: string;
}

interface SandboxState {
  currentUserId: string | null;
  files: VaultFile[];
  shares: SandboxShare[];
}

export const SANDBOX_TRIAL_ACCOUNTS: readonly SandboxAccount[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'shahad@teamvault.edu',
    fullName: 'شهد',
    role: 'student',
    password: 'TeamVault!2026',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    email: 'nour@teamvault.edu',
    fullName: 'نور',
    role: 'student',
    password: 'TeamVault!2026',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    email: 'ghadeer@teamvault.edu',
    fullName: 'غدير',
    role: 'student',
    password: 'TeamVault!2026',
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    email: 'admin@teamvault.edu',
    fullName: 'المديرة',
    role: 'admin',
    password: 'TeamVaultAdmin!2026',
  },
];

const STORAGE_STATE_KEY = 'team_vault_sandbox_state_v1';

/**
 * Local Sandbox Adapter used ONLY when Supabase environment variables are absent
 * (or inside automated integration tests). Mirrors server-side RLS, private blob
 * storage, and privacy-preserving admin aggregation without hardcoded production claims.
 */
export class LocalSandboxVaultService implements IVaultService {
  readonly mode = 'sandbox' as const;
  private blobs = new Map<string, Blob>();
  private persistToLocalStorage: boolean;

  constructor(options?: { persist?: boolean }) {
    this.persistToLocalStorage = options?.persist ?? true;
  }

  private memoryState: SandboxState = {
    currentUserId: null,
    files: [],
    shares: [],
  };

  private loadState(): SandboxState {
    if (!this.persistToLocalStorage) {
      return this.memoryState;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_STATE_KEY);
      if (raw) {
        return JSON.parse(raw) as SandboxState;
      }
    } catch {
      // Fallback to in-memory state
    }
    return this.memoryState;
  }

  private saveState(state: SandboxState): void {
    this.memoryState = state;
    if (!this.persistToLocalStorage) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted storage
    }
  }

  reset(): void {
    this.blobs.clear();
    this.saveState({ currentUserId: null, files: [], shares: [] });
  }

  private requireUser(): UserProfile {
    const state = this.loadState();
    const account = SANDBOX_TRIAL_ACCOUNTS.find((a) => a.id === state.currentUserId);
    if (!account) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }
    return {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      role: account.role,
    };
  }

  async getCurrentSessionUser(): Promise<UserProfile | null> {
    const state = this.loadState();
    const account = SANDBOX_TRIAL_ACCOUNTS.find((a) => a.id === state.currentUserId);
    if (!account) {
      return null;
    }
    return {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      role: account.role,
    };
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const normalized = email.trim().toLowerCase();
    const account = SANDBOX_TRIAL_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === normalized && a.password === password
    );
    if (!account) {
      throw new AppServiceError('INVALID_CREDENTIALS');
    }
    const state = this.loadState();
    state.currentUserId = account.id;
    this.saveState(state);
    return {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      role: account.role,
    };
  }

  async signOut(): Promise<void> {
    const state = this.loadState();
    state.currentUserId = null;
    this.saveState(state);
  }

  async listMyFiles(): Promise<VaultFile[]> {
    const user = this.requireUser();
    const state = this.loadState();
    return state.files
      .filter((f) => f.ownerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async uploadPdf(file: File, onProgress: (percent: number) => void): Promise<VaultFile> {
    const user = this.requireUser();
    if (user.role !== 'student') {
      throw new AppServiceError('FORBIDDEN');
    }

    onProgress(20);
    await new Promise((r) => setTimeout(r, 40));
    onProgress(65);
    await new Promise((r) => setTimeout(r, 40));

    const id = crypto.randomUUID();
    const storagePath = `${user.id}/${id}.pdf`;
    const vaultFile: VaultFile = {
      id,
      ownerId: user.id,
      fileName: sanitizeFileName(file.name),
      sizeBytes: file.size,
      mimeType: 'application/pdf',
      storagePath,
      createdAt: new Date().toISOString(),
    };

    this.blobs.set(id, file);
    const state = this.loadState();
    state.files.unshift(vaultFile);
    this.saveState(state);

    onProgress(100);
    return vaultFile;
  }

  async downloadFile(fileId: string, fileName: string): Promise<void> {
    const user = this.requireUser();
    const state = this.loadState();
    const target = state.files.find((f) => f.id === fileId);

    if (!target) {
      throw new AppServiceError('FORBIDDEN');
    }

    const isOwner = target.ownerId === user.id;
    const hasShare = state.shares.some(
      (s) => s.fileId === fileId && s.sharedWithId === user.id
    );

    if (!isOwner && !hasShare) {
      throw new AppServiceError('FORBIDDEN');
    }

    const blob =
      this.blobs.get(fileId) ??
      new Blob(['%PDF-1.4\n% Team Vault Sandbox Document\n%%EOF'], {
        type: 'application/pdf',
      });

    if (typeof URL.createObjectURL === 'function') {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName || target.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  async deleteFile(fileId: string): Promise<void> {
    const user = this.requireUser();
    const state = this.loadState();
    const target = state.files.find((f) => f.id === fileId);
    if (!target || target.ownerId !== user.id) {
      throw new AppServiceError('FORBIDDEN');
    }
    state.files = state.files.filter((f) => f.id !== fileId);
    state.shares = state.shares.filter((s) => s.fileId !== fileId);
    this.blobs.delete(fileId);
    this.saveState(state);
  }

  async listFileRecipients(fileId: string): Promise<FileRecipient[]> {
    const user = this.requireUser();
    const state = this.loadState();
    const target = state.files.find((f) => f.id === fileId);
    if (!target || target.ownerId !== user.id) {
      throw new AppServiceError('FORBIDDEN');
    }

    return state.shares
      .filter((s) => s.fileId === fileId)
      .map((s) => {
        const recipient = SANDBOX_TRIAL_ACCOUNTS.find((a) => a.id === s.sharedWithId);
        return {
          shareId: s.id,
          recipientId: s.sharedWithId,
          recipientName: recipient?.fullName ?? '',
          recipientEmail: recipient?.email ?? '',
          createdAt: s.createdAt,
        };
      });
  }

  async shareFileByEmail(fileId: string, recipientEmail: string): Promise<FileRecipient> {
    const user = this.requireUser();
    const state = this.loadState();
    const target = state.files.find((f) => f.id === fileId);
    if (!target || target.ownerId !== user.id) {
      throw new AppServiceError('FORBIDDEN');
    }

    const normalized = recipientEmail.trim().toLowerCase();
    const recipient = SANDBOX_TRIAL_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === normalized
    );
    if (!recipient) {
      throw new AppServiceError('USER_NOT_FOUND');
    }
    if (recipient.id === user.id) {
      throw new AppServiceError('SELF_SHARE_NOT_ALLOWED');
    }
    if (recipient.role === 'admin') {
      throw new AppServiceError('ADMIN_SHARE_NOT_ALLOWED');
    }
    const already = state.shares.some(
      (s) => s.fileId === fileId && s.sharedWithId === recipient.id
    );
    if (already) {
      throw new AppServiceError('ALREADY_SHARED');
    }

    const share: SandboxShare = {
      id: crypto.randomUUID(),
      fileId,
      sharedWithId: recipient.id,
      sharedById: user.id,
      createdAt: new Date().toISOString(),
    };
    state.shares.unshift(share);
    this.saveState(state);

    return {
      shareId: share.id,
      recipientId: recipient.id,
      recipientName: recipient.fullName,
      recipientEmail: recipient.email,
      createdAt: share.createdAt,
    };
  }

  async revokeShare(shareId: string): Promise<void> {
    const user = this.requireUser();
    const state = this.loadState();
    const share = state.shares.find((s) => s.id === shareId);
    if (!share) {
      return;
    }
    const file = state.files.find((f) => f.id === share.fileId);
    if (!file || file.ownerId !== user.id) {
      throw new AppServiceError('FORBIDDEN');
    }
    state.shares = state.shares.filter((s) => s.id !== shareId);
    this.saveState(state);
  }

  async listSharedWithMe(): Promise<SharedFileItem[]> {
    const user = this.requireUser();
    const state = this.loadState();
    return state.shares
      .filter((s) => s.sharedWithId === user.id)
      .map((s) => {
        const file = state.files.find((f) => f.id === s.fileId);
        if (!file) return null;
        const owner = SANDBOX_TRIAL_ACCOUNTS.find((a) => a.id === file.ownerId);
        return {
          shareId: s.id,
          fileId: file.id,
          fileName: file.fileName,
          sizeBytes: file.sizeBytes,
          uploadedAt: file.createdAt,
          sharedAt: s.createdAt,
          ownerId: file.ownerId,
          ownerName: owner?.fullName ?? '',
          ownerEmail: owner?.email ?? '',
        };
      })
      .filter((item): item is SharedFileItem => item !== null);
  }

  async checkFileAccess(fileId: string): Promise<FileAccessResult> {
    const user = this.requireUser();
    const state = this.loadState();
    const file = state.files.find((f) => f.id === fileId);
    if (!file) {
      return { status: 'denied' };
    }
    const isOwner = file.ownerId === user.id;
    const isShared = state.shares.some(
      (s) => s.fileId === fileId && s.sharedWithId === user.id
    );
    if (!isOwner && !isShared) {
      return { status: 'denied' };
    }
    const owner = SANDBOX_TRIAL_ACCOUNTS.find((a) => a.id === file.ownerId);
    return {
      status: 'authorized',
      file: {
        id: file.id,
        fileName: file.fileName,
        sizeBytes: file.sizeBytes,
        uploadedAt: file.createdAt,
        ownerName: owner?.fullName ?? '',
        isOwner,
      },
    };
  }

  async getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
    const user = this.requireUser();
    if (user.role !== 'admin') {
      throw new AppServiceError('FORBIDDEN');
    }
    const state = this.loadState();
    const students = SANDBOX_TRIAL_ACCOUNTS.filter((a) => a.role === 'student');
    const accounts: AdminAccountSummary[] = students.map((s) => {
      const owned = state.files.filter((f) => f.ownerId === s.id);
      return {
        accountId: s.id,
        fullName: s.fullName,
        email: s.email,
        fileCount: owned.length,
        totalBytes: owned.reduce((acc, f) => acc + f.sizeBytes, 0),
      };
    });

    accounts.sort((a, b) => b.totalBytes - a.totalBytes || a.fullName.localeCompare(b.fullName));

    return {
      studentCount: accounts.length,
      totalFilesCount: accounts.reduce((acc, a) => acc + a.fileCount, 0),
      totalBytesUsed: accounts.reduce((acc, a) => acc + a.totalBytes, 0),
      accounts,
    };
  }
}
