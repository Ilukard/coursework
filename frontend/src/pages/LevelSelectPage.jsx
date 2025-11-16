// File: src/pages/LevelSelectPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import './LevelSelectPage.css';

const LevelSelectPage = () => {
  const [levels, setLevels] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchLevels = async () => {
      try {
        const response = await apiClient.get('/levels');
        setLevels(response.data);
      } catch (err) {
        setError('Не удалось загрузить список уровней. Попробуйте перезагрузить страницу.');
      }
    };
    fetchLevels();
  }, []);

  const handleLevelSelect = (levelId) => {
    navigate(`/game/${levelId}`);
  };
    
  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/auth');
  }

  if (error) return <div className="error-message">{error}</div>;

  return (
    <div className="level-select-container">
      <h1>Выберите уровень</h1>
      <div className="levels-grid">
        {levels.map((level) => (
          <button
            key={level.id}
            className={`level-card ${level.is_completed ? 'completed' : ''}`}
            onClick={() => handleLevelSelect(level.id)}
          >
            <span className="level-id">{level.id}</span>
            <span className="level-title">{level.title}</span>
            {level.is_completed && <span className="checkmark">✔</span>}
          </button>
        ))}
      </div>
      <button onClick={handleLogout} className="logout-button">Выйти</button>
    </div>
  );
};

export default LevelSelectPage;
