export async function requestPersistentStorage(): Promise<'persistent' | 'best-effort' | 'unsupported'> {
  if (typeof navigator === 'undefined' || !navigator.storage || typeof navigator.storage.persist !== 'function') return 'unsupported';
  try {
    if (typeof navigator.storage.persisted === 'function' && await navigator.storage.persisted()) return 'persistent';
    return await navigator.storage.persist() ? 'persistent' : 'best-effort';
  } catch { return 'best-effort'; }
}
