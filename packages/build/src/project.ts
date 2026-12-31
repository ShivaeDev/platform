import { Effect, FileSystem, Path } from "effect";
import { BuildFailure } from "#BuildFailure.ts";
import { isClientModuleFile } from "#clientModules.ts";
import type { ProjectConfig } from "#compiler/projectConfig.ts";
import { Compiler } from "#compiler/service.ts";
import { foldersFrom } from "#foldersFrom.ts";
import { isServerPath, mayRegister } from "#registrations.ts";

export interface Project {
	readonly config: ProjectConfig;
	readonly generated: string;
	readonly root: string;
	readonly sources: readonly string[];
}

// A bundler's root may be a folder inside the project, such as src/client, so the project is the nearest folder at or above it
// that holds a tsconfig.json.
export const projectFolder = Effect.fn("Build.projectFolder")(function* (directory: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const start = yield* fs.realPath(directory);
	const found = yield* Effect.findFirst(yield* foldersFrom(start), (folder) => fs.exists(path.join(folder, "tsconfig.json")));
	return yield* Effect.fromOption(found).pipe(
		Effect.mapError(() => new BuildFailure({ message: `${start}: no folder at or above it holds a tsconfig.json, so no project can be found` })),
	);
});

export const generatedFolder = Effect.fn("Build.generatedFolder")(function* (root: string) {
	const path = yield* Path.Path;
	return `${path.join(root, "src", "generated")}${path.sep}`;
});

export const openProject = Effect.fn("Build.openProject")(function* (root: string) {
	const path = yield* Path.Path;
	const compiler = yield* Compiler;
	const config = yield* compiler.projectConfig(root);
	if (config.files.length === 0 && config.references.length > 0) {
		return yield* new BuildFailure({
			message: `${path.join(root, "tsconfig.json")} holds no files of its own, only references to other projects, so no module can be found; run from the package that holds the modules, or give that package a tsconfig.json that includes them`,
		});
	}
	const generated = yield* generatedFolder(root);
	const project: Project = {
		config,
		generated,
		root,
		sources: config.files.filter((file) => !(file.startsWith(generated) || file.endsWith(".d.ts"))).sort(),
	};
	return project;
});

const LISTED =
	/AppModule|access\/roleSet\.ts|adminScreen|clientModule|generated\/(?:client|server)\/|client\/ui\/(?:adminPage|page|pageSet)\.ts|\b(?:module|group)\s*:/u;

// Whether a source may hold a module, a registration, a client module, an admin screen or an import of a list, told by its text and its path under
// the project alone, so a run knows without the compiler which files can change what it writes.
export function mayDecide(file: string, text: string): boolean {
	return text.includes("defineModule") || (mayRegister(file) && (isServerPath(file) || isClientModuleFile(file) || LISTED.test(text)));
}
