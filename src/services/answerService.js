import { supabase } from '../supabaseClient';

export const answerService = {
  async submitAnswer({ roomId, participantId, questionId, selectedOptions }) {
    const { data, error } = await supabase
      .from('answers')
      .insert({
        room_id: roomId,
        participant_id: participantId,
        question_id: questionId,
        selected_options: selectedOptions,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getUserAnswer({ roomId, participantId, questionId }) {
    const { data, error } = await supabase
      .from('answers')
      .select('*')
      .eq('room_id', roomId)
      .eq('participant_id', participantId)
      .eq('question_id', questionId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  calculateTimeLeft(activeUntil) {
    if (!activeUntil) return 0;
    const diff = Math.ceil((new Date(activeUntil).getTime() - new Date().getTime()) / 1000);
    return diff > 0 ? diff : 0;
  }
};