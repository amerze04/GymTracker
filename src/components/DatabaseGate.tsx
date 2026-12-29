import { Component, useEffect, useState, type ReactNode } from 'react';
import { db } from '../db/database';

function StorageError() {
  return <main className="app-shell"><h1>Unable to open your notebook</h1>
    <p>Your data has not been cleared. Check that Safari allows website storage and that your device has free space, then try again.</p>
    <button type="button" onClick={() => window.location.reload()}>Try again</button>
  </main>;
}

export class StorageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StorageError /> : this.props.children; }
}

export function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    let active = true;
    void db.open().then(() => { if (active) setState('ready'); }, () => { if (active) setState('error'); });
    return () => { active = false; };
  }, []);
  if (state === 'error') return <StorageError />;
  if (state === 'loading') return <main className="app-shell"><p role="status">Opening your notebook…</p></main>;
  return children;
}
