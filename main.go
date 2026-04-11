package main

import (
	"log"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/studydebt/db"
	"github.com/wiktrek/studydebt/routes"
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
	r.LoadHTMLGlob("templates/*")
	routes.Register(r, userDB)
	r.Run()
}
