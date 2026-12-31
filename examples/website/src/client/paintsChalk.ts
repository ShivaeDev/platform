import { Effect, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import { painter } from "#client/adapters/painter.ts";
import type { Mark } from "#client/marks.ts";

const Marks = Schema.declare((value): value is readonly Mark[] => Array.isArray(value));

export const paintsChalk = Mount.make("PaintsChalk", { args: { marks: Marks } }, (canvas: HTMLCanvasElement, _args, changes) =>
	Effect.scoped(
		Effect.gen(function* () {
			const paints = yield* Effect.acquireRelease(
				Effect.sync(() => painter(canvas)),
				({ stops }) => Effect.sync(stops),
			);
			yield* Stream.runForEach(changes, ({ marks }) => Effect.sync(() => paints.shows(marks)));
			return Component.noop;
		}),
	),
);
