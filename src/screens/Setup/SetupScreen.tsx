export default function SetupScreen() {
  return (
    <main className="app-shell">
      <header className="brand">
        <span className="brand-mark" aria-hidden="true">GT</span>
        <span>Gym Tracker</span>
      </header>
      <section className="intro" aria-labelledby="welcome-title">
        <p className="eyebrow">KEEP IT SIMPLE. KEEP SHOWING UP.</p>
        <h1 id="welcome-title">Your workout<br />notebook.</h1>
        <p className="intro-copy">A little progress, one set at a time.</p>
      </section>
      <section className="setup-card" aria-labelledby="setup-title">
        <span className="status-label">FOUNDATION READY</span>
        <h2 id="setup-title">A fresh start.</h2>
        <p>
          Project setup is complete. Workout logging will be added in the next phase.
        </p>
      </section>
    </main>
  );
}
