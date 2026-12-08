-- LOCAL ADMIN ONLY: psql -v account_email=your-test-email@example.com -f this-file.sql
-- Run only after creating the intended account, and before adding overlapping budgets.
BEGIN;
SELECT id AS owner_id FROM app_users WHERE email = lower(trim(:'account_email')) \gset
UPDATE transactions SET user_id = :owner_id WHERE user_id IS NULL;
UPDATE budgets SET user_id = :owner_id WHERE user_id IS NULL;
COMMIT;
