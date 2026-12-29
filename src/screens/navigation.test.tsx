// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { db } from '../db/database';
import { addExerciseToDay, saveSet } from '../db/workouts';
import { addDays, localDate } from '../logic/dates';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});
beforeEach(async () => { await db.open(); });
afterEach(async () => { cleanup(); vi.useRealTimers(); await db.delete(); });
function openApp(path = '/') { return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); }
function dateOnScreen() { return screen.getByTestId('selected-date').getAttribute('data-date'); }

describe('day navigation', () => {
  it('navigates by arrows and Today, guarding the future', async () => {
    openApp();
    const today = localDate();
    await screen.findByText('A fresh page.');
    expect((screen.getByRole('button', { name: 'Next day' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(dateOnScreen()).toBe(addDays(today, -1));
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(dateOnScreen()).toBe(addDays(today, -2));
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    expect(dateOnScreen()).toBe(addDays(today, -1));
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(dateOnScreen()).toBe(today);
  });

  it('handles horizontal swipes and ignores vertical scrolling', async () => {
    openApp();
    await screen.findByText('A fresh page.');
    const swipe = (endX: number, endY = 100) => {
      fireEvent.touchStart(screen.getByRole('main'), { touches: [{ identifier: 1, clientX: 100, clientY: 100 }] });
      fireEvent.touchEnd(screen.getByRole('main'), { changedTouches: [{ identifier: 1, clientX: endX, clientY: endY }] });
    };
    swipe(180);
    expect(dateOnScreen()).toBe(addDays(localDate(), -1));
    swipe(110, 200);
    expect(dateOnScreen()).toBe(addDays(localDate(), -1));
    swipe(20);
    expect(dateOnScreen()).toBe(localDate());
    swipe(20);
    expect(dateOnScreen()).toBe(localDate());
  });

  it('opens a Monday-first calendar with set-only dots and jumps to the selected day', async () => {
    const today = localDate();
    const yesterday = addDays(today, -1);
    const row = await addExerciseToDay(yesterday, 1);
    await saveSet(row, 50, 8);
    await addExerciseToDay(today, 2);
    openApp();
    await screen.findByRole('link', { name: /Incline Barbell Bench Press/ });
    fireEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    const dialog = screen.getByRole('dialog', { name: 'Calendar' });
    expect(within(dialog).getAllByRole('columnheader')[0]?.textContent).toBe('Mon');
    const logged = await within(dialog).findByRole('button', { name: `${yesterday}, logged workout` });
    expect(within(dialog).getByRole('button', { name: today })).toBeTruthy();
    fireEvent.click(logged);
    expect(dateOnScreen()).toBe(yesterday);
    await screen.findByRole('link', { name: /Flat Barbell Bench Press/ });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('copies an earlier workout with no sets while keeping existing entries', async () => {
    const today = localDate();
    const previous = addDays(today, -1);
    const row = await addExerciseToDay(previous, 1);
    await addExerciseToDay(previous, 2);
    await saveSet(row, 50, 8);
    const current = await addExerciseToDay(today, 1);
    await saveSet(current, 60, 6);
    openApp();
    await screen.findByRole('link', { name: /Flat Barbell Bench Press/ });
    fireEvent.click(screen.getByRole('button', { name: 'Copy previous workout' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(await within(dialog).findByRole('button', { name: /2 exercises/ }));
    await screen.findByText('Copied 1 exercise. No sets were copied.');
    await screen.findByRole('link', { name: /Incline Barbell Bench Press/ });
    expect(await db.dayExercises.where('date').equals(today).count()).toBe(2);
    expect(await db.sets.count()).toBe(2);
  });

  it('refreshes home after midnight on focus while preserving a selected historical date', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 28, 23, 59));
    const view = openApp();
    await screen.findByText('A fresh page.');
    expect(dateOnScreen()).toBe('2026-12-28');
    vi.setSystemTime(new Date(2026, 11, 29, 0, 1));
    act(() => { window.dispatchEvent(new Event('focus')); });
    await waitFor(() => expect(dateOnScreen()).toBe('2026-12-29'));
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(dateOnScreen()).toBe('2026-12-28');
    vi.setSystemTime(new Date(2026, 11, 30, 0, 1));
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(dateOnScreen()).toBe('2026-12-28');
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(dateOnScreen()).toBe('2026-12-30');
    view.unmount();
  });
});
