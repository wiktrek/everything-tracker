package main

import (
	"fmt"
	"log"
	"os"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
	"github.com/wiktrek/tracker/routes"
)

func main() {
	if isProduction() {
		gin.SetMode(gin.ReleaseMode)
	}

	if err := routes.ValidateAuthCookieConfig(); err != nil {
		log.Fatalf("invalid auth cookie configuration: %v", err)
	}

	database, err := db.ConnectDB()
	if err != nil {
		log.Fatalf("failed to connect to DB: %v", err)
	}
	defer database.Close()

	if err := db.EnsureSchema(database); err != nil {
		log.Fatalf("failed to ensure schema: %v", err)
	}

	r := gin.Default()
	userDB := db.NewUserRepository(database)
	trackerDB := db.NewTrackerRepository(database)
	journalDB := db.NewJournalRepository(database)
	activityDB := db.NewActivityRepository(database)
	routes.Register(r, userDB, trackerDB, journalDB, activityDB)

	addr := serverAddr()
	if err := r.Run(addr); err != nil {
		log.Fatalf("failed to run server on %s: %v", addr, err)
	}
}

func isProduction() bool {
	value := strings.TrimSpace(strings.ToLower(os.Getenv("PRODUCTION")))
	return value == "1" || value == "true" || value == "yes"
}

func serverAddr() string {
	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "8080"
	}

	host := strings.TrimSpace(os.Getenv("HOST"))
	if host == "" {
		host = "127.0.0.1"
		if isProduction() {
			host = "0.0.0.0"
		}
	}

	return fmt.Sprintf("%s:%s", host, port)
}
