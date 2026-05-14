package routes

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

func registerActivityRoutes(r *gin.Engine, userDB *db.UserRepository, activityDB *db.ActivityRepository) {
	r.GET("/api/activity", func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		limit := 12
		if raw := c.Query("limit"); raw != "" {
			if parsed, err := strconv.Atoi(raw); err == nil {
				limit = parsed
			}
		}

		items, err := activityDB.ListByUser(c.Request.Context(), user.ID, limit)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load activity"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"items": mapActivityItemResponses(items)})
	})
}
