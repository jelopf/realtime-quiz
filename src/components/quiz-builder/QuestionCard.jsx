import React from 'react';

export default function QuestionCard({
  q,
  qIndex,
  totalQuestions,
  onUpdateQuestion,
  onRemoveQuestion,
  onUpdateOptionText,
  onAddOption,
  onRemoveOption,
  onToggleCorrectAnswer,
}) {
  return (
    <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 space-y-5 shadow-xs relative">
      {/* Шапка вопроса */}
      <div className="flex items-center justify-between border-b border-[#E1E3E6] pb-3">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#E5F2FF] text-[#0077FF] font-bold text-sm flex items-center justify-center">
            {qIndex + 1}
          </span>
          <span className="text-sm font-bold text-[#000000]">Вопрос</span>
        </div>

        {totalQuestions > 1 && (
          <button
            type="button"
            onClick={() => onRemoveQuestion(qIndex)}
            className="text-xs font-medium text-red-500 hover:text-red-700 transition-colors cursor-pointer"
          >
            Удалить
          </button>
        )}
      </div>

      {/* Текст вопроса */}
      <div>
        <label className="block text-xs font-semibold text-[#818C99] mb-1.5">
          Текст вопроса <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          placeholder="Что из этого относится к...?"
          value={q.question_text}
          onChange={(e) => onUpdateQuestion(qIndex, 'question_text', e.target.value)}
          className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3 text-sm font-medium text-[#000000] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
        />
      </div>

      {/* Добавление картинки */}
      <div>
        {!q.has_image ? (
          <button
            type="button"
            onClick={() => onUpdateQuestion(qIndex, 'has_image', true)}
            className="text-xs text-[#0077FF] font-medium hover:underline cursor-pointer flex items-center gap-1"
          >
            + Добавить картинку к вопросу
          </button>
        ) : (
          <div className="space-y-1.5 bg-[#F5F5F7] p-3 rounded-xl border border-[#E1E3E6]">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#818C99]">
                Ссылка на картинку <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  onUpdateQuestion(qIndex, 'has_image', false);
                  onUpdateQuestion(qIndex, 'image_url', '');
                }}
                className="text-xs text-red-500 hover:underline cursor-pointer"
              >
                Убрать картинку
              </button>
            </div>
            <input
              type="url"
              placeholder="https://example.com/image.png"
              value={q.image_url}
              onChange={(e) => onUpdateQuestion(qIndex, 'image_url', e.target.value)}
              className="w-full bg-white border border-[#E1E3E6] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#0077FF]"
            />
          </div>
        )}
      </div>

      {/* Панель настроек (тип выбора и время) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div>
          <label className="block text-xs font-semibold text-[#818C99] mb-1.5">
            Тип выбора
          </label>
          <div className="grid grid-cols-2 bg-[#F5F5F7] p-1 rounded-xl border border-[#E1E3E6]">
            <button
              type="button"
              onClick={() => {
                onUpdateQuestion(qIndex, 'is_multiple', false);
                onUpdateQuestion(qIndex, 'correct_answers', [0]);
              }}
              className={`py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                !q.is_multiple
                  ? 'bg-white text-[#000000] shadow-xs'
                  : 'text-[#818C99] hover:text-[#000000]'
              }`}
            >
              Один ответ
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateQuestion(qIndex, 'is_multiple', true);
                onUpdateQuestion(qIndex, 'correct_answers', [0]);
              }}
              className={`py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                q.is_multiple
                  ? 'bg-white text-[#000000] shadow-xs'
                  : 'text-[#818C99] hover:text-[#000000]'
              }`}
            >
              Несколько
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#818C99] mb-1.5">
            Время на ответ
          </label>
          <select
            value={q.duration_seconds}
            onChange={(e) => onUpdateQuestion(qIndex, 'duration_seconds', Number(e.target.value))}
            className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-3 py-2 text-xs font-medium text-[#000000] focus:outline-none focus:border-[#0077FF] cursor-pointer"
          >
            <option value={10}>10 секунд</option>
            <option value={15}>15 секунд</option>
            <option value={30}>30 секунд</option>
            <option value={45}>45 секунд</option>
            <option value={60}>60 секунд</option>
          </select>
        </div>
      </div>

      {/* Варианты ответов */}
      <div className="space-y-2.5 pt-2">
        <label className="block text-xs font-semibold text-[#818C99]">
          Варианты ответов <span className="text-red-500">*</span>{' '}
          <span className="font-normal text-[#818C99]">(отметьте верный)</span>
        </label>

        {q.options.map((optText, oIndex) => {
          const isChecked = q.correct_answers.includes(oIndex);
          return (
            <div key={oIndex} className="flex items-center gap-2.5">
              <input
                type={q.is_multiple ? 'checkbox' : 'radio'}
                name={`correct-${q.id}`}
                checked={isChecked}
                onChange={() => onToggleCorrectAnswer(qIndex, oIndex)}
                className="w-4 h-4 text-[#0077FF] cursor-pointer accent-[#0077FF]"
              />
              <input
                type="text"
                placeholder={`Вариант ${oIndex + 1}`}
                value={optText}
                onChange={(e) => onUpdateOptionText(qIndex, oIndex, e.target.value)}
                className="flex-1 bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-3.5 py-2.5 text-xs text-[#000000] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
              />
              {q.options.length > 2 && (
                <button
                  type="button"
                  onClick={() => onRemoveOption(qIndex, oIndex)}
                  className="text-[#818C99] hover:text-red-500 p-1 text-sm font-bold cursor-pointer transition-colors"
                >
                  ✕
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => onAddOption(qIndex)}
          className="text-xs text-[#0077FF] font-medium hover:underline pt-1 cursor-pointer block"
        >
          + Добавить вариант ответа
        </button>
      </div>
    </div>
  );
}