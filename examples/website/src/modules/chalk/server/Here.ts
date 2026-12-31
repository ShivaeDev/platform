import { Effect, Metric } from "effect";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { sqlStatements } from "@shivaedev/server/sqlStatements.ts";
import { notes } from "#modules/chalk/model.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";

export const Here = query("here", {
	readPolicy: () => Effect.succeed(true),
	reads: () => [notes.list],
	*run() {
		const pages = yield* (yield* LiveServer).whoIsHere();
		const people = [...new Set(pages.flatMap(({ personId }) => personId ?? []))].slice(0, 40);
		const creatures = yield* (yield* Creatures).findMany({ select: ["colour", "hat", "id", "name"], where: { userId: { in: people } } });
		const { count } = yield* Metric.value(sqlStatements);
		return { creatures, statements: count, windows: pages.length };
	},
});
