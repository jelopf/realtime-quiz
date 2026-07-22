import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function JoinPage({ user, onOpenAuth, onJoinedRoom }) {
  const [roomCode, setRoomCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setError('');

    if (!roomCode.trim() || !nickname.trim()) {
      setError('Заполните код комнаты и никнейм!');
      return;
    }

    setLoading(true);

    try {
      const { data: room, error: roomError } = await supabase
        .from('rooms')
        .select('*')
        .eq('room_code', roomCode.trim().toUpperCase())
        .single();

      if (roomError || !room) {
        setError('Комната с таким кодом не найдена!');
        setLoading(false);
        return;
      }

      if (room.status !== 'waiting') {
        setError('К этой комнате сейчас нельзя присоединиться!');
        setLoading(false);
        return;
      }

      const { data: participant, error: partError } = await supabase
        .from('participants')
        .insert([
          {
            room_id: room.id,
            user_id: user?.id || null,
            nickname: nickname.trim(),
            score: 0,
          },
        ])
        .select()
        .single();

      if (partError) {
        setError('Не удалось войти в комнату.');
      } else {
        if (onJoinedRoom) {
          onJoinedRoom(room, participant);
        }
      }
    } catch (err) {
      console.error(err);
      setError('Произошла ошибка при подключении');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E1E3E6] rounded-2xl p-7 shadow-xs">
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-[#000000]">
            Присоединиться к игре
          </h1>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-5 text-sm text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleJoinRoom} className="space-y-3.5">
          <input
            type="text"
            placeholder="Код комнаты"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            maxLength={6}
            className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3.5 text-base text-center text-[#000000] placeholder-[#818C99] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
          />

          <input
            type="text"
            placeholder="Ваш никнейм"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3.5 text-base text-center text-[#000000] placeholder-[#818C99] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0077FF] hover:bg-[#0066CC] active:bg-[#0055BB] text-white font-medium text-base py-3.5 px-4 rounded-xl shadow-xs transition-all transform active:scale-[0.98] disabled:opacity-50 mt-1 cursor-pointer"
          >
            {loading ? 'Подключение...' : 'Присоединиться'}
          </button>
        </form>

        {!user && (
          <div className="mt-6 pt-5 border-t border-[#E1E3E6] text-center">
            <p className="text-xs text-[#818C99]">
              Хотите создавать свои квизы и сохранять результаты?{' '}
              <button
                onClick={onOpenAuth}
                className="text-[#0077FF] font-medium hover:underline ml-0.5 cursor-pointer"
              >
                Войти в аккаунт
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}