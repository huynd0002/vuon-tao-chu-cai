# Đặc tả thiết kế kỹ thuật: Vườn táo chữ cái (I, T, L)

Ngày lập: 2026-11-30
Trạng thái: Đã duyệt thiết kế
Tài liệu nguồn: `ke-hoach-game-vuon-tao-chu-cai.md` (Phiên bản 1.1)

---

## 1. Mục tiêu & Phạm vi

Xây dựng ứng dụng web trò chơi giáo dục mầm non **"Vườn táo chữ cái"** giúp trẻ nhận biết ba chữ cái **I, T, L** thông qua thao tác hái táo vào giỏ, đáp ứng đầy đủ 14 mục trong tài liệu kế hoạch:

- **1 đường link duy nhất** cho cả Giáo viên (Laptop nối TV 16:9 qua HDMI) và Học sinh (3 iPad cho 3 đội).
- **3 đội cố định**:
  - Đội 1 (**Đội Thỏ**): Tìm chữ **`I`** (10 quả)
  - Đội 2 (**Đội Gấu**): Tìm chữ **`T`** (10 quả)
  - Đội 3 (**Đội Mèo**): Tìm chữ **`L`** (10 quả)
- **Vườn táo chung 30 quả** (10 quả `I`, 10 quả `T`, 10 quả `L`) phân bổ trên 3 cây (mỗi cây 10 quả ở các vị trí cố định không chồng lấp vùng chạm >= 64×64px, mỗi cây đều trộn lẫn cả 3 chữ I, T, L).
- **Chế độ đồng bộ kép (Dual-Adapter)**:
  1. **Local Server (WebSocket + HTTP API tích hợp trên Vite) & BroadcastChannel Fallback**: Chạy ngay lập tức trên mạng LAN lớp học hoặc nhiều tab trên cùng máy mà không cần cấu hình đám mây.
  2. **Supabase Adapter (Postgres RPC + Realtime + Auth)**: Sẵn sàng chạy online khi khai báo `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`, đi kèm file migration SQL đầy đủ.

---

## 2. Kiến trúc hệ thống

```text
src/
├── types/
│   └── game.ts                  # Toàn bộ kiểu dữ liệu Room, Team, Apple, HarvestEvent, Settings
├── core/
│   ├── constants.ts             # Cấu hình 3 đội (Thỏ/Gấu/Mèo), tọa độ 10 slot táo trên mỗi cây
│   └── gameEngine.ts            # Pure functions xử lý luật chơi, trộn táo, kiểm tra điều kiện nguyên tử
├── services/
│   ├── audio.ts                 # Web Audio API synthesizer + Виệt TTS / âm hiệu ứng, tách chế độ TV và iPad
│   └── sync/
│       ├── types.ts             # Giao diện GameSyncAdapter
│       ├── localAdapter.ts      # Kết nối WebSocket/HTTP tới Vite local server + fallback BroadcastChannel
│       ├── supabaseAdapter.ts   # Kết nối Supabase Auth, Postgres RPC và Realtime channel
│       └── index.ts             # Tự động chọn adapter và quản lý phiên cục bộ (localStorage)
├── components/
│   ├── common/
│   │   ├── AppleSvg.tsx         # Quả táo SVG với chữ I/T/L chuẩn mầm non (hỗ trợ kiểu chữ I có chân/không chân)
│   │   ├── TreeSvg.tsx          # Cây táo 2D bo tròn mềm mại với 10 vị trí treo táo
│   │   ├── BasketSvg.tsx        # Giỏ táo gắn linh vật đội (Thỏ, Gấu, Mèo) và bộ đếm X/10
│   │   ├── MascotBadge.tsx      # Huy hiệu SVG linh vật Thỏ, Gấu, Mèo
│   │   └── ConfirmModal.tsx     # Hộp thoại xác nhận khi Chơi lại / Kết thúc / Giải phóng đội
│   ├── teacher/
│   │   ├── TeacherAuth.tsx      # Đăng nhập giáo viên (Mã PIN local hoặc Supabase Email/Password)
│   │   ├── TeacherLobby.tsx     # Phòng chờ: Mã phòng 4 số, QR Code, 3 thẻ đội, Thử tiếng, Bắt đầu
│   │   └── TeacherStage.tsx     # Màn hình TV 16:9: 3 cây, 3 giỏ, táo bay, pháo giấy, thanh điều khiển
│   └── student/
│       ├── StudentJoin.tsx      # Nhập mã phòng 4 số bằng bàn phím số lớn, chọn đội, nút Sẵn sàng
│       └── StudentStage.tsx     # Màn hình iPad: 3 cây, 1 giỏ đội mình, kéo-thả單ngón & chạm-chạm
└── __tests__/
    └── gameEngine.test.ts       # Kiểm thử toàn bộ 9 quy tắc đồng bộ và 13 tiêu chí nghiệm thu
```

