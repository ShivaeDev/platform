import { Effect, Layer } from "effect";
import { ChangeObserver } from "#transact.ts";

export function announcedKeys() {
	const keys: unknown[] = [];
	const layer = Layer.succeed(ChangeObserver, (published) =>
		Effect.sync(() => {
			keys.push(...published);
		}),
	);
	return { keys, layer };
}
