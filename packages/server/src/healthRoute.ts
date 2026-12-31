import { Effect, Fiber, Option } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { SqlClient } from "effect/sql";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

export const healthRoute = HttpRouter.use((router) =>
	Effect.gen(function* () {
		const database = yield* Effect.serviceOption(SqlClient.SqlClient);
		const scope = yield* Effect.scope;
		const answers = Effect.gen(function* () {
			if (Option.isNone(database)) {
				return false;
			}
			const query = yield* database.value`select 1`.pipe(Effect.forkIn(scope));
			return yield* Fiber.join(query).pipe(
				Effect.timeout("2 seconds"),
				// Driver cancellation may need network I/O; keep cleanup in the host scope without delaying the response.
				Effect.ensuring(Fiber.interrupt(query).pipe(Effect.forkIn(scope), Effect.asVoid)),
				Effect.isSuccess,
			);
		});
		yield* router.add(
			"GET",
			"/health",
			Effect.map(answers, (well) =>
				HttpServerResponse.setHeader(
					well ? HttpServerResponse.empty({ status: 200 }) : problemResponse(new ServiceUnavailable({ message: "The database did not answer" })),
					"cache-control",
					"no-store",
				),
			),
		);
	}),
);
