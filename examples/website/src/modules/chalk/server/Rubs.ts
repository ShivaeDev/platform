import { Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { serverNow } from "#modules/chalk/server/now.ts";
import { RubRows } from "#modules/chalk/server/repositories.ts";
import { rubbed } from "#modules/chalk/server/rubbed.ts";

// Where the wiper went, for one block of rubs.
export const Rubs = query("rubs", {
	payload: { block: Schema.Int },
	readPolicy: () => Effect.succeed(true),
	*run({ block }) {
		const rows = yield* (yield* RubRows).findMany({ orderBy: { direction: "desc", field: "id" }, where: { block } });
		return { rubs: yield* rubbed(rows), ...(yield* serverNow) };
	},
});
