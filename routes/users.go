package routes

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/studydebt/db"
)

type createUserRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
	Debt     int    `json:"debt"`
	Email    string `json:"email" binding:"required"`
	Public   bool   `json:"public"`
}

type updateUserRequest struct {
	Email  *string `json:"email"`
	Public *bool   `json:"public"`
}

type changePasswordRequest struct {
	PreviousPassword string `json:"previous_password" binding:"required"`
	NewPassword      string `json:"new_password" binding:"required"`
}

type loginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type userResponse struct {
	ID        int64  `json:"id"`
	Username  string `json:"username"`
	Debt      int    `json:"debt"`
	CreatedAt string `json:"createdat"`
	Email     string `json:"email"`
	Settings  *int64 `json:"settings"`
}

func registerUserRoutes(r *gin.Engine, userDB *db.UserRepository) {
	r.POST("/api/login", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		var req loginRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		user, err := userDB.VerifyUserCredentials(c.Request.Context(), req.Username, req.Password)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid username or password"})
			return
		}

		setAuthCookie(c, user.Username)
		c.JSON(http.StatusOK, gin.H{"message": "logged in", "username": user.Username})
	})

	r.POST("/login", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		username := strings.TrimSpace(c.PostForm("username"))
		password := c.PostForm("password")

		user, err := userDB.VerifyUserCredentials(c.Request.Context(), username, password)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid username or password"})
			return
		}

		setAuthCookie(c, user.Username)
		c.Redirect(http.StatusSeeOther, "/"+user.Username)
	})

	r.POST("/api/users", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		var req createUserRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		user, err := userDB.CreateWithSettings(c.Request.Context(), db.CreateUserInput{
			Username: req.Username,
			Password: req.Password,
			Debt:     req.Debt,
			Email:    req.Email,
		}, req.Public)
		if err != nil {
			if strings.Contains(strings.ToLower(err.Error()), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"message": "username already exists"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to create user", "error": err.Error()})
			return
		}

		setAuthCookie(c, user.Username)

		c.JSON(http.StatusCreated, mapUserResponse(user))
	})

	r.POST("/users", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		username := c.PostForm("username")
		password := c.PostForm("password")
		email := c.PostForm("email")
		if username == "" || password == "" || email == "" {
			c.JSON(http.StatusBadRequest, gin.H{"message": "username, password and email are required"})
			return
		}

		debt, err := strconv.Atoi(c.PostForm("debt"))
		if err != nil {
			debt = 0
		}

		isPublic := c.PostForm("public") == "on"

		user, err := userDB.CreateWithSettings(c.Request.Context(), db.CreateUserInput{
			Username: username,
			Password: password,
			Debt:     debt,
			Email:    email,
		}, isPublic)
		if err != nil {
			if strings.Contains(strings.ToLower(err.Error()), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"message": "username already exists"})
				return
			}
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to create user", "error": err.Error()})
			return
		}

		setAuthCookie(c, user.Username)
		c.Redirect(http.StatusSeeOther, "/"+user.Username)
	})

	r.GET("/api/users/:id", func(c *gin.Context) {
		id, err := strconv.ParseInt(c.Param("id"), 10, 64)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid user id"})
			return
		}

		user, err := userDB.GetByID(c.Request.Context(), id)
		if err != nil {
			if err == sql.ErrNoRows {
				c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to get user"})
			return
		}

		viewer, _ := getAuthenticatedUsername(c)
		isOwner := viewer == user.Username
		if !user.IsPublic && !isOwner {
			c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
			return
		}

		resp := gin.H{
			"id":         user.ID,
			"username":   user.Username,
			"debt":       user.Debt,
			"created_at": user.CreatedAt.Format("2006-01-02 15:04:05"),
			"public":     user.IsPublic,
		}
		if isOwner {
			resp["email"] = user.Email
		}

		c.JSON(http.StatusOK, resp)
	})

	r.PUT("/api/users/:username", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		targetUser := c.Param("username")
		viewer, err := getAuthenticatedUsername(c)
		if err != nil || viewer != targetUser {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}

		var req updateUserRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		user, err := userDB.UpdateProfileByUsername(c.Request.Context(), targetUser, db.UpdateProfileInput{
			Email:    req.Email,
			IsPublic: req.Public,
		})
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to update profile", "error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, mapUserResponse(user))
	})

	r.POST("/:username/edit", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		targetUser := c.Param("username")
		viewer, err := getAuthenticatedUsername(c)
		if err != nil || viewer != targetUser {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}

		email := strings.TrimSpace(c.PostForm("email"))
		if email == "" {
			c.JSON(http.StatusBadRequest, gin.H{"message": "email is required"})
			return
		}
		isPublic := c.PostForm("public") == "on"

		updateInput := db.UpdateProfileInput{IsPublic: &isPublic, Email: &email}

		if _, err := userDB.UpdateProfileByUsername(c.Request.Context(), targetUser, updateInput); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to update profile", "error": err.Error()})
			return
		}

		c.Redirect(http.StatusSeeOther, "/"+targetUser)
	})

	r.PUT("/api/users/:username/password", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		targetUser := c.Param("username")
		viewer, err := getAuthenticatedUsername(c)
		if err != nil || viewer != targetUser {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}

		var req changePasswordRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid request body"})
			return
		}

		if err := userDB.ChangePasswordByUsername(c.Request.Context(), targetUser, db.ChangePasswordInput{
			PreviousPassword: req.PreviousPassword,
			NewPassword:      req.NewPassword,
		}); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to change password", "error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "password updated"})
	})

	r.POST("/:username/password", func(c *gin.Context) {
		if !validateCSRF(c) {
			c.JSON(http.StatusForbidden, gin.H{"message": "invalid CSRF token"})
			return
		}

		targetUser := c.Param("username")
		viewer, err := getAuthenticatedUsername(c)
		if err != nil || viewer != targetUser {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}

		previousPassword := c.PostForm("previous_password")
		newPassword := c.PostForm("new_password")
		if err := userDB.ChangePasswordByUsername(c.Request.Context(), targetUser, db.ChangePasswordInput{
			PreviousPassword: previousPassword,
			NewPassword:      newPassword,
		}); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "failed to change password", "error": err.Error()})
			return
		}

		c.Redirect(http.StatusSeeOther, "/"+targetUser)
	})
}

func mapUserResponse(user db.User) userResponse {
	return userResponse{
		ID:        user.ID,
		Username:  user.Username,
		Debt:      user.Debt,
		CreatedAt: user.CreatedAt.Format("2006-01-02 15:04:05"),
		Email:     user.Email,
		Settings:  user.Settings,
	}
}
