// A list kept in the account with a local copy (spec 5.6): shows the copy at
// once, then the account; changes show at once and are undone when refused.
// Storage and server are passed in, so this runs under `node --test`.

type ServerError = { message: string } | null;

export interface AccountServer<T, C> {
  load(): Promise<{ data: T[] | null; error: ServerError }>;
  save(change: C): Promise<{ error: ServerError }>;
}

export interface AccountState<T> {
  /** `error`: the account could not be read and there is no local copy to show. */
  status: 'loading' | 'ready' | 'error';
  value: T[];
}

export interface AccountStore<C> {
  open(): Promise<void>;
  refresh(): Promise<void>;
  /** A message for the user when the change was not saved, or null. */
  change(change: C): Promise<string | null>;
  /** Stops showing and keeping answers (sign out, or another list). */
  close(): void;
}

export interface CopyStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

const SAVE_FAILED = 'Não foi possível guardar. Verifica a ligação e tenta de novo.';

export function createAccountStore<T, C>(options: AccountServer<T, C> & {
  key: string;
  storage: CopyStorage;
  empty: T[];
  apply: (list: T[], change: C) => T[];
  onChange: (state: AccountState<T>) => void;
}): AccountStore<C> {
  const { key, storage, load, save, apply, onChange } = options;
  let status: AccountState<T>['status'] = 'loading';
  // What the account is known to have; unsaved changes are applied on top, so
  // undoing a refused one is just dropping it.
  let saved = options.empty;
  let pending: { change: C }[] = [];
  let savedCount = 0;
  let closed = false;
  let queue: Promise<unknown> = Promise.resolve();

  function show() {
    if (!closed) onChange({ status, value: pending.reduce((list, p) => apply(list, p.change), saved) });
  }

  async function keepCopy() {
    // Losing the copy only costs a slower start, so a full phone is not an error here.
    if (!closed) await storage.setItem(key, JSON.stringify(saved)).catch(() => {});
  }

  async function readCopy(): Promise<T[] | null> {
    try {
      const list = JSON.parse((await storage.getItem(key)) ?? 'null');
      return Array.isArray(list) ? list : null;
    } catch {
      return null;
    }
  }

  async function refresh(): Promise<void> {
    if (status === 'error') {
      status = 'loading';
      show();
    }
    const before = savedCount;
    const { data, error } = await load().catch((e) => ({ data: null, error: e as ServerError }));
    if (closed) return;
    // This answer may be older than a change saved meanwhile: read again.
    if (savedCount !== before) return refresh();
    if (error || !data) {
      if (status === 'ready') return;
      status = 'error';
      show();
      return;
    }
    saved = data;
    status = 'ready';
    show();
    await keepCopy();
  }

  return {
    refresh,
    async open() {
      const copy = await readCopy();
      if (copy && status === 'loading' && !closed) {
        saved = copy;
        status = 'ready';
        show();
      }
      await refresh();
    },
    async change(change) {
      if (status !== 'ready') return SAVE_FAILED;
      const item = { change };
      pending = [...pending, item];
      show();
      // One at a time, so the account ends with the last change made.
      const saving = queue.then(() => save(change)).catch((e) => ({ error: e as ServerError }));
      queue = saving;
      const { error } = await saving;
      pending = pending.filter((p) => p !== item);
      if (!error) {
        saved = apply(saved, change);
        savedCount++;
      }
      show();
      if (error) return SAVE_FAILED;
      await keepCopy();
      return null;
    },
    close() {
      closed = true;
    },
  };
}
