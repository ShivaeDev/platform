import { Effect, Layer } from "effect";
import { FileNotFound } from "@shivaedev/files/FileNotFound.ts";
import { Files } from "@shivaedev/files/server/Files.ts";

// Everything that is built from one call shares its files, such as an app that a story starts twice.
export function memoryFiles() {
	const stored = new Map<string, Uint8Array>();
	return Layer.succeed(Files, {
		get: (name) =>
			Effect.suspend(() => {
				const bytes = stored.get(name);
				return bytes === undefined ? Effect.fail(new FileNotFound({ name })) : Effect.succeed(bytes.slice());
			}),
		put: (name, bytes) =>
			Effect.sync(() => {
				stored.set(name, bytes.slice());
			}),
	});
}
