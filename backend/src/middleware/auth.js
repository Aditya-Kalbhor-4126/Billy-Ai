import { authClient, createUserClient } from '../supabase.js';

export function saveAuthSession(request, authSession) {
    return new Promise((resolve, reject) => {
        request.session.regenerate(error => {
            if (error) {
                reject(error);
                return;
            }

            request.session.accessToken = authSession.access_token;
            request.session.refreshToken = authSession.refresh_token;
            request.session.userId = authSession.user.id;

            request.session.save(saveError => {
                if (saveError) reject(saveError);
                else resolve();
            });
        });
    });
}

async function findOrCreateShop(user, supabase) {
    const { data: shops, error } = await supabase
        .from('shops')
        .select('shop_id, shop_name, address, phone_number')
        .eq('owner_user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(1);

    if (error) throw error;
    if (shops?.[0]) return shops[0];

    const metadata = user.user_metadata || {};
    const ownerName = metadata.full_name?.trim() || 'Shopkeeper';
    const shopName = metadata.shop_name?.trim() || `${ownerName}'s Shop`;
    const { data: shop, error: createError } = await supabase
        .from('shops')
        .insert({
            owner_user_id: user.id,
            shop_name: shopName,
            address: metadata.shop_address || '',
            phone_number: metadata.shop_phone || ''
        })
        .select('shop_id, shop_name, address, phone_number')
        .single();

    if (createError) throw createError;
    return shop;
}

export async function requireAuth(request, response, next) {
    if (!request.session?.accessToken || !request.session?.refreshToken) {
        response.status(401).json({ error: 'Please log in to continue.' });
        return;
    }

    try {
        let accessToken = request.session.accessToken;
        let supabase = createUserClient(accessToken);
        let { data, error } = await supabase.auth.getUser(accessToken);

        if (error) {
            const refreshed = await authClient.auth.refreshSession({
                refresh_token: request.session.refreshToken
            });

            if (refreshed.error || !refreshed.data.session) {
                request.session.destroy(() => {});
                response.status(401).json({ error: 'Your session expired. Please log in again.' });
                return;
            }

            request.session.accessToken = refreshed.data.session.access_token;
            request.session.refreshToken = refreshed.data.session.refresh_token;
            request.session.userId = refreshed.data.user.id;
            accessToken = refreshed.data.session.access_token;
            supabase = createUserClient(accessToken);
            data = { user: refreshed.data.user };
        }

        const shop = await findOrCreateShop(data.user, supabase);
        request.user = data.user;
        request.supabase = supabase;
        request.shop = shop;
        next();
    } catch (error) {
        next(error);
    }
}