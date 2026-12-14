import { Effect } from "effect";
import { gitOutput } from "#server/release/gitOutput.ts";
import { refuse } from "#server/release/Refused.ts";

const LISTED = 10;

// The commit a release is built from. A change that is in no commit would be in the store and nowhere else.
export const cleanCheckout = Effect.fn("Native.cleanCheckout")(function* (root: string) {
	const commit = (yield* gitOutput(root, ["rev-parse", "--short", "HEAD"])).trim();
	const changed = (yield* gitOutput(root, ["status", "--porcelain"])).split("\n").filter((line) => line !== "");
	if (changed.length === 0) {
		return commit;
	}
	const listed = changed.slice(0, LISTED).map((line) => line.slice(3));
	const others = changed.length > LISTED ? ` and ${changed.length - LISTED} more` : "";
	return yield* refuse(`Commit or undo every change, so that the release can be built again from its commit: ${listed.join(", ")}${others}`);
});
