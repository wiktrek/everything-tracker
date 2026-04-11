package routes

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

const csrfCookieName = "studydebt_csrf"

func ensureCSRFToken(c *gin.Context) string {
	token, err := c.Cookie(csrfCookieName)
	if err == nil && token != "" {
		return token
	}

	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return ""
	}

	token = hex.EncodeToString(buf)
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(csrfCookieName, token, 60*60*24*30, "/", "", shouldUseSecureCookies(c), false)
	return token
}

func validateCSRF(c *gin.Context) bool {
	cookieToken, err := c.Cookie(csrfCookieName)
	if err != nil || cookieToken == "" {
		return false
	}

	provided := strings.TrimSpace(c.GetHeader("X-CSRF-Token"))
	if provided == "" {
		provided = strings.TrimSpace(c.PostForm("_csrf"))
	}
	if provided == "" {
		return false
	}

	if len(cookieToken) != len(provided) {
		return false
	}

	return subtle.ConstantTimeCompare([]byte(cookieToken), []byte(provided)) == 1
}
