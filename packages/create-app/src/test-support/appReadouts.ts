import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect, Schema } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";

const decodeManifest = Schema.decodeUnknownSync(
	Schema.fromJsonString(
		Schema.Struct({
			dependencies: Schema.Record(Schema.String, Schema.String),
			name: Schema.String,
		}),
	),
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
		generationRecord: () => Effect.sync(() => decodeRecord(read(".create-app.json"))),
		gitStates: (...paths: readonly string[]) =>
			Effect.map(
				Effect.forEach(paths, (path) => Effect.map(gitState(path), (state) => [path, state] as const)),
				Object.fromEntries,
			),
		manifestFields: () => Effect.sync(() => Object.keys(decodeRecord(read("package.json")))),
		packageName: () => Effect.sync(() => decodeManifest(read("package.json")).name),
		uncommittedChanges: () => Effect.suspend(() => gitLines(target(), ["status", "--porcelain"])),
	};
}
