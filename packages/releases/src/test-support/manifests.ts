import { join } from "node:path";
import { Effect, FileSystem, Schema } from "effect";
import { PackageManifest } from "#model.ts";

const Manifest = Schema.fromJsonString(PackageManifest);

export interface FoundManifest {
	readonly directory: string;
	readonly manifest: PackageManifest;
	readonly text: string;
}

export const manifests = Effect.fn("ReleasesStory.manifests")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const found: FoundManifest[] = [];
	for (const name of (yield* fs.readDirectory(join(root, "packages"))).sort()) {
		const file = join(root, "packages", name, "package.json");
		if (!(yield* fs.exists(file))) {
			continue;
		}
		const text = yield* fs.readFileString(file);
		found.push({ directory: `packages/${name}`, manifest: Schema.decodeUnknownSync(Manifest)(text), text });
	}
	return found;
});

export const manifestOf = Effect.fn("ReleasesStory.manifestOf")(function* (root: string, name: string) {
	const found = (yield* manifests(root)).find(({ manifest }) => manifest.name === name);
	return found ?? (yield* Effect.die(new Error(`No workspace package is named ${name}`)));
});

export function rangesOf({ manifest }: FoundManifest) {
	return { ...manifest.dependencies, ...manifest.optionalDependencies, ...manifest.peerDependencies };
}
