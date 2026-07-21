import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { roomService } from '../services/roomService';

export default function PlayerGamePage({ room, player, onGameFinished }) {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [loading, setLoading] = useState(true);

  // 1. Загрузка вопросов при старте
  useEffect(() => {
    async function loadData() {
      try {
        const qData = await roomService.getQuizQuestions(room.quiz_id);
        setQuestions(qData);

        if (room.current_question_id && qData.length > 0) {
          const idx = qData.findIndex((q) => q.id === room.current_question_id);
          if (idx !== -1) setCurrentQuestionIndex(idx);
        }
      } catch (err) {
        console.error('Ошибка загрузки вопросов:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [room.quiz_id]);

  // 2. Подписка на изменение состояния комнаты (смена вопроса или конец игры)
  useEffect(() => {
    if (!room?.id) return;

    const channel = supabase
      .channel(`player_room_${room.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          const updatedRoom = payload.new;

          if (updatedRoom.status === 'finished') {
            onGameFinished?.();
            return;
          }

          if (updatedRoom.current_question_id && questions.length > 0) {
            const idx = questions.findIndex((q) => q.id === updatedRoom.current_question_id);
            if (idx !== -1 && idx !== currentQuestionIndex) {
              setCurrentQuestionIndex(idx);
              setSelectedAnswers([]);
              setHasSubmitted(false);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room?.id, questions, currentQuestionIndex, onGameFinished]);

  const currentQuestion = questions[currentQuestionIndex];

  // 3. Отсчет таймера для текущего вопроса
  useEffect(() => {
    if (!currentQuestion) return;

    const duration = currentQuestion.duration_seconds || 30;
    setTimeLeft(duration);

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setHasSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentQuestionIndex, currentQuestion]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <span className="text-[#818C99] text-sm">Загрузка вопросов...</span>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-[#818C99]">Вопросы не найдены</p>
      </div>
    );
  }

  const isMultiple = currentQuestion.question_type?.includes('multiple');
  const options = Array.isArray(currentQuestion.options) ? currentQuestion.options : [];

  // Выбор варианта ответа
  const handleSelectOption = (idx) => {
    if (hasSubmitted || timeLeft === 0) return;

    if (isMultiple) {
      if (selectedAnswers.includes(idx)) {
        setSelectedAnswers(selectedAnswers.filter((i) => i !== idx));
      } else {
        setSelectedAnswers([...selectedAnswers, idx]);
      }
    } else {
      setSelectedAnswers([idx]);
    }
  };

  // Отправка ответа в БД
  const handleSubmit = async () => {
    if (selectedAnswers.length === 0 || hasSubmitted) return;
    setHasSubmitted(true);

    try {
      await supabase.from('answers').insert({
        room_id: room.id,
        participant_id: player.id,
        question_id: currentQuestion.id,
        selected_options: selectedAnswers,
      });
    } catch (err) {
      console.error('Ошибка сохранения ответа:', err);
    }
  };

  return (
    <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 flex flex-col justify-between space-y-6">
      {/* Шапка с таймером */}
      <div className="space-y-4">
        <div className="flex justify-between items-center text-sm font-medium text-[#818C99]">
          <span>Вопрос {currentQuestionIndex + 1} из {questions.length}</span>
          
          <div className={`px-3 py-1 rounded-full font-bold text-xs flex items-center space-x-1 ${
            timeLeft <= 5 ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-blue-50 text-[#0077FF]'
          }`}>
            <span>⏱ {timeLeft} сек</span>
          </div>

          <span>Участник: {player?.nickname}</span>
        </div>

        {/* Карточка вопроса */}
        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 shadow-xs text-center space-y-4">
          {currentQuestion.image_url && (
            <div className="max-h-64 overflow-hidden rounded-xl flex items-center justify-center bg-[#F5F5F7]">
              <img
                src={currentQuestion.image_url}
                alt="Иллюстрация к вопросу"
                className="max-h-64 object-contain rounded-xl"
              />
            </div>
          )}
          <h2 className="text-xl md:text-2xl font-bold text-[#000000]">
            {currentQuestion.question_text}
          </h2>
          {isMultiple && (
            <span className="inline-block text-xs font-semibold text-[#0077FF] bg-[#E5F2FF] px-2.5 py-1 rounded-md">
              Выберите несколько вариантов
            </span>
          )}
        </div>
      </div>

      {/* Варианты ответов */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((option, idx) => {
          const isSelected = selectedAnswers.includes(idx);
          const optionText = typeof option === 'string' ? option : option.text || option.title;

          return (
            <button
              key={idx}
              disabled={hasSubmitted || timeLeft === 0}
              onClick={() => handleSelectOption(idx)}
              className={`p-4 rounded-2xl text-left font-medium transition-all cursor-pointer border flex items-center justify-between ${
                isSelected
                  ? 'bg-[#0077FF] text-white border-[#0077FF] shadow-xs'
                  : 'bg-white text-[#000000] border-[#E1E3E6] hover:border-[#0077FF]'
              } ${(hasSubmitted || timeLeft === 0) ? 'opacity-80 cursor-not-allowed' : ''}`}
            >
              <span>{optionText}</span>
              {isMultiple && (
                <span className={`w-5 h-5 rounded border flex items-center justify-center text-xs ${
                  isSelected ? 'bg-white text-[#0077FF] font-bold' : 'border-gray-300'
                }`}>
                  {isSelected ? '✓' : ''}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Кнопка отправки ответа */}
      <div className="pt-2">
        {!hasSubmitted && timeLeft > 0 && (
          <button
            onClick={handleSubmit}
            disabled={selectedAnswers.length === 0}
            className="w-full bg-[#0077FF] hover:bg-[#0066CC] disabled:opacity-50 text-white font-medium py-3.5 rounded-xl transition-all cursor-pointer"
          >
            Отправить ответ {selectedAnswers.length > 0 ? `(${selectedAnswers.length})` : ''}
          </button>
        )}

        <div className="text-center text-xs text-[#818C99] mt-2 h-5">
          {timeLeft === 0
            ? 'Время вышло!'
            : hasSubmitted
            ? 'Ответ принят! Ожидаем следующий вопрос...'
            : isMultiple
            ? 'Выберите варианты и нажмите "Отправить ответ"'
            : 'Выберите вариант и нажмите "Отправить ответ"'}
        </div>
      </div>
    </div>
  );
}