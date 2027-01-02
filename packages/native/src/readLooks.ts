import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { readPng, TRANSPARENT } from "#readPng.ts";
import { SyncFailed } from "#SyncFailed.ts";

// A phone draws them at most 64 points wide and has three or four pixels to a point.
const SMALLEST = 192;
const LARGEST = 1024;

export type Looks = Readonly<Record<string, { readonly icon: Uint8Array; readonly pictures: Readonly<Record<string, Uint8Array>> }>>;

const readSquare = Effect.fn("Native.readSquare")(function* (root: string, file: string) {
	const read = yield* readPng(root, file);
	if (read.width !== read.height || read.width < SMALLEST || read.width > LARGEST) {
		return yield* new SyncFailed({
			message: `${file} is ${read.width}x${read.height} pixels and has to be a square of ${SMALLEST} to ${LARGEST}`,
		});
	}
	return read;
});

// The looks that the push part declares, by their names.
export const readLooks = Effect.fn("Native.readLooks")(function* (root: string, { parts }: NativeApp) {
	const looks: Record<string, Looks[string]> = {};
	for (const [name, look] of Object.entries(parts?.push?.looks ?? {})) {
		const icon = yield* readSquare(root, look.icon);
		if (!TRANSPARENT.includes(icon.colorType)) {
			return yield* new SyncFailed({
				message: `${look.icon} has no alpha channel, and Android draws only the shape of an icon, which would be a filled square`,
			});
		}
		const pictures: Record<string, Uint8Array> = {};
		for (const [picture, file] of Object.entries(look.pictures)) {
			pictures[picture] = (yield* readSquare(root, file)).content;
		}
		looks[name] = { icon: icon.content, pictures };
	}
	return looks;
});
