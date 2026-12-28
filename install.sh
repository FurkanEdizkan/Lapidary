#!/usr/bin/env bash
# Lapidary in one command (A8), and its backups (H3).
#
#   ./install.sh                        build and start; the first time, write deploy/.env
#   ./install.sh backup [folder]        the database, Lapidary's store and its own folders, into backups/
#   ./install.sh restore <folder> [--yes]   put a backup back, after taking one of what is there now
#   ./install.sh upgrade                a backup, then build and start this version
#   ./install.sh paths                  where the store and the models folder are, as a backup reads them
#
# The first run writes deploy/.env (a random database password, and on macOS or Windows your home folder as what
# the setup wizard may browse), builds and starts Lapidary with Podman or Docker, and prints the address and the
# setup code. Everything after that is in the browser. Run it again to rebuild and restart; an existing deploy/.env
# is never overwritten.
#
# Backups go in backups/ here unless LAPIDARY_BACKUP_DIR names another folder. A backup never holds your own models, `_removed/`, or uploads still being sent, and nothing here ever runs
# `down -v` or removes a volume. COMPOSE_PROJECT_NAME and LAPIDARY_ENV_FILE aim it at another installation of the
# same checkout; the rig's round trip uses both.
set -euo pipefail
cd "$(dirname "$0")"

say() { printf '%s\n' "$*"; }
die() {
  say "install.sh: $*" >&2
  exit 1
}
usage() {
  say "usage: ./install.sh [backup [folder] | restore <folder> [--yes] | upgrade | paths]" >&2
  exit 2
}

if command -v podman > /dev/null 2>&1 && podman compose version > /dev/null 2>&1; then
  compose=(podman compose)
elif command -v docker > /dev/null 2>&1 && docker compose version > /dev/null 2>&1; then
  compose=(docker compose)
else
  die "neither Podman nor Docker with compose is installed. Install one (podman.io or docker.com), then run ./install.sh again."
fi

env=${LAPIDARY_ENV_FILE:-deploy/.env}
backups=${LAPIDARY_BACKUP_DIR:-backups}
dc() { "${compose[@]}" --env-file "$env" -f deploy/compose.yaml "$@"; }
need_env() { [ -f "$env" ] || die "$env does not exist, so there is no installation here yet. Run ./install.sh first."; }
now() { date -u +%Y-%m-%dT%H:%M:%SZ; }
stamp() { date +%Y%m%d-%H%M%S; }
absolute() { (cd "$1" && pwd); }

# --------------------------------------------------------------------------------------------------
# What compose and the database say

config() { dc config 2> /dev/null; }
project() { config | sed -n 's/^name: //p' | head -1; }
# The host folder the app mounts at $1, as compose resolves it (relative paths are against deploy/).
mount_source() {
  config | awk -v want="$1" '
    $1 == "source:" { src = $0; sub(/^[[:space:]]*source:[[:space:]]*/, "", src); gsub(/^"|"$/, "", src) }
    $1 == "target:" { t = $0; sub(/^[[:space:]]*target:[[:space:]]*/, "", t); if (t == want) { print src; exit } }'
}
# The value compose gives the app's environment variable $1; empty when deploy/.env leaves it unset.
app_env() {
  config | awk -v want="$1:" '$1 == want { v = $0; sub(/^[^:]*:[[:space:]]*/, "", v); gsub(/^"|"$/, "", v); print v; exit }'
}
# The postgres image the database runs, which also does every tar and checksum here: the same GNU tar on every
# machine, and nothing new to download.
tool_image() { dc config --images 2> /dev/null | grep -m1 postgres || die "could not find the database's image in deploy/compose.yaml."; }
# As the person running this, so what it writes is theirs. Podman (rootless) maps that user only with keep-id, and on
# an SELinux host the folders it reads are not labelled for containers. Untested on Podman: this machine has none.
tool() {
  local extra=(--security-opt label=disable)
  if [ "${compose[0]}" = podman ]; then extra+=(--userns=keep-id); fi
  "${compose[0]}" run --rm --user "$(id -u):$(id -g)" "${extra[@]}" "$@"
}

