import type { SavedFile } from "#adapters/viteDevelopment.ts";

const MIGRATION = /[\\/]migrations[\\/]\d+_[^\\/.]+\.[jt]s$/u;

// The database has every migration but those that are new since the migrations last succeeded, also the ones of earlier runs.
export function migrationLedger() {
	let unapplied: Set<string> | undefined;
	const edited = new Set<string>();
	return {
		applied: () => {
			unapplied = new Set();
		},
		save: ({ file, isNew }: SavedFile) => {
			if (unapplied === undefined || !MIGRATION.test(file)) {
				return;
			}
			if (isNew) {
				unapplied.add(file);
			} else if (!unapplied.has(file)) {
				edited.add(file);
			}
		},
		takeEdited: () => {
			const files = [...edited];
			edited.clear();
			return files;
		},
	};
}
