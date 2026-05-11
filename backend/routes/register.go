package routes

import (
	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

func Register(r *gin.Engine, userDB *db.UserRepository, trackerDB *db.TrackerRepository) {
	registerHealthRoutes(r)
	registerSessionRoutes(r, userDB)
	registerProfileRoutes(r, userDB, trackerDB)
	registerTrackerRoutes(r, userDB, trackerDB)
	registerSPARoutes(r)
}