db_up() {
  dc up -d db > /dev/null 2>&1 || die "could not start the database. See: ${compose[*]} -f deploy/compose.yaml logs db"
  for _ in $(seq 1 60); do
    dc exec -T db sh -c 'pg_isready -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"' 2> /dev/null && return 0
    sleep 1
  done
  die "the database did not become ready within a minute. See: ${compose[*]} -f deploy/compose.yaml logs db"
}
# One query, answered as plain text. The only SQL outside lapidary-db, because a backup has to work with no app
# container at all — an installation whose image is gone, or one about to be upgraded.
query() { printf '%s\n' "$1" | dc exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAqX -v ON_ERROR_STOP=1'; }
setting() {
  query "SELECT CASE WHEN to_regclass('instance_setting') IS NULL THEN '' ELSE coalesce((SELECT value #>> '{}' FROM instance_setting WHERE key = '$1'), '') END"
}
schema() {
  query "SELECT CASE WHEN to_regclass('_sqlx_migrations') IS NULL THEN 0 ELSE (SELECT coalesce(max(version), 0) FROM _sqlx_migrations) END"
}
# Up, or trying to be: a container restarting after a failed start would write to, or migrate, a database being
# replaced under it just as a running one would.
app_up() {
  case "$(dc ps -a --format '{{.State}}' app 2> /dev/null)" in
    *running* | *restarting*) echo yes ;;
  esac
}
app_logs() { dc logs "$@" app 2> /dev/null | sed 's/\x1b\[[0-9;]*m//g'; }
# When the app container last started, as RFC 3339; empty when there is none. `json` because Podman prints a bare
# time in Go's own layout.
app_started() {
  local id
  id=$(dc ps -a -q app 2> /dev/null | head -1)
  [ -z "$id" ] || "${compose[0]}" inspect -f '{{json .State.StartedAt}}' "$id" 2> /dev/null | tr -d '"'
}

# Where Lapidary keeps $1 (store or models), in the order the server decides it (models_dir::first): the folder
# deploy/.env fixes, else the one chosen in the wizard or Settings, else the deployment's mount. A chosen folder that
# is not there stops a backup ($2 = strict), which would otherwise save an empty one; a restore ($2 = lenient), on
# another machine say, falls back to the mount as the server does, and says so.
folder() {
  local target variable key saved
  case $1 in
    store) target=/var/lib/lapidary variable=LAPIDARY_HOST_STORAGE_ROOT key=store_dir ;;
    models) target=/models variable=LAPIDARY_HOST_INGEST_ROOT key=models_dir ;;
  esac
  if [ -z "$(app_env "$variable")" ]; then
    # `|| die`, because `set -e` does not reach inside the $(folder …) this runs in: a query that failed would read
    # as nothing chosen.
    saved=$(setting "$key") || die "could not read the $1 folder chosen in Settings from the database."
    if [ -n "$saved" ] && [ -d "$saved" ]; then
      printf '%s\n' "$saved"
      return 0
    elif [ -n "$saved" ] && [ "$2" = strict ]; then
      die "the $1 folder chosen in Settings, $saved, is not there. Mount it, or choose another in Settings, then back up again. Nothing was written."
    elif [ -n "$saved" ]; then
      say "The $1 folder this backup was taken from, $saved, is not on this machine; using the deployment's own instead. Choose the right one in Settings afterwards." >&2
    fi
  fi
  mount_source "$target"
}

newest_migration() {
  find crates/lapidary-db/migrations -name '[0-9]*_*.sql' | sed 's|.*/0*\([0-9][0-9]*\)_.*|\1|' | sort -n | tail -1
}

