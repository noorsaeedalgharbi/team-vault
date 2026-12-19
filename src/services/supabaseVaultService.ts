import {
  AppServiceError,
  type AdminAccountSummary,
  type AdminDashboardSummary,
  type FileAccessResult,
  type FileRecipient,
  type SharedFileItem,
  type UserProfile,
  type UserRole,
  type VaultFile,
} from '../domain/types';
import { getFileExtension, sanitizeFileName } from '../domain/validation';
import { getSupabaseClient } from './supabaseClient';
import type { IVaultService } from './vaultService';

const BUCKET_NAME = 'vault-files';
const SIGNED_URL_TTL = Number(import.meta.env.VITE_SIGNED_URL_TTL_SECONDS ?? 60) || 60;

interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
}

interface FileRow {
  id: string;
  owner_id: string;
  file_name: string;
  size_bytes: number;
  mime_type: string;
  storage_path: string;
  created_at: string;
}

function mapSupabaseError(err: unknown): AppServiceError {
  if (err instanceof AppServiceError) {
    return err;
  }
  const message =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message: unknown }).message)
      : '';
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  if (message.includes('Invalid login credentials')) {
    return new AppServiceError('INVALID_CREDENTIALS', message);
  }
  if (message.toLowerCase().includes('email not confirmed')) {
    return new AppServiceError('EMAIL_NOT_CONFIRMED', message);
  }
  if (message.includes('USER_NOT_FOUND') || code === 'P0002') {
    return new AppServiceError('USER_NOT_FOUND', message);
  }
  if (message.includes('SELF_SHARE_NOT_ALLOWED')) {
    return new AppServiceError('SELF_SHARE_NOT_ALLOWED', message);
  }
  if (message.includes('ADMIN_SHARE_NOT_ALLOWED')) {
    return new AppServiceError('ADMIN_SHARE_NOT_ALLOWED', message);
  }
  if (message.includes('ALREADY_SHARED') || code === '23505') {
    return new AppServiceError('ALREADY_SHARED', message);
  }
  if (
    message.includes('FORBIDDEN') ||
    message.includes('ADMIN_ONLY_ACCESS') ||
    code === '42501'
  ) {
    return new AppServiceError('FORBIDDEN', message);
  }
  if (message.includes('AUTHENTICATION_REQUIRED') || code === '28000') {
    return new AppServiceError('AUTHENTICATION_REQUIRED', message);
  }
  return new AppServiceError('UNKNOWN_ERROR', message || 'Unexpected cloud error');
}

function mapFileRow(row: FileRow): VaultFile {
  return {
    id: row.id,
    ownerId: row.owner_id,
    fileName: row.file_name,
    sizeBytes: Number(row.size_bytes),
    mimeType: row.mime_type || 'application/octet-stream',
    storagePath: row.storage_path,
    createdAt: row.created_at,
  };
}

export class SupabaseVaultService implements IVaultService {
  readonly mode = 'supabase' as const;

  async getCurrentSessionUser(): Promise<UserProfile | null> {
    const supabase = getSupabaseClient();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session?.user) {
      return null;
    }

    const user = sessionData.session.user;
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', user.id)
      .maybeSingle<ProfileRow>();

