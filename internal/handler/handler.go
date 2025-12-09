package handler

import (
	"crypto-game/internal/auth"
	"crypto-game/internal/model"
	"crypto-game/internal/storage"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

type UserCredentials struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

func RegisterUser(store *storage.Store) gin.HandlerFunc {
	return func(c *gin.Context) {
		var creds UserCredentials
		if err := c.ShouldBindJSON(&creds); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
			return
		}

		_, err := store.CreateUser(c.Request.Context(), creds.Username, creds.Password)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not create user"})
			return
		}

		c.JSON(http.StatusCreated, gin.H{"message": "User created successfully"})
	}
}

func LoginUser(store *storage.Store, tg *auth.TokenGenerator) gin.HandlerFunc {
	return func(c *gin.Context) {
		var creds UserCredentials
		if err := c.ShouldBindJSON(&creds); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
			return
		}

		user, err := store.GetUserByUsername(c.Request.Context(), creds.Username)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid username or password"})
			return
		}

		if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(creds.Password)); err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid username or password"})
			return
		}

		token, err := tg.GenerateToken(user.ID, user.Username)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not generate token"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"token": token})
	}
}

func GetMyProfile(store *storage.Store) gin.HandlerFunc {
	return func(c *gin.Context) {
		username, _ := c.Get("username")
		userID, _ := c.Get("user_id")
		c.JSON(http.StatusOK, gin.H{"user_id": userID, "username": username})
	}
}

func GetLevels(store *storage.Store) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID, exists := c.Get("user_id")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
			return
		}

		allLevels, err := store.GetAllLevels(c.Request.Context())
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch levels"})
			return
		}

		progress, err := store.GetUserProgress(c.Request.Context(), userID.(int))
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not fetch user progress"})
			return
		}

		var levelStatuses []model.LevelStatus
		for _, level := range allLevels {
			status := model.LevelStatus{
				ID:          level.ID,
				Title:       level.Title,
				IsCompleted: progress[level.ID],
			}
			levelStatuses = append(levelStatuses, status)
		}

		c.JSON(http.StatusOK, levelStatuses)
	}
}

func GetLevel(store *storage.Store) gin.HandlerFunc {
	return func(c *gin.Context) {
		levelIDStr := c.Param("id")
		levelID, err := strconv.Atoi(levelIDStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid level ID"})
			return
		}

		level, err := store.GetLevelByID(c.Request.Context(), levelID)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "Level not found"})
			return
		}

		c.JSON(http.StatusOK, level)
	}
}

func CompleteLevel(store *storage.Store) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID, exists := c.Get("user_id")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
			return
		}

		levelIDStr := c.Param("id")
		levelID, err := strconv.Atoi(levelIDStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid level ID"})
			return
		}

		err = store.MarkLevelAsComplete(c.Request.Context(), userID.(int), levelID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not save progress"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Level completed successfully"})
	}
}


type SolutionCheck struct {
    DecryptedText string `json:"decrypted_text" binding:"required"`
}

func CheckSolution(store *storage.Store) gin.HandlerFunc {
    return func(c *gin.Context) {
        userID, _ := c.Get("user_id")
        levelIDStr := c.Param("id")
        levelID, _ := strconv.Atoi(levelIDStr)

        var solution SolutionCheck
        if err := c.ShouldBindJSON(&solution); err != nil {
            c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
            return
        }

        sourceText, err := store.GetSourceTextByID(c.Request.Context(), levelID)
        if err != nil {
            c.JSON(http.StatusNotFound, gin.H{"error": "Level not found"})
            return
        }

        if strings.ToUpper(solution.DecryptedText) == strings.ToUpper(sourceText) {
            err := store.MarkLevelAsComplete(c.Request.Context(), userID.(int), levelID)
            if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not save progress"})
                return
            }
            c.JSON(http.StatusOK, gin.H{"correct": true})
        } else {
            c.JSON(http.StatusOK, gin.H{"correct": false})
        }
    }
}
