import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import JoinPage from './pages/JoinPage';
import ProfilePage from './pages/ProfilePage';
import CreateQuiz from './pages/CreateQuiz';
import HostLobbyPage from './pages/HostLobbyPage';
import PlayerLobbyPage from './pages/PlayerLobbyPage';

export default function App() {
  const [user, setUser] = useState(null);

  // 1. Восстанавливаем данные игрока/хоста из sessionStorage при загрузке
  const [currentPlayer, setCurrentPlayer] = useState(() => {
    try {
      const saved = sessionStorage.getItem('currentPlayer');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error('Ошибка парсинга currentPlayer:', e);
      return null;
    }
  });

  // 2. Восстанавливаем активную комнату из sessionStorage при загрузке
  const [activeRoom, setActiveRoom] = useState(() => {
    try {
      const saved = sessionStorage.getItem('activeRoom');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error('Ошибка парсинга activeRoom:', e);
      return null;
    }
  });

  // 3. Восстанавливаем вкладку (оставляем твой localStorage)
  const [activeTab, setActiveTab] = useState(() => {
    // Небольшая доработка: если сохранены комната и игрок, принудительно открываем лобби
    const savedPlayer = sessionStorage.getItem('currentPlayer');
    const savedRoom = sessionStorage.getItem('activeRoom');
    if (savedPlayer && savedRoom) return 'player_lobby';
    
    return localStorage.getItem('activeTab') || 'join';
  });

  // --- Эффекты для сохранения данных ---

  // Сохраняем вкладку (твой существующий эффект)
  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  // Сохраняем currentPlayer в sessionStorage при изменении
  useEffect(() => {
    if (currentPlayer) {
      sessionStorage.setItem('currentPlayer', JSON.stringify(currentPlayer));
    } else {
      sessionStorage.removeItem('currentPlayer');
    }
  }, [currentPlayer]);

  // Сохраняем activeRoom в sessionStorage при изменении
  useEffect(() => {
    if (activeRoom) {
      sessionStorage.setItem('activeRoom', JSON.stringify(activeRoom));
    } else {
      sessionStorage.removeItem('activeRoom');
    }
  }, [activeRoom]);

  // --- Оригинальная логика авторизации ---

  const [isAuthOpen, setIsAuthOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-[#EBEDF0] text-[#000000] flex flex-col">
      <Header
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <main className="flex-1 flex flex-col">
        {activeTab === 'join' && (
          <JoinPage
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            onJoinedRoom={(room, participant) => {
              setActiveRoom(room);
              setCurrentPlayer(participant);
              setActiveTab('player_lobby');
            }}
          />
        )}

        {activeTab === 'player_lobby' && activeRoom && currentPlayer && (
          <PlayerLobbyPage
            room={activeRoom}
            player={currentPlayer}
            onLeave={() => {
              setActiveRoom(null);
              setCurrentPlayer(null);
              setActiveTab('join');
            }}
          />
        )}

        {activeTab === 'create' && (
          <CreateQuiz
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'profile' && (
          <ProfilePage
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            setActiveTab={setActiveTab}
            onRoomCreated={(room) => {
              setActiveRoom(room);
              setActiveTab('host_lobby');
            }}
          />
        )}

        {activeTab === 'host_lobby' && activeRoom && (
          <HostLobbyPage
            room={activeRoom}
            onCancel={() => {
              setActiveRoom(null);
              // Важно: currentPlayer не сбрасываем, так как хост залогинен
              setActiveTab('profile');
            }}
            onStartGame={(roomId) => alert(`Запуск вопросов для комнаты ${roomId}!`)}
          />
        )}
      </main>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={() => setIsAuthOpen(false)}
      />
    </div>
  );
}