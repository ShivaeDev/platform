import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { SeedFile } from "#testing/adapters/tree.ts";

export function writeFiles(root: string, ...files: readonly SeedFile[]): void {
	for (const file of files) {
		const path = join(root, file.path);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, file.content);
	}
}
