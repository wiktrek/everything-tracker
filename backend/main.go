package main

import (
	"log"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
	"github.com/wiktrek/tracker/routes"
)

func main() {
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
	r.Run()
}
