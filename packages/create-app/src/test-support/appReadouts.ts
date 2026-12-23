import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect, Result, Schema } from "effect";
import * as Yaml from "effect/encoding/Yaml";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";

const decodeManifest = Schema.decodeUnknownSync(
	Schema.fromJsonString(
		Schema.Struct({
			dependencies: Schema.Record(Schema.String, Schema.String),
			devDependencies: Schema.Record(Schema.String, Schema.String),
			name: Schema.String,
		}),
	),
);
const Pins = Schema.Record(Schema.String, Schema.String);
const decodeWorkspace = Schema.decodeUnknownSync(
	Schema.Struct({ catalog: Pins, catalogs: Schema.Struct({ framework: Schema.NullOr(Pins) }), overrides: Pins }),
);
const decodeRecord = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)));

function lines(text: string) {
	return text.split("\n").filter((line) => line !== "");
}

function gitLines(folder: string, args: readonly string[]) {
	return Effect.map(isolatedGit(folder, args), (result) => lines(result.stdout));
}

export function commitsIn(folder: string) {
	return Effect.flatMap(isolatedGit(folder, ["rev-parse", "--verify", "HEAD"]), (head) =>
		head.exitCode === 0 ? gitLines(folder, ["log", "--format=%an <%ae>: %s"]) : Effect.succeed<string[]>([]),
	);
}

export function appReadouts(target: () => string) {
	function read(path: string) {
		const file = join(target(), path);
		return existsSync(file) ? readFileSync(file, "utf8") : "missing";
	}
	function workspace() {
		return decodeWorkspace(Result.getOrThrow(Yaml.parse(read("pnpm-workspace.yaml"))));
	}
	function ownRepository() {
		return existsSync(join(target(), ".git"));
	}
	const gitState = Effect.fnUntraced(function* (path: string) {
		if ((yield* isolatedGit(target(), ["ls-files", "--error-unmatch", "--", path])).exitCode === 0) {
			return "tracked";
		}
		return (yield* isolatedGit(target(), ["check-ignore", "--quiet", "--", path])).exitCode === 0 ? "ignored" : "neither tracked nor ignored";
	});
	return {
		commits: () =>
			Effect.gen(function* () {
				return ownRepository() ? yield* commitsIn(target()) : "no repository of its own";
			}),
		dependsOn: (name: string) => Effect.sync(() => name in decodeManifest(read("package.json")).dependencies),
		exists: (path: string) => Effect.sync(() => existsSync(join(target(), path))),
		file: (path: string) => Effect.sync(() => read(path)),
		fileLines: (path: string, count: number) => Effect.sync(() => read(path).split("\n").slice(0, count)),
		frameworkPins: () => Effect.sync(() => workspace().catalogs.framework ?? {}),
		generationRecord: () => Effect.sync(() => decodeRecord(read(".create-app.json"))),
		gitStates: (...paths: readonly string[]) =>
			Effect.map(
				Effect.forEach(paths, (path) => Effect.map(gitState(path), (state) => [path, state] as const)),
				Object.fromEntries,
			),
		manifestFields: () => Effect.sync(() => Object.keys(decodeRecord(read("package.json")))),
		packageName: () => Effect.sync(() => decodeManifest(read("package.json")).name),
		uncommittedChanges: () => Effect.suspend(() => gitLines(target(), ["status", "--porcelain"])),
		unusedPins: () =>
			Effect.sync(() => {
				const { catalog, catalogs, overrides } = workspace();
				const { dependencies, devDependencies } = decodeManifest(read("package.json"));
				const used = new Set(Object.entries({ ...overrides, ...dependencies, ...devDependencies }).map(([name, version]) => `${name} ${version}`));
				return [
					...Object.keys(catalog).filter((name) => !used.has(`${name} catalog:`)),
					...Object.keys(catalogs.framework ?? {}).filter((name) => !used.has(`${name} catalog:framework`)),
				];
			}),
	};
}
