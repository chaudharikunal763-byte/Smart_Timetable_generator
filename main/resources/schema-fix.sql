-- Drop stale day_of_week column from time_slots if it exists
-- This column is not mapped in the TimeSlot entity and blocks inserts
ALTER TABLE time_slots DROP COLUMN IF EXISTS day_of_week;
