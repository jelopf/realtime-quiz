import React, { useState } from 'react';
import { supabase } from './supabaseClient';

export default function App() {
  const [roomCode, setRoomCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Временное состояние авторизации
  const [user, setUser] = useState(null);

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

      if (room.status === 'finished') {
        setError('Эта игра уже завершена!');
        setLoading(false);
        return;
      }

      const { data: participant, error: partError } = await supabase
        .from('participants')
        .insert([
          {
            room_id: room.id,
            nickname: nickname.trim(),
            score: 0,
          },
        ])
        .select()
        .single();

      if (partError) {
        setError('Не удалось войти в комнату. Попробуйте еще раз.');
        console.error(partError);
      } else {
        alert(`Успех! Вы вошли как ${participant.nickname} в комнату ${room.room_code}`);
      }
    } catch (err) {
      console.error(err);
      setError('Произошла ошибка при подключении');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EBEDF0] text-[#000000] flex flex-col">
      {/* Шапка сайта (Header) */}
      <header className="bg-white border-b border-[#E1E3E6] px-6 py-3.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-6">
          <span className="font-bold text-lg text-[#0077FF]">
            Квиз
          </span>
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
            <button className="text-[#000000] transition-colors">
              Войти в квиз
            </button>
            <button className="text-[#818C99] hover:text-[#000000] transition-colors">
              Создать квиз
            </button>
            <button className="text-[#818C99] hover:text-[#000000] transition-colors">
              Мои квизы
            </button>
            <button className="text-[#818C99] hover:text-[#000000] transition-colors">
              История игр
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <button className="text-sm font-medium text-[#000000] hover:text-[#0077FF]">
              Профиль
            </button>
          ) : (
            <button
              onClick={() => alert('Окно входа/регистрации сделаем в следующем шаге!')}
              className="text-sm font-medium bg-[#E5F2FF] text-[#0077FF] hover:bg-[#D0E5FF] px-4 py-2 rounded-lg transition-all"
            >
              Войти
            </button>
          )}
        </div>
      </header>

      {/* Основной контент */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E1E3E6] rounded-2xl p-7 shadow-sm">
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
            <div>
              <input
                type="text"
                placeholder="Код комнаты"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                maxLength={6}
                className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3.5 text-base text-center text-[#000000] placeholder-[#818C99] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
              />
            </div>

            <div>
              <input
                type="text"
                placeholder="Ваш никнейм"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3.5 text-base text-center text-[#000000] placeholder-[#818C99] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0077FF] hover:bg-[#0066CC] active:bg-[#0055BB] text-white font-medium text-base py-3.5 px-4 rounded-xl shadow-sm transition-all transform active:scale-[0.98] disabled:opacity-50 mt-1"
            >
              {loading ? 'Подключение...' : 'Присоединиться'}
            </button>
          </form>

          {!user && (
            <div className="mt-6 pt-5 border-t border-[#E1E3E6] text-center">
              <p className="text-xs text-[#818C99]">
                Хотите создавать свои квизы и сохранять результаты?{' '}
                <button
                  onClick={() => alert('Окно входа сделаем на следующем шаге!')}
                  className="text-[#0077FF] font-medium hover:underline ml-0.5"
                >
                  Войдите в аккаунт
                </button>
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}