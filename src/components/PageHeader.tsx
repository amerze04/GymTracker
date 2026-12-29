import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

export function PageHeader({ title, backTo, children }: { title: string; backTo?: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      {backTo && <Link className="icon-button" to={backTo} aria-label="Back">←</Link>}
      <h1>{title}</h1>
      <div className="header-actions">{children}</div>
    </header>
  );
}

export function Message({ children }: { children: ReactNode }) {
  return <p className="message" role="status">{children}</p>;
}

export function ActionError({ error }: { error: string }) {
  return error ? <p className="error" role="alert">{error}</p> : null;
}
