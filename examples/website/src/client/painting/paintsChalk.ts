import { Effect, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import { HtmlSubscription } from "effect/ui/html";
import type { Mark } from "#client/painting/marks.ts";
import { painter } from "#client/painting/painter.ts";

const Marks = Schema.declare((value): value is readonly Mark[] => Array.isArray(value));

export const paintsChalk = Mount.make("PaintsChalk", { args: { marks: Marks } }, (canvas: HTMLCanvasElement, _args, changes) =>
	Effect.scoped(
		Effect.gen(function* () {
			const frames = yield* HtmlSubscription.AnimationFrames;
			const paints = yield* Effect.acquireRelease(
				Effect.sync(() => painter(canvas, frames)),
				({ stops }) => Effect.sync(stops),
			);
			yield* Stream.runForEach(changes, ({ marks }) => Effect.sync(() => paints.shows(marks)));
			return Component.noop;
		}),
	),
);
