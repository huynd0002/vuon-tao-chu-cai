-- =============================================================================
-- VƯỜN TÁO CHỮ CÁI (I, T, L) — SUPABASE POSTGRES & REALTIME MIGRATION
-- Lưu trạng thái chính thức của phòng chơi và xử lý giao dịch nguyên tử (RPC)
-- =============================================================================

create table if not exists public.vuon_tao_rooms (
  room_code text primary key,
  teacher_owner_id text not null,
  status text not null default 'waiting',
  round_id text not null,
  state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bật Row Level Security
alter table public.vuon_tao_rooms enable row level security;

-- Cho phép mọi máy trong phòng đọc snapshot phòng chơi theo room_code
create policy "Allow public read room state"
  on public.vuon_tao_rooms
  for select
  using (true);

-- Cho phép tạo và cập nhật phòng qua client/RPC
create policy "Allow insert and update room state"
  on public.vuon_tao_rooms
  for all
  using (true)
  with check (true);

-- Bật Supabase Realtime cho bảng vuon_tao_rooms
alter publication supabase_realtime add table public.vuon_tao_rooms;
