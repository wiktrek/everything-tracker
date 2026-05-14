package db

import (
	"database/sql"
	"fmt"
	"os"
	"strings"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
)

func ConnectDB() (*sql.DB, error) {
	dsn := strings.TrimSpace(os.Getenv("DB_URL"))
	if dsn == "" {
		for _, path := range []string{".env", "../.env"} {
			envVals, err := loadDotEnvFile(path)
			if err != nil {
				continue
			}
			dsn = strings.TrimSpace(envVals["DB_URL"])
			if dsn != "" {
				break
			}
		}
	}
	if dsn == "" {
		return nil, fmt.Errorf("DB_URL is not set")
	}

	db, err := sql.Open("pgx", dsn)
	if err != nil {
		return nil, err
	}

	db.SetConnMaxLifetime(5 * time.Minute)
	db.SetMaxOpenConns(10)
	db.SetMaxIdleConns(10)

	if err := db.Ping(); err != nil {
		db.Close()
		return nil, err
	}

	return db, nil
}

func loadDotEnvFile(path string) (map[string]string, error) {
	content, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}

	values := make(map[string]string)

	lines := strings.Split(string(content), "\n")
	for _, line := range lines {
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
		value = strings.Trim(value, "\"'")
		values[key] = value
	}

	return values, nil
}

func EnsureSchema(db *sql.DB) error {
	if err := ensureSettingsTable(db); err != nil {
		return fmt.Errorf("create settings table: %w", err)
	}

	if err := ensureUsersTable(db); err != nil {
		return fmt.Errorf("create users table: %w", err)
	}

	if err := ensureTrackerTables(db); err != nil {
		return fmt.Errorf("create tracker tables: %w", err)
	}

	if err := ensureJournalTable(db); err != nil {
		return fmt.Errorf("create journal table: %w", err)
	}

	return nil
}
