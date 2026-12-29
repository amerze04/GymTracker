import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('application foundation', () => {
  it('renders the day loading state before browser storage is available', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(html).toContain('<main');
    expect(html).toContain('Gym Tracker');
    expect(html).toContain('Loading workout');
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
