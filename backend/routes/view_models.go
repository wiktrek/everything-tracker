package routes

import (
	"time"

	"github.com/wiktrek/tracker/db"
)

type trackerSummaryResponse struct {
	LoggedValue      float64  `json:"logged_value"`
	CurrentValue     float64  `json:"current_value"`
	EventCount       int64    `json:"event_count"`
	LastOccurredAt   *string  `json:"last_occurred_at,omitempty"`
	SinceLastSeconds *float64 `json:"since_last_seconds,omitempty"`
}

type trackerResponse struct {
	ID             int64                  `json:"id"`
	Name           string                 `json:"name"`
	Description    string                 `json:"description"`
	Kind           db.TrackerKind         `json:"kind"`
	Unit           string                 `json:"unit"`
	InitialValue   float64                `json:"initial_value"`
	TargetValue    *float64               `json:"target_value,omitempty"`
	DefaultAmount  *float64               `json:"default_amount,omitempty"`
	IncreaseAmount float64                `json:"increase_amount"`
	IncreasePeriod int                    `json:"increase_period"`
	Color          string                 `json:"color"`
	Archived       bool                   `json:"archived"`
	Summary        trackerSummaryResponse `json:"summary"`
}

type trackerEntryResponse struct {
	ID            int64   `json:"id"`
	Amount        float64 `json:"amount"`
	OccurredAt    string  `json:"occurred_at"`
	EffectiveDate *string `json:"effective_date,omitempty"`
	Note          string  `json:"note"`
}

type journalEntryResponse struct {
	ID         int64  `json:"id"`
	OccurredAt string `json:"occurred_at"`
	Title      string `json:"title"`
	Note       string `json:"note"`
	CreatedAt  string `json:"created_at"`
}

type activityItemResponse struct {
	ID             int64           `json:"id"`
	Kind           db.ActivityKind `json:"kind"`
	OccurredAt     string          `json:"occurred_at"`
	CreatedAt      string          `json:"created_at"`
	TrackerID      *int64          `json:"tracker_id,omitempty"`
	TrackerName    string          `json:"tracker_name,omitempty"`
	TrackerKind    *db.TrackerKind `json:"tracker_kind,omitempty"`
	TrackerUnit    string          `json:"tracker_unit,omitempty"`
	TrackerColor   string          `json:"tracker_color,omitempty"`
	Amount         *float64        `json:"amount,omitempty"`
	Note           string          `json:"note"`
	Title          string          `json:"title,omitempty"`
	EffectiveDate  *string         `json:"effective_date,omitempty"`
	JournalEntryID *int64          `json:"journal_entry_id,omitempty"`
	TrackerEntryID *int64          `json:"tracker_entry_id,omitempty"`
}

type exportTrackerRow struct {
	ID             int64          `json:"id"`
	Name           string         `json:"name"`
	Description    string         `json:"description"`
	Kind           db.TrackerKind `json:"kind"`
	Unit           string         `json:"unit"`
	InitialValue   float64        `json:"initial_value"`
	TargetValue    *float64       `json:"target_value,omitempty"`
	DefaultAmount  *float64       `json:"default_amount,omitempty"`
	IncreaseAmount float64        `json:"increase_amount"`
	IncreasePeriod int            `json:"increase_period"`
	Color          string         `json:"color"`
	Archived       bool           `json:"archived"`
	LoggedValue    float64        `json:"logged_value"`
	CurrentValue   float64        `json:"current_value"`
	EventCount     int64          `json:"event_count"`
	LastOccurredAt *string        `json:"last_occurred_at,omitempty"`
}

type exportEntryRow struct {
	ID            int64          `json:"id"`
	TrackerID     int64          `json:"tracker_id"`
	TrackerName   string         `json:"tracker_name"`
	TrackerKind   db.TrackerKind `json:"tracker_kind"`
	Amount        float64        `json:"amount"`
	OccurredAt    string         `json:"occurred_at"`
	EffectiveDate *string        `json:"effective_date,omitempty"`
	Note          string         `json:"note"`
	CreatedAt     string         `json:"created_at"`
}

func mapTrackerResponse(tracker db.Tracker) trackerResponse {
	return trackerResponse{
		ID:             tracker.ID,
		Name:           tracker.Name,
		Description:    tracker.Description,
		Kind:           tracker.Kind,
		Unit:           tracker.Unit,
		InitialValue:   tracker.InitialValue,
		TargetValue:    tracker.TargetValue,
		DefaultAmount:  tracker.DefaultAmount,
		IncreaseAmount: tracker.IncreaseAmount,
		IncreasePeriod: tracker.IncreasePeriod,
		Color:          tracker.Color,
		Archived:       tracker.Archived,
		Summary: trackerSummaryResponse{
			LoggedValue:      tracker.Summary.LoggedValue,
			CurrentValue:     tracker.Summary.CurrentValue,
			EventCount:       tracker.Summary.EventCount,
			LastOccurredAt:   formatTimePointer(tracker.Summary.LastOccurredAt),
			SinceLastSeconds: tracker.Summary.SinceLastSeconds,
		},
	}
}

