package model

import "time"

type User struct {
	ID           int       `json:"id"`
	Username     string    `json:"username"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}

type GameLevel struct {
	ID            int    `json:"id"`
	Title         string `json:"title"`
	EncryptedText string `json:"encrypted_text"`
	SourceText    string `json:"-"` 
}

type LevelStatus struct {
	ID          int    `json:"id"`
	Title       string `json:"title"`
	IsCompleted bool   `json:"is_completed"`
}
