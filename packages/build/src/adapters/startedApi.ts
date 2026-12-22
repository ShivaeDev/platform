import { type Dirent, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { type FileSystemEntries, serverFS } from "@typescript/native/fs";
import { API } from "@typescript/native/sync";

const FROM_DISK = {
	directoryExists: serverFS.useOS,
	fileExists: serverFS.useOS,
	readFile: serverFS.useOS,
	realpath: serverFS.useOS,
	removeFile: serverFS.useOS,
	stat: serverFS.useOS,
	writeFile: serverFS.useOS,
} as const;

function namesOf(entries: readonly { readonly name: string }[]): string[] {
	return entries.map(({ name }) => name);
}

function entriesOf(folder: string, found: readonly Dirent[]): FileSystemEntries {
	const linked = found.filter((entry) => entry.isSymbolicLink());
	const reached = found.map((entry) => ({
		name: entry.name,
		target: entry.isSymbolicLink() ? statSync(join(folder, entry.name), { throwIfNoEntry: false }) : entry,
	}));
	return {
		directories: namesOf(reached.filter(({ target }) => target?.isDirectory() === true)),
		files: namesOf(reached.filter(({ target }) => target?.isFile() === true)),
		symlinks: namesOf(linked),
	};
}

// TypeScript asks for a folder's entries only while it looks for the files of a tsconfig, and gets them from here, so the names
// a run remembers are the very ones TypeScript chose from.
export function startedApi() {
	const listed = new Map<string, readonly string[]>();
	return {
		api: new API({
			fs: {
				...FROM_DISK,
				getAccessibleEntries: (folder) => {
					try {
						const found = readdirSync(folder, { withFileTypes: true });
						listed.set(folder, namesOf(found));
						return entriesOf(folder, found);
					} catch {
						listed.set(folder, []);
						return serverFS.useOS;
					}
				},
			},
		}),
		listed,
	};
}
