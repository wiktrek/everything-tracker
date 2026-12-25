package routes

import (
	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

func Register(r *gin.Engine, userDB *db.UserRepository, trackerDB *db.TrackerRepository, journalDB *db.JournalRepository, activityDB *db.ActivityRepository) {
	registerHealthRoutes(r)
	registerIntegrationRoutes(r, userDB)
	registerSessionRoutes(r, userDB)
	registerProfileRoutes(r, userDB, trackerDB)
	registerTrackerRoutes(r, userDB, trackerDB)
	registerJournalRoutes(r, userDB, journalDB)
	registerActivityRoutes(r, userDB, activityDB)
	registerSPARoutes(r)
}
