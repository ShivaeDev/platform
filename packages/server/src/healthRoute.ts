import { Effect, Fiber, Option } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { SqlClient } from "effect/sql";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

export const healthRoute = HttpRouter.use((router) =>
	Effect.gen(function* () {
		const database = yield* Effect.serviceOption(SqlClient.SqlClient);
		const scope = yield* Effect.scope;
		const probe = Effect.gen(function* () {
			if (Option.isNone(database)) {
				return HttpStatus.fromLiteral("ServiceUnavailable");
			}
			const query = yield* database.value`select 1`.pipe(Effect.forkIn(scope));
			return yield* Fiber.join(query).pipe(
				Effect.timeout("2 seconds"),
				// Driver cancellation may need network I/O; keep cleanup in the host scope without delaying the response.
				Effect.ensuring(Fiber.interrupt(query).pipe(Effect.forkIn(scope), Effect.asVoid)),
				Effect.match({ onFailure: () => HttpStatus.fromLiteral("ServiceUnavailable"), onSuccess: () => HttpStatus.fromLiteral("OK") }),
			);
		});
		yield* router.add(
			"GET",
			"/health",
			Effect.map(probe, (status) =>
				status === HttpStatus.fromLiteral("OK")
					? HttpServerResponse.empty({ headers: { "cache-control": "no-store" }, status })
					: HttpServerResponse.setHeader(
							ProblemDetails.toResponse(problemDetails(new ServiceUnavailable({ message: "The database did not answer" }))),
							"cache-control",
							"no-store",
						),
			),
		);
	}),
);
