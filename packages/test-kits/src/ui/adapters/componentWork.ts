import { Effect, Layer, Queue, Scheduler, Stream, SubscriptionRef } from "effect";
import { MessageLog } from "effect/ui";
import { HtmlScheduler } from "effect/ui/html";
import { onPagesLoaded } from "@shivaedev/client/ui/loadCode.ts";
import { painted } from "#ui/adapters/painted.ts";

// A delay of the kit, such as the one before a tooltip opens. Nobody who looks at the page waits for it.
const DELAY = /\bWaitBefore/u;
const AWAITS_ANSWER = "SendCommand";
const NONE_HELD = { changes: Stream.empty, held: Effect.succeed(0) };

const pagesLoaded = Stream.callback<void>((queue) =>
	Effect.acquireRelease(
		Effect.sync(() => onPagesLoaded(() => Queue.offerUnsafe(queue, undefined))),
		(stop) => Effect.sync(stop),
	),
);

interface Answers {
	readonly changes: Stream.Stream<unknown>;
	readonly held: Effect.Effect<number>;
}

function run({ index, seq }: MessageLog.Issued) {
	return `command ${seq} ${index}`;
}

function layer(instance: number) {
	return `layer ${instance}`;
}

// What the components of a page are busy with: the commands that run and the Layers that build, except a send whose answer a story holds back.
// A page is still busy right after a change, because its subscriptions start a moment later than the log says. Its scheduler runs `rests`
// once none of its fibers can go on, and a dialog that closes or a focus that moves needs some frames more.
export const componentWork = Effect.gen(function* () {
	const running = new Map<string, string>();
	const changes = yield* SubscriptionRef.make(0);
	const scheduler = HtmlScheduler.make();
	const fork = Effect.runForkWith(yield* Effect.context());
	let entries = 0;
	let resting = true;
	const nothingLeft = Effect.provideService(Effect.yieldNowWith(1), Scheduler.Scheduler, scheduler);
	const rests = Effect.gen(function* () {
		let seen: number;
		do {
			seen = entries;
			yield* Effect.yieldNowWith(1);
			yield* painted;
			yield* Effect.yieldNowWith(1);
		} while (seen !== entries);
		resting = true;
		yield* SubscriptionRef.set(changes, entries);
	});
	function follow(entry: MessageLog.Entry) {
		switch (entry._tag) {
			case "CommandStarted":
				return DELAY.test(entry.name) || running.set(run(entry.issued), entry.name);
			case "CommandEnded":
			case "CommandInterrupted":
				return running.delete(run(entry.issued));
			case "Failed":
				return entry.issued && running.delete(run(entry.issued));
			case "LayerPending":
				return running.set(layer(entry.instance), "a Layer");
			case "LayerFailed":
			case "LayerReady":
			case "Unmounted":
				return running.delete(layer(entry.instance));
			default:
				return undefined;
		}
	}
	function record(entry: MessageLog.Entry) {
		entries += 1;
		follow(entry);
		if (resting) {
			resting = false;
			fork(Effect.provideService(rests, Scheduler.Scheduler, scheduler));
		}
	}
	const log = Layer.effect(
		MessageLog.MessageLog,
		Effect.map(MessageLog.MessageLog, (outer) =>
			outer.enabled ? MessageLog.fanoutAll([outer, { enabled: true, record }]) : { enabled: true, record },
		),
	);
	function actWith(act: (action: () => Promise<void>) => PromiseLike<void>) {
		return async (action: () => Promise<void>) => {
			await act(action);
			await Effect.runPromise(nothingLeft);
		};
	}
	return {
		act: actWith((action) => action()),
		actWith,
		busyOr: (isElseBusy: () => boolean, answers: Answers = NONE_HELD) => {
			const now = Effect.map(answers.held, (held) => {
				const sends = [...running.values()].filter((name) => name === AWAITS_ANSWER).length;
				return { pending: !resting || running.size > sends || sends > held || isElseBusy() };
			});
			return Object.assign(
				Stream.mapEffect(Stream.mergeAll([SubscriptionRef.changes(changes), answers.changes, pagesLoaded], { concurrency: "unbounded" }), () => now),
				{ current: now },
			);
		},
		services: Layer.merge(log, Layer.succeed(Scheduler.Scheduler, scheduler)),
	};
});
