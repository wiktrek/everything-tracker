package routes

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/wiktrek/tracker/db"
)

type testKeys struct{}

func (testKeys) IntegrationUser(_ context.Context, digest []byte) (db.User, error) {
	want := sha256.Sum256([]byte("et_valid"))
	if string(digest) != string(want[:]) {
		return db.User{}, sql.ErrNoRows
	}
	return db.User{ID: 42}, nil
}

func TestIntegrationAuth(t *testing.T) {
	r := gin.New()
	r.POST("/entries", integrationAuth(testKeys{}), func(c *gin.Context) {
		if c.GetHeader("Authorization") != "" {
			user, ok := requireAuthenticatedUser(c, nil)
			if !ok || user.ID != 42 {
				t.Fatal("wrong owner")
			}
		}
		c.Status(204)
	})
	for _, test := range []struct {
		header string
		csrf   bool
		status int
	}{
		{"Bearer et_valid", false, 204}, {"Bearer et_revoked", true, 401}, {"Basic et_valid", true, 401}, {"", false, 403}, {"", true, 204},
	} {
		req := httptest.NewRequest("POST", "/entries", nil)
		req.Header.Set("Authorization", test.header)
		if test.csrf {
			req.AddCookie(&http.Cookie{Name: csrfCookieName, Value: "test"})
			req.Header.Set("X-CSRF-Token", "test")
		}
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != test.status {
			t.Errorf("%+v got %d", test, w.Code)
		}
	}
}

func TestKeyCannotManageAccount(t *testing.T) {
	r := gin.New()
	Register(r, nil, nil, nil, nil)
	for _, path := range []string{"/api/integration-key", "/api/trackers", "/api/logout"} {
		req := httptest.NewRequest("POST", path, nil)
		req.Header.Set("Authorization", "Bearer et_valid")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != 403 {
			t.Errorf("%s got %d", path, w.Code)
		}
	}
}
