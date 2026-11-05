-- Projects: a user's working files, saved as they edit. The design is lz-string compressed
-- (like presets and shares) and stored opaque; the Worker scopes every query by user_id.

CREATE TABLE project (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  data        TEXT NOT NULL,
  thumbnail   TEXT,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX project_user_updated ON project (user_id, updated_at DESC);
