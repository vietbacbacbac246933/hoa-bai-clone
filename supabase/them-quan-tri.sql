-- Chạy SAU khi đã tạo người dùng trong Authentication → Users. Thay email cho đúng.
insert into public.admins (user_id)
select id from auth.users where email = 'EMAIL-QUAN-TRI@example.com'
on conflict do nothing;
