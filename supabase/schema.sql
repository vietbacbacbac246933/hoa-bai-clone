-- HÓA BÀI: chạy toàn bộ file này trong Supabase → SQL Editor. Chạy lại nhiều lần được.
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

create table if not exists public.products (
  id text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  name text not null check (length(name) between 1 and 120),
  grade text not null default '',
  description text not null default '',
  price integer check (price is null or price >= 0),
  image text not null default '' check (image = '' or image like 'https://%'),
  status text not null default '',
  active boolean not null default true,
  sort integer not null default 0
);

create table if not exists public.settings (id integer primary key check (id = 1), data jsonb not null default '{}');

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  code text unique,
  created_at timestamptz not null default now(),
  name text not null, phone text not null, email text not null default '', address text not null,
  contact_method text not null, payment_method text not null, note text not null default '',
  items jsonb not null, total bigint not null, has_unpriced boolean not null default false,
  status text not null default 'Mới' check (status in ('Mới','Đã xác nhận','Đang giao','Hoàn thành','Đã hủy'))
);
create index if not exists orders_phone_time on public.orders (phone, created_at);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.admins   enable row level security;
alter table public.products enable row level security;
alter table public.settings enable row level security;
alter table public.orders   enable row level security;

revoke all on public.admins, public.products, public.settings, public.orders from anon, authenticated;
grant select on public.products, public.settings to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert, update on public.settings to authenticated;
grant select, delete on public.orders to authenticated;
grant update (status) on public.orders to authenticated;

drop policy if exists products_read on public.products;
create policy products_read on public.products for select using (active or public.is_admin());
drop policy if exists products_admin on public.products;
create policy products_admin on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select using (true);
drop policy if exists settings_admin on public.settings;
create policy settings_admin on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists orders_admin on public.orders;
create policy orders_admin on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Khách đặt hàng CHỈ qua hàm này: kiểm tra dữ liệu và tự tính giá ở máy chủ.
create or replace function public.create_order(payload jsonb) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_name text := trim(coalesce(payload->>'name',''));
  v_phone text := regexp_replace(coalesce(payload->>'phone',''), '[ .]', '', 'g');
  v_email text := trim(coalesce(payload->>'email',''));
  v_address text := trim(coalesce(payload->>'address',''));
  v_contact text := coalesce(payload->>'contact_method','');
  v_pay text := coalesce(payload->>'payment','');
  v_note text := trim(coalesce(payload->>'note',''));
  v_items jsonb := '[]'; v_total bigint := 0; v_unpriced boolean := false;
  it jsonb; p public.products%rowtype; q integer; v_id bigint; v_code text; seen text[] := '{}';
begin
  if length(v_name) not between 2 and 100 then raise exception 'Họ tên chưa hợp lệ'; end if;
  if v_phone !~ '^\+?[0-9]{8,15}$' then raise exception 'Số điện thoại chưa hợp lệ'; end if;
  if length(v_email) > 120 then raise exception 'Email quá dài'; end if;
  if length(v_address) not between 5 and 300 then raise exception 'Địa chỉ chưa hợp lệ'; end if;
  if v_contact not in ('Điện thoại','Zalo','Facebook','Email') then raise exception 'Cách liên lạc chưa hợp lệ'; end if;
  if v_pay not in ('COD','Chuyển khoản') then raise exception 'Phương thức thanh toán chưa hợp lệ'; end if;
  if length(v_note) > 500 then raise exception 'Ghi chú quá dài'; end if;
  if jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items') not between 1 and 20 then
    raise exception 'Giỏ hàng chưa hợp lệ'; end if;
  -- Chống gửi dồn dập
  perform pg_advisory_xact_lock(hashtext('hb_create_order'));
  if (select count(*) from orders where phone = v_phone and created_at > now() - interval '10 minutes') >= 3
     or (select count(*) from orders where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Bạn đặt quá nhanh, vui lòng thử lại sau ít phút'; end if;
  for it in select * from jsonb_array_elements(payload->'items') loop
    if coalesce(it->>'qty','') !~ '^[0-9]{1,2}$' then raise exception 'Số lượng chưa hợp lệ'; end if;
    q := (it->>'qty')::int;
    if q < 1 then raise exception 'Số lượng chưa hợp lệ'; end if;
    select * into p from products where id = it->>'id' and active;
    if not found or p.id = any(seen) then raise exception 'Sản phẩm không còn bán, vui lòng tải lại trang'; end if;
    seen := seen || p.id;
    v_items := v_items || jsonb_build_object('id',p.id,'name',p.name,'price',p.price,'qty',q);
    v_total := v_total + coalesce(p.price,0)::bigint * q;
    v_unpriced := v_unpriced or p.price is null;
  end loop;
  insert into orders (name,phone,email,address,contact_method,payment_method,note,items,total,has_unpriced)
  values (v_name,v_phone,v_email,v_address,v_contact,v_pay,v_note,v_items,v_total,v_unpriced) returning id into v_id;
  v_code := 'HB' || to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYMMDD') || '-' || v_id;
  update orders set code = v_code where id = v_id;
  return v_code;
end $$;

revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Dữ liệu ban đầu (giá TẠM, sửa trong trang quản trị)
insert into public.products (id,name,grade,description,price,status,sort) values
  ('cap-nhan-biet','HÓA BÀI – Cấp độ Nhận biết – Chương 3: Hợp chất Nitrogen','Nhận biết','Bộ bài dành cho người chơi muốn làm quen và củng cố kiến thức Hóa học cơ bản.',20000,'',1),
  ('cap-hieu','HÓA BÀI – Cấp độ Hiểu – Chương 3: Hợp chất Nitrogen','Hiểu','Bộ bài giúp người chơi hiểu sâu hơn các kiến thức đã học thông qua những câu hỏi yêu cầu giải thích.',20000,'',2),
  ('cap-van-dung','HÓA BÀI – Cấp độ Vận dụng – Chương 3: Hợp chất Nitrogen','Vận dụng','Thử thách khả năng áp dụng kiến thức Hóa học vào việc giải quyết câu hỏi và tình huống cụ thể.',20000,'',3),
  ('cap-tong-hop','HÓA BÀI – Cấp độ Tổng hợp – Chương 3: Hợp chất Nitrogen','Tổng hợp','Cấp độ dành cho người chơi muốn thử thách bản thân với những câu hỏi kết hợp nhiều mức độ Hóa học.',20000,'',4),
  ('combo-4-bo','HÓA BÀI – Trọn bộ 4 cấp độ – Chương 3: Hợp chất Nitrogen','Trọn bộ','Trọn bộ 4 cấp độ: Nhận biết, Hiểu, Vận dụng và Tổng hợp.',80000,'',5)
on conflict (id) do nothing;
insert into public.settings (id,data) values (1,'{"phone": "", "facebook": "https://www.facebook.com/people/Play-Chem/61596592395686/", "instagram": "https://www.instagram.com/chemplay_hoabai/", "tiktok": "https://www.tiktok.com/@chemplayho.bi", "zalo": "", "email": "", "address": "", "bank": "", "notice": "Giá 20.000đ mỗi bộ. Trọn 4 bộ 80.000đ."}') on conflict (id) do nothing;
