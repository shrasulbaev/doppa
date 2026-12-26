/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeProgress, newProgress } from './progress.ts';
import { progressKey, ProgressLog, type Remote, type Snapshot } from './sync.ts';
import type { Progress } from './types.ts';

function disk() {
  const files = new Map<string, string>();
  return {
    getItem: (key: string) => files.get(key) ?? null,
    setItem: (key: string, value: string) => { files.set(key, value); },
    removeItem: (key: string) => { files.delete(key); },
  };
}
const at = new Date('2026-12-26T12:00:00').getTime();
const first = { kind: 'level', id: 'kashgar-1', mistakes: 0, at } as const;
const second = { ...first, id: 'k1-2' };
const fresh = () => ({ ...newProgress('Алия', 'raihan'), heartsUpdatedAt: at - 1000 });
const start = () => ({ kind: 'import', value: fresh(), at } as const);
function server(): Remote {
  let progress: Progress | null = null, version = 0;
  const through = new Map<string, number>();
  return {
    async read(account, device) {
      assert.equal(account, 'a');
      return { version, progress, through: through.get(device) ?? 0 };
    },
    async write(account, device, seq, expected, p) {
      assert.equal(account, 'a');
      if (expected !== version || (through.get(device) ?? 0) >= seq) return 0;
      through.set(device, seq);
      progress = p;
      return ++version;
    },
  };
}

test('v1 переносится один раз, гость и два аккаунта имеют отдельные ключи', () => {
  const local = disk();
  local.setItem('doppa.progress.v1', JSON.stringify({ ...fresh(), unlockAll: true }));
  const guest = new ProgressLog(local, null);
  guest.change(first);
  assert.ok(!guest.progress?.unlockAll);
  assert.equal(local.getItem('doppa.progress.v1'), null);
  const a = new ProgressLog(local, 'a');
  assert.equal(a.progress, null);
  a.change({ kind: 'import', value: guest.progress!, at });
  a.change(second);
  assert.equal(new ProgressLog(local, 'b').progress, null);
  assert.equal(new ProgressLog(local, null).progress?.levels['k1-2'], undefined);
  a.forget();
  assert.equal(local.getItem(progressKey('a')), null);
  assert.ok(local.getItem(progressKey(null)));
});

test('повреждённое хранилище не подменяется новым профилем', () => {
  const local = disk();
  local.setItem(progressKey(null), 'broken');
  assert.throws(() => new ProgressLog(local, null));
  assert.equal(local.getItem(progressKey(null)), 'broken');
  const full = new ProgressLog({ ...local, setItem: () => { throw new Error('full'); } }, 'a');
  full.change(start());
  assert.equal(full.unsaved, true);
  assert.equal(full.progress?.name, 'Алия');
});

test('сбой чтения не создаёт профиль и не затирает локальные изменения', async () => {
  const a = new ProgressLog(disk(), 'a');
  a.change(start());
  const remote = server();
  await assert.rejects(a.sync({ ...remote, read: async () => { throw new Error('offline'); } }, true));
  await assert.rejects(a.sync({ ...remote, read: async () => ({} as Snapshot) }, true));
  assert.equal(a.pending, 1);
  assert.equal((await remote.read('a', '')).progress, null);
});

test('без сети и после перезапуска сохраняются письмо, ошибки, гранаты, цели и истории', async () => {
  const local = disk(), remote = server();
  const a = new ProgressLog(local, 'a');
  a.change(start());
  a.change(first);
  a.change({ ...second, id: 'w-trace-1', mistakes: 2 });
  a.change({ kind: 'heart', at });
  a.change({ kind: 'mistake', key: 'k1-2|мән', at });
  a.change({ kind: 'story', id: 'story', at });
  await assert.rejects(a.sync({ ...remote, write: async () => { throw new Error('offline'); } }));
  const b = new ProgressLog(local, 'a');
  assert.deepEqual(a.progress, b.progress);
  await b.sync(remote, true);
  const c = new ProgressLog(disk(), 'a');
  await c.sync(remote, true);
  assert.deepEqual(c.progress, a.progress);
  assert.equal(c.progress?.hearts, 4);
  assert.equal(c.progress?.day?.goal, true);
  assert.equal(c.progress?.levels['w-trace-1'].stars, 2);
  assert.equal(c.progress?.mistakes?.['k1-2|мән'], at);
  c.change({ kind: 'clear', key: 'k1-2|мән', at });
  await c.sync(remote);
  await b.sync(remote, true);
  assert.deepEqual(b.progress?.mistakes, {});
});

test('переподключение после потерянного ответа не дублирует награду', async () => {
  const local = disk(), remote = server();
  const a = new ProgressLog(local, 'a');
  a.change(start());
  a.change(first);
  await assert.rejects(a.sync({ ...remote, write: async (...args) => {
    await remote.write(...args);
    throw new Error('response lost');
  } }));
  const b = new ProgressLog(local, 'a');
  b.change({ kind: 'teacher', avatar: 'alim', at });
  await b.sync(remote, true);
  assert.equal(b.progress?.xp, 25);
  assert.equal(b.progress?.day?.repeats, 0);
  assert.equal(b.pending, 0);
  assert.equal(b.progress?.avatar, 'alim');
});

