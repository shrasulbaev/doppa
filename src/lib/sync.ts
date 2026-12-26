import { applyChange, type Change } from './progress.ts';
import type { Progress } from './types';

export type Snapshot = { version: number; through: number; progress: Progress | null };
type Journal = { device: string; base: Snapshot; pending: Change[]; separateGuest?: boolean };
type Disk = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type Remote = {
  read: (account: string, device: string) => Promise<Snapshot>;
  write: (account: string, device: string, seq: number, version: number, p: Progress) => Promise<number>;
};

const legacyKey = 'doppa.progress.v1';
export const progressKey = (user: string | null) => 'doppa.progress.v2.' + (user ?? 'guest');

function isProgress(p: Progress | null): p is Progress {
  return !!p && typeof p.name === 'string' && ['alim', 'raihan'].includes(p.avatar) &&
    Number.isFinite(p.xp) && Number.isFinite(p.hearts) && Number.isFinite(p.heartsUpdatedAt) &&
    Number.isFinite(p.streak) && !!p.levels && !!p.stories;
}

function checkSnapshot(s: Snapshot) {
  if (!s || !Number.isSafeInteger(s.version) || !Number.isSafeInteger(s.through) || s.through < 0 ||
      !(s.version === 0 ? s.progress === null : s.version > 0 && isProgress(s.progress))) {
    throw new Error('Неполный ответ при загрузке прогресса');
  }
}

function replay(j: Journal) {
  return j.pending.reduce<Progress | null>((p, op) => applyChange(p, op).progress, j.base.progress);
}

export class ProgressLog {
  private journal: Journal;
  private disk: Disk;
  readonly owner: string | null;
  private flight: Promise<void> | null = null;
  private stopped = false;
  unsaved = false;
  progress: Progress | null;

  constructor(disk: Disk, owner: string | null, testMode = false) {
    this.disk = disk;
    this.owner = owner;
    const saved = disk.getItem(progressKey(owner));
    // Номер очереди только отличает подтверждения разных установок. Доступ проверяет auth.uid().
    this.journal = saved ? JSON.parse(saved) : {
      device: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
      base: { version: 0, through: 0, progress: null }, pending: [],
    };
    const j = this.journal;
    if (!Array.isArray(j.pending) || !j.device) throw new Error('Повреждён журнал');
    if (owner) checkSnapshot(j.base);
    this.progress = replay(j);
    if (this.progress !== null && !isProgress(this.progress)) throw new Error('Повреждён профиль');
    if (!testMode && this.progress?.unlockAll) this.progress = { ...this.progress, unlockAll: false };
    // В v1 нет идентификатора владельца. Перенос в аккаунт требует подтверждения.
    const old = !owner && !saved && disk.getItem(legacyKey);
    if (old) {
      const value = JSON.parse(old) as Progress;
      if (!isProgress(value)) throw new Error('Повреждена локальная копия');
      if (!testMode) delete value.unlockAll;
      this.change({ kind: 'import', value, at: Date.now() });
      if (this.unsaved) throw new Error('Не удалось перенести профиль');
      disk.removeItem(legacyKey);
    }
  }

  get pending() { return this.journal.pending.length; }

  get separateGuest() { return this.journal.separateGuest === true; }

  keepGuestSeparate() {
    this.journal.separateGuest = true;
    this.persist();
  }

  persist() {
    try {
      this.disk.setItem(progressKey(this.owner), JSON.stringify(this.journal));
      this.unsaved = false;
    } catch {
      this.unsaved = true;
    }
  }

  change(op: Change) {
    if (this.stopped || (this.owner && op.kind === 'test')) throw new Error('Профиль недоступен');
    if (this.owner && op.kind === 'import') {
      const { unlockAll: _test, ...value } = op.value;
      op = { ...op, value };
    }
    const result = applyChange(this.progress, op);
    if (this.progress === result.progress) return { changed: false, reward: result.reward };
    this.progress = result.progress;
    if (this.owner) this.journal.pending.push(op);
    else this.journal.base.progress = this.progress;
    this.persist();
    return { changed: true, reward: result.reward };
  }

  private accept(snapshot: Snapshot) {
    checkSnapshot(snapshot);
    const j = this.journal;
    if (snapshot.version < j.base.version || snapshot.through < j.base.through) {
      throw new Error('Версия сервера старше локальной копии');
    }
    const pending = j.pending.slice(snapshot.through - j.base.through);
    const next = { ...j, base: snapshot, pending };
    const p = replay(next);
    this.journal = next;
    this.progress = p;
    this.persist();
  }

  /** Единственная запись в полёте. Изменения во время запроса остаются в хвосте. */
  sync(remote: Remote, refresh = false): Promise<void> {
    if (this.flight) return this.flight;
    const account = this.owner;
    if (!account || this.stopped) return Promise.resolve();
    const run = async () => {
      let conflicts = 0;
      do {
        if (refresh) {
          const current = await remote.read(account, this.journal.device);
          if (this.stopped) return;
          this.accept(current);
          refresh = false;
        }
        if (!this.pending || !this.progress || this.stopped) break;
        const { base, device } = this.journal;
        const seq = base.through + this.pending;
        const sent = this.progress;
        const version = await remote.write(account, device, seq, base.version, sent);
        if (this.stopped) return;
        if (version === 0) {
          if (++conflicts > 3) throw new Error('Профиль одновременно меняется на другом устройстве');
          refresh = true;
        } else {
          if (!(version > base.version)) throw new Error('Нет подтверждения записи');
          this.accept({ version, through: seq, progress: sent });
        }
      } while (this.pending);
    };
    this.flight = run().finally(() => { this.flight = null; });
    return this.flight;
  }

  stop() { this.stopped = true; }
  forget() {
    this.stop();
    this.disk.removeItem(progressKey(this.owner));
  }
}
