import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { roomService } from '../services/roomService';

export default function LeaderboardPage({ room, player, isHost, onExit }) {
  const [leaderboard, setLeaderboard] = useState([]);
  const [userReview, setUserReview] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchFinalData() {
      try {
        setLoading(true);

        const [participantsData, questionsData] = await Promise.all([
          roomService.getParticipants(room.id),
          roomService.getQuizQuestions(room.quiz_id),
        ]);

        const { data: allAnswers, error: answersErr } = await supabase
          .from('answers')
          .select('*')
          .eq('room_id', room.id);

        if (answersErr) throw answersErr;

        // 1. Подсчёт очков участников
        const calculatedLeaderboard = participantsData.map((p) => {
          const pAnswers = (allAnswers || []).filter((a) => a.participant_id === p.id);

          let score = 0;
          pAnswers.forEach((ans) => {
            const question = questionsData.find((q) => q.id === ans.question_id);
            if (!question) return;

            if (checkIsCorrect(ans.selected_options, question)) {
              score += 1;
            }
          });

          return {
            id: p.id,
            nickname: p.nickname,
            score,
          };
        });

        calculatedLeaderboard.sort((a, b) => b.score - a.score);
        setLeaderboard(calculatedLeaderboard);

        if (!isHost && player?.id) {
          const myAnswers = (allAnswers || []).filter((a) => a.participant_id === player.id);

          const review = questionsData.map((q, idx) => {
            const myAns = myAnswers.find((a) => a.question_id === q.id);
            const userOptions = parseIndexes(myAns?.selected_options);
            const correctOptions = getCorrectOptionIndexes(q);
            const isCorrect = myAns ? checkIsCorrect(userOptions, q) : false;

            return {
              index: idx + 1,
              questionText: q.question_text,
              options: Array.isArray(q.options) ? q.options : [],
              userOptions,
              correctOptions,
              isCorrect,
              answered: !!myAns,
            };
          });

          setUserReview(review);
        }
      } catch (err) {
        console.error('Ошибка загрузки результатов:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchFinalData();
  }, [room.id, room.quiz_id, player?.id, isHost]);

  function parseIndexes(rawOptions) {
    if (!rawOptions) return [];
    const arr = Array.isArray(rawOptions) ? rawOptions : [rawOptions];
    return arr.map((val) => Number(val)).filter((val) => !isNaN(val));
  }

  function getCorrectOptionIndexes(question) {
    return parseIndexes(question.correct_answers);
    }

  function checkIsCorrect(userSelected, question) {
    const userIndexes = parseIndexes(userSelected);
    const correctIndexes = parseIndexes(question.correct_answers);

    if (userIndexes.length !== correctIndexes.length) {
        return false;
    }

    const sortedUser = [...userIndexes].sort((a, b) => a - b);
    const sortedCorrect = [...correctIndexes].sort((a, b) => a - b);

    return sortedUser.every(
        (value, index) => value === sortedCorrect[index]
    );
    }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <span className="text-[#818C99] text-sm">Подводим итоги квиза...</span>
      </div>
    );
  }

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 flex flex-col justify-between space-y-8">
      <div className="space-y-8">
        {/* Заголовок */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-[#000000]">Итоги игры</h1>
          <p className="text-sm text-[#818C99]">
            {isHost ? 'Результаты участников' : 'Поздравляем с завершением!'}
          </p>
        </div>

        {/* Подиум */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-2">
          {/* 2 место */}
          <div className="flex flex-col items-center">
            {top3[1] ? (
              <>
                <span className="text-xs font-semibold text-[#818C99] mb-1.5 bg-[#F5F5F7] px-2.5 py-0.5 rounded-md">
                  2 место
                </span>
                <div className="w-full bg-white border border-[#E1E3E6] rounded-2xl p-3 sm:p-4 text-center shadow-xs">
                  <div className="font-semibold text-sm sm:text-base truncate text-[#000000]">
                    {top3[1].nickname}
                  </div>
                  <div className="text-xs text-[#0077FF] font-medium mt-1">
                    {top3[1].score} очк.
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full h-20 bg-[#F5F5F7] rounded-2xl border border-dashed border-[#E1E3E6]" />
            )}
          </div>

          {/* 1 место */}
          <div className="flex flex-col items-center -translate-y-2">
            {top3[0] ? (
              <>
                <span className="text-xs font-bold text-[#0077FF] mb-1.5 bg-[#E5F2FF] px-3 py-0.5 rounded-md">
                  1 место
                </span>
                <div className="w-full bg-[#E5F2FF] border border-[#0077FF] rounded-2xl p-4 sm:p-5 text-center shadow-xs">
                  <div className="font-bold text-base sm:text-lg truncate text-[#0077FF]">
                    {top3[0].nickname}
                  </div>
                  <div className="text-sm text-[#0077FF] font-semibold mt-1">
                    {top3[0].score} очк.
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full h-24 bg-[#F5F5F7] rounded-2xl border border-dashed border-[#E1E3E6]" />
            )}
          </div>

          {/* 3 место */}
          <div className="flex flex-col items-center">
            {top3[2] ? (
              <>
                <span className="text-xs font-semibold text-[#818C99] mb-1.5 bg-[#F5F5F7] px-2.5 py-0.5 rounded-md">
                  3 место
                </span>
                <div className="w-full bg-white border border-[#E1E3E6] rounded-2xl p-3 sm:p-4 text-center shadow-xs">
                  <div className="font-semibold text-sm sm:text-base truncate text-[#000000]">
                    {top3[2].nickname}
                  </div>
                  <div className="text-xs text-[#0077FF] font-medium mt-1">
                    {top3[2].score} очк.
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full h-20 bg-[#F5F5F7] rounded-2xl border border-dashed border-[#E1E3E6]" />
            )}
          </div>
        </div>

        {/* Таблица участников от 4 места */}
        {rest.length > 0 && (
          <div className="bg-white border border-[#E1E3E6] rounded-2xl p-4 space-y-1">
            <h3 className="text-xs font-semibold text-[#818C99] uppercase tracking-wider mb-2 px-1">
              Таблица лидеров
            </h3>
            {rest.map((item, idx) => (
              <div
                key={item.id}
                className="flex justify-between items-center py-2 px-3 hover:bg-[#F5F5F7] rounded-xl transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-semibold text-[#818C99] w-5">
                    {idx + 4}.
                  </span>
                  <span className="font-medium text-sm text-[#000000]">
                    {item.nickname}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#0077FF]">
                  {item.score} баллов
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Ответы игрока */}
        {!isHost && userReview.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-[#E1E3E6]">
            <h2 className="text-lg font-bold text-[#000000]">
              Разбор ваших ответов
            </h2>

            <div className="space-y-4">
              {userReview.map((rev) => (
                <div
                  key={rev.index}
                  className="bg-white border border-[#E1E3E6] rounded-2xl p-5 space-y-3 shadow-xs"
                >
                  <div className="font-semibold text-base text-[#000000]">
                    {rev.index}. {rev.questionText}
                  </div>

                  {!rev.answered && (
                    <p className="text-xs text-red-500 font-medium">
                      Вы не успели дать ответ
                    </p>
                  )}

                  <div className="space-y-2 pt-1">
                    {rev.options.map((opt, oIdx) => {
                      const optText =
                        typeof opt === 'string' ? opt : opt.text || opt.title;

                      // Сравниваем строго как числа
                      const isUserChoice = rev.userOptions.includes(oIdx);
                      const isRightOption = rev.correctOptions.includes(oIdx);

                      let optionStyle =
                        'bg-[#F5F5F7] border-transparent text-[#818C99]';

                      if (isRightOption) {
                        optionStyle =
                          'bg-green-50 border-green-200 text-green-700 font-medium';
                      } else if (isUserChoice && !isRightOption) {
                        optionStyle =
                          'bg-red-50 border-red-200 text-red-600 font-medium';
                      }

                      return (
                        <div
                          key={oIdx}
                          className={`p-3 rounded-xl border text-sm flex items-center justify-between ${optionStyle}`}
                        >
                          <span>{optText}</span>
                          {isRightOption && (
                            <span className="text-xs font-semibold text-green-700">
                              Правильный ответ
                            </span>
                          )}
                          {!isRightOption && isUserChoice && (
                            <span className="text-xs font-semibold text-red-600">
                              Ваш выбор
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Кнопка выхода */}
      <div className="pt-6">
        <button
          onClick={onExit}
          className="w-full bg-[#0077FF] hover:bg-[#0066CC] text-[#FFFFFF] font-medium py-3.5 rounded-xl transition-all cursor-pointer"
        >
          Выйти на главную
        </button>
      </div>
    </div>
  );
}