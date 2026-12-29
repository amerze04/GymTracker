import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('application foundation', () => {
  it('renders the setup route without browser storage or a backend', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(html).toContain('<main');
    expect(html).toContain('Gym Tracker');
    expect(html).toContain('Workout logging will be added in the next phase.');
  });

  it('provides an in-app way home from an unknown route', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/missing']}>
        <App />
      </MemoryRouter>,
    );

    expect(html).toContain('Page not found');
    expect(html).toContain('href="/"');
    expect(html).toContain('Back to home');
  });
});
