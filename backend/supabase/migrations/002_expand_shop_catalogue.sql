create or replace function public.seed_shop_catalogue()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    insert into public.products (shop_id, product_name, price, unit, available_stock)
    values
        (new.shop_id, 'Tomatoes', 30, 'kg', 0),
        (new.shop_id, 'Rice', 50, 'kg', 0),
        (new.shop_id, 'Milk', 45, 'litre', 0),
        (new.shop_id, 'Sugar', 40, 'kg', 0),
        (new.shop_id, 'Maggi', 20, 'packet', 0),
        (new.shop_id, 'Soap', 15, 'piece', 0)
    on conflict do nothing;

    insert into public.products (shop_id, product_name, price, unit, available_stock)
    select new.shop_id, catalogue.product_name, 0, catalogue.unit, 0
    from (values
        ('Rice', 'kg'), ('Basmati Rice', 'kg'), ('Kolam Rice', 'kg'), ('Indrayani Rice', 'kg'),
        ('Wheat', 'kg'), ('Wheat Flour (Atta)', 'kg'), ('Maida', 'kg'), ('Besan', 'kg'),
        ('Rava (Sooji)', 'kg'), ('Poha', 'kg'), ('Sabudana', 'kg'), ('Dalia', 'kg'),
        ('Jowar', 'kg'), ('Bajra', 'kg'), ('Ragi', 'kg'), ('Toor Dal', 'kg'),
        ('Moong Dal', 'kg'), ('Masoor Dal', 'kg'), ('Chana Dal', 'kg'), ('Urad Dal', 'kg'),
        ('Kabuli Chana', 'kg'), ('Kala Chana', 'kg'), ('Green Moong', 'kg'), ('Rajma', 'kg'),
        ('White Vatana', 'kg'), ('Green Vatana', 'kg'),
        ('Sunflower Oil', 'litre'), ('Soybean Oil', 'litre'), ('Groundnut Oil', 'litre'),
        ('Mustard Oil', 'litre'), ('Rice Bran Oil', 'litre'), ('Coconut Oil', 'litre'),
        ('Palm Oil', 'litre'), ('Ghee', 'kg'), ('Butter', 'piece'), ('Vanaspati', 'kg'),
        ('Turmeric Powder', 'gram'), ('Red Chilli Powder', 'gram'), ('Coriander Powder', 'gram'),
        ('Cumin Seeds', 'gram'), ('Mustard Seeds', 'gram'), ('Black Pepper', 'gram'),
        ('Garam Masala', 'packet'), ('Goda Masala', 'packet'), ('Kitchen King Masala', 'packet'),
        ('Pav Bhaji Masala', 'packet'), ('Chole Masala', 'packet'), ('Biryani Masala', 'packet'),
        ('Chicken Masala', 'packet'), ('Hing', 'gram'), ('Cardamom', 'gram'), ('Cloves', 'gram'),
        ('Cinnamon', 'gram'), ('Bay Leaves', 'gram'), ('Fennel Seeds', 'gram'),
        ('Sesame Seeds', 'gram'), ('Ajwain', 'gram'), ('Kasuri Methi', 'gram'),
        ('Dry Mango Powder (Amchur)', 'gram'), ('Salt', 'kg'), ('Black Salt', 'gram'),
        ('Milk', 'litre'), ('Curd', 'kg'), ('Buttermilk', 'litre'), ('Paneer', 'kg'),
        ('Cheese', 'packet'), ('Fresh Cream', 'bottle'), ('Milk Powder', 'packet'),
        ('Condensed Milk', 'bottle'), ('Flavoured Milk', 'bottle'),
        ('Jaggery', 'kg'), ('Brown Sugar', 'kg'), ('Mishri', 'kg'), ('Honey', 'bottle'),
        ('Glucose Powder', 'packet'),
        ('Parle-G', 'packet'), ('Good Day', 'packet'), ('Marie Gold', 'packet'),
        ('Hide & Seek', 'packet'), ('Bourbon', 'packet'), ('Oreo', 'packet'),
        ('KrackJack', 'packet'), ('Monaco', 'packet'), ('50-50', 'packet'),
        ('Tiger Biscuits', 'packet'), ('Cream Biscuits', 'packet'), ('Rusk', 'packet'),
        ('Toast', 'packet'), ('Potato Chips', 'packet'), ('Kurkure', 'packet'),
        ('Lay''s', 'packet'), ('Bingo', 'packet'), ('Haldiram Bhujia', 'packet'),
        ('Mixture', 'packet'), ('Chivda', 'packet'), ('Chakli', 'packet'),
        ('Shankarpali', 'packet'), ('Khakhra', 'packet'),
        ('Tata Tea', 'box'), ('Red Label Tea', 'box'), ('Wagh Bakri Tea', 'box'),
        ('Society Tea', 'box'), ('Green Tea', 'box'), ('Nescafe Coffee', 'box'),
        ('Bru Coffee', 'box'), ('Bournvita', 'box'), ('Horlicks', 'box'), ('Boost', 'box'),
        ('Complan', 'box'), ('Rooh Afza', 'bottle'), ('Glucon-D', 'packet'),
        ('Drinking Water Bottle', 'bottle'), ('Soft Drinks', 'bottle'), ('Sprite', 'bottle'),
        ('Thums Up', 'bottle'), ('Coca-Cola', 'bottle'), ('Fanta', 'bottle'), ('Limca', 'bottle'),
        ('Maaza', 'bottle'), ('Real Juice', 'bottle'),
        ('Bathing Soap', 'piece'), ('Lux Soap', 'piece'), ('Dove Soap', 'piece'),
        ('Lifebuoy Soap', 'piece'), ('Pears Soap', 'piece'), ('Medimix Soap', 'piece'),
        ('Shampoo', 'bottle'), ('Clinic Plus', 'bottle'), ('Head & Shoulders', 'bottle'),
        ('Sunsilk', 'bottle'), ('Conditioner', 'bottle'), ('Hair Oil', 'bottle'),
        ('Parachute Coconut Oil', 'bottle'), ('Toothpaste', 'piece'), ('Colgate', 'piece'),
        ('Closeup', 'piece'), ('Toothbrush', 'piece'), ('Face Wash', 'piece'),
        ('Moisturizer', 'bottle'), ('Talcum Powder', 'piece'), ('Deodorant', 'bottle'),
        ('Perfume', 'bottle'), ('Shaving Cream', 'piece'), ('Razor', 'piece'),
        ('Hair Colour', 'packet'),
        ('Detergent Powder', 'packet'), ('Surf Excel', 'packet'), ('Tide', 'packet'),
        ('Wheel', 'packet'), ('Rin', 'packet'), ('Detergent Bar', 'piece'),
        ('Vim Bar', 'piece'), ('Vim Liquid', 'bottle'), ('Harpic', 'bottle'),
        ('Lizol', 'bottle'), ('Phenyl', 'bottle'), ('Floor Cleaner', 'bottle'),
        ('Toilet Cleaner', 'bottle'), ('Dishwash Liquid', 'bottle'), ('Scrub Pad', 'piece'),
        ('Colin', 'bottle'), ('Garbage Bags', 'packet'), ('Room Freshener', 'bottle'),
        ('Mosquito Repellent', 'bottle'), ('Naphthalene Balls', 'packet'),
        ('Aluminium Foil', 'box'), ('Cling Film', 'box'), ('Paper Plates', 'packet'),
        ('Paper Cups', 'packet'), ('Disposable Glasses', 'packet'), ('Tissue Paper', 'packet'),
        ('Matchbox', 'box'), ('Candles', 'box'), ('Batteries', 'piece'), ('LED Bulbs', 'piece'),
        ('Plastic Spoons', 'packet'), ('Agarbatti', 'box'), ('Camphor', 'packet'),
        ('Cotton', 'packet'), ('Safety Pins', 'packet'), ('Rubber Bands', 'packet'),
        ('Bread', 'piece'), ('Brown Bread', 'piece'), ('Pav', 'piece'), ('Bun', 'piece'),
        ('Cake', 'piece'), ('Khari', 'packet'), ('Cream Roll', 'piece'),
        ('Noodles', 'packet'), ('Pasta', 'packet'), ('Vermicelli (Shevaya)', 'packet'),
        ('Tomato Ketchup', 'bottle'), ('Green Chilli Sauce', 'bottle'), ('Soy Sauce', 'bottle'),
        ('Mayonnaise', 'bottle'), ('Peanut Butter', 'bottle'), ('Jam', 'bottle'),
        ('Pickle', 'bottle'), ('Papad', 'packet'), ('Instant Soup', 'packet'),
        ('Almonds', 'kg'), ('Cashews', 'kg'), ('Raisins', 'kg'), ('Pistachios', 'kg'),
        ('Walnuts', 'kg'), ('Dates', 'kg'), ('Peanuts', 'kg'), ('Dry Figs', 'kg'),
        ('Makhana', 'kg'),
        ('Baby Diapers', 'packet'), ('Baby Wipes', 'packet'), ('Baby Soap', 'piece'),
        ('Baby Shampoo', 'bottle'), ('Baby Powder', 'piece'), ('Baby Lotion', 'bottle'),
        ('Baby Oil', 'bottle'), ('Baby Food', 'packet'), ('Feeding Bottle', 'piece'),
        ('Pen', 'piece'), ('Pencil', 'piece'), ('Eraser', 'piece'), ('Sharpener', 'piece'),
        ('Notebook', 'piece'), ('Drawing Book', 'piece'), ('Scale', 'piece'),
        ('Crayons', 'box'), ('Sketch Pens', 'box'), ('Glue', 'piece'), ('Tape', 'piece'),
        ('Scissors', 'piece'),
        ('Dhoop Sticks', 'box'), ('Cotton Wicks', 'packet'), ('Diya', 'piece'),
        ('Pooja Oil', 'bottle'), ('Kumkum', 'packet'), ('Haldi', 'packet'),
        ('Chandan', 'packet'), ('Coconut', 'piece'), ('Pooja Thali', 'piece')
    ) as catalogue(product_name, unit)
    where catalogue.product_name <> 'Bathing Soap'
       or not exists (
           select 1
           from public.products as existing
           where existing.shop_id = new.shop_id
             and lower(existing.product_name) = 'soap'
       )
    on conflict do nothing;

    return new;
