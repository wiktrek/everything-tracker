package routes

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
)

func registerSPARoutes(r *gin.Engine) {
	distDir := filepath.Join("web", "dist")

	if _, err := os.Stat(filepath.Join(distDir, "assets")); err == nil {
		r.Static("/assets", filepath.Join(distDir, "assets"))
	}

	r.GET("/", func(c *gin.Context) {
		ensureCSRFToken(c)
		serveSPAIndex(c, distDir)
	})

	r.NoRoute(func(c *gin.Context) {
		if strings.HasPrefix(c.Request.URL.Path, "/api/") {
			c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
			return
		}

		ensureCSRFToken(c)
		serveSPAIndex(c, distDir)
	})
}

func serveSPAIndex(c *gin.Context, distDir string) {
	indexPath := filepath.Join(distDir, "index.html")
	if _, err := os.Stat(indexPath); err != nil {
		c.String(http.StatusServiceUnavailable, "frontend build not found; run bun install and bun run build")
		return
	}

	c.File(indexPath)
}
