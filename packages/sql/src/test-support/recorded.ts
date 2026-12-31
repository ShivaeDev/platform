import { Context, Effect, Layer } from "effect";
import { MinimumLogLevel } from "effect/References";
import { Statement } from "effect/sql";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { ChangeObserver } from "#transact.ts";

export type Compiled = readonly [string, readonly unknown[]];

// What the database's clients did in this story: the keys they announced, the statements they sent and the lines they logged.
export class Recorded extends Context.Service<
	Recorded,
	{ readonly announced: unknown[]; readonly logs: LogRecorder["logs"]; readonly statements: Statement.Statement<unknown>[] }
>()("@shivaedev/sql/test/Recorded") {}

export const recorded = Layer.unwrap(
	Effect.map(logRecorder, ({ layer, logs }) => {
		const announced: unknown[] = [];
		const statements: Statement.Statement<unknown>[] = [];
		return Layer.mergeAll(
			layer,
			Layer.succeed(MinimumLogLevel, "Debug"),
			Layer.succeed(Recorded, { announced, logs, statements }),
			Layer.succeed(ChangeObserver, (published) => Effect.sync(() => announced.push(...published))),
			Layer.succeed(Statement.CurrentTransformer, (statement) =>
				Effect.sync(() => {
					statements.push(statement);
					return statement;
				}),
			),
		);
	}),
);
