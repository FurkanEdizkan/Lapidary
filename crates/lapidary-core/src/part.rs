use crate::{BlobHash, LibraryId, PartId, RevisionId};
use jiff::Timestamp;
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Where a revision's bytes came from. `revision.origin` holds [`RevisionOrigin::as_str`].
///
/// Only the revisions Phase 4 writes are told apart. A part's *first* revision is written by
/// `insert_part_chain`, which says `ingest` whichever route the bytes arrived by — recorded
/// in the slice 1 spec (§2) rather than fixed there.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum RevisionOrigin {
    /// A file a scan found on the ingest mount.
    Ingest,
    /// Bytes a browser uploaded.
    Upload,
    /// Bytes the desktop agent uploaded under a check-out. Nothing writes it since S4 removed the agent
    /// (2026-10-16); kept so the rows and bundles that hold it still read.
    Agent,
}

impl RevisionOrigin {
    /// The column's spelling. One spelling, here, so a writer and a reader cannot disagree about it.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Ingest => "ingest",
            Self::Upload => "upload",
            Self::Agent => "agent",
        }
    }

    /// The column read back. `None` is a word this build never writes.
    pub fn parse(value: &str) -> Option<Self> {
        [Self::Ingest, Self::Upload, Self::Agent]
            .into_iter()
            .find(|origin| origin.as_str() == value)
    }
}

/// Which directory a `file` row's `storage_path` is relative to (M4, migration `0062`).
///
/// - `Library`: the owner's own folders, under the ingest mount. Lapidary reads here and never
///   writes, renames or removes anything — the mount is `:ro` as the backstop.
/// - `Inbox`: where uploads, link imports and the seeded examples are written, once.
/// - `Store`: Lapidary's own blob root. Every row from before M4 is one of these, and its bytes
///   stay where they are — a path under the store, or `blobs/ab/cd/<hash>` when the path is NULL.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum FileRoot {
    Library,
    Inbox,
    Store,
}

impl FileRoot {
    /// The column's spelling.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Library => "library",
            Self::Inbox => "inbox",
            Self::Store => "store",
        }
    }

    /// The column read back. `None` is a word this build never writes.
    pub fn parse(value: &str) -> Option<Self> {
        [Self::Library, Self::Inbox, Self::Store]
            .into_iter()
            .find(|root| root.as_str() == value)
    }
}

/// The grid row, in the shape the spec calls for: identity, part number, the part's own
/// picture, approximate flag, storage figures, timestamps. Still narrow — the open path
/// reads metadata and derivatives only, and never a source file. The storage
/// fields below are `blob` and `file` *rows*, not bytes: describing a source file is
/// not opening one, and spec §4 wants the cost of a part legible on its card.
///
/// **No `thumbnail` and no `tessellation_l0` since R3.** Nothing renders, so a card shows the
/// part's own first image or an honest placeholder; the rows those two hashes addressed are
/// still in the table until migration `0055` (R4) deletes them, and nothing carries them to a
/// client any more.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PartSummary {
    pub id: PartId,
    pub library: LibraryId,
    /// The revision the rest of this row describes — the latest one, resolved by the
    /// grid query. Carried because a download URL names a revision, not a part: a card
    /// cannot link to `GET /api/revisions/{id}/download` without it, and resolving
    /// "latest" a second time from the frontend could name a different revision than
    /// the numbers beside the link came from.
    pub revision: RevisionId,
    pub name: String,
    pub part_number: Option<String>,
    /// The path this part is known by, which since slice 6a is its identity in the
    /// library — two parts called `bracket` in two folders are one name and two paths.
    ///
    /// Carried on the summary and not only on `PartDetail` because a delete confirmation
    /// names the part, delete cannot be undone, and a confirmation reading "Delete
    /// “bracket”?" against two identically named parts cannot be answered correctly.
    pub source_path: String,
    pub triangle_count: Option<u32>,
    /// True when any geometric figure on this part is mesh-derived.
    pub approximate: bool,
    /// The revision's source file, or `None` when it has none. All four fields below
    /// come from one `file` row and the `blob` row it names, so they are absent
    /// together and never disagree.
    ///
    /// A revision without a source file is not something ingest writes today — it is
    /// what a half-repaired database looks like — and such a part still has to appear
    /// in the grid, which is why these are optional rather than zeroed. A part the grid
    /// silently omits is a part its owner cannot find, delete or re-scan.
    pub source_hash: Option<BlobHash>,
    /// The ingested file's size. `u64` here, `number | null` on the wire: serde writes
    /// a JSON number, and ts-rs 12 would otherwise type a 64-bit integer as `bigint`,
    /// which is something `JSON.parse` never produces. The override has to spell the
    /// null half itself — it replaces the whole type, `Option` included. The precision
    /// ceiling this buys is 2^53 bytes, 9 petabytes in one file.
    #[ts(type = "number | null")]
    pub source_bytes: Option<u64>,
    /// What this part's file actually occupies on disk, after compression. Read off the
    /// `file` row beside `source_bytes`, not off the shared `blob` row: source bytes are
    /// no longer deduplicated, so a hash can have a compressed copy at the old
    /// content-addressed path and a raw copy in a model directory at the same time, and
    /// the per-hash column could only ever describe one of them — it reported 91,204 bytes
    /// for a 204,800-byte file it had just called uncompressed.
    #[ts(type = "number | null")]
    pub stored_bytes: Option<u64>,
    /// Whether the stored bytes are a zstd frame — `blob.zstd_level` is `Some(level)`
    /// with `level != 0`, the same predicate `LibraryReader` decodes on.
    ///
    /// An unrecorded level (`NULL`) reports `false`, not "unknown" — and not because the
    /// download would hand those bytes over raw. It would not: `download.rs` refuses a
    /// `NULL` level outright, 500 naming the blob, per spec §2.5.1 and ruling T1-A, so
    /// the `None` half of that predicate is unreachable from the only caller.
    ///
    /// The reason is smaller. This field's own `None` is already spoken for: it means the
    /// revision has no source row at all, and a third state would put two unrelated facts
    /// on one display field. A `NULL` level is a data error, and the place that reports
    /// one is the route that has to refuse to act on it, not a card in a grid.
    ///
    /// That state is reachable in production, not only from a test's `UPDATE`:
    /// `link_existing` does not rewrite an existing `blob` row, and tessellation blobs
    /// are written with `zstd_level NULL`, so ingesting bytes byte-identical to a
    /// derivative writes a `role = 'source'` file row over a `NULL`-level blob.
    pub compressed: Option<bool>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

