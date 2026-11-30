# Vườn Táo Chữ Cái (I • T • L) — Hướng dẫn sử dụng 1 trang cho Cô Giáo

Trò chơi giáo dục mầm non giúp trẻ nhận biết ba chữ cái **I, T, L** qua thao tác kéo hoặc chạm táo bỏ vào giỏ, đồng bộ thời gian thực giữa **1 màn hình TV của cô** và **3 máy iPad của 3 đội**.

---

## 1. Phân công 3 Đội cố định & Luật chơi

- **Đội 1 — Đội Thỏ (Màu Hồng):** Tìm 10 quả táo mang chữ **`I`**
- **Đội 2 — Đội Gấu (Màu Xanh):** Tìm 10 quả táo mang chữ **`T`**
- **Đội 3 — Đội Mèo (Màu Vàng):** Tìm 10 quả táo mang chữ **`L`**
- **Vườn táo chung 30 quả** (10 quả `I`, 10 quả `T`, 10 quả `L`) trộn đều trên cả 3 cây.
- Khi trẻ kéo đúng chữ vào giỏ của đội mình: quả táo biến mất trên tất cả máy, trên TV phát hoạt cảnh táo bay vào giỏ của đội đó và cộng điểm từ `0/10` đến `10/10`.
- Khi kéo nhầm chữ hoặc thả ngoài giỏ: táo quay về vị trí cũ trên cây, **không trừ điểm**, có lời nhắc nhẹ để trẻ thử lại.
- Trẻ có thể thao tác bằng **2 cách**:
  1. **Kéo - thả:** Chạm giữ quả táo và kéo vào giỏ.
  2. **Chạm - chạm:** Chạm vào quả táo rồi chạm vào giỏ (hỗ trợ trẻ nhỏ còn khó kéo dài).

---

## 2. Cách chạy nhanh trong lớp học (Local LAN / Laptop nối TV qua HDMI)

1. Mở Terminal trong thư mục dự án và chạy:
   ```bash
   npm install
   npm run dev
   ```
2. Mở địa chỉ hiển thị trên Terminal (ví dụ `http://localhost:5173` trên laptop của cô, và địa chỉ `Network: http://192.168.x.x:5173` trên 3 iPad cùng mạng Wi-Fi).
3. **Trên Laptop của cô (nối TV qua HDMI):**
   - Chọn **GIÁO VIÊN (TV)** → Nhập mã PIN mặc định: **`1234`** → Bấm **Vào Tạo Lớp Chơi**.
   - Bấm **Thử tiếng TV** trước giờ học để kiểm tra loa TV.
   - Có thể chọn mẫu chữ `I` (**Có gạch đầu-chân** hoặc **Nét thẳng**) ngay trên thanh trên cùng cho khớp với mẫu chữ lớp đang học.
4. **Trên 3 iPad của học sinh:**
   - Mở cùng đường link (hoặc quét mã QR trên TV) → Chọn **HỌC SINH (iPad)** → Nhập **Mã phòng 4 số** đang chiếu trên TV.
   - Mỗi iPad chọn 1 đội (**Đội Thỏ**, **Đội Gấu**, **Đội Mèo**) → Chạm nút lớn **SẴN SÀNG!** (thao tác này đồng thời mở khóa âm thanh trên Safari iPad).
5. **Bắt đầu chơi:**
   - Cô kiểm tra cả 3 đội đã sẵn sàng trên TV → Bấm **BẮT ĐẦU (3, 2, 1)**.

---

## 3. Cấu hình chạy Online qua Supabase + Cloudflare Pages (Tùy chọn)

1. Tạo một project miễn phí trên [Supabase](https://supabase.com).
2. Mở **SQL Editor** trên Supabase, dán và chạy nội dung file [`supabase/migrations/001_init_vuon_tao.sql`](./supabase/migrations/001_init_vuon_tao.sql).
3. Sao chép file `.env.example` thành `.env` và điền khóa của project:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_TEACHER_PIN=1234
   ```
4. Build sản phẩm tĩnh (`npm run build`) và đưa thư mục `dist/` lên **Cloudflare Pages**.
