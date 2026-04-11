package db

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID        int64
	Username  string
	Password  string
	Debt      int
	CreatedAt time.Time
	Email     string
	Settings  *int64
	IsPublic  bool
}

type CreateUserInput struct {
	Username string
	Password string
	Debt     int
	Email    string
	Settings *int64
}

type UpdateProfileInput struct {
	Email    *string
	IsPublic *bool
}

type ChangePasswordInput struct {
	PreviousPassword string
	NewPassword      string
}

type PublicDebtProfile struct {
	Username string
	Debt     int
}

type UserRepository struct {
	db *sql.DB
}

func NewUserRepository(db *sql.DB) *UserRepository {
	return &UserRepository{db: db}
}

func (r *UserRepository) Create(ctx context.Context, in CreateUserInput) (User, error) {
	hashedPassword, err := hashPassword(in.Password)
	if err != nil {
		return User{}, err
	}

	var settings sql.NullInt64
	if in.Settings != nil {
		settings = sql.NullInt64{Int64: *in.Settings, Valid: true}
	}

	var id int64
	err = r.db.QueryRowContext(
		ctx,
		`INSERT INTO users (username, password, debt, email, settings) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
		in.Username,
		hashedPassword,
		in.Debt,
		in.Email,
		settings,
	).Scan(&id)
	if err != nil {
		return User{}, err
	}

	return r.GetByID(ctx, id)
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
		`INSERT INTO users (username, password, debt, email, settings) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
		in.Username,
		hashedPassword,
		in.Debt,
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
	var settings sql.NullInt64

	err := r.db.QueryRowContext(
		ctx,
		`SELECT u.id, u.username, u.password, u.debt, u.createdat, u.email, u.settings, COALESCE(s.is_public, FALSE)
		 FROM users u
		 LEFT JOIN settings s ON s.id = u.settings
		 WHERE u.id = $1`,
		id,
	).Scan(
		&user.ID,
		&user.Username,
		&user.Password,
		&user.Debt,
		&user.CreatedAt,
		&user.Email,
		&settings,
		&user.IsPublic,
	)
	if err != nil {
		return User{}, err
	}

	if settings.Valid {
		v := settings.Int64
		user.Settings = &v
	}

	return user, nil
}

func (r *UserRepository) GetByUsername(ctx context.Context, username string) (User, error) {
	var user User
	var settings sql.NullInt64

	err := r.db.QueryRowContext(
		ctx,
		`SELECT u.id, u.username, u.password, u.debt, u.createdat, u.email, u.settings, COALESCE(s.is_public, FALSE)
		 FROM users u
		 LEFT JOIN settings s ON s.id = u.settings
		 WHERE u.username = $1`,
		username,
	).Scan(
		&user.ID,
		&user.Username,
		&user.Password,
		&user.Debt,
		&user.CreatedAt,
		&user.Email,
		&settings,
		&user.IsPublic,
	)
	if err != nil {
		return User{}, err
	}

	if settings.Valid {
		v := settings.Int64
		user.Settings = &v
	}

	return user, nil
}

func (r *UserRepository) ListTopPublicProfilesByDebt(ctx context.Context, limit int) ([]PublicDebtProfile, error) {
	if limit <= 0 {
		limit = 10
	}

	rows, err := r.db.QueryContext(
		ctx,
		`SELECT u.username, u.debt
		 FROM users u
		 JOIN settings s ON s.id = u.settings
		 WHERE s.is_public = TRUE
		 ORDER BY u.debt DESC, u.username ASC
		 LIMIT $1`,
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	profiles := make([]PublicDebtProfile, 0)
	for rows.Next() {
		var p PublicDebtProfile
		if err := rows.Scan(&p.Username, &p.Debt); err != nil {
			return nil, err
		}
		profiles = append(profiles, p)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return profiles, nil
}

func (r *UserRepository) AdjustDebtByUsername(ctx context.Context, username string, delta int) (User, error) {
	var id int64
	err := r.db.QueryRowContext(
		ctx,
		`UPDATE users SET debt = debt + $1 WHERE username = $2 RETURNING id`,
		delta,
		username,
	).Scan(&id)
	if err != nil {
		return User{}, err
	}

	return r.GetByID(ctx, id)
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
		if _, err := tx.ExecContext(ctx, `UPDATE settings SET is_public = $1 WHERE id = $2`, newIsPublic, settingsID.Int64); err != nil {
			return User{}, err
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

	ok, err := r.verifyAndMigrateLegacyPassword(ctx, user, in.PreviousPassword)
	if err != nil {
		return err
	}
	if !ok {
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

	ok, err := r.verifyAndMigrateLegacyPassword(ctx, user, password)
	if err != nil {
		return User{}, err
	}

	if !ok {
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

func (r *UserRepository) verifyAndMigrateLegacyPassword(ctx context.Context, user User, plainPassword string) (bool, error) {
	if verifyPassword(user.Password, plainPassword) {
		return true, nil
	}

	// One-time compatibility migration for old plaintext rows.
	if user.Password != plainPassword {
		return false, nil
	}

	hashedPassword, err := hashPassword(plainPassword)
	if err != nil {
		return false, err
	}

	if _, err := r.db.ExecContext(ctx, `UPDATE users SET password = $1 WHERE id = $2`, hashedPassword, user.ID); err != nil {
		return false, err
	}

	return true, nil
}

const createUsersTableSQL = `
	CREATE TABLE IF NOT EXISTS users (
		id BIGSERIAL PRIMARY KEY,
		username VARCHAR(255) NOT NULL UNIQUE,
		password VARCHAR(255) NOT NULL,
		debt INT NOT NULL DEFAULT 0,
		createdat TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		email VARCHAR(255) NOT NULL,
		settings BIGINT NULL,
		CONSTRAINT fk_users_settings FOREIGN KEY (settings) REFERENCES settings(id)
	);
`

func ensureUsersTable(db *sql.DB) error {
	_, err := db.Exec(createUsersTableSQL)
	return err
}
