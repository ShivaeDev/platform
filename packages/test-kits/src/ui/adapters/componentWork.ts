import { Effect, Layer, Scheduler, Stream, SubscriptionRef } from "effect";
import { MessageLog } from "effect/ui";
import { HtmlScheduler } from "effect/ui/html";

// A delay of the kit, such as the one before a tooltip opens. Nobody who looks at the page waits for it.
const DELAY = /\bWaitBefore/u;

function run({ index, seq }: MessageLog.Issued) {
	return `command ${seq} ${index}`;
}

function layer(instance: number) {
	return `layer ${instance}`;
}

// What the components of a page are busy with: the commands that run and the Layers that build. A page is still busy right after a change,
// because its subscriptions start a moment later than the log says. Its scheduler runs `rests` once none of its fibers can go on.
export const componentWork = Effect.gen(function* () {
	const running = new Set<string>();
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
		} while (seen !== entries);
		resting = true;
		yield* SubscriptionRef.set(changes, entries);
	});
	function follow(entry: MessageLog.Entry) {
		switch (entry._tag) {
			case "CommandStarted":
				return DELAY.test(entry.name) || running.add(run(entry.issued));
			case "CommandEnded":
			case "CommandInterrupted":
				return running.delete(run(entry.issued));
			case "Failed":
				return entry.issued && running.delete(run(entry.issued));
			case "LayerPending":
				return running.add(layer(entry.instance));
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
	return {
		act: async (action: () => Promise<void>) => {
			await action();
			await Effect.runPromise(nothingLeft);
		},
		busyOr: (isElseBusy: () => boolean) => {
			function now() {
				return { pending: !resting || running.size > 0 || isElseBusy() };
			}
			return Object.assign(Stream.map(SubscriptionRef.changes(changes), now), { current: Effect.sync(now) });
		},
		services: Layer.merge(log, Layer.succeed(Scheduler.Scheduler, scheduler)),
	};
});
