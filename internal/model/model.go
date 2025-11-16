package model

import "time"

// User представляет пользователя в системе
type User struct {
	ID           int       `json:"id"`
	Username     string    `json:"username"`
	PasswordHash string    `json:"-"` // Не отдаем хэш пароля клиенту
	CreatedAt    time.Time `json:"created_at"`
}

// GameLevel представляет один игровой уровень
type GameLevel struct {
	ID            int    `json:"id"`
	Title         string `json:"title"`
	EncryptedText string `json:"encrypted_text"`
	SourceText    string `json:"-"` // Не отдаем исходный текст клиенту
}

// LevelStatus используется для отображения списка уровней с прогрессом
type LevelStatus struct {
	ID          int    `json:"id"`
	Title       string `json:"title"`
	IsCompleted bool   `json:"is_completed"`
}
