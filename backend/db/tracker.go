package db

import (
	"context"
	"database/sql"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"time"
)

type TrackerKind string

const (
	TrackerKindBalance  TrackerKind = "balance"
	TrackerKindDuration TrackerKind = "duration"
	TrackerKindCount    TrackerKind = "count"
	TrackerKindElapsed  TrackerKind = "elapsed"
)

const (
	IncreasePeriodDay   int = 0
	IncreasePeriodWeek  int = 1
	IncreasePeriodMonth int = 2
	IncreasePeriodYear  int = 3
)

type Tracker struct {
	ID             int64           `json:"id"`
	UserID         int64           `json:"user_id"`
	Name           string          `json:"name"`
	Description    string          `json:"description"`
	Kind           TrackerKind     `json:"kind"`
	Unit           string          `json:"unit"`
	InitialValue   float64         `json:"initial_value"`
	TargetValue    *float64        `json:"target_value,omitempty"`
	DefaultAmount  *float64        `json:"default_amount,omitempty"`
	IncreaseAmount float64         `json:"increase_amount"`
	IncreasePeriod int             `json:"increase_period"`
	Color          string          `json:"color"`
	Archived       bool            `json:"archived"`
	Config         json.RawMessage `json:"config"`
	CreatedAt      time.Time       `json:"created_at"`
	UpdatedAt      time.Time       `json:"updated_at"`
	Summary        TrackerSummary  `json:"summary"`
}

type TrackerSummary struct {
	LoggedValue      float64    `json:"logged_value"`
	CurrentValue     float64    `json:"current_value"`
	EventCount       int64      `json:"event_count"`
	LastOccurredAt   *time.Time `json:"last_occurred_at,omitempty"`
	SinceLastSeconds *float64   `json:"since_last_seconds,omitempty"`
}

type TrackerEntry struct {
	ID            int64           `json:"id"`
	TrackerID     int64           `json:"tracker_id"`
	UserID        int64           `json:"user_id"`
	Amount        float64         `json:"amount"`
	OccurredAt    time.Time       `json:"occurred_at"`
	EffectiveDate *time.Time      `json:"effective_date,omitempty"`
	Note          string          `json:"note"`
	Metadata      json.RawMessage `json:"metadata"`
	CreatedAt     time.Time       `json:"created_at"`
}

type TrackerEntryExport struct {
	ID            int64       `json:"id"`
	TrackerID     int64       `json:"tracker_id"`
	TrackerName   string      `json:"tracker_name"`
	TrackerKind   TrackerKind `json:"tracker_kind"`
	Amount        float64     `json:"amount"`
	OccurredAt    time.Time   `json:"occurred_at"`
	EffectiveDate *time.Time  `json:"effective_date,omitempty"`
	Note          string      `json:"note"`
	CreatedAt     time.Time   `json:"created_at"`
}

type CreateTrackerInput struct {
	Name           string          `json:"name"`
	Description    string          `json:"description"`
	Kind           TrackerKind     `json:"kind"`
	Unit           string          `json:"unit"`
	InitialValue   float64         `json:"initial_value"`
	TargetValue    *float64        `json:"target_value"`
	DefaultAmount  *float64        `json:"default_amount"`
	IncreaseAmount float64         `json:"increase_amount"`
	IncreasePeriod int             `json:"increase_period"`
	Color          string          `json:"color"`
	Config         json.RawMessage `json:"config"`
}

type UpdateTrackerInput struct {
	Name           *string          `json:"name"`
	Description    *string          `json:"description"`
	Kind           *TrackerKind     `json:"kind"`
	Unit           *string          `json:"unit"`
	InitialValue   *float64         `json:"initial_value"`
	TargetValue    **float64        `json:"target_value"`
	DefaultAmount  **float64        `json:"default_amount"`
	IncreaseAmount *float64         `json:"increase_amount"`
	IncreasePeriod *int             `json:"increase_period"`
	Color          *string          `json:"color"`
	Archived       *bool            `json:"archived"`
	Config         *json.RawMessage `json:"config"`
}

type CreateTrackerEntryInput struct {
	Amount        *float64        `json:"amount"`
	OccurredAt    *string         `json:"occurred_at"`
	EffectiveDate *string         `json:"effective_date"`
	Note          string          `json:"note"`
	Metadata      json.RawMessage `json:"metadata"`
}

