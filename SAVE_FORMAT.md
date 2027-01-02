# Student project storage

## Optional lesson practice

The local `masc-core-2` project accepts an optional `practice` object. Old projects can omit it. Stable lesson IDs identify predictions and observations. Draft keys include the activity, the review or extra practice choice and any destination. Each recorded attempt keeps a unique ID, local calendar day, timestamp, question, response, reference, feedback, use of help and any associated saved revision or replay. The practice copy of a file is distinct from both the main draft and the passing checkpoint.

Only a core pass changes the course credit. Review dates, today's offers and deferrals stay with the browser project. A calendar day uses the local year, month and date, independent of hours elapsed in the simulator. Export practice saves this optional object. Use the main project backup when transferring a complete project. Reset practice drops its history and disables new reminders. Existing exported backups remain separate.

On startup the browser validates the optional section. When only this section is damaged, it tries to keep a recovery copy in `masc-core-2-practice-unreadable` and opens the valid course work. It warns if storage prevents making that copy. [Schema and validation](src/core/calendar.ts) · [Recovery](src/core/progress.ts) · [Walkthrough](docs/TEACHING_RELEASE.md).

## Optional river survey

The path data in `masc-core-2` accepts an optional `riverCode` string for your Python draft. It uses the same project backup as the other path data. `studies.river` holds the last two saved comparisons with their inputs, prediction summary, decision and key results. Restore a comparison in the survey, predict again and run both routes to regenerate the traces. Download the full JSON run for a permanent copy before older comparisons roll off. These records do not change lessons, checkpoints or XP. Projects without river records open with the default virtual trial.

## Laboratory storage

IndexedDB database MASC-Nautilus version 1 contains object store desk. The current and backup keys are written in one read-write transaction. A valid previous current becomes backup. A failed transaction leaves the previous state intact. Edits coalesce for 220 ms, and Save or Ctrl/Command S writes immediately. A page-hide flush is best effort. Wait for Saved before closing a tab. Avoid editing one profile from two tabs simultaneously.

The top-level schema is 2 with projects, active index, mode and layout. Each branch stores name, id, source dictionary, configuration, inspection checks, assessment passes, Markdown entries, optional peer build, named versions and recent trial records. A saved version captures software and settings. A restored version opens a new branch, retaining later work. Automatic pass checkpoints also preserve exact submitted files. Switching exercises sets appropriate launch conditions. Use Sandbox to retain custom conditions when changing tasks.

A run captures the submitted snapshot, clock, branch and version label, observations, telemetry, console messages and relevant results. The database retains the latest 16 records per branch including assessment reports. Live buffers retain 7,200 quarter-second frames, 3,600 observations, 500 packets and 200 recent log entries. Export before these limits matter. A browser refresh reopens the project at rest. Replay is sampled evidence and does not checkpoint a running wasm stack.

Schema 1 migrates by adding newly introduced files and configuration defaults. Structural validation checks branches, source strings, sensor settings, points, versions and records. Invalid primary data falls back to the last valid backup. When neither copy can be read the page avoids overwriting the database. In Versions import a Nautilus project.json or the exported ZIP to open a new branch. A project ZIP includes one selected branch. Export separate branches separately. No executable bytecode is imported. A ZIP is limited to 32 MB and its project entry must be under 64 MB. Private windows, browser eviction and clearing storage can remove both local copies.

Course reading, assessment and narration preferences continue to use the existing localStorage record. The dashboard progress download and the Nautilus export are separate.

## Whole project backups

In **Course map → Your work**, Export project combines the path, reader and every laboratory branch in a MASC-01 JSON envelope, version 1. This includes raw observations, trial logs, code, notes, bookmarks, attempts, listening offsets and the controller. Export path only remains available for smaller transfers. Separate legacy reader and branch downloads still work. The course and lab display the same project identifier. A full transfer retains that identity. A path-only import leaves the receiving lab and identity in place.

The path retains the masc-core-2 key and schema so previous readers can still use it. Edition 3 adds a project identifier and per-lesson history. Before upgrading an existing path record it keeps the original bytes at masc-core-2-before-project once. The reader stays in masc-progress-1 and is copied once to masc-progress-1-before-190. Completing an original lesson grants course credit by stable ID. A later exercise earns the 10 XP for its first practical pass. Later passes update the tested time and evidence. Different source, logged output or dependencies move the previous successful revision into history. A restore opens a draft and can be undone. Only a successful new submission changes the linked version.

Full restore validates all three records before changing storage. The desk store holds a restore journal. A local marker tells startup to recover before rendering if a transfer was interrupted. The transaction writes the lab, previous project and final mirror together. A quota failure rolls the reader and path back from the journal. Undo last restore exchanges the most recent pair. This retains one undo copy. Checkpoint history and the local backup also use browser storage. Export regularly, especially before clearing site data or moving machines. Close other tabs first. Project backup does not include browser caches, player cookies or a live worker stack.

## Optional investigations

The optional `studies` map in `masc-core-2` belongs to the course project. Each key identifies one investigation across all linked lessons. A trial holds its UTC timestamp, lesson ID, input settings, result text and event log. A second record keeps the preceding trial in `previous`. Recording a third trial drops the oldest. Restore settings copies the inputs into the open investigation and recalculates the example. It leaves the saved record intact until the next explicit Record action.

Older backups with no studies still open. Trial settings are checked against the permitted options and slider steps before reuse. An exported raw comparison is a small data file for repeating the eight measurements. It has no power to restore a project or grant credit. Review notes use `masc-clip-review-2` on the reviewing browser and have their own export. The older review log is untouched.
