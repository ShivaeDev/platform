import { createFileSystemLayer } from "@typescript/native/fs";
import { type API, formatDiagnostics, type RawCompilerOptions } from "@typescript/native/sync";
import { Effect } from "effect";
import { BuildFailure } from "#BuildFailure.ts";
import type { CompilerState } from "#compiler/initialize.ts";

export interface ProjectConfig {
	readonly chain: readonly string[];
	readonly declarations: readonly string[];
	readonly files: readonly string[];
	// Each folder TypeScript looked in for the project's files, with the names it found there.
	readonly folders: ReadonlyMap<string, readonly string[]>;
	readonly options: RawCompilerOptions;
	readonly references: readonly string[];
}

// TypeScript names the files a tsconfig extends only for a program it opened from one, so it opens an empty one, held in memory,
// that extends the project's.
function chainOf(api: API, root: string): readonly string[] {
	const config = `${root}/tsconfig.chain.json`;
	const declaration = `${root}/tsconfig.chain.d.ts`;
	const text = JSON.stringify({
		compilerOptions: { noLib: true, types: [] },
		extends: "./tsconfig.json",
		files: ["./tsconfig.chain.d.ts"],
		include: [],
		references: [],
	});
	const snapshot = api.createSnapshot({
		fileSystem: createFileSystemLayer([
			[config, text],
			[declaration, ""],
		]),
		openProjects: [config],
	});
	const names = snapshot.getProjects().flatMap(({ program }) => program.getConfigFileNames());
	snapshot.dispose();
	return names.filter((name) => name !== config);
}

export function projectConfig({ started }: CompilerState) {
	return Effect.fn("Compiler.projectConfig")(function* (root: string) {
		const { api, listed } = yield* started;
		const tsconfig = `${root}/tsconfig.json`;
		const { folders, parsed } = yield* Effect.sync(() => {
			listed.clear();
			const found = api.parseConfigFile(tsconfig);
			return { folders: new Map(listed), parsed: found };
		});
		if (parsed.errors.length > 0) {
			return yield* new BuildFailure({ message: `${tsconfig} cannot be read:\n${formatDiagnostics(parsed.errors, api)}` });
		}
		const config: ProjectConfig = {
			chain: yield* Effect.sync(() => chainOf(api, root)),
			declarations: parsed.fileNames.filter((file) => file.endsWith(".d.ts")),
			files: parsed.fileNames,
			folders,
			options: parsed.options,
			references: (parsed.projectReferences ?? []).map(({ path }) => path),
		};
		return config;
	});
}