type TrackerRepository struct {
	db *sql.DB
}

func NewTrackerRepository(db *sql.DB) *TrackerRepository {
	return &TrackerRepository{db: db}
}

const createTrackersTableSQL = `
	CREATE TABLE IF NOT EXISTS trackers (
		id BIGSERIAL PRIMARY KEY,
		user_id BIGINT NOT NULL,
		name VARCHAR(255) NOT NULL,
		description TEXT NOT NULL DEFAULT '',
		kind VARCHAR(32) NOT NULL,
		unit VARCHAR(64) NOT NULL DEFAULT '',
		initial_value DOUBLE PRECISION NOT NULL DEFAULT 0,
		target_value DOUBLE PRECISION NULL,
		default_amount DOUBLE PRECISION NULL,
		increase_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
		increase_period SMALLINT NOT NULL DEFAULT 0,
		color VARCHAR(32) NOT NULL DEFAULT '',
		archived BOOLEAN NOT NULL DEFAULT FALSE,
		config JSONB NOT NULL DEFAULT '{}'::jsonb,
		created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		CONSTRAINT fk_trackers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
		CONSTRAINT trackers_kind_check CHECK (kind IN ('balance', 'duration', 'count', 'elapsed'))
	);
`

const createTrackerEntriesTableSQL = `
	CREATE TABLE IF NOT EXISTS tracker_entries (
		id BIGSERIAL PRIMARY KEY,
		tracker_id BIGINT NOT NULL,
		user_id BIGINT NOT NULL,
		amount DOUBLE PRECISION NOT NULL DEFAULT 1,
		occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		effective_date DATE NULL,
		note TEXT NOT NULL DEFAULT '',
		metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
		created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
		CONSTRAINT fk_tracker_entries_tracker FOREIGN KEY (tracker_id) REFERENCES trackers(id) ON DELETE CASCADE,
		CONSTRAINT fk_tracker_entries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
	);
`

func ensureTrackerTables(db *sql.DB) error {
	if _, err := db.Exec(createTrackersTableSQL); err != nil {
		return err
	}

	if _, err := db.Exec(createTrackerEntriesTableSQL); err != nil {
		return err
	}

	if _, err := db.Exec(`CREATE INDEX IF NOT EXISTS idx_trackers_user_id ON trackers(user_id)`); err != nil {
		return err
	}

	if _, err := db.Exec(`ALTER TABLE trackers ADD COLUMN IF NOT EXISTS increase_amount DOUBLE PRECISION NOT NULL DEFAULT 0`); err != nil {
		return err
	}

	if _, err := db.Exec(`ALTER TABLE trackers ADD COLUMN IF NOT EXISTS increase_period SMALLINT NOT NULL DEFAULT 0`); err != nil {
		return err
	}

	if _, err := db.Exec(`CREATE INDEX IF NOT EXISTS idx_tracker_entries_tracker_id ON tracker_entries(tracker_id)`); err != nil {
		return err
	}

	if _, err := db.Exec(`CREATE INDEX IF NOT EXISTS idx_tracker_entries_user_id ON tracker_entries(user_id)`); err != nil {
		return err
	}

	return nil
}

func (r *TrackerRepository) Create(ctx context.Context, userID int64, in CreateTrackerInput) (Tracker, error) {
	in.Name = strings.TrimSpace(in.Name)
	in.Description = strings.TrimSpace(in.Description)
	in.Unit = strings.TrimSpace(in.Unit)
	in.Color = strings.TrimSpace(in.Color)

	if in.Name == "" {
		return Tracker{}, fmt.Errorf("name is required")
	}
	if !isValidTrackerKind(in.Kind) {
		return Tracker{}, fmt.Errorf("invalid tracker kind")
	}
	if in.IncreaseAmount < 0 {
		return Tracker{}, fmt.Errorf("increase_amount must be at least 0")
	}
	if !isValidIncreasePeriod(in.IncreasePeriod) {
		return Tracker{}, fmt.Errorf("increase_period is invalid")
	}

	config := normalizeJSONBytes(in.Config)

	var id int64
	err := r.db.QueryRowContext(
		ctx,
		`INSERT INTO trackers (user_id, name, description, kind, unit, initial_value, target_value, default_amount, increase_amount, increase_period, color, config)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		 RETURNING id`,
		userID,
		in.Name,
		in.Description,
		string(in.Kind),
		in.Unit,
		in.InitialValue,
		in.TargetValue,
		in.DefaultAmount,
		in.IncreaseAmount,
		in.IncreasePeriod,
		in.Color,
		config,
	).Scan(&id)
	if err != nil {
		return Tracker{}, err
	}

	return r.GetByID(ctx, userID, id)
}