/// Would this relative source path leave the directory it is relative to?
///
/// Two callers ask, for two different failures, which is why the predicate lives here
/// rather than beside either of them. `lapidary-ingest` joins the path onto the ingest
/// mount, and `Path::join` resolves nothing and refuses nothing: `ingest_dir.join(
/// "/etc/passwd")` *is* `/etc/passwd`, and `../../etc/passwd` walks out of the mount.
/// `lapidary-api`'s upload route joins nothing at all — it writes the string into
/// `part.source_path`, from where the download route spells it into a
/// `Content-Disposition` filename. Different surface, same refusal, and a guard written
/// on one caller is a guard the other never gets.
///
/// A Windows-style prefix (`C:\`, `\\server\share`) is caught by `is_absolute` on
/// Windows and is a harmless literal filename elsewhere.
///
/// Empty escapes too. It joins to the ingest directory itself, which reads as a
/// directory and fails later with a confusing I/O error instead of the real reason, and
/// as a `source_path` it names a part nobody can identify.
pub fn path_escapes(source_path: &str) -> bool {
    let path = std::path::Path::new(source_path);
    source_path.is_empty()
        || path.is_absolute()
        || path.components().any(|c| {
            matches!(
                c,
                std::path::Component::ParentDir | std::path::Component::RootDir
            )
        })
}

/// The source format, lowercase and without a dot, taken from a source path.
///
/// Two crates ask. `lapidary-ingest` writes the answer into `file.format` and hands it to
/// the parser; `lapidary-api`'s upload route refuses a drop of B-rep files by it before a
/// byte moves. One definition is cheaper than a second that only looks the same.
///
/// An extension the kernel has no parser for reaches `process` and comes back as a
/// per-file `Permanent` failure naming the format; the scan admits only `stl`, `obj` and
/// `3mf`, so that path is reachable today only through an upload or a hand-written job.
///
/// A compressed tar is named by both its extensions (P1): `tar.gz`, `tar.xz`.
pub fn source_format(source_path: &str) -> String {
    let path = std::path::Path::new(source_path);
    let ext = path
        .extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    let tarred = path
        .file_stem()
        .and_then(|stem| std::path::Path::new(stem).extension())
        .is_some_and(|inner| inner.eq_ignore_ascii_case("tar"));
    if tarred && matches!(ext.as_str(), "gz" | "xz") {
        format!("tar.{ext}")
    } else {
        ext
    }
}

