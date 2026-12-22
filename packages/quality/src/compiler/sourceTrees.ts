import type { SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import type { SourceFile } from "#rule.ts";

const PARSED = /\.(?:[cm]?[jt]s|[jt]sx)$/u;

const TOGETHER = 200;

type SourceText = Pick<SourceFile, "path" | "text">;

export function virtualPath(file: Pick<SourceFile, "path">): string {
	return `/${file.path}`;
}

// Copying a tree out of the compiler's process costs more than reading it, so every rule shares one copy of each file for as long as its text stays the same. The compiler keeps its side too: a module program binds that very tree, and its answers fit the shared copy.
// Files are read in groups, because each request waits for the compiler and holds its whole answer in memory.
export function sourceTrees({ api, trees }: Effect.Success<typeof initializeCompiler>) {
	return Effect.fn("Compiler.sourceTrees")(<TFile extends SourceText>(files: readonly TFile[]) =>
		Effect.sync((): ReadonlyMap<TFile, Tree> => {
			const parsed = files.filter((file) => PARSED.test(file.path));
			const unread = parsed.filter((file) => trees.get(file.path)?.text !== file.text);
			for (let start = 0; start < unread.length; start += TOGETHER) {
				const group = unread.slice(start, start + TOGETHER);
				const leases = api.batch(...group.map((file) => api.createSourceFile.gen(virtualPath(file), file.text)));
				for (const [index, { path, text }] of group.entries()) {
					const lease = leases[index];
					if (lease === undefined) {
						continue;
					}
					trees.get(path)?.lease.dispose();
					trees.set(path, { lease, text });
				}
			}
			return new Map(
				parsed.flatMap((file) => {
					const tree = trees.get(file.path)?.lease.sourceFile;
					return tree === undefined ? [] : [[file, tree] as const];
				}),
			);
		}),
	);
}
