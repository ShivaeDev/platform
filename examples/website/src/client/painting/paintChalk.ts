import { Effect, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import { HtmlSubscription } from "effect/ui/html";
import { createChalkPainter } from "#client/painting/createChalkPainter.ts";
import type { Mark } from "#client/painting/marks.ts";

const Marks = Schema.declare((value): value is readonly Mark[] => Array.isArray(value));

// Keeps a canvas element painted with the lines and wiper paths that the view gives it, for as long as the element is on the page.
export const paintChalk = Mount.make("PaintChalk", { args: { marks: Marks } }, (canvas: HTMLCanvasElement, _args, argsChanges) =>
	Effect.scoped(
		Effect.gen(function* () {
			const frames = yield* HtmlSubscription.AnimationFrames;
			const painter = yield* Effect.acquireRelease(
				Effect.sync(() => createChalkPainter(canvas, frames)),
				({ stop }) => Effect.sync(stop),
			);
			yield* Stream.runForEach(argsChanges, ({ marks }) => Effect.sync(() => painter.setMarks(marks)));
			return Component.noop;
		}),
	),
);
