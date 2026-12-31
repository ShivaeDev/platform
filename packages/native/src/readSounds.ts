import { Effect, Option, Path } from "effect";
import { readIfPresent } from "#files.ts";
import type { NativeApp } from "#NativeApp.ts";
import { SyncFailed } from "#SyncFailed.ts";

const PCM = 1;
const LONGEST_SECONDS = 30;

interface Wave {
	readonly format: number;
	readonly seconds: number;
}

function wave(content: Uint8Array): Wave | undefined {
	const view = new DataView(content.buffer, content.byteOffset, content.byteLength);
	const letters = new TextDecoder("latin1");
	function text(start: number) {
		return letters.decode(content.subarray(start, start + 4));
	}
	if (content.length < 12 || text(0) !== "RIFF" || text(8) !== "WAVE") {
		return undefined;
	}
	let format: { readonly bytesPerSecond: number; readonly code: number } | undefined;
	for (let start = 12; start + 8 <= content.length; ) {
		const name = text(start);
		const length = view.getUint32(start + 4, true);
		if (name === "fmt " && start + 24 <= content.length) {
			format = { bytesPerSecond: view.getUint32(start + 16, true), code: view.getUint16(start + 8, true) };
		}
		if (name === "data") {
			return format === undefined ? undefined : { format: format.code, seconds: length / format.bytesPerSecond };
		}
		// A chunk of an odd length has one more byte behind it.
		start += 8 + length + (length % 2);
	}
	return undefined;
}

const readSound = Effect.fn("Native.readSound")(function* (root: string, file: string) {
	const path = yield* Path.Path;
	const content = yield* readIfPresent(path.join(root, file));
	if (Option.isNone(content)) {
		return yield* new SyncFailed({ message: `${file} does not exist` });
	}
	const read = wave(content.value);
	if (read?.format !== PCM) {
		return yield* new SyncFailed({ message: `${file} is not a WAV file with 16-bit PCM, which is what both phones play` });
	}
	if (read.seconds >= LONGEST_SECONDS) {
		return yield* new SyncFailed({ message: `${file} lasts ${LONGEST_SECONDS} seconds or more, and an iPhone would play its own sound instead` });
	}
	return content.value;
});

// The sounds that the push part declares, by their names.
export const readSounds = Effect.fn("Native.readSounds")(function* (root: string, { parts }: NativeApp) {
	const sounds: Record<string, Uint8Array> = {};
	for (const [name, file] of Object.entries(parts?.push?.sounds ?? {})) {
		sounds[name] = yield* readSound(root, file);
	}
	return sounds;
});
