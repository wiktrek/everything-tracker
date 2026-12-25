package db

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID        int64
	Username  string
	Password  string
	CreatedAt time.Time
	Email     string
	IsPublic  bool
}

type CreateUserInput struct {
	Username string
	Password string
	Email    string
}

type UpdateProfileInput struct {
	Email    *string
	IsPublic *bool
}

type ChangePasswordInput struct {
	PreviousPassword string
	NewPassword      string
}

type UserRepository struct {
	db *sql.DB
}

func NewUserRepository(db *sql.DB) *UserRepository {
	return &UserRepository{db: db}
}

func (r *UserRepository) CreateWithSettings(ctx context.Context, in CreateUserInput, isPublic bool) (User, error) {
	hashedPassword, err := hashPassword(in.Password)
	if err != nil {
		return User{}, err
	}

	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return User{}, err
	}

	defer func() {
		_ = tx.Rollback()
	}()

	settingsID, err := createSettingsTx(tx, isPublic)
	if err != nil {
		return User{}, err
	}

	var userID int64
	err = tx.QueryRowContext(
		ctx,
		`INSERT INTO users (username, password, email, settings) VALUES ($1, $2, $3, $4) RETURNING id`,
		in.Username,
		hashedPassword,
		in.Email,
		settingsID,
	).Scan(&userID)
	if err != nil {
		return User{}, err
	}

	if err := tx.Commit(); err != nil {
		return User{}, err
	}

	return r.GetByID(ctx, userID)
}

func (r *UserRepository) GetByID(ctx context.Context, id int64) (User, error) {
	var user User

	err := r.db.QueryRowContext(
		ctx,
		`SELECT u.id, u.username, u.password, u.createdat, u.email,
		 COALESCE(s.is_public, FALSE)
		 FROM users u
		 LEFT JOIN settings s ON s.id = u.settings
		 WHERE u.id = $1`,
		id,
	).Scan(
		&user.ID,
		&user.Username,
		&user.Password,
		&user.CreatedAt,
		&user.Email,
		&user.IsPublic,
	)
	if err != nil {
		return User{}, err
	}

	return user, nil
}

func (r *UserRepository) GetByUsername(ctx context.Context, username string) (User, error) {
	var user User

	err := r.db.QueryRowContext(
		ctx,
		`SELECT u.id, u.username, u.password, u.createdat, u.email,
		 COALESCE(s.is_public, FALSE)
		 FROM users u
		 LEFT JOIN settings s ON s.id = u.settings
		 WHERE u.username = $1`,
		username,
	).Scan(
		&user.ID,
		&user.Username,
		&user.Password,
		&user.CreatedAt,
		&user.Email,
		&user.IsPublic,
	)
	if err != nil {
		return User{}, err
	}

	return user, nil
}

func (r *UserRepository) UpdateProfileByUsername(ctx context.Context, username string, in UpdateProfileInput) (User, error) {
	currentUser, err := r.GetByUsername(ctx, username)
	if err != nil {
		return User{}, err
	}

	newEmail := currentUser.Email
	if in.Email != nil {
		trimmed := strings.TrimSpace(*in.Email)
		if trimmed != "" {
			newEmail = trimmed
		}
	}

	newIsPublic := currentUser.IsPublic
	if in.IsPublic != nil {
		newIsPublic = *in.IsPublic
	}

	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return User{}, err
	}

	defer func() {
		_ = tx.Rollback()
	}()

	var userID int64
	var settingsID sql.NullInt64
	err = tx.QueryRowContext(
		ctx,
		`UPDATE users SET email = $1 WHERE username = $2 RETURNING id, settings`,
		newEmail,
		username,
	).Scan(&userID, &settingsID)
	if err != nil {
		return User{}, err
	}

	if !settingsID.Valid {
		newSettingsID, err := createSettingsTx(tx, newIsPublic)
		if err != nil {
			return User{}, err
		}

		if _, err := tx.ExecContext(ctx, `UPDATE users SET settings = $1 WHERE id = $2`, newSettingsID, userID); err != nil {
			return User{}, err
		}
	} else {
		result, err := tx.ExecContext(
			ctx,
			`UPDATE settings SET is_public = $1 WHERE id = $2`,
			newIsPublic,
			settingsID.Int64,
		)
		if err != nil {
			return User{}, err
		}

		affected, err := result.RowsAffected()
		if err != nil {
			return User{}, err
		}
		if affected == 0 {
			newSettingsID, err := createSettingsTx(tx, newIsPublic)
			if err != nil {
				return User{}, err
			}

			if _, err := tx.ExecContext(ctx, `UPDATE users SET settings = $1 WHERE id = $2`, newSettingsID, userID); err != nil {
				return User{}, err
			}
		}
	}

	if err := tx.Commit(); err != nil {
		return User{}, err
	}

	return r.GetByID(ctx, userID)
}

