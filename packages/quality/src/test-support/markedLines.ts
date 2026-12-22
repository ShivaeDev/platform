import type { SeedFile } from "#testing/adapters/tree.ts";

const MARK = / (?:\/\/|--) reported$/u;

// A rule must report exactly the fixture lines that end in "// reported", or in "-- reported" inside SQL.
export function markedLines(...files: readonly SeedFile[]): readonly string[] {
	return files.flatMap(({ content, path }) => content.split("\n").flatMap((line, index) => (MARK.test(line) ? [`${path}:${index + 1}`] : [])));
}
