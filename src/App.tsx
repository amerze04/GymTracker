import { Link, Route, Routes } from 'react-router-dom';
import SetupScreen from './screens/Setup/SetupScreen';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<SetupScreen />} />
      <Route
        path="*"
        element={
          <main className="app-shell">
            <h1>Page not found</h1>
            <p>This page does not exist.</p>
            <Link className="button-link" to="/">Back to home</Link>
          </main>
        }
      />
    </Routes>
  );
}
