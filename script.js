
// Billy AI — voice and text billing interactions
(() => {
    'use strict';

    const GST_RATE = 0.05;
    const LANG = 'en-IN';

    let catalogue = [];
    let customers = [];
    let currentUser = null;
    let currentShop = null;

    const micBtn = document.querySelector('.mic-button');
    const voiceStatusDiv = document.getElementById('voiceStatus');
    const commandInput = document.getElementById('commandInput');
    const billBody = document.querySelector('.bill-table tbody');
    const billTable = document.querySelector('.bill-table');
    const emptyState = document.getElementById('billEmptyState');
    const subtotalSpan = document.querySelector('.bill-summary .summary-row:nth-child(1) span:last-child');
    const gstSpan = document.querySelector('.bill-summary .summary-row:nth-child(2) span:last-child');
    const grandTotalSpan = document.querySelector('.grand-total span:last-child');
    const genBtn = document.getElementById('generateBillBtn');
    const newBillBtn = document.getElementById('newBillBtn');
    const customerNameInput = document.getElementById('customerNameInput');
    const searchInput = document.getElementById('dashboardSearch');
    const authScreen = document.getElementById('authScreen');
    const appShell = document.getElementById('appShell');
    const authStatus = document.getElementById('authStatus');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const productsDialog = document.getElementById('productsDialog');
    const customersDialog = document.getElementById('customersDialog');
    const historyDialog = document.getElementById('historyDialog');
    const billDetailsDialog = document.getElementById('billDetailsDialog');

    if (!micBtn || !voiceStatusDiv || !billBody || !subtotalSpan || !gstSpan || !grandTotalSpan) {
        console.error('Billy AI: Required HTML elements are missing.');
        return;
    }

    let listening = false;
    let recognizer = null;
    let processedFinalResultIndexes = new Set();

    let originalCommandPlaceholder = commandInput
        ? commandInput.placeholder
        : 'Say or type a billing command';

    function createRequestKey() {
        if (window.crypto?.randomUUID) return window.crypto.randomUUID();
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
            const random = Math.random() * 16 | 0;
            return (character === 'x' ? random : (random & 3 | 8)).toString(16);
        });
    }

    let currentBillIdempotencyKey = createRequestKey();

    const localDemoMode = window.location.protocol === 'file:';
    const demoStorageKey = 'billy-ai-demo-data';
    let demoState;

    const starterCatalogue = [
        ['Rice', 'kg'], ['Basmati Rice', 'kg'], ['Kolam Rice', 'kg'], ['Indrayani Rice', 'kg'],
        ['Wheat', 'kg'], ['Wheat Flour (Atta)', 'kg'], ['Maida', 'kg'], ['Besan', 'kg'],
        ['Rava (Sooji)', 'kg'], ['Poha', 'kg'], ['Sabudana', 'kg'], ['Dalia', 'kg'],
        ['Jowar', 'kg'], ['Bajra', 'kg'], ['Ragi', 'kg'], ['Toor Dal', 'kg'],
        ['Moong Dal', 'kg'], ['Masoor Dal', 'kg'], ['Chana Dal', 'kg'], ['Urad Dal', 'kg'],
        ['Kabuli Chana', 'kg'], ['Kala Chana', 'kg'], ['Green Moong', 'kg'], ['Rajma', 'kg'],
        ['White Vatana', 'kg'], ['Green Vatana', 'kg'],
        ['Sunflower Oil', 'litre'], ['Soybean Oil', 'litre'], ['Groundnut Oil', 'litre'],
        ['Mustard Oil', 'litre'], ['Rice Bran Oil', 'litre'], ['Coconut Oil', 'litre'],
        ['Palm Oil', 'litre'], ['Ghee', 'kg'], ['Butter', 'piece'], ['Vanaspati', 'kg'],
        ['Turmeric Powder', 'gram'], ['Red Chilli Powder', 'gram'], ['Coriander Powder', 'gram'],
        ['Cumin Seeds', 'gram'], ['Mustard Seeds', 'gram'], ['Black Pepper', 'gram'],
        ['Garam Masala', 'packet'], ['Goda Masala', 'packet'], ['Kitchen King Masala', 'packet'],
        ['Pav Bhaji Masala', 'packet'], ['Chole Masala', 'packet'], ['Biryani Masala', 'packet'],
        ['Chicken Masala', 'packet'], ['Hing', 'gram'], ['Cardamom', 'gram'], ['Cloves', 'gram'],
        ['Cinnamon', 'gram'], ['Bay Leaves', 'gram'], ['Fennel Seeds', 'gram'],
        ['Sesame Seeds', 'gram'], ['Ajwain', 'gram'], ['Kasuri Methi', 'gram'],
        ['Dry Mango Powder (Amchur)', 'gram'], ['Salt', 'kg'], ['Black Salt', 'gram'],
        ['Milk', 'litre'], ['Curd', 'kg'], ['Buttermilk', 'litre'], ['Paneer', 'kg'],
        ['Cheese', 'packet'], ['Fresh Cream', 'bottle'], ['Milk Powder', 'packet'],
        ['Condensed Milk', 'bottle'], ['Flavoured Milk', 'bottle'],
        ['Jaggery', 'kg'], ['Brown Sugar', 'kg'], ['Mishri', 'kg'], ['Honey', 'bottle'],
        ['Glucose Powder', 'packet'],
        ['Parle-G', 'packet'], ['Good Day', 'packet'], ['Marie Gold', 'packet'],
        ['Hide & Seek', 'packet'], ['Bourbon', 'packet'], ['Oreo', 'packet'],
        ['KrackJack', 'packet'], ['Monaco', 'packet'], ['50-50', 'packet'],
        ['Tiger Biscuits', 'packet'], ['Cream Biscuits', 'packet'], ['Rusk', 'packet'],
        ['Toast', 'packet'], ['Potato Chips', 'packet'], ['Kurkure', 'packet'],
        ["Lay's", 'packet'], ['Bingo', 'packet'], ['Haldiram Bhujia', 'packet'],
        ['Mixture', 'packet'], ['Chivda', 'packet'], ['Chakli', 'packet'],
        ['Shankarpali', 'packet'], ['Khakhra', 'packet'],
        ['Tata Tea', 'box'], ['Red Label Tea', 'box'], ['Wagh Bakri Tea', 'box'],
        ['Society Tea', 'box'], ['Green Tea', 'box'], ['Nescafe Coffee', 'box'],
        ['Bru Coffee', 'box'], ['Bournvita', 'box'], ['Horlicks', 'box'], ['Boost', 'box'],
        ['Complan', 'box'], ['Rooh Afza', 'bottle'], ['Glucon-D', 'packet'],
        ['Drinking Water Bottle', 'bottle'], ['Soft Drinks', 'bottle'], ['Sprite', 'bottle'],
        ['Thums Up', 'bottle'], ['Coca-Cola', 'bottle'], ['Fanta', 'bottle'], ['Limca', 'bottle'],
        ['Maaza', 'bottle'], ['Real Juice', 'bottle'],
        ['Bathing Soap', 'piece'], ['Lux Soap', 'piece'], ['Dove Soap', 'piece'],
        ['Lifebuoy Soap', 'piece'], ['Pears Soap', 'piece'], ['Medimix Soap', 'piece'],
        ['Shampoo', 'bottle'], ['Clinic Plus', 'bottle'], ['Head & Shoulders', 'bottle'],
        ['Sunsilk', 'bottle'], ['Conditioner', 'bottle'], ['Hair Oil', 'bottle'],
        ['Parachute Coconut Oil', 'bottle'], ['Toothpaste', 'piece'], ['Colgate', 'piece'],
        ['Closeup', 'piece'], ['Toothbrush', 'piece'], ['Face Wash', 'piece'],
        ['Moisturizer', 'bottle'], ['Talcum Powder', 'piece'], ['Deodorant', 'bottle'],
        ['Perfume', 'bottle'], ['Shaving Cream', 'piece'], ['Razor', 'piece'],
        ['Hair Colour', 'packet'],
        ['Detergent Powder', 'packet'], ['Surf Excel', 'packet'], ['Tide', 'packet'],
        ['Wheel', 'packet'], ['Rin', 'packet'], ['Detergent Bar', 'piece'],
        ['Vim Bar', 'piece'], ['Vim Liquid', 'bottle'], ['Harpic', 'bottle'],
        ['Lizol', 'bottle'], ['Phenyl', 'bottle'], ['Floor Cleaner', 'bottle'],
        ['Toilet Cleaner', 'bottle'], ['Dishwash Liquid', 'bottle'], ['Scrub Pad', 'piece'],
        ['Colin', 'bottle'], ['Garbage Bags', 'packet'], ['Room Freshener', 'bottle'],
        ['Mosquito Repellent', 'bottle'], ['Naphthalene Balls', 'packet'],
        ['Aluminium Foil', 'box'], ['Cling Film', 'box'], ['Paper Plates', 'packet'],
        ['Paper Cups', 'packet'], ['Disposable Glasses', 'packet'], ['Tissue Paper', 'packet'],
        ['Matchbox', 'box'], ['Candles', 'box'], ['Batteries', 'piece'], ['LED Bulbs', 'piece'],
        ['Plastic Spoons', 'packet'], ['Agarbatti', 'box'], ['Camphor', 'packet'],
        ['Cotton', 'packet'], ['Safety Pins', 'packet'], ['Rubber Bands', 'packet'],
        ['Bread', 'piece'], ['Brown Bread', 'piece'], ['Pav', 'piece'], ['Bun', 'piece'],
        ['Cake', 'piece'], ['Khari', 'packet'], ['Cream Roll', 'piece'],
        ['Noodles', 'packet'], ['Pasta', 'packet'], ['Vermicelli (Shevaya)', 'packet'],
        ['Tomato Ketchup', 'bottle'], ['Green Chilli Sauce', 'bottle'], ['Soy Sauce', 'bottle'],
        ['Mayonnaise', 'bottle'], ['Peanut Butter', 'bottle'], ['Jam', 'bottle'],
        ['Pickle', 'bottle'], ['Papad', 'packet'], ['Instant Soup', 'packet'],
        ['Almonds', 'kg'], ['Cashews', 'kg'], ['Raisins', 'kg'], ['Pistachios', 'kg'],
        ['Walnuts', 'kg'], ['Dates', 'kg'], ['Peanuts', 'kg'], ['Dry Figs', 'kg'],
        ['Makhana', 'kg'],
        ['Baby Diapers', 'packet'], ['Baby Wipes', 'packet'], ['Baby Soap', 'piece'],
        ['Baby Shampoo', 'bottle'], ['Baby Powder', 'piece'], ['Baby Lotion', 'bottle'],
        ['Baby Oil', 'bottle'], ['Baby Food', 'packet'], ['Feeding Bottle', 'piece'],
        ['Pen', 'piece'], ['Pencil', 'piece'], ['Eraser', 'piece'], ['Sharpener', 'piece'],
        ['Notebook', 'piece'], ['Drawing Book', 'piece'], ['Scale', 'piece'],
        ['Crayons', 'box'], ['Sketch Pens', 'box'], ['Glue', 'piece'], ['Tape', 'piece'],
        ['Scissors', 'piece'],
        ['Dhoop Sticks', 'box'], ['Cotton Wicks', 'packet'], ['Diya', 'piece'],
        ['Pooja Oil', 'bottle'], ['Kumkum', 'packet'], ['Haldi', 'packet'],
        ['Chandan', 'packet'], ['Coconut', 'piece'], ['Pooja Thali', 'piece']
    ];

    function addMissingDemoProducts(products) {
        const existingNames = new Set(products.map(product => product.product_name.trim().toLocaleLowerCase()));
        starterCatalogue.forEach(([product_name, unit]) => {
            const key = product_name.toLocaleLowerCase();
            if (key === 'bathing soap' && existingNames.has('soap')) return;
            if (existingNames.has(key)) return;
            products.push({
                product_id: createRequestKey(),
                product_name,
                price: 0,
                unit,
                available_stock: 0,
                low_stock_threshold: 0
            });
            existingNames.add(key);
        });
    }

    function saveDemoState() {
        window.localStorage.setItem(demoStorageKey, JSON.stringify(demoState));
    }

    function getDemoState() {
        if (demoState) return demoState;
        const saved = window.localStorage.getItem(demoStorageKey);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed.products) && Array.isArray(parsed.customers) && Array.isArray(parsed.bills)) {
                demoState = parsed;
                const originalProductCount = demoState.products.length;
                addMissingDemoProducts(demoState.products);
                if (demoState.products.length !== originalProductCount) saveDemoState();
                return demoState;
            }
        }

        demoState = {
            nextInvoice: 1,
            products: [
                ['Tomatoes', 30, 'kg', 20],
                ['Rice', 50, 'kg', 25],
                ['Milk', 45, 'litre', 18],
                ['Sugar', 40, 'kg', 15],
                ['Maggi', 20, 'packet', 30],
                ['Soap', 15, 'piece', 24]
            ].map(([product_name, price, unit, available_stock]) => ({
                product_id: createRequestKey(),
                product_name,
                price,
                unit,
                available_stock,
                low_stock_threshold: 5
            })),
            customers: [],
            bills: []
        };
        addMissingDemoProducts(demoState.products);
        saveDemoState();
        return demoState;
    }

    function demoError(message, status = 400) {
        const error = new Error(message);
        error.status = status;
        throw error;
    }

    function demoCustomer(customerId) {
        return demoState.customers.find(customer => customer.customer_id === customerId) || null;
    }

    function demoApiRequest(url, options = {}) {
        const path = url.split('?')[0].replace(/^\/api/, '');
        const query = new URLSearchParams(url.split('?')[1] || '');
        const parts = path.split('/').filter(Boolean);
        const method = options.method || 'GET';
        const body = options.body || {};
        const state = getDemoState();

        if (path === '/dashboard' && method === 'GET') {
            const today = new Date().toDateString();
            const paidBills = state.bills.filter(bill =>
                bill.payment_status === 'paid' && new Date(bill.bill_date).toDateString() === today
            );
            const pendingBills = state.bills.filter(bill =>
                ['pending', 'overdue'].includes(bill.payment_status)
            );
            return Promise.resolve({
                stats: {
                    todaySales: paidBills.reduce((sum, bill) => sum + bill.grand_total, 0),
                    totalBills: state.bills.length,
                    totalProducts: state.products.length,
                    pendingPayments: pendingBills.reduce((sum, bill) => sum + bill.grand_total, 0)
                },
                recentTransactions: [...state.bills]
                    .sort((left, right) => new Date(right.bill_date) - new Date(left.bill_date))
                    .slice(0, 5)
                    .map(bill => ({ ...bill, customers: { customer_name: demoCustomer(bill.customer_id)?.customer_name } }))
            });
        }

        if (parts[0] === 'products') {
            const search = (query.get('search') || '').toLocaleLowerCase();
            if (method === 'GET') {
                const products = state.products
                    .filter(product => product.product_name.toLocaleLowerCase().includes(search))
                    .sort((left, right) => left.product_name.localeCompare(right.product_name));
                return Promise.resolve({ products });
            }
            if (method === 'POST') {
                if (state.products.some(product => product.product_name.toLocaleLowerCase() === body.product_name.toLocaleLowerCase())) {
                    return Promise.reject(Object.assign(new Error('A product with that name already exists.'), { status: 409 }));
                }
                const product = { ...body, product_id: createRequestKey() };
                state.products.push(product);
                saveDemoState();
                return Promise.resolve({ product });
            }
            const product = state.products.find(item => item.product_id === parts[1]);
            if (!product) return Promise.reject(Object.assign(new Error('Product not found.'), { status: 404 }));
            if (method === 'PATCH') {
                Object.assign(product, body);
                saveDemoState();
                return Promise.resolve({ product });
            }
            if (method === 'DELETE') {
                state.products = state.products.filter(item => item.product_id !== product.product_id);
                saveDemoState();
                return Promise.resolve(null);
            }
        }

        if (parts[0] === 'customers') {
            const search = (query.get('search') || '').toLocaleLowerCase();
            if (method === 'GET') {
                const customers = state.customers
                    .filter(customer => customer.customer_name.toLocaleLowerCase().includes(search))
                    .sort((left, right) => left.customer_name.localeCompare(right.customer_name))
                    .slice(0, 100);
                return Promise.resolve({ customers });
            }
            if (method === 'POST') {
                const existing = state.customers.find(customer =>
                    customer.customer_name.toLocaleLowerCase() === body.customer_name.toLocaleLowerCase()
                    && (customer.phone_number || null) === (body.phone_number || null)
                );
                if (existing) return Promise.resolve({ customer: existing, existing: true });
                const customer = {
                    ...body,
                    customer_id: createRequestKey(),
                    created_at: new Date().toISOString()
                };
                state.customers.push(customer);
                saveDemoState();
                return Promise.resolve({ customer, existing: false });
            }
            const customer = state.customers.find(item => item.customer_id === parts[1]);
            if (!customer) return Promise.reject(Object.assign(new Error('Customer not found.'), { status: 404 }));
            if (method === 'PATCH') {
                Object.assign(customer, body);
                saveDemoState();
                return Promise.resolve({ customer });
            }
            if (method === 'DELETE') {
                state.customers = state.customers.filter(item => item.customer_id !== customer.customer_id);
                saveDemoState();
                return Promise.resolve(null);
            }
        }

        if (parts[0] === 'bills' && method === 'GET' && parts[1]) {
            const bill = state.bills.find(item => item.bill_id === parts[1]);
            if (!bill) return Promise.reject(Object.assign(new Error('Bill not found.'), { status: 404 }));
            return Promise.resolve({
                bill: { ...bill, customers: demoCustomer(bill.customer_id), bill_items: bill.bill_items }
            });
        }

        if (parts[0] === 'bills' && method === 'GET') {
            const search = (query.get('search') || '').toLocaleLowerCase();
            const from = query.get('from');
            const to = query.get('to');
            const bills = state.bills.filter(bill => {
                const customerName = demoCustomer(bill.customer_id)?.customer_name || '';
                const date = bill.bill_date.slice(0, 10);
                return (!search || bill.invoice_number.toLocaleLowerCase().includes(search) || customerName.toLocaleLowerCase().includes(search))
                    && (!from || date >= from)
                    && (!to || date <= to);
            }).sort((left, right) => new Date(right.bill_date) - new Date(left.bill_date));
            return Promise.resolve({
                bills: bills.map(bill => ({ ...bill, customers: { customer_name: demoCustomer(bill.customer_id)?.customer_name } }))
            });
        }

        if (path === '/bills' && method === 'POST') {
            const billItems = body.items.map(item => {
                const product = state.products.find(candidate => candidate.product_id === item.product_id);
                if (!product) demoError('A product in this bill no longer exists.', 404);
                if (product.available_stock < item.quantity) demoError(`Not enough stock for ${product.product_name}.`, 409);
                return {
                    item_id: createRequestKey(),
                    product_id: product.product_id,
                    product_name_snapshot: product.product_name,
                    quantity: item.quantity,
                    unit: product.unit,
                    unit_price_snapshot: product.price,
                    total_amount: Math.round(product.price * item.quantity * 100) / 100
                };
            });
            billItems.forEach(item => {
                const product = state.products.find(candidate => candidate.product_id === item.product_id);
                product.available_stock -= item.quantity;
            });
            const subtotal = billItems.reduce((sum, item) => sum + item.total_amount, 0);
            const gstAmount = Math.round(subtotal * 0.05 * 100) / 100;
            const bill = {
                bill_id: createRequestKey(),
                customer_id: body.customer_id || null,
                invoice_number: `BILL-${String(state.nextInvoice++).padStart(5, '0')}`,
                subtotal,
                gst_percentage: 5,
                gst_amount: gstAmount,
                grand_total: subtotal + gstAmount,
                payment_status: 'pending',
                idempotency_key: body.idempotency_key,
                bill_date: new Date().toISOString(),
                bill_items: billItems
            };
            state.bills.push(bill);
            saveDemoState();
            return Promise.resolve({ bill, replayed: false });
        }

        return Promise.reject(new Error(`This action is not supported in local demo mode: ${method} ${path}`));
    }

    async function apiRequest(url, options = {}) {
        if (localDemoMode) return demoApiRequest(url, options);
        const headers = { ...options.headers };
        if (options.body !== undefined) headers['Content-Type'] = 'application/json';

        const response = await fetch(url, {
            ...options,
            headers,
            credentials: 'same-origin',
            body: options.body === undefined ? undefined : JSON.stringify(options.body)
        });
        const payload = response.status === 204
            ? null
            : await response.json().catch(() => ({}));

        if (!response.ok) {
            const error = new Error(payload?.error || payload?.message || 'The request could not be completed.');
            error.status = response.status;
            throw error;
        }

        return payload;
    }

    function formatMoney(amount) {
        return `₹${Number(amount || 0).toFixed(2)}`;
    }

    function toCatalogProduct(record) {
        return {
            id: record.product_id,
            name: record.product_name.trim().toLowerCase(),
            displayName: record.product_name.trim(),
            price: Number(record.price),
            unit: record.unit,
            stock: Number(record.available_stock),
            lowStockThreshold: Number(record.low_stock_threshold || 0)
        };
    }

    function normalizeProductWords(value) {
        const numberWords = {
            zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4',
            five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
            eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15',
            sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19',
            twenty: '20', thirty: '30', forty: '40', fifty: '50', sixty: '60',
            seventy: '70', eighty: '80', ninety: '90'
        };
        return (value.toLocaleLowerCase().match(/[a-z0-9]+/g) || [])
            .map(word => numberWords[word] || word);
    }

    function productWordSound(word) {
        const letters = word.toLocaleLowerCase().replace(/[^a-z]/g, '');
        if (!letters) return word;

        const groups = {
            b: '1', f: '1', p: '1', v: '1',
            c: '2', g: '2', j: '2', k: '2', q: '2', s: '2', x: '2', z: '2',
            d: '3', t: '3',
            l: '4',
            m: '5', n: '5',
            r: '6'
        };
        let previous = groups[letters[0]] || '';
        let code = letters[0].toUpperCase();

        for (const letter of letters.slice(1)) {
            const group = groups[letter] || '';
            if (group && group !== previous) code += group;
            previous = group;
        }

        return (code + '000').slice(0, 4);
    }

    function productNameDistance(left, right) {
        if (Math.abs(left.length - right.length) > 2) return 3;
        let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

        for (let leftIndex = 0; leftIndex < left.length; leftIndex++) {
            const current = [leftIndex + 1];
            let minimum = current[0];
            for (let rightIndex = 0; rightIndex < right.length; rightIndex++) {
                const cost = left[leftIndex] === right[rightIndex] ? 0 : 1;
                current.push(Math.min(
                    current[rightIndex] + 1,
                    previous[rightIndex + 1] + 1,
                    previous[rightIndex] + cost
                ));
                minimum = Math.min(minimum, current[rightIndex + 1]);
            }
            if (minimum > 2) return 3;
            previous = current;
        }

        return previous[right.length];
    }

    function findProductMatches(text, aliases) {
        const words = [...text.matchAll(/[a-z0-9]+/g)];
        const names = [...aliases.entries()].map(([alias, product]) => {
            const tokens = normalizeProductWords(alias);
            return {
                product,
                compactName: tokens.join(''),
                soundName: tokens.map(productWordSound).join(''),
                tokenCount: tokens.length
            };
        }).filter(name => name.compactName);
        const maxTokenCount = Math.max(0, ...names.map(name => name.tokenCount));
        const candidates = [];

        words.forEach((start, startIndex) => {
            const maxSpan = Math.min(words.length - startIndex, maxTokenCount + 1);
            for (let span = 1; span <= maxSpan; span++) {
                const tokenCount = span;
                const spokenTokens = normalizeProductWords(
                    words.slice(startIndex, startIndex + span).map(word => word[0]).join(' ')
                );
                const compactSpoken = spokenTokens.join('');
                const possibleNames = names.filter(name => Math.abs(name.tokenCount - tokenCount) <= 1);
                const exactNames = possibleNames.filter(name => name.compactName === compactSpoken);
                let matches = exactNames.map(name => ({ ...name, distance: 0 }));

                if (!matches.length && possibleNames.some(name => name.compactName.length >= 3)) {
                    const spellingMatches = possibleNames
                        .map(name => ({
                            ...name,
                            distance: productNameDistance(compactSpoken, name.compactName)
                        }))
                        .filter(name => name.distance > 0
                            && name.distance <= (name.compactName.length >= 10 ? 2 : 1));
                    const phoneticMatches = possibleNames
                        .filter(name => name.tokenCount === spokenTokens.length
                            && name.soundName === spokenTokens.map(productWordSound).join(''))
                        .map(name => ({ ...name, distance: 2 }));
                    const bestDistance = Math.min(
                        ...spellingMatches.map(name => name.distance),
                        ...phoneticMatches.map(name => name.distance),
                        Infinity
                    );
                    matches = [...spellingMatches, ...phoneticMatches]
                        .filter(name => name.distance === bestDistance);
                    if (new Set(matches.map(name => name.product.id)).size > 1) continue;
                }

                const uniqueProducts = new Map(matches.map(name => [name.product.id, name]));
                uniqueProducts.forEach(({ product, distance }) => {
                    candidates.push({
                        product,
                        index: start.index,
                        end: words[startIndex + span - 1].index + words[startIndex + span - 1][0].length,
                        distance
                    });
                });
            }
        });

        candidates.sort((left, right) =>
            left.index - right.index
            || left.distance - right.distance
            || (right.end - right.index) - (left.end - left.index)
            || left.product.displayName.localeCompare(right.product.displayName)
        );

        const selected = [];
        candidates.forEach(candidate => {
            if (selected.some(match => candidate.index < match.end && candidate.end > match.index)) return;
            selected.push(candidate);
        });
        return selected.sort((left, right) => left.index - right.index);
    }

    function setStatus(element, message, isError = false) {
        if (!element) return;
        element.textContent = message;
        element.dataset.error = String(isError);
    }

    function renderStatistics(stats) {
        const values = {
            todaySales: formatMoney(stats.todaySales),
            totalBills: String(stats.totalBills || 0),
            totalProducts: String(stats.totalProducts || 0),
            pendingPayments: formatMoney(stats.pendingPayments)
        };

        Object.entries(values).forEach(([key, value]) => {
            const element = document.querySelector(`[data-stat="${key}"]`);
            if (element) element.textContent = value;
        });
    }

    function renderStockProducts(products) {
        const list = document.getElementById('stockProductList');
        if (!list) return;
        list.replaceChildren();

        if (products.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'panel-subtitle';
            empty.textContent = 'No products yet. Add products to begin tracking stock.';
            list.appendChild(empty);
            return;
        }

        products.slice(0, 8).forEach(product => {
            const item = document.createElement('div');
            item.className = 'product-item';
            item.dataset.product = product.name;
            item.dataset.stock = String(product.stock);
            item.dataset.threshold = String(product.lowStockThreshold);

            const info = document.createElement('div');
            info.className = 'product-info';
            const nameWrap = document.createElement('div');
            nameWrap.className = 'product-name-wrap';
            const name = document.createElement('span');
            name.className = 'product-name';
            name.textContent = product.displayName;
            nameWrap.appendChild(name);

            const stock = document.createElement('span');
            stock.className = 'product-stock';
            stock.textContent = `${formatQuantity(product.stock)} ${product.unit} available`;
            info.append(nameWrap, stock);

            const bar = document.createElement('div');
            bar.className = 'stock-bar';
            const progress = document.createElement('div');
            progress.className = 'stock-progress';
            const threshold = product.lowStockThreshold;
            const percent = threshold > 0
                ? Math.min(100, product.stock / (threshold * 2) * 100)
                : 100;
            progress.style.width = `${percent}%`;
            if (threshold > 0 && product.stock <= threshold) {
                progress.classList.add('stock-low');
                const badge = document.createElement('span');
                badge.className = 'low-stock-badge';
                badge.textContent = 'Low';
                nameWrap.appendChild(badge);
            }
            bar.appendChild(progress);
            item.append(info, bar);
            list.appendChild(item);
        });
    }

    function renderRecentTransactions(bills) {
        const body = document.getElementById('recentTransactionsBody');
        if (!body) return;
        body.replaceChildren();

        bills.forEach(bill => {
            const row = document.createElement('tr');
            const values = [
                bill.invoice_number,
                bill.customers?.customer_name || 'Walk-in customer',
                formatMoney(bill.grand_total),
                new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(new Date(bill.bill_date))
            ];
            values.forEach((value, index) => {
                const cell = document.createElement('td');
                cell.textContent = value;
                if (index === 0) cell.className = 'invoice-id';
                row.appendChild(cell);
            });
            const statusCell = document.createElement('td');
            const badge = document.createElement('span');
            const status = ['paid', 'pending', 'overdue'].includes(bill.payment_status)
                ? bill.payment_status
                : 'pending';
            badge.className = `status-badge ${status}`;
            badge.textContent = status.charAt(0).toUpperCase() + status.slice(1);
            statusCell.appendChild(badge);
            row.appendChild(statusCell);
            body.appendChild(row);
        });
    }

    function renderCustomerOptions() {
        const list = document.getElementById('customerOptions');
        if (!list) return;
        list.replaceChildren();
        customers.forEach(customer => {
            const option = document.createElement('option');
            option.value = customer.customer_name;
            list.appendChild(option);
        });
    }

    async function loadShopData() {
        const [dashboard, productResponse, customerResponse] = await Promise.all([
            apiRequest('/api/dashboard'),
            apiRequest('/api/products'),
            apiRequest('/api/customers')
        ]);

        catalogue = (productResponse.products || []).map(toCatalogProduct);
        customers = customerResponse.customers || [];
        renderStatistics(dashboard.stats || {});
        renderStockProducts(catalogue);
        renderRecentTransactions(dashboard.recentTransactions || []);
        renderCustomerOptions();
    }

    async function enterDashboard(sessionData) {
        currentUser = sessionData.user;
        currentShop = sessionData.shop;
        if (authScreen) authScreen.hidden = true;
        if (appShell) appShell.hidden = false;

        const fullName = currentUser.fullName || currentUser.email || 'Shopkeeper';
        const greeting = document.getElementById('greetingHeading');
        const shopName = document.getElementById('shopNameDisplay');
        const userName = document.getElementById('userNameDisplay');
        if (greeting) greeting.textContent = `Welcome, ${fullName}`;
        if (shopName) shopName.textContent = currentShop.shop_name;
        if (userName) userName.textContent = currentUser.email;

        try {
            await loadShopData();
        } catch (error) {
            voiceStatusDiv.textContent = `Unable to load shop data: ${error.message}`;
        }
    }

    function renderProductManager() {
        const list = document.getElementById('productManagerList');
        if (!list) return;
        list.replaceChildren();

        catalogue.forEach(product => {
            const row = document.createElement('div');
            row.className = 'manager-row';
            const details = document.createElement('div');
            const name = document.createElement('strong');
            name.textContent = product.displayName;
            const summary = document.createElement('span');
            summary.textContent = `${formatMoney(product.price)} / ${product.unit} · ${formatQuantity(product.stock)} available`;
            details.append(name, summary);

            const actions = document.createElement('div');
            actions.className = 'manager-actions';
            ['edit', 'delete'].forEach(action => {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.productAction = action;
                button.dataset.productId = product.id;
                button.textContent = action === 'edit' ? 'Edit' : 'Delete';
                actions.appendChild(button);
            });
            row.append(details, actions);
            list.appendChild(row);
        });
    }

    const productForm = document.getElementById('productForm');
    const productManagerList = document.getElementById('productManagerList');
    const productStatus = document.getElementById('productStatus');

    if (productForm) {
        productForm.addEventListener('submit', async event => {
            event.preventDefault();
            const productId = document.getElementById('productIdInput').value;
            const payload = {
                product_name: document.getElementById('productNameInput').value.trim(),
                price: Number(document.getElementById('productPriceInput').value),
                unit: document.getElementById('productUnitInput').value.trim(),
                available_stock: Number(document.getElementById('productStockInput').value),
                low_stock_threshold: Number(document.getElementById('productThresholdInput').value || 0)
            };

            try {
                await apiRequest(productId ? `/api/products/${productId}` : '/api/products', {
                    method: productId ? 'PATCH' : 'POST',
                    body: payload
                });
                productForm.reset();
                document.getElementById('productIdInput').value = '';
                document.getElementById('productThresholdInput').value = '0';
                setStatus(productStatus, 'Product saved.');
                await loadShopData();
                renderProductManager();
            } catch (error) {
                setStatus(productStatus, error.message, true);
            }
        });
    }

    if (productManagerList) {
        productManagerList.addEventListener('click', async event => {
            const button = event.target.closest('[data-product-action]');
            if (!button) return;
            const product = catalogue.find(item => item.id === button.dataset.productId);
            if (!product) return;

            if (button.dataset.productAction === 'edit') {
                document.getElementById('productIdInput').value = product.id;
                document.getElementById('productNameInput').value = product.displayName;
                document.getElementById('productPriceInput').value = String(product.price);
                document.getElementById('productUnitInput').value = product.unit;
                document.getElementById('productStockInput').value = String(product.stock);
                document.getElementById('productThresholdInput').value = String(product.lowStockThreshold);
                document.getElementById('productNameInput').focus();
                return;
            }

            if (!window.confirm(`Delete ${product.name} from this shop?`)) return;
            try {
                await apiRequest(`/api/products/${product.id}`, { method: 'DELETE' });
                setStatus(productStatus, 'Product deleted.');
                await loadShopData();
                renderProductManager();
            } catch (error) {
                setStatus(productStatus, error.message, true);
            }
        });
    }

    const cancelProductEdit = document.getElementById('cancelProductEdit');
    if (cancelProductEdit && productForm) {
        cancelProductEdit.addEventListener('click', () => {
            productForm.reset();
            document.getElementById('productIdInput').value = '';
            document.getElementById('productThresholdInput').value = '0';
            setStatus(productStatus, '');
        });
    }

    function openProductsDialog() {
        renderProductManager();
        if (productsDialog && !productsDialog.open) productsDialog.showModal();
    }

    const manageProductsBtn = document.getElementById('manageProductsBtn');
    const productsNav = document.getElementById('productsNav');
    if (manageProductsBtn) manageProductsBtn.addEventListener('click', openProductsDialog);
    if (productsNav) productsNav.addEventListener('click', event => {
        event.preventDefault();
        openProductsDialog();
    });

    function renderCustomerManager() {
        const list = document.getElementById('customerManagerList');
        if (!list) return;
        list.replaceChildren();

        customers.forEach(customer => {
            const row = document.createElement('div');
            row.className = 'manager-row';
            const details = document.createElement('div');
            const name = document.createElement('strong');
            name.textContent = customer.customer_name;
            const phone = document.createElement('span');
            phone.textContent = customer.phone_number || 'No phone number';
            details.append(name, phone);

            const actions = document.createElement('div');
            actions.className = 'manager-actions';
            ['edit', 'delete'].forEach(action => {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.customerAction = action;
                button.dataset.customerId = customer.customer_id;
                button.textContent = action === 'edit' ? 'Edit' : 'Delete';
                actions.appendChild(button);
            });
            row.append(details, actions);
            list.appendChild(row);
        });

        if (customers.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'panel-subtitle';
            empty.textContent = 'No customers found.';
            list.appendChild(empty);
        }
    }

    async function loadCustomers(search = '') {
        const parameters = new URLSearchParams();
        if (search.trim()) parameters.set('search', search.trim());
        const suffix = parameters.size ? `?${parameters}` : '';
        const result = await apiRequest(`/api/customers${suffix}`);
        customers = result.customers || [];
        renderCustomerOptions();
        renderCustomerManager();
    }

    const customerForm = document.getElementById('customerForm');
    const customerManagerList = document.getElementById('customerManagerList');
    const customerStatus = document.getElementById('customerStatus');

    if (customerForm) {
        customerForm.addEventListener('submit', async event => {
            event.preventDefault();
            const customerId = document.getElementById('customerIdInput').value;
            const payload = {
                customer_name: document.getElementById('managedCustomerNameInput').value.trim(),
                phone_number: document.getElementById('managedCustomerPhoneInput').value.trim() || null
            };

            try {
                const result = await apiRequest(customerId ? `/api/customers/${customerId}` : '/api/customers', {
                    method: customerId ? 'PATCH' : 'POST',
                    body: payload
                });
                customerForm.reset();
                document.getElementById('customerIdInput').value = '';
                setStatus(customerStatus, result.existing ? 'Customer already exists; using the saved record.' : 'Customer saved.');
                await loadCustomers();
            } catch (error) {
                setStatus(customerStatus, error.message, true);
            }
        });
    }

    if (customerManagerList) {
        customerManagerList.addEventListener('click', async event => {
            const button = event.target.closest('[data-customer-action]');
            if (!button) return;
            const customer = customers.find(item => item.customer_id === button.dataset.customerId);
            if (!customer) return;

            if (button.dataset.customerAction === 'edit') {
                document.getElementById('customerIdInput').value = customer.customer_id;
                document.getElementById('managedCustomerNameInput').value = customer.customer_name;
                document.getElementById('managedCustomerPhoneInput').value = customer.phone_number || '';
                document.getElementById('managedCustomerNameInput').focus();
                return;
            }

            if (!window.confirm(`Delete ${customer.customer_name} from this shop?`)) return;
            try {
                await apiRequest(`/api/customers/${customer.customer_id}`, { method: 'DELETE' });
                setStatus(customerStatus, 'Customer deleted.');
                await loadCustomers();
            } catch (error) {
                setStatus(customerStatus, error.message, true);
            }
        });
    }

    const cancelCustomerEdit = document.getElementById('cancelCustomerEdit');
    if (cancelCustomerEdit && customerForm) {
        cancelCustomerEdit.addEventListener('click', () => {
            customerForm.reset();
            document.getElementById('customerIdInput').value = '';
            setStatus(customerStatus, '');
        });
    }

    async function openCustomersDialog() {
        try {
            await loadCustomers();
            if (customersDialog && !customersDialog.open) customersDialog.showModal();
        } catch (error) {
            setStatus(customerStatus, error.message, true);
        }
    }

    const manageCustomersBtn = document.getElementById('manageCustomersBtn');
    if (manageCustomersBtn) manageCustomersBtn.addEventListener('click', openCustomersDialog);

    let billingCustomerSearchTimer;
    if (customerNameInput) {
        customerNameInput.addEventListener('input', () => {
            clearTimeout(billingCustomerSearchTimer);
            billingCustomerSearchTimer = setTimeout(() => {
                loadCustomers(customerNameInput.value).catch(() => {});
            }, 250);
        });
    }

    let customerSearchTimer;
    const customerSearchInput = document.getElementById('customerSearchInput');
    if (customerSearchInput) {
        customerSearchInput.addEventListener('input', () => {
            clearTimeout(customerSearchTimer);
            customerSearchTimer = setTimeout(() => {
                loadCustomers(customerSearchInput.value).catch(error => setStatus(customerStatus, error.message, true));
            }, 200);
        });
    }

    let billDetailsById = new Map();

    function renderBillHistory(bills) {
        const body = document.getElementById('historyRows');
        body.replaceChildren();
        billDetailsById = new Map(bills.map(bill => [bill.bill_id, bill]));

        bills.forEach(bill => {
            const row = document.createElement('tr');
            const values = [
                bill.invoice_number,
                bill.customers?.customer_name || 'Walk-in customer',
                formatMoney(bill.grand_total),
                new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(bill.bill_date))
            ];
            values.forEach((value, index) => {
                const cell = document.createElement('td');
                cell.textContent = value;
                if (index === 0) cell.className = 'invoice-id';
                row.appendChild(cell);
            });
            const statusCell = document.createElement('td');
            const badge = document.createElement('span');
            const status = ['paid', 'pending', 'overdue'].includes(bill.payment_status)
                ? bill.payment_status
                : 'pending';
            badge.className = `status-badge ${status}`;
            badge.textContent = status.charAt(0).toUpperCase() + status.slice(1);
            statusCell.appendChild(badge);
            row.appendChild(statusCell);

            const actionCell = document.createElement('td');
            const viewButton = document.createElement('button');
            viewButton.type = 'button';
            viewButton.className = 'text-button';
            viewButton.dataset.viewBill = bill.bill_id;
            viewButton.textContent = 'View';
            actionCell.appendChild(viewButton);
            row.appendChild(actionCell);
            body.appendChild(row);
        });

        if (bills.length === 0) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = 6;
            cell.textContent = 'No matching invoices.';
            row.appendChild(cell);
            body.appendChild(row);
        }
    }

    async function loadBillHistory() {
        const parameters = new URLSearchParams();
        const search = document.getElementById('historySearchInput').value.trim();
        const from = document.getElementById('historyFromInput').value;
        const to = document.getElementById('historyToInput').value;
        if (search) parameters.set('search', search);
        if (from) parameters.set('from', from);
        if (to) parameters.set('to', to);
        const status = document.getElementById('historyStatus');
        setStatus(status, 'Loading invoices…');

        try {
            const result = await apiRequest(`/api/bills?${parameters}`);
            if (!result || !Array.isArray(result.bills)) {
                throw new Error('The bill history response was invalid. Please refresh and try again.');
            }
            renderBillHistory(result.bills);
            setStatus(status, result.bills.length
                ? `${result.bills.length} invoice${result.bills.length === 1 ? '' : 's'} loaded.`
                : 'No invoices found. Clear the filters or create a bill to see it here.');
        } catch (error) {
            renderBillHistory([]);
            setStatus(status, `Unable to load bill history: ${error.message}`, true);
        }
    }

    function openHistoryDialog() {
        if (historyDialog && !historyDialog.open) historyDialog.showModal();
        document.getElementById('historyFilterForm')?.reset();
        loadBillHistory();
    }

    const viewHistoryBtn = document.getElementById('viewHistoryBtn');
    const historyNav = document.getElementById('historyNav');
    const historyFilterForm = document.getElementById('historyFilterForm');
    if (viewHistoryBtn) viewHistoryBtn.addEventListener('click', openHistoryDialog);
    if (historyNav) historyNav.addEventListener('click', event => {
        event.preventDefault();
        openHistoryDialog();
    });
    if (historyFilterForm) {
        historyFilterForm.addEventListener('submit', event => {
            event.preventDefault();
            loadBillHistory();
        });
    }

    const historyRows = document.getElementById('historyRows');
    if (historyRows) {
        historyRows.addEventListener('click', async event => {
            const button = event.target.closest('[data-view-bill]');
            if (!button) return;
            try {
                const { bill } = await apiRequest(`/api/bills/${button.dataset.viewBill}`);
                document.getElementById('billDetailsTitle').textContent = bill.invoice_number;
                document.getElementById('billDetailsMeta').textContent = `${bill.customers?.customer_name || 'Walk-in customer'} · ${new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(bill.bill_date))}`;
                const itemBody = document.getElementById('billDetailsItems');
                itemBody.replaceChildren();
                (bill.bill_items || []).forEach(item => {
                    const row = document.createElement('tr');
                    [item.product_name_snapshot, `${formatQuantity(Number(item.quantity))} ${item.unit}`, formatMoney(item.unit_price_snapshot), formatMoney(item.total_amount)].forEach(value => {
                        const cell = document.createElement('td');
                        cell.textContent = value;
                        row.appendChild(cell);
                    });
                    itemBody.appendChild(row);
                });
                const summary = document.getElementById('billDetailsSummary');
                summary.replaceChildren();
                [
                    ['Subtotal', formatMoney(bill.subtotal)],
                    [`GST (${bill.gst_percentage}%)`, formatMoney(bill.gst_amount)],
                    ['Total', formatMoney(bill.grand_total)]
                ].forEach(([label, amount], index) => {
                    const row = document.createElement('div');
                    row.className = index === 2 ? 'summary-total bill-detail-total' : 'summary-row';
                    const labelSpan = document.createElement('span');
                    labelSpan.textContent = label;
                    const valueSpan = document.createElement('span');
                    valueSpan.textContent = amount;
                    row.append(labelSpan, valueSpan);
                    summary.appendChild(row);
                });
                billDetailsDialog.showModal();
            } catch (error) {
                setStatus(document.getElementById('historyStatus'), error.message, true);
            }
        });
    }

    document.querySelectorAll('.dialog-close').forEach(button => {
        button.addEventListener('click', () => button.closest('dialog')?.close());
    });

    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.addEventListener('close', () => document.body.classList.toggle(
            'dialog-open',
            [...document.querySelectorAll('dialog')].some(openDialog => openDialog.open)
        ));
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close();
        });
        dialog.addEventListener('toggle', () => document.body.classList.toggle('dialog-open', dialog.open));
    });

    function selectAuthTab(tab) {
        const isLogin = tab === 'login';
        const loginTab = document.getElementById('loginTab');
        const registerTab = document.getElementById('registerTab');
        loginTab.classList.toggle('active', isLogin);
        registerTab.classList.toggle('active', !isLogin);
        loginTab.setAttribute('aria-selected', String(isLogin));
        registerTab.setAttribute('aria-selected', String(!isLogin));
        loginForm.hidden = !isLogin;
        registerForm.hidden = isLogin;
        document.getElementById('authHeading').textContent = isLogin
            ? 'Sign in to your shop'
            : 'Create your shop account';
        setStatus(authStatus, '');
    }

    document.getElementById('loginTab')?.addEventListener('click', () => selectAuthTab('login'));
    document.getElementById('registerTab')?.addEventListener('click', () => selectAuthTab('register'));

    if (loginForm) {
        loginForm.addEventListener('submit', async event => {
            event.preventDefault();
            const formData = new FormData(loginForm);
            const submitButton = loginForm.querySelector('[type="submit"]');
            submitButton.disabled = true;
            setStatus(authStatus, 'Signing in…');

            try {
                await apiRequest('/api/auth/login', {
                    method: 'POST',
                    body: { email: formData.get('email'), password: formData.get('password') }
                });
                const sessionData = await apiRequest('/api/auth/me');
                loginForm.reset();
                setStatus(authStatus, '');
                await enterDashboard(sessionData);
            } catch (error) {
                setStatus(authStatus, error.message, true);
            } finally {
                submitButton.disabled = false;
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async event => {
            event.preventDefault();
            const formData = new FormData(registerForm);
            const submitButton = registerForm.querySelector('[type="submit"]');
            submitButton.disabled = true;
            setStatus(authStatus, 'Creating your account…');

            try {
                const result = await apiRequest('/api/auth/register', {
                    method: 'POST',
                    body: {
                        fullName: formData.get('fullName'),
                        email: formData.get('email'),
                        password: formData.get('password'),
                        shopName: formData.get('shopName'),
                        address: formData.get('address'),
                        phoneNumber: formData.get('phoneNumber')
                    }
                });

                if (result.confirmationRequired) {
                    registerForm.reset();
                    selectAuthTab('login');
                    setStatus(authStatus, result.message);
                    return;
                }

                const sessionData = await apiRequest('/api/auth/me');
                registerForm.reset();
                setStatus(authStatus, '');
                await enterDashboard(sessionData);
            } catch (error) {
                setStatus(authStatus, error.message, true);
            } finally {
                submitButton.disabled = false;
            }
        });
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            if (localDemoMode) return;
            logoutBtn.disabled = true;
            try {
                await apiRequest('/api/auth/logout', { method: 'POST' });
            } catch (error) {
                voiceStatusDiv.textContent = `Unable to sign out: ${error.message}`;
                logoutBtn.disabled = false;
                return;
            }
            currentUser = null;
            currentShop = null;
            catalogue = [];
            customers = [];
            appShell.hidden = true;
            authScreen.hidden = false;
            logoutBtn.disabled = false;
            selectAuthTab('login');
        });
    }

    async function restoreSession() {
        try {
            const sessionData = await apiRequest('/api/auth/me');
            await enterDashboard(sessionData);
        } catch (error) {
            if (error.status !== 401) {
                setStatus(authStatus, 'Cannot connect to Billy AI. Start the backend and try again.', true);
            }
        }
    }

    function initializeDashboard() {
        billBody.replaceChildren();
        recalculateTotals();

        if (window.lucide) window.lucide.createIcons();

        const dateElement = document.getElementById('currentDate');
        if (dateElement) {
            dateElement.textContent = new Intl.DateTimeFormat('en-IN', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            }).format(new Date()).toUpperCase();
        }

        if (!localDemoMode) {
            restoreSession();
            return;
        }

        currentUser = { fullName: 'Shopkeeper', email: 'Local demo' };
        currentShop = { shop_name: 'Demo Shop' };
        if (authScreen) authScreen.hidden = true;
        if (appShell) appShell.hidden = false;
        if (logoutBtn) logoutBtn.style.display = 'none';
        document.getElementById('greetingHeading').textContent = 'Welcome, Shopkeeper';
        document.getElementById('shopNameDisplay').textContent = currentShop.shop_name;
        document.getElementById('userNameDisplay').textContent = currentUser.email;
        loadShopData().catch(error => {
            voiceStatusDiv.textContent = `Unable to load demo data: ${error.message}`;
        });
    }

    function updateEmptyState() {
        const hasItems = billBody.querySelectorAll('tr').length > 0;

        if (billTable) billTable.hidden = !hasItems;
        if (emptyState) emptyState.hidden = hasItems;
    }

    function recalculateTotals() {
        let subtotal = 0;

        billBody.querySelectorAll('tr').forEach(row => {
            const totalCell = row.cells[3];

            if (totalCell) {
                subtotal += parseFloat(totalCell.textContent.replace(/[^0-9.]/g, '')) || 0;
            }
        });

        const gst = subtotal * GST_RATE;

        subtotalSpan.textContent = `₹${subtotal.toFixed(2)}`;
        gstSpan.textContent = `₹${gst.toFixed(2)}`;
        grandTotalSpan.textContent = `₹${(subtotal + gst).toFixed(2)}`;

        updateEmptyState();
    }

    function findRow(productName) {
        return [...billBody.querySelectorAll('tr')].find(row =>
            row.cells[0]?.textContent.trim().toLowerCase() === productName.toLowerCase()
        ) || null;
    }

    function formatQuantity(quantity) {
        return String(Number(quantity.toFixed(3)));
    }

    function parseQuantity(text, requireLeading = false) {
        const quantityPattern = /\b(?:one\s+and\s+a\s+half|two\s+and\s+a\s+half|(?:three|3)[\s-]+quarters?|\d+(?:\.\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|half|quarter|paav|pav)\b/gi;
        const normalized = text
            .replace(/\bquantity\s+to\b/gi, ' ')
            .replace(/\bto\b/gi, ' ')
            .trim();
        const matches = [...normalized.matchAll(quantityPattern)];

        if (!matches.length || (requireLeading && matches[0].index !== 0)) {
            return null;
        }

        const spoken = (requireLeading ? matches[0][0] : matches[matches.length - 1][0])
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .replace(/-/g, ' ');
        const spokenNumbers = {
            zero: 0,
            one: 1,
            two: 2,
            three: 3,
            four: 4,
            five: 5,
            six: 6,
            seven: 7,
            eight: 8,
            nine: 9,
            ten: 10,
            half: 0.5,
            quarter: 0.25,
            paav: 0.25,
            pav: 0.25,
            'one and a half': 1.5,
            'two and a half': 2.5,
            '3 quarter': 0.75,
            '3 quarters': 0.75,
            'three quarter': 0.75,
            'three quarters': 0.75
        };

        return spokenNumbers[spoken] ?? Number.parseFloat(spoken);
    }

    function addOrUpdate(product, qty, replaceExisting = false) {
        const existing = findRow(product.name);

        if (existing) {
            const currentQty = Number(existing.dataset.quantity) || 0;
            const newQty = replaceExisting ? qty : currentQty + qty;

            existing.dataset.quantity = String(newQty);
            existing.cells[1].textContent = `${formatQuantity(newQty)} ${product.unit}`;
            existing.cells[3].textContent = `₹${(newQty * product.price).toFixed(2)}`;

        } else {
            const tr = document.createElement('tr');

            const tdName = document.createElement('td');
            const tdQty = document.createElement('td');
            const tdPrice = document.createElement('td');
            const tdTotal = document.createElement('td');

            tdName.textContent = product.displayName;
            tdQty.textContent = `${formatQuantity(qty)} ${product.unit}`;
            tdPrice.textContent = `₹${product.price}`;
            tdTotal.textContent = `₹${(qty * product.price).toFixed(2)}`;
            tr.dataset.productId = product.id;
            tr.dataset.quantity = String(qty);

            tr.append(tdName, tdQty, tdPrice, tdTotal);
            billBody.appendChild(tr);
        }

        recalculateTotals();
    }

    function removeProduct(name) {
        const row = findRow(name);

        if (!row) return false;

        row.remove();
        recalculateTotals();

        return true;
    }

    function clearBill() {
        billBody.innerHTML = '';
        currentBillIdempotencyKey = createRequestKey();

        recalculateTotals();

        if (customerNameInput) customerNameInput.value = '';
        if (commandInput) commandInput.value = '';
    }

    function stopListening(showMessage = true) {
        if (!listening) return;

        listening = false;

        if (recognizer) {
            try {
                recognizer.stop();
            } catch (error) {
                // Recognition may already have stopped.
            }
        }

        micBtn.classList.remove('listening');
        micBtn.setAttribute('aria-pressed', 'false');

        if (commandInput) {
            commandInput.placeholder = originalCommandPlaceholder;
        }

        if (showMessage) {
            voiceStatusDiv.textContent = 'Stopped listening.';
        }
    }

    function startListening() {
        if (!recognizer || listening) return;

        try {
            if (commandInput) {
                commandInput.value = '';
                commandInput.placeholder = 'Listening…';
            }

            processedFinalResultIndexes.clear();
            recognizer.start();

            listening = true;
            micBtn.classList.add('listening');
            micBtn.setAttribute('aria-pressed', 'true');

            voiceStatusDiv.textContent = 'Listening…';

        } catch (error) {
            voiceStatusDiv.textContent = `Could not start listening: ${error.message}`;

            if (commandInput) {
                commandInput.placeholder = originalCommandPlaceholder;
            }
        }
    }

    // UPDATED: Supports multiple products in one command.
    function handleCommand(originalText) {

        const text = originalText
            .toLowerCase()
            .replace(/[,!?;:]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        if (!text) return;

        if (/\bstop listening\b/.test(text)) {
            stopListening();
            return;
        }

        if (/\b(clear|empty)\s+(the\s+)?bill\b/.test(text)) {
            clearBill();
            voiceStatusDiv.textContent = 'Bill cleared successfully.';
            return;
        }

        let action = 'add';

        if (/\b(remove|delete)\b/.test(text)) {
            action = 'remove';
        } else if (/\b(change|update|set)\b/.test(text)) {
            action = 'change';
        }

        const aliases = new Map(catalogue.map(product => [product.name, product]));
        if (aliases.has('tomatoes')) {
            aliases.set('tomato', aliases.get('tomatoes'));
            aliases.set('tomatoe', aliases.get('tomatoes'));
        }
        const productMatches = findProductMatches(text, aliases);

        if (productMatches.length === 0) {
            voiceStatusDiv.textContent =
                `Product not found. Please try again. You said: "${originalText}"`;

            return;
        }

        const results = [];

        let previousProductEnd = 0;

        productMatches.forEach((match, matchIndex) => {
            const product = match.product;

            // Extract quantity separately for each product.
            const segmentBeforeProduct = text.slice(
                previousProductEnd,
                match.index
            );
            let quantityText = segmentBeforeProduct;

            let qty = action === 'remove'
                ? 1
                : parseQuantity(segmentBeforeProduct);

            if (qty === null && action !== 'remove') {
                const nextProduct = productMatches[matchIndex + 1];
                quantityText = text.slice(
                    match.end,
                    nextProduct ? nextProduct.index : text.length
                );

                qty = parseQuantity(quantityText, true);
            }

            if (qty === null) qty = 1;
            const isExplicitQuarter = /\b(?:quarter|paav|pav)\b/i.test(quantityText);

            if (action !== 'remove' && (!Number.isFinite(qty) || qty <= 0)) {

                results.push(`Invalid quantity for ${product.name}`);

                previousProductEnd = match.end;

                return;
            }

            if (action === 'add') {
                const existing = isExplicitQuarter && findRow(product.name);
                addOrUpdate(product, qty, Boolean(existing));
                results.push(existing
                    ? `Set ${product.name} quantity to ${qty} ${product.unit}`
                    : `Added ${qty} ${product.unit} ${product.name}`);

            } else if (action === 'remove') {

                const removed = removeProduct(product.name);

                results.push(
                    removed
                        ? `${product.name} removed from bill`
                        : `${product.name} is not in the bill`
                );

            } else if (action === 'change') {

                const existing = findRow(product.name);

                if (existing) {

                    existing.dataset.quantity = String(qty);
                    existing.cells[1].textContent =
                        `${formatQuantity(qty)} ${product.unit}`;

                    existing.cells[3].textContent =
                        `₹${(qty * product.price).toFixed(2)}`;

                    recalculateTotals();

                    results.push(
                        `${product.name} quantity changed to ${qty}`
                    );

                } else {

                    addOrUpdate(product, qty);

                    results.push(
                        `${product.name} added with quantity ${qty}`
                    );
                }
            }

            previousProductEnd = match.end;
        });

        voiceStatusDiv.textContent = results.length
            ? results.join(' • ') + '.'
            : 'No valid products found in that command.';
    }

    // Enter a spoken-style command by typing it into the command bar.
    if (commandInput) {

        commandInput.addEventListener('keydown', event => {

            if (event.key === 'Enter' && commandInput.value.trim()) {

                event.preventDefault();

                const command = commandInput.value.trim();

                handleCommand(command);

                commandInput.value = '';
            }
        });
    }

    // New Bill clears only the in-progress bill.
    if (newBillBtn) {

        newBillBtn.addEventListener('click', () => {

            if (listening) {
                stopListening(false);
            }

            clearBill();

            voiceStatusDiv.textContent =
                'New bill started. Ready for the next customer.';
        });
    }

    const newBillNav = document.querySelector('.nav-item[href="#new-bill"]');
    if (newBillNav) {
        newBillNav.addEventListener('click', event => {
            event.preventDefault();
            clearBill();
            commandInput?.focus();
            voiceStatusDiv.textContent = 'New bill started.';
        });
    }

    // Search shortcut: Ctrl+K or Cmd+K.
    if (searchInput) {

        document.addEventListener('keydown', event => {

            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'k'
            ) {

                event.preventDefault();

                searchInput.focus();
            }
        });
    }

    // Stock display.
    function updateStockDisplay() {

        const list = document.querySelector('.product-list');

        if (!list) return;

        const items = [...list.querySelectorAll('.product-item')];

        items.forEach(item => {

            const stock = Number(item.dataset.stock || 0);
            const capacity = Number(item.dataset.capacity || 0);

            const percent = capacity > 0
                ? (stock / capacity) * 100
                : 0;

            const bar = item.querySelector('.stock-progress');
            const nameWrap = item.querySelector('.product-name-wrap');
            const stockText = item.querySelector('.product-stock');

            if (bar) {

                bar.style.width =
                    `${Math.max(0, Math.min(100, percent))}%`;

                bar.classList.toggle(
                    'stock-medium',
                    percent >= 15 && percent <= 40
                );

                bar.classList.toggle(
                    'stock-low',
                    percent < 15
                );

                if (percent > 40) {
                    bar.classList.remove('stock-medium', 'stock-low');
                }
            }

            if (nameWrap) {

                const existingBadge =
                    nameWrap.querySelector('.low-stock-badge');

                if (percent < 40 && !existingBadge) {

                    const badge = document.createElement('span');

                    badge.className = 'low-stock-badge';
                    badge.textContent = 'Low';

                    nameWrap.appendChild(badge);

                } else if (percent >= 40 && existingBadge) {

                    existingBadge.remove();
                }
            }

            if (stockText && !stockText.textContent.trim()) {
                stockText.textContent = `${stock} / ${capacity}`;
            }

            item.dataset.stockPercent = String(percent);
        });

        items.sort((a, b) =>
            Number(a.dataset.stockPercent) -
            Number(b.dataset.stockPercent)
        );

        items.forEach(item => list.appendChild(item));
    }

    async function resolveBillCustomer() {
        const name = customerNameInput?.value.trim();
        if (!name) return null;

        const existing = customers.find(customer =>
            customer.customer_name.toLocaleLowerCase() === name.toLocaleLowerCase()
        );
        if (existing) return existing.customer_id;

        const result = await apiRequest('/api/customers', {
            method: 'POST',
            body: { customer_name: name, phone_number: null }
        });
        if (result.customer) {
            customers.push(result.customer);
            renderCustomerOptions();
            return result.customer.customer_id;
        }
        return null;
    }

    if (genBtn) {
        genBtn.addEventListener('click', async () => {
            const rows = [...billBody.querySelectorAll('tr')];
            if (rows.length === 0) {
                voiceStatusDiv.textContent = 'Your bill is empty. Add products first.';
                return;
            }

            const items = rows.map(row => ({
                product_id: row.dataset.productId,
                quantity: Number(row.dataset.quantity)
            }));
            if (items.some(item => !item.product_id || !Number.isFinite(item.quantity) || item.quantity <= 0)) {
                voiceStatusDiv.textContent = 'This bill contains an invalid product or quantity.';
                return;
            }

            genBtn.disabled = true;
            genBtn.setAttribute('aria-busy', 'true');
            voiceStatusDiv.textContent = 'Saving bill and confirming stock…';

            try {
                const customerId = await resolveBillCustomer();
                const result = await apiRequest('/api/bills', {
                    method: 'POST',
                    body: {
                        customer_id: customerId,
                        idempotency_key: currentBillIdempotencyKey,
                        items
                    }
                });

                const invoiceNumber = result.bill?.invoice_number || 'invoice';
                clearBill();
                voiceStatusDiv.textContent = `Bill ${invoiceNumber} saved successfully.`;
                try {
                    await loadShopData();
                } catch (refreshError) {
                    voiceStatusDiv.textContent = `Bill ${invoiceNumber} saved, but dashboard refresh failed: ${refreshError.message}`;
                }
            } catch (error) {
                voiceStatusDiv.textContent = `Unable to save bill: ${error.message}`;
            } finally {
                genBtn.disabled = false;
                genBtn.removeAttribute('aria-busy');
            }
        });
    }

    // Browser speech recognition support.
    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        const secureContextMessage = window.isSecureContext
            ? ''
            : ' Open Billy AI over HTTPS or localhost to use your microphone.';
        voiceStatusDiv.textContent =
            `Speech recognition is not supported in this browser. Try Chrome or Edge.${secureContextMessage} You can type commands instead.`;

        micBtn.disabled = true;

        micBtn.setAttribute(
            'aria-label',
            'Speech recognition unavailable'
        );

        initializeDashboard();
        return;
    }

    recognizer = new SpeechRecognition();

    recognizer.lang = LANG;
    recognizer.continuous = false;
    recognizer.interimResults = true;
    recognizer.maxAlternatives = 3;

    micBtn.addEventListener('click', () => {

        if (listening) {
            stopListening();
        } else {
            startListening();
        }
    });

    recognizer.addEventListener('result', event => {

        let interim = '';
        let final = '';

        for (
            let i = event.resultIndex;
            i < event.results.length;
            i++
        ) {

            const result = event.results[i];

            if (result.isFinal) {
                if (processedFinalResultIndexes.has(i)) continue;

                processedFinalResultIndexes.add(i);
                final += result[0].transcript + ' ';
            } else {
                interim += result[0].transcript + ' ';
            }
        }

        if (interim.trim()) {

            if (commandInput) {

                commandInput.value = interim.trim();
                commandInput.placeholder = 'Listening…';
            }

            voiceStatusDiv.textContent =
                `Hearing: "${interim.trim()}"`;
        }

        if (final.trim()) {

            const transcript = final.trim();

            if (commandInput) {

                commandInput.value = transcript;
                commandInput.placeholder = originalCommandPlaceholder;
            }

            voiceStatusDiv.textContent =
                `You said: "${transcript}"`;

            handleCommand(transcript);

            if (commandInput) {
                commandInput.value = '';
            }
        }
    });

    recognizer.addEventListener('error', event => {

        listening = false;

        micBtn.classList.remove('listening');
        micBtn.setAttribute('aria-pressed', 'false');

        if (commandInput) {
            commandInput.placeholder = originalCommandPlaceholder;
        }

        const messages = {
            'not-allowed': 'Microphone access was denied. Allow microphone access in your browser settings, then try again.',
            'service-not-allowed': 'Speech recognition is blocked by the browser. Check your browser permissions and try Chrome or Edge.',
            'audio-capture': 'No microphone was found. Connect a microphone and try again.',
            network: 'Could not connect to the speech recognition service. Check your internet connection and try again.',
            'no-speech': 'No speech was detected. Try again and speak after listening starts.',
            'language-not-supported': `Speech recognition does not support ${recognizer.lang} in this browser.`,
            aborted: 'Speech recognition was stopped.'
        };
        voiceStatusDiv.textContent =
            messages[event.error] || `Speech recognition failed (${event.error}). You can type commands instead.`;
    });

    recognizer.addEventListener('end', () => {

        listening = false;

        micBtn.classList.remove('listening');
        micBtn.setAttribute('aria-pressed', 'false');

        if (commandInput) {
            commandInput.placeholder = originalCommandPlaceholder;
        }

        if (voiceStatusDiv.textContent === 'Listening…') {
            voiceStatusDiv.textContent = 'Listening ended without a transcript. Try again or type your command.';
        }
    });

    initializeDashboard();

})();
