// CoverCacheService — download único de capas.
// A capa de cada jogo é baixada UMA vez (bytes reais) e guardada no
// IndexedDB do aparelho. Nas próximas aberturas não há nenhum download:
// a imagem sai do cache local. Se o jogo não tem capa em nenhuma fonte,
// marcamos "sem capa" para não ficar tentando baixar toda vez.

const DB_NAME = 'capivara-covers';
const DB_VERSION = 1;
const STORE = 'covers';
const MISSING_TTL_MS = 30 * 24 * 60 * 60 * 1000; // re-tenta capa ausente após 30 dias

interface CoverRecord {
  id: string;
  blob: Blob | null; // null = confirmado sem capa em todas as fontes
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Falha ao abrir IndexedDB'));
  });
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Falha na transação do cache de capas'));
    t.oncomplete = () => db.close();
    t.onerror = () => db.close();
  });
}

// ── URLs de objeto em memória (uma por jogo, reutilizada na sessão) ───────
const objectUrls = new Map<string, string>();

export const CoverCacheService = {
  /** Blob em cache, ou null se já foi confirmado que não há capa, ou undefined se nunca tentado. */
  async getCover(gameId: string): Promise<Blob | null | undefined> {
    try {
      const db = await openDb();
      const rec = await tx<CoverRecord | undefined>(db, 'readonly', (s) => s.get(gameId));
      if (!rec) return undefined;
      if (rec.blob === null) {
        // Sem capa: respeita o TTL antes de tentar de novo
        if (Date.now() - rec.updatedAt < MISSING_TTL_MS) return null;
        return undefined;
      }
      return rec.blob;
    } catch {
      return undefined; // sem IndexedDB: trata como "nunca tentado"
    }
  },

  async saveCover(gameId: string, blob: Blob): Promise<void> {
    try {
      const db = await openDb();
      await tx(db, 'readwrite', (s) => s.put({ id: gameId, blob, updatedAt: Date.now() } satisfies CoverRecord));
    } catch (e) {
      console.warn('[CoverCache] não consegui salvar a capa', e);
    }
  },

  async markMissing(gameId: string): Promise<void> {
    try {
      const db = await openDb();
      await tx(db, 'readwrite', (s) => s.put({ id: gameId, blob: null, updatedAt: Date.now() } satisfies CoverRecord));
    } catch (e) {
      console.warn('[CoverCache] não consegui marcar capa ausente', e);
    }
  },

  /** URL usável num <img> para o blob em cache (criada uma vez por jogo/sessão). */
  objectUrlFor(gameId: string, blob: Blob): string {
    const existing = objectUrls.get(gameId);
    if (existing) return existing;
    const url = URL.createObjectURL(blob);
    objectUrls.set(gameId, url);
    return url;
  },

  /** Esquece a URL de objeto de um jogo (usado antes de re-resolver a capa). */
  revokeObjectUrl(gameId: string): void {
    const url = objectUrls.get(gameId);
    if (url) {
      URL.revokeObjectURL(url);
      objectUrls.delete(gameId);
    }
  },
};
