import { Effect } from "effect";
import type { AppPart } from "#ui/AppPart.ts";
import type { AppClient } from "#ui/connect.ts";

export type MakePart = (client: AppClient) => AppPart | undefined;

const brought = new Set<MakePart>();

// Adds a part for as long as the scope is open, for a package that starts before the app does, as the phone's push part. The app names none
// of them, so it can forget none.
export function bringPart(make: MakePart) {
	return Effect.acquireRelease(
		Effect.sync(() => brought.add(make)),
		() => Effect.sync(() => brought.delete(make)),
	);
}

export function partsOfDevice(client: AppClient) {
	return [...brought].flatMap((make) => make(client) ?? []);
}
