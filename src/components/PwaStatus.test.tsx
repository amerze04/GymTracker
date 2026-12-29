// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { db } from '../db/database';
import { PwaStatus } from './PwaStatus';

const { update } = vi.hoisted(() => ({ update: vi.fn().mockResolvedValue(undefined) }));
vi.mock('virtual:pwa-register/react', async () => {
  const { useState } = await import('react');
  return { useRegisterSW: () => ({ offlineReady: useState(false), needRefresh: useState(true), updateServiceWorker: update }) };
});
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});
beforeEach(async () => { update.mockClear(); await db.open(); });
afterEach(async () => { cleanup(); await db.delete(); });

describe('app updates', () => {
  it('leaves the current app running until an update is reviewed and confirmed', async () => {
    render(<PwaStatus />);
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Review update' }));
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Review update' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reload app' }));
    await waitFor(() => expect(update).toHaveBeenCalledWith(true));
    expect(await db.exercises.count()).toBe(60);
  });
  it('allows deferring an update without activating it', () => {
    render(<PwaStatus />);
    fireEvent.click(screen.getByRole('button', { name: 'Update later' }));
    expect(screen.queryByRole('button', { name: 'Review update' })).toBeNull();
    expect(update).not.toHaveBeenCalled();
  });
});