test('второе изменение во время записи отправляется строго после первого', async () => {
  const a = new ProgressLog(disk(), 'a'), remote = server();
  a.change(start());
  const one = a.sync(remote);
  a.change(first);
  assert.equal(one, a.sync(remote));
  await one;
  assert.equal((await remote.read('a', '')).version, 2);
  assert.equal(a.pending, 0);
  assert.ok(a.progress?.levels['kashgar-1']);
});

test('два телефона с одной версией сохраняют оба результата и расход абрикосов', async () => {
  const a = new ProgressLog(disk(), 'a'), b = new ProgressLog(disk(), 'a'), remote = server();
  a.change(start());
  a.change(first);
  a.change(second);
  a.change({ kind: 'heart', at });
  await a.sync(remote);
  await b.sync(remote, true);
  a.change({ kind: 'buy', at });
  b.change({ ...second, id: 'k1-3' });
  await a.sync(remote);
  await b.sync(remote);
  await a.sync(remote, true);
  assert.equal(a.progress?.xp, 55);
  assert.equal(a.progress?.hearts, 5);
  assert.deepEqual(a.progress, b.progress);
});

test('запоздавший ответ не восстанавливает удалённые данные', async () => {
  const local = disk(), a = new ProgressLog(local, 'a');
  a.change(start());
  const flight = a.sync(server());
  a.forget();
  await flight;
  assert.equal(local.getItem(progressKey('a')), null);
});

test('перенос к существующему профилю сохраняет лучшие звёзды и не удваивает награду', () => {
  const account = new ProgressLog(disk(), null);
  const guest = new ProgressLog(disk(), null);
  for (const log of [account, guest]) log.change(start());
  guest.change(first);
  account.change({ ...first, mistakes: 3 });
  account.change(second);
  const merged = mergeProgress(account.progress, guest.progress!);
  assert.equal(merged.levels['kashgar-1'].stars, 3);
  assert.equal(merged.levels['k1-2'].stars, 3);
  assert.equal(merged.xp, account.progress!.xp);
  assert.deepEqual(mergeProgress(merged, guest.progress!), merged);
});

test('активная сессия не отправляет без согласия старую копию без владельца', async () => {
  const local = disk(), remote = server();
  local.setItem('doppa.progress.v1', JSON.stringify({ ...fresh(), hearts: 2 }));
  const a = new ProgressLog(local, 'a');
  const guest = new ProgressLog(local, null);
  assert.equal(guest.progress?.hearts, 2);
  await a.sync(remote, true);
  assert.equal(a.progress, null);
  assert.equal((await remote.read('a', '')).progress, null);
  const oldProfile = { ...fresh(), heartsUpdatedAt: 0 };
  assert.equal(mergeProgress(oldProfile, guest.progress!).hearts, 2);
});

test('решение оставить гостя отдельно сохраняется после перезапуска до выхода', async () => {
  const local = disk(), remote = server();
  const guest = new ProgressLog(local, null);
  guest.change(start());
  guest.change(first);
  const a = new ProgressLog(local, 'a');
  a.keepGuestSeparate();
  a.change(start());
  await a.sync(remote, true);
  const restored = new ProgressLog(local, 'a');
  assert.equal(restored.separateGuest, true);
  assert.deepEqual(restored.progress?.levels, {});
  assert.equal(new ProgressLog(local, 'b').separateGuest, false);
  restored.forget();
  assert.equal(new ProgressLog(local, 'a').separateGuest, false);
  assert.deepEqual(new ProgressLog(local, null).progress, guest.progress);
});

test('два телефона забирают одну награду и покупают одну вещь без двойного начисления или списания', async () => {
  const a = new ProgressLog(disk(), 'a'), local = disk(), b = new ProgressLog(local, 'a'), remote = server();
  a.change(start());
  a.change(first);
  a.change(second);
  await a.sync(remote);
  await b.sync(remote, true);
  for (const log of [a, b]) {
    log.change({ kind: 'claim', id: 'perfect', date: '2026-12-26', at });
    log.change({ kind: 'purchase', id: 'sunset', at });
  }
  await a.sync(remote);
  const restored = new ProgressLog(local, 'a');
  await restored.sync(remote);
  await a.sync(remote, true);
  assert.deepEqual(restored.progress, a.progress);
  assert.equal(a.progress?.xp, 25);
  assert.deepEqual(a.progress?.journey?.owned, ['sunset']);
  assert.deepEqual(a.progress?.journey?.days?.['2026-12-26'].claimed, ['perfect']);
  assert.equal(a.progress?.journey?.days?.['2026-12-26'].spent, 40);
  assert.equal(restored.pending, 0);
});

test('при конкурирующих покупках повторная проверка остатка предотвращает перерасход', async () => {
  const a = new ProgressLog(disk(), 'a'), b = new ProgressLog(disk(), 'a'), remote = server();
  a.change(start());
  a.change(first);
  a.change(second);
  await a.sync(remote);
  await b.sync(remote, true);
  a.change({ kind: 'purchase', id: 'sunset', at });
  b.change({ kind: 'purchase', id: 'ruby', at });
  await a.sync(remote);
  await b.sync(remote);
  await a.sync(remote, true);
  assert.equal(a.progress?.xp, 20);
  assert.deepEqual(a.progress, b.progress);
  assert.deepEqual(b.progress?.journey?.owned, ['sunset']);
  assert.equal(b.progress?.journey?.frame, undefined);
});
