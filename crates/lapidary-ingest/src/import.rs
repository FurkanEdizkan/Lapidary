//! Importing a bundle (Phase 4 slice 2 spec §7).
//!
//! The api stores the uploaded ZIP and queues `ImportBundle`. That job opens the archive where it is
//! stored and checks every file in it before anything is written (`lapidary_targets::bundle::Bundle::open`), then queues
//! one `ImportPart` per part into its own batch, as a scan queues one file per candidate. A part's
//! job replays its revisions through `index`, oldest first, so every label, parent link and figure
//! is this library's own, and the rules a scan follows (skipped, revised, unkept) apply unchanged.

use crate::handler::{FileAt, WorkerHandler, budget};
use lapidary_core::{BatchId, BlobHash, FileRoot, JobPayload, LibraryId, Outcome, RevisionOrigin};
use lapidary_db::{NewPartSource, PgBlobs, PgCreators, PgJobs, PgParts, PgRevisions};
use lapidary_jobs::HandlerError;
use lapidary_storage::{InboxWriter, LibraryReader};
use lapidary_targets::bundle::Bundle;

fn transient(err: impl std::fmt::Display) -> HandlerError {
    HandlerError::Transient {
        message: err.to_string(),
    }
}

fn permanent(message: String) -> HandlerError {
    HandlerError::Permanent { message }
}

impl WorkerHandler {
    /// Check the bundle whole, then queue its parts into this job's batch.
    ///
    /// Whatever the answer, nothing will ever point at the bundle's own bytes: its parts are
    /// replayed into files of their own. So its blob is released into the 30-day quarantine here,
    /// which outlasts the part jobs that still read it, instead of staying on disk uncounted.
    pub(crate) async fn import_bundle(
        &self,
        batch: BatchId,
        library: LibraryId,
        blake3: BlobHash,
        path: &str,
    ) -> Result<Outcome, HandlerError> {
        let bundle = match self.open_bundle(blake3, path, true).await {
            Ok(bundle) => bundle,
            Err(refused) => {
                self.release_bundle(blake3).await;
                return Err(refused);
            }
        };
        let mut jobs = Vec::with_capacity(bundle.manifest.parts.len());
        for (index, part) in bundle.manifest.parts.iter().enumerate() {
            jobs.push(JobPayload::ImportPart {
                bundle: blake3,
                part: u32::try_from(index).map_err(|_| {
                    permanent(format!(
                        "{path} holds more parts than one import can queue."
                    ))
                })?,
                path: part.source_path.clone(),
            });
        }
        // `enqueue_into`, for `scan_directory`'s reason: the parts belong to the batch the
        // browser is already following.
        PgJobs(self.db.clone())
            .enqueue_into(batch, library, &jobs)
            .await
            .map_err(transient)?;
        self.release_bundle(blake3).await;
        Ok(Outcome::Scanned)
    }

    /// A release that fails leaves a blob out of quarantine: disk not reclaimed, which is not worth
    /// failing an import over.
    async fn release_bundle(&self, blake3: BlobHash) {
        if let Err(err) = PgBlobs(self.db.clone()).release(&blake3).await {
            tracing::warn!(error = %err, bundle = %blake3.to_hex(), "could not release an imported bundle's bytes into quarantine");
        }
    }

