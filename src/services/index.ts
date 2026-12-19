import { SupabaseVaultService } from './supabaseVaultService';
import type { IVaultService } from './vaultService';

let singletonService: IVaultService | null = null;

export function getVaultService(): IVaultService {
  if (!singletonService) {
    singletonService = new SupabaseVaultService();
  }
  return singletonService;
}

export type { IVaultService };
