import { Link, Route, Routes } from 'react-router-dom';
import DayScreen from './screens/Day/DayScreen';
import ExerciseScreen from './screens/Exercise/ExerciseScreen';
import ExercisePickerScreen from './screens/ExercisePicker/ExercisePickerScreen';
import ExerciseManagementScreen from './screens/ExerciseManagement/ExerciseManagementScreen';
import ExerciseEditorScreen from './screens/ExerciseManagement/ExerciseEditorScreen';
import BodyWeightScreen from './screens/BodyWeight/BodyWeightScreen';
import SettingsScreen from './screens/Settings/SettingsScreen';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DayScreen />} />
      <Route path="/day/:date" element={<DayScreen />} />
      <Route path="/day/:date/exercise/:exerciseId" element={<ExerciseScreen />} />
      <Route path="/pick/:date" element={<ExercisePickerScreen />} />
      <Route path="/exercises" element={<ExerciseManagementScreen />} />
      <Route path="/exercises/new" element={<ExerciseEditorScreen />} />
      <Route path="/exercises/:exerciseId/edit" element={<ExerciseEditorScreen />} />
      <Route path="/body-weight" element={<BodyWeightScreen />} />
      <Route path="/settings" element={<SettingsScreen />} />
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
