import React from 'react';
import { supabase } from '../supabaseClient';

export default function ProfilePage({ user, onOpenAuth, setActiveTab }) {
  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E1E3E6] rounded-2xl p-7 text-center">
          <h2 className="text-xl font-bold mb-2">Профиль доступен после входа</h2>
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

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto p-6 space-y-6">
      {/* Карточка пользователя */}
      <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 flex items-center justify-between">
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

      {/* Мои квизы и История */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Секция: Мои квизы */}
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-lg mb-2">Мои квизы</h2>
            <p className="text-sm text-[#818C99] mb-6">
              У вас пока нет созданных квизов. Создайте свой первый квиз, чтобы провести игру с друзьями!
            </p>
          </div>
          <button
            onClick={() => setActiveTab('create')}
            className="w-full bg-[#E5F2FF] text-[#0077FF] hover:bg-[#D0E5FF] font-medium text-sm py-3 px-4 rounded-xl transition-all cursor-pointer text-center"
          >
            + Создать новый квиз
          </button>
        </div>

        {/* Секция: История игр */}
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-2">История игр</h2>
          <p className="text-sm text-[#818C99]">
            Здесь будет отображаться статистика сыгранных комнат и результаты участников.
          </p>
        </div>
      </div>
    </div>
  );
}