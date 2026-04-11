package routes

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/studydebt/db"
)

type debtChangeRequest struct {
	Amount int `json:"amount" binding:"required"`
}

type studyRequest struct {
	Hours int `json:"hours" binding:"required"`
}

func registerDebtRoutes(r *gin.Engine, userDB *db.UserRepository) {
	r.POST("/api/debt", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		username, err := getAuthenticatedUsername(c)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"message": "login required"})
			return
		}

		var req debtChangeRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		amount := req.Amount

		user, err := userDB.AdjustDebtByUsername(c.Request.Context(), username, amount)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to update debt", "error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"message": fmt.Sprintf("Debt changed by %d", amount),
			"debt":    user.Debt,
		})
	})

	r.POST("/api/study", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		username, err := getAuthenticatedUsername(c)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"message": "login required"})
			return
		}

		var req studyRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		if req.Hours <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"message": "hours must be greater than 0"})
			return
		}

		user, err := userDB.LogStudyByUsername(c.Request.Context(), username, req.Hours)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to log study session", "error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"message": fmt.Sprintf("Logged %d study hours", req.Hours),
			"debt":    user.Debt,
		})
	})
}
