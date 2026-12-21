CREATE TABLE profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data TEXT CHECK (data IS NULL OR json_valid(data))
) STRICT;
INSERT INTO profile VALUES (1, NULL);
PRAGMA user_version = 1;
