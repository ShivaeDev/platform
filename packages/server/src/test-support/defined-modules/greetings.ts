import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import type { AppModule } from "#AppModule.ts";

const Greet = command("greet", {
	invalidates: () => [],
	payload: { name: Schema.String },
	*run({ name }) {
		return yield* Effect.succeed(`Hello, ${name}`);
	},
});

// PostgreSQL reports a serialization failure under concurrent writes; raising its code reaches the host as the retryable SqlError a real conflict gives.
const Wave = command("wave", {
	invalidates: () => [],
	payload: {},
	*run() {
		const sql = yield* SqlClient.SqlClient;
		yield* sql`DO $$ BEGIN RAISE EXCEPTION USING ERRCODE = '40001'; END $$`;
		return "waved";
	},
});

export const Greetings = defineModule({
	middleware: MaybeAuthenticated,
	name: "greetings",
	operations: [Greet, Wave],
	wire: { greet: { rejections: {}, success: Schema.String }, wave: { rejections: {}, success: Schema.String } },
});

// Needs no table and gives no name, so the host must take the name from the module and serve it without a loader.
export const greetingsModule = { module: Greetings } satisfies AppModule;
