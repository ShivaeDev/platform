import { DateTime, Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { LONGEST_NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";
import { serverFigures } from "#modules/chalk/server/figures.ts";
import { WiperPathRepository } from "#modules/chalk/server/repositories.ts";
import { toPublicWiperPaths } from "#modules/chalk/server/toPublicWiperPaths.ts";
import { waitInCrowd } from "#modules/chalk/server/waitInCrowd.ts";

// Where visitors moved the wiper, a wet finger or water drops over the chalk. Each browser works out for itself which chalk lies under a path. It
// asks for the paths by the numbers of their blocks. A block is a group of paths with consecutive ids, so a new path changes only the answer for the
// newest block. Chalk is gone after a while, so an older path has nothing left to wipe. It stays out, because the browser would still draw its water
// drops on the empty page.
export const WiperPaths = query("wiperPaths", {
	payload: { blocks: Schema.Array(Schema.Int) },
	readPolicy: () => Effect.succeed(true),
	*run({ blocks }) {
		yield* waitInCrowd;
		const paths = yield* WiperPathRepository;
		const since = DateTime.subtract(yield* DateTime.now, { seconds: LONGEST_NOTE_LIFETIME_SECONDS });
		const rows = yield* paths.findMany({ orderBy: { direction: "desc", field: "id" }, where: { beganAt: { gte: since }, block: { in: blocks } } });
		return { wiperPaths: yield* toPublicWiperPaths(rows), ...(yield* serverFigures) };
	},
});
