import { supabase } from '../supabaseClient';

export const roomService = {
  generateRoomCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async createRoom(quizId) {
    const roomCode = this.generateRoomCode();

    const { data: room, error } = await supabase
      .from('rooms')
      .insert([
        {
          quiz_id: quizId,
          room_code: roomCode,
          status: 'waiting',
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Ошибка при создании комнаты в Supabase:', error);
      throw error;
    }

    return room;
  },

  async getParticipants(roomId) {
    const { data, error } = await supabase
      .from('participants')
      .select('*')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  subscribeToParticipants(roomId, onParticipantsChange) {
    const channel = supabase
      .channel(`participants_channel_${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          const freshList = await this.getParticipants(roomId);
          onParticipantsChange(freshList);
        }
      )
      .subscribe();

    return channel;
  },

  subscribeToRoomStatus(roomId, onStatusChange) {
    const channel = supabase
      .channel(`room_status_channel_${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new && payload.new.status) {
            onStatusChange(payload.new.status);
          }
        }
      )
      .subscribe();

    return channel;
  },

  async leaveRoom(participantId) {
    if (!participantId) return;
    const { error } = await supabase
      .from('participants')
      .delete()
      .eq('id', participantId);

    if (error) console.error('Ошибка при удалении участника:', error);
  },

  leaveRoomBeacon(participantId) {
    if (!participantId) return;
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) return;

    const url = `${supabaseUrl}/rest/v1/participants?id=eq.${participantId}`;

    fetch(url, {
      method: 'DELETE',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      },
      keepalive: true,
    }).catch(() => {});
  },

  async cancelRoom(roomId) {
    if (!roomId) return;
    const { error } = await supabase
      .from('rooms')
      .update({ status: 'cancelled' })
      .eq('id', roomId);

    if (error) {
      console.error('Ошибка отмены комнаты:', error);
      throw error;
    }
  },

  cancelRoomBeacon(roomId) {
    if (!roomId) return;
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) return;

    const url = `${supabaseUrl}/rest/v1/rooms?id=eq.${roomId}`;

    fetch(url, {
      method: 'PATCH',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'cancelled' }),
      keepalive: true,
    }).catch(() => {});
  },

  async getRoomByCode(code) {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('room_code', code.trim())
      .eq('status', 'waiting')
      .single();

    if (error) {
      throw new Error('Комната не найдена или игра уже началась');
    }
    return data;
  },

  async joinRoom(roomId, nickname) {
    const { data, error } = await supabase
      .from('participants')
      .insert([
        {
          room_id: roomId,
          nickname: nickname.trim(),
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getRoomById(roomId) {
    if (!roomId) return null;
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', roomId)
      .maybeSingle();

    if (error) {
      console.error('Ошибка получения комнаты по ID:', error);
      return null;
    }
    return data;
  },

  /**
   * Начать игру (перевести комнату в статус 'playing')
   */
  async startGame(roomId, firstQuestionId) {
    if (!roomId) return;
    const { error } = await supabase
      .from('rooms')
      .update({
        status: 'playing',
        current_question_id: firstQuestionId || null,
      })
      .eq('id', roomId);

    if (error) {
      console.error('Ошибка при запуске игры:', error);
      throw error;
    }
  },

  /**
   * Получить вопросы викторины по quiz_id в правильном порядке
   */
  async getQuizQuestions(quizId) {
    if (!quizId) return [];
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('quiz_id', quizId)
      .order('order_number', { ascending: true });

    if (error) {
      console.error('Ошибка загрузки вопросов:', error);
      throw error;
    }
    return data || [];
  },

  /**
   * Подписка на обновление данных комнаты
   */
  subscribeToRoom(roomId, onRoomUpdate) {
    const channel = supabase
      .channel(`room_data_channel_${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new) {
            onRoomUpdate(payload.new);
          }
        }
      )
      .subscribe();

    return channel;
  },
};