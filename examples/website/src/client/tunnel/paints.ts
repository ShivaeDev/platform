import { Clock, Effect, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import { HtmlSubscription } from "effect/ui/html";
import { burrow } from "#client/tunnel/burrow.ts";
import type { Crawler } from "#client/tunnel/crawlersOf.ts";

const Crawlers = Schema.declare((value): value is readonly Crawler[] => Array.isArray(value));
const args = { ahead: Schema.Number, crawlers: Crawlers, rushes: Schema.Int };

export const paints = Mount.make("PaintsTunnel", { args }, (canvas: HTMLCanvasElement, _args, changes) =>
	Effect.scoped(
		Effect.gen(function* () {
			const frames = yield* HtmlSubscription.AnimationFrames;
			const tunnel = yield* Effect.acquireRelease(
				Effect.sync(() => burrow(canvas, frames)),
				({ stops }) => Effect.sync(stops),
			);
			yield* Stream.runForEach(changes, ({ ahead, crawlers, rushes }) =>
				Effect.map(Clock.currentTimeMillis, (now) => tunnel.shows(crawlers, now + ahead, rushes)),
			);
			return Component.noop;
		}),
	),
);
