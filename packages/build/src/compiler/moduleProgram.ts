import { isStringLiteral, type SourceFile } from "@typescript/native/ast";
import type { API, Checker, Program } from "@typescript/native/sync";
import { Effect, Ref } from "effect";
import type { CompilerState } from "#compiler/initialize.ts";
import type { ProjectConfig } from "#compiler/projectConfig.ts";

export interface ProgramFile {
	readonly imports: readonly string[];
	readonly text: string;
	// The imports that resolve to no file and that no declaration file describes.
	readonly unresolved: readonly string[];
}

export interface ModuleProgram {
	readonly checker: Checker;
	// Every file outside the installed packages.
	readonly files: ReadonlyMap<string, ProgramFile>;
	readonly program: Program;
}

function filesOf(api: API, program: Program): ReadonlyMap<string, ProgramFile> {
	const names = program.getSourceFileNames().filter((name) => !name.includes("/node_modules/"));
	const trees = api.batch(...names.map((name) => program.getSourceFile.gen(name))).filter((tree) => tree !== undefined);
	const specifiers = trees.flatMap((tree) => tree.imports.filter(isStringLiteral).map((specifier) => ({ specifier, tree })));
	const resolved = api.batch(...specifiers.map(({ specifier, tree }) => program.getResolvedModuleFromModuleSpecifier.gen(specifier, tree.fileName)));
	const { checker } = program.getProject();
	const imports = new Map<SourceFile, { readonly found: string[]; readonly unresolved: string[] }>(
		trees.map((tree) => [tree, { found: [], unresolved: [] }]),
	);
	for (const [index, { specifier, tree }] of specifiers.entries()) {
		const file = resolved[index]?.resolvedFileName;
		if (file !== undefined) {
			imports.get(tree)?.found.push(file);
		} else if (checker.getSymbolAtLocation(specifier) === undefined) {
			imports.get(tree)?.unresolved.push(specifier.text);
		}
	}
	return new Map([...imports].map(([tree, { found, unresolved }]) => [tree.fileName, { imports: found, text: tree.text, unresolved }]));
}

// Every module is a root each time, so a dev server's next program finds each file that did not change already parsed.
export function moduleProgram({ started }: CompilerState) {
	return Effect.fn("Compiler.moduleProgram")(function* (config: ProjectConfig, modules: readonly string[]) {
		const { api, program: last } = yield* started;
		const program = yield* Effect.sync(() => api.createProgram([...modules, ...config.declarations], { ...config.options, noEmit: true }));
		const files = yield* Effect.sync(() => filesOf(api, program));
		const previous = yield* Ref.getAndSet(last, program);
		yield* Effect.sync(() => previous?.dispose());
		const opened: ModuleProgram = { checker: program.getProject().checker, files, program };
		return opened;
	});
}
