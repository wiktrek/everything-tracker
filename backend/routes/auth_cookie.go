package routes

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const authCookieName = "tracker_auth"

func setAuthCookie(c *gin.Context, username string) {
	expiresAt := time.Now().Add(30 * 24 * time.Hour).Unix()
	payload := fmt.Sprintf("%s|%d", username, expiresAt)
	sig := signPayload(payload)
	token := fmt.Sprintf("%s|%s", payload, sig)
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(authCookieName, token, 60*60*24*30, "/", "", shouldUseSecureCookies(c), true)
}

func getAuthenticatedUsername(c *gin.Context) (string, error) {
	token, err := c.Cookie(authCookieName)
	if err != nil || token == "" {
		return "", fmt.Errorf("missing auth cookie")
	}

	parts := strings.Split(token, "|")
	if len(parts) != 3 {
		return "", fmt.Errorf("invalid auth cookie format")
	}

	username := parts[0]
	expiresAtRaw := parts[1]
	sig := parts[2]
	if username == "" {
		return "", fmt.Errorf("invalid auth cookie username")
	}

	expiresAt, err := strconv.ParseInt(expiresAtRaw, 10, 64)
	if err != nil {
		return "", fmt.Errorf("invalid auth cookie expiry")
	}
	if time.Now().Unix() > expiresAt {
		return "", fmt.Errorf("auth cookie expired")
	}

	payload := fmt.Sprintf("%s|%s", username, expiresAtRaw)
	expectedSig := signPayload(payload)
	if !hmac.Equal([]byte(sig), []byte(expectedSig)) {
		return "", fmt.Errorf("invalid auth cookie signature")
	}

	return username, nil
}

func signPayload(payload string) string {
	secret, _ := getAuthCookieSecret()

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(payload))
	return hex.EncodeToString(mac.Sum(nil))
}

func ValidateAuthCookieConfig() error {
	secret, err := getAuthCookieSecret()
	if err != nil {
		return err
	}

	if len(secret) < 32 {
		return fmt.Errorf("AUTH_COOKIE_SECRET must be at least 32 characters")
	}

	return nil
}

func getAuthCookieSecret() (string, error) {
	secret := strings.TrimSpace(os.Getenv("AUTH_COOKIE_SECRET"))
	if secret != "" {
		return secret, nil
	}

	for _, path := range []string{".env", "../.env"} {
		content, err := os.ReadFile(path)
		if err != nil {
			continue
		}

		for _, line := range strings.Split(string(content), "\n") {
			line = strings.TrimSpace(line)
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}

			parts := strings.SplitN(line, "=", 2)
			if len(parts) != 2 {
				continue
			}

			key := strings.TrimSpace(parts[0])
			value := strings.TrimSpace(parts[1])
			if key != "AUTH_COOKIE_SECRET" {
				continue
			}

			value = strings.Trim(value, "\"'")
			if value == "" {
				return "", fmt.Errorf("AUTH_COOKIE_SECRET must be set")
			}
			return value, nil
		}
	}

	return "", fmt.Errorf("AUTH_COOKIE_SECRET must be set")
}

func shouldUseSecureCookies(c *gin.Context) bool {
	if c.Request.TLS != nil {
		return true
	}

	return strings.EqualFold(c.GetHeader("X-Forwarded-Proto"), "https")
}
