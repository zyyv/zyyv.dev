CREATE TABLE post_discussions (
  post_path TEXT PRIMARY KEY NOT NULL,
  discussion_id TEXT UNIQUE,
  lease_until INTEGER NOT NULL DEFAULT 0
);
