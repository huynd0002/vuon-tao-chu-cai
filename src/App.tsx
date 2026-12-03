import React, { useEffect, useState } from 'react';
import { Monitor, Tablet, Sparkles } from 'lucide-react';
import {
  clearSavedStudentClaim,
  getOrCreateStudentSessionSecret,
  getSyncAdapter,
  loadSavedStudentClaim,
  saveStudentClaim,
} from './services/sync';
import { ConnectionState } from './services/sync/types';
import { HarvestAppleResult, RoomState, TeamId } from './types/game';
import { hashSessionSecret } from './core/gameEngine';
import { TeacherAuth } from './components/teacher/TeacherAuth';
import { TeacherLobby } from './components/teacher/TeacherLobby';
import { TeacherStage } from './components/teacher/TeacherStage';
import { StudentJoin } from './components/student/StudentJoin';
import { StudentStage } from './components/student/StudentStage';
import { MascotBadge } from './components/common/MascotBadge';
import { AppleSvg } from './components/common/AppleSvg';
import { preloadGameAssets } from './core/preloadAssets';

type AppRole = 'home' | 'teacher' | 'student';

const ACTIVE_TEACHER_ROOM_KEY = 'vuon_tao_active_teacher_room_v1';

export const App: React.FC = () => {
  const adapter = getSyncAdapter();

  // Đọc query params (?role=student&room=2468&simTeam=team_1)
  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const queryRole = searchParams?.get('role');
  const queryRoom = (searchParams?.get('room') || '').trim().toUpperCase();
  const simTeamParam = (searchParams?.get('simTeam') || '').trim() as TeamId | '';

  const [role, setRole] = useState<AppRole>(() => {
    if (queryRole === 'teacher') return 'teacher';
    if (queryRole === 'student' || queryRoom) return 'student';
    return 'home';
  });

  // Trạng thái của Giáo viên
  const [teacherSession, setTeacherSession] = useState<{
    teacherId: string;
    teacherName: string;
  } | null>(() => adapter.getSavedTeacherSession());

  // Trạng thái của Học sinh
  const [studentSecret] = useState<string>(() =>
    getOrCreateStudentSessionSecret(simTeamParam || undefined)
  );
  const [claimedTeamId, setClaimedTeamId] = useState<TeamId | null>(null);
  const [studentError, setStudentError] = useState<string | null>(null);

  // Trạng thái phòng chung
  const [room, setRoom] = useState<RoomState | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connected');

  // Tải trước & giải mã toàn bộ ảnh cây, giỏ, quả, hoa ngay khi mở trang để giảm độ trễ trên PC và iPad
  useEffect(() => {
    preloadGameAssets();
  }, []);

  // 1. Khôi phục hoặc tạo phòng khi ở vai trò Giáo viên đã đăng nhập
  useEffect(() => {
    if (role !== 'teacher' || !teacherSession || room) return;

    let cancelled = false;
    const initTeacherRoom = async () => {
      const savedCode =
        typeof window !== 'undefined'
          ? localStorage.getItem(ACTIVE_TEACHER_ROOM_KEY)
          : null;

      if (savedCode) {
        const existing = await adapter.getRoom(savedCode);
        if (!cancelled && existing) {
          setRoom(existing);
          return;
        }
      }

      const created = await adapter.createRoom(teacherSession.teacherId);
      if (!cancelled) {
        if (typeof window !== 'undefined') {
          localStorage.setItem(ACTIVE_TEACHER_ROOM_KEY, created.roomCode);
        }
        setRoom(created);
      }
    };

    initTeacherRoom();
    return () => {
      cancelled = true;
    };
  }, [role, teacherSession, room, adapter]);

  // 2. Tự động vào phòng & khôi phục đội cho Học sinh (từ QR/URL hoặc từ localStorage khi F5)
  useEffect(() => {
    if (role !== 'student' || room) return;

    const savedClaim = loadSavedStudentClaim(simTeamParam || undefined);
    const targetRoomCode = queryRoom || savedClaim?.roomCode || '';
    if (!targetRoomCode) return;

    let cancelled = false;
    const restoreStudentRoom = async () => {
      const found = await adapter.getRoom(targetRoomCode);
      if (cancelled) return;
      if (!found) {
        if (queryRoom) {
          setStudentError(`Không tìm thấy phòng ${targetRoomCode}. Bé hãy kiểm tra lại mã trên TV nhé!`);
        }
        return;
      }

      setRoom(found);

      // Nếu URL có simTeam hoặc đã có đội lưu trong localStorage -> tự động xin giữ/khôi phục đội
      const desiredTeam: TeamId | null =
        (simTeamParam as TeamId) || savedClaim?.teamId || null;

      if (desiredTeam) {
        const claimRes = await adapter.claimTeam(
          found.roomCode,
          desiredTeam,
          studentSecret
        );
        if (!cancelled && claimRes.ok) {
          setClaimedTeamId(desiredTeam);
          saveStudentClaim(
            { roomCode: found.roomCode, teamId: desiredTeam },
            simTeamParam || undefined
          );
          setRoom(claimRes.room);
        }
      }
    };

    restoreStudentRoom();
    return () => {
      cancelled = true;
    };
  }, [role, room, queryRoom, simTeamParam, studentSecret, adapter]);

  // 3. Đăng ký lắng nghe Realtime / WebSocket khi đã có phòng
  useEffect(() => {
    if (!room?.roomCode) return;
    const unsubscribe = adapter.subscribeRoom(
      room.roomCode,
      (updatedRoom) => {
        setRoom(updatedRoom);
      },
      (connState) => {
        setConnectionState(connState);
      }
    );
    return () => {
      unsubscribe();
    };
  }, [room?.roomCode, adapter]);

  // 4. Quy tắc 7 & Reset chọn lại đội: Nếu cô giải phóng đội hoặc bấm Reset, đưa máy học sinh về màn chọn lại đội
  useEffect(() => {
    if (role !== 'student' || !room || !claimedTeamId) return;
    const myHash = hashSessionSecret(studentSecret);
    const currentHolder = room.teams[claimedTeamId]?.claimedBySessionHash;
    if (currentHolder !== myHash) {
      setClaimedTeamId(null);
      clearSavedStudentClaim(simTeamParam || undefined);
      setStudentError(
        room.status === 'waiting'
          ? 'Cô giáo vừa Reset trò chơi! Bé hãy chọn lại đội của mình nhé!'
          : 'Cô giáo vừa giải phóng đội. Bé hãy chọn lại đội nhé!'
      );
    }
  }, [role, room, claimedTeamId, studentSecret, simTeamParam]);

  // 5. Quy tắc 8: Gửi heartbeat định kỳ 4 giây/lần khi ở vai trò Giáo viên
  useEffect(() => {
    if (role !== 'teacher' || !room?.roomCode) return;
    const timer = setInterval(() => {
      adapter.sendTeacherHeartbeat(room.roomCode).catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [role, room?.roomCode, adapter]);

  // --- Các hàm điều khiển của Giáo viên ---
  const handleCreateNewRoom = async () => {
    if (!teacherSession) return;
    const created = await adapter.createRoom(teacherSession.teacherId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_TEACHER_ROOM_KEY, created.roomCode);
    }
    setRoom(created);
  };

  const handleEnterStage = async () => {
    if (!room) return;
    const updated = await adapter.enterStage(room.roomCode);
    if (updated) setRoom(updated);
  };

  const handleStartCountdown = async () => {
    if (!room) return;
    const updated = await adapter.startCountdown(room.roomCode);
    if (updated) setRoom(updated);
  };

  const handlePause = async () => {
    if (!room) return;
    const updated = await adapter.pauseRoom(room.roomCode);
    if (updated) setRoom(updated);
  };

  const handleResume = async () => {
    if (!room) return;
    const updated = await adapter.resumeRoom(room.roomCode);
    if (updated) setRoom(updated);
  };

  const handleResetRound = async (
    startImmediately: boolean,
    resetTeamClaims = false
  ) => {
    if (!room) return;
    const updated = await adapter.resetRound(
      room.roomCode,
      startImmediately,
      resetTeamClaims
    );
    if (updated) {
      setRoom(updated);
      return;
    }
    // Dự phòng an toàn: nếu phòng không phản hồi trên server, khởi tạo phòng mới tinh
    if (teacherSession) {
      const created = await adapter.createRoom(teacherSession.teacherId);
      if (typeof window !== 'undefined') {
        localStorage.setItem(ACTIVE_TEACHER_ROOM_KEY, created.roomCode);
      }
      setRoom(created);
    }
  };

  const handleEndRoom = async () => {
    if (!room) return;
    const updated = await adapter.endRoom(room.roomCode);
    if (updated) setRoom(updated);
  };

  const handleReleaseTeam = async (teamId: TeamId) => {
    if (!room) return;
    const updated = await adapter.releaseTeam(room.roomCode, teamId);
    if (updated) setRoom(updated);
  };

  const handleToggleLetterStyle = async () => {
    if (!room) return;
    const nextStyle = room.options.letterStyle === 'serif-i' ? 'sans-i' : 'serif-i';
    const updated = await adapter.setRoomOptions(room.roomCode, {
      letterStyle: nextStyle,
    });
    if (updated) setRoom(updated);
  };

  const handleToggleReduceMotion = async () => {
    if (!room) return;
    const updated = await adapter.setRoomOptions(room.roomCode, {
      reduceMotion: !room.options.reduceMotion,
    });
    if (updated) setRoom(updated);
  };

  // --- Các hàm thao tác của Học sinh ---
  const handleStudentSubmitRoomCode = async (code: string) => {
    setStudentError(null);
    const found = await adapter.getRoom(code);
    if (!found) {
      setStudentError(`Không tìm thấy mã phòng ${code}. Bé hãy nhìn lại mã trên TV nhé!`);
      return;
    }
    setRoom(found);
  };

  const handleStudentSelectTeam = async (teamId: TeamId) => {
    if (!room) return;
    setStudentError(null);
    const res = await adapter.claimTeam(room.roomCode, teamId, studentSecret);
    if (!res.ok) {
      setStudentError(res.message || 'Đội này đã có bạn khác chọn rồi!');
      return;
    }
    setClaimedTeamId(teamId);
    saveStudentClaim(
      { roomCode: room.roomCode, teamId },
      simTeamParam || undefined
    );
    setRoom(res.room);
  };

  const handleStudentMarkReady = async () => {
    if (!room || !claimedTeamId) return;
    const res = await adapter.markTeamReady(
      room.roomCode,
      claimedTeamId,
      studentSecret,
      true
    );
    if (res.ok && res.room) {
      setRoom(res.room);
    }
  };

  const handleStudentHarvest = async (
    appleId: string,
    requestId: string
  ): Promise<HarvestAppleResult> => {
    if (!room || !claimedTeamId) {
      throw new Error('Room or team not ready');
    }
    const res = await adapter.harvestApple({
      roomCode: room.roomCode,
      requestId,
      roundId: room.roundId,
      teamId: claimedTeamId,
      sessionSecret: studentSecret,
      appleId,
    });
    if (res.room) {
      setRoom(res.room);
    }
    return res;
  };

  // ============================================================================
  // RENDER THEO VAI TRÒ
  // ============================================================================

  // 1. MÀN HÌNH CHỌN VAI TRÒ (MỘT ĐƯỜNG LINK DUY NHẤT)
  if (role === 'home') {
    return (
      <div className="min-h-screen flex flex-col justify-between p-4 md:p-8 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100 select-none">
        <header className="max-w-4xl w-full mx-auto text-center pt-2">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 border-2 border-amber-400 text-amber-900 font-black text-xs md:text-sm shadow-xs mb-3">
            <Sparkles className="w-4 h-4" />
            <span>TRÒ CHƠI GIÁO DỤC MẦM NON • LÀM QUEN CHỮ CÁI i, t, c</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-emerald-900 tracking-tight drop-shadow-xs">
            VƯỜN TÁO CHỮ CÁI
          </h1>
          <p className="text-slate-700 font-bold text-sm md:text-base mt-2">
            3 Đội cùng hái 30 quả táo chữ i • t • c vào rổ trên cùng một địa chỉ web
          </p>
        </header>

        {/* Minh họa 3 quả táo i, t, c và 3 đội hoa (Hoa Sen, Hoa Hồng, Hoa Cúc) */}
        <div className="max-w-4xl w-full mx-auto my-6">
          <div className="flex items-center justify-center gap-4 md:gap-8 mb-6">
            <div className="flex flex-col items-center">
              <AppleSvg letter="i" sizeClass="w-16 h-16 md:w-20 md:h-20" />
              <div className="mt-1 flex items-center gap-1.5 text-xs md:text-sm font-black text-pink-800 bg-white/95 px-3 py-0.5 rounded-full shadow-xs border border-pink-300">
                <MascotBadge mascot="lotus" size="sm" />
                <span>Hoa Sen • i</span>
              </div>
            </div>
            <div className="flex flex-col items-center">
              <AppleSvg letter="t" sizeClass="w-16 h-16 md:w-20 md:h-20" />
              <div className="mt-1 flex items-center gap-1.5 text-xs md:text-sm font-black text-rose-800 bg-white/95 px-3 py-0.5 rounded-full shadow-xs border border-rose-300">
                <MascotBadge mascot="rose" size="sm" />
                <span>Hoa Hồng • t</span>
              </div>
            </div>
            <div className="flex flex-col items-center">
              <AppleSvg letter="c" sizeClass="w-16 h-16 md:w-20 md:h-20" />
              <div className="mt-1 flex items-center gap-1.5 text-xs md:text-sm font-black text-amber-900 bg-white/95 px-3 py-0.5 rounded-full shadow-xs border border-amber-300">
                <MascotBadge mascot="daisy" size="sm" />
                <span>Hoa Cúc • c</span>
              </div>
            </div>
          </div>

          {/* 2 Nút chọn vai trò lớn: HỌC SINH (iPad) & GIÁO VIÊN (Laptop/TV) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Thẻ Học Sinh */}
            <button
              type="button"
              data-testid="role-student-btn"
              onClick={() => setRole('student')}
              className="group rounded-3xl p-7 bg-white hover:bg-amber-50/70 border-4 border-amber-400 shadow-2xl flex flex-col items-center text-center transition-all hover:scale-[1.02] active:scale-98 cursor-pointer"
            >
              <div className="w-20 h-20 rounded-3xl bg-amber-100 border-3 border-amber-400 flex items-center justify-center text-amber-700 mb-4 shadow-inner group-hover:scale-105 transition">
                <Tablet className="w-11 h-11" />
              </div>
              <h2 className="text-3xl font-black text-slate-800 mb-2">
                HỌC SINH (iPad)
              </h2>
              <p className="text-sm font-semibold text-slate-600 mb-5">
                Dành cho 3 máy tính bảng của 3 đội (Hoa Sen, Hoa Hồng, Hoa Cúc)
              </p>
              <span className="w-full min-h-[56px] rounded-2xl bg-amber-500 group-hover:bg-amber-600 text-white font-black text-xl flex items-center justify-center shadow-md">
                VÀO HÁI TÁO →
              </span>
            </button>

            {/* Thẻ Giáo Viên */}
            <button
              type="button"
              data-testid="role-teacher-btn"
              onClick={() => setRole('teacher')}
              className="group rounded-3xl p-7 bg-white hover:bg-emerald-50/70 border-4 border-emerald-500 shadow-2xl flex flex-col items-center text-center transition-all hover:scale-[1.02] active:scale-98 cursor-pointer"
            >
              <div className="w-20 h-20 rounded-3xl bg-emerald-100 border-3 border-emerald-400 flex items-center justify-center text-emerald-700 mb-4 shadow-inner group-hover:scale-105 transition">
                <Monitor className="w-11 h-11" />
              </div>
              <h2 className="text-3xl font-black text-slate-800 mb-2">
                GIÁO VIÊN (TV)
              </h2>
              <p className="text-sm font-semibold text-slate-600 mb-5">
                Dành cho Laptop của cô nối TV qua HDMI để tạo phòng và điều khiển lớp
              </p>
              <span className="w-full min-h-[56px] rounded-2xl bg-emerald-600 group-hover:bg-emerald-700 text-white font-black text-xl flex items-center justify-center shadow-md">
                TẠO LỚP CHƠI →
              </span>
            </button>
          </div>
        </div>

        <footer className="text-center text-xs font-bold text-slate-500">
          Chế độ đồng bộ hiện tại:{' '}
          <span className="text-emerald-800 uppercase">{adapter.mode}</span> • Không cần cài ứng dụng hay tạo tài khoản cho trẻ
        </footer>
      </div>
    );
  }

  // 2. LUỒNG GIÁO VIÊN
  if (role === 'teacher') {
    if (!teacherSession) {
      return (
        <TeacherAuth
          onSuccess={(session) => setTeacherSession(session)}
          onBack={() => setRole('home')}
        />
      );
    }

    if (!room) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-sky-100 font-black text-xl text-emerald-800">
          Đang khởi tạo vườn táo cho lớp học...
        </div>
      );
    }

    if (room.status === 'waiting') {
      return (
        <TeacherLobby
          room={room}
          onEnterStage={handleEnterStage}
          onReleaseTeam={handleReleaseTeam}
          onResetAllTeams={() => handleResetRound(false, true)}
          onCreateNewRoom={handleCreateNewRoom}
          onToggleLetterStyle={handleToggleLetterStyle}
          onLogout={async () => {
            await adapter.logoutTeacher();
            setTeacherSession(null);
            setRoom(null);
            setRole('home');
          }}
        />
      );
    }

    return (
      <TeacherStage
        room={room}
        connectionState={connectionState}
        onStartCountdown={handleStartCountdown}
        onPause={handlePause}
        onResume={handleResume}
        onResetRound={handleResetRound}
        onEndRoom={handleEndRoom}
        onReleaseTeam={handleReleaseTeam}
        onToggleLetterStyle={handleToggleLetterStyle}
        onToggleReduceMotion={handleToggleReduceMotion}
      />
    );
  }

  // 3. LUỒNG HỌC SINH (iPad)
  const isPlayingOrCountdown =
    room &&
    claimedTeamId &&
    (room.status === 'staging' ||
      room.status === 'playing' ||
      room.status === 'countdown' ||
      room.status === 'paused' ||
      room.status === 'paused_by_disconnect' ||
      room.status === 'finished');

  if (!isPlayingOrCountdown) {
    return (
      <StudentJoin
        initialRoomCode={queryRoom}
        room={room}
        claimedTeamId={claimedTeamId}
        sessionSecret={studentSecret}
        errorMessage={studentError}
        onSubmitRoomCode={handleStudentSubmitRoomCode}
        onSelectTeam={handleStudentSelectTeam}
        onMarkReady={handleStudentMarkReady}
        onChangeRoom={() => {
          setRoom(null);
          setClaimedTeamId(null);
          clearSavedStudentClaim(simTeamParam || undefined);
          setStudentError(null);
        }}
        onBackHome={() => {
          setRoom(null);
          setClaimedTeamId(null);
          setRole('home');
        }}
      />
    );
  }

  return (
    <StudentStage
      room={room!}
      teamId={claimedTeamId!}
      connectionState={connectionState}
      onHarvestApple={handleStudentHarvest}
    />
  );
};

export default App;
