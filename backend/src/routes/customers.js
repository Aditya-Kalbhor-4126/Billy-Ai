import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const idSchema = z.string().uuid();
const customerSchema = z.object({
    customer_name: z.string().trim().min(1).max(160),
    phone_number: z.string().trim().max(40).optional().nullable().transform(value => value || null)
});

router.use(requireAuth);

router.get('/', async (request, response) => {
    let query = request.supabase
        .from('customers')
        .select('customer_id, shop_id, customer_name, phone_number, created_at')
        .eq('shop_id', request.shop.shop_id)
        .order('customer_name')
        .limit(100);

    if (typeof request.query.search === 'string' && request.query.search.trim()) {
        const search = request.query.search.trim().slice(0, 120).replace(/[\\%_]/g, '');
        query = query.ilike('customer_name', `%${search}%`);
    }

    const { data, error } = await query;
    if (error) return response.status(400).json({ error: 'Unable to load customers.' });
    response.json({ customers: data });
});

router.post('/', async (request, response) => {
    const parsed = customerSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0]?.message });

    const { customer_name: customerName, phone_number: phoneNumber } = parsed.data;
    const { data: candidates, error: lookupError } = await request.supabase
        .from('customers')
        .select('*')
        .eq('shop_id', request.shop.shop_id)
        .ilike('customer_name', customerName.replace(/[\\%_]/g, ''))
        .limit(20);

    if (lookupError) return response.status(400).json({ error: 'Unable to check for an existing customer.' });

    const existing = candidates.find(customer =>
        customer.customer_name.toLocaleLowerCase() === customerName.toLocaleLowerCase()
        && (customer.phone_number || null) === phoneNumber
    ) || candidates.find(customer =>
        !phoneNumber && customer.customer_name.toLocaleLowerCase() === customerName.toLocaleLowerCase()
    );

    if (existing) return response.json({ customer: existing, existing: true });

    const { data, error } = await request.supabase
        .from('customers')
        .insert({ ...parsed.data, shop_id: request.shop.shop_id })
        .select('*')
        .single();

    if (error) {
        const status = error.code === '23505' ? 409 : 400;
        return response.status(status).json({ error: error.code === '23505' ? 'This customer already exists.' : 'Unable to save customer.' });
    }
    response.status(201).json({ customer: data, existing: false });
});

router.patch('/:customerId', async (request, response) => {
    if (!idSchema.safeParse(request.params.customerId).success) {
        return response.status(400).json({ error: 'Invalid customer ID.' });
    }
    const parsed = customerSchema.partial().refine(value => Object.keys(value).length > 0).safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid customer details.' });

    const { data, error } = await request.supabase
        .from('customers')
        .update(parsed.data)
        .eq('customer_id', request.params.customerId)
        .eq('shop_id', request.shop.shop_id)
        .select('*')
        .maybeSingle();

    if (error) return response.status(400).json({ error: 'Unable to update customer.' });
    if (!data) return response.status(404).json({ error: 'Customer not found.' });
    response.json({ customer: data });
});

router.delete('/:customerId', async (request, response) => {
    if (!idSchema.safeParse(request.params.customerId).success) {
        return response.status(400).json({ error: 'Invalid customer ID.' });
    }

    const { data, error } = await request.supabase
        .from('customers')
        .delete()
        .eq('customer_id', request.params.customerId)
        .eq('shop_id', request.shop.shop_id)
        .select('customer_id')
        .maybeSingle();

    if (error) return response.status(400).json({ error: 'Unable to delete customer.' });
    if (!data) return response.status(404).json({ error: 'Customer not found.' });
    response.status(204).end();
});

export default router;