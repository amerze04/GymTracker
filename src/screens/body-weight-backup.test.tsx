// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { db } from '../db/database';
import { addDays, localDate } from '../logic/dates';
import { exportBackup, serializeBackup } from '../db/backup';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});
beforeEach(async () => { await db.open(); });
afterEach(async () => { cleanup(); vi.restoreAllMocks(); await db.delete(); });
function openApp(path: string) { render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); }

describe('body weight and backup screens', () => {
  it('reaches body weight from the menu, saves commas, edits dates and confirms deletion', async () => {
    openApp('/');
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    fireEvent.click(screen.getByRole('link', { name: /Body weight/ }));
    await screen.findByText('No body weight entries yet.');
    fireEvent.click(screen.getByRole('button', { name: /Add entry/ }));
    fireEvent.change(screen.getByLabelText('Body weight (kg)'), { target: { value: '80,5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    fireEvent.click(await screen.findByRole('button', { name: `Edit body weight ${localDate()}` }));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: addDays(localDate(), -1) } });
    fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    fireEvent.click(await screen.findByRole('button', { name: `Edit body weight ${addDays(localDate(), -1)}` }));
    expect((await db.bodyWeights.toArray())[0]?.weightKg).toBe(80.5);
    fireEvent.click(screen.getByRole('button', { name: 'Delete entry' }));
    expect(await db.bodyWeights.count()).toBe(1);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Delete this entry?' })).getByRole('button', { name: 'Delete' }));
    await screen.findByText('No body weight entries yet.');
    expect(await db.bodyWeights.count()).toBe(0);
  });

  it('persists unit changes without converting stored data', async () => {
    await db.bodyWeights.put({ date: localDate(), weightKg: 80 });
    openApp('/settings');
    fireEvent.click(await screen.findByRole('button', { name: 'lb' }));
    await waitFor(async () => expect((await db.settings.get('preferences'))?.unit).toBe('lb'));
    expect((await db.bodyWeights.get(localDate()))?.weightKg).toBe(80);
    expect(screen.getByTestId('last-export').textContent).toContain('Never');
  });

  it('rejects invalid files and replaces data only after confirming a validated file', async () => {
    const backup = await exportBackup();
    await db.exercises.update(1, { note: 'Current note to preserve until confirmed' });
    openApp('/settings');
    const input = await screen.findByLabelText('Choose backup file');
    fireEvent.change(input, { target: { files: [new File(['not json'], 'invalid.json', { type: 'application/json' })] } });
    await screen.findByRole('alert');
    expect(screen.queryByRole('dialog')).toBeNull();
    const file = new File([serializeBackup(backup)], 'backup.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [file] } });
    const dialog = await screen.findByRole('dialog', { name: 'Replace all data?' });
    expect((await db.exercises.get(1))?.note).toContain('Current note');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect((await db.exercises.get(1))?.note).toContain('Current note');
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Replace all data?' })).getByRole('button', { name: 'Replace data' }));
    await screen.findByText('Backup imported. Your notebook has been replaced.');
    expect((await db.exercises.get(1))?.note).toBe('');
  });

  it('prepares an export without marking it saved, then updates metadata after sharing', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    openApp('/settings');
    fireEvent.click(await screen.findByRole('button', { name: 'Export all data' }));
    const dialog = await screen.findByRole('dialog', { name: 'Save backup' });
    expect((await db.settings.get('preferences'))?.lastExportAt).toBeUndefined();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Share backup' }));
    await waitFor(async () => expect((await db.settings.get('preferences'))?.lastExportAt).toBeTypeOf('number'));
    expect(share).toHaveBeenCalledOnce();
    expect(screen.getByTestId('last-export').textContent).not.toContain('Never');
  });
});