    /// One part: its revisions through `index`, oldest first, from wherever this library already is
    /// in that history. Every library gets every revision.
    pub(crate) async fn import_part(
        &self,
        library: LibraryId,
        blake3: BlobHash,
        index: u32,
        path: &str,
    ) -> Result<Outcome, HandlerError> {
        let mut bundle = self.open_bundle(blake3, path, false).await?;
        let Some(part) = usize::try_from(index)
            .ok()
            .and_then(|index| bundle.manifest.parts.get(index))
            .cloned()
        else {
            return Err(permanent(format!(
                "The bundle holds no part {index} for {path}. Import the bundle again."
            )));
        };
        if !PgParts(self.db.clone())
            .library_exists(library)
            .await
            .map_err(transient)?
        {
            return Err(permanent(
                "The library this import was queued for no longer exists.".to_owned(),
            ));
        }
        let revisions = part.revisions.clone();
        let imports = self.imports_dir(library).await?;

        // Where this library already is in the part's history. A part whose revisions are
        // the bundle's first ones, in order, resumes after them, which makes an import that stopped
        // half way, or one run twice, finish rather than fail, reverts included. A part with any
        // other history is another part's, and is refused rather than grafted onto.
        let revisions_db = PgRevisions(self.db.clone());
        let held: Vec<String> = match revisions_db
            .current(library, &part.source_path)
            .await
            .map_err(transient)?
        {
            None => Vec::new(),
            Some(current) => {
                let mut rows = revisions_db
                    .history(current.part)
                    .await
                    .map_err(transient)?;
                rows.reverse();
                rows.into_iter()
                    .map(|row| {
                        row.source_hash
                            .map(|hash| hash.to_hex())
                            .unwrap_or_default()
                    })
                    .collect()
            }
        };
        let start = if held.is_empty() {
            0
        } else if held.len() <= revisions.len()
            && held
                .iter()
                .zip(&revisions)
                .all(|(held, revision)| *held == revision.blake3)
        {
            held.len()
        } else {
            return Err(permanent(format!(
                "{} already holds a different history in this library, so importing this one would graft it onto another part's. Import the bundle into another library, or move that part aside first.",
                part.source_path
            )));
        };

        let mut outcome = Outcome::Skipped;
        for revision in &revisions[start..] {
            // Its share of the parse budget before its bytes leave the bundle (H2), sized from the size the bundle
            // was checked against.
            let budget = budget(&part.source_path, revision.size_bytes).await?;
            let bytes = bundle.bytes(&revision.path).map_err(permanent)?;
            // The unpacking job hashed every file; a part's job hashes its own, since the stored
            // bundle could change between the two.
            if bytes.len() as u64 != revision.size_bytes
                || blake3::hash(&bytes).to_hex().as_str() != revision.blake3
            {
                return Err(permanent(format!(
                    "The file at {} in the bundle is not the one its manifest names. Import the bundle again.",
                    revision.path
                )));
            }
            let hash = BlobHash::parse_hex(&revision.blake3).map_err(|_| {
                permanent(format!(
                    "The bundle names {} for {}, which is not a BLAKE3 digest. Export the bundle again.",
                    revision.blake3, revision.path
                ))
            })?;
            let origin = RevisionOrigin::parse(&revision.origin).ok_or_else(|| {
                permanent(format!(
                    "The bundle says {} came by {:?}, which this Lapidary does not know.",
                    revision.path, revision.origin
                ))
            })?;
            // Each revision is written where the part's file lives in the inbox, oldest first, and indexed from
            // there. A later revision's different bytes land beside the one before, at `name (2).ext`, never over
            // it (H2), so every revision the bundle carries arrives with its file.
            let placed = InboxWriter::open(&self.inbox_dir)
                .put_or_reuse(
                    &format!("{imports}/bundles/{}", part.source_path),
                    &mut &bytes[..],
                )
                .map_err(|e| {
                    transient(format!(
                        "Could not write {} into the inbox: {e}",
                        part.source_path
                    ))
                })?;
            let at = FileAt {
                root: FileRoot::Inbox,
                path: &placed.path,
                mtime_ns: placed.stat.mtime_ns,
            };
            let done = self
                .index(library, &part.source_path, budget, bytes, hash, origin, at)
                .await?;
            // The part's own answer: `ingested` for a new part, `revised` when this library already
            // held the start of its history, `skipped` when it held all of it.
            if outcome == Outcome::Skipped {
                outcome = done;
            }
        }

        // What a person typed travels with the bytes: the part number, the tags, where the part
        // came from — which is how its licence reaches whoever imports it — and who made it (C1). Only for a part this
        // import created: one this library already held may have been edited here since, and the
        // bundle's older values must never quietly replace that.
        if outcome == Outcome::Ingested
            && (part.part_number.is_some()
                || part.creator.is_some()
                || !part.tags.is_empty()
                || !part.sources.is_empty())
        {
            let imported = revisions_db
                .current(library, &part.source_path)
                .await
                .map_err(transient)?
                .ok_or_else(|| {
                    transient(format!(
                        "{} was imported but could not be found again.",
                        part.source_path
                    ))
                })?
                .part;
            // The creator is the importing person's, by name: resolved among their own (A3).
            if let Some(creator) = part.creator.as_deref()
                && let Err(error) = PgCreators(self.db.clone())
                    .fill_at(library, &part.source_path, creator)
                    .await
            {
                tracing::warn!(source_path = part.source_path, %error, "could not record the bundle's creator for this part");
            }
            let parts = PgParts(self.db.clone());
            if let Some(number) = part.part_number.as_deref() {
                parts
                    .set_part_number(imported, Some(number))
                    .await
                    .map_err(transient)?;
            }
            if !part.tags.is_empty() {
                parts
                    .set_tags(imported, &part.tags)
                    .await
                    .map_err(transient)?;
            }
            for source in &part.sources {
                parts
                    .add_part_source(
                        imported,
                        NewPartSource {
                            url: source.url.as_deref(),
                            vendor: source.vendor.as_deref(),
                            external_id: source.external_id.as_deref(),
                            title: source.title.as_deref(),
                            license: source.license.as_deref(),
                            // Prices stay out of a bundle, so there is none to write here.
                            ..Default::default()
                        },
                    )
                    .await
                    .map_err(transient)?;
            }
        }
        Ok(outcome)
    }

    /// The uploaded bundle, read back and checked whole. Every refusal is `Permanent`: another
    /// attempt reads the same bytes.
    async fn open_bundle(
        &self,
        blake3: BlobHash,
        path: &str,
        hash_every_file: bool,
    ) -> Result<Bundle<std::fs::File>, HandlerError> {
        let stored = PgBlobs(self.db.clone())
            .blob(&blake3)
            .await
            .map_err(transient)?
            .ok_or_else(|| {
                permanent(format!(
                    "The uploaded bundle {path} is no longer in the blob store. Upload it again."
                ))
            })?;
        // Opened where it is stored, never read whole (H2): the upload route takes bundles up to 2 GiB, and stores
        // them as they are.
        if stored.zstd_level != 0 {
            return Err(permanent(format!(
                "The uploaded bundle {path} was stored compressed, which an import cannot open where it is. Upload it again."
            )));
        }
        let cannot = |err: &dyn std::fmt::Display| {
            transient(format!("Could not read the uploaded bundle {path}: {err}"))
        };
        let mut file = LibraryReader::open(&self.blob_root)
            .open_blob(&blake3)
            .map_err(|err| cannot(&err))?;
        let mut hasher = blake3::Hasher::new();
        std::io::copy(&mut file, &mut hasher).map_err(|err| cannot(&err))?;
        if BlobHash::from_bytes(*hasher.finalize().as_bytes()) != blake3 {
            return Err(permanent(format!(
                "The stored bundle {path} no longer hashes to what was uploaded. Upload it again."
            )));
        }
        std::io::Seek::rewind(&mut file).map_err(|err| cannot(&err))?;
        if hash_every_file {
            Bundle::open(file).map_err(permanent)
        } else {
            Bundle::read(file).map_err(permanent)
        }
    }
}