func (r *UserRepository) ChangePasswordByUsername(ctx context.Context, username string, in ChangePasswordInput) error {
	if strings.TrimSpace(in.PreviousPassword) == "" || strings.TrimSpace(in.NewPassword) == "" {
		return fmt.Errorf("previous and new passwords are required")
	}

	user, err := r.GetByUsername(ctx, username)
	if err != nil {
		return err
	}

	if !verifyPassword(user.Password, in.PreviousPassword) {
		return fmt.Errorf("previous password is incorrect")
	}

	hashedPassword, err := hashPassword(in.NewPassword)
	if err != nil {
		return err
	}

	if _, err := r.db.ExecContext(ctx, `UPDATE users SET password = $1 WHERE username = $2`, hashedPassword, username); err != nil {
		return err
	}

	return nil
}

func (r *UserRepository) VerifyUserCredentials(ctx context.Context, username, password string) (User, error) {
	if strings.TrimSpace(username) == "" || strings.TrimSpace(password) == "" {
		return User{}, fmt.Errorf("username and password are required")
	}

	user, err := r.GetByUsername(ctx, username)
	if err != nil {
		return User{}, err
	}

	if !verifyPassword(user.Password, password) {
		return User{}, fmt.Errorf("invalid credentials")
	}

	if user, err = r.GetByID(ctx, user.ID); err != nil {
		return User{}, err
	}

	return user, nil
}

func hashPassword(password string) (string, error) {
	if strings.TrimSpace(password) == "" {
		return "", fmt.Errorf("password is required")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}

	return string(hash), nil
}

func verifyPassword(storedHash, plainPassword string) bool {
	if strings.TrimSpace(plainPassword) == "" {
		return false
	}

	return bcrypt.CompareHashAndPassword([]byte(storedHash), []byte(plainPassword)) == nil
}

const createUsersTableSQL = `
	CREATE TABLE IF NOT EXISTS users (
		id BIGSERIAL PRIMARY KEY,
		username VARCHAR(255) NOT NULL UNIQUE,
		password VARCHAR(255) NOT NULL,
		password_scheme VARCHAR(16) NOT NULL DEFAULT 'bcrypt',
		createdat TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		email VARCHAR(255) NOT NULL,
		settings BIGINT NULL,
		CONSTRAINT users_password_scheme_check CHECK (password_scheme = 'bcrypt'),
		CONSTRAINT fk_users_settings FOREIGN KEY (settings) REFERENCES settings(id)
	);
`

func ensureUsersTable(db *sql.DB) error {
	if _, err := db.Exec(createUsersTableSQL); err != nil {
		return err
	}

	if _, err := db.Exec("ALTER TABLE users ADD COLUMN IF NOT EXISTS integration_key BYTEA UNIQUE"); err != nil {
		return err
	}
	if _, err := db.Exec(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_scheme VARCHAR(16) NOT NULL DEFAULT 'bcrypt'`); err != nil {
		return err
	}

	if _, err := db.Exec(`UPDATE users SET password_scheme = 'bcrypt' WHERE password_scheme IS DISTINCT FROM 'bcrypt'`); err != nil {
		return err
	}

	if err := migrateLegacyPlaintextPasswords(db); err != nil {
		return err
	}

	if _, err := db.Exec(`
		DO $$
		BEGIN
			IF NOT EXISTS (
				SELECT 1
				FROM pg_constraint
				WHERE conname = 'users_password_scheme_check'
			) THEN
				ALTER TABLE users
				ADD CONSTRAINT users_password_scheme_check CHECK (password_scheme = 'bcrypt');
			END IF;
		END
		$$;
	`); err != nil {
		return err
	}

	return nil
}

func migrateLegacyPlaintextPasswords(db *sql.DB) error {
	rows, err := db.Query(`SELECT id, password FROM users`)
	if err != nil {
		return err
	}
	defer rows.Close()

	type rowData struct {
		id       int64
		password string
	}

	rowsToMigrate := make([]rowData, 0)
	for rows.Next() {
		var item rowData
		if err := rows.Scan(&item.id, &item.password); err != nil {
			return err
		}
		if !isBcryptHash(item.password) {
			rowsToMigrate = append(rowsToMigrate, item)
		}
	}

	if err := rows.Err(); err != nil {
		return err
	}

	for _, item := range rowsToMigrate {
		hashedPassword, err := hashPassword(item.password)
		if err != nil {
			return err
		}
		if _, err := db.Exec(`UPDATE users SET password = $1, password_scheme = 'bcrypt' WHERE id = $2`, hashedPassword, item.id); err != nil {
			return err
		}
		log.Printf("migrated plaintext password for user id %d to bcrypt", item.id)
	}

	return nil
}

func isBcryptHash(password string) bool {
	return strings.HasPrefix(password, "$2a$") || strings.HasPrefix(password, "$2b$") || strings.HasPrefix(password, "$2y$")
}

func (r *UserRepository) SetIntegrationKey(ctx context.Context, id int64, digest []byte) error {
	_, err := r.db.ExecContext(ctx, "UPDATE users SET integration_key = $1 WHERE id = $2", digest, id)
	return err
}

func (r *UserRepository) IntegrationUser(ctx context.Context, digest []byte) (User, error) {
	var user User
	err := r.db.QueryRowContext(ctx, "SELECT id FROM users WHERE integration_key = $1", digest).Scan(&user.ID)
	return user, err
}
