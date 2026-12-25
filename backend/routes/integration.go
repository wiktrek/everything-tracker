package routes

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

type integrationStore interface {
	IntegrationUser(context.Context, []byte) (db.User, error)
}

// Only attach to read and append endpoints. Never fall back to a cookie on invalid credentials.
func integrationAuth(store integrationStore) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if header == "" {
			if c.Request.Method == "POST" && !validateCSRF(c) {
				c.AbortWithStatusJSON(403, gin.H{"message": "invalid CSRF token"})
			}
			return
		}
		scheme, key, _ := strings.Cut(header, " ")
		if strings.EqualFold(scheme, "Bearer") && strings.HasPrefix(key, "et_") {
			digest := sha256.Sum256([]byte(key))
			if user, err := store.IntegrationUser(c.Request.Context(), digest[:]); err == nil {
				c.Set("integrationUser", user)
				return
			}
		}
		c.AbortWithStatusJSON(401, gin.H{"message": "invalid integration key"})
	}
}

func registerIntegrationRoutes(r *gin.Engine, users *db.UserRepository) {
	manage := func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		if !validateCSRF(c) {
			c.JSON(403, gin.H{"message": "invalid CSRF token"})
			return
		}
		user, ok := requireAuthenticatedUser(c, users)
		if !ok {
			return
		}
		var digest []byte
		var key string
		if c.Request.Method == "POST" {
			var buf [32]byte
			if _, err := rand.Read(buf[:]); err != nil {
				c.JSON(500, gin.H{"message": "key generation failed"})
				return
			}
			key = "et_" + hex.EncodeToString(buf[:])
			hash := sha256.Sum256([]byte(key))
			digest = hash[:]
		}
		if err := users.SetIntegrationKey(c.Request.Context(), user.ID, digest); err != nil {
			c.JSON(500, gin.H{"message": "key update failed"})
			return
		}
		if key == "" {
			c.Status(204)
			return
		}
		c.JSON(201, gin.H{"key": key})
	}
	r.POST("/api/integration-key", manage)
	r.DELETE("/api/integration-key", manage)
}
