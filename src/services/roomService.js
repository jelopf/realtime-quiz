import { supabase } from '../supabaseClient';

/**
 * Сервис для работы с игровыми комнатами (Rooms)
 */
export const roomService = {
  /**
   * Генерация 6-значного уникального PIN-кода для комнаты
   */
  generateRoomCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  /**
   * Создание новой игровой комнаты для квиза
   * @param {string} quizId - ID квиза
   */
  async createRoom(quizId) {
    const roomCode = this.generateRoomCode();

    // Соответствует колонкам: quiz_id, room_code, status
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

  /**
   * Получить текущих участников комнаты
   */
  async getParticipants(roomId) {
    const { data, error } = await supabase
      .from('participants')
      .select('*')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  /**
   * Подписка на добавление новых участников в реальном времени
   */
  subscribeToParticipants(roomId, onNewParticipant) {
    const channel = supabase
      .channel(`room_participants_${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'participants',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          onNewParticipant(payload.new);
        }
      )
      .subscribe();

    return channel;
  },

  /**
   * Найти активную комнату по 6-значному коду
   */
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

  /**
   * Присоединиться к комнате
   */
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
};