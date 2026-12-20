import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const SUPABASE_URL = 'https://umzguideuxcypcnimypx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_V3UksHf8CVpylzL3Kvi1kg_70acVyav';

/** A throwaway client to check a password: its session is never stored (spec 5.8). */
export function createPasswordCheck() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'password-check' },
  });
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