    if (profileError || !profile) {
      return {
        id: user.id,
        email: user.email ?? '',
        fullName:
          (user.user_metadata?.full_name as string | undefined) ??
          user.email?.split('@')[0] ??
          '',
        role: user.user_metadata?.role === 'admin' ? 'admin' : 'student',
      };
    }

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
    };
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      throw mapSupabaseError(error ?? new AppServiceError('INVALID_CREDENTIALS'));
    }

    const profile = await this.getCurrentSessionUser();
    if (!profile) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }
    return profile;
  }

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
  }

  async listMyFiles(): Promise<VaultFile[]> {
    const supabase = getSupabaseClient();
    const user = await this.getCurrentSessionUser();
    if (!user) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }

    const { data, error } = await supabase
      .from('files')
      .select('id, owner_id, file_name, size_bytes, mime_type, storage_path, created_at')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw mapSupabaseError(error);
    }

    return ((data ?? []) as FileRow[]).map(mapFileRow);
  }

  async uploadPdf(file: File, onProgress: (percent: number) => void): Promise<VaultFile> {
    const supabase = getSupabaseClient();
    const user = await this.getCurrentSessionUser();
    if (!user) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }

    const fileId = crypto.randomUUID();
    const ext = getFileExtension(file.name) || '.pdf';
    const contentType = file.type || 'application/octet-stream';
    const storagePath = `${user.id}/${fileId}${ext}`;
    const cleanName = sanitizeFileName(file.name);

    onProgress(15);

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, file, {
        contentType,
        upsert: false,
      });

    if (uploadError) {
      throw mapSupabaseError(uploadError);
    }

    onProgress(70);

    const { data: inserted, error: dbError } = await supabase
      .from('files')
      .insert({
        id: fileId,
        owner_id: user.id,
        file_name: cleanName,
        size_bytes: file.size,
        mime_type: contentType,
        storage_path: storagePath,
      })
      .select('id, owner_id, file_name, size_bytes, mime_type, storage_path, created_at')
      .single<FileRow>();

    if (dbError || !inserted) {
      // Compensating rollback to prevent orphaned storage blobs
      await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
      throw mapSupabaseError(dbError);
    }

    onProgress(100);
    return mapFileRow(inserted);
  }

  async downloadFile(fileId: string, fileName: string): Promise<void> {
    const supabase = getSupabaseClient();
    const user = await this.getCurrentSessionUser();
    if (!user) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }

    const { data: fileRow, error: fileError } = await supabase
      .from('files')
      .select('id, storage_path, file_name')
      .eq('id', fileId)
      .maybeSingle<{ id: string; storage_path: string; file_name: string }>();

    if (fileError) {
      throw mapSupabaseError(fileError);
    }
    if (!fileRow) {
      throw new AppServiceError('FORBIDDEN');
    }

    const { data: signed, error: signError } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(fileRow.storage_path, SIGNED_URL_TTL, {
        download: fileName || fileRow.file_name,
      });

    if (signError || !signed?.signedUrl) {
      throw new AppServiceError('FORBIDDEN', signError?.message);
    }

    const anchor = document.createElement('a');
    anchor.href = signed.signedUrl;
    anchor.download = fileName || fileRow.file_name;
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  async deleteFile(fileId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const user = await this.getCurrentSessionUser();
    if (!user) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }

    const { data: fileRow, error: fetchError } = await supabase
      .from('files')
      .select('storage_path')
      .eq('id', fileId)
      .eq('owner_id', user.id)
      .maybeSingle<{ storage_path: string }>();

    if (fetchError) {
      throw mapSupabaseError(fetchError);
    }
    if (!fileRow) {
      throw new AppServiceError('FORBIDDEN');
    }

    const { error: deleteDbError } = await supabase
      .from('files')
      .delete()
      .eq('id', fileId)
      .eq('owner_id', user.id);

    if (deleteDbError) {
      throw mapSupabaseError(deleteDbError);
    }

    await supabase.storage.from(BUCKET_NAME).remove([fileRow.storage_path]);
  }

  async listFileRecipients(fileId: string): Promise<FileRecipient[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('file_shares')
      .select(
        'id, created_at, shared_with_id, recipient:profiles!file_shares_shared_with_id_fkey(id, full_name, email)'
      )
      .eq('file_id', fileId)
      .order('created_at', { ascending: false });

    if (error) {
      throw mapSupabaseError(error);
    }

    type ShareJoinRow = {
      id: string;
      created_at: string;
      shared_with_id: string;
      recipient: { id: string; full_name: string; email: string } | null;
    };

    return ((data ?? []) as unknown as ShareJoinRow[]).map((row) => ({
      shareId: row.id,
      recipientId: row.shared_with_id,
      recipientName: row.recipient?.full_name ?? '',
      recipientEmail: row.recipient?.email ?? '',
      createdAt: row.created_at,
    }));
  }

  async shareFileByEmail(fileId: string, recipientEmail: string): Promise<FileRecipient> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('share_file_by_email', {
      p_file_id: fileId,
      p_recipient_email: recipientEmail.trim().toLowerCase(),
    });

    if (error) {
      throw mapSupabaseError(error);
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      throw new AppServiceError('UNKNOWN_ERROR');
    }

    return {
      shareId: row.share_id,
      recipientId: row.recipient_id,
      recipientName: row.recipient_name,
      recipientEmail: row.recipient_email,
      createdAt: row.created_at,
    };
  }

  async revokeShare(shareId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('file_shares').delete().eq('id', shareId);
    if (error) {
      throw mapSupabaseError(error);
    }
  }

  async listSharedWithMe(): Promise<SharedFileItem[]> {
    const supabase = getSupabaseClient();
    const user = await this.getCurrentSessionUser();
    if (!user) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }

    const { data, error } = await supabase
      .from('file_shares')
      .select(
        `
        id,
        created_at,
        file:files!file_shares_file_id_fkey(
          id,
          file_name,
          size_bytes,
          created_at,
          owner_id,
          owner:profiles!files_owner_id_fkey(id, full_name, email)
        )
      `
      )
      .eq('shared_with_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw mapSupabaseError(error);
    }

    type SharedRow = {
      id: string;
      created_at: string;
      file: {
        id: string;
        file_name: string;
        size_bytes: number;
        created_at: string;
        owner_id: string;
        owner: { id: string; full_name: string; email: string } | null;
      } | null;
    };

    return ((data ?? []) as unknown as SharedRow[])
      .filter((r) => r.file !== null)
      .map((r) => ({
        shareId: r.id,
        fileId: r.file!.id,
        fileName: r.file!.file_name,
        sizeBytes: Number(r.file!.size_bytes),
        uploadedAt: r.file!.created_at,
        sharedAt: r.created_at,
        ownerId: r.file!.owner_id,
        ownerName: r.file!.owner?.full_name ?? '',
        ownerEmail: r.file!.owner?.email ?? '',
      }));
  }

  async checkFileAccess(fileId: string): Promise<FileAccessResult> {
    const supabase = getSupabaseClient();
    const user = await this.getCurrentSessionUser();
    if (!user) {
      throw new AppServiceError('AUTHENTICATION_REQUIRED');
    }

    const { data, error } = await supabase
      .from('files')
      .select(
        `
        id,
        owner_id,
        file_name,
        size_bytes,
        created_at,
        owner:profiles!files_owner_id_fkey(full_name)
      `
      )
      .eq('id', fileId)
      .maybeSingle<{
        id: string;
        owner_id: string;
        file_name: string;
        size_bytes: number;
        created_at: string;
        owner: { full_name: string } | null;
      }>();

    if (error) {
      throw mapSupabaseError(error);
    }

    if (!data) {
      return { status: 'denied' };
    }

    return {
      status: 'authorized',
      file: {
        id: data.id,
        fileName: data.file_name,
        sizeBytes: Number(data.size_bytes),
        uploadedAt: data.created_at,
        ownerName: data.owner?.full_name ?? '',
        isOwner: data.owner_id === user.id,
      },
    };
  }

  async getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('get_admin_dashboard_summary');

    if (error) {
      throw mapSupabaseError(error);
    }

    type RpcRow = {
      account_id: string;
      full_name: string;
      email: string;
      file_count: number;
      total_bytes: number;
    };

    const accounts: AdminAccountSummary[] = ((data ?? []) as RpcRow[]).map((row) => ({
      accountId: row.account_id,
      fullName: row.full_name,
      email: row.email,
      fileCount: Number(row.file_count),
      totalBytes: Number(row.total_bytes),
    }));

    return {
      studentCount: accounts.length,
      totalFilesCount: accounts.reduce((acc, item) => acc + item.fileCount, 0),
      totalBytesUsed: accounts.reduce((acc, item) => acc + item.totalBytes, 0),
      accounts,
    };
  }
}
