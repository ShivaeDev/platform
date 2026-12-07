import { Effect } from "effect";
import { DeclarationFiles } from "#declaration-files/service.ts";
import { linesOf } from "#inventory/linesOf.ts";
import type { RuleInputs } from "#rule.ts";
import type { SeedFile } from "#testing/adapters/tree.ts";
import { typeScriptProgram } from "#typeScriptProgram.ts";

export interface Seed {
	readonly files?: readonly string[];
	readonly sources?: readonly SeedFile[];
	readonly texts?: Readonly<Record<string, string>>;
}

export function inputsOf(seed: Seed): RuleInputs {
	const sources = (seed.sources ?? []).map((file) => ({ lines: linesOf(file.content), path: file.path, text: file.content }));
	return {
		files: seed.files ?? sources.map((file) => file.path),
		readText: (path) => Effect.succeed(seed.texts?.[path]),
		root: "/virtual",
		sources,
		typeScript: Effect.runSync(typeScriptProgram("/virtual", sources).pipe(Effect.provide(DeclarationFiles.layer))),
	};
}
