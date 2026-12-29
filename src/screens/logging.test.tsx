// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
afterEach(async () => { cleanup(); await db.delete(); });

function openApp(path = '/') {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

describe('workout logging', () => {
  it.each([0, -1])('opens the exercise picker from the empty-day plus for day offset %i', async (offset) => {
    const date = addDays(localDate(), offset);
    openApp(`/day/${date}`);
    await screen.findByText('A fresh page.');
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise to this day' }));
    await screen.findByRole('searchbox');
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe(`/day/${date}`);
    expect(await db.dayExercises.count()).toBe(0);
    fireEvent.click(await screen.findByRole('button', { name: /Cable Lateral Raise/ }));
    await screen.findByRole('button', { name: 'Add set' });
    expect(await db.dayExercises.toArray()).toEqual([expect.objectContaining({ date })]);
  });

  it('picks, logs decimal weight, edits a set, and requires confirmation before deletion', async () => {
    openApp();
    await screen.findByText('A fresh page.');
    fireEvent.click(screen.getByRole('link', { name: /Add exercise/ }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Cable Lateral' } });
    fireEvent.click(await screen.findByRole('button', { name: /Cable Lateral Raise/ }));
    const weight = await screen.findByLabelText('Weight (kg)');
    const reps = screen.getByLabelText('Reps');
    expect((weight as HTMLInputElement).value).toBe('');
    fireEvent.change(weight, { target: { value: '12,5' } });
    fireEvent.change(reps, { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add set' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit set 1' }));
    const edit = screen.getByRole('dialog', { name: 'Edit set' });
    fireEvent.change(within(edit).getByLabelText('Reps'), { target: { value: '12' } });
    fireEvent.click(within(edit).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await db.sets.toArray())[0]).toMatchObject({ weightKg: 12.5, reps: 12 });
    fireEvent.click(screen.getByRole('button', { name: 'Edit set 1' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit set' })).getByRole('button', { name: 'Delete set' }));
    const confirmation = screen.getByRole('dialog', { name: 'Delete this set?' });
    expect(await db.sets.count()).toBe(1);
    fireEvent.click(within(confirmation).getByRole('button', { name: 'Cancel' }));
    expect(await db.sets.count()).toBe(1);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit set' })).getByRole('button', { name: 'Delete set' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Delete this set?' })).getByRole('button', { name: 'Delete' }));
    await waitFor(async () => expect(await db.sets.count()).toBe(0));
  });

  it('prefills from the last earlier session and advances by set number after adding', async () => {
    const today = localDate();
    const previous = await addExerciseToDay(addDays(today, -1), 1);
    await saveSet(previous, 50, 8);
    await saveSet(previous, 55, 6);
    await addExerciseToDay(today, 1);
    openApp(`/day/${today}/exercise/1`);
    const weight = await screen.findByLabelText('Weight (kg)') as HTMLInputElement;
    expect(weight.value).toBe('50');
    expect((screen.getByLabelText('Reps') as HTMLInputElement).value).toBe('8');
    fireEvent.click(screen.getByRole('button', { name: 'Add set' }));
    await waitFor(() => expect(weight.value).toBe('55'));
    fireEvent.change(weight, { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add set' }));
    await screen.findByRole('button', { name: 'Edit set 2' });
    await waitFor(() => expect(weight.value).toBe('60'));
    expect(screen.getByLabelText('Record')).toBeTruthy();
  });

  it('supports bodyweight alone and confirms removal of an exercise and its sets', async () => {
    const pullup = (await db.exercises.where('name').equals('Pull-up').first())!;
    await addExerciseToDay(localDate(), pullup.id);
    openApp(`/day/${localDate()}/exercise/${pullup.id}`);
    await screen.findByLabelText('Added weight (kg, optional)');
    fireEvent.change(screen.getByLabelText('Reps'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add set' }));
    await screen.findByRole('button', { name: 'Edit set 1' });
    expect((await db.sets.toArray())[0]?.weightKg).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Remove exercise from day' }));
    expect(await db.sets.count()).toBe(1);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await screen.findByText('A fresh page.');
    expect(await db.dayExercises.count()).toBe(0);
    expect(await db.sets.count()).toBe(0);
  });

  it('keeps invalid input out of storage and saves short exercise notes', async () => {
    await addExerciseToDay(localDate(), 1);
    openApp(`/day/${localDate()}/exercise/1`);
    fireEvent.change(await screen.findByLabelText('Weight (kg)'), { target: { value: 'invalid' } });
    fireEvent.change(screen.getByLabelText('Reps'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add set' }));
    await screen.findByRole('alert');
    expect(await db.sets.count()).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Edit note' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Seat height, bench angle, or a reminder'), { target: { value: 'Bench angle 30°' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save note' }));
    await screen.findByText('Bench angle 30°');
    expect((await db.exercises.get(1))?.note).toBe('Bench angle 30°');
  });

  it('creates, edits, archives and restores custom exercises through management', async () => {
    openApp('/exercises/new');
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'My Press' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    fireEvent.click(await screen.findByRole('link', { name: /My Press/ }));
    fireEvent.change(await screen.findByLabelText('Exercise note'), { target: { value: 'Seat 3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    fireEvent.click(await screen.findByRole('link', { name: /My Press/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Archive exercise' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive' }));
    fireEvent.click(await screen.findByRole('link', { name: /My Press.*Archived/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Restore exercise' }));
    await screen.findByRole('link', { name: /My Press/ });
    const exercise = await db.exercises.where('name').equals('My Press').first();
    expect(exercise).toMatchObject({ isArchived: false, note: 'Seat 3' });
  });
});
