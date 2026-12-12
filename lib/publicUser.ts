import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export function formatSupabaseError(error: unknown): string {
  if (!error) return 'Unknown Supabase error.';
  const value = error as { message?: string; code?: string; details?: string; hint?: string };
  const parts = [value.message || String(error)];
  if (value.code) parts.push(`code: ${value.code}`);
  if (value.details) parts.push(`details: ${value.details}`);
  if (value.hint) parts.push(`hint: ${value.hint}`);
  return parts.join('\n');
}

export async function ensurePublicUser(user: User, username?: string): Promise<{ ok: boolean; error?: unknown }> {
  const emailPrefix = user.email?.split('@')[0]?.trim() || `user_${user.id.slice(0, 8)}`;
  const candidate = username?.trim() || emailPrefix;
  const { error } = await supabase.from('users').upsert(
    { id: user.id, username: candidate },
    { onConflict: 'id', ignoreDuplicates: true },
  );
  if (error) {
    console.warn('[public.users] upsert failed', { userId: user.id, error });
    return { ok: false, error };
  }
  console.log('[public.users] upsert succeeded', { userId: user.id });
  return { ok: true };
}
