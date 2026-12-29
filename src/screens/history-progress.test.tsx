// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { db } from '../db/database';
import { addExerciseToDay, saveSet } from '../db/workouts';
import { addDays, localDate } from '../logic/dates';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  globalThis.ResizeObserver = class {
    observe() {} unobserve() {} disconnect() {}
  };
});
beforeEach(async () => { await db.open(); });
afterEach(async () => { cleanup(); await db.delete(); });

describe('exercise history and progress', () => {
  it('orders history newest first and opens a session from progress values', async () => {
    const today = localDate();
    const yesterday = addDays(today, -1);
    const previous = await addExerciseToDay(yesterday, 1);
    const current = await addExerciseToDay(today, 1);
    await saveSet(previous, 50, 8);
    await saveSet(current, 60, 6);
    render(<MemoryRouter initialEntries={[`/day/${today}/exercise/1`]}><App /></MemoryRouter>);
    await screen.findByRole('button', { name: 'Add set' });
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));
    const links = within(screen.getByRole('tabpanel')).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual([`/day/${today}/exercise/1`, `/day/${yesterday}/exercise/1`]);
    fireEvent.click(screen.getByRole('tab', { name: 'Progress' }));
    expect(screen.getByRole('button', { name: 'Estimated 1RM' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Top weight' }));
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    fireEvent.click(screen.getByText('Session values'));
    const values = screen.getAllByRole('button').find((button) => button.textContent?.includes('60 kg'));
    expect(values).toBeTruthy();
    fireEvent.click(values!);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('60 kg')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('link', { name: 'Open session' }));
    expect(screen.getByRole('tab', { name: 'Track' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows bodyweight metrics and supports keyboard tab navigation without losing a draft', async () => {
    const exercise = (await db.exercises.where('name').equals('Pull-up').first())!;
    await addExerciseToDay(localDate(), exercise.id);
    render(<MemoryRouter initialEntries={[`/day/${localDate()}/exercise/${exercise.id}`]}><App /></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Reps'), { target: { value: '9' } });
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Track' }), { key: 'End' });
    expect(screen.getByRole('button', { name: 'Most reps' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Total reps' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Added weight' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Estimated 1RM' })).toBeNull();
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Progress' }), { key: 'Home' });
    expect((screen.getByLabelText('Reps') as HTMLInputElement).value).toBe('9');
  });
});
