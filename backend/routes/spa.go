package routes

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
)

func registerSPARoutes(r *gin.Engine) {
	distDir := resolveDistDir()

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

func resolveDistDir() string {
	candidates := []string{
		filepath.Join("web", "dist"),
		filepath.Join("backend", "web", "dist"),
	}

	for _, dir := range candidates {
		info, err := os.Stat(dir)
		if err == nil && info.IsDir() {
			return dir
		}
	}

	return candidates[0]
}

func serveSPAIndex(c *gin.Context, distDir string) {
	clientAsset, err := findClientAsset(distDir)
	if err != nil {
		c.String(http.StatusServiceUnavailable, "frontend build not found; run bun install and bun run build")
		return
	}

	manifestPath := filepath.Join(distDir, ".vite", "manifest.json")
	manifestJSON, err := os.ReadFile(manifestPath)
	if err != nil {
		c.String(http.StatusServiceUnavailable, "frontend manifest not found; run bun run build")
		return
	}

	type viteManifestEntry struct {
		File string   `json:"file"`
		CSS  []string `json:"css"`
	}

	type clientManifestEntry struct {
		Output string   `json:"output"`
		Assets []string `json:"assets"`
	}

	manifest := map[string]viteManifestEntry{}
	if err := json.Unmarshal(manifestJSON, &manifest); err != nil {
		c.String(http.StatusServiceUnavailable, "frontend manifest is invalid; run bun run build")
		return
	}

	clientManifest := make(map[string]clientManifestEntry, len(manifest))
	for key, entry := range manifest {
		if entry.File == "" {
			continue
		}

		transformed := clientManifestEntry{}
		transformed.Output = "/" + filepath.ToSlash(entry.File)
		transformed.Assets = make([]string, 0, len(entry.CSS))
		for _, asset := range entry.CSS {
			transformed.Assets = append(transformed.Assets, "/"+filepath.ToSlash(asset))
		}
		clientManifest[key] = transformed
	}

	clientAssets := clientManifest["virtual:$vinxi/handler/client"].Assets

	manifestScript, err := json.Marshal(clientManifest)
	if err != nil {
		c.String(http.StatusServiceUnavailable, "frontend manifest could not be prepared")
		return
	}

	c.Header("Content-Type", "text/html; charset=utf-8")
	c.String(http.StatusOK, fmt.Sprintf(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Everything Tracker</title>
    <meta
      name="description"
      content="A flexible personal tracker for debt-style balances, time spent, counts, and time-since metrics."
    />
%s
    <script>
      window.manifest = %s;
    </script>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="%s"></script>
  </body>
</html>`, renderStyleLinks(clientAssets), manifestScript, clientAsset))
}

func renderStyleLinks(assets []string) string {
	if len(assets) == 0 {
		return ""
	}

	var builder strings.Builder
	for _, asset := range assets {
		builder.WriteString("    <link rel=\"stylesheet\" href=\"")
		builder.WriteString(asset)
		builder.WriteString("\" />\n")
	}
	return builder.String()
}

func findClientAsset(distDir string) (string, error) {
	manifestPath := filepath.Join(distDir, ".vite", "manifest.json")
	manifestJSON, err := os.ReadFile(manifestPath)
	if err != nil {
		return "", err
	}

	type manifestEntry struct {
		File string `json:"file"`
	}

	manifest := map[string]manifestEntry{}
	if err := json.Unmarshal(manifestJSON, &manifest); err == nil {
		if entry, ok := manifest["virtual:$vinxi/handler/client"]; ok && entry.File != "" {
			return "/" + filepath.ToSlash(entry.File), nil
		}
	}

	matches, err := filepath.Glob(filepath.Join(distDir, "assets", "client-*.js"))
	if err != nil {
		return "", err
	}
	if len(matches) == 0 {
		return "", os.ErrNotExist
	}

	return "/" + filepath.ToSlash(filepath.Join("assets", filepath.Base(matches[len(matches)-1]))), nil
}
