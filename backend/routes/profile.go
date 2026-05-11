package routes

import (
	"database/sql"
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

func registerProfileRoutes(r *gin.Engine, userDB *db.UserRepository, trackerDB *db.TrackerRepository) {
	r.GET("/api/profiles/:username", func(c *gin.Context) {
		targetUsername := c.Param("username")
		user, err := userDB.GetByUsername(c.Request.Context(), targetUsername)
		if err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "profile not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load profile"})
			return
		}

		viewer, hasViewer := currentUserOrGuest(c, userDB)
		isOwner := hasViewer && viewer.ID == user.ID
		if !user.IsPublic && !isOwner {
			c.JSON(http.StatusNotFound, gin.H{"message": "profile not found"})
			return
		}

		trackers, err := trackerDB.ListByUser(c.Request.Context(), user.ID, false)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load trackers"})
			return
		}

		response := gin.H{
			"profile": gin.H{
				"id":         user.ID,
				"username":   user.Username,
				"public":     user.IsPublic,
				"created_at": user.CreatedAt.Format("2006-01-02T15:04:05Z07:00"),
				"is_owner":   isOwner,
			},
			"trackers": mapTrackerResponses(trackers),
		}
		if isOwner {
			response["profile"].(gin.H)["email"] = user.Email
		}

		c.JSON(http.StatusOK, response)
	})
}
