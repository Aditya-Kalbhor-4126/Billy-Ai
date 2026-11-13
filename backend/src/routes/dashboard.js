import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (request, response) => {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const shopId = request.shop.shop_id;
    const [todayResult, billsCountResult, productsCountResult, productResult, pendingResult, recentResult] = await Promise.all([
        request.supabase.from('bills').select('grand_total').eq('shop_id', shopId)
            .eq('payment_status', 'paid').gte('bill_date', startOfDay.toISOString()),
        request.supabase.from('bills').select('bill_id', { count: 'exact', head: true }).eq('shop_id', shopId),
        request.supabase.from('products').select('product_id', { count: 'exact', head: true }).eq('shop_id', shopId),
        request.supabase.from('products').select('product_id, product_name, price, unit, available_stock, low_stock_threshold')
            .eq('shop_id', shopId).order('product_name').limit(100),
        request.supabase.from('bills').select('grand_total').eq('shop_id', shopId).in('payment_status', ['pending', 'overdue']),
        request.supabase.from('bills').select('bill_id, invoice_number, grand_total, payment_status, bill_date, customers(customer_name)')
            .eq('shop_id', shopId).order('bill_date', { ascending: false }).limit(5)
    ]);

    if ([todayResult, billsCountResult, productsCountResult, productResult, pendingResult, recentResult].some(result => result.error)) {
        return response.status(400).json({ error: 'Unable to load dashboard data.' });
    }

    const sum = rows => rows.reduce((total, row) => total + Number(row.grand_total || 0), 0);
    const products = productResult.data || [];
    response.json({
        stats: {
            todaySales: sum(todayResult.data || []),
            totalBills: billsCountResult.count || 0,
            totalProducts: productsCountResult.count || 0,
            pendingPayments: sum(pendingResult.data || [])
        },
        stock: products,
        recentTransactions: recentResult.data || []
    });
});

export default router;