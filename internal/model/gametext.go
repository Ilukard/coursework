package model

import "time"

type GameText struct {
	ID            int64             `json:"id"`
	Title         string            `json:"title"`
	EncryptedText string            `json:"encrypted_text"`
	SolutionKey   map[string]string `json:"-"`
	CreatedAt     time.Time         `json:"created_at"`
}
