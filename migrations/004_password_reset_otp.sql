-- Additive OTP reset challenges. No existing accounts or auth records are changed.
-- The opaque browser handle and six-digit code are never stored in plaintext.
CREATE TABLE password_reset_challenges (
 challenge_hash TEXT PRIMARY KEY,
 user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
 session_version INTEGER,
 otp_hash TEXT NOT NULL,
 created_at DOUBLE PRECISION NOT NULL,
 expires_at DOUBLE PRECISION NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
 used_at DOUBLE PRECISION
);
CREATE INDEX password_reset_challenges_user ON password_reset_challenges(user_id);
CREATE INDEX password_reset_challenges_expiry ON password_reset_challenges(expires_at);
REVOKE ALL ON TABLE password_reset_challenges FROM PUBLIC;
DO $$
DECLARE api_role TEXT;
BEGIN
 FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
   EXECUTE format('REVOKE ALL ON TABLE password_reset_challenges FROM %I', api_role);
  END IF;
 END LOOP;
END $$;