func (r *TrackerRepository) Update(ctx context.Context, userID, trackerID int64, in UpdateTrackerInput) (Tracker, error) {
	current, err := r.GetByID(ctx, userID, trackerID)
	if err != nil {
		return Tracker{}, err
	}

	name := current.Name
	if in.Name != nil {
		name = strings.TrimSpace(*in.Name)
	}
	if name == "" {
		return Tracker{}, fmt.Errorf("name is required")
	}

	description := current.Description
	if in.Description != nil {
		description = strings.TrimSpace(*in.Description)
	}

	kind := current.Kind
	if in.Kind != nil {
		kind = *in.Kind
	}
	if !isValidTrackerKind(kind) {
		return Tracker{}, fmt.Errorf("invalid tracker kind")
	}

	unit := current.Unit
	if in.Unit != nil {
		unit = strings.TrimSpace(*in.Unit)
	}

	initialValue := current.InitialValue
	if in.InitialValue != nil {
		initialValue = *in.InitialValue
	}

	targetValue := current.TargetValue
	if in.TargetValue != nil {
		targetValue = *in.TargetValue
	}

	defaultAmount := current.DefaultAmount
	if in.DefaultAmount != nil {
		defaultAmount = *in.DefaultAmount
	}

	increaseAmount := current.IncreaseAmount
	if in.IncreaseAmount != nil {
		if *in.IncreaseAmount < 0 {
			return Tracker{}, fmt.Errorf("increase_amount must be at least 0")
		}
		increaseAmount = *in.IncreaseAmount
	}

	increasePeriod := current.IncreasePeriod
	if in.IncreasePeriod != nil {
		if !isValidIncreasePeriod(*in.IncreasePeriod) {
			return Tracker{}, fmt.Errorf("increase_period is invalid")
		}
		increasePeriod = *in.IncreasePeriod
	}

	color := current.Color
	if in.Color != nil {
		color = strings.TrimSpace(*in.Color)
	}

	archived := current.Archived
	if in.Archived != nil {
		archived = *in.Archived
	}

	config := current.Config
	if in.Config != nil {
		config = normalizeJSONBytes(*in.Config)
	}

	if _, err := r.db.ExecContext(
		ctx,
		`UPDATE trackers
		 SET name = $1,
		     description = $2,
		     kind = $3,
		     unit = $4,
		     initial_value = $5,
		     target_value = $6,
		     default_amount = $7,
		     increase_amount = $8,
		     increase_period = $9,
		     color = $10,
		     archived = $11,
		     config = $12,
		     updated_at = CURRENT_TIMESTAMP
		 WHERE id = $13 AND user_id = $14`,
		name,
		description,
		string(kind),
		unit,
		initialValue,
		targetValue,
		defaultAmount,
		increaseAmount,
		increasePeriod,
		color,
		archived,
		config,
		trackerID,
		userID,
	); err != nil {
		return Tracker{}, err
	}

	return r.GetByID(ctx, userID, trackerID)
}

func (r *TrackerRepository) Archive(ctx context.Context, userID, trackerID int64) error {
	result, err := r.db.ExecContext(
		ctx,
		`UPDATE trackers SET archived = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2`,
		trackerID,
		userID,
	)
	if err != nil {
		return err
	}

	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}

	return nil
}

func (r *TrackerRepository) Delete(ctx context.Context, userID, trackerID int64) error {
	result, err := r.db.ExecContext(
		ctx,
		`DELETE FROM trackers WHERE id = $1 AND user_id = $2`,
		trackerID,
		userID,
	)
	if err != nil {
		return err
	}

	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}

	return nil
}

func (r *TrackerRepository) GetByID(ctx context.Context, userID, trackerID int64) (Tracker, error) {
	rows, err := r.queryTrackers(ctx, `WHERE t.user_id = $1 AND t.id = $2`, ``, userID, trackerID)
	if err != nil {
		return Tracker{}, err
	}
	defer rows.Close()

	if !rows.Next() {
		if err := rows.Err(); err != nil {
			return Tracker{}, err
		}
		return Tracker{}, sql.ErrNoRows
	}

	tracker, err := scanTrackerRow(rows)
	if err != nil {
		return Tracker{}, err
	}

	return tracker, nil
}

