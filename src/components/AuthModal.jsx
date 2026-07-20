import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const cleanUsername = username.trim().toLowerCase();
    // Превращаем логин в валидный email для Supabase Auth
    const fakeEmail = `${cleanUsername}@quiz.local`;

    try {
      if (isSignUp) {
        // Регистрация
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: fakeEmail,
          password,
          options: {
            data: { username: cleanUsername },
          },
        });

        if (signUpError) throw signUpError;

        // Создаем запись в таблице профилей
        if (data?.user) {
          await supabase.from('profiles').insert([
            {
              id: data.user.id,
              username: cleanUsername,
            },
          ]);
        }

        setIsSignUp(false);
      } else {
        // Вход по логину
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: fakeEmail,
          password,
        });

        if (signInError) throw signInError;

        onSuccess();
        onClose();
      }
    } catch (err) {
      console.error(err);
      if (err.message.includes('Invalid login credentials')) {
        setError('Неверный логин или пароль');
      } else if (err.message.includes('User already registered')) {
        setError('Пользователь с таким логином уже существует');
      } else {
        setError(err.message || 'Ошибка авторизации');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white border border-[#E1E3E6] rounded-2xl p-7 max-w-sm w-full shadow-lg relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#818C99] hover:text-[#000000] text-xl font-bold cursor-pointer"
        >
          ✕
        </button>

        <h2 className="text-xl font-bold text-[#000000] text-center mb-6">
          {isSignUp ? 'Регистрация' : 'Вход в аккаунт'}
        </h2>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-4 text-xs text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <input
              type="text"
              placeholder="Логин"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3 text-sm text-center text-[#000000] placeholder-[#818C99] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
            />
          </div>

          <div>
            <input
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3 text-sm text-center text-[#000000] placeholder-[#818C99] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0077FF] hover:bg-[#0066CC] active:bg-[#0055BB] text-white font-medium text-sm py-3 px-4 rounded-xl transition-all disabled:opacity-50 mt-1 cursor-pointer"
          >
            {loading ? 'Загрузка...' : isSignUp ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E1E3E6] text-center">
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError('');
            }}
            className="text-xs text-[#0077FF] font-medium hover:underline cursor-pointer"
          >
            {isSignUp
              ? 'Уже есть аккаунт? Войти'
              : 'Нет аккаунта? Зарегистрироваться'}
          </button>
        </div>
      </div>
    </div>
  );
}