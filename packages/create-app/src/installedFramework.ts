import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { readIfThere } from "#readIfThere.ts";

const SCOPE = "@shivaedev";
const DECLARED = /^export (?:default )?(?:async )?(?:abstract )?(?:const|let|function\*?|class|type|interface|enum|namespace) (?<name>\w+)/gmu;
const VERSION = /"version":\s*"(?<version>[^"]+)"/u;
const LISTED = /^export (?:type )?\{(?<names>[^}]*)\}/gmu;

export interface FrameworkModule {
	readonly exports: ReadonlySet<string>;
	readonly words: ReadonlySet<string>;
}

export type FrameworkModules = ReadonlyMap<string, FrameworkModule>;

export interface Framework {
	readonly modules: FrameworkModules;
	readonly versions: ReadonlyMap<string, string>;
}

export function words(text: string): readonly string[] {
	return text.match(/[A-Za-z_]\w*/gu) ?? [];
}

function exportsOf(source: string) {
	const declared = [...source.matchAll(DECLARED)].map(({ groups }) => groups?.name ?? "");
	const listed = [...source.matchAll(LISTED)].flatMap(({ groups }) => (groups?.names ?? "").split(",").flatMap((entry) => words(entry).slice(-1)));
	return new Set([...declared, ...listed]);
}

const modulesOf = Effect.fn("CreateApp.modulesOf")(function* (folder: string, name: string) {
	const fs = yield* FileSystem.FileSystem;
	const source = join(folder, "src");
	const files = (yield* fs.exists(source)) ? yield* fs.readDirectory(source, { recursive: true }) : [];
	return yield* Effect.forEach(
		files.filter((file) => /\.tsx?$/u.test(file)),
		(file) =>
			Effect.map(
				readIfThere(join(source, file)),
				(text) => [`${name}/${file.replace(/x$/u, "")}`, { exports: exportsOf(text), words: new Set(words(`${file}\n${text}`)) }] as const,
			),
	);
});

// What each module of the installed framework packages exports and says, to see what a release moved or took away.
export const installedFramework = Effect.fn("CreateApp.installedFramework")(function* (target: string) {
	const fs = yield* FileSystem.FileSystem;
	const scope = join(target, "node_modules", SCOPE);
	const names = (yield* fs.exists(scope)) ? yield* fs.readDirectory(scope) : [];
	const modules = yield* Effect.forEach(names, (name) => modulesOf(join(scope, name), `${SCOPE}/${name}`));
	const versions = yield* Effect.forEach(names, (name) =>
		Effect.map(readIfThere(join(scope, name, "package.json")), (manifest) => [`${SCOPE}/${name}`, VERSION.exec(manifest)?.groups?.version] as const),
	);
	return {
		modules: new Map(modules.flat()),
		versions: new Map(versions.flatMap(([name, version]) => (version === undefined ? [] : [[name, version] as const]))),
	} satisfies Framework;
});
