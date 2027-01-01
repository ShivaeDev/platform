import type { SeedFile } from "#testing/adapters/tree.ts";

export function pathsOf(files: readonly SeedFile[]): string {
	return files.map((file) => file.path).join(", ");
}
