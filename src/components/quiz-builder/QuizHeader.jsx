import React from 'react';

export default function QuizHeader({ title, setTitle, description, setDescription }) {
  return (
    <div className="bg-white border border-[#E1E3E6] rounded-2xl p-6 space-y-4 shadow-xs">
      <div>
        <label className="block text-xs font-semibold text-[#818C99] mb-1.5">
          Название квиза <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          placeholder="Например: Викторина по рок-музыке"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-3 text-sm font-medium text-[#000000] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#818C99] mb-1.5">
          Описание
        </label>
        <textarea
          rows={2}
          placeholder="Коротко о чем квиз..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-[#F5F5F7] border border-[#E1E3E6] rounded-xl px-4 py-2.5 text-sm text-[#000000] focus:outline-none focus:border-[#0077FF] focus:bg-white transition-all resize-none"
        />
      </div>
    </div>
  );
}