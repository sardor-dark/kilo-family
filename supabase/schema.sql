-- =====================================================================
-- Kilo Family: ma'lumotlar bazasi sxemasi (Supabase / PostgreSQL)
-- Supabase -> SQL Editor -> New query -> hammasini tashlab "Run" ni bosing.
-- Qayta ishga tushirsangiz ham xavfsiz: mavjud ma'lumotlar o'chmaydi.
-- =====================================================================

-- ---------- Jadvallar ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  provider text not null default 'email',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null,
  section text not null check (section in ('kids', 'adults')),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id bigint generated always as identity primary key,
  category_id bigint not null references public.categories(id),
  name text not null,
  description text not null default '',
  pricing_type text not null default 'weight' check (pricing_type in ('weight', 'fixed')),
  price_per_kg integer not null default 0 check (price_per_kg >= 0),
  price integer not null default 0 check (price >= 0),
  discount_percent integer not null default 0 check (discount_percent between 0 and 95),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  url text not null,
  position integer not null default 0
);

create table if not exists public.product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  size text not null,
  color text not null default '',
  weight_grams integer not null default 0 check (weight_grams >= 0),
  stock integer not null default 0 check (stock >= 0)
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete cascade,
  primary key (user_id, product_id)
);

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default '',
  rating integer not null default 5 check (rating between 1 and 5),
  text text not null check (char_length(text) between 3 and 1000),
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create table if not exists public.branches (
  id bigint generated always as identity primary key,
  name text not null,
  address text not null,
  phone text not null default '',
  working_hours text not null default '09:00 - 21:00',
  map_url text not null default ''
);

create table if not exists public.banners (
  id bigint generated always as identity primary key,
  title text not null,
  subtitle text not null default '',
  image_url text,
  link text not null default '',
  bg_color text not null default '#ff6b3d',
  position integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  phone text not null,
  address text not null,
  status text not null default 'new' check (status in ('new', 'confirmed', 'delivering', 'done', 'canceled')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  variant_id bigint references public.product_variants(id) on delete set null,
  product_name text not null,
  size text not null default '',
  color text not null default '',
  price integer not null,
  weight_grams integer not null default 0,
  quantity integer not null check (quantity > 0)
);

-- ---------- Yordamchi funksiyalar ----------
-- Narxni 100 so'mgacha yaxlitlash
create or replace function public.round100(n numeric) returns integer
language sql immutable as $$ select ((trunc(n)::int + 50) / 100) * 100 $$;

-- Narx formulasi: og'irlik (kg) x 1 kg narxi, chegirma bilan (saytdagi hisob bilan bir xil)
create or replace function public.variant_price(p_type text, p_price integer, p_ppk integer, p_disc integer, p_weight integer)
returns integer language plpgsql immutable as $$
declare base integer; price integer;
begin
  if p_type = 'weight' then
    base := public.round100(p_weight::numeric * p_ppk / 1000);
    price := base * (100 - p_disc) / 100;
    return public.round100(price);
  end if;
  return p_price * (100 - p_disc) / 100;
end $$;

-- Hozirgi foydalanuvchi admin ekanini tekshiradi
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- ---------- Ro'yxatdan o'tganda profil yaratish ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, provider)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.email,
    coalesce(new.raw_app_meta_data->>'provider', 'email')
  ) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Avval ro'yxatdan o'tgan bo'lsa ham profili bo'lsin
insert into public.profiles (id, full_name, email, provider)
select u.id,
       coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', ''),
       u.email,
       coalesce(u.raw_app_meta_data->>'provider', 'email')
from auth.users u
on conflict (id) do nothing;