# The address the app reports since its container last started: not an earlier start's line, which would report an
# app that is crashing at start as running, and not only lines from after this script began, because `up` leaves a
# container that has not changed running as it was.
wait_for_address() {
  local url='' started=''
  for _ in $(seq 1 120); do
    started=$(app_started)
    [ -z "$started" ] || url=$(app_logs --since "$started" | grep -o 'Lapidary is at http://[^ ]*' | tail -1 | sed 's/Lapidary is at //') || true
    [ -n "$url" ] && break
    sleep 1
  done
  if [ -z "$url" ]; then
    app_logs ${started:+--since "$started"} --tail 5 >&2 || true
    die "Lapidary did not report its address within two minutes; its last lines are above. See: ${compose[*]} -f deploy/compose.yaml logs app"
  fi
  printf '%s\n' "$url"
}

# --------------------------------------------------------------------------------------------------
# backup

# $3 in $2, a tar of the names after it under $1; an empty one when $1 is not there yet. POSIX (pax) format,
# because GNU's own keeps a modification time to the second, and Lapidary refuses to serve an upload or an import
# whose time is not the nanosecond it was indexed with: restored from a GNU tar, every one of them would answer
# "changed on disk".
tar_of() {
  local from=$1 to=$2 name=$3
  shift 3
  if [ ! -d "$from" ] || [ $# -eq 0 ]; then
    tool -v "$to:/to" "$image" tar -cf "/to/$name" --files-from /dev/null
  else
    tool -v "$from:/from:ro" -v "$to:/to" "$image" tar --format=posix -C /from -cf "/to/$name" "$@"
  fi
}

# The checksums of a backup's four files, as `sha256sum` prints them.
sums() { tool -v "$1:/b:ro" -w /b "$image" sha256sum db.dump store.tar own.tar env; }

# backup <folder> [lenient]: strict, a folder that is not there stops it before anything is written, since the
# backup would otherwise leave those files out and still say it was taken; lenient, for the backup a restore takes
# first, it says so and goes on, or a lost disk would stand in the way of the restore that recovers from it.
backup() {
  need_env
  local dir=${1:-$backups/lapidary-$(stamp)} mode=${2:-strict}
  [ ! -e "$dir" ] || die "$dir is already there. Name another folder."
  db_up
  local store models level found
  store=$(folder store "$mode")
  models=$(folder models "$mode")
  for found in "$store" "$models"; do
    if [ -d "$found" ]; then continue; fi
    if [ "$mode" = strict ]; then
      die "${found:-a folder Lapidary uses} is not there, so a backup would leave its files out. Mount it, or set the right folder in $env or Settings, then back up again. Nothing was written."
    fi
    say "${found:-a folder Lapidary uses} is not there; this backup leaves its files out." >&2
  done
  level=$(schema)
  image=$(tool_image)
  say "Backing up $(project): its database (migration $level), the store at $store, and Lapidary's own folders in $models."

  # Global, not local: the trap below reads them after a `die` deep inside.
  part="$dir.partial"
  mkdir -p "$(dirname "$dir")"
  (umask 077 && mkdir "$part")
  part=$(absolute "$part")
  was_running=$(app_up)
  # The app is stopped so the dump and the files agree, and started again however this ends.
  trap 'rm -rf "$part"; [ -z "$was_running" ] || dc start app > /dev/null 2>&1 || true' EXIT
  [ -z "$was_running" ] || dc stop app > /dev/null

  dc exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$part/db.dump"
  tar_of "$store" "$part" store.tar .
  local own=()
  for top in uploads imports examples; do
    [ -d "$models/$top" ] && own+=("$top")
  done
  tar_of "$models" "$part" own.tar ${own[@]+"${own[@]}"}
  cp "$env" "$part/env"
  chmod 600 "$part/env"
  {
    say "format=lapidary-backup 1"
    say "date=$(now)"
    say "source=$(git describe --always --dirty 2> /dev/null || say unknown)"
    say "schema=$level"
    say "project=$(project)"
    say "store=$store"
    say "models=$models"
    sums "$part"
  } > "$part/manifest.txt"
  chmod 600 "$part/manifest.txt"

  trap - EXIT
  [ -z "$was_running" ] || dc start app > /dev/null
  mv "$part" "$dir"
  say "Backed up to $(absolute "$dir") ($(du -sh "$dir" | cut -f1))."
}

# --------------------------------------------------------------------------------------------------
# restore

restore() {
  local dir=$1 sure=$2
  need_env
  [ -f "$dir/manifest.txt" ] || die "$dir holds no manifest.txt, so it is not a Lapidary backup. Nothing was changed."
  grep -qx 'format=lapidary-backup 1' "$dir/manifest.txt" || die "$dir/manifest.txt is not one this version reads. Nothing was changed."
  dir=$(absolute "$dir")
  image=$(tool_image)

  # Every file checked before anything is touched.
  local expected actual
  expected=$(grep -E '^[0-9a-f]{64}  ' "$dir/manifest.txt") || die "$dir/manifest.txt lists no checksums. Nothing was changed."
  actual=$(sums "$dir" 2> /dev/null) || die "$dir is missing one of db.dump, store.tar, own.tar and env. Nothing was changed."
  [ "$expected" = "$actual" ] || die "$dir does not match its manifest, so a file in it changed or was cut short. Nothing was changed."

  local level newest
  level=$(sed -n 's/^schema=//p' "$dir/manifest.txt")
  newest=$(newest_migration)
  [ "${level:-0}" -le "${newest:-0}" ] || die "this backup was taken by a newer Lapidary: its database is at migration $level, and this checkout knows up to $newest. Install that version, then restore. Nothing was changed."

  db_up
  local target taken
  target=$(project)
  taken=$(sed -n 's/^date=//p' "$dir/manifest.txt")
  if [ "$sure" != yes ]; then
    say "This replaces the database of $target with the backup taken $taken, and adds its files where none are."
    printf 'A backup of what is there now is taken first. Type yes to go on: '
    local answer=''
    read -r answer < /dev/tty || true
    [ "$answer" = yes ] || die "nothing was changed."
  fi

  # A restore stopped between dropdb and createdb leaves no database, and every later one, the way back included,
  # would fail on it.
  dc exec -T db sh -c 'createdb -U "$POSTGRES_USER" "$POSTGRES_DB"' > /dev/null 2>&1 || true

  # The app stops once, before anything is copied, and stays stopped until the end: running, or restarting after a
  # failed start, it would write to the database between the backup below and the restore, or migrate it while
  # pg_restore runs. Global, because the trap reads it after a `die`.
  restore_app=$(app_up)
  if [ -n "$(dc ps -a -q app 2> /dev/null)" ]; then dc stop app > /dev/null; fi
  trap '[ -z "$restore_app" ] || dc start app > /dev/null 2>&1 || true' EXIT

  local safety
  safety="$backups/lapidary-$(stamp)-before-restore"
  say "First, a backup of what is there now."
  # In a subshell, which keeps its own trap and globals, and with `set -e` on inside it: bash turns it off for
  # anything left of a `||`, so a failed pg_dump or tar would otherwise carry on, say "Backed up", and let dropdb run.
  local taken_first
  set +e
  (
    set -e
    backup "$safety" lenient
  )
  taken_first=$?
  set -e
  [ "$taken_first" = 0 ] || die "the backup of what is there now did not finish, so nothing was changed."
  safety=$(absolute "$safety")

  # From here a failure leaves the app stopped: started on a half-restored database it would serve it, or build on it.
  trap - EXIT
  local stopped="Lapidary is left stopped; the backup taken just now has what was there: ./install.sh restore $safety --yes"
  dc exec -T db sh -c 'dropdb -U "$POSTGRES_USER" --force "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB"' ||
    die "could not empty the database to restore into. $stopped"
  dc exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --exit-on-error' < "$dir/db.dump" ||
    die "the database did not restore. $stopped"

  # The folders the restored database names, and nothing written over a file that is already there.
  local store models
  store=$(folder store lenient)
  models=$(folder models lenient)
  mkdir -p "$store" "$models"
  tool -v "$store:/to" -v "$dir:/from:ro" "$image" tar -C /to --skip-old-files -xf /from/store.tar ||
    die "the store's files did not restore into $store. $stopped"
  tool -v "$models:/to" -v "$dir:/from:ro" "$image" tar -C /to --skip-old-files -xf /from/own.tar ||
    die "Lapidary's own folders did not restore into $models. $stopped"

  say "Restored $dir into $target. What was there before is in $safety."
  # Through `up --build`, not `start`: going back after an upgrade, the container there is the newer version's, and
  # started it would migrate the restored database forward again.
  if [ -n "$restore_app" ]; then start; else say "Start Lapidary with ./install.sh."; fi
}

# --------------------------------------------------------------------------------------------------
# install and upgrade

write_env() {
  if [ -f "$env" ]; then
    say "Keeping the settings in $env."
    return 0
  fi
  local password
  password=$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 32 || true)
  [ ${#password} -eq 32 ] || die "could not make a database password from /dev/urandom."
  sed "s/^POSTGRES_PASSWORD=$/POSTGRES_PASSWORD=$password/" deploy/.env.example > "$env"
  case "$(uname -s)" in
    # Docker Desktop: "/" is its own Linux VM, not this computer, so the wizard browses your home folder.
    Darwin | MINGW* | MSYS* | CYGWIN*)
      printf '\n# Set by install.sh: what the setup wizard may browse.\nLAPIDARY_BROWSE_ROOT=%s\n' "$HOME" >> "$env"
      ;;
  esac
  chmod 600 "$env"
  say "Wrote $env with a new database password."
}

start() {
  local url code
  say "Building and starting Lapidary with ${compose[0]}; the first build takes a few minutes."
  # Made as you before compose would make them as root: a fresh checkout has neither models/ nor storage/, and the
  # app takes over a root-owned models folder only when an older Lapidary made it.
  local made
  for made in "$(mount_source /var/lib/lapidary)" "$(mount_source /models)"; do
    [ -z "$made" ] || mkdir -p "$made" 2> /dev/null || true
  done
  dc up -d --build
  url=$(wait_for_address)
  code=$(app_logs --since "$(app_started)" | grep -o 'setup_code=[A-Z0-9-]*' | tail -1 | sed 's/setup_code=//') || true
  say ""
  say "Lapidary is running: $url"
  if [ -n "$code" ]; then
    say "Open it and enter the setup code: $code"
  else
    say "It is already set up: open it and sign in."
  fi
  case "$(uname -s)" in
    Darwin | MINGW* | MSYS* | CYGWIN*)
      say "Docker Desktop: turn on host networking (Settings > Resources > Network) if the address does not open."
      ;;
  esac
}

upgrade() {
  need_env
  local dir level
  dir="$backups/lapidary-$(stamp)-before-upgrade"
  backup "$dir"
  level=$(sed -n 's/^schema=//p' "$dir/manifest.txt")
  start
  say "The backup taken first is $(absolute "$dir"). To go back: check out the version you ran before (its database was at migration $level) and run its ./install.sh restore with this folder and --yes. README.md says what to do when that version has no restore."
}

paths() {
  need_env
  db_up
  say "project=$(project)"
  say "models=$(folder models strict)"
  say "store=$(folder store strict)"
}

case "${1:-}" in
  '')
    write_env
    start
    ;;
  backup)
    [ $# -le 2 ] || usage
    backup "${2:-}"
    ;;
  restore)
    [ $# -ge 2 ] && [ $# -le 3 ] || usage
    case "${3:-}" in
      '') restore "$2" no ;;
      --yes) restore "$2" yes ;;
      *) usage ;;
    esac
    ;;
  upgrade)
    [ $# -eq 1 ] || usage
    upgrade
    ;;
  paths)
    [ $# -eq 1 ] || usage
    paths
    ;;
  *) usage ;;
esac
