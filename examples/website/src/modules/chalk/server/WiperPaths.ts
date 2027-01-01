import { Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { answerStamp } from "#modules/chalk/server/answerStamp.ts";
import { publicWiperPaths } from "#modules/chalk/server/publicWiperPaths.ts";
import { WiperPathRepository } from "#modules/chalk/server/repositories.ts";

// Where visitors moved the wiper, a wet finger or water drops over the chalk. Each browser works out for itself which chalk lies under a path.
// It asks for the paths in blocks, which are paths with consecutive ids.
export const WiperPaths = query("wiperPaths", {
	payload: { blocks: Schema.Array(Schema.Int) },
	readPolicy: () => Effect.succeed(true),
	*run({ blocks }) {
		const rows = yield* (yield* WiperPathRepository).findMany({ orderBy: { direction: "desc", field: "id" }, where: { block: { in: blocks } } });
		return { wiperPaths: yield* publicWiperPaths(rows), ...(yield* answerStamp) };
	},
});
