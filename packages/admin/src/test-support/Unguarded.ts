import { Effect, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";

const Read = query("read", {
	readPolicy: () => Effect.succeed(true),
	reads: () => [],
	*run() {
		return yield* Effect.succeed("everybody's salary");
	},
});

export const Unguarded = defineModule({
	name: "admin.unguarded",
	operations: [Read],
	wire: { read: { rejections: {}, success: Schema.String } },
});
