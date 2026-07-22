import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { roomService } from '../services/roomService';

export default function ProfilePage({ user, onOpenAuth, setActiveTab, onRoomCreated, onViewHistoryRoom }) {
  const [myQuizzes, setMyQuizzes] = useState([]);
  const [gameHistory, setGameHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function fetchMyQuizzes() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('quizzes')
          .select('*')
          .eq('creator_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setMyQuizzes(data || []);
      } catch (err) {
        console.error('Ошибка при загрузке квизов:', err);
      } finally {
        setLoading(false);
      }
    }

    async function fetchGameHistory() {
      setHistoryLoading(true);
      try {
        const { data: createdQuizzes } = await supabase
          .from('quizzes')
          .select('id, title')
          .eq('creator_id', user.id);

        const quizMap = new Map((createdQuizzes || []).map((q) => [q.id, q.title]));
        const quizIds = (createdQuizzes || []).map((q) => q.id);

        let hostRooms = [];
        if (quizIds.length > 0) {
          const { data: hRooms } = await supabase
            .from('rooms')
            .select('*')
            .in('quiz_id', quizIds)
            .eq('status', 'finished')
            .order('created_at', { ascending: false });

          hostRooms = (hRooms || []).map((r) => ({
            room: r,
            role: 'host',
            quizTitle: quizMap.get(r.quiz_id) || 'Квиз',
            player: null,
          }));
        }

        const { data: participantRecords } = await supabase
          .from('participants')
          .select('*, rooms(*, quizzes(title))')
          .eq('user_id', user.id);

        const playerRooms = (participantRecords || [])
          .filter((p) => p.rooms && p.rooms.status === 'finished')
          .map((p) => ({
            room: p.rooms,
            role: 'player',
            quizTitle: p.rooms.quizzes?.title || 'Квиз',
            player: p,
          }));

        const combinedMap = new Map();

        [...hostRooms, ...playerRooms].forEach((item) => {
          const key = `${item.room.id}_${item.role}`;
          if (!combinedMap.has(key)) {
            combinedMap.set(key, item);
          }
        });

        const sortedHistory = Array.from(combinedMap.values()).sort(
          (a, b) => new Date(b.room.created_at) - new Date(a.room.created_at)
        );

        setGameHistory(sortedHistory);
      } catch (err) {
        console.error('Ошибка при загрузке истории игр:', err);
      } finally {
        setHistoryLoading(false);
      }
    }

    fetchMyQuizzes();
    fetchGameHistory();
  }, [user]);

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E1E3E6] rounded-2xl p-7 text-center shadow-xs">
          <h2 className="text-xl font-bold mb-2 text-[#000000]">Профиль доступен после входа</h2>
          <p className="text-sm text-[#818C99] mb-6">
            Войдите в аккаунт, чтобы просматривать созданные квизы и историю прошлых игр.
          </p>
          <button
            onClick={onOpenAuth}
            className="bg-[#0077FF] text-white text-sm font-medium px-5 py-3 rounded-xl hover:bg-[#0066CC] transition-all cursor-pointer"
          >
            Войти в аккаунт
          </button>
        </div>
      </div>
    );
  }

  const username = user.user_metadata?.username || user.email?.split('@')[0];

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const [startingQuizId, setStartingQuizId] = useState(null);

  const handleStartGame = async (quizId) => {
    setStartingQuizId(quizId);
    try {
      const room = await roomService.createRoom(quizId);

      if (onRoomCreated) {
        onRoomCreated(room);
      }
    } catch (err) {
      console.error(err);
      alert('Не удалось создать комнату: ' + (err.message || 'Ошибка базы данных'));
    } finally {
      setStartingQuizId(null);
    }
  };

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6 space-y-6">
      {/* Карточка пользователя */}
      <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 flex items-center justify-between shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#000000]">{username}</h1>
          <p className="text-sm text-[#818C99] mt-0.5">Личный кабинет</p>
        </div>
        <button
          onClick={handleLogout}
          className="text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 px-4 py-2.5 rounded-xl transition-all cursor-pointer"
        >
          Выйти из аккаунта
        </button>
      </div>

      {/* Мои квизы и история */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Мои квизы */}
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg text-[#000000]">Мои квизы</h2>
              <button
                onClick={() => setActiveTab('create')}
                className="text-xs text-[#0077FF] font-medium hover:underline cursor-pointer"
              >
                + Создать новый
              </button>
            </div>

            {loading ? (
              <p className="text-sm text-[#818C99]">Загрузка квизов...</p>
            ) : myQuizzes.length === 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-[#818C99]">
                  У вас пока нет созданных квизов. Создайте свой первый квиз, чтобы провести игру!
                </p>
                <button
                  onClick={() => setActiveTab('create')}
                  className="w-full bg-[#E5F2FF] text-[#0077FF] hover:bg-[#D0E5FF] font-medium text-sm py-3 px-4 rounded-xl transition-all cursor-pointer text-center block"
                >
                  + Создать новый квиз
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {myQuizzes.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="p-3.5 bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl flex items-center justify-between gap-3"
                  >
                    <div className="overflow-hidden">
                      <h3 className="font-semibold text-sm text-[#000000] truncate">
                        {quiz.title}
                      </h3>
                      {quiz.description && (
                        <p className="text-xs text-[#818C99] truncate mt-0.5">
                          {quiz.description}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleStartGame(quiz.id)}
                      disabled={startingQuizId === quiz.id}
                      className="bg-[#0077FF] hover:bg-[#0066CC] disabled:opacity-50 text-white text-xs font-medium px-3.5 py-2 rounded-lg transition-all cursor-pointer shrink-0"
                    >
                      {startingQuizId === quiz.id ? 'Создание...' : 'Запустить игру'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* История игр */}
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-lg text-[#000000] mb-4">История игр</h2>

            {historyLoading ? (
              <p className="text-sm text-[#818C99]">Загрузка истории...</p>
            ) : gameHistory.length === 0 ? (
              <p className="text-sm text-[#818C99]">
                Вы ещё не проводили и не проходили ни одной игры.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {gameHistory.map((item) => {
                  const formattedDate = new Date(item.room.created_at).toLocaleDateString('ru-RU', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={`${item.room.id}_${item.role}`}
                      onClick={() => onViewHistoryRoom && onViewHistoryRoom(item.room, item.player, item.role === 'host')}
                      className="p-3.5 bg-[#F5F5F7] hover:bg-[#EBF3FC] border border-[#E1E3E6] hover:border-[#0077FF] rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-all"
                    >
                      <div className="overflow-hidden">
                        <h3 className="font-semibold text-sm text-[#000000] truncate">
                          {item.quizTitle}
                        </h3>
                        <p className="text-xs text-[#818C99] truncate mt-0.5">
                          {formattedDate}
                        </p>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-lg font-medium shrink-0 ${
                          item.role === 'host'
                            ? 'bg-[#E5F2FF] text-[#0077FF]'
                            : 'bg-green-50 text-green-700'
                        }`}
                      >
                        {item.role === 'host' ? 'Хост' : 'Игрок'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}