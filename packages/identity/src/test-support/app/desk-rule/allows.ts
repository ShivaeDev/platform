import { Effect, Option } from "effect";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { UserDirectory } from "#server/UserDirectory.ts";

// An editor may read every desk, and everyone else only their own.
export const allows = Effect.fn("DeskRule.allows")(function* () {
	const actor = yield* CurrentViewer;
	if (Option.isNone(actor)) {
		return false;
	}
	const directory = yield* UserDirectory;
	const role = yield* directory.role(actor.value.id).pipe(Effect.catchTag("NotFound", () => Effect.succeed("nobody")));
	return role === "editor";
});
