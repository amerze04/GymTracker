import { useEffect, useId, useRef, type ReactNode } from 'react';

export function Dialog({ title, onClose, children, className }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog ref={ref} className={className} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog-content">
        <header className="dialog-header"><h2 id={titleId}>{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label="Close">×</button></header>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({ title, description, confirmLabel = 'Delete', busy, error, onCancel, onConfirm }: {
  title: string; description: string; confirmLabel?: string; busy: boolean; error?: string; onCancel: () => void; onConfirm: () => void;
}) {
  return <Dialog title={title} onClose={() => { if (!busy) onCancel(); }}>
    <p>{description}</p>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="button-row">
      <button type="button" className="secondary" disabled={busy} onClick={onCancel}>Cancel</button>
      <button type="button" className="danger" disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</button>
    </div>
  </Dialog>;
}
