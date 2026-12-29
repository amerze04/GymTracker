import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { db } from '../db/database';
import { requestPersistentStorage } from '../logic/storage';
import { ConfirmDialog } from './Dialog';
import { useAction } from './useAction';

export function PwaStatus() {
  const registration = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const action = useAction();
  const { offlineReady: [offlineReady, setOfflineReady], needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, value) { registration.current = value; },
    onRegisterError() { setFailed(true); },
  });
  useEffect(() => {
    void requestPersistentStorage();
    function check() {
      if (document.visibilityState === 'visible' && navigator.onLine) void registration.current?.update().catch(() => {});
    }
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.removeEventListener('focus', check);
      window.removeEventListener('online', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return <>
    {(needRefresh || offlineReady || failed) && <aside className="pwa-banner" aria-label="App status">
      <p role="status">{needRefresh ? 'An app update is ready.' : failed ? 'Offline setup did not finish. Reopen online to retry.' : 'Ready for offline use.'}</p>
      {needRefresh && <button type="button" className="secondary" onClick={() => setConfirming(true)}>Review update</button>}
      <button type="button" className="icon-button" aria-label={needRefresh ? 'Update later' : 'Dismiss app status'} onClick={() => { setNeedRefresh(false); setOfflineReady(false); setFailed(false); }}>×</button>
    </aside>}
    {confirming && <ConfirmDialog title="Reload to update?" description="Save any set, note or body weight entry first. Reloading discards unsaved input. Your saved notebook stays on this device."
      confirmLabel="Reload app" busy={action.busy} error={action.error} onCancel={() => setConfirming(false)} onConfirm={() => {
        void action.run(async () => {
          // Wait behind pending writes before activating the worker and reloading.
          await db.transaction('r', db.tables, () => db.settings.get('preferences'));
          await updateServiceWorker(true);
        });
      }} />}
  </>;
}
