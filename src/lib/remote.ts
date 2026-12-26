import { supabase } from './supabase';
import type { Remote } from './sync';

// Не смешиваем «аккаунт новый» с ошибкой сети или несовместимой схемой.
async function call(name: string, args: Record<string, unknown>) {
  if (!supabase) throw new Error('Сервер не подключён');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const { data, error } = await supabase.rpc(name, args).abortSignal(controller.signal);
    if (error) throw error;
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const remote: Remote = {
  read: (account_id, device) => call('read_progress', { account_id, device }),
  write: (account_id, device, seq, expected, payload) =>
    call('save_progress', { account_id, device, seq, expected, payload }),
};
