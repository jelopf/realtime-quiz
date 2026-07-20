import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import QuizHeader from '../components/quiz-builder/QuizHeader';
import QuestionCard from '../components/quiz-builder/QuestionCard';

export default function CreateQuiz({ user, onOpenAuth, setActiveTab }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [questions, setQuestions] = useState([
    {
      id: Date.now(),
      question_text: '',
      image_url: '',
      has_image: false,
      is_multiple: false,
      duration_seconds: 30,
      options: ['', '', '', ''],
      correct_answers: [0],
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E1E3E6] rounded-2xl p-7 text-center shadow-xs">
          <h2 className="text-xl font-bold mb-2 text-[#000000]">Создание квизов</h2>
          <p className="text-sm text-[#818C99] mb-6">
            Чтобы создавать и сохранять свои квизы, необходимо войти в аккаунт.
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

  // --- Управление вопросами ---
  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: Date.now(),
        question_text: '',
        image_url: '',
        has_image: false,
        is_multiple: false,
        duration_seconds: 30,
        options: ['', '', '', ''],
        correct_answers: [0],
      },
    ]);
  };

  const removeQuestion = (qIndex) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, idx) => idx !== qIndex));
  };

  const updateQuestion = (qIndex, field, value) => {
    const updated = [...questions];
    updated[qIndex][field] = value;
    setQuestions(updated);
  };

  const updateOptionText = (qIndex, oIndex, text) => {
    const updated = [...questions];
    updated[qIndex].options[oIndex] = text;
    setQuestions(updated);
  };

  const addOption = (qIndex) => {
    const updated = [...questions];
    updated[qIndex].options.push('');
    setQuestions(updated);
  };

  const removeOption = (qIndex, oIndex) => {
    const updated = [...questions];
    if (updated[qIndex].options.length <= 2) return;
    updated[qIndex].options = updated[qIndex].options.filter((_, idx) => idx !== oIndex);
    updated[qIndex].correct_answers = [0];
    setQuestions(updated);
  };

  const toggleCorrectAnswer = (qIndex, oIndex) => {
    const updated = [...questions];
    const q = updated[qIndex];

    if (!q.is_multiple) {
      q.correct_answers = [oIndex];
    } else {
      if (q.correct_answers.includes(oIndex)) {
        if (q.correct_answers.length > 1) {
          q.correct_answers = q.correct_answers.filter((idx) => idx !== oIndex);
        }
      } else {
        q.correct_answers.push(oIndex);
      }
    }
    setQuestions(updated);
  };

  const getQuestionType = (q) => {
    if (q.has_image) {
      return q.is_multiple ? 'image_multiple' : 'image_single';
    }
    return q.is_multiple ? 'text_multiple' : 'text_single';
  };

  // --- Валидация и сохранение в Supabase ---
  const handleSaveQuiz = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Укажите название квиза');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim()) {
        setError(`Заполните текст вопроса №${i + 1}`);
        return;
      }
      if (q.has_image && !q.image_url.trim()) {
        setError(`Укажите ссылку на картинку в вопросе №${i + 1}`);
        return;
      }
      const emptyOpt = q.options.some((opt) => !opt.trim());
      if (emptyOpt) {
        setError(`Заполните все варианты ответов в вопросе №${i + 1}`);
        return;
      }
    }

    setLoading(true);

    try {
      const { data: quizData, error: quizError } = await supabase
        .from('quizzes')
        .insert([
          {
            title: title.trim(),
            description: description.trim(),
            creator_id: user.id,
          },
        ])
        .select()
        .single();

      if (quizError) throw quizError;

      const questionsToInsert = questions.map((q, idx) => ({
        quiz_id: quizData.id,
        question_text: q.question_text.trim(),
        question_type: getQuestionType(q),
        image_url: q.has_image ? q.image_url.trim() : null,
        options: q.options,
        correct_answers: q.correct_answers,
        duration_seconds: Number(q.duration_seconds),
        order_number: idx + 1,
      }));

      const { error: qError } = await supabase.from('questions').insert(questionsToInsert);

      if (qError) throw qError;

      alert('Квиз успешно сохранен!');
      setActiveTab('profile');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Ошибка при сохранении квиза');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 max-w-2xl w-full mx-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#000000]">Конструктор квиза</h1>
        <button
          onClick={handleSaveQuiz}
          disabled={loading}
          className="bg-[#0077FF] hover:bg-[#0066CC] active:bg-[#0055BB] text-white font-medium text-sm px-5 py-2.5 rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-xs"
        >
          {loading ? 'Сохранение...' : 'Опубликовать'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {/* Блок основной информации о квизе */}
      <QuizHeader
        title={title}
        setTitle={setTitle}
        description={description}
        setDescription={setDescription}
      />

      {/* Список вопросов */}
      <div className="space-y-4">
        {questions.map((q, qIndex) => (
          <QuestionCard
            key={q.id}
            q={q}
            qIndex={qIndex}
            totalQuestions={questions.length}
            onUpdateQuestion={updateQuestion}
            onRemoveQuestion={removeQuestion}
            onUpdateOptionText={updateOptionText}
            onAddOption={addOption}
            onRemoveOption={removeOption}
            onToggleCorrectAnswer={toggleCorrectAnswer}
          />
        ))}

        <button
          type="button"
          onClick={addQuestion}
          className="w-full bg-white border border-dashed border-[#0077FF] text-[#0077FF] hover:bg-[#E5F2FF] font-medium py-3.5 rounded-2xl transition-all cursor-pointer text-sm"
        >
          + Добавить еще вопрос
        </button>
      </div>
    </div>
  );
}