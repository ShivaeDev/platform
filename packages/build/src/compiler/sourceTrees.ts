import type { SourceFile } from "@typescript/native/ast";
import { Effect } from "effect";
import type { CompilerState } from "#compiler/initialize.ts";

export interface SourceText {
	readonly file: string;
	readonly text: string;
}

export interface SourceTree extends SourceText {
	readonly tree: SourceFile;
}

// One request parses every file, because each request waits for the compiler's process. A tree is a copy on this side, so the
// compiler drops its own at once.
export function sourceTrees({ started }: CompilerState) {
	return Effect.fn("Compiler.sourceTrees")(function* (sources: readonly SourceText[]) {
		const { api } = yield* started;
		return yield* Effect.sync((): readonly SourceTree[] => {
			const leases = api.batch(...sources.map(({ file, text }) => api.createSourceFile.gen(file, text)));
			api.batch(...leases.map((lease) => lease.dispose.gen()));
			return sources.flatMap((source, index) => {
				const tree = leases[index]?.sourceFile;
				return tree === undefined ? [] : [{ ...source, tree }];
			});
		});
	});
}