/// A name without its format's extension (P1): `kit.tar.xz` is `kit`, never `kit.tar`. A name with no extension, or
/// that is all extension, is itself.
pub fn without_format(name: &str) -> &str {
    let format = source_format(name);
    match name.len().checked_sub(format.len() + 1) {
        Some(end) if !format.is_empty() && end > 0 => &name[..end],
        _ => name,
    }
}

/// The extensions a mesh arrives with, lowercase. The scan, the upload's formats and the agent that
/// watches a folder all read this one list.
pub const MESH_EXTENSIONS: [&str; 3] = ["stl", "obj", "3mf"];

/// The archives an upload opens and unpacks the meshes of (A10), lowercase.
pub const ARCHIVE_EXTENSIONS: [&str; 2] = ["zip", "7z"];

/// A **pack** (A13): an archive kept in the library as one item, read where it is, never unpacked or drawn.
/// A scan and the Import browser take these beside the model files; an upload still opens a zip or 7z
/// (`ARCHIVE_EXTENSIONS`), and keeps the others as packs. The tars are P1's, spelt as [`source_format`] spells them.
pub const PACK_EXTENSIONS: [&str; 6] = ["zip", "7z", "rar", "tar", "tar.gz", "tar.xz"];

/// Whether a file's name makes it a pack, by its format in any case.
pub fn is_pack_file(name: &str) -> bool {
    PACK_EXTENSIONS.contains(&source_format(name).as_str())
}

/// The B-rep extensions this library refuses by name, lowercase.
///
/// Still chained into [`is_model_file`] below, deliberately. Lapidary does not read these, but a
/// scan that did not recognise them at all would *skip* a `.step` file silently, and a file that
/// vanishes without a word is worse than one refused with a sentence. They are recognised here so
/// that [`cad_refusal`] can be the answer.
pub const CAD_FORMATS: [&str; 4] = ["step", "stp", "iges", "igs"];

/// Why a B-rep file is refused, named by its format.
///
/// Here rather than at either call site because two places refuse: `lapidary-api`'s upload route,
/// before a byte is transferred, and the worker's `refuse_b_rep`, for a file a scan found. A person
/// who meets both must meet the same sentence, and it has to say what this library takes rather
/// than how to rebuild it — Lapidary is a visual index of meshes, and there is no feature to turn
/// on.
pub fn cad_refusal(format: &str) -> String {
    format!(
        "Lapidary is a visual library of meshes and does not read {} files. Export the part as \
         STL, OBJ or 3MF from your CAD tool and add it again; the same file is refused the same \
         way every time.",
        format.to_ascii_uppercase()
    )
}

/// Whether a file's name makes it a model file: its extension, in any case, is a mesh's or a CAD
/// kernel's. Not a byte sniff: the extension is what an owner sees, so a file skipped is skipped for a
/// reason they can see.
pub fn is_model_file(name: &str) -> bool {
    std::path::Path::new(name)
        .extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| {
            MESH_EXTENSIONS
                .iter()
                .chain(&CAD_FORMATS)
                .any(|known| ext.eq_ignore_ascii_case(known))
        })
}

/// `docs/DATA.md` §6.2's ignore list, whole: hidden files and folders (`.git`, `.DS_Store`), an office lock
/// file, and the backups, temporaries, locks and autosaves editors leave beside a model. A scan and
/// `lapidary watch` both skip what it names, so a folder gives a library the same files whichever reads it.
pub fn is_ignored(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    name.starts_with('.')
        || name.starts_with("~$")
        || lower == "thumbs.db"
        || [".bak", ".tmp", ".lck", ".autosave"]
            .iter()
            .any(|suffix| lower.ends_with(suffix))
}

#[cfg(test)]
mod path_tests {
    use super::path_escapes;

    #[test]
    fn an_ordinary_nested_path_does_not_escape() {
        assert!(!path_escapes("brackets/steel/LP-1042-03.stl"));
        assert!(!path_escapes("bracket.stl"));
        // A leading `./` is a CurDir component, which resolves to the same directory.
        assert!(!path_escapes("./bracket.stl"));
        // `..` as part of a name is not a `..` component.
        assert!(!path_escapes("v..2/bracket.stl"));
    }

    #[test]
    fn absolute_and_parent_paths_escape() {
        assert!(path_escapes("/etc/passwd"));
        assert!(path_escapes("../../etc/passwd"));
        assert!(path_escapes("brackets/../../etc/passwd"));
        assert!(path_escapes(".."));
    }

