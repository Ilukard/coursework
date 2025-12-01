// File: src/pages/GamePage.jsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import StatsPanel from '../components/StatsPanel';
import './GamePage.css';
import '../components/StatsPanel.css';

const RUSSIAN_ALPHABET = "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ".split('');

// --- Компоненты ---
const CharCell = ({ char, mappedChar, isLocked, onToggleLock }) => {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: mappedChar });
  const { isOver, setNodeRef: setDroppableRef } = useDroppable({ id: mappedChar });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 100 } : {};
  const containerStyle = { backgroundColor: isOver ? '#555' : undefined };

  return (
    <div className='char-slot' ref={setDroppableRef} style={containerStyle} onDoubleClick={() => onToggleLock(mappedChar)}>
      <span className="char-label">{char}</span>
      <div className={`mapped-char ${isLocked ? 'locked' : ''}`} ref={setNodeRef} style={style} {...listeners} {...attributes}>
        {mappedChar}
      </div>
    </div>
  );
};

const Bucket = ({ content, isLocked, onToggleLock }) => {
  const { isOver, setNodeRef } = useDroppable({ id: 'bucket' });
  const style = { backgroundColor: isOver ? '#555' : undefined };
  const DraggableBucketContent = () => {
    const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: content });
    const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 100 } : {};
    return <div className={`mapped-char ${isLocked ? 'locked' : ''}`} ref={setNodeRef} style={style} {...listeners} {...attributes} onDoubleClick={() => onToggleLock(content)}>{content}</div>;
  };
  return <div className="bucket-slot" ref={setNodeRef} style={style}><span className="char-label">Bucket</span>{content ? <DraggableBucketContent /> : <div className="mapped-char">—</div>}</div>;
};

// --- Модальное окно (Попап) ---
const Modal = ({ isOpen, type, message, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>{type === 'success' ? 'ACCESS GRANTED' : 'ACCESS DENIED'}</h2>
        <p>{message}</p>
        <button className={`modal-btn ${type === 'error' ? 'error' : ''}`} onClick={onClose}>OK</button>
      </div>
    </div>
  );
};

