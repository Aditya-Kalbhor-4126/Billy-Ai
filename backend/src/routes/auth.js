import { Router } from 'express';
import { z } from 'zod';
import { authClient, createUserClient } from '../supabase.js';
import { requireAuth, saveAuthSession } from '../middleware/auth.js';

const router = Router();

const registrationSchema = z.object({
    fullName: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(254),
    password: z.string().min(10).max(128),
    shopName: z.string().trim().min(1).max(160),
    address: z.string().trim().max(500).optional().default(''),
    phoneNumber: z.string().trim().max(40).optional().default('')
});

const loginSchema = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(128)
});

function parseBody(schema, body) {
    const result = schema.safeParse(body);
    return result.success ? { value: result.data } : { error: result.error.issues[0]?.message };
}

async function provisionShop(user, accessToken) {
    const supabase = createUserClient(accessToken);
    const metadata = user.user_metadata || {};
    const ownerName = metadata.full_name?.trim() || 'Shopkeeper';
    const { data: existing, error: lookupError } = await supabase
        .from('shops')
        .select('shop_id')
        .eq('owner_user_id', user.id)
        .limit(1);

    if (lookupError) throw lookupError;
    if (existing?.length) return;

    const { error } = await supabase.from('shops').insert({
        owner_user_id: user.id,
        shop_name: metadata.shop_name?.trim() || `${ownerName}'s Shop`,
        address: metadata.shop_address || '',
        phone_number: metadata.shop_phone || ''
    });

    if (error) throw error;
}

router.post('/register', async (request, response, next) => {
    const parsed = parseBody(registrationSchema, request.body);
    if (parsed.error) return response.status(400).json({ error: parsed.error });

    try {
        const { fullName, email, password, shopName, address, phoneNumber } = parsed.value;
        const { data, error } = await authClient.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName,
                    shop_name: shopName,
                    shop_address: address,
                    shop_phone: phoneNumber
                }
            }
        });

        if (error) return response.status(400).json({ error: error.message });
        if (!data.session || !data.user) {
            return response.status(202).json({
                message: 'Check your email to confirm your account, then log in.',
                confirmationRequired: true
            });
        }

        await saveAuthSession(request, data.session);
        await provisionShop(data.user, data.session.access_token);
        response.status(201).json({
            user: { id: data.user.id, email: data.user.email, fullName },
            shopCreated: true
        });
    } catch (error) {
        next(error);
    }
});

router.post('/login', async (request, response, next) => {
    const parsed = parseBody(loginSchema, request.body);
    if (parsed.error) return response.status(400).json({ error: parsed.error });

    try {
        const { data, error } = await authClient.auth.signInWithPassword(parsed.value);
        if (error || !data.session) {
            return response.status(401).json({ error: error?.message || 'Unable to log in.' });
        }

        await saveAuthSession(request, data.session);
        await provisionShop(data.user, data.session.access_token);
        response.json({
            user: { id: data.user.id, email: data.user.email, fullName: data.user.user_metadata?.full_name || '' }
        });
    } catch (error) {
        next(error);
    }
});

router.post('/logout', async (request, response, next) => {
    if (request.session?.accessToken && request.session?.refreshToken) {
        try {
            const supabase = createUserClient(request.session.accessToken);
            const { error } = await supabase.auth.setSession({
                access_token: request.session.accessToken,
                refresh_token: request.session.refreshToken
            });
            if (!error) await supabase.auth.signOut();
        } catch (error) {
            console.warn('Supabase sign-out failed; clearing local session.', error.message);
        }
    }

    if (!request.session) return response.status(204).end();
    request.session.destroy(error => {
        if (error) return next(error);
        response.clearCookie('billy.sid', { httpOnly: true, sameSite: 'lax' });
        response.status(204).end();
    });
});

router.get('/me', requireAuth, (request, response) => {
    response.json({
        user: {
            id: request.user.id,
            email: request.user.email,
            fullName: request.user.user_metadata?.full_name || ''
        },
        shop: request.shop
    });
});

export default router;