    #[test]
    fn the_empty_path_escapes() {
        assert!(path_escapes(""));
    }
}

#[cfg(test)]
mod format_tests {
    use super::{is_model_file, is_pack_file, source_format, without_format};

    #[test]
    fn a_tar_is_a_pack_by_both_its_extensions() {
        // P1: the corpus names its releases like this, spaces and parentheses included.
        assert_eq!(source_format("Voron 2.4 (r2) release.tar.xz"), "tar.xz");
        assert_eq!(source_format("kits/Esun PLA+ (spools).TAR.GZ"), "tar.gz");
        assert_eq!(source_format("bed-clips.tar"), "tar");
        // An `.xz` or `.gz` that isn't a tar is neither a tar nor a pack.
        assert_eq!(source_format("bracket-lp-1042-03.stl.xz"), "xz");
        for pack in [
            "Voron 2.4 (r2) release.tar.xz",
            "Esun PLA+ (spools).TAR.GZ",
            "bed-clips.tar",
            "voron spares (2).zip",
            "nuns.RAR",
        ] {
            assert!(is_pack_file(pack), "{pack}");
        }
        for not in [
            "bracket-lp-1042-03.stl.xz",
            "notes.gz",
            "tar",
            "release.tar.bz2",
        ] {
            assert!(!is_pack_file(not), "{not}");
        }
        assert_eq!(
            without_format("Voron 2.4 (r2) release.tar.xz"),
            "Voron 2.4 (r2) release"
        );
        assert_eq!(
            without_format("site/maker/bracket-lp-1042-03.STL"),
            "site/maker/bracket-lp-1042-03"
        );
        assert_eq!(without_format(".stl"), ".stl");
        assert_eq!(without_format("README"), "README");
    }

    #[test]
    fn a_model_file_is_known_by_its_extension_in_any_case() {
        for name in [
            "flange-dn40-lp-3310-02.stl",
            "planetary-carrier-lp-3480-02.3MF",
            "idler-bracket-lp-2210-01.obj",
            "fixture-plate-lp-9000-00.STEP",
            "bracket.igs",
        ] {
            assert!(is_model_file(name), "{name}");
        }
        for name in [
            "assembly-notes.txt",
            "flange-dn40-lp-3310-02.stl.bak",
            ".stl",
            "README",
        ] {
            assert!(!is_model_file(name), "{name}");
        }
    }

    /// Every B-rep extension is still a model file, and that is deliberate.
    ///
    /// Lapidary does not read them. Taking them out of this list would make a scan walk past a
    /// `.step` file without a word — the owner would see a part missing from their library and
    /// nothing anywhere would say why. Recognised here, the file gets a job, and the job gets
    /// [`cad_refusal`]'s sentence.
    #[test]
    fn a_b_rep_file_is_still_a_model_file_so_it_can_be_refused_out_loud() {
        for format in super::CAD_FORMATS {
            let name = format!("fixture-plate-lp-9000-00.{format}");
            assert!(
                is_model_file(&name),
                "{name} must be recognised, or a scan skips it in silence"
            );
        }
    }

    /// The refusal names the format and what this library takes. Both halves: a sentence that
    /// only says "no" leaves a person with nothing to do next.
    #[test]
    fn the_refusal_names_the_format_and_what_this_library_takes() {
        let message = super::cad_refusal("step");
        assert!(message.contains("STEP"), "{message}");
        assert!(message.contains("STL, OBJ or 3MF"), "{message}");
        assert!(
            !message.contains("occt") && !message.contains("--features"),
            "and never a build flag: {message}"
        );
    }
}

#[cfg(test)]
mod ignore_tests {
    use super::is_ignored;

    #[test]
    fn the_ignore_list_is_data_6_2s_whole() {
        for name in [
            ".DS_Store",
            "Thumbs.db",
            "~$flange-dn40-lp-3310-02.stl",
            "flange-dn40-lp-3310-02.stl.bak",
            "fixture-plate.3dm.bak",
            "spur-gear-m2-20t.3mf.tmp",
            "vee-block.stl.lck",
            "bracket.FCStd.autosave",
            ".git",
        ] {
            assert!(is_ignored(name), "{name} is ignored");
        }
        for name in [
            "flange-dn40-lp-3310-02.stl",
            "spur-gear-m2-20t.3mf",
            "fixture-plate.STEP",
        ] {
            assert!(!is_ignored(name), "{name} is read");
        }
    }
}
