import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const uuidSchema = z.string().uuid();
const hasQuantityPrecision = value => {
    const scaled = value * 1000;
    return Math.abs(scaled - Math.round(scaled)) < 1e-7;
};
const createBillSchema = z.object({
    customer_id: z.string().uuid().nullable().optional(),
    idempotency_key: z.string().uuid(),
    items: z.array(z.object({
        product_id: z.string().uuid(),
        quantity: z.number().finite().positive().max(999999999.999)
            .refine(hasQuantityPrecision, 'Use up to three decimal places.')
    })).min(1).max(500)
});

const historyDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(value => {
        const parsed = new Date(`${value}T00:00:00.000Z`);
        return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().startsWith(`${value}T`);
    }, 'Enter a valid calendar date.');
const historyQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
    from: historyDateSchema.optional(),
    to: historyDateSchema.optional()
});

function addFilters(query, { from, to }) {
    if (from) {
        query = query.gte('bill_date', `${from}T00:00:00.000Z`);
    }
    if (to) {
        const end = new Date(`${to}T00:00:00.000Z`);
        end.setUTCDate(end.getUTCDate() + 1);
        query = query.lt('bill_date', end.toISOString());
    }
    return query;
}

router.use(requireAuth);

router.get('/', async (request, response) => {
    const shopId = request.shop.shop_id;
    const parsedFilters = historyQuerySchema.safeParse(request.query);
    if (!parsedFilters.success) {
        return response.status(400).json({ error: parsedFilters.error.issues[0]?.message });
    }
    const { search = '', from, to } = parsedFilters.data;
    if (from && to && from > to) {
        return response.status(400).json({ error: 'The start date must not be after the end date.' });
    }
    const filters = { from, to };

    if (!search) {
        let query = request.supabase.from('bills')
            .select('*, customers(customer_name)')
            .eq('shop_id', shopId)
            .order('bill_date', { ascending: false })
            .limit(100);
        query = addFilters(query, filters);
        const { data, error } = await query;
        if (error) return response.status(400).json({ error: 'Unable to load bills.' });
        return response.json({ bills: data });
    }

    const safeSearch = search.replace(/[\\%_]/g, '');
    const matchingCustomers = await request.supabase.from('customers')
        .select('customer_id').eq('shop_id', shopId)
        .ilike('customer_name', `%${safeSearch}%`).limit(100);
    if (matchingCustomers.error) return response.status(400).json({ error: 'Unable to search customers.' });

    let invoiceQuery = request.supabase.from('bills')
        .select('*, customers(customer_name)')
        .eq('shop_id', shopId)
        .ilike('invoice_number', `%${safeSearch}%`)
        .order('bill_date', { ascending: false })
        .limit(100);
    invoiceQuery = addFilters(invoiceQuery, filters);
    const invoiceResults = await invoiceQuery;
    if (invoiceResults.error) return response.status(400).json({ error: 'Unable to search bills.' });

    let customerBills = [];
    const customerIds = matchingCustomers.data.map(customer => customer.customer_id);
    if (customerIds.length) {
        let customerQuery = request.supabase.from('bills')
            .select('*, customers(customer_name)')
            .eq('shop_id', shopId)
            .in('customer_id', customerIds)
            .order('bill_date', { ascending: false })
            .limit(100);
        customerQuery = addFilters(customerQuery, filters);
        const result = await customerQuery;
        if (result.error) return response.status(400).json({ error: 'Unable to search bills.' });
        customerBills = result.data;
    }

    const uniqueBills = new Map([...invoiceResults.data, ...customerBills].map(bill => [bill.bill_id, bill]));
    response.json({ bills: [...uniqueBills.values()].sort((left, right) => new Date(right.bill_date) - new Date(left.bill_date)) });
});

router.get('/:billId', async (request, response) => {
    if (!uuidSchema.safeParse(request.params.billId).success) {
        return response.status(400).json({ error: 'Invalid bill ID.' });
    }

    const { data, error } = await request.supabase.from('bills')
        .select('*, customers(customer_name, phone_number), bill_items(item_id, product_id, product_name_snapshot, quantity, unit, unit_price_snapshot, total_amount)')
        .eq('bill_id', request.params.billId)
        .eq('shop_id', request.shop.shop_id)
        .maybeSingle();

    if (error) return response.status(400).json({ error: 'Unable to load bill.' });
    if (!data) return response.status(404).json({ error: 'Bill not found.' });
    response.json({ bill: data });
});

router.post('/', async (request, response) => {
    const parsed = createBillSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0]?.message });

    const { data, error } = await request.supabase.rpc('create_bill', {
        p_shop_id: request.shop.shop_id,
        p_customer_id: parsed.data.customer_id || null,
        p_items: parsed.data.items,
        p_idempotency_key: parsed.data.idempotency_key
    });

    if (error) {
        const status = error.code === '42501' ? 403 : error.code === '23514' ? 409 : 400;
        return response.status(status).json({ error: error.message || 'Unable to save bill.' });
    }
    response.status(data.replayed ? 200 : 201).json(data);
});

export default router;