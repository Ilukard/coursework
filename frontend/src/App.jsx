// File: src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import LevelSelectPage from './pages/LevelSelectPage';
import GamePage from './pages/GamePage';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

function App() {
  return (
    <Routes>
      {/* Если пользователь заходит на корень, перенаправляем его */}
      <Route path="/" element={<Navigate to="/levels" />} />
      
      {/* Страница входа/регистрации - публичная */}
      <Route path="/auth" element={<AuthPage />} />

      {/* Все игровые страницы - защищенные */}
      <Route element={<ProtectedRoute />}>
        <Route path="/levels" element={<LevelSelectPage />} />
        <Route path="/game/:levelId" element={<GamePage />} />
      </Route>
    </Routes>
  );
}

export default App;