---

## 3. Mô hình dữ liệu & Giao thức đồng bộ

### 3.1. Cấu trúc dữ liệu chính (`src/types/game.ts`)

- **`LetterTarget`**: `'I' | 'T' | 'L'`
- **`TeamId`**: `'team_1' | 'team_2' | 'team_3'`
- **`RoomStatus`**: `'waiting' | 'countdown' | 'playing' | 'paused' | 'paused_by_disconnect' | 'finished'`
- **`LetterStyle`**: `'serif-i' | 'sans-i'` (cho phép giáo viên chọn chữ `I` có gạch ngang đầu-cuối để phân biệt tuyệt đối với `l` và `1`, hoặc nét thẳng đơn giản theo mẫu chữ lớp học).
- **`Apple`**:
  - `id`: string (`apple_1` .. `apple_30`)
  - `letter`: `LetterTarget`
  - `treeIndex`: `0 | 1 | 2`
  - `slotIndex`: `number` (`0`..`9`)
  - `harvestedBy`: `TeamId | null`
  - `harvestedAt`: `number | null`
  - `harvestSequence`: `number | null`
- **`TeamState`**:
  - `id`: `TeamId`
  - `name`: `'Đội Thỏ' | 'Đội Gấu' | 'Đội Mèo'`
  - `mascot`: `'rabbit' | 'bear' | 'cat'`
  - `targetLetter`: `LetterTarget`
  - `color`: string
  - `claimedBySessionHash`: `string | null`
  - `deviceLabel`: `string | null`
  - `connected`: `boolean`
  - `ready`: `boolean`
  - `score`: `number` (`0`..`10`)
  - `completed`: `boolean`
  - `lastActiveAt`: `number | null`
- **`HarvestEvent`**:
  - `sequence`: `number` (tăng tuần tự `1, 2, 3...` trong phòng)
  - `requestId`: `string`
  - `roundId`: `string`
  - `appleId`: `string`
  - `teamId`: `TeamId`
  - `letter`: `LetterTarget`
  - `treeIndex`: `0 | 1 | 2`
  - `slotIndex`: `number`
  - `timestamp`: `number`

### 3.2. Thực thi 9 Quy tắc bắt buộc trong `gameEngine.ts`

1. **Không chọn trùng đội (`claimTeam`)**:
   - Mỗi thiết bị sinh một `sessionSecret` lưu trong `localStorage` và gửi kèm khi `claimTeam`.
   - Nếu `team.claimedBySessionHash` đang trống → Cấp quyền giữ đội cho thiết bị.
   - Nếu `team.claimedBySessionHash === hash(sessionSecret)` → Cho phép khôi phục phiên (quy tắc 6: tải lại trang nhận lại đúng đội).
   - Nếu `team.claimedBySessionHash` đã thuộc về thiết bị khác → Trả về lỗi `TEAM_ALREADY_CLAIMED`, buộc thiết bị chọn đội khác.
