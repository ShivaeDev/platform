import { Effect } from "effect";
import { asPath, retainedPath } from "#paths.ts";
import { FieldFailure, type Holder } from "#shape.ts";
import type { statusOf } from "#statusOf.ts";

export function trackRejections(values: Holder, status: ReturnType<typeof statusOf>) {
	let previous = values.value;
	values.subscribe((next) => {
		status.rebase(previous, next);
		previous = next;
	});
	return (submitted: unknown) =>
		(cause: unknown): Effect.Effect<void> =>
			Effect.sync(() => {
				if (cause instanceof FieldFailure) {
					const path = retainedPath(cause.segments ?? asPath(cause.path), submitted, values.value);
					if (path !== undefined) {
						status.note(path, cause.message);
					}
				}
			});
}
