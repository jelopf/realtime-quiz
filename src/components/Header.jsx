import React from 'react';

export default function Header({ user, activeTab, setActiveTab, onOpenAuth }) {
  const username = user?.user_metadata?.username || user?.email?.split('@')[0];

  return (
    <header className="bg-white border-b border-[#E1E3E6] px-6 py-3.5 flex items-center justify-between shadow-xs">
      <div className="flex items-center gap-6">
        <button 
          onClick={() => setActiveTab('join')}
          className="font-bold text-lg text-[#0077FF] cursor-pointer"
        >
          Квиз
        </button>
        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          <button
            onClick={() => setActiveTab('join')}
            className={`cursor-pointer transition-colors ${
              activeTab === 'join' ? 'text-[#000000]' : 'text-[#818C99] hover:text-[#000000]'
            }`}
          >
            Войти в квиз
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className={`cursor-pointer transition-colors ${
              activeTab === 'create' ? 'text-[#000000]' : 'text-[#818C99] hover:text-[#000000]'
            }`}
          >
            Создать квиз
          </button>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <button
            onClick={() => setActiveTab('profile')}
            className={`text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'profile' ? 'text-[#0077FF]' : 'text-[#000000] hover:text-[#0077FF]'
            }`}
          >
            {username}
          </button>
        ) : (
          <button
            onClick={onOpenAuth}
            className="text-sm font-medium bg-[#E5F2FF] text-[#0077FF] hover:bg-[#D0E5FF] px-4 py-2 rounded-lg transition-all cursor-pointer"
          >
            Войти
          </button>
        )}
      </div>
    </header>
  );
}