-- ---------- Buyurtma berish (server tomonida, xavfsiz) ----------
create or replace function public.place_order(p_name text, p_phone text, p_address text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  it jsonb; v record; qty integer; unit integer; total integer := 0; new_id bigint;
begin
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Ismingizni kiriting'; end if;
  if char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 9 then raise exception 'Telefon raqam noto''g''ri'; end if;
  if char_length(trim(coalesce(p_address, ''))) < 5 then raise exception 'Manzilni kiriting'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Savat bo''sh';
  end if;

  insert into orders (user_id, full_name, phone, address)
  values (auth.uid(), trim(p_name), trim(p_phone), trim(p_address))
  returning id into new_id;

  for it in select * from jsonb_array_elements(p_items) loop
    qty := (it->>'qty')::integer;
    if qty is null or qty < 1 then raise exception 'Miqdor noto''g''ri'; end if;

    select pv.id, pv.size, pv.color, pv.weight_grams, pv.stock,
           p.name as pname, p.pricing_type, p.price, p.price_per_kg, p.discount_percent, p.is_active
      into v
      from product_variants pv join products p on p.id = pv.product_id
     where pv.id = (it->>'variant_id')::bigint
       for update of pv;

    if not found or not v.is_active then raise exception 'Mahsulot topilmadi yoki sotuvda emas'; end if;
    if v.stock < qty then
      raise exception '% (%): omborda faqat % dona qolgan', v.pname, v.size, v.stock;
    end if;

    unit := public.variant_price(v.pricing_type, v.price, v.price_per_kg, v.discount_percent, v.weight_grams);
    update product_variants set stock = stock - qty where id = v.id;
    insert into order_items (order_id, variant_id, product_name, size, color, price, weight_grams, quantity)
    values (new_id, v.id, v.pname, v.size, v.color, unit, v.weight_grams, qty);
    total := total + unit * qty;
  end loop;

  return jsonb_build_object('id', new_id, 'total', total);
end $$;

-- ---------- Admin amallari ----------
create or replace function public.set_order_status(p_order bigint, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare old_status text;
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q'; end if;
  if p_status not in ('new', 'confirmed', 'delivering', 'done', 'canceled') then raise exception 'Noto''g''ri holat'; end if;
  select status into old_status from orders where id = p_order for update;
  if old_status is null then raise exception 'Buyurtma topilmadi'; end if;
  if old_status = 'canceled' then raise exception 'Bekor qilingan buyurtmani o''zgartirib bo''lmaydi'; end if;
  if p_status = 'canceled' then
    -- bekor qilinsa, mahsulotlar omborga qaytadi
    update product_variants pv set stock = pv.stock + s.q
      from (select variant_id, sum(quantity) as q from order_items
             where order_id = p_order and variant_id is not null group by variant_id) s
     where s.variant_id = pv.id;
  end if;
  update orders set status = p_status where id = p_order;
end $$;

create or replace function public.set_admin(p_user uuid, p_value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q'; end if;
  update profiles set is_admin = p_value where id = p_user;
end $$;

create or replace function public.set_review_visibility(p_review bigint, p_visible boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Ruxsat yo''q'; end if;
  update reviews set is_visible = p_visible where id = p_review;
end $$;

-- ---------- Xavfsizlik qoidalari (RLS) ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews enable row level security;
alter table public.branches enable row level security;
alter table public.banners enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- eski qoidalarni tozalash (qayta ishga tushirish uchun)
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy "profiles read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles update own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "categories read" on public.categories for select using (true);
create policy "categories admin" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "products read" on public.products for select using (is_active or public.is_admin());
create policy "products admin" on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy "images read" on public.product_images for select using (true);
create policy "images admin" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

create policy "variants read" on public.product_variants for select using (true);
create policy "variants admin" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

create policy "favorites own" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "reviews read" on public.reviews for select using (is_visible or user_id = auth.uid() or public.is_admin());
create policy "reviews insert" on public.reviews for insert with check (user_id = auth.uid());
create policy "reviews update own" on public.reviews for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reviews delete" on public.reviews for delete using (user_id = auth.uid() or public.is_admin());

create policy "branches read" on public.branches for select using (true);
create policy "branches admin" on public.branches for all using (public.is_admin()) with check (public.is_admin());

create policy "banners read" on public.banners for select using (is_active or public.is_admin());
create policy "banners admin" on public.banners for all using (public.is_admin()) with check (public.is_admin());

create policy "orders read" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "order items read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);

-- ---------- Ruxsatlar (qaysi rol nimani qila oladi) ----------
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;

grant select on public.categories, public.products, public.product_images, public.product_variants,
                public.reviews, public.branches, public.banners to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images,
                public.product_variants, public.branches, public.banners to authenticated;  -- RLS: faqat admin
grant select, insert, delete on public.favorites to authenticated;
grant insert, delete on public.reviews to authenticated;
grant update (rating, text, author_name) on public.reviews to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;                    -- is_admin ni o'zgartirib bo'lmaydi
grant select on public.orders, public.order_items to authenticated;              -- yozish faqat funksiyalar orqali

grant execute on function public.place_order(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.set_order_status(bigint, text) to authenticated;
grant execute on function public.set_admin(uuid, boolean) to authenticated;
grant execute on function public.set_review_visibility(bigint, boolean) to authenticated;

-- ---------- Rasmlar uchun xotira (Storage) ----------
insert into storage.buckets (id, name, public) values ('shop-images', 'shop-images', true)
on conflict (id) do update set public = true;

drop policy if exists "shop images read" on storage.objects;
drop policy if exists "shop images admin insert" on storage.objects;
drop policy if exists "shop images admin update" on storage.objects;
drop policy if exists "shop images admin delete" on storage.objects;
create policy "shop images read" on storage.objects for select using (bucket_id = 'shop-images');
create policy "shop images admin insert" on storage.objects for insert with check (bucket_id = 'shop-images' and public.is_admin());
create policy "shop images admin update" on storage.objects for update using (bucket_id = 'shop-images' and public.is_admin());
create policy "shop images admin delete" on storage.objects for delete using (bucket_id = 'shop-images' and public.is_admin());
