import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { roomService } from '../services/roomService';
import { useGameTimer } from '../hooks/useGameTimer';

export default function PlayerGamePage({ room, player, onGameFinished }) {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [endsAt, setEndsAt] = useState(
    room?.question_active_until || null
  );

  const [loading, setLoading] = useState(true);

  const autoSubmittedQuestionRef = useRef(null);

  const timeLeft = useGameTimer(endsAt);
  const currentQuestion = questions[currentQuestionIndex];

  const isMultiple = currentQuestion?.question_type?.includes('multiple');

  const options = Array.isArray(currentQuestion?.options)
    ? currentQuestion.options
    : [];

  const handleSelectOption = (idx) => {
    if (hasSubmitted || timeLeft === 0) return;

    if (isMultiple) {
      setSelectedAnswers((prev) => {
        if (prev.includes(idx)) {
          return prev.filter((i) => i !== idx);
        }

        return [...prev, idx];
      });
    } else {
      setSelectedAnswers([idx]);
    }
  };

  const handleSubmit = async (answersToSave = selectedAnswers) => {
    if (
      hasSubmitted ||
      isSubmitting ||
      !currentQuestion?.id
    ) {
      return;
    }

    if (!Array.isArray(answersToSave) || answersToSave.length === 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const correctAnswers = Array.isArray(
        currentQuestion.correct_answers
      )
        ? currentQuestion.correct_answers
            .map(Number)
            .sort((a, b) => a - b)
        : [];

      const normalizedSelectedAnswers = answersToSave
        .map(Number)
        .sort((a, b) => a - b);

      const isCorrect =
        normalizedSelectedAnswers.length > 0 &&
        normalizedSelectedAnswers.length ===
          correctAnswers.length &&
        normalizedSelectedAnswers.every(
          (answer, index) =>
            answer === correctAnswers[index]
        );

      const { error } = await supabase
        .from('answers')
        .insert({
          room_id: room.id,
          participant_id: player.id,
          question_id: currentQuestion.id,
          selected_options: normalizedSelectedAnswers,
          is_correct: isCorrect,
          points_earned: isCorrect ? 1 : 0,
        });

      if (error) {
        throw error;
      }

      setHasSubmitted(true);

      autoSubmittedQuestionRef.current = currentQuestion.id;
    } catch (err) {
      console.error(
        'Ошибка сохранения ответа:',
        err
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      try {
        const qData =
          await roomService.getQuizQuestions(
            room.quiz_id
          );

        if (!isMounted) return;

        setQuestions(qData);

        const {
          data: currentRoom,
          error,
        } = await supabase
          .from('rooms')
          .select(
            'status, current_question_id, question_active_until'
          )
          .eq('id', room.id)
          .single();

        if (error) {
          throw error;
        }

        if (!currentRoom || !isMounted) {
          return;
        }

        if (currentRoom.status === 'finished') {
          onGameFinished?.();
          return;
        }

        if (currentRoom.question_active_until) {
          setEndsAt(
            currentRoom.question_active_until
          );
        }

        if (
          currentRoom.current_question_id &&
          qData.length > 0
        ) {
          const idx = qData.findIndex(
            (q) =>
              q.id ===
              currentRoom.current_question_id
          );

          if (idx !== -1) {
            setCurrentQuestionIndex(idx);
          }
        }
      } catch (err) {
        console.error(
          'Ошибка первоначальной загрузки игрока:',
          err
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, [
    room.id,
    room.quiz_id,
    onGameFinished,
  ]);

  useEffect(() => {
    if (!room?.id) return;

    const channel = supabase
      .channel(
        `player_room_channel_${room.id}`
      )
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

          if (
            updatedRoom.status === 'finished'
          ) {
            onGameFinished?.();
            return;
          }

          if (
            updatedRoom.question_active_until
          ) {
            setEndsAt(
              updatedRoom.question_active_until
            );
          }

          if (
            updatedRoom.current_question_id
          ) {
            setQuestions((prevQuestions) => {
              const idx =
                prevQuestions.findIndex(
                  (q) =>
                    q.id ===
                    updatedRoom.current_question_id
                );

              if (idx !== -1) {
                setCurrentQuestionIndex(idx);

                setSelectedAnswers([]);

                setHasSubmitted(false);

                autoSubmittedQuestionRef.current =
                  null;
              }

              return prevQuestions;
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    room?.id,
    onGameFinished,
  ]);

  useEffect(() => {
    if (
      !room?.id ||
      !player?.id ||
      !currentQuestion?.id
    ) {
      return;
    }

    async function checkExistingAnswer() {
      const { data, error } =
        await supabase
          .from('answers')
          .select('*')
          .eq('room_id', room.id)
          .eq(
            'participant_id',
            player.id
          )
          .eq(
            'question_id',
            currentQuestion.id
          )
          .maybeSingle();

      if (error) {
        console.error(
          'Ошибка проверки существующего ответа:',
          error
        );
        return;
      }

      if (data) {
        setSelectedAnswers(
          data.selected_options || []
        );

        setHasSubmitted(true);

        autoSubmittedQuestionRef.current =
          currentQuestion.id;
      }
    }

    checkExistingAnswer();
  }, [
    room?.id,
    player?.id,
    currentQuestion?.id,
  ]);

  useEffect(() => {
    if (
      !currentQuestion?.id ||
      hasSubmitted ||
      isSubmitting ||
      timeLeft !== 0
    ) {
      return;
    }

    if (
      autoSubmittedQuestionRef.current ===
      currentQuestion.id
    ) {
      return;
    }

    if (selectedAnswers.length === 0) {
      autoSubmittedQuestionRef.current =
        currentQuestion.id;

      return;
    }

    autoSubmittedQuestionRef.current =
      currentQuestion.id;

    handleSubmit(selectedAnswers);
  }, [
    timeLeft,
    currentQuestion?.id,
    hasSubmitted,
    isSubmitting,
    selectedAnswers,
  ]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <span className="text-[#818C99] text-sm">
          Загрузка вопросов...
        </span>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-[#818C99]">
          Вопросы не найдены
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 flex flex-col justify-between space-y-6">
      <div className="space-y-4">
        <div className="flex justify-between items-center text-sm font-medium text-[#818C99]">
          <span>
            Вопрос {currentQuestionIndex + 1} из{' '}
            {questions.length}
          </span>

          <div
            className={`px-3 py-1 rounded-full font-bold text-xs flex items-center space-x-1 ${
              timeLeft <= 5
                ? 'bg-red-100 text-red-600 animate-pulse'
                : 'bg-blue-50 text-[#0077FF]'
            }`}
          >
            <span>
              {timeLeft} сек
            </span>
          </div>

          <span>
            Участник: {player?.nickname}
          </span>
        </div>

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((option, idx) => {
          const isSelected =
            selectedAnswers.includes(idx);

          const optionText =
            typeof option === 'string'
              ? option
              : option.text ||
                option.title;

          return (
            <button
              key={idx}
              disabled={
                hasSubmitted ||
                timeLeft === 0
              }
              onClick={() =>
                handleSelectOption(idx)
              }
              className={`p-4 rounded-2xl text-left font-medium transition-all cursor-pointer border flex items-center justify-between ${
                isSelected
                  ? 'bg-[#0077FF] text-white border-[#0077FF] shadow-xs'
                  : 'bg-white text-[#000000] border-[#E1E3E6] hover:border-[#0077FF]'
              } ${
                hasSubmitted ||
                timeLeft === 0
                  ? 'opacity-80 cursor-not-allowed'
                  : ''
              }`}
            >
              <span>{optionText}</span>

              {isMultiple && (
                <span
                  className={`w-5 h-5 rounded border flex items-center justify-center text-xs ${
                    isSelected
                      ? 'bg-white text-[#0077FF] font-bold'
                      : 'border-gray-300'
                  }`}
                >
                  {isSelected ? '✓' : ''}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-2">
        {!hasSubmitted &&
          timeLeft > 0 && (
            <button
              onClick={() =>
                handleSubmit(
                  selectedAnswers
                )
              }
              disabled={
                selectedAnswers.length === 0 ||
                isSubmitting
              }
              className="w-full bg-[#0077FF] hover:bg-[#0066CC] disabled:opacity-50 text-white font-medium py-3.5 rounded-xl transition-all cursor-pointer"
            >
              Отправить ответ{' '}
              {selectedAnswers.length > 0
                ? `(${selectedAnswers.length})`
                : ''}
            </button>
          )}

        <div className="text-center text-xs text-[#818C99] mt-2 h-5">
          {hasSubmitted
            ? 'Ответ принят! Ожидаем следующий вопрос...'
            : timeLeft === 0 &&
                selectedAnswers.length === 0
            ? 'Вы не успели дать ответ. Ожидаем следующий вопрос...'
            : timeLeft === 0
            ? 'Время вышло. Ответ принят!'
            : isMultiple
            ? 'Выберите варианты. Можно отправить ответ досрочно.'
            : 'Выберите вариант. Можно отправить ответ досрочно.'}
        </div>
      </div>
    </div>
  );
}