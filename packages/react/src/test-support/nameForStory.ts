import { Effect } from "effect";
import { type NamedHost, nameHost } from "@shivaedev/contract/namedHost.ts";

export function nameForStory(host: NamedHost) {
	return Effect.acquireRelease(
		Effect.sync(() => nameHost(host)),
		(release) => Effect.sync(release),
	);
}
