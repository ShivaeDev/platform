import { Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { serverNow } from "#modules/chalk/server/now.ts";
import { RubRows } from "#modules/chalk/server/repositories.ts";
import { rubbed } from "#modules/chalk/server/rubbed.ts";

// Where the wiper went, for some blocks of rubs.
export const Rubs = query("rubs", {
	payload: { blocks: Schema.Array(Schema.Int) },
	readPolicy: () => Effect.succeed(true),
	*run({ blocks }) {
		const rows = yield* (yield* RubRows).findMany({ orderBy: { direction: "desc", field: "id" }, where: { block: { in: blocks } } });
		return { rubs: yield* rubbed(rows), ...(yield* serverNow) };
	},
});
