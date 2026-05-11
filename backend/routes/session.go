package routes

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

type registerAccountRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
	Email    string `json:"email" binding:"required"`
	Public   bool   `json:"public"`
}

type sessionLoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type accountUpdateRequest struct {
	Email  *string `json:"email"`
	Public *bool   `json:"public"`
}

type accountPasswordRequest struct {
	PreviousPassword string `json:"previous_password" binding:"required"`
	NewPassword      string `json:"new_password" binding:"required"`
}

func registerSessionRoutes(r *gin.Engine, userDB *db.UserRepository) {
	r.GET("/api/session", func(c *gin.Context) {
		csrfToken := ensureCSRFToken(c)
		user, ok := currentUserOrGuest(c, userDB)
		if !ok {
			c.JSON(http.StatusOK, gin.H{
				"authenticated": false,
				"csrf_token":    csrfToken,
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"authenticated": true,
			"csrf_token":    csrfToken,
			"user":          mapAccountResponse(user),
		})
	})

	r.POST("/api/register", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		var req registerAccountRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		user, err := userDB.CreateWithSettings(c.Request.Context(), db.CreateUserInput{
			Username: strings.TrimSpace(req.Username),
			Password: req.Password,
			Email:    strings.TrimSpace(req.Email),
		}, req.Public)
		if err != nil {
			if strings.Contains(strings.ToLower(err.Error()), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"message": "username already exists"})
				return
			}
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to create account", "error": err.Error()})
			return
		}

		setAuthCookie(c, user.Username)
		c.JSON(http.StatusCreated, gin.H{
			"message": "account created",
			"user":    mapAccountResponse(user),
		})
	})

	r.POST("/api/login", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		var req sessionLoginRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		user, err := userDB.VerifyUserCredentials(c.Request.Context(), strings.TrimSpace(req.Username), req.Password)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid username or password"})
			return
		}

		setAuthCookie(c, user.Username)
		c.JSON(http.StatusOK, gin.H{
			"message": "logged in",
			"user":    mapAccountResponse(user),
		})
	})

	r.POST("/api/logout", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		c.SetSameSite(http.SameSiteLaxMode)
		c.SetCookie(authCookieName, "", -1, "/", "", shouldUseSecureCookies(c), true)
		c.JSON(http.StatusOK, gin.H{"message": "logged out"})
	})

	r.PUT("/api/account", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		var req accountUpdateRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		updatedUser, err := userDB.UpdateProfileByUsername(c.Request.Context(), user.Username, db.UpdateProfileInput{
			Email:    req.Email,
			IsPublic: req.Public,
		})
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to update account", "error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "account updated",
			"user":    mapAccountResponse(updatedUser),
		})
	})

	r.PUT("/api/account/password", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		user, ok := requireAuthenticatedUser(c, userDB)
		if !ok {
			return
		}

		var req accountPasswordRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		if err := userDB.ChangePasswordByUsername(c.Request.Context(), user.Username, db.ChangePasswordInput{
			PreviousPassword: req.PreviousPassword,
			NewPassword:      req.NewPassword,
		}); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "password updated"})
	})
}

func currentUserOrGuest(c *gin.Context, userDB *db.UserRepository) (db.User, bool) {
	username, err := getAuthenticatedUsername(c)
	if err != nil {
		return db.User{}, false
	}

	user, err := userDB.GetByUsername(c.Request.Context(), username)
	if err != nil {
		return db.User{}, false
	}

	return user, true
}

func mapAccountResponse(user db.User) gin.H {
	return gin.H{
		"id":         user.ID,
		"username":   user.Username,
		"email":      user.Email,
		"public":     user.IsPublic,
		"created_at": user.CreatedAt.Format("2006-01-02T15:04:05Z07:00"),
	}
}
