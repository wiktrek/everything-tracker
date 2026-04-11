package db

import "database/sql"

// Settings maps to the settings table.
type Settings struct {
	ID            int64
	HoursPerDay   int
	HoursPerWeek  int
	HoursPerMonth int
	IsPublic      bool
}

const createSettingsTableSQL = `
	CREATE TABLE IF NOT EXISTS settings (
		id BIGSERIAL PRIMARY KEY,
		hours_per_day INT NOT NULL DEFAULT 0,
		hours_per_week INT NOT NULL DEFAULT 0,
		hours_per_month INT NOT NULL DEFAULT 0,
		is_public BOOLEAN NOT NULL DEFAULT FALSE
	);
`

func ensureSettingsTable(db *sql.DB) error {
	if _, err := db.Exec(createSettingsTableSQL); err != nil {
		return err
	}

	if _, err := db.Exec(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE`); err != nil {
		return err
	}

	if _, err := db.Exec(`
		DO $$
		BEGIN
			IF EXISTS (
				SELECT 1
				FROM information_schema.columns
				WHERE table_schema = 'public'
				  AND table_name = 'settings'
				  AND column_name = 'visibility'
			) THEN
				UPDATE settings
				SET is_public = (visibility = 'public')
				WHERE is_public IS DISTINCT FROM (visibility = 'public');
			END IF;
		END
		$$;
	`); err != nil {
		return err
	}

	return nil
}

func createSettingsTx(tx *sql.Tx, isPublic bool) (int64, error) {
	var id int64
	err := tx.QueryRow(
		`INSERT INTO settings (is_public) VALUES ($1) RETURNING id`,
		isPublic,
	).Scan(&id)
	if err != nil {
		return 0, err
	}

	return id, nil
}
