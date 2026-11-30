# Vườn táo chữ cái Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hoàn chỉnh web game mầm non "Vườn táo chữ cái" (I, T, L) cho màn hình Giáo viên/TV và 3 iPad học sinh theo đúng tài liệu kế hoạch và đặc tả kỹ thuật.

**Architecture:** Ứng dụng React 18 + TypeScript + Vite + Tailwind CSS với Core Game Engine thuần hàm (`src/core/gameEngine.ts`), lớp đồng bộ Dual-Adapter (Local WebSocket/HTTP Server tích hợp ngay trên Vite + BroadcastChannel fallback + Supabase Postgres RPC & Realtime), âm thanh tổng hợp Web Audio API + giọng đọc tiếng Việt, và đồ họa 2D SVG nhẹ dưới 2 MB.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind CSS, Vitest, WebSocket (`ws`), `@supabase/supabase-js`, `qrcode`.

**Spec:** `docs/superpowers/specs/2026-11-30-vuon-tao-chu-cai-design.md`

## Global Constraints

- Có đúng 3 đội: Đội 1 (Đội Thỏ) tìm chữ `I`, Đội 2 (Đội Gấu) tìm chữ `T`, Đội 3 (Đội Mèo) tìm chữ `L`.
- Tổng cộng 30 quả táo: 10 quả `I`, 10 quả `T`, 10 quả `L`, trộn đều lên 3 cây (mỗi cây 10 quả và mỗi cây đều có đủ cả 3 chữ `I`, `T`, `L`).
- Vùng chạm quả táo tối thiểu 64 × 64 CSS px, nút chính tối thiểu cao 56 px.
- Tuân thủ 9 quy tắc đồng bộ bắt buộc: không chọn trùng đội, không cộng điểm 2 lần (idempotent theo `requestId`), không nhận lệnh từ `roundId` cũ, tạm dừng thực sự, xử lý mất mạng học sinh, tải lại trang khôi phục đội qua `sessionSecret`, giải phóng đội bởi cô, tạm dừng khi cô mất kết nối quá 12 giây, TV không phát hoạt cảnh tồn đọng hàng loạt.

## Review Focus

- Hai máy tính bảng gửi lệnh `claimTeam` cho cùng một đội tại cùng thời điểm: chỉ máy đầu tiên thành công, máy thứ hai nhận lỗi `TEAM_ALREADY_CLAIMED`, nhưng nếu chính máy đầu tiên tải lại trang (cùng `sessionSecret`) thì được khôi phục đội.
- Học sinh kéo hoặc chạm nhanh gửi lặp 2 yêu cầu `harvestApple` có cùng `requestId` hoặc cùng `appleId`: điểm đội chỉ tăng đúng 1 lần và không bao giờ vượt quá `10/10`.
- Lệnh thu hoạch từ lượt chơi trước (`roundId` cũ) gửi đến sau khi cô bấm "Chơi lại": bị từ chối với mã `STALE_ROUND`.
- Học sinh kéo nhầm chữ (ví dụ Đội Thỏ tìm `I` nhưng kéo quả `T` hoặc `L`): máy chủ trả về `WRONG_LETTER`, điểm giữ nguyên, quả táo vẫn còn trên cây để đội đúng thu hoạch.
- Cô mất kết nối quá ngưỡng 12 giây khi phòng đang `playing`: `checkTeacherHeartbeat` chuyển phòng sang `paused_by_disconnect` và chặn mọi lệnh thu hoạch mới cho tới khi cô kết nối lại và tiếp tục.

---

