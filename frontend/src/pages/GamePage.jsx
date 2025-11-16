// File: src/pages/GamePage.jsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import StatsPanel from '../components/StatsPanel';
import './GamePage.css';
import '../components/StatsPanel.css';

// --- Компоненты для Drag-and-Drop (без изменений) ---
const CharCell = ({ char, mappedChar }) => {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: char });
  const { isOver, setNodeRef: setDroppableRef } = useDroppable({ id: char });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 100 } : {};
  const containerStyle = { backgroundColor: isOver ? '#555' : undefined };

  return (
    <div className="char-slot" ref={setDroppableRef} style={containerStyle}>
      <span className="char-label">{char}</span>
      <div className="mapped-char" ref={setNodeRef} style={style} {...listeners} {...attributes}>
        {mappedChar}
      </div>
    </div>
  );
};

const Bucket = ({ content }) => {
  const { isOver, setNodeRef } = useDroppable({ id: 'bucket' });
  const style = { backgroundColor: isOver ? '#555' : undefined };
  const DraggableBucketContent = () => {
    const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: 'bucket_content' });
    const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 100 } : {};
    return (
      <div className="mapped-char" ref={setNodeRef} style={style} {...listeners} {...attributes}>
        {content}
      </div>
    );
  };
  return (
    <div className="bucket-slot" ref={setNodeRef} style={style}>
      <span className="char-label">Bucket</span>
      {content && <DraggableBucketContent />}
    </div>
  );
};


// --- Главный компонент страницы игры ---
const GamePage = () => {
  const { levelId } = useParams();
  const navigate = useNavigate();
  const [gameData, setGameData] = useState(null);
  const [error, setError] = useState('');
  const [mapping, setMapping] = useState({});
  const [decryptedText, setDecryptedText] = useState('');
  const [bucketContent, setBucketContent] = useState(null);
  const [isStatsVisible, setIsStatsVisible] = useState(false);

  useEffect(() => {
    const fetchGameData = async () => {
      try {
        const response = await apiClient.get(`/levels/${levelId}`);
        const text = response.data.encrypted_text.toUpperCase();
        const alphabet = [...new Set(text.split('').filter(c => /[А-ЯЁ]/.test(c)))].sort();
        
        // --- ИЗМЕНЕНИЕ ЗДЕСЬ ---
        // Изначально каждая буква шифра "расшифровывается" в саму себя.
        const initialMapping = {};
        alphabet.forEach(char => { initialMapping[char] = char; }); 
        
        setGameData({ ...response.data, encrypted_text: text });
        setMapping(initialMapping);
        setError('');
      } catch (err) { 
        setError(`Не удалось загрузить данные для уровня ${levelId}.`); 
        console.error(err);
      }
    };
    fetchGameData();
  }, [levelId]);

  useEffect(() => {
    if (!gameData) return;
    const newDecryptedText = gameData.encrypted_text.split('').map(char =>
        mapping[char] || char // Если для символа нет маппинга (знаки препинания), оставляем как есть
    ).join('');
    setDecryptedText(newDecryptedText);
  }, [mapping, gameData]);

  const handleDragEnd = ({ active, over }) => {
    if (!over) return;

    const sourceId = active.id;
    const destId = over.id;

    if (destId === 'bucket' && bucketContent) {
      return; 
    }

    setMapping(prevMapping => {
      const newMapping = { ...prevMapping };
      let newBucketContent = bucketContent;

      if (sourceId === 'bucket_content') { // Из бакета -> в слот
        if (destId !== 'bucket') {
          const charToSwap = newMapping[destId];
          newMapping[destId] = newBucketContent;
          newBucketContent = charToSwap;
        }
      } else { // Из слота -> ...
        if (destId === 'bucket') { // ... в бакет
          newBucketContent = newMapping[sourceId];
          // Вместо буквы вставляем прочерк, показывая, что она удалена
          newMapping[sourceId] = '—';
        } else if (sourceId !== destId) { // ... в другой слот (своп)
          const sourceValue = newMapping[sourceId];
          const destValue = newMapping[destId];
          newMapping[sourceId] = destValue;
          newMapping[destId] = sourceValue;
        }
      }

      setBucketContent(newBucketContent);
      return newMapping;
    });
  };

  const handleCompleteLevel = async () => {
    // Эту функцию мы сейчас переделаем, чтобы она проверяла ответ
    try {
      // Пока что старая логика, скоро обновим
      await apiClient.post(`/levels/${levelId}/complete`);
      alert('Уровень пройден! Возвращаемся к списку уровней.');
      navigate('/levels');
    } catch (err) {
      alert('Не удалось сохранить прогресс. Попробуйте еще раз.');
    }
  };

  if (error) return <div style={{ color: 'red' }}>{error}</div>;
  if (!gameData) return <div>Загрузка...</div>;

  const encryptedAlphabet = [...new Set(gameData.encrypted_text.split('').filter(c => /[А-ЯЁ]/.test(c)))].sort();

  return (
    <>
      <DndContext onDragEnd={handleDragEnd}>
        <div className="game-container">
          <div className="game-header">
            <button className="nav-button" onClick={() => navigate('/levels')}>‹ Назад к уровням</button>
            <h1>{gameData.title}</h1>
            <button className="nav-button complete-button" onClick={handleCompleteLevel}>Завершить уровень</button>
          </div>

          <div className="decrypted-text-container">{decryptedText}</div>
          
          <div className="mapping-area">
            <div className="cipher-alphabet">
              {encryptedAlphabet.map(char => (
                <CharCell key={char} char={char} mappedChar={mapping[char]} />
              ))}
            </div>
            <Bucket content={bucketContent} />
          </div>
        </div>
      </DndContext>

      <button className="stats-trigger" onClick={() => setIsStatsVisible(true)}>📊</button>

      <StatsPanel
        text={gameData.encrypted_text}
        isVisible={isStatsVisible}
        onClose={() => setIsStatsVisible(false)}
      />
    </>
  );
};

export default GamePage;
