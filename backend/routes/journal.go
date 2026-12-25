package routes

import (
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

type createJournalEntryRequest struct {
	OccurredAt string `json:"occurred_at"`
	Title      string `json:"title"`
	Note       string `json:"note" binding:"required"`
}

func registerJournalRoutes(r *gin.Engine, userDB *db.UserRepository, journalDB *db.JournalRepository) {
	r.GET("/api/journal", integrationAuth(userDB), func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		limit := 30
		if raw := c.Query("limit"); raw != "" {
			if parsed, err := strconv.Atoi(raw); err == nil {
				limit = parsed
			}
		}

		entries, err := journalDB.ListByUser(c.Request.Context(), user.ID, limit)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load journal"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"entries": mapJournalEntryResponses(entries)})
	})

	r.POST("/api/journal", integrationAuth(userDB), func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		var req createJournalEntryRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		if req.OccurredAt == "" {
			req.OccurredAt = time.Now().UTC().Format(time.RFC3339)
		}
		entry, err := journalDB.Create(c.Request.Context(), user.ID, db.CreateJournalEntryInput{
			OccurredAt: req.OccurredAt,
			Title:      req.Title,
			Note:       req.Note,
		})
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to create journal entry", "error": err.Error()})
			return
		}

		c.JSON(http.StatusCreated, gin.H{"entry": mapJournalEntryResponse(entry)})
	})

	r.DELETE("/api/journal/:entryID", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		entryID, ok := parseInt64Param(c, "entryID")
		if !ok {
			return
		}

		if err := journalDB.Delete(c.Request.Context(), user.ID, entryID); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "journal entry not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to delete journal entry"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "journal entry deleted"})
	})
}
