package routes

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/studydebt/db"
)

type activityCell struct {
	Date  string
	Hours int
	Level int
}

func registerPageRoutes(r *gin.Engine, userDB *db.UserRepository) {
	r.GET("/", func(c *gin.Context) {
		csrfToken := ensureCSRFToken(c)
		topProfiles, err := userDB.ListTopPublicProfilesByDebt(c.Request.Context(), 10)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load leaderboard"})
			return
		}

		c.HTML(http.StatusOK, "index.html", gin.H{"top_profiles": topProfiles, "csrf_token": csrfToken})
	})

	r.GET("/login", func(c *gin.Context) {
		csrfToken := ensureCSRFToken(c)
		c.HTML(http.StatusOK, "login.html", gin.H{"csrf_token": csrfToken})
	})

	r.GET("/:username", func(c *gin.Context) {
		username := c.Param("username")
		user, err := userDB.GetByUsername(c.Request.Context(), username)
		if err != nil {
			if err == sql.ErrNoRows {
				c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load user"})
			return
		}

		viewer, _ := getAuthenticatedUsername(c)
		isOwner := viewer == user.Username
		if !user.IsPublic && !isOwner {
			c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
			return
		}

		activityDays, err := userDB.GetDailyActivityByUsername(c.Request.Context(), username, 140)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load activity"})
			return
		}

		activityWeeks := buildActivityWeeks(activityDays)
		csrfToken := ensureCSRFToken(c)

		c.HTML(http.StatusOK, "user.html", gin.H{
			"username":       user.Username,
			"debt":           user.Debt,
			"public":         user.IsPublic,
			"email":          user.Email,
			"is_owner":       isOwner,
			"activity_weeks": activityWeeks,
			"csrf_token":     csrfToken,
		})
	})

	r.GET("/:username/edit", func(c *gin.Context) {
		targetUsername := c.Param("username")
		viewer, err := getAuthenticatedUsername(c)
		if err != nil || viewer != targetUsername {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}

		user, err := userDB.GetByUsername(c.Request.Context(), targetUsername)
		if err != nil {
			if err == sql.ErrNoRows {
				c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load user"})
			return
		}

		c.HTML(http.StatusOK, "edit.html", gin.H{
			"username":   user.Username,
			"email":      user.Email,
			"public":     user.IsPublic,
			"csrf_token": ensureCSRFToken(c),
		})
	})

	r.GET("/:username/password", func(c *gin.Context) {
		targetUsername := c.Param("username")
		viewer, err := getAuthenticatedUsername(c)
		if err != nil || viewer != targetUsername {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}

		c.HTML(http.StatusOK, "password.html", gin.H{
			"username":   targetUsername,
			"csrf_token": ensureCSRFToken(c),
		})
	})
}

func buildActivityWeeks(activity []db.DailyActivity) [][]activityCell {
	activityMap := make(map[string]int, len(activity))
	for _, item := range activity {
		k := item.Date.Format("2006-01-02")
		activityMap[k] = item.Hours
	}

	today := time.Now()
	start := today.AddDate(0, 0, -139)

	weeks := make([][]activityCell, 0, 20)
	for w := 0; w < 20; w++ {
		week := make([]activityCell, 0, 7)
		for d := 0; d < 7; d++ {
			current := start.AddDate(0, 0, w*7+d)
			key := current.Format("2006-01-02")
			hours := activityMap[key]

			level := 0
			switch {
			case hours >= 6:
				level = 4
			case hours >= 4:
				level = 3
			case hours >= 2:
				level = 2
			case hours > 0:
				level = 1
			}

			week = append(week, activityCell{
				Date:  key,
				Hours: hours,
				Level: level,
			})
		}
		weeks = append(weeks, week)
	}

	return weeks
}