end;
$$;

insert into public.products (shop_id, product_name, price, unit, available_stock)
select shops.shop_id, catalogue.product_name, 0, catalogue.unit, 0
from public.shops as shops
cross join (values
    ('Rice', 'kg'), ('Basmati Rice', 'kg'), ('Kolam Rice', 'kg'), ('Indrayani Rice', 'kg'),
    ('Wheat', 'kg'), ('Wheat Flour (Atta)', 'kg'), ('Maida', 'kg'), ('Besan', 'kg'),
    ('Rava (Sooji)', 'kg'), ('Poha', 'kg'), ('Sabudana', 'kg'), ('Dalia', 'kg'),
    ('Jowar', 'kg'), ('Bajra', 'kg'), ('Ragi', 'kg'), ('Toor Dal', 'kg'),
    ('Moong Dal', 'kg'), ('Masoor Dal', 'kg'), ('Chana Dal', 'kg'), ('Urad Dal', 'kg'),
    ('Kabuli Chana', 'kg'), ('Kala Chana', 'kg'), ('Green Moong', 'kg'), ('Rajma', 'kg'),
    ('White Vatana', 'kg'), ('Green Vatana', 'kg'),
    ('Sunflower Oil', 'litre'), ('Soybean Oil', 'litre'), ('Groundnut Oil', 'litre'),
    ('Mustard Oil', 'litre'), ('Rice Bran Oil', 'litre'), ('Coconut Oil', 'litre'),
    ('Palm Oil', 'litre'), ('Ghee', 'kg'), ('Butter', 'piece'), ('Vanaspati', 'kg'),
    ('Turmeric Powder', 'gram'), ('Red Chilli Powder', 'gram'), ('Coriander Powder', 'gram'),
    ('Cumin Seeds', 'gram'), ('Mustard Seeds', 'gram'), ('Black Pepper', 'gram'),
    ('Garam Masala', 'packet'), ('Goda Masala', 'packet'), ('Kitchen King Masala', 'packet'),
    ('Pav Bhaji Masala', 'packet'), ('Chole Masala', 'packet'), ('Biryani Masala', 'packet'),
    ('Chicken Masala', 'packet'), ('Hing', 'gram'), ('Cardamom', 'gram'), ('Cloves', 'gram'),
    ('Cinnamon', 'gram'), ('Bay Leaves', 'gram'), ('Fennel Seeds', 'gram'),
    ('Sesame Seeds', 'gram'), ('Ajwain', 'gram'), ('Kasuri Methi', 'gram'),
    ('Dry Mango Powder (Amchur)', 'gram'), ('Salt', 'kg'), ('Black Salt', 'gram'),
    ('Milk', 'litre'), ('Curd', 'kg'), ('Buttermilk', 'litre'), ('Paneer', 'kg'),
    ('Cheese', 'packet'), ('Fresh Cream', 'bottle'), ('Milk Powder', 'packet'),
    ('Condensed Milk', 'bottle'), ('Flavoured Milk', 'bottle'),
    ('Jaggery', 'kg'), ('Brown Sugar', 'kg'), ('Mishri', 'kg'), ('Honey', 'bottle'),
    ('Glucose Powder', 'packet'),
    ('Parle-G', 'packet'), ('Good Day', 'packet'), ('Marie Gold', 'packet'),
    ('Hide & Seek', 'packet'), ('Bourbon', 'packet'), ('Oreo', 'packet'),
    ('KrackJack', 'packet'), ('Monaco', 'packet'), ('50-50', 'packet'),
    ('Tiger Biscuits', 'packet'), ('Cream Biscuits', 'packet'), ('Rusk', 'packet'),
    ('Toast', 'packet'), ('Potato Chips', 'packet'), ('Kurkure', 'packet'),
    ('Lay''s', 'packet'), ('Bingo', 'packet'), ('Haldiram Bhujia', 'packet'),
    ('Mixture', 'packet'), ('Chivda', 'packet'), ('Chakli', 'packet'),
    ('Shankarpali', 'packet'), ('Khakhra', 'packet'),
    ('Tata Tea', 'box'), ('Red Label Tea', 'box'), ('Wagh Bakri Tea', 'box'),
    ('Society Tea', 'box'), ('Green Tea', 'box'), ('Nescafe Coffee', 'box'),
    ('Bru Coffee', 'box'), ('Bournvita', 'box'), ('Horlicks', 'box'), ('Boost', 'box'),
    ('Complan', 'box'), ('Rooh Afza', 'bottle'), ('Glucon-D', 'packet'),
    ('Drinking Water Bottle', 'bottle'), ('Soft Drinks', 'bottle'), ('Sprite', 'bottle'),
    ('Thums Up', 'bottle'), ('Coca-Cola', 'bottle'), ('Fanta', 'bottle'), ('Limca', 'bottle'),
    ('Maaza', 'bottle'), ('Real Juice', 'bottle'),
    ('Bathing Soap', 'piece'), ('Lux Soap', 'piece'), ('Dove Soap', 'piece'),
    ('Lifebuoy Soap', 'piece'), ('Pears Soap', 'piece'), ('Medimix Soap', 'piece'),
    ('Shampoo', 'bottle'), ('Clinic Plus', 'bottle'), ('Head & Shoulders', 'bottle'),
    ('Sunsilk', 'bottle'), ('Conditioner', 'bottle'), ('Hair Oil', 'bottle'),
    ('Parachute Coconut Oil', 'bottle'), ('Toothpaste', 'piece'), ('Colgate', 'piece'),
    ('Closeup', 'piece'), ('Toothbrush', 'piece'), ('Face Wash', 'piece'),
    ('Moisturizer', 'bottle'), ('Talcum Powder', 'piece'), ('Deodorant', 'bottle'),
    ('Perfume', 'bottle'), ('Shaving Cream', 'piece'), ('Razor', 'piece'),
    ('Hair Colour', 'packet'),
    ('Detergent Powder', 'packet'), ('Surf Excel', 'packet'), ('Tide', 'packet'),
    ('Wheel', 'packet'), ('Rin', 'packet'), ('Detergent Bar', 'piece'),
    ('Vim Bar', 'piece'), ('Vim Liquid', 'bottle'), ('Harpic', 'bottle'),
    ('Lizol', 'bottle'), ('Phenyl', 'bottle'), ('Floor Cleaner', 'bottle'),
    ('Toilet Cleaner', 'bottle'), ('Dishwash Liquid', 'bottle'), ('Scrub Pad', 'piece'),
    ('Colin', 'bottle'), ('Garbage Bags', 'packet'), ('Room Freshener', 'bottle'),
    ('Mosquito Repellent', 'bottle'), ('Naphthalene Balls', 'packet'),
    ('Aluminium Foil', 'box'), ('Cling Film', 'box'), ('Paper Plates', 'packet'),
    ('Paper Cups', 'packet'), ('Disposable Glasses', 'packet'), ('Tissue Paper', 'packet'),
    ('Matchbox', 'box'), ('Candles', 'box'), ('Batteries', 'piece'), ('LED Bulbs', 'piece'),
    ('Plastic Spoons', 'packet'), ('Agarbatti', 'box'), ('Camphor', 'packet'),
    ('Cotton', 'packet'), ('Safety Pins', 'packet'), ('Rubber Bands', 'packet'),
    ('Bread', 'piece'), ('Brown Bread', 'piece'), ('Pav', 'piece'), ('Bun', 'piece'),
    ('Cake', 'piece'), ('Khari', 'packet'), ('Cream Roll', 'piece'),
    ('Noodles', 'packet'), ('Pasta', 'packet'), ('Vermicelli (Shevaya)', 'packet'),
    ('Tomato Ketchup', 'bottle'), ('Green Chilli Sauce', 'bottle'), ('Soy Sauce', 'bottle'),
    ('Mayonnaise', 'bottle'), ('Peanut Butter', 'bottle'), ('Jam', 'bottle'),
    ('Pickle', 'bottle'), ('Papad', 'packet'), ('Instant Soup', 'packet'),
    ('Almonds', 'kg'), ('Cashews', 'kg'), ('Raisins', 'kg'), ('Pistachios', 'kg'),
    ('Walnuts', 'kg'), ('Dates', 'kg'), ('Peanuts', 'kg'), ('Dry Figs', 'kg'),
    ('Makhana', 'kg'),
    ('Baby Diapers', 'packet'), ('Baby Wipes', 'packet'), ('Baby Soap', 'piece'),
    ('Baby Shampoo', 'bottle'), ('Baby Powder', 'piece'), ('Baby Lotion', 'bottle'),
    ('Baby Oil', 'bottle'), ('Baby Food', 'packet'), ('Feeding Bottle', 'piece'),
    ('Pen', 'piece'), ('Pencil', 'piece'), ('Eraser', 'piece'), ('Sharpener', 'piece'),
    ('Notebook', 'piece'), ('Drawing Book', 'piece'), ('Scale', 'piece'),
    ('Crayons', 'box'), ('Sketch Pens', 'box'), ('Glue', 'piece'), ('Tape', 'piece'),
    ('Scissors', 'piece'),
    ('Dhoop Sticks', 'box'), ('Cotton Wicks', 'packet'), ('Diya', 'piece'),
    ('Pooja Oil', 'bottle'), ('Kumkum', 'packet'), ('Haldi', 'packet'),
    ('Chandan', 'packet'), ('Coconut', 'piece'), ('Pooja Thali', 'piece')
) as catalogue(product_name, unit)
where catalogue.product_name <> 'Bathing Soap'
   or not exists (
       select 1
       from public.products as existing
       where existing.shop_id = shops.shop_id
         and lower(existing.product_name) = 'soap'
   )
on conflict do nothing;
