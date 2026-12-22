import { join } from "node:path";
import { ScriptTarget } from "@typescript/native/sync";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import type { SourceFile } from "#rule.ts";

const OPTIONS = { allowJs: true, noEmit: true, noLib: true, noResolve: true, target: ScriptTarget.ESNext, types: [] };

// Each module binds on its own: local names resolve, and an import stays unresolved, which leaves its specifier to name the module.
export function moduleProgram({ api }: Effect.Success<typeof initializeCompiler>) {
	return Effect.fn("Compiler.moduleProgram")(function* (root: string, files: readonly SourceFile[]) {
		const moduleResolver = yield* Effect.acquireRelease(
			Effect.sync(() => api.createModuleResolver(OPTIONS, { moduleResolutions: { entries: [], fallback: "unresolved" } })),
			(resolver) => Effect.sync(() => resolver.dispose()),
		);
		return yield* Effect.acquireRelease(
			Effect.sync((): PackageProgram => {
				const program = api.createProgram(
					files.map((file) => join(root, file.path)),
					OPTIONS,
					{ moduleResolver },
				);
				return { api, checker: program.getProject().checker, program };
			}),
			({ program }) => Effect.sync(() => program.dispose()),
		);
	});
}
