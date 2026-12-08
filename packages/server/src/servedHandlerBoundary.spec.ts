import { expect } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { handlerBoundary } from "#test/handlerBoundary.ts";

for (const method of ["Read", "ForkRead", "Follow", "ForkFollow"] as const) {
	for (const outcome of ["throws", "defect"] as const) {
		handlerBoundary.it(`${method} answers ${outcome} with the application's wording`, [], function* ({ call }) {
			const answer = yield* call(method, outcome);

			expect(answer).toMatchObject({ rejected: { _tag: "InternalServerError", message: "Notes unavailable" } });
		});
	}

	handlerBoundary.it(
		`${method} answers an undeclared retryable failure, a lost database connection, with ServiceUnavailable in the application's wording`,
		[],
		function* ({ call }) {
			const answer = yield* call(method, "lost connection");

			expect(answer).toStrictEqual({ rejected: new ServiceUnavailable({ message: "Notes are offline" }) });
		},
	);
	handlerBoundary.it(`${method} keeps its successful response`, [], function* ({ call }) {
		const answer = yield* call(method, "success");

		expect(answer).toStrictEqual({ received: ["a note"] });
	});
	handlerBoundary.it(`${method} keeps a declared rejection`, [], function* ({ call }) {
		const answer = yield* call(method, "declared");

		expect(answer).toMatchObject({ rejected: { _tag: "Conflict", field: "title", message: "Title is taken" } });
	});
}
