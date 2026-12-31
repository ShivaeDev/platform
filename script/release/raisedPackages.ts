import { Effect, Path, Schema, SemVer } from "effect";
import { PackageManifest } from "@shivaedev/releases/model.ts";
import { packageFolders } from "@shivaedev/releases/workspace.ts";
import { git } from "#release/git.ts";
import type { RaisedPackage } from "#release/PublishedPackage.ts";

const Manifest = Schema.fromJsonString(PackageManifest);

export const raisedPackages = Effect.fn("Release.raisedPackages")(function* (root: string, head: string, before: string) {
	const path = yield* Path.Path;
	const changed = (yield* git(root, "diff", "--no-renames", "--name-only", "--diff-filter=AM", before, head)).split("\n");
	const previousPaths = new Set((yield* git(root, "ls-tree", "-r", "--name-only", before)).split("\n"));
	const packages: RaisedPackage[] = [];
	const manifests = changed.filter(
		(file) => path.basename(file) === "package.json" && packageFolders.some((parent) => path.dirname(path.dirname(file)) === parent),
	);
	for (const file of manifests) {
		const current = yield* Schema.decodeUnknownEffect(Manifest)(yield* git(root, "show", `${head}:${file}`));
		if (current.private) {
			continue;
		}
		const previous = previousPaths.has(file)
			? (yield* Schema.decodeUnknownEffect(Manifest)(yield* git(root, "show", `${before}:${file}`))).version
			: "0.0.0";
		const from = yield* Effect.fromResult(SemVer.parse(previous));
		const to = yield* Effect.fromResult(SemVer.parse(current.version));
		if (SemVer.isGreaterThan(to, from)) {
			packages.push({ directory: path.dirname(file), files: current.files ?? [], name: current.name, version: current.version });
		}
	}
	return packages;
});