func (r *TrackerRepository) ListByUser(ctx context.Context, userID int64, includeArchived bool) ([]Tracker, error) {
	where := `WHERE t.user_id = $1`
	if !includeArchived {
		where += ` AND t.archived = FALSE`
	}

	rows, err := r.queryTrackers(ctx, where, `ORDER BY t.archived ASC, t.updated_at DESC, t.id DESC`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	trackers := make([]Tracker, 0)
	for rows.Next() {
		tracker, err := scanTrackerRow(rows)
		if err != nil {
			return nil, err
		}
		trackers = append(trackers, tracker)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return trackers, nil
}

func (r *TrackerRepository) queryTrackers(ctx context.Context, whereClause, orderClause string, args ...any) (*sql.Rows, error) {
	query := `
			SELECT
			t.id,
			t.user_id,
			t.name,
			t.description,
			t.kind,
			t.unit,
			t.initial_value,
			t.target_value,
			t.default_amount,
			t.increase_amount,
			t.increase_period,
			t.color,
			t.archived,
			t.config,
			t.created_at,
			t.updated_at,
			COALESCE(SUM(e.amount), 0) AS logged_value,
			COUNT(e.id) AS event_count,
			MAX(e.occurred_at) AS last_occurred_at
			FROM trackers t
			LEFT JOIN tracker_entries e ON e.tracker_id = t.id
		` + whereClause + `
			GROUP BY t.id
		` + orderClause

	return r.db.QueryContext(ctx, query, args...)
}

func scanTrackerRow(scanner interface {
	Scan(dest ...any) error
}) (Tracker, error) {
	var tracker Tracker
	var kind string
	var config []byte
	var targetValue sql.NullFloat64
	var defaultAmount sql.NullFloat64
	var lastOccurredAt sql.NullTime

	if err := scanner.Scan(
		&tracker.ID,
		&tracker.UserID,
		&tracker.Name,
		&tracker.Description,
		&kind,
		&tracker.Unit,
		&tracker.InitialValue,
		&targetValue,
		&defaultAmount,
		&tracker.IncreaseAmount,
		&tracker.IncreasePeriod,
		&tracker.Color,
		&tracker.Archived,
		&config,
		&tracker.CreatedAt,
		&tracker.UpdatedAt,
		&tracker.Summary.LoggedValue,
		&tracker.Summary.EventCount,
		&lastOccurredAt,
	); err != nil {
		return Tracker{}, err
	}

	tracker.Kind = TrackerKind(kind)
	tracker.Config = normalizeJSONBytes(config)

	if targetValue.Valid {
		v := targetValue.Float64
		tracker.TargetValue = &v
	}
	if defaultAmount.Valid {
		v := defaultAmount.Float64
		tracker.DefaultAmount = &v
	}
	if lastOccurredAt.Valid {
		ts := lastOccurredAt.Time
		tracker.Summary.LastOccurredAt = &ts
		if tracker.Kind == TrackerKindElapsed {
			seconds := time.Since(ts).Seconds()
			tracker.Summary.SinceLastSeconds = &seconds
		}
	}

	switch tracker.Kind {
	case TrackerKindBalance:
		tracker.Summary.CurrentValue = tracker.InitialValue + tracker.Summary.LoggedValue
	case TrackerKindDuration, TrackerKindCount:
		tracker.Summary.CurrentValue = tracker.Summary.LoggedValue
	case TrackerKindElapsed:
		tracker.Summary.CurrentValue = 0
	default:
		tracker.Summary.CurrentValue = tracker.Summary.LoggedValue
	}

	return tracker, nil
}

func (r *TrackerRepository) CreateEntry(ctx context.Context, userID, trackerID int64, in CreateTrackerEntryInput) (TrackerEntry, error) {
	tracker, err := r.GetByID(ctx, userID, trackerID)
	if err != nil {
		return TrackerEntry{}, err
	}

	occurredAt, effectiveDate, err := parseEntryDates(in.OccurredAt, in.EffectiveDate)
	if err != nil {
		return TrackerEntry{}, err
	}

	amount := 1.0
	if tracker.DefaultAmount != nil {
		amount = *tracker.DefaultAmount
	}
	if in.Amount != nil {
		amount = *in.Amount
	}
	if tracker.Kind == TrackerKindElapsed && in.Amount == nil {
		amount = 1
	}

	note := strings.TrimSpace(in.Note)
	metadata := normalizeJSONBytes(in.Metadata)

	var entryID int64
	err = r.db.QueryRowContext(
		ctx,
		`INSERT INTO tracker_entries (tracker_id, user_id, amount, occurred_at, effective_date, note, metadata)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)
		 RETURNING id`,
		trackerID,
		userID,
		amount,
		occurredAt,
		effectiveDate,
		note,
		metadata,
	).Scan(&entryID)
	if err != nil {
		return TrackerEntry{}, err
	}

	if _, err := r.db.ExecContext(ctx, `UPDATE trackers SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`, trackerID); err != nil {
		return TrackerEntry{}, err
	}

	return r.GetEntryByID(ctx, userID, trackerID, entryID)
}

func (r *TrackerRepository) GetEntryByID(ctx context.Context, userID, trackerID, entryID int64) (TrackerEntry, error) {
	var entry TrackerEntry
	var metadata []byte
	var effectiveDate sql.NullTime

	err := r.db.QueryRowContext(
		ctx,
		`SELECT e.id, e.tracker_id, e.user_id, e.amount, e.occurred_at, e.effective_date, e.note, e.metadata, e.created_at
		 FROM tracker_entries e
		 JOIN trackers t ON t.id = e.tracker_id
		 WHERE e.id = $1 AND e.tracker_id = $2 AND e.user_id = $3 AND t.user_id = $3`,
		entryID,
		trackerID,
		userID,
	).Scan(
		&entry.ID,
		&entry.TrackerID,
		&entry.UserID,
		&entry.Amount,
		&entry.OccurredAt,
		&effectiveDate,
		&entry.Note,
		&metadata,
		&entry.CreatedAt,
	)
	if err != nil {
		return TrackerEntry{}, err
	}

	entry.Metadata = normalizeJSONBytes(metadata)
	if effectiveDate.Valid {
		t := effectiveDate.Time
		entry.EffectiveDate = &t
	}

	return entry, nil
}

func (r *TrackerRepository) ListEntriesByTracker(ctx context.Context, userID, trackerID int64, limit int) ([]TrackerEntry, error) {
	if limit <= 0 {
		limit = 20
	}

	rows, err := r.db.QueryContext(
		ctx,
		`SELECT e.id, e.tracker_id, e.user_id, e.amount, e.occurred_at, e.effective_date, e.note, e.metadata, e.created_at
		 FROM tracker_entries e
		 JOIN trackers t ON t.id = e.tracker_id
		 WHERE e.tracker_id = $1 AND e.user_id = $2 AND t.user_id = $2
		 ORDER BY e.occurred_at DESC, e.id DESC
		 LIMIT $3`,
		trackerID,
		userID,
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	entries := make([]TrackerEntry, 0)
	for rows.Next() {
		entry, err := scanTrackerEntryRow(rows)
		if err != nil {
			return nil, err
		}
		entries = append(entries, entry)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return entries, nil
}

func (r *TrackerRepository) ListAllEntriesByUser(ctx context.Context, userID int64) ([]TrackerEntry, error) {
	rows, err := r.db.QueryContext(
		ctx,
		`SELECT e.id, e.tracker_id, e.user_id, e.amount, e.occurred_at, e.effective_date, e.note, e.metadata, e.created_at
		 FROM tracker_entries e
		 JOIN trackers t ON t.id = e.tracker_id
		 WHERE e.user_id = $1 AND t.user_id = $1
		 ORDER BY e.occurred_at DESC, e.id DESC`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	entries := make([]TrackerEntry, 0)
	for rows.Next() {
		entry, err := scanTrackerEntryRow(rows)
		if err != nil {
			return nil, err
		}
		entries = append(entries, entry)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return entries, nil
}

func (r *TrackerRepository) ListAllEntryExportsByUser(ctx context.Context, userID int64) ([]TrackerEntryExport, error) {
	rows, err := r.db.QueryContext(
		ctx,
		`SELECT e.id, e.tracker_id, t.name, t.kind, e.amount, e.occurred_at, e.effective_date, e.note, e.created_at
		 FROM tracker_entries e
		 JOIN trackers t ON t.id = e.tracker_id
		 WHERE e.user_id = $1 AND t.user_id = $1
		 ORDER BY e.occurred_at DESC, e.id DESC`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	entries := make([]TrackerEntryExport, 0)
	for rows.Next() {
		var (
			entry         TrackerEntryExport
			effectiveDate sql.NullTime
		)
		if err := rows.Scan(&entry.ID, &entry.TrackerID, &entry.TrackerName, &entry.TrackerKind, &entry.Amount, &entry.OccurredAt, &effectiveDate, &entry.Note, &entry.CreatedAt); err != nil {
			return nil, err
		}
		if effectiveDate.Valid {
			t := effectiveDate.Time
			entry.EffectiveDate = &t
		}
		entries = append(entries, entry)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return entries, nil
}

func isValidIncreasePeriod(value int) bool {
	return value >= IncreasePeriodDay && value <= IncreasePeriodYear
}

func scanTrackerEntryRow(scanner interface {
	Scan(dest ...any) error
}) (TrackerEntry, error) {
	var entry TrackerEntry
	var metadata []byte
	var effectiveDate sql.NullTime

	if err := scanner.Scan(
		&entry.ID,
		&entry.TrackerID,
		&entry.UserID,
		&entry.Amount,
		&entry.OccurredAt,
		&effectiveDate,
		&entry.Note,
		&metadata,
		&entry.CreatedAt,
	); err != nil {
		return TrackerEntry{}, err
	}

	entry.Metadata = normalizeJSONBytes(metadata)
	if effectiveDate.Valid {
		t := effectiveDate.Time
		entry.EffectiveDate = &t
	}

	return entry, nil
}

func (r *TrackerRepository) DeleteEntry(ctx context.Context, userID, trackerID, entryID int64) error {
	result, err := r.db.ExecContext(
		ctx,
		`DELETE FROM tracker_entries
		 WHERE id = $1
		   AND tracker_id = $2
		   AND user_id = $3
		   AND EXISTS (
		     SELECT 1 FROM trackers t WHERE t.id = $2 AND t.user_id = $3
		   )`,
		entryID,
		trackerID,
		userID,
	)
	if err != nil {
		return err
	}

	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}

	if _, err := r.db.ExecContext(ctx, `UPDATE trackers SET updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2`, trackerID, userID); err != nil {
		return err
	}

	return nil
}

func (r *TrackerRepository) WriteTrackersCSV(ctx context.Context, userID int64, w io.Writer) error {
	trackers, err := r.ListByUser(ctx, userID, true)
	if err != nil {
		return err
	}

	csvWriter := csv.NewWriter(w)
	if err := csvWriter.Write([]string{
		"id", "name", "description", "kind", "unit", "initial_value", "target_value", "default_amount", "color",
		"archived", "config", "created_at", "updated_at", "logged_value", "current_value", "event_count", "last_occurred_at",
	}); err != nil {
		return err
	}

	for _, tracker := range trackers {
		record := []string{
			fmt.Sprintf("%d", tracker.ID),
			tracker.Name,
			tracker.Description,
			string(tracker.Kind),
			tracker.Unit,
			formatFloat(tracker.InitialValue),
			formatOptionalFloat(tracker.TargetValue),
			formatOptionalFloat(tracker.DefaultAmount),
			tracker.Color,
			fmt.Sprintf("%t", tracker.Archived),
			string(normalizeJSONBytes(tracker.Config)),
			tracker.CreatedAt.Format(time.RFC3339),
			tracker.UpdatedAt.Format(time.RFC3339),
			formatFloat(tracker.Summary.LoggedValue),
			formatFloat(tracker.Summary.CurrentValue),
			fmt.Sprintf("%d", tracker.Summary.EventCount),
			formatOptionalTime(tracker.Summary.LastOccurredAt),
		}
		if err := csvWriter.Write(record); err != nil {
			return err
		}
	}

	csvWriter.Flush()
	return csvWriter.Error()
}

func (r *TrackerRepository) WriteEntriesCSV(ctx context.Context, userID int64, w io.Writer) error {
	rows, err := r.db.QueryContext(
		ctx,
		`SELECT e.id, e.tracker_id, t.name, t.kind, e.amount, e.occurred_at, e.effective_date, e.note, e.metadata, e.created_at
		 FROM tracker_entries e
		 JOIN trackers t ON t.id = e.tracker_id
		 WHERE e.user_id = $1 AND t.user_id = $1
		 ORDER BY e.occurred_at DESC, e.id DESC`,
		userID,
	)
	if err != nil {
		return err
	}
	defer rows.Close()

	csvWriter := csv.NewWriter(w)
	if err := csvWriter.Write([]string{
		"entry_id", "tracker_id", "tracker_name", "tracker_kind", "amount", "occurred_at", "effective_date", "note", "metadata", "created_at",
	}); err != nil {
		return err
	}

	for rows.Next() {
		var (
			entryID       int64
			trackerID     int64
			trackerName   string
			trackerKind   string
			amount        float64
			occurredAt    time.Time
			effectiveDate sql.NullTime
			note          string
			metadata      []byte
			createdAt     time.Time
		)
		if err := rows.Scan(&entryID, &trackerID, &trackerName, &trackerKind, &amount, &occurredAt, &effectiveDate, &note, &metadata, &createdAt); err != nil {
			return err
		}

		record := []string{
			fmt.Sprintf("%d", entryID),
			fmt.Sprintf("%d", trackerID),
			trackerName,
			trackerKind,
			formatFloat(amount),
			occurredAt.Format(time.RFC3339),
			formatOptionalNullTime(effectiveDate),
			note,
			string(normalizeJSONBytes(metadata)),
			createdAt.Format(time.RFC3339),
		}
		if err := csvWriter.Write(record); err != nil {
			return err
		}
	}

	if err := rows.Err(); err != nil {
		return err
	}

	csvWriter.Flush()
	return csvWriter.Error()
}

func isValidTrackerKind(kind TrackerKind) bool {
	switch kind {
	case TrackerKindBalance, TrackerKindDuration, TrackerKindCount, TrackerKindElapsed:
		return true
	default:
		return false
	}
}

func normalizeJSONBytes(v []byte) []byte {
	if len(v) == 0 || string(v) == "null" {
		return []byte("{}")
	}
	return v
}

func parseEntryDates(occurredAtRaw, effectiveDateRaw *string) (time.Time, any, error) {
	var (
		occurredAt    *time.Time
		effectiveDate any
		parsedDate    *time.Time
	)

	if effectiveDateRaw != nil && strings.TrimSpace(*effectiveDateRaw) != "" {
		t, err := time.Parse("2006-01-02", strings.TrimSpace(*effectiveDateRaw))
		if err != nil {
			return time.Time{}, nil, fmt.Errorf("effective_date must use YYYY-MM-DD")
		}
		parsedDate = &t
		effectiveDate = t
	}

	if occurredAtRaw != nil && strings.TrimSpace(*occurredAtRaw) != "" {
		raw := strings.TrimSpace(*occurredAtRaw)
		formats := []string{time.RFC3339, "2006-01-02T15:04", "2006-01-02 15:04", "2006-01-02"}
		for _, format := range formats {
			if t, err := time.Parse(format, raw); err == nil {
				occurredAt = &t
				break
			}
		}
		if occurredAt == nil {
			return time.Time{}, nil, fmt.Errorf("occurred_at must use RFC3339, YYYY-MM-DDTHH:MM, or YYYY-MM-DD")
		}
	}

	if occurredAt == nil && parsedDate != nil {
		t := time.Date(parsedDate.Year(), parsedDate.Month(), parsedDate.Day(), 12, 0, 0, 0, time.UTC)
		occurredAt = &t
	}
	if occurredAt == nil {
		now := time.Now().UTC()
		occurredAt = &now
	}

	return *occurredAt, effectiveDate, nil
}

func formatFloat(v float64) string {
	return strings.TrimRight(strings.TrimRight(fmt.Sprintf("%.4f", v), "0"), ".")
}

func formatOptionalFloat(v *float64) string {
	if v == nil {
		return ""
	}
	return formatFloat(*v)
}

func formatOptionalTime(v *time.Time) string {
	if v == nil {
		return ""
	}
	return v.Format(time.RFC3339)
}

func formatOptionalNullTime(v sql.NullTime) string {
	if !v.Valid {
		return ""
	}
	return v.Time.Format("2006-01-02")
}
