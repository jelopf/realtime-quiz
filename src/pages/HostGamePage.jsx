import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { roomService } from '../services/roomService';
import { useGameTimer } from '../hooks/useGameTimer';

export default function HostGamePage({ room, onFinishGame }) {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [participants, setParticipants] = useState([]);
  const [answersCount, setAnswersCount] = useState(0);
  const [endsAt, setEndsAt] = useState(room?.question_active_until || null);
  const [loading, setLoading] = useState(true);

  const isSwitchingRef = useRef(false);
  const timeLeft = useGameTimer(endsAt);

  useEffect(() => {
    async function loadData() {
      try {
        const [qData, pData] = await Promise.all([
          roomService.getQuizQuestions(room.quiz_id),
          roomService.getParticipants(room.id),
        ]);
        setQuestions(qData);
        setParticipants(pData);

        let currentIdx = 0;
        if (room.current_question_id && qData.length > 0) {
          const idx = qData.findIndex((q) => q.id === room.current_question_id);
          if (idx !== -1) currentIdx = idx;
        }
        setCurrentQuestionIndex(currentIdx);

        const q = qData[currentIdx];

        if (!room.question_active_until && q) {
          const duration = q.duration_seconds || 30;
          const initialEndsAt = new Date(Date.now() + duration * 1000).toISOString();

          setEndsAt(initialEndsAt);

          await supabase
            .from('rooms')
            .update({
              current_question_id: q.id,
              question_active_until: initialEndsAt,
              status: 'playing',
            })
            .eq('id', room.id);
        } else {
          setEndsAt(room.question_active_until);
        }
      } catch (err) {
        console.error('Ошибка загрузки данных хоста:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [room.id, room.quiz_id]);

  const currentQuestion = questions[currentQuestionIndex];

  const handleNextOrFinish = async () => {
    if (isSwitchingRef.current) return;
    isSwitchingRef.current = true;

    const isLast = currentQuestionIndex >= questions.length - 1;

    if (isLast) {
      try {
        await supabase
          .from('rooms')
          .update({ status: 'finished' })
          .eq('id', room.id);

        onFinishGame?.();
      } catch (err) {
        console.error('Ошибка при завершении игры:', err);
        isSwitchingRef.current = false;
      }
      return;
    }

    const nextIndex = currentQuestionIndex + 1;
    const nextQuestion = questions[nextIndex];
    const duration = nextQuestion.duration_seconds || 30;
    const nextEndsAt = new Date(Date.now() + duration * 1000).toISOString();

    setCurrentQuestionIndex(nextIndex);
    setAnswersCount(0);
    setEndsAt(nextEndsAt);

    await supabase
      .from('rooms')
      .update({
        current_question_id: nextQuestion.id,
        question_active_until: nextEndsAt,
      })
      .eq('id', room.id);

    isSwitchingRef.current = false;
  };

  useEffect(() => {
    if (!room?.id || !currentQuestion?.id) return;

    async function checkAnswersCount() {
      const { count } = await supabase
        .from('answers')
        .select('*', { count: 'exact', head: true })
        .eq('room_id', room.id)
        .eq('question_id', currentQuestion.id);

      setAnswersCount(count || 0);
    }

    checkAnswersCount();

    const channel = supabase
      .channel(`host_answers_${room.id}_${currentQuestion.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'answers',
          filter: `room_id=eq.${room.id}`,
        },
        () => checkAnswersCount()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room?.id, currentQuestion?.id]);

  useEffect(() => {
    if (loading || !endsAt || questions.length === 0) return;

    const allAnswered = participants.length > 0 && answersCount >= participants.length;
    const timeOut = timeLeft === 0;

    if ((allAnswered || timeOut) && !isSwitchingRef.current) {
      const timer = setTimeout(() => {
        handleNextOrFinish();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [answersCount, participants.length, timeLeft, loading, endsAt, currentQuestionIndex, questions.length]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <span className="text-[#818C99] text-sm">Загрузка игры...</span>
      </div>
    );
  }

  const options = Array.isArray(currentQuestion?.options) ? currentQuestion.options : [];
  const isMultiple = currentQuestion?.question_type?.includes('multiple');

  return (
    <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 flex flex-col justify-between space-y-6">
      <div className="space-y-4">
        <div className="flex justify-between items-center text-sm font-medium text-[#818C99]">
          <span>
            Вопрос {currentQuestionIndex + 1} из {questions.length}
          </span>

          <div
            className={`px-3 py-1 rounded-full font-bold text-xs flex items-center space-x-1 ${
              timeLeft <= 5 ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-blue-50 text-[#0077FF]'
            }`}
          >
            <span>{timeLeft} сек</span>
          </div>

          <div className="flex items-center space-x-3">
            <span>
              Ответили: {answersCount} / {participants.length}
            </span>
            <button
              onClick={handleNextOrFinish}
              className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
            >
              Завершить
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 shadow-xs text-center space-y-4">
          {currentQuestion?.image_url && (
            <div className="max-h-64 overflow-hidden rounded-xl flex items-center justify-center bg-[#F5F5F7]">
              <img
                src={currentQuestion.image_url}
                alt="Иллюстрация к вопросу"
                className="max-h-64 object-contain rounded-xl"
              />
            </div>
          )}
          <h2 className="text-xl md:text-2xl font-bold text-[#000000]">
            {currentQuestion?.question_text}
          </h2>
          {isMultiple && (
            <span className="inline-block text-xs font-semibold text-[#0077FF] bg-[#E5F2FF] px-2.5 py-1 rounded-md">
              Множественный выбор
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((option, idx) => {
          const optionText = typeof option === 'string' ? option : option.text || option.title;
          return (
            <div
              key={idx}
              className="p-4 rounded-2xl text-left font-medium border bg-white border-[#E1E3E6] text-[#000000]"
            >
              {optionText}
            </div>
          );
        })}
      </div>

      <div className="text-center text-xs text-[#818C99] h-6">
        {timeLeft === 0
          ? 'Время вышло, переход...'
          : answersCount >= participants.length
          ? 'Все участники ответили, переход...'
          : 'Ожидаем ответы участников...'}
      </div>
    </div>
  );
}