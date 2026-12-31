import { Config, Console, Effect, FileSystem, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { ReleaseError } from "@shivaedev/releases/error.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { checkPlatform } from "#release/check.ts";
import { git } from "#release/git.ts";
import type { PublishedPackage, RaisedPackage } from "#release/PublishedPackage.ts";
import { raisedPackages } from "#release/raisedPackages.ts";

// Whoever installs one of these gets the rest of the release with it, so they reach npm once everything else is there.
const ENTRY_POINTS: ReadonlySet<string> = new Set(["@shivaedev/create-app", "@shivaedev/platform"]);

function isEntryPoint({ name }: PublishedPackage) {
	return ENTRY_POINTS.has(name);
}

// pnpm uploads the packages of one recursive publish one after another, and skips a version that npm has.
const publishPackage = Effect.fn("Release.publishPackage")(function* (root: string, { name, version }: PublishedPackage) {
	const { exitCode } = yield* runCommand("pnpm", ["--filter", name, "--recursive", "publish", "--no-git-checks"], { cwd: root, inherit: true });
	if (exitCode !== 0) {
		return yield* new ReleaseError({ message: `Publishing ${name}@${version} failed with exit ${exitCode}.` });
	}
});

const buildPackages = Effect.fn("Release.buildPackages")(function* (root: string, packages: readonly RaisedPackage[]) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const { exitCode } = yield* runCommand("pnpm", ["build:packages"], { cwd: root, inherit: true });
	if (exitCode !== 0) {
		return yield* new ReleaseError({ message: `Building the packages failed with exit ${exitCode}.` });
	}
	const built = packages.filter(({ files }) => files.includes("dist")).map(({ directory }) => path.join(directory, "dist"));
	const missing = yield* Effect.filter(built, (folder) => Effect.map(fs.exists(path.join(root, folder)), (exists) => !exists));
	if (missing.length > 0) {
		return yield* new ReleaseError({ message: `The build left out ${missing.join(", ")}.` });
	}
});

export const publishPackages = Effect.fn("Release.publishPackages")(function* (root: string, base: string) {
	const packages = yield* raisedPackages(root, yield* git(root, "rev-parse", "HEAD"), base);
	if (packages.length === 0) {
		return packages;
	}
	yield* checkPlatform(root, base);
	yield* buildPackages(root, packages);
	for (const group of [packages.filter((pkg) => !isEntryPoint(pkg)), packages.filter(isEntryPoint)]) {
		yield* Effect.validate(group, (pkg) => publishPackage(root, pkg), { concurrency: 6, discard: true }).pipe(
			Effect.mapError((failures) => new ReleaseError({ message: failures.map(({ message }) => message).join("\n") })),
		);
	}
	return packages;
});

defineScript(import.meta, {
	run: () =>
		Effect.gen(function* () {
			const path = yield* Path.Path;
			const published = yield* publishPackages(path.resolve("."), yield* Config.String("CHANGELOG_BASE_REF"));
			yield* Console.log(`This push raised ${published.map(({ name, version }) => `${name}@${version}`).join(", ") || "no version"}.`);
		}),
});