2. **Không cộng điểm hai lần (`harvestApple`)**:
   - Kiểm tra `room.processedRequests[requestId]`. Nếu đã xử lý trước đó, trả về chính kết quả đã lưu (Idempotent).
   - Kiểm tra `apple.harvestedBy === null`, `team.score < 10`, `apple.letter === team.targetLetter`.
3. **Không nhận lệnh cũ**:
   - Mỗi lần tạo phòng hoặc bấm **Chơi lại**, `room.roundId` được sinh mới. Mọi lệnh `harvestApple` có `roundId !== room.roundId` đều bị từ chối với mã `STALE_ROUND`.
4. **Tạm dừng thực sự**:
   - Khi `room.status` là `'paused'`, `'paused_by_disconnect'`, `'waiting'`, `'countdown'`, hoặc `'finished'`, máy chủ từ chối mọi lệnh `harvestApple` với mã `ROOM_NOT_PLAYING`.
5. **Mất mạng học sinh**:
   - Khi WebSocket mất kết nối, màn hình học sinh hiện băng thông báo **"Đang kết nối lại..."** và khóa thao tác kéo mới. Khi kết nối lại, lấy snapshot trạng thái phòng mới nhất từ máy chủ.
6. **Tải lại trang & Khôi phục phiên**:
   - Lưu `{ roomCode, teamId, sessionSecret }` ở `localStorage`. Khi F5, tự động gửi `claimTeam` với `sessionSecret` để lấy lại đội và đồng bộ ngay vào màn hình đang diễn ra.
7. **Giải phóng đội do cô điều khiển (`releaseTeam`)**:
   - Xóa `claimedBySessionHash`, đặt `ready = false`, `connected = false` (giữ nguyên điểm số đã đạt được trong lượt hiện tại để thiết bị mới vào tiếp tục chơi). Thiết bị cũ bị từ chối mọi lệnh tiếp theo.
8. **Cô mất kết nối (`checkTeacherHeartbeat`)**:
   - Máy cô gửi heartbeat mỗi 4 giây. Nếu quá 12 giây không có tín hiệu khi đang `'playing'`, trạng thái phòng tự chuyển sang `'paused_by_disconnect'`. Khi cô kết nối lại, cô bấm **"Tiếp tục"** để mở lại `'playing'`.
9. **TV không phát hoạt cảnh tồn đọng hàng loạt**:
   - Khi TV kết nối hoặc tải lại, TV lưu `lastPlayedSequence = room.lastEventSequence`. Chỉ các `HarvestEvent` mới có `sequence > lastPlayedSequence` mới kích hoạt hoạt cảnh quả táo bay từ cây xuống giỏ.

---

## 4. Thiết kế Tương tác, Âm thanh & Hiệu năng

- **Vùng chạm táo trên iPad**: Tối thiểu `64 × 64 CSS px`, tách biệt rõ ràng tại 10 tọa độ cố định trên tán cây.
- **Đơn ngón (Single-pointer lock)**: Lưu `activePointerId`. Mọi sự kiện `pointerdown` từ ngón tay thứ hai khi đang kéo đều bị bỏ qua.
- **Kéo-thả + Chạm-chạm**:
  - Kéo táo vào vùng mở rộng quanh giỏ → Giỏ sáng viền → Thả tay để thu hoạch.
  - Hoặc chạm 1 lần vào quả táo (táo sáng viền và nảy nhẹ) → Chạm vào giỏ để thu hoạch.
- **Thu hoạch sai chữ**: Táo trở về vị trí trên cây, không trừ điểm, phát âm nhắc nhẹ và làm sáng khung chữ mục tiêu ở tiêu đề đội để gợi ý cho trẻ.
- **Âm thanh Web Audio**:
  - Trên TV/Laptop: Phát đầy đủ hiệu ứng âm thanh và giọng nhắc/nhạc mừng (nhạc nền mặc định tắt, có nút bật riêng).
  - Trên iPad: Mặc định chỉ phát tiếng "bật/ting" cực nhẹ (hoặc tắt tiếng theo nút trên màn hình) để không gây ồn lớp học.
