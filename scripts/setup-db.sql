-- CityPulse AI — run once in the Supabase SQL Editor
-- Dashboard → SQL Editor → New Query → paste → Run

-- Add status column (open / in progress / solved / possible recurrence / unknown)
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open';

-- Add recurrence label column (computed nightly by backend; also derived client-side)
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS recurrence_label TEXT DEFAULT 'isolated';

-- Add source column (311 / jetson / manual) — used for pin shapes
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS source TEXT DEFAULT '311';

-- Backfill: mark existing rows as open / 311 where null
UPDATE incidents SET status = 'open' WHERE status IS NULL;
UPDATE incidents SET source = '311'  WHERE source IS NULL;

-- Index for status-based queries
CREATE INDEX IF NOT EXISTS incidents_status_idx ON incidents(status);
