import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import JoinPage from './pages/JoinPage';
import ProfilePage from './pages/ProfilePage';
import CreateQuiz from './pages/CreateQuiz';

export default function App() {
  const [user, setUser] = useState(null);
  
  // Читаем сохраненную вкладку из localStorage (или по умолчанию 'join')
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('activeTab') || 'join';
  });

  // Сохраняем активную вкладку при её изменении
  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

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
          <JoinPage user={user} onOpenAuth={() => setIsAuthOpen(true)} />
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