import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import JoinPage from './pages/JoinPage';
import ProfilePage from './pages/ProfilePage';
import CreateQuiz from './pages/CreateQuiz';
import HostLobbyPage from './pages/HostLobbyPage';
import PlayerLobbyPage from './pages/PlayerLobbyPage';
import HostGamePage from './pages/HostGamePage';
import PlayerGamePage from './pages/PlayerGamePage';
import LeaderboardPage from './pages/LeaderboardPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [currentPlayer, setCurrentPlayer] = useState(() => {
    try {
      const saved = sessionStorage.getItem('currentPlayer');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [activeRoom, setActiveRoom] = useState(() => {
    try {
      const saved = sessionStorage.getItem('activeRoom');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = localStorage.getItem('activeTab');
    const savedRoom = sessionStorage.getItem('activeRoom');

    if (savedRoom) {
      if (
        [
          'host_lobby',
          'player_lobby',
          'host_game',
          'player_game',
          'leaderboard',
        ].includes(savedTab)
      ) {
        return savedTab;
      }
    }

    return savedTab || 'join';
  });

  const handleTabChange = (newTab) => {
    const inGameOrLobby = [
      'player_lobby',
      'host_lobby',
      'player_game',
      'host_game',
      'leaderboard',
    ].includes(activeTab);

    const goingOutside = ![
      'player_lobby',
      'host_lobby',
      'player_game',
      'host_game',
      'leaderboard',
    ].includes(newTab);

    if (inGameOrLobby && goingOutside) {
      sessionStorage.removeItem('activeRoom');
      sessionStorage.removeItem('currentPlayer');
      setActiveRoom(null);
      setCurrentPlayer(null);
    }

    setActiveTab(newTab);
  };

  const handleExitToHome = () => {
    sessionStorage.removeItem('activeRoom');
    sessionStorage.removeItem('currentPlayer');
    setActiveRoom(null);
    setCurrentPlayer(null);
    setActiveTab('join');
  };

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (currentPlayer) {
      sessionStorage.setItem('currentPlayer', JSON.stringify(currentPlayer));
    } else {
      sessionStorage.removeItem('currentPlayer');
    }
  }, [currentPlayer]);

  useEffect(() => {
    if (activeRoom) {
      sessionStorage.setItem('activeRoom', JSON.stringify(activeRoom));
    } else {
      sessionStorage.removeItem('activeRoom');
    }
  }, [activeRoom]);

  const [isAuthOpen, setIsAuthOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-[#EBEDF0] text-[#000000] flex flex-col">
      <Header
        user={user}
        activeTab={activeTab}
        setActiveTab={handleTabChange}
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

        {/* Лобби игрока */}
        {activeTab === 'player_lobby' &&
          (activeRoom && currentPlayer ? (
            <PlayerLobbyPage
              room={activeRoom}
              player={currentPlayer}
              onGameStarted={() => setActiveTab('player_game')}
              onLeave={handleExitToHome}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <p className="text-gray-500 mb-4">Сессия не найдена</p>
                <button
                  onClick={() => setActiveTab('join')}
                  className="bg-[#0077FF] text-white px-4 py-2 rounded-xl font-medium cursor-pointer"
                >
                  Перейти к входу
                </button>
              </div>
            </div>
          ))}

        {/* Экран игры для игрока */}
        {activeTab === 'player_game' &&
          (activeRoom && currentPlayer ? (
            <PlayerGamePage
              room={activeRoom}
              player={currentPlayer}
              onGameFinished={() => setActiveTab('leaderboard')}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-4">
              <p className="text-gray-500">Игра завершена или недоступна</p>
            </div>
          ))}

        {/* Экран создания квиза */}
        {activeTab === 'create' && (
          <CreateQuiz
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            setActiveTab={handleTabChange}
          />
        )}

        {/* Профиль */}
        {activeTab === 'profile' &&
          (authLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <span className="text-[#818C99] text-sm">Загрузка...</span>
            </div>
          ) : (
            <ProfilePage
              user={user}
              onOpenAuth={() => setIsAuthOpen(true)}
              setActiveTab={handleTabChange}
              onRoomCreated={(room) => {
                setActiveRoom(room);
                setActiveTab('host_lobby');
              }}
              onViewHistoryRoom={(room, player, isHost) => {
                setActiveRoom(room);
                setCurrentPlayer(isHost ? null : player);
                setActiveTab('leaderboard');
              }}
            />
          ))}

        {/* Лобби хоста */}
        {activeTab === 'host_lobby' &&
          (activeRoom ? (
            <HostLobbyPage
              room={activeRoom}
              onCancel={() => {
                sessionStorage.removeItem('activeRoom');
                setActiveRoom(null);
                setActiveTab('profile');
              }}
              onStartGame={() => setActiveTab('host_game')}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <p className="text-gray-500 mb-4">Сессия хоста завершена</p>
                <button
                  onClick={() => setActiveTab('profile')}
                  className="bg-[#0077FF] text-white px-4 py-2 rounded-xl font-medium cursor-pointer"
                >
                  В профиль
                </button>
              </div>
            </div>
          ))}

        {/* Экран игры для хоста */}
        {activeTab === 'host_game' &&
          (activeRoom ? (
            <HostGamePage
              room={activeRoom}
              onFinishGame={() => setActiveTab('leaderboard')}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-4">
              <p className="text-gray-500">Игра завершена</p>
            </div>
          ))}

        {/* Экран лидерборда */}
        {activeTab === 'leaderboard' &&
          (activeRoom ? (
            <LeaderboardPage
              room={activeRoom}
              player={currentPlayer}
              isHost={!currentPlayer}
              onExit={handleExitToHome}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center space-y-3">
                <p className="text-gray-500">Итоги игры недоступны</p>
                <button
                  onClick={handleExitToHome}
                  className="bg-[#0077FF] text-white px-4 py-2 rounded-xl font-medium cursor-pointer"
                >
                  На главную
                </button>
              </div>
            </div>
          ))}
      </main>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={() => setIsAuthOpen(false)}
      />
    </div>
  );
}