export type StorageArea = 'local' | 'session';

const STORAGE_SYNC_EVENT = 'wacoldo:storage-sync';

export interface StorageChangeDetail {
  clave: string;
  area: StorageArea;
}

function getStorage(area: StorageArea): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return area === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function emitirCambioStorage(clave: string, area: StorageArea): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent<StorageChangeDetail>(STORAGE_SYNC_EVENT, {
        detail: { clave, area },
      })
    );
  } catch {
    // Ignorar en entornos sin soporte de CustomEvent
  }
}

export function leerJSON<T>(clave: string, respaldo: T, area: StorageArea = 'local'): T {
  const storage = getStorage(area);
  if (!storage) return respaldo;

  try {
    const valor = storage.getItem(clave);
    return valor ? (JSON.parse(valor) as T) : respaldo;
  } catch {
    return respaldo;
  }
}

export function guardarJSON(clave: string, valor: unknown, area: StorageArea = 'local'): boolean {
  const storage = getStorage(area);
  if (!storage) return false;

  try {
    const serializado = JSON.stringify(valor);
    const actual = storage.getItem(clave);
    storage.setItem(clave, serializado);
    if (actual !== serializado) {
      emitirCambioStorage(clave, area);
    }
    return true;
  } catch {
    return false;
  }
}

export function eliminarClave(clave: string, area: StorageArea = 'local'): boolean {
  const storage = getStorage(area);
  if (!storage) return false;

  try {
    const existia = storage.getItem(clave) !== null;
    storage.removeItem(clave);
    if (existia) {
      emitirCambioStorage(clave, area);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Permite suscribirse de manera reactiva a cambios en una o varias claves de almacenamiento,
 * tanto dentro de la misma pestaña (vía evento interno) como entre múltiples pestañas del navegador.
 */
export function suscribirCambiosStorage(
  claves: string | string[],
  callback: (clave: string) => void
): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const conjuntoClaves = new Set(Array.isArray(claves) ? claves : [claves]);

  const handleStorageNativo = (event: StorageEvent) => {
    if (event.key && conjuntoClaves.has(event.key)) {
      callback(event.key);
    }
  };

  const handleStorageInterno = (event: Event) => {
    const customEvent = event as CustomEvent<StorageChangeDetail>;
    const clave = customEvent.detail?.clave;
    if (clave && conjuntoClaves.has(clave)) {
      callback(clave);
    }
  };

  window.addEventListener('storage', handleStorageNativo);
  window.addEventListener(STORAGE_SYNC_EVENT, handleStorageInterno);

  return () => {
    window.removeEventListener('storage', handleStorageNativo);
    window.removeEventListener(STORAGE_SYNC_EVENT, handleStorageInterno);
  };
}
