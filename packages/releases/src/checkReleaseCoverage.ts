import { Effect } from "effect";
import { ReleaseError } from "#error.ts";
import type { ReleasePlan, Source } from "#model.ts";
import { parseChangeset } from "#parser.ts";

// A changeset that main gained after the release was made waits for the next one, unless the release already publishes its change.
export const checkReleaseCoverage = Effect.fn("Releases.checkReleaseCoverage")(function* (plan: ReleasePlan, pending: readonly Source[]) {
	const released = new Set(plan.releases.map(({ name }) => name));
	const shipped = yield* Effect.filter(pending, (source) =>
		Effect.map(Effect.fromResult(parseChangeset(source)), ({ packages }) => Object.keys(packages).some((name) => released.has(name))),
	);
	if (shipped.length > 0) {
		return yield* new ReleaseError({
			message: `Release ships packages named by changesets it leaves pending: ${shipped.map(({ name }) => name).join(", ")}.\nMake the release again before merging or publishing.`,
		});
	}
});
