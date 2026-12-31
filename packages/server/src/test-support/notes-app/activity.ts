import { Effect, Metric, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import type { AppModule } from "#AppModule.ts";
import { sqlStatements } from "#sqlStatements.ts";

function readPolicy() {
	return Effect.succeed(true);
}

const People = query("people", {
	readPolicy,
	*run() {
		const pages = yield* (yield* LiveServer).whoIsHere();
		return pages
			.map(({ personId = "a visitor" }) => personId)
			.toSorted((left, right) => left.localeCompare(right))
			.join(", ");
	},
});

const Statements = query("statements", {
	readPolicy,
	reads: () => [],
	*run() {
		return String((yield* Metric.value(sqlStatements)).count);
	},
});

export const Activity = defineModule({
	middleware: MaybeAuthenticated,
	name: "activity",
	operations: [People, Statements],
	wire: { people: { rejections: {}, success: Schema.String }, statements: { rejections: {}, success: Schema.String } },
});

export const activityModule = { module: Activity } satisfies AppModule;
