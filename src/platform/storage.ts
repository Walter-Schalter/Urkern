/** Spielstände in IndexedDB: laufender Stand plus rollierende Kopien. Nichts wird still gelöscht. */
const DB = 'urkern', STORE = 'stand';
export interface Slot { key: string; time: number; text: string; note?: string }
let db: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  return (db ??= new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE, { keyPath: 'key' }); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; r.result.onclose = () => { db = null; }; ok(r.result); };
    r.onerror = () => { db = null; no(r.error ?? new Error('IndexedDB')); };
  }));
}
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  // Der Browser darf die Verbindung jederzeit schließen: dann einmal frisch öffnen
  try { return await once(await open(), mode, f); } catch { db = null; return once(await open(), mode, f); }
}
function once<T>(d: IDBDatabase, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return new Promise((ok, no) => {
    const t = d.transaction(STORE, mode); const r = f(t.objectStore(STORE));
    t.oncomplete = () => ok(r ? r.result : undefined); t.onerror = () => no(t.error); t.onabort = () => no(t.error ?? new Error('Abbruch'));
  });
}
export const readSlot = (key: string): Promise<Slot | undefined> => run<Slot>('readonly', (s) => s.get(key) as IDBRequest<Slot>);
export const allSlots = async (): Promise<Slot[]> => (await run<Slot[]>('readonly', (s) => s.getAll() as IDBRequest<Slot[]>)) ?? [];

/** Laufenden Stand schreiben; alle 10 min, stündlich und täglich eine Kopie */
export async function writeMain(text: string, now: number): Promise<void> {
  await run('readwrite', (s) => {
    s.put({ key: 'aktuell', time: now, text } satisfies Slot);
    const roll = (name: string, every: number, n: number): void => {
      const i = Math.floor(now / every) % n, key = `${name}-${i}`, r = s.get(key) as IDBRequest<Slot | undefined>;
      r.onsuccess = () => { if (!r.result || Math.abs(now - r.result.time) >= every) s.put({ key, time: now, text } satisfies Slot); };
    };
    roll('kurz', 600e3, 3); roll('stunde', 3600e3, 3); roll('tag', 86400e3, 4);
  });
}
/** Sicherung mit eigenem Namen (vor Import, vor Update, kaputter Stand) */
export const writeCopy = async (key: string, text: string, now: number, note: string): Promise<void> => { await run('readwrite', (s) => { s.put({ key, time: now, text, note } satisfies Slot); }); };
/** Sicherung vor einem Import: fünf Plätze, der älteste wird ersetzt */
export async function writeImportCopy(text: string, now: number): Promise<void> {
  const have = new Map((await allSlots()).map((s) => [s.key, s.time])); let key = 'vor-import-0', best = Infinity;
  for (let i = 0; i < 5; i++) { const t = have.get('vor-import-' + i) ?? -1; if (t < best) { best = t; key = 'vor-import-' + i; } }
  await writeCopy(key, text, now, 'Vor dem Laden');
}
export const persist = async (): Promise<boolean> => { try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; } };

/** Nur ein Fenster spielt. Liefert true, wenn dieses Fenster darf. */
export function takeLock(onLost: () => void): Promise<boolean> {
  if (!navigator.locks) return Promise.resolve(true);
  return new Promise((ok) => {
    navigator.locks.request('urkern-spiel', { ifAvailable: true }, (l) => {
      if (!l) { ok(false); return; }
      ok(true); return new Promise<void>(() => { /* bis das Fenster schließt */ });
    }).catch(() => onLost());
  });
}
/** Warten, bis das andere Fenster zu ist */
export const waitLock = (): Promise<void> => new Promise((ok) => { void navigator.locks.request('urkern-spiel', () => { ok(); return new Promise<void>(() => { /* halten */ }); }); });