### Task 1: Khởi tạo dự án Vite + TypeScript + Tailwind + Vitest

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/index.css`

- [x] **Step 1: Tạo cấu hình dự án và cài đặt dependencies**
- [x] **Step 2: Xác minh lệnh `npm test` và `npm run build` hoạt động**

### Task 2: Core Game Engine & Kiểm thử 9 Quy tắc (TDD)

**Files:**
- Create: `src/types/game.ts`
- Create: `src/core/constants.ts`
- Create: `src/core/gameEngine.ts`
- Test: `src/__tests__/gameEngine.test.ts`

- [ ] **Step 1: Viết bộ unit test kiểm tra toàn bộ 9 quy tắc đồng bộ và 30 quả táo trong `src/__tests__/gameEngine.test.ts`**
- [ ] **Step 2: Chạy `npx vitest run` để xác nhận test FAIL (RED)**
- [ ] **Step 3: Viết `src/types/game.ts`, `src/core/constants.ts`, và `src/core/gameEngine.ts`**
- [ ] **Step 4: Chạy `npx vitest run` để xác nhận toàn bộ test PASS (GREEN)**

### Task 3: Lớp đồng bộ Dual-Adapter (Local WebSocket/HTTP + BroadcastChannel + Supabase SQL)

**Files:**
- Create: `src/services/sync/types.ts`
- Create: `server/localRoomServer.ts`
- Create: `src/services/sync/localAdapter.ts`
- Create: `src/services/sync/supabaseAdapter.ts`
- Create: `src/services/sync/index.ts`
- Create: `supabase/migrations/001_init_vuon_tao.sql`
- Test: `src/__tests__/localAdapter.test.ts`

- [ ] **Step 1: Viết test kiểm thử luồng tạo phòng, giữ đội, thu hoạch qua Adapter**
- [ ] **Step 2: Triển khai Vite middleware + WebSocket server (`server/localRoomServer.ts`), `localAdapter.ts`, `supabaseAdapter.ts` và file SQL migration Supabase**
- [ ] **Step 3: Chạy `npx vitest run` để xác nhận PASS**

### Task 4: Hệ thống Âm thanh Web Audio & Đồ họa 2D SVG (Cây, Táo chữ I/T/L, Giỏ, Linh vật)

**Files:**
- Create: `src/services/audio.ts`
- Create: `src/components/common/AppleSvg.tsx`
- Create: `src/components/common/TreeSvg.tsx`
- Create: `src/components/common/BasketSvg.tsx`
- Create: `src/components/common/MascotBadge.tsx`
- Create: `src/components/common/ConfirmModal.tsx`

- [ ] **Step 1: Xây dựng `src/services/audio.ts` hỗ trợ Web Audio synthesizer + giọng đọc tiếng Việt, tách chế độ TV và iPad**
- [ ] **Step 2: Xây dựng bộ component SVG 2D (Táo chữ I/T/L chống nhầm lẫn, Cây 10 vị trí không chồng lấp, Giỏ linh vật Thỏ/Gấu/Mèo)**

### Task 5: Giao diện Giáo viên/TV (16:9) & Giao diện Học sinh/iPad (Kéo-thả + Chạm-chạm)

**Files:**
- Create: `src/components/teacher/TeacherAuth.tsx`
- Create: `src/components/teacher/TeacherLobby.tsx`
- Create: `src/components/teacher/TeacherStage.tsx`
- Create: `src/components/student/StudentJoin.tsx`
- Create: `src/components/student/StudentStage.tsx`
- Create: `src/App.tsx`
- Create: `src/main.tsx`

- [ ] **Step 1: Xây dựng màn hình Giáo viên (Đăng nhập PIN/Supabase, Phòng chờ mã QR + 3 thẻ đội, Màn hình TV 16:9 với hoạt cảnh táo bay vào giỏ)**
- [ ] **Step 2: Xây dựng màn hình Học sinh trên iPad (Nhập mã 4 số, chọn đội, nút Sẵn sàng mở âm thanh, màn hình hái táo hỗ trợ kéo-thả 1 ngón và chạm-chạm)**
- [ ] **Step 3: Kết nối `App.tsx`, kiểm thử build production và xác minh trực tiếp trên trình duyệt**
