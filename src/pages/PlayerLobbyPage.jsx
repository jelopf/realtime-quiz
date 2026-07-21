import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { roomService } from '../services/roomService';

export default function PlayerLobbyPage({ room, player, onGameStarted, onLeave }) {
  const [participants, setParticipants] = useState([]);

  // 1. Загрузка и подписка на список участников
  useEffect(() => {
    if (!room?.id) return;

    async function loadParticipants() {
      try {
        const data = await roomService.getParticipants(room.id);
        setParticipants(data);
      } catch (e) {
        console.error('Ошибка загрузки участников:', e);
      }
    }

    loadParticipants();

    // Подписка на добавление/удаление участников в режиме реального времени
    const participantsChannel = supabase
      .channel(`player_lobby_participants_${room.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          loadParticipants();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(participantsChannel);
    };
  }, [room?.id]);

  // 2. Проверка статуса комнаты (старт игры / отмена)
  useEffect(() => {
    if (!room?.id) return;

    // Регулярная проверка каждые 2 секунды
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from('rooms')
        .select('status')
        .eq('id', room.id)
        .single();

      if (data?.status === 'playing') {
        clearInterval(interval);
        onGameStarted?.();
      } else if (data?.status === 'cancelled') {
        clearInterval(interval);
        alert('Хост отменил викторину');
        onLeave();
      }
    }, 2000);

    // Мгновенная подписка через Supabase Realtime
    const statusChannel = supabase
      .channel(`player_lobby_status_${room.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          if (payload.new?.status === 'playing') {
            clearInterval(interval);
            onGameStarted?.();
          } else if (payload.new?.status === 'cancelled') {
            clearInterval(interval);
            alert('Хост отменил викторину');
            onLeave();
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(statusChannel);
    };
  }, [room?.id, onGameStarted, onLeave]);

  // Выход по кнопке
  const handleLeave = async () => {
    if (player?.id) {
      await roomService.leaveRoom(player.id);
    }
    onLeave();
  };

  return (
    <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 flex flex-col justify-between space-y-6">
      <div className="space-y-6 text-center">
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-8 shadow-xs">
          <h1 className="text-3xl md:text-4xl text-[#000000] tracking-tight">
            <span className="font-normal">Привет, </span>
            <span className="text-3xl md:text-4xl font-bold text-[#000000] tracking-tight">
              {player?.nickname}
            </span>
            <span className="font-normal">!</span>
          </h1>
          <p className="text-sm font-medium text-[#818C99] mt-3.5">
            Ожидаем, пока ведущий запустит викторину...
          </p>
        </div>

        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 shadow-xs text-left">
          <div className="flex items-center justify-between mb-4 border-b border-[#E1E3E6] pb-3">
            <h2 className="font-bold text-lg text-[#000000]">
              Участники ({participants.length})
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
            {participants.map((p) => {
              const isCurrentPlayer = p.id === player?.id;
              return (
                <div
                  key={p.id}
                  className={`border rounded-xl px-3.5 py-2.5 text-sm font-medium truncate text-center transition-all ${
                    isCurrentPlayer
                      ? 'bg-[#E5F2FF] border-[#0077FF] text-[#0077FF] font-semibold shadow-xs'
                      : 'bg-[#F5F5F7] border-[#E1E3E6] text-[#000000]'
                  }`}
                >
                  {p.nickname} {isCurrentPlayer && '(Вы)'}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-4">
        <button
          onClick={handleLeave}
          className="w-full bg-[#F5F5F7] border border-[#E1E3E6] text-[#333333] hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-sm font-medium py-3.5 rounded-xl transition-all cursor-pointer text-center"
        >
          Покинуть комнату
        </button>
      </div>
    </div>
  );
}