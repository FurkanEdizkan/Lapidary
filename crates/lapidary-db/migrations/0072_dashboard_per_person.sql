-- H5: each person's dashboard, as the web arranged it (`web/src/lib/dashboard.ts` is the gate on its shape; the api
-- keeps a version-1 object of at most 64 KiB as sent). NULL until they change something: the default is computed
-- by the page, so a later release can improve it for everybody who never touched theirs.
ALTER TABLE app_user ADD COLUMN dashboard jsonb;
