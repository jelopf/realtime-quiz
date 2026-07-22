import React, { useState, useEffect } from 'react';
import { roomService } from '../services/roomService';

export default function HostLobbyPage({ room, onStartGame, onCancel }) {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!room?.id) return;

    async function loadInitialData() {
      try {
        const data = await roomService.getParticipants(room.id);
        setParticipants(data);
      } catch (err) {
        console.error('Ошибка загрузки участников:', err);
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();

    const subscription = roomService.subscribeToParticipants(
      room.id,
      (updatedList) => {
        setParticipants(updatedList);
      }
    );

    const participantsInterval = setInterval(async () => {
      try {
        const freshList = await roomService.getParticipants(room.id);
        setParticipants(freshList);
      } catch (err) {
        console.error('Ошибка периодического обновления участников:', err);
      }
    }, 2000);

    const handleBeforeUnload = () => {
      sessionStorage.setItem('host_reloading', 'true');
    };

    const handleUnload = () => {
      const isReload = sessionStorage.getItem('host_reloading');
      if (!isReload && room?.id) {
        roomService.cancelRoomBeacon(room.id);
      }
    };

    sessionStorage.removeItem('host_reloading');
    clearInterval(participantsInterval);

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [room?.id]);

  const handleCancel = async () => {
    try {
      await roomService.cancelRoom(room.id);
    } catch (err) {
      console.error('Ошибка при отмене комнаты:', err);
    } finally {
      onCancel();
    }
  };

  return (
    <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 flex flex-col justify-between space-y-6">
      <div className="space-y-6 text-center">
        {/* PIN-код */}
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-8 shadow-xs">
          <p className="text-sm font-medium text-[#818C99] mb-2">
            Код для подключения
          </p>
          <div className="text-5xl md:text-6xl font-black text-[#0077FF] tracking-widest font-mono">
            {room.room_code}
          </div>
        </div>

        {/* Список участников */}
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 shadow-xs text-left">
          <div className="flex items-center justify-between mb-4 border-b border-[#E1E3E6] pb-3">
            <h2 className="font-bold text-lg text-[#000000]">
              Участники ({participants.length})
            </h2>
            {loading && <span className="text-xs text-[#818C99]">Загрузка...</span>}
          </div>

          {participants.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#818C99]">
              Ожидаем подключения игроков...
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
              {participants.map((player) => (
                <div
                  key={player.id}
                  className="bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#000000] truncate text-center"
                >
                  {player.nickname}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Кнопки управления */}
      <div className="flex items-center gap-3 pt-4">
        <button
          onClick={handleCancel}
          className="flex-1 bg-[#F5F5F7] hover:bg-[#E1E3E6] text-[#000000] text-sm font-medium py-3.5 rounded-xl transition-all cursor-pointer text-center"
        >
          Отменить
        </button>
        <button
            onClick={async () => {
                try {
                const questions = await roomService.getQuizQuestions(room.quiz_id);
                const firstQuestionId = questions[0]?.id || null;

                await roomService.startGame(room.id, firstQuestionId);
                onStartGame(room.id);
                } catch (e) {
                console.error('Ошибка старта:', e);
                alert(`Ошибка при запуске игры: ${e.message || 'Проверьте RLS политики Supabase'}`);
                }
            }}
            disabled={participants.length === 0}
            className="flex-1 bg-[#0077FF] hover:bg-[#0066CC] disabled:opacity-50 text-white text-sm font-medium py-3.5 rounded-xl transition-all cursor-pointer text-center"
            >
            Начать игру
        </button>
      </div>
    </div>
  );
}