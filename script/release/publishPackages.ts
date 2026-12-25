import { Config, Console, Effect, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { ReleaseError } from "@shivaedev/releases/error.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { checkPlatform } from "#release/check.ts";
import { git } from "#release/git.ts";
import type { PublishedPackage } from "#release/PublishedPackage.ts";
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

const buildPackages = Effect.fn("Release.buildPackages")(function* (root: string, packages: readonly PublishedPackage[]) {
	const filters = packages.flatMap(({ name }) => ["--filter", name]);
	const { exitCode } = yield* runCommand("pnpm", [...filters, "--no-sort", "--workspace-concurrency=4", "--if-present", "build"], {
		cwd: root,
		inherit: true,
	});
	if (exitCode !== 0) {
		return yield* new ReleaseError({ message: `Building the packages failed with exit ${exitCode}.` });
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
