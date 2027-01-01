import { DateTime, Effect, Option } from "effect";
import { isAhead } from "@shivaedev/changes/isAhead.ts";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { UserDirectory } from "#server/UserDirectory.ts";

const EDITORS_LEAVE = DateTime.makeUnsafe("2026-12-01T00:00:00Z");

// Until December, an editor may read every desk, and everyone else only their own.
export const allows = Effect.fn("DeskRule.allows")(function* () {
	const actor = yield* CurrentViewer;
	if (Option.isNone(actor)) {
		return false;
	}
	const directory = yield* UserDirectory;
	const role = yield* directory.role(actor.value.id).pipe(Effect.catchTag("NotFound", () => Effect.succeed("nobody")));
	return role === "editor" && (yield* isAhead(EDITORS_LEAVE));
});
