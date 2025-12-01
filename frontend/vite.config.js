import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs' // <--- Добавляем импорт fs

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Разрешаем доступ из сети
    https: {
      key: fs.readFileSync('../key.pem'),
      cert: fs.readFileSync('../cert.pem'),
    },
  },
})
