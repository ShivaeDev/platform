import type { SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import type { SourceFile } from "#rule.ts";

const PARSED = /\.(?:[cm]?[jt]s|[jt]sx)$/u;

// One request parses every file it is given, because each request waits for the compiler's process. A tree is a copy on this side, so the compiler may drop its own at once.
export function sourceTrees(state: Effect.Success<typeof initializeCompiler>) {
	return Effect.fn("Compiler.sourceTrees")((files: readonly SourceFile[]) =>
		Effect.sync((): ReadonlyMap<SourceFile, Tree> => {
			const parsed = files.filter((file) => PARSED.test(file.path));
			const leases = state.api.batch(...parsed.map((file) => state.api.createSourceFile.gen(`/${file.path}`, file.text)));
			const trees = new Map(parsed.flatMap((file, index) => (leases[index] === undefined ? [] : [[file, leases[index].sourceFile] as const])));
			state.api.batch(...leases.map((lease) => lease.dispose.gen()));
			return trees;
		}),
	);
}
