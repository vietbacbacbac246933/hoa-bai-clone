# Hướng dẫn sử dụng website HÓA BÀI

## A. Cài đặt lần đầu (khoảng 15 phút)

### 1. Tạo cơ sở dữ liệu Supabase
1. Vào https://supabase.com, đăng ký và bấm **New project**. Chọn khu vực Singapore. Đặt mật khẩu cơ sở dữ liệu mạnh và tự lưu giữ.
2. Mở **SQL Editor → New query**, dán toàn bộ file `supabase/schema.sql`, bấm **Run**.
3. Mở **Authentication → Sign In / Providers**, **tắt "Allow new users to sign up"**.

### 2. Tạo tài khoản quản trị
1. **Authentication → Users → Add user → Create new user**: nhập email, mật khẩu (từ 10 ký tự), chọn **Auto Confirm User**.
2. Mở file `supabase/them-quan-tri.sql`, thay `EMAIL-QUAN-TRI@example.com` bằng email vừa tạo, dán vào SQL Editor và **Run**.

### 3. Kết nối website
1. Trong Supabase mở **Project Settings → API** (hoặc nút **Connect**). Chép **Project URL** và khóa **anon / publishable**.
2. Dán vào `assets/config.js`. **Không bao giờ dán khóa `service_role` / `secret`.**
3. Đưa web lên lại:
```bash
npx vercel deploy --prod
```

### 4. Kiểm tra sau khi kết nối
- Đặt một đơn thử ở trang Giỏ hàng, thấy mã đơn dạng `HB…`.
- Vào `/admin`, đăng nhập, thấy đơn vừa đặt, đổi trạng thái, rồi xóa đơn thử.

## B. Quản lý hằng ngày (trang `/admin`)

| Việc | Cách làm |
|---|---|
| Xem đơn | Tab **Đơn hàng**, bấm *Tải lại* để thấy đơn mới (web chưa tự báo đơn mới) |
| Đổi trạng thái | Chọn trong ô trạng thái của đơn |
| Xuất danh sách | *Xuất file CSV*, mở bằng Excel hoặc Google Sheet |
| Sửa giá, mô tả, ảnh | Tab **Sản phẩm**, sửa và bấm *Lưu* |
| Thêm sản phẩm | *+ Thêm sản phẩm*; "Mã" chỉ gồm chữ thường, số, gạch ngang |
| Ẩn sản phẩm | Bỏ chọn *Đang hiển thị* |
| Số điện thoại, Zalo, Facebook, Instagram, TikTok, chuyển khoản | Tab **Thông tin cửa hàng** |
| Đổi mật khẩu | Tab **Mật khẩu** |

Ảnh sản phẩm: tải ảnh lên nơi có liên kết `https://` trực tiếp (ví dụ Supabase **Storage**, bucket công khai) rồi dán liên kết.

Nội dung trang Giới thiệu và Trang chủ nằm trong `gioi-thieu.html`, `index.html`; sửa file rồi đưa web lên lại.

## C. An toàn dữ liệu
- Khách chỉ gửi được đơn, không đọc được đơn của ai. Giá được tính ở máy chủ.
- Chỉ tài khoản có trong bảng `admins` mới xem và sửa được dữ liệu.
- Mật khẩu quản trị không chia sẻ; bật xác thực hai lớp cho tài khoản Supabase, GitHub, Vercel.
- Đơn hàng chứa thông tin cá nhân: xóa đơn không còn cần, bảo quản file CSV cẩn thận.
- Có giới hạn đặt đơn (3 đơn/10 phút cho một số điện thoại, 20 đơn/phút toàn web). Đây là lớp chống spam cơ bản, chưa có CAPTCHA.
- Gói miễn phí Supabase có thể tạm dừng dự án khi lâu không dùng và không tự sao lưu đầy đủ; hãy xuất CSV định kỳ và xem điều khoản gói hiện tại.

## D. Việc cần hoàn tất trước khi bán thật
- [x] Giá: 20.000đ/bộ, trọn 4 bộ 80.000đ (sửa trong trang quản trị)
- [ ] Điền thông tin liên hệ và chuyển khoản
- [ ] Bổ sung thông tin cô Trần Thị Thanh Vy
- [ ] Bổ sung chính sách giao hàng, đổi trả, quyền riêng tư
- [ ] Xem quy định về đăng ký/thông báo website bán hàng đang áp dụng

## E. Mã nguồn
Repo GitHub (riêng tư): https://github.com/sogoten6689/hoa-bai — HTML, CSS, JavaScript thuần, không cần bước build.
```
*.html            các trang khách xem
admin/            trang quản trị
assets/           giao diện, mã, logo
supabase/         cấu trúc cơ sở dữ liệu và phân quyền
vercel.json       cấu hình bảo mật
```
Chạy thử trên máy: `python3 serve.py` rồi mở http://localhost:8765
