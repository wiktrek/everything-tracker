package db

import (
	"context"
	"database/sql"
	"time"
)

// DailyActivity stores summed study hours for a given day.
type DailyActivity struct {
	Date  time.Time
	Hours int
}

const createStudyActivityTableSQL = `
	CREATE TABLE IF NOT EXISTS study_activity (
		id BIGSERIAL PRIMARY KEY,
		user_id BIGINT NOT NULL,
		hours INT NOT NULL CHECK (hours > 0),
		activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
		createdat TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
	);
`

func ensureStudyActivityTable(db *sql.DB) error {
	_, err := db.Exec(createStudyActivityTableSQL)
	return err
}

func (r *UserRepository) LogStudyByUsername(ctx context.Context, username string, hours int) (User, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return User{}, err
	}

	defer func() {
		_ = tx.Rollback()
	}()

	var userID int64
	err = tx.QueryRowContext(
		ctx,
		`UPDATE users SET debt = GREATEST(debt - $1, 0) WHERE username = $2 RETURNING id`,
		hours,
		username,
	).Scan(&userID)
	if err != nil {
		return User{}, err
	}

	if _, err := tx.ExecContext(ctx, `INSERT INTO study_activity (user_id, hours) VALUES ($1, $2)`, userID, hours); err != nil {
		return User{}, err
	}

	if err := tx.Commit(); err != nil {
		return User{}, err
	}

	return r.GetByID(ctx, userID)
}

func (r *UserRepository) GetDailyActivityByUsername(ctx context.Context, username string, days int) ([]DailyActivity, error) {
	rows, err := r.db.QueryContext(
		ctx,
		`SELECT sa.activity_date, COALESCE(SUM(sa.hours), 0)
		 FROM users u
		 LEFT JOIN study_activity sa ON sa.user_id = u.id
		 WHERE u.username = $1 AND sa.activity_date >= CURRENT_DATE - ($2 - 1)
		 GROUP BY sa.activity_date
		 ORDER BY sa.activity_date`,
		username,
		days,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	activity := make([]DailyActivity, 0)
	for rows.Next() {
		var item DailyActivity
		if err := rows.Scan(&item.Date, &item.Hours); err != nil {
			return nil, err
		}
		activity = append(activity, item)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return activity, nil
}
