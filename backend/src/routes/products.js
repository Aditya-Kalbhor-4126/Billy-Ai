import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const idSchema = z.string().uuid();
const hasDecimalPrecision = (value, places) => {
    const scaled = value * (10 ** places);
    return Math.abs(scaled - Math.round(scaled)) < 1e-7;
};
const quantitySchema = z.number().finite().min(0).max(999999999.999)
    .refine(value => hasDecimalPrecision(value, 3), 'Use up to three decimal places.');

const productSchema = z.object({
    product_name: z.string().trim().min(1).max(160),
    price: z.number().finite().min(0).max(9999999999.99)
        .refine(value => hasDecimalPrecision(value, 2), 'Use up to two decimal places.'),
    unit: z.string().trim().min(1).max(32),
    available_stock: quantitySchema,
    low_stock_threshold: quantitySchema.optional().default(0)
});

const productUpdateSchema = productSchema.partial().refine(
    value => Object.keys(value).length > 0,
    'Provide at least one product field to update.'
);

function escapeLike(value) {
    return value.replace(/[\\%_]/g, character => `\\${character}`);
}

router.use(requireAuth);

router.get('/', async (request, response) => {
    let query = request.supabase
        .from('products')
        .select('*')
        .eq('shop_id', request.shop.shop_id)
        .order('product_name');

    if (typeof request.query.search === 'string' && request.query.search.trim()) {
        query = query.ilike('product_name', `%${escapeLike(request.query.search.trim().slice(0, 120))}%`);
    }

    const { data, error } = await query;
    if (error) return response.status(400).json({ error: 'Unable to load products.' });
    response.json({ products: data });
});

router.post('/', async (request, response) => {
    const parsed = productSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0]?.message });

    const { data, error } = await request.supabase
        .from('products')
        .insert({ ...parsed.data, shop_id: request.shop.shop_id })
        .select('*')
        .single();

    if (error) {
        const status = error.code === '23505' ? 409 : 400;
        return response.status(status).json({ error: error.code === '23505' ? 'A product with that name already exists.' : 'Unable to save product.' });
    }
    response.status(201).json({ product: data });
});

router.patch('/:productId', async (request, response) => {
    if (!idSchema.safeParse(request.params.productId).success) {
        return response.status(400).json({ error: 'Invalid product ID.' });
    }
    const parsed = productUpdateSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0]?.message });

    const { data, error } = await request.supabase
        .from('products')
        .update({ ...parsed.data, updated_at: new Date().toISOString() })
        .eq('product_id', request.params.productId)
        .eq('shop_id', request.shop.shop_id)
        .select('*')
        .maybeSingle();

    if (error) return response.status(400).json({ error: 'Unable to update product.' });
    if (!data) return response.status(404).json({ error: 'Product not found.' });
    response.json({ product: data });
});

router.delete('/:productId', async (request, response) => {
    if (!idSchema.safeParse(request.params.productId).success) {
        return response.status(400).json({ error: 'Invalid product ID.' });
    }

    const { data, error } = await request.supabase
        .from('products')
        .delete()
        .eq('product_id', request.params.productId)
        .eq('shop_id', request.shop.shop_id)
        .select('product_id')
        .maybeSingle();

    if (error) return response.status(400).json({ error: 'Unable to delete product.' });
    if (!data) return response.status(404).json({ error: 'Product not found.' });
    response.status(204).end();
});

export default router;