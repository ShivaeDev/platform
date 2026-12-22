import { Effect } from "effect";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { Compiler } from "#compiler/service.ts";
import type { projectsFor } from "#imports/projects.ts";
import type { Finding, SourceFile, TypeScriptProgram } from "#rule.ts";
import { sourcesProgram } from "#typeScriptProgram.ts";

// While the port runs, a check names the compiler whose program it reads, and the walk builds only the programs its checks name.
export interface NativeCheck {
	readonly checks: (file: SourceFile) => boolean;
	readonly nativeFindings: (files: readonly SourceFile[], compiled: PackageProgram) => readonly Finding[];
}

export interface PackageCheck {
	readonly checks: (file: SourceFile) => boolean;
	readonly eachFile?: true;
	readonly findings: (files: readonly SourceFile[], typeScript: TypeScriptProgram) => readonly Finding[];
}

function messageOf(cause: unknown): string {
	return cause instanceof Error ? cause.message : String(cause);
}

function judged(id: string, place: string, findings: () => readonly Finding[]) {
	return Effect.sync(findings).pipe(Effect.catchDefect((cause) => Effect.die(new Error(`${id} failed in ${place}: ${messageOf(cause)}`, { cause }))));
}

interface Selected<TId, TCheck> {
	readonly check: TCheck;
	readonly files: readonly SourceFile[];
	readonly id: TId;
}

export const boundFindings = Effect.fn("PackageChecks.boundFindings")(function* <TId extends string>(
	root: string,
	{ directory, files }: { readonly directory: string; readonly files: readonly SourceFile[] },
	selected: readonly Selected<TId, PackageCheck>[],
	projectOf: ReturnType<typeof projectsFor>,
) {
	if (selected.length === 0) {
		return [];
	}
	const typeScript = yield* sourcesProgram(
		root,
		files.filter((file) => selected.some((entry) => entry.files.includes(file))),
		projectOf,
	);
	return yield* Effect.forEach(selected, ({ check, files: chosen, id }) => {
		const batches = check.eachFile === true ? chosen.map((file) => ({ files: [file], place: file.path })) : [{ files: chosen, place: directory }];
		return Effect.map(
			Effect.forEach(batches, ({ files: batch, place }) => judged(id, place, () => check.findings(batch, typeScript))),
			(found) => [id, found.flat()] as const,
		);
	});
});

export const nativeFindings = Effect.fn("PackageChecks.nativeFindings")(function* <TId extends string>(
	root: string,
	directory: string,
	{ check, files, id }: Selected<TId, NativeCheck>,
) {
	const compiler = yield* Compiler;
	const compiled = yield* compiler.packageProgram(root, directory, files);
	return [id, yield* judged(id, directory, () => check.nativeFindings(files, compiled))] as const;
}, Effect.scoped);
