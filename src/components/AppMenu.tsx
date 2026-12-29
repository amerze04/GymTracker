import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog } from './Dialog';

export function AppMenu() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="icon-button" aria-label="Open menu" onClick={() => setOpen(true)}>⋯</button>
    {open && <Dialog title="Your notebook" onClose={() => setOpen(false)}><nav className="menu-links" aria-label="Main menu">
      <Link to="/exercises">Custom exercises <span aria-hidden="true">›</span></Link>
      <Link to="/body-weight">Body weight <span aria-hidden="true">›</span></Link>
      <Link to="/settings">Settings &amp; backup <span aria-hidden="true">›</span></Link>
    </nav></Dialog>}
  </>;
}
