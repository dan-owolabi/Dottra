-- GridMotion app data. Rows belong to one user; the Worker scopes every query by user_id.
-- Designs are lz-string compressed (the share-link encoding) and stored opaque.

CREATE TABLE preset (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL DEFAULT '',
  data        TEXT NOT NULL,
  thumbnail   TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX preset_user_created ON preset (user_id, created_at DESC);

-- Short share links: /s/<id>. Public to read, created by a signed-in user.
CREATE TABLE share (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  payload     TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX share_user ON share (user_id);