func mapTrackerResponses(trackers []db.Tracker) []trackerResponse {
	rows := make([]trackerResponse, 0, len(trackers))
	for _, tracker := range trackers {
		rows = append(rows, mapTrackerResponse(tracker))
	}
	return rows
}

func mapTrackerEntryResponse(entry db.TrackerEntry) trackerEntryResponse {
	response := trackerEntryResponse{
		ID:         entry.ID,
		Amount:     entry.Amount,
		OccurredAt: entry.OccurredAt.Format(time.RFC3339),
		Note:       entry.Note,
	}
	if entry.EffectiveDate != nil {
		value := entry.EffectiveDate.Format("2006-01-02")
		response.EffectiveDate = &value
	}
	return response
}

func mapTrackerEntryResponses(entries []db.TrackerEntry) []trackerEntryResponse {
	rows := make([]trackerEntryResponse, 0, len(entries))
	for _, entry := range entries {
		rows = append(rows, mapTrackerEntryResponse(entry))
	}
	return rows
}

func mapJournalEntryResponse(entry db.JournalEntry) journalEntryResponse {
	return journalEntryResponse{
		ID:         entry.ID,
		OccurredAt: entry.OccurredAt.Format(time.RFC3339),
		Title:      entry.Title,
		Note:       entry.Note,
		CreatedAt:  entry.CreatedAt.Format(time.RFC3339),
	}
}

func mapJournalEntryResponses(entries []db.JournalEntry) []journalEntryResponse {
	rows := make([]journalEntryResponse, 0, len(entries))
	for _, entry := range entries {
		rows = append(rows, mapJournalEntryResponse(entry))
	}
	return rows
}

func mapActivityItemResponse(item db.ActivityItem) activityItemResponse {
	response := activityItemResponse{
		ID:             item.ID,
		Kind:           item.Kind,
		OccurredAt:     item.OccurredAt.Format(time.RFC3339),
		CreatedAt:      item.CreatedAt.Format(time.RFC3339),
		TrackerID:      item.TrackerID,
		TrackerName:    item.TrackerName,
		TrackerKind:    item.TrackerKind,
		TrackerUnit:    item.TrackerUnit,
		TrackerColor:   item.TrackerColor,
		Amount:         item.Amount,
		Note:           item.Note,
		Title:          item.Title,
		JournalEntryID: item.JournalEntryID,
		TrackerEntryID: item.TrackerEntryID,
	}
	if item.EffectiveDate != nil {
		value := item.EffectiveDate.Format("2006-01-02")
		response.EffectiveDate = &value
	}
	return response
}

func mapActivityItemResponses(items []db.ActivityItem) []activityItemResponse {
	rows := make([]activityItemResponse, 0, len(items))
	for _, item := range items {
		rows = append(rows, mapActivityItemResponse(item))
	}
	return rows
}

func mapExportTrackerRow(tracker db.Tracker) exportTrackerRow {
	return exportTrackerRow{
		ID:             tracker.ID,
		Name:           tracker.Name,
		Description:    tracker.Description,
		Kind:           tracker.Kind,
		Unit:           tracker.Unit,
		InitialValue:   tracker.InitialValue,
		TargetValue:    tracker.TargetValue,
		DefaultAmount:  tracker.DefaultAmount,
		IncreaseAmount: tracker.IncreaseAmount,
		IncreasePeriod: tracker.IncreasePeriod,
		Color:          tracker.Color,
		Archived:       tracker.Archived,
		LoggedValue:    tracker.Summary.LoggedValue,
		CurrentValue:   tracker.Summary.CurrentValue,
		EventCount:     tracker.Summary.EventCount,
		LastOccurredAt: formatTimePointer(tracker.Summary.LastOccurredAt),
	}
}

func mapExportTrackerRows(trackers []db.Tracker) []exportTrackerRow {
	rows := make([]exportTrackerRow, 0, len(trackers))
	for _, tracker := range trackers {
		rows = append(rows, mapExportTrackerRow(tracker))
	}
	return rows
}

func mapExportEntryRow(entry db.TrackerEntryExport) exportEntryRow {
	response := exportEntryRow{
		ID:          entry.ID,
		TrackerID:   entry.TrackerID,
		TrackerName: entry.TrackerName,
		TrackerKind: entry.TrackerKind,
		Amount:      entry.Amount,
		OccurredAt:  entry.OccurredAt.Format(time.RFC3339),
		Note:        entry.Note,
		CreatedAt:   entry.CreatedAt.Format(time.RFC3339),
	}
	if entry.EffectiveDate != nil {
		value := entry.EffectiveDate.Format("2006-01-02")
		response.EffectiveDate = &value
	}
	return response
}

func mapExportEntryRows(entries []db.TrackerEntryExport) []exportEntryRow {
	rows := make([]exportEntryRow, 0, len(entries))
	for _, entry := range entries {
		rows = append(rows, mapExportEntryRow(entry))
	}
	return rows
}

func formatTimePointer(value *time.Time) *string {
	if value == nil {
		return nil
	}
	formatted := value.Format(time.RFC3339)
	return &formatted
}