// --- Главный компонент ---
const GamePage = () => {
  const { levelId } = useParams();
  const navigate = useNavigate();
  const [gameData, setGameData] = useState(null);
  const [mapping, setMapping] = useState({});
  const [bucketContent, setBucketContent] = useState(null);
  
  const [history, setHistory] = useState([]);
  const [lockedChars, setLockedChars] = useState([]);
  const [highlightedWordId, setHighlightedWordId] = useState(null);
  const [isStatsVisible, setIsStatsVisible] = useState(false);
  
  // Состояния для модального окна
  const [modalState, setModalState] = useState({ isOpen: false, type: 'success', message: '' });

  useEffect(() => {
    const fetchGameData = async () => {
      try {
        const response = await apiClient.get(`/levels/${levelId}`);
        const text = response.data.encrypted_text.toUpperCase().replace(/Ё/g, 'Е');
        const uniqueEncryptedChars = [...new Set(text.split('').filter(c => /[А-Я]/.test(c)))];
        const initialMapping = {};
        uniqueEncryptedChars.forEach((char, index) => { initialMapping[char] = RUSSIAN_ALPHABET[index]; });
        setMapping(initialMapping);
        setGameData({ ...response.data, encrypted_text: text });
        setHistory([]);
      } catch (err) { /*... */ }
    };
    fetchGameData();
  }, [levelId]);

  const pushToHistory = () => { setHistory(prev => [...prev, { mapping: { ...mapping }, bucketContent }]); };
  const handleUndo = () => {
    if (history.length === 0) return;
    const previousState = history[history.length - 1];
    setMapping(previousState.mapping);
    setBucketContent(previousState.bucketContent);
    setHistory(prev => prev.slice(0, -1));
  };
  const toggleLock = (char) => {
    setLockedChars(prev => prev.includes(char) ? prev.filter(c => c !== char) : [...prev, char]);
  };

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    pushToHistory();
    const sourceGreenLetter = active.id;
    const destTarget = over.id;
    const findKeyByValue = (value) => Object.keys(mapping).find(key => mapping[key] === value);
    setMapping(prevMapping => {
      const newMapping = { ...prevMapping };
      let newBucketContent = bucketContent;
      if (destTarget === 'bucket') {
        const sourceGrayLetter = findKeyByValue(sourceGreenLetter);
        newBucketContent = sourceGreenLetter;
        if (sourceGrayLetter) newMapping[sourceGrayLetter] = bucketContent || '—';
      } else if (sourceGreenLetter === bucketContent) {
        const destGrayLetter = findKeyByValue(destTarget);
        if (destGrayLetter) newMapping[destGrayLetter] = sourceGreenLetter;
        newBucketContent = destTarget;
      } else {
        const sourceGrayLetter = findKeyByValue(sourceGreenLetter);
        const destGrayLetter = findKeyByValue(destTarget);
        if (sourceGrayLetter) newMapping[sourceGrayLetter] = destTarget;
        if (destGrayLetter) newMapping[destGrayLetter] = sourceGreenLetter;
        else if (sourceGrayLetter && !destGrayLetter) { delete newMapping[sourceGrayLetter]; newBucketContent = sourceGreenLetter; }
      }
      setBucketContent(newBucketContent);
      return newMapping;
    });
  };

  const renderDecryptedText = () => {
    if (!gameData) return null;
    const parts = gameData.encrypted_text.split(/([А-ЯЁа-яё]+)/g);
    return parts.map((part, index) => {
      if (/[А-ЯЁа-яё]/.test(part)) {
        const isHighlighted = index === highlightedWordId;
        return (
          <span key={index} className={`text-word ${isHighlighted ? 'highlighted' : ''}`} onClick={(e) => { e.stopPropagation(); setHighlightedWordId(isHighlighted ? null : index); }}>
            {part.split('').map((char, charIndex) => {
              const decryptedChar = mapping[char] || char;
              const isLocked = lockedChars.includes(decryptedChar);
              return <span key={charIndex} className={`decrypted-char ${isLocked ? 'locked' : ''}`}>{decryptedChar}</span>;
            })}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  const handleCompleteLevel = async () => {
    const currentDecryptedText = gameData.encrypted_text.split('').map(char => mapping[char] || char).join('');
    try {
      const response = await apiClient.post(`/levels/${levelId}/check`, { decrypted_text: currentDecryptedText });
      if (response.data.correct) {
        setModalState({ isOpen: true, type: 'success', message: 'Шифр успешно взломан! Доступ к следующему уровню открыт.' });
      } else {
        setModalState({ isOpen: true, type: 'error', message: 'Ошибка расшифровки. Проверьте данные и повторите попытку.' });
      }
    } catch (err) { /*...*/ }
  };

  const closeModal = () => {
    setModalState({ ...modalState, isOpen: false });
    if (modalState.type === 'success') navigate('/levels');
  };

  if (!gameData) return <div>Загрузка системы...</div>;
  const rawDecryptedText = gameData.encrypted_text.split('').map(char => mapping[char] || char).join('');
  const findKeyByValue = (value) => Object.keys(mapping).find(key => mapping[key] === value);

  return (
    <>
      {/* САЙДБАР С ОБУЧЕНИЕМ */}
      <aside className="tutorial-sidebar">
        <h2>README.txt</h2>
        
        <div className="tutorial-item">
          <strong>1. ЦЕЛЬ</strong>
          Расшифровать текст, используя метод частотного анализа.
        </div>

        <div className="tutorial-item">
          <strong>2. УПРАВЛЕНИЕ</strong>
          Перетаскивайте <b>БЕЛЫЕ</b> буквы внизу экрана, чтобы менять их местами.
        </div>

        <div className="tutorial-item">
          <strong>3. МАРКЕР</strong>
          Двойной клик по букве окрашивает её в <b>ЗЕЛЕНЫЙ</b>. Это помогает отметить верные догадки.
        </div>

        <div className="tutorial-item">
          <strong>4. BUCKET </strong>
          Слот справа от клавиатуры. Используйте его как карман для временного хранения лишней буквы.
        </div>

        <div className="tutorial-item">
          <strong>5. АНАЛИЗ</strong>
          Запустите программу <b>stat.exe</b> справа внизу, чтобы сравнить частоту букв в вашем тексте с эталоном.
        </div>
      </aside>

      <DndContext onDragEnd={handleDragEnd}>
        <div className="game-container" onClick={() => setHighlightedWordId(null)}>
          <div className="game-header">
            <button className="nav-button" onClick={() => navigate('/levels')}>‹ ВЫХОД</button>
            <h1>{gameData.title}</h1>
            <button className="nav-button complete-button" onClick={handleCompleteLevel}>ВЗЛОМАТЬ</button>
          </div>

          <div className="decrypted-text-container">
            {renderDecryptedText()}
          </div>
          
          <div className="mapping-area" onClick={(e) => e.stopPropagation()}>
            <button className="undo-btn" onClick={handleUndo} disabled={history.length === 0} title="Отменить">↩</button>
            <div className="cipher-alphabet">
              {RUSSIAN_ALPHABET.map(greenLetter => {
                const grayLetter = findKeyByValue(greenLetter);
                const isLocked = lockedChars.includes(greenLetter);
                return <CharCell key={greenLetter} char={grayLetter || ' '} mappedChar={greenLetter} isLocked={isLocked} onToggleLock={toggleLock} />;
              })}
            </div>
            <Bucket content={bucketContent} isLocked={bucketContent && lockedChars.includes(bucketContent)} onToggleLock={toggleLock} />
          </div>
        </div>
      </DndContext>

      <button className="stats-trigger" onClick={() => setIsStatsVisible(true)}>stat.exe</button>
      <StatsPanel text={rawDecryptedText} isVisible={isStatsVisible} onClose={() => setIsStatsVisible(false)} />
      
      {/* Наше новое модальное окно */}
      <Modal isOpen={modalState.isOpen} type={modalState.type} message={modalState.message} onClose={closeModal} />
    </>
  );
};

export default GamePage;
