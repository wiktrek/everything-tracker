package routes

import (
	"github.com/gin-gonic/gin"
	"github.com/wiktrek/studydebt/db"
)

// Register wires all application routes to the router.
func Register(r *gin.Engine, userDB *db.UserRepository) {
	registerHealthRoutes(r)
	registerDebtRoutes(r, userDB)
	registerPageRoutes(r, userDB)
	registerUserRoutes(r, userDB)
}
