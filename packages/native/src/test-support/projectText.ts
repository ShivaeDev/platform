import { Effect, FileSystem, Path } from "effect";

export function attributes(text: string, pattern: RegExp): readonly string[] {
	return [...text.matchAll(pattern)].map(({ groups: { value = "" } = {} }) => value);
}

export const textOf = Effect.fn("NativeStory.textOf")(function* (root: string, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return (yield* fs.exists(path.join(root, file))) ? yield* fs.readFileString(path.join(root, file)) : undefined;
});

type PlistEntry = boolean | string | readonly string[];

// The entries of a property list whose value is true, false, a text or a list of texts, as the projects and their signatures hold them.
export function plistEntries(text: string): Readonly<Record<string, PlistEntry>> {
	const entries = text.matchAll(
		/<key>(?<key>[^<]+)<\/key>\s*(?:<(?<flag>true|false)\/>|<string>(?<text>[^<]*)<\/string>|<array\/>|<array>(?<items>(?:\s*<string>[^<]*<\/string>)*)\s*<\/array>)/gu,
	);
	return Object.fromEntries(
		[...entries].map(({ groups }) => {
			const flag: string | undefined = groups?.flag;
			const value: string | undefined = groups?.text;
			const items = attributes(groups?.items ?? "", /<string>(?<value>[^<]*)<\/string>/gu);
			return [groups?.key ?? "", flag === undefined ? (value ?? items) : flag === "true"];
		}),
	);
}
