import { isSupabaseConfigured } from './supabaseClient';
import { SupabaseVaultService } from './supabaseVaultService';
import { LocalSandboxVaultService } from './sandbox/localSandboxVaultService';
import type { IVaultService } from './vaultService';

let singletonService: IVaultService | null = null;

export function getVaultService(): IVaultService {
  if (!singletonService) {
    singletonService = isSupabaseConfigured()
      ? new SupabaseVaultService()
      : new LocalSandboxVaultService({ persist: true });
  }
  return singletonService;
}

export type { IVaultService };
