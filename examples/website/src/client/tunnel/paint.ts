import { Clock, Effect, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import { HtmlSubscription } from "effect/ui/html";
import type { Crawler } from "#client/tunnel/crawlersFromNotes.ts";
import { createTunnelPainter } from "#client/tunnel/createPainter.ts";

const Crawlers = Schema.declare((value): value is readonly Crawler[] => Array.isArray(value));
const args = { crawlers: Crawlers, fastForwardPresses: Schema.Int, serverClockOffsetMs: Schema.Number };

// Keeps a canvas element painted with the tunnel and the pieces of chalk that crawl through it to the janitor, for as long as the element is on the
// page. Each time `fastForwardPresses` goes up, the painter plays the next 15 minutes in 9 seconds.
export const paintTunnel = Mount.make("PaintTunnel", { args }, (canvas: HTMLCanvasElement, _args, argsChanges) =>
	Effect.scoped(
		Effect.gen(function* () {
			const frames = yield* HtmlSubscription.AnimationFrames;
			const painter = yield* Effect.acquireRelease(
				Effect.sync(() => createTunnelPainter(canvas, frames)),
				({ stop }) => Effect.sync(stop),
			);
			yield* Stream.runForEach(argsChanges, ({ crawlers, fastForwardPresses, serverClockOffsetMs }) =>
				Effect.map(Clock.currentTimeMillis, (timeMs) =>
					painter.update({ fastForwardPresses, newestFirst: crawlers, serverTimeMs: timeMs + serverClockOffsetMs }),
				),
			);
			return Component.noop;
		}),
	),
);
