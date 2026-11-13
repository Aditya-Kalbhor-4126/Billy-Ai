import { createClient } from '@supabase/supabase-js';
import { config } from './config.js';

const authOptions = {
    auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false
    }
};

export const authClient = createClient(
    config.supabaseUrl,
    config.supabaseAnonKey,
    authOptions
);

export function createUserClient(accessToken) {
    return createClient(config.supabaseUrl, config.supabaseAnonKey, {
        ...authOptions,
        global: {
            headers: { Authorization: `Bearer ${accessToken}` }
        }
    });
}