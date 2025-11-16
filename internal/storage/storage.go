// File: internal/storage/storage.go
package storage

import (
	"context"
	"crypto-game/internal/model"
	"log"

	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

// Store управляет взаимодействием с базой данных
type Store struct {
	db *pgxpool.Pool
}

// New создает новый экземпляр Store
func New(ctx context.Context, databaseURL string) (*Store, error) {
	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		return nil, err
	}
	return &Store{db: pool}, nil
}

// Close закрывает соединение с базой данных
func (s *Store) Close() {
	s.db.Close()
}

// Ping проверяет соединение с базой данных
func (s *Store) Ping(ctx context.Context) error {
	return s.db.Ping(ctx)
}

// --- User-related methods ---

// CreateUser создает нового пользователя в базе данных с хэшированным паролем
func (s *Store) CreateUser(ctx context.Context, username, password string) (*model.User, error) {
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	user := &model.User{Username: username}
	query := `INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, created_at`
	err = s.db.QueryRow(ctx, query, username, string(hashedPassword)).Scan(&user.ID, &user.CreatedAt)
	if err != nil {
		return nil, err
	}
	return user, nil
}

// GetUserByUsername находит пользователя по его имени
func (s *Store) GetUserByUsername(ctx context.Context, username string) (*model.User, error) {
	user := &model.User{}
	query := `SELECT id, username, password_hash FROM users WHERE username = $1`
	err := s.db.QueryRow(ctx, query, username).Scan(&user.ID, &user.Username, &user.PasswordHash)
	if err != nil {
		return nil, err
	}
	return user, nil
}

// --- Level-related methods ---

// GetAllLevels получает список всех уровней из базы данных
func (s *Store) GetAllLevels(ctx context.Context) ([]model.GameLevel, error) {
	query := `SELECT id, title FROM game_levels ORDER BY id`
	rows, err := s.db.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var levels []model.GameLevel
	for rows.Next() {
		var level model.GameLevel
		if err := rows.Scan(&level.ID, &level.Title); err != nil {
			return nil, err
		}
		levels = append(levels, level)
	}
	return levels, nil
}

// GetUserProgress получает ID всех пройденных уровней для пользователя
func (s *Store) GetUserProgress(ctx context.Context, userID int) (map[int]bool, error) {
	query := `SELECT level_id FROM user_progress WHERE user_id = $1`
	rows, err := s.db.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	progress := make(map[int]bool)
	for rows.Next() {
		var levelID int
		if err := rows.Scan(&levelID); err != nil {
			return nil, err
		}
		progress[levelID] = true
	}
	return progress, nil
}

// GetLevelByID получает полную информацию об одном уровне
func (s *Store) GetLevelByID(ctx context.Context, levelID int) (*model.GameLevel, error) {
	level := &model.GameLevel{}
	query := `SELECT id, title, encrypted_text FROM game_levels WHERE id = $1`
	err := s.db.QueryRow(ctx, query, levelID).Scan(&level.ID, &level.Title, &level.EncryptedText)
	if err != nil {
		log.Printf("Error fetching level %d: %v", levelID, err)
		return nil, err
	}
	return level, nil
}

// MarkLevelAsComplete отмечает уровень как пройденный для пользователя
func (s *Store) MarkLevelAsComplete(ctx context.Context, userID, levelID int) error {
	// ON CONFLICT DO NOTHING предотвращает ошибку, если запись уже существует
	query := `INSERT INTO user_progress (user_id, level_id) VALUES ($1, $2) ON CONFLICT (user_id, level_id) DO NOTHING`
	_, err := s.db.Exec(ctx, query, userID, levelID)
	return err
}


// GetSourceTextByID получает только исходный текст для проверки
func (s *Store) GetSourceTextByID(ctx context.Context, levelID int) (string, error) {
    var sourceText string
    query := `SELECT source_text FROM game_levels WHERE id = $1`
    err := s.db.QueryRow(ctx, query, levelID).Scan(&sourceText)
    return sourceText, err
}
