package routes

import (
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

type createTrackerRequest struct {
	Name           string          `json:"name" binding:"required"`
	Description    string          `json:"description"`
	Kind           db.TrackerKind  `json:"kind" binding:"required"`
	Unit           string          `json:"unit"`
	InitialValue   float64         `json:"initial_value"`
	TargetValue    *float64        `json:"target_value"`
	DefaultAmount  *float64        `json:"default_amount"`
	IncreaseAmount float64         `json:"increase_amount"`
	IncreasePeriod int             `json:"increase_period"`
	Color          string          `json:"color"`
	Config         json.RawMessage `json:"config"`
}

type updateTrackerRequest struct {
	Name           *string          `json:"name"`
	Description    *string          `json:"description"`
	Kind           *db.TrackerKind  `json:"kind"`
	Unit           *string          `json:"unit"`
	InitialValue   *float64         `json:"initial_value"`
	TargetValue    *float64         `json:"target_value"`
	DefaultAmount  *float64         `json:"default_amount"`
	IncreaseAmount *float64         `json:"increase_amount"`
	IncreasePeriod *int             `json:"increase_period"`
	Color          *string          `json:"color"`
	Archived       *bool            `json:"archived"`
	Config         *json.RawMessage `json:"config"`
}

type createTrackerEntryRequest struct {
	Amount        *float64        `json:"amount"`
	OccurredAt    *string         `json:"occurred_at"`
	EffectiveDate *string         `json:"effective_date"`
	Note          string          `json:"note"`
	Metadata      json.RawMessage `json:"metadata"`
}

func registerTrackerRoutes(r *gin.Engine, userDB *db.UserRepository, trackerDB *db.TrackerRepository) {
	r.GET("/api/trackers", func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		includeArchived := c.Query("include_archived") == "true"
		trackers, err := trackerDB.ListByUser(c.Request.Context(), user.ID, includeArchived)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load trackers"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"trackers": mapTrackerResponses(trackers)})
	})

	r.POST("/api/trackers", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		var req createTrackerRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		tracker, err := trackerDB.Create(c.Request.Context(), user.ID, db.CreateTrackerInput{
			Name:           req.Name,
			Description:    req.Description,
			Kind:           req.Kind,
			Unit:           req.Unit,
			InitialValue:   req.InitialValue,
			TargetValue:    req.TargetValue,
			DefaultAmount:  req.DefaultAmount,
			IncreaseAmount: req.IncreaseAmount,
			IncreasePeriod: req.IncreasePeriod,
			Color:          req.Color,
			Config:         req.Config,
		})
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to create tracker", "error": err.Error()})
			return
		}

		c.JSON(http.StatusCreated, gin.H{"tracker": mapTrackerResponse(tracker)})
	})

	r.GET("/api/trackers/:id", func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackerID, ok := parseInt64Param(c, "id")
		if !ok {
			return
		}

		tracker, err := trackerDB.GetByID(c.Request.Context(), user.ID, trackerID)
		if err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "tracker not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load tracker"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"tracker": mapTrackerResponse(tracker)})
	})

	r.PUT("/api/trackers/:id", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackerID, ok := parseInt64Param(c, "id")
		if !ok {
			return
		}

		body, err := io.ReadAll(c.Request.Body)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		var req updateTrackerRequest
		if err := json.Unmarshal(body, &req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		var raw map[string]json.RawMessage
		if err := json.Unmarshal(body, &raw); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		var targetValue **float64
		if _, exists := raw["target_value"]; exists {
			targetValue = &req.TargetValue
		}

		var defaultAmount **float64
		if _, exists := raw["default_amount"]; exists {
			defaultAmount = &req.DefaultAmount
		}

		tracker, err := trackerDB.Update(c.Request.Context(), user.ID, trackerID, db.UpdateTrackerInput{
			Name:           req.Name,
			Description:    req.Description,
			Kind:           req.Kind,
			Unit:           req.Unit,
			InitialValue:   req.InitialValue,
			TargetValue:    targetValue,
			DefaultAmount:  defaultAmount,
			IncreaseAmount: req.IncreaseAmount,
			IncreasePeriod: req.IncreasePeriod,
			Color:          req.Color,
			Archived:       req.Archived,
			Config:         req.Config,
		})
		if err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "tracker not found"})
				return
			}
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to update tracker", "error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{"tracker": tracker})
	})

	r.DELETE("/api/trackers/:id", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackerID, ok := parseInt64Param(c, "id")
		if !ok {
			return
		}

		if err := trackerDB.Archive(c.Request.Context(), user.ID, trackerID); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "tracker not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to archive tracker"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "tracker archived"})
	})

	r.DELETE("/api/trackers/:id/delete", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackerID, ok := parseInt64Param(c, "id")
		if !ok {
			return
		}

		if err := trackerDB.Delete(c.Request.Context(), user.ID, trackerID); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "tracker not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to delete tracker"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "tracker deleted"})
	})

	r.GET("/api/trackers/:id/entries", func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackerID, ok := parseInt64Param(c, "id")
		if !ok {
			return
		}

		limit := 20
		if raw := c.Query("limit"); raw != "" {
			if parsed, err := strconv.Atoi(raw); err == nil {
				limit = parsed
			}
		}

		entries, err := trackerDB.ListEntriesByTracker(c.Request.Context(), user.ID, trackerID, limit)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load entries"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"entries": mapTrackerEntryResponses(entries)})
	})

	r.POST("/api/trackers/:id/entries", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackerID, ok := parseInt64Param(c, "id")
		if !ok {
			return
		}

		var req createTrackerEntryRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		entry, err := trackerDB.CreateEntry(c.Request.Context(), user.ID, trackerID, db.CreateTrackerEntryInput{
			Amount:        req.Amount,
			OccurredAt:    req.OccurredAt,
			EffectiveDate: req.EffectiveDate,
			Note:          req.Note,
			Metadata:      req.Metadata,
		})
		if err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "tracker not found"})
				return
			}
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to create entry", "error": err.Error()})
			return
		}

		c.JSON(http.StatusCreated, gin.H{"entry": mapTrackerEntryResponse(entry)})
	})

	r.DELETE("/api/trackers/:id/entries/:entryID", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackerID, ok := parseInt64Param(c, "id")
		if !ok {
			return
		}
		entryID, ok := parseInt64Param(c, "entryID")
		if !ok {
			return
		}

		if err := trackerDB.DeleteEntry(c.Request.Context(), user.ID, trackerID, entryID); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				c.JSON(http.StatusNotFound, gin.H{"message": "entry not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to delete entry"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "entry deleted"})
	})

	r.GET("/api/export/trackers.csv", func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		c.Header("Content-Type", "text/csv; charset=utf-8")
		c.Header("Content-Disposition", `attachment; filename="trackers.csv"`)
		if err := trackerDB.WriteTrackersCSV(c.Request.Context(), user.ID, c.Writer); err != nil {
			c.Status(http.StatusInternalServerError)
		}
	})

	r.GET("/api/export/entries.csv", func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		c.Header("Content-Type", "text/csv; charset=utf-8")
		c.Header("Content-Disposition", `attachment; filename="tracker-entries.csv"`)
		if err := trackerDB.WriteEntriesCSV(c.Request.Context(), user.ID, c.Writer); err != nil {
			c.Status(http.StatusInternalServerError)
		}
	})

	r.GET("/api/export.json", func(c *gin.Context) {
		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		trackers, err := trackerDB.ListByUser(c.Request.Context(), user.ID, true)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to export trackers"})
			return
		}
		entries, err := trackerDB.ListAllEntryExportsByUser(c.Request.Context(), user.ID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to export entries"})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"user":     mapAccountResponse(user),
			"trackers": mapExportTrackerRows(trackers),
			"entries":  mapExportEntryRows(entries),
		})
	})
}
