// File: cmd/server/main.go
package main

import (
	"context"
	"crypto-game/internal/auth"
	"crypto-game/internal/config"
	"crypto-game/internal/handler"
	"crypto-game/internal/storage"
	"log"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg, err := config.LoadConfig("config.yaml")
	if err != nil {
		log.Fatalf("failed to load config: %v", err)
	}

	store, err := storage.New(context.Background(), cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}
	defer store.Close()

	tokenGenerator := auth.NewTokenGenerator(cfg.JWTSecret)
	authMiddleware := tokenGenerator.AuthMiddleware()

	log.Println("Successfully connected to the database!")

	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"}, // Для разработки. В продакшене лучше указать конкретный домен.
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	api := r.Group("/api")
	{
		// Регистрация и логин
		api.POST("/register", handler.RegisterUser(store))
		api.POST("/login", handler.LoginUser(store, tokenGenerator))

		// Защищенные маршруты
		protected := api.Group("/")
		protected.Use(authMiddleware)
		{
			protected.GET("/me", handler.GetMyProfile(store))

			// Новые маршруты для уровней
			protected.GET("/levels", handler.GetLevels(store))
			protected.GET("/levels/:id", handler.GetLevel(store))
			protected.POST("/levels/:id/check", handler.CheckSolution(store))
		}
	}

	r.GET("/ping", func(c *gin.Context) {
		if err := store.Ping(c.Request.Context()); err != nil {
			c.JSON(500, gin.H{"status": "db connection failed"})
			return
		}
		c.JSON(200, gin.H{"message": "pong", "db_status": "ok"})
	})

	if err := r.RunTLS(":8081", "cert.pem", "key.pem"); err != nil {
    		log.Fatalf("Failed to run server: %v", err)
}
}
