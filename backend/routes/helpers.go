package routes

import (
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

func requireAuthenticatedUser(c *gin.Context, userDB *db.UserRepository) (db.User, bool) {
	if user, ok := c.Get("integrationUser"); ok {
		return user.(db.User), true
	}
	username, err := getAuthenticatedUsername(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "login required"})
		return db.User{}, false
	}

	user, err := userDB.GetByUsername(c.Request.Context(), username)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			c.JSON(http.StatusUnauthorized, gin.H{"message": "login required"})
			return db.User{}, false
		}
		c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to load user"})
		return db.User{}, false
	}

	return user, true
}

func parseInt64Param(c *gin.Context, name string) (int64, bool) {
	value, err := strconv.ParseInt(strings.TrimSpace(c.Param(name)), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid " + name})
		return 0, false
	}
	return value, true
}
