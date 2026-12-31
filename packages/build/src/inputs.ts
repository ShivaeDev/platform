import { Effect, FileSystem, Option, Path } from "effect";
import { Digest } from "effect/crypto";
import typeScript from "typescript/package.json" with { type: "json" };
import { readIfPresent } from "#files.ts";
import { foldersFrom } from "#foldersFrom.ts";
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
	const candidates = (yield* foldersFrom(root)).flatMap((folder) => LOCKFILES.map((name) => path.join(folder, name)));
	return Option.toArray(yield* Effect.findFirst(candidates, (file) => fs.exists(file)));
});

// The generator's own code, so a changed generator rewrites every file even before its version changes.
export const generatorFingerprint = Effect.fn("Build.generatorFingerprint")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const directory = yield* path.fromFileUrl(new URL(".", import.meta.url));
	const files = yield* fs.glob("**/*.{js,ts}", { root: directory });
	const texts = yield* Effect.forEach(files, (file) => Effect.map(fs.readFileString(path.join(directory, file)), (text) => `${file}\u0000${text}`));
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
		{ concurrency: 16 },
	);
	return new Map(texts.flatMap(Option.toArray));
});
