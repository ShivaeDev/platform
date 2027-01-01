import { Effect, Option } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { readKeys } from "@shivaedev/changes/keys.ts";
import type { initialize } from "#live-server/initialize.ts";
import { CurrentViewer } from "#readPolicy.ts";

// Every open query of a page is a stream of its own under the page's one name, so the page has gone when its last stream has.
export function enter({ openPages, openPagesKey }: Effect.Success<typeof initialize>) {
	return Effect.fn("LiveServer.enter")(function* (page: string) {
		const reactivity = yield* Reactivity.Reactivity;
		const personId = Option.getOrUndefined(yield* CurrentViewer)?.id;
		const changed = Effect.sync(() => reactivity.invalidateUnsafe(readKeys([openPagesKey])));
		yield* Effect.acquireRelease(
			Effect.suspend(() => {
				const before = openPages.get(page);
				if (before?.personId !== personId) {
					// whoIsHere lists people in the order in which they came, so a visitor who signs in goes to its end.
					openPages.delete(page);
				}
				openPages.set(page, { personId, streams: (before?.streams ?? 0) + 1 });
				return before === undefined || before.personId !== personId ? changed : Effect.void;
			}),
			() =>
				Effect.suspend(() => {
					const { personId: person, streams } = openPages.get(page) ?? { personId, streams: 1 };
					if (streams > 1) {
						openPages.set(page, { personId: person, streams: streams - 1 });
						return Effect.void;
					}
					openPages.delete(page);
					return changed;
				}),
		);
	});
}
