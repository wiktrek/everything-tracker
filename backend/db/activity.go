package db

import (
	"context"
	"database/sql"
	"time"
)

type ActivityKind string

const (
	ActivityKindTrackerEntry ActivityKind = "tracker_entry"
	ActivityKindJournalEntry ActivityKind = "journal_entry"
)

type ActivityItem struct {
	ID             int64        `json:"id"`
	Kind           ActivityKind `json:"kind"`
	OccurredAt     time.Time    `json:"occurred_at"`
	CreatedAt      time.Time    `json:"created_at"`
	TrackerID      *int64       `json:"tracker_id,omitempty"`
	TrackerName    string       `json:"tracker_name,omitempty"`
	TrackerKind    *TrackerKind `json:"tracker_kind,omitempty"`
	TrackerUnit    string       `json:"tracker_unit,omitempty"`
	TrackerColor   string       `json:"tracker_color,omitempty"`
	Amount         *float64     `json:"amount,omitempty"`
	Note           string       `json:"note"`
	Title          string       `json:"title,omitempty"`
	EffectiveDate  *time.Time   `json:"effective_date,omitempty"`
	JournalEntryID *int64       `json:"journal_entry_id,omitempty"`
	TrackerEntryID *int64       `json:"tracker_entry_id,omitempty"`
}

type ActivityRepository struct {
	db *sql.DB
}

func NewActivityRepository(db *sql.DB) *ActivityRepository {
	return &ActivityRepository{db: db}
}

func (r *ActivityRepository) ListByUser(ctx context.Context, userID int64, limit int) ([]ActivityItem, error) {
	if limit <= 0 {
		limit = 12
	}
	if limit > 100 {
		limit = 100
	}

	rows, err := r.db.QueryContext(
		ctx,
		`SELECT
		 feed.kind,
		 feed.occurred_at,
		 feed.created_at,
		 feed.tracker_id,
		 feed.tracker_name,
		 feed.tracker_kind,
		 feed.tracker_unit,
		 feed.tracker_color,
		 feed.amount,
		 feed.note,
		 feed.title,
		 feed.effective_date,
		 feed.journal_entry_id,
		 feed.tracker_entry_id
		 FROM (
			 (SELECT
				 'tracker_entry' AS kind,
				 e.occurred_at,
				 e.created_at,
				 t.id AS tracker_id,
				 t.name AS tracker_name,
				 t.kind AS tracker_kind,
				 t.unit AS tracker_unit,
				 t.color AS tracker_color,
				 e.amount,
				 e.note,
				 '' AS title,
				 e.effective_date,
				 NULL::BIGINT AS journal_entry_id,
				 e.id AS tracker_entry_id
			 FROM tracker_entries e
			 JOIN trackers t ON t.id = e.tracker_id
			 WHERE e.user_id = $1 ORDER BY e.occurred_at DESC, e.created_at DESC LIMIT $2)
			 UNION ALL
			 (SELECT
				 'journal_entry' AS kind,
				 COALESCE(j.occurred_at, j.created_at) AS occurred_at,
				 j.created_at,
				 NULL::BIGINT AS tracker_id,
				 '' AS tracker_name,
				 NULL::VARCHAR(32) AS tracker_kind,
				 '' AS tracker_unit,
				 '' AS tracker_color,
				 NULL::DOUBLE PRECISION AS amount,
				 j.note,
				 j.title,
				 NULL::DATE AS effective_date,
				 j.id AS journal_entry_id,
				 NULL::BIGINT AS tracker_entry_id
			 FROM journal_entries j
			 WHERE j.user_id = $1 ORDER BY COALESCE(j.occurred_at, j.created_at) DESC, j.created_at DESC LIMIT $2)
		 ) AS feed
		 ORDER BY feed.occurred_at DESC, feed.created_at DESC
		 LIMIT $2`,
		userID,
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]ActivityItem, 0, limit)
	for rows.Next() {
		var item ActivityItem
		var kind string
		var trackerID sql.NullInt64
		var trackerKind sql.NullString
		var amount sql.NullFloat64
		var effectiveDate sql.NullTime
		var journalEntryID sql.NullInt64
		var trackerEntryID sql.NullInt64

		if err := rows.Scan(
			&kind,
			&item.OccurredAt,
			&item.CreatedAt,
			&trackerID,
			&item.TrackerName,
			&trackerKind,
			&item.TrackerUnit,
			&item.TrackerColor,
			&amount,
			&item.Note,
			&item.Title,
			&effectiveDate,
			&journalEntryID,
			&trackerEntryID,
		); err != nil {
			return nil, err
		}

		item.Kind = ActivityKind(kind)
		item.ID = item.CreatedAt.UnixNano()

		if trackerID.Valid {
			value := trackerID.Int64
			item.TrackerID = &value
		}
		if trackerKind.Valid {
			value := TrackerKind(trackerKind.String)
			item.TrackerKind = &value
		}
		if amount.Valid {
			value := amount.Float64
			item.Amount = &value
		}
		if effectiveDate.Valid {
			value := effectiveDate.Time
			item.EffectiveDate = &value
		}
		if journalEntryID.Valid {
			value := journalEntryID.Int64
			item.JournalEntryID = &value
			item.ID = value
		}
		if trackerEntryID.Valid {
			value := trackerEntryID.Int64
			item.TrackerEntryID = &value
			item.ID = value
		}

		items = append(items, item)
	}

	return items, rows.Err()
}
