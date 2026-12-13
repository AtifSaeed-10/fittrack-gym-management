-- Add optional trainer request/assignment data to existing member profiles.
-- Safe to apply more than once; existing member rows default to no assignment.

ALTER TABLE members
    ADD COLUMN IF NOT EXISTS trainer_id INTEGER
        REFERENCES trainers(trainer_id);

ALTER TABLE members
    ADD COLUMN IF NOT EXISTS trainer_status VARCHAR(20)
        NOT NULL DEFAULT 'none';

GRANT UPDATE (trainer_id, trainer_status)
    ON TABLE public.members TO fittrack_app;

INSERT INTO members (user_id)
SELECT users.user_id
FROM users
WHERE users.role = 'member'
ON CONFLICT (user_id) DO NOTHING;
