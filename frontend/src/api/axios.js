// File: /var/www/crypto-game/frontend/src/api/axios.js

import axios from 'axios';

// Создаем инстанс axios с базовым URL нашего бэкенда
const apiClient = axios.create({
  baseURL: 'https://217.71.129.139:5499/api', // Убедись, что URL правильный
});

// --- ВОТ ГЛАВНОЕ ИЗМЕНЕНИЕ ---
// Создаем «перехватчик» (interceptor) запросов.
// Эта функция будет срабатывать ПЕРЕД КАЖДЫМ запросом, который отправляет apiClient.
apiClient.interceptors.request.use(
  (config) => {
    // Получаем токен из localStorage
    const token = localStorage.getItem('token');
    
    // Если токен существует, добавляем его в заголовок Authorization
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    return config; // Возвращаем измененную конфигурацию
  },
  (error) => {
    // В случае ошибки просто пробрасываем ее дальше
    return Promise.reject(error);
  }
);

export default apiClient;
