import typeScript from "@typescript/native/package.json" with { type: "json" };
import { Effect, FileSystem, Option, Path } from "effect";
import { Digest } from "effect/crypto";
import { readIfPresent } from "#files.ts";
import packageInfo from "#package.json" with { type: "json" };

const LOCKFILES = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock"];

const digestOf = Effect.fn("Build.digestOf")(function* (text: string) {
	const digest = yield* Digest.Digest;
	return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(text));
});

// The nearest lockfile stands for every installed package.
export const lockfileOf = Effect.fn("Build.lockfileOf")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (let directory = root; ; directory = path.dirname(directory)) {
		for (const name of LOCKFILES) {
			if (yield* fs.exists(path.join(directory, name))) {
				return [path.join(directory, name)];
			}
		}
		if (path.dirname(directory) === directory) {
			return [];
		}
	}
});

// The generator's own code, so a changed generator rewrites every file even before its version changes.
export const generatorFingerprint = Effect.fn("Build.generatorFingerprint")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const directory = yield* path.fromFileUrl(new URL(".", import.meta.url));
	const files = (yield* fs.readDirectory(directory, { recursive: true })).sort();
	const texts = yield* Effect.forEach(files, (file) =>
		Effect.gen(function* () {
			const full = path.join(directory, file);
			const info = yield* fs.stat(full);
			return info.type === "File" ? `${file}\u0000${yield* fs.readFileString(full)}` : "";
		}),
	);
	return yield* digestOf([`@shivaedev/build ${packageInfo.version}`, `typescript ${typeScript.version}`, ...texts].join("\u0001"));
});

export const digestsOf = Effect.fn("Build.digestsOf")(function* (texts: Iterable<readonly [string, string]>) {
	return new Map(yield* Effect.forEach([...texts], ([file, text]) => Effect.map(digestOf(text), (digest) => [file, digest] as const)));
});

export const textsOf = Effect.fn("Build.textsOf")(function* (files: readonly string[]) {
	const texts = yield* Effect.forEach(
		files,
		(file) =>
			Effect.map(
				readIfPresent(file),
				Option.map((text) => [file, text] as const),
			),
		{
			concurrency: 16,
		},
	);
	return new Map(texts.flatMap(Option.toArray));
});
