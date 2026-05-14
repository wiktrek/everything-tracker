package db

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"
)

type JournalEntry struct {
	ID         int64     `json:"id"`
	UserID     int64     `json:"user_id"`
	OccurredAt time.Time `json:"occurred_at"`
	Title      string    `json:"title"`
	Note       string    `json:"note"`
	CreatedAt  time.Time `json:"created_at"`
}

type CreateJournalEntryInput struct {
	OccurredAt string `json:"occurred_at"`
	Title      string `json:"title"`
	Note       string `json:"note"`
}

type JournalRepository struct {
	db *sql.DB
}

func NewJournalRepository(db *sql.DB) *JournalRepository {
	return &JournalRepository{db: db}
}

const createJournalEntriesTableSQL = `
	CREATE TABLE IF NOT EXISTS journal_entries (
		id BIGSERIAL PRIMARY KEY,
		user_id BIGINT NOT NULL,
		entry_date DATE NOT NULL,
		occurred_at TIMESTAMPTZ NULL,
		emoji VARCHAR(32) NOT NULL DEFAULT '',
		title VARCHAR(120) NOT NULL DEFAULT '',
		note TEXT NOT NULL DEFAULT '',
		created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		CONSTRAINT fk_journal_entries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
	);
`

func ensureJournalTable(db *sql.DB) error {
	if _, err := db.Exec(createJournalEntriesTableSQL); err != nil {
		return err
	}

	if _, err := db.Exec(`ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS occurred_at TIMESTAMPTZ NULL`); err != nil {
		return err
	}

	if _, err := db.Exec(`ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS title VARCHAR(120) NOT NULL DEFAULT ''`); err != nil {
		return err
	}

	if _, err := db.Exec(`UPDATE journal_entries SET occurred_at = COALESCE(occurred_at, created_at, entry_date::timestamptz) WHERE occurred_at IS NULL`); err != nil {
		return err
	}

	if _, err := db.Exec(`UPDATE journal_entries SET title = COALESCE(NULLIF(title, ''), emoji) WHERE title = '' AND emoji <> ''`); err != nil {
		return err
	}

	if _, err := db.Exec(`CREATE INDEX IF NOT EXISTS idx_journal_entries_user_date ON journal_entries(user_id, entry_date DESC, created_at DESC)`); err != nil {
		return err
	}

	if _, err := db.Exec(`CREATE INDEX IF NOT EXISTS idx_journal_entries_user_occurred_at ON journal_entries(user_id, occurred_at DESC, created_at DESC)`); err != nil {
		return err
	}

	return nil
}

func (r *JournalRepository) Create(ctx context.Context, userID int64, in CreateJournalEntryInput) (JournalEntry, error) {
	note := strings.TrimSpace(in.Note)
	title := strings.TrimSpace(in.Title)
	occurredAtValue := strings.TrimSpace(in.OccurredAt)

	if note == "" {
		return JournalEntry{}, fmt.Errorf("note is required")
	}
	if occurredAtValue == "" {
		return JournalEntry{}, fmt.Errorf("occurred_at is required")
	}

	occurredAt, err := time.Parse(time.RFC3339, occurredAtValue)
	if err != nil {
		return JournalEntry{}, fmt.Errorf("occurred_at must be a valid datetime")
	}

	var id int64
	err = r.db.QueryRowContext(
		ctx,
		`INSERT INTO journal_entries (user_id, entry_date, occurred_at, title, note)
		 VALUES ($1, $2, $3, $4, $5)
		 RETURNING id`,
		userID,
		occurredAt.Format("2006-01-02"),
		occurredAt,
		title,
		note,
	).Scan(&id)
	if err != nil {
		return JournalEntry{}, err
	}

	return r.GetByID(ctx, userID, id)
}

func (r *JournalRepository) GetByID(ctx context.Context, userID, journalEntryID int64) (JournalEntry, error) {
	var entry JournalEntry
	err := r.db.QueryRowContext(
		ctx,
		`SELECT id, user_id, COALESCE(occurred_at, created_at), title, note, created_at
		 FROM journal_entries
		 WHERE user_id = $1 AND id = $2`,
		userID,
		journalEntryID,
	).Scan(
		&entry.ID,
		&entry.UserID,
		&entry.OccurredAt,
		&entry.Title,
		&entry.Note,
		&entry.CreatedAt,
	)
	if err != nil {
		return JournalEntry{}, err
	}

	return entry, nil
}

func (r *JournalRepository) ListByUser(ctx context.Context, userID int64, limit int) ([]JournalEntry, error) {
	if limit <= 0 {
		limit = 30
	}
	if limit > 365 {
		limit = 365
	}

	rows, err := r.db.QueryContext(
		ctx,
		`SELECT id, user_id, COALESCE(occurred_at, created_at), title, note, created_at
		 FROM journal_entries
		 WHERE user_id = $1
		 ORDER BY COALESCE(occurred_at, created_at) DESC, created_at DESC
		 LIMIT $2`,
		userID,
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	entries := make([]JournalEntry, 0, limit)
	for rows.Next() {
		var entry JournalEntry
		if err := rows.Scan(
			&entry.ID,
			&entry.UserID,
			&entry.OccurredAt,
			&entry.Title,
			&entry.Note,
			&entry.CreatedAt,
		); err != nil {
			return nil, err
		}
		entries = append(entries, entry)
	}

	return entries, rows.Err()
}

func (r *JournalRepository) Delete(ctx context.Context, userID, journalEntryID int64) error {
	result, err := r.db.ExecContext(
		ctx,
		`DELETE FROM journal_entries
		 WHERE user_id = $1 AND id = $2`,
		userID,
		journalEntryID,
	)
	if err != nil {
		return err
	}

	affected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		return sql.ErrNoRows
	}

	return nil
}
