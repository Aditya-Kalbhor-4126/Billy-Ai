import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import customersRouter from './routes/customers.js';
import dashboardRouter from './routes/dashboard.js';
import billsRouter from './routes/bills.js';

const { Pool } = pg;
const PgSessionStore = connectPgSimple(session);
const pool = new Pool({
    connectionString: config.databaseUrl,
    ssl: { rejectUnauthorized: true }
});
const app = express();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, '../..');
const isProduction = config.nodeEnv === 'production';

if (isProduction) app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", 'https://unpkg.com'],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com'],
            connectSrc: ["'self'", config.supabaseUrl, 'https://www.google.com', 'wss://www.google.com'],
            imgSrc: ["'self'", 'data:'],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            frameAncestors: ["'none'"]
        }
    }
}));
app.use(express.json({ limit: '1mb' }));
app.use(session({
    name: 'billy.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: new PgSessionStore({
        pool,
        tableName: 'express_sessions',
        createTableIfMissing: true
    }),
    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
}));

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false
});
app.use('/api/auth', authLimiter, authRouter);
app.use('/api/products', productsRouter);
app.use('/api/customers', customersRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/bills', billsRouter);

app.get('/script.js', (_request, response) => response.sendFile(path.join(projectRoot, 'script.js')));
app.get('/style.css', (_request, response) => response.sendFile(path.join(projectRoot, 'style.css')));
app.get(['/', '/index.html'], (_request, response) => response.sendFile(path.join(projectRoot, 'index.html')));

app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found.' }));

app.use((error, _request, response, _next) => {
    console.error('Billy AI request failed:', error);
    response.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const server = app.listen(config.port, () => {
    console.log(`Billy AI server listening on port ${config.port}`);
});

function shutdown() {
    server.close(() => {
        pool.end().finally(() => process.exit(0));
    });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);