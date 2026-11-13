import 'dotenv/config';

const requiredVariables = [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_DB_URL',
    'SESSION_SECRET'
];

const missingVariables = requiredVariables.filter(name => !process.env[name]);

if (missingVariables.length > 0) {
    throw new Error(`Missing backend environment variables: ${missingVariables.join(', ')}`);
}

export const config = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT) || 3000,
    frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
    sessionSecret: process.env.SESSION_SECRET,
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
    databaseUrl: process.env.SUPABASE_DB_URL
};