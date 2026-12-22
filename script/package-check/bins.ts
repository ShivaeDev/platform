import { basename, dirname, join } from "node:path";
import { Effect, FileSystem, Schema } from "effect";
import { plainOutput } from "#package-check/adapters/plainOutput.ts";
import { checkServer } from "#package-check/adapters/server.ts";
import { command, requireThat } from "#package-check/io.ts";
import { bins, type Package, Versions } from "#package-check/model.ts";

const Case = Schema.Struct({
	absent: Schema.optional(Schema.Array(Schema.String)),
	args: Schema.Array(Schema.String),
	checkVersion: Schema.optional(Schema.Boolean),
	env: Schema.optional(Schema.Record(Schema.String, Schema.NullOr(Schema.String))),
	expectedFiles: Versions,
	files: Versions,
	git: Schema.optional(Schema.Boolean),
	output: Schema.optional(Schema.String),
	pages: Schema.optional(Versions),
});
const decode = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Record(Schema.String, Case)));
export const checkBins = Effect.fn("Packed.checkBins")(function* (root: string, pkg: Package, consumer: string) {
	const fs = yield* FileSystem.FileSystem;
	const cases = decode(yield* fs.readFileString(join(root, "script/package-check/bin-cases.json")));
	for (const name of Object.keys(bins(pkg.manifest))) {
		const scenario = cases[name];
		if (scenario === undefined) {
			return yield* Effect.fail(new Error(`${name}: add a real-work bin scenario`));
		}
		for (const [path, content] of Object.entries(scenario.files)) {
			yield* fs.makeDirectory(dirname(join(consumer, path)), { recursive: true });
			yield* fs.writeFileString(join(consumer, path), content);
		}
		if (scenario.git) {
			yield* initializeGit(consumer, Object.keys(scenario.files));
		}
		const bin = join(consumer, "node_modules/.bin", name);
		yield* checkVersion(consumer, bin, pkg.manifest.version, scenario.checkVersion);
		if (scenario.pages === undefined) {
			const output = yield* runBin(consumer, bin, scenario);
			yield* requireThat(output.includes(scenario.output ?? ""), `${name}: missing output ${scenario.output}`);
		} else {
			yield* checkServer(consumer, bin, scenario.args, scenario.pages);
		}
		yield* checkResults(consumer, name, scenario);
	}
});

const initializeGit = Effect.fn("Packed.initializeGit")(function* (consumer: string, files: readonly string[]) {
	yield* command(consumer, "git", ["init", "-b", "main"]);
	yield* command(consumer, "git", ["add", "--", ...files]);
	yield* command(consumer, "git", [
		"-c",
		"core.hooksPath=.git/hooks",
		"-c",
		"user.name=Packed CLI",
		"-c",
		"user.email=packed@example.test",
		"commit",
		"-m",
		"Packed release baseline",
	]);
});

const checkVersion = Effect.fn("Packed.checkVersion")(function* (consumer: string, bin: string, version: string, enabled: boolean | undefined) {
	if (!enabled) {
		return;
	}
	const output = plainOutput(yield* command(consumer, bin, ["--version"]));
	yield* requireThat(
		output === `${basename(bin)} v${version}`,
		`${bin}: --version reported ${JSON.stringify(output)}, expected ${basename(bin)} v${version}`,
	);
});

const runBin = Effect.fn("Packed.runBin")(function* (consumer: string, bin: string, scenario: typeof Case.Type) {
	const environment = Object.entries(scenario.env ?? {});
	const unset = environment.filter(([, value]) => value === null).flatMap(([key]) => ["-u", key]);
	const set = environment.flatMap(([key, value]) => (value === null ? [] : [`${key}=${value.replaceAll("{consumer}", consumer)}`]));
	return yield* command(consumer, "env", [...unset, ...set, bin, ...scenario.args]);
});

const checkResults = Effect.fn("Packed.checkResults")(function* (consumer: string, name: string, scenario: typeof Case.Type) {
	const fs = yield* FileSystem.FileSystem;
	for (const path of scenario.absent ?? []) {
		yield* requireThat(!(yield* fs.exists(join(consumer, path))), `${name}: left ${path}`);
	}
	for (const [path, expected] of Object.entries(scenario.expectedFiles)) {
		const content = yield* fs.readFileString(join(consumer, path));
		yield* requireThat(content.includes(expected), `${name}: ${path} did not contain ${expected}`);
	}
});
