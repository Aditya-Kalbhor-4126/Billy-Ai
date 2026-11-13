create extension if not exists pgcrypto;

create table public.profiles (
    user_id uuid primary key references auth.users (id) on delete cascade,
    full_name text not null default '',
    email text not null default '',
    created_at timestamptz not null default now()
);

create table public.shops (
    shop_id uuid primary key default gen_random_uuid(),
    owner_user_id uuid not null references public.profiles (user_id) on delete cascade,
    shop_name text not null check (length(btrim(shop_name)) > 0),
    address text not null default '',
    phone_number text not null default '',
    created_at timestamptz not null default now()
);

create table public.customers (
    customer_id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references public.shops (shop_id) on delete cascade,
    customer_name text not null check (length(btrim(customer_name)) > 0),
    phone_number text,
    created_at timestamptz not null default now()
);

create unique index customers_shop_name_phone_unique
    on public.customers (shop_id, lower(customer_name), coalesce(phone_number, ''));

create table public.products (
    product_id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references public.shops (shop_id) on delete cascade,
    product_name text not null check (length(btrim(product_name)) > 0),
    price numeric(12, 2) not null check (price >= 0),
    unit text not null check (length(btrim(unit)) > 0),
    available_stock numeric(12, 3) not null default 0 check (available_stock >= 0),
    low_stock_threshold numeric(12, 3) not null default 0 check (low_stock_threshold >= 0),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create unique index products_shop_name_unique
    on public.products (shop_id, lower(product_name));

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
        (new.shop_id, 'Soap', 15, 'piece', 0);

    return new;
end;
$$;

create trigger seed_default_products_for_shop
    after insert on public.shops
    for each row execute function public.seed_shop_catalogue();

create table public.bills (
    bill_id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references public.shops (shop_id) on delete cascade,
    customer_id uuid references public.customers (customer_id) on delete set null,
    invoice_number text not null,
    subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
    gst_percentage numeric(5, 2) not null default 5 check (gst_percentage between 0 and 100),
    gst_amount numeric(12, 2) not null default 0 check (gst_amount >= 0),
    grand_total numeric(12, 2) not null default 0 check (grand_total >= 0),
    payment_status text not null default 'pending'
        check (payment_status in ('pending', 'paid', 'overdue')),
    idempotency_key uuid not null,
    bill_date timestamptz not null default now(),
    unique (shop_id, invoice_number),
    unique (shop_id, idempotency_key)
);

create table public.bill_items (
    item_id uuid primary key default gen_random_uuid(),
    bill_id uuid not null references public.bills (bill_id) on delete cascade,
    product_id uuid references public.products (product_id) on delete set null,
    product_name_snapshot text not null,
    quantity numeric(12, 3) not null check (quantity > 0),
    unit text not null check (length(btrim(unit)) > 0),
    unit_price_snapshot numeric(12, 2) not null check (unit_price_snapshot >= 0),
    total_amount numeric(12, 2) not null check (total_amount >= 0)
);

create table public.shop_invoice_counters (
    shop_id uuid primary key references public.shops (shop_id) on delete cascade,
    last_value bigint not null default 0 check (last_value >= 0)
);

create index shops_owner_user_id_idx on public.shops (owner_user_id);
create index customers_shop_id_idx on public.customers (shop_id);
create index products_shop_id_idx on public.products (shop_id);
create index bills_shop_date_idx on public.bills (shop_id, bill_date desc);
create index bills_customer_id_idx on public.bills (customer_id);
create index bill_items_bill_id_idx on public.bill_items (bill_id);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    insert into public.profiles (user_id, full_name, email)
    values (
        new.id,
        coalesce(new.raw_user_meta_data ->> 'full_name', ''),
        coalesce(new.email, '')
    )
    on conflict (user_id) do update
    set full_name = excluded.full_name,
        email = excluded.email;

    return new;
end;
$$;

create trigger on_auth_user_created
    after insert or update of email, raw_user_meta_data on auth.users
    for each row execute function public.handle_new_auth_user();

create or replace function public.is_shop_owner(target_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
    select exists (
        select 1
        from public.shops
        where shop_id = target_shop_id
          and owner_user_id = (select auth.uid())
    );
$$;

create or replace function public.is_bill_owner(target_bill_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
    select exists (
        select 1
        from public.bills
        where bill_id = target_bill_id
          and public.is_shop_owner(shop_id)
    );
$$;

revoke all on function public.is_shop_owner(uuid) from public;
revoke all on function public.is_bill_owner(uuid) from public;
grant execute on function public.is_shop_owner(uuid) to authenticated;
grant execute on function public.is_bill_owner(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.bills enable row level security;
alter table public.bill_items enable row level security;
alter table public.shop_invoice_counters enable row level security;

create policy profiles_select_self on public.profiles
    for select to authenticated using (user_id = (select auth.uid()));

create policy shops_owner_access on public.shops
    for all to authenticated
    using (owner_user_id = (select auth.uid()))
    with check (owner_user_id = (select auth.uid()));

create policy customers_shop_owner_access on public.customers
    for all to authenticated
    using (public.is_shop_owner(shop_id))
    with check (public.is_shop_owner(shop_id));

create policy products_shop_owner_access on public.products
    for all to authenticated
    using (public.is_shop_owner(shop_id))
    with check (public.is_shop_owner(shop_id));

create policy bills_shop_owner_select on public.bills
    for select to authenticated using (public.is_shop_owner(shop_id));

create policy bill_items_owner_select on public.bill_items
    for select to authenticated using (public.is_bill_owner(bill_id));

revoke all on public.shop_invoice_counters from anon, authenticated;

grant select on public.profiles, public.shops, public.customers, public.products,
    public.bills, public.bill_items to authenticated;
grant insert, update, delete on public.shops, public.customers, public.products
    to authenticated;

create or replace function public.create_bill(
    p_shop_id uuid,
    p_customer_id uuid,
    p_items jsonb,
    p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    current_user_id uuid := (select auth.uid());
    existing_bill public.bills%rowtype;
    new_bill public.bills%rowtype;
    item jsonb;
    selected_product public.products%rowtype;
    item_quantity numeric;
    item_total numeric(12, 2);
    calculated_subtotal numeric(12, 2) := 0;
    calculated_gst numeric(12, 2);
    invoice_sequence bigint;
    invoice_code text;
begin
    if current_user_id is null then
        raise exception 'Authentication required' using errcode = '28000';
    end if;

    if not public.is_shop_owner(p_shop_id) then
        raise exception 'Shop not found or access denied' using errcode = '42501';
    end if;

    if p_idempotency_key is null then
        raise exception 'Idempotency key is required' using errcode = '22023';
    end if;

    perform pg_advisory_xact_lock(
        hashtextextended(p_shop_id::text || ':' || p_idempotency_key::text, 0)
    );

    select * into existing_bill
    from public.bills
    where shop_id = p_shop_id
      and idempotency_key = p_idempotency_key;

    if found then
        return (
            select jsonb_build_object(
                'bill', to_jsonb(existing_bill),
                'items', coalesce(jsonb_agg(to_jsonb(bi)) filter (where bi.item_id is not null), '[]'::jsonb),
                'replayed', true
            )
            from public.bill_items bi
            where bi.bill_id = existing_bill.bill_id
        );
    end if;

    if p_items is null or jsonb_typeof(p_items) is distinct from 'array' then
        raise exception 'At least one bill item is required' using errcode = '22023';
    end if;
    if jsonb_array_length(p_items) = 0 then
        raise exception 'At least one bill item is required' using errcode = '22023';
    end if;
    if jsonb_array_length(p_items) > 500 then
        raise exception 'A bill cannot contain more than 500 items' using errcode = '22023';
    end if;

    if p_customer_id is not null and not exists (
        select 1 from public.customers
        where customer_id = p_customer_id and shop_id = p_shop_id
    ) then
        raise exception 'Customer does not belong to this shop' using errcode = '23503';
    end if;

    insert into public.shop_invoice_counters (shop_id, last_value)
    values (p_shop_id, 1)
    on conflict (shop_id) do update
    set last_value = public.shop_invoice_counters.last_value + 1
    returning last_value into invoice_sequence;

    invoice_code := 'INV-' || upper(left(replace(p_shop_id::text, '-', ''), 8))
        || '-' || lpad(invoice_sequence::text, 6, '0');

    insert into public.bills (
        shop_id, customer_id, invoice_number, idempotency_key
    ) values (
        p_shop_id, p_customer_id, invoice_code, p_idempotency_key
    ) returning * into new_bill;

    for item in select value from jsonb_array_elements(p_items)
    loop
        if coalesce(item ->> 'product_id', '') = '' then
            raise exception 'Product ID is required for every item' using errcode = '22023';
        end if;

        begin
            item_quantity := (item ->> 'quantity')::numeric;
        exception when invalid_text_representation or numeric_value_out_of_range then
            raise exception 'Invalid item quantity' using errcode = '22023';
        end;

        if item_quantity is null or item_quantity <= 0
            or item_quantity > 999999999.999
            or item_quantity <> round(item_quantity, 3) then
            raise exception 'Item quantity must be greater than zero' using errcode = '22023';
        end if;

        select * into selected_product
        from public.products
        where product_id = (item ->> 'product_id')::uuid
          and shop_id = p_shop_id
        for update;

        if not found then
            raise exception 'Product not found or access denied' using errcode = '23503';
        end if;

        if selected_product.available_stock < item_quantity then
            raise exception 'Insufficient stock for %', selected_product.product_name using errcode = '23514';
        end if;

        update public.products
        set available_stock = available_stock - item_quantity,
            updated_at = now()
        where product_id = selected_product.product_id;

        item_total := round(item_quantity * selected_product.price, 2);
        calculated_subtotal := calculated_subtotal + item_total;

        insert into public.bill_items (
            bill_id, product_id, product_name_snapshot, quantity,
            unit, unit_price_snapshot, total_amount
        ) values (
            new_bill.bill_id, selected_product.product_id,
            selected_product.product_name, item_quantity,
            selected_product.unit, selected_product.price, item_total
        );
    end loop;

    calculated_gst := round(calculated_subtotal * 5 / 100, 2);

    update public.bills
    set subtotal = calculated_subtotal,
        gst_amount = calculated_gst,
        grand_total = calculated_subtotal + calculated_gst
    where bill_id = new_bill.bill_id
    returning * into new_bill;

    return (
        select jsonb_build_object(
            'bill', to_jsonb(new_bill),
            'items', coalesce(jsonb_agg(to_jsonb(bi)) filter (where bi.item_id is not null), '[]'::jsonb),
            'replayed', false
        )
        from public.bill_items bi
        where bi.bill_id = new_bill.bill_id
    );
end;
$$;

revoke all on function public.create_bill(uuid, uuid, jsonb, uuid) from public;
grant execute on function public.create_bill(uuid, uuid, jsonb, uuid) to authenticated;