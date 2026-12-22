import { Data, Effect } from "effect";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";

export class PublishedKeysMismatch extends Data.TaggedError("PublishedKeysMismatch")<{
	readonly expected: readonly unknown[];
	readonly actual: readonly unknown[];
}> {
	override get message() {
		return `Expected published keys ${JSON.stringify(this.expected)}; actual published keys ${JSON.stringify(this.actual)}`;
	}
}

export function expectPublished(keys: readonly unknown[]): <A, E, R>(body: Effect.Effect<A, E, R>) => Effect.Effect<A, E | PublishedKeysMismatch, R>;
export function expectPublished<A>(
	keys: (result: A) => readonly unknown[],
): <E, R>(body: Effect.Effect<A, E, R>) => Effect.Effect<A, E | PublishedKeysMismatch, R>;
export function expectPublished<A>(keys: readonly unknown[] | ((result: A) => readonly unknown[])) {
	return Effect.fn("Changes.expectPublished")(function* <E, R>(body: Effect.Effect<A, E, R>) {
		const observer = yield* ChangeObserver;
		const actual = new Set<unknown>();
		const result = yield* body.pipe(
			Effect.provideService(ChangeObserver, (event) => {
				if (event._tag === "Published") {
					for (const key of event.changes) {
						actual.add(key);
					}
				}
				return observer(event);
			}),
		);
		const expected = new Set(typeof keys === "function" ? keys(result) : keys);
		if (actual.size !== expected.size || !expected.isSubsetOf(actual)) {
			return yield* Effect.fail(new PublishedKeysMismatch({ actual: [...actual], expected: [...expected] }));
		}
		return result;
	});
}
