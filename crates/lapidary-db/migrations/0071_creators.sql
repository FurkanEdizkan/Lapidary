-- C1: who made a model, recorded at every ingest and searchable. A creator belongs to the person who owns the parts
-- (A3), and is one record per person per name: `creator_alias.key` is `lower(btrim(name))`, a creator's own name is one
-- of its aliases, so the same name from Printables and from MyMiniFactory is one creator. The key is only ever worked
-- out in SQL, so two spellings of one name cannot fold differently in Rust and here.

CREATE TABLE creator (
  id         uuid PRIMARY KEY,
  -- No cascade: deleting an account moves its creators to the heir first (`PgAccounts::delete_into`), and an account
  -- whose creators were not moved cannot be deleted.
  owner_id   uuid NOT NULL REFERENCES app_user (id),
  name       text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120 AND name = btrim(name)),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX creator_owner_id_idx ON creator (owner_id);

CREATE TABLE creator_alias (
  owner_id   uuid NOT NULL REFERENCES app_user (id),
  key        text NOT NULL CHECK (key <> '' AND key = lower(btrim(key))),
  creator_id uuid NOT NULL REFERENCES creator (id) ON DELETE CASCADE,
  PRIMARY KEY (owner_id, key)
);
CREATE INDEX creator_alias_creator_id_idx ON creator_alias (creator_id);

-- The part's creator, and a copy of its name, because a generated column cannot read another table and the name has to
-- reach `search`. Both are written together, by `lapidary-db` alone.
ALTER TABLE part ADD COLUMN creator_id uuid REFERENCES creator (id);
ALTER TABLE part ADD COLUMN creator_name text;
CREATE INDEX part_creator_id_idx ON part (creator_id);

-- Who made what a person adds from the models folder, given when they add it; a scan gives it to each part it files
-- from there that has none.
ALTER TABLE library_source ADD COLUMN creator text
  CHECK (creator IS NULL OR (char_length(creator) BETWEEN 1 AND 120 AND creator = btrim(creator)));

-- The link imports already filed: their path is `<site>/<creator>/<model>/<file>`, the creator segment through
-- `slugify`, which keeps case and spaces, and `unknown` where the page named none. Only where the part also has a source
-- row from that same site, because a scanned folder can be called `printables/` too, and only for a part with an owner.
CREATE TEMPORARY TABLE link_creator ON COMMIT DROP AS
  SELECT p.id AS part_id, p.owner_id, btrim(left(split_part(p.source_path, '/', 2), 120)) AS name
    FROM part p
   WHERE p.owner_id IS NOT NULL
     AND p.source_path ~ '^(printables|thingiverse|myminifactory)/[^/]+/[^/]+/[^/]+$'
     AND EXISTS (
       SELECT 1 FROM part_source s
        WHERE s.part_id = p.id
          AND s.vendor = CASE split_part(p.source_path, '/', 1)
                           WHEN 'printables' THEN 'Printables'
                           WHEN 'thingiverse' THEN 'Thingiverse'
                           ELSE 'MyMiniFactory'
                         END);
DELETE FROM link_creator WHERE name = '' OR lower(name) = 'unknown';

INSERT INTO creator (id, owner_id, name)
  SELECT gen_random_uuid(), owner_id, name
    FROM (SELECT DISTINCT ON (owner_id, lower(name)) owner_id, name
            FROM link_creator ORDER BY owner_id, lower(name), name) AS named;
INSERT INTO creator_alias (owner_id, key, creator_id)
  SELECT owner_id, lower(name), id FROM creator;
UPDATE part p SET creator_id = c.id, creator_name = c.name
  FROM link_creator l
  JOIN creator_alias a ON a.owner_id = l.owner_id AND a.key = lower(l.name)
  JOIN creator c ON c.id = a.creator_id
 WHERE p.id = l.part_id;

-- Last, so every row's vector is worked out once, with its creator. Rewrites the table, as `0031` did; the column stays
-- STORED and its index is rebuilt. The creator weighs as much as the name.
ALTER TABLE part ALTER COLUMN search SET EXPRESSION AS (
  setweight(to_tsvector('simple', coalesce(part_number, '')), 'A') ||
  setweight(to_tsvector('simple', name), 'B') ||
  setweight(to_tsvector('simple', coalesce(creator_name, '')), 'B') ||
  setweight(to_tsvector('simple', lapidary_words(tags || materials)), 'C')
);
