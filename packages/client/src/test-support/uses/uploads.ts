import { Effect } from "effect";
import { host } from "#test/uses/host/host.ts";

const received = host.command("photos.upload", {}, () => null);

// In place of `sendPhoto` of @shivaedev/photos.
export function uploads(file: File) {
	return Effect.as(received.run({}), file.name);
}
