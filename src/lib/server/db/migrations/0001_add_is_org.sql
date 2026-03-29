ALTER TABLE profiles ADD COLUMN is_org INTEGER NOT NULL DEFAULT 0;
CREATE INDEX idx_profiles_is_org ON profiles(is_org, score DESC);
