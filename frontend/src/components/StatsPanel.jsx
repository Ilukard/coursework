// File: src/components/StatsPanel.jsx
import React from 'react';
import './StatsPanel.css';

// Эталонные частоты для русского языка (в %) БЕЗ БУКВЫ Ё
const RUSSIAN_FREQ = [
  { char: 'О', freq: 10.97 }, { char: 'Е', freq: 8.45 }, { char: 'А', freq: 8.01 },
  { char: 'И', freq: 7.35 }, { char: 'Н', freq: 6.70 }, { char: 'Т', freq: 6.26 },
  { char: 'С', freq: 5.47 }, { char: 'Р', freq: 4.73 }, { char: 'В', freq: 4.54 },
  { char: 'Л', freq: 4.40 }, { char: 'К', freq: 3.49 }, { char: 'М', freq: 3.21 },
  { char: 'Д', freq: 2.98 }, { char: 'П', freq: 2.81 }, { char: 'У', freq: 2.62 },
  { char: 'Я', freq: 2.01 }, { char: 'Ы', freq: 1.90 }, { char: 'Ь', freq: 1.74 },
  { char: 'Г', freq: 1.70 }, { char: 'З', freq: 1.65 }, { char: 'Б', freq: 1.59 },
  { char: 'Ч', freq: 1.44 }, { char: 'Й', freq: 1.21 }, { char: 'Х', freq: 0.97 },
  { char: 'Ж', freq: 0.94 }, { char: 'Ш', freq: 0.73 }, { char: 'Ю', freq: 0.64 },
  { char: 'Ц', freq: 0.48 }, { char: 'Щ', freq: 0.36 }, { char: 'Э', freq: 0.32 },
  { char: 'Ф', freq: 0.26 }, { char: 'Ъ', freq: 0.04 },
];

const StatsPanel = ({ text, isVisible, onClose }) => {
  // Считаем частоты в ТЕКУЩЕМ РАСШИФРОВАННОМ тексте
  const getCipherFreq = () => {
    // Убираем тире, чтобы они не считались за буквы
    const letters = text.toUpperCase().split('').filter(c => /[А-Я]/.test(c) && c !== '—');
    const totalLetters = letters.length;
    if (totalLetters === 0) return [];

    const counts = letters.reduce((acc, char) => {
      acc[char] = (acc[char] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(counts)
      .map(([char, count]) => ({
        char,
        count,
        freq: ((count / totalLetters) * 100).toFixed(2),
      }))
      .sort((a, b) => b.count - a.count);
  };

  const cipherFreq = getCipherFreq();
  const totalChars = text.length;
  const wordCount = text.split(/\s+/).filter(Boolean).length;


  return (
    <div className={`stats-panel ${isVisible ? 'visible' : ''}`}>
      <button onClick={onClose} className="close-btn">&times;</button>
      <h2>Статистика</h2>
      <div className="general-stats">
        <div>Символов: <strong>{totalChars}</strong></div>
        <div>Слов: <strong>{wordCount}</strong></div>
      </div>
      <div className="freq-tables">
        <div className="freq-table">
          <h3>Частота в тексте</h3>
          <ul>
            {cipherFreq.map(({ char, count, freq }) => (
              <li key={char}><strong>{char}</strong>: {freq}% ({count})</li>
            ))}
          </ul>
        </div>
        <div className="freq-table">
          <h3>Эталонная частота</h3>
          <ul>
            {RUSSIAN_FREQ.map(({ char, freq }) => (
              <li key={char}><strong>{char}</strong>: {freq}%</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
