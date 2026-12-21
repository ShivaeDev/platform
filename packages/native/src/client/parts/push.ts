import { Clock, Deferred, Effect, Equal, Queue } from "effect";
import type { PushRegistration } from "@shivaedev/push/wire.ts";
import type { PhonePart, PhoneShell } from "#client/PhonePart.ts";
import { PushFailed } from "#client/PushFailed.ts";
import { phonePush, type TokenNews } from "#client/parts/adapters/phonePush.ts";
import type { KeptPush } from "#client/parts/PushPlugins.ts";
import { signal } from "#client/parts/signal.ts";
import { offerPush, type PushPermission } from "#client/pushPermission.ts";

const TOKEN_LIMIT = "20 seconds";

const watchPush = Effect.fn("Native.watchPush")(function* ({ onResume }: PhoneShell) {
	const clock = yield* Clock.Clock;
	const phone = yield* phonePush;
	const news = yield* phone.news;
	const resumed = yield* signal;
	// The key stands here only while the person allows notifications, so a token that comes without it changes nothing.
	let kept: KeptPush | undefined;
	let shown: PushPermission = { status: "unavailable" };
	let waiting: Deferred.Deferred<PushRegistration, PushFailed> | undefined;

	const ask = Effect.gen(function* () {
		if (!(yield* phone.ask)) {
			kept = undefined;
			change({ status: "denied" });
			return "denied" as const;
		}
		kept = yield* phone.makeKey;
		const told = yield* Deferred.make<PushRegistration, PushFailed>();
		waiting = told;
		yield* phone.register;
		return yield* Deferred.await(told).pipe(
			Effect.timeoutOrElse({
				duration: TOKEN_LIMIT,
				orElse: () => Effect.fail(new PushFailed({ message: "The phone got no address for notifications, which needs a connection" })),
			}),
		);
	}).pipe(Effect.provideService(Clock.Clock, clock));
	const show = yield* offerPush(ask);

	function change(next: PushPermission) {
		if (!Equal.equals(next, shown)) {
			shown = next;
			show(next);
		}
	}
	const hear = Effect.fnUntraced(
		function* (heard: TokenNews) {
			if ("failed" in heard) {
				return yield* heard.failed;
			}
			if (kept !== undefined) {
				const registration = yield* phone.registration(kept, heard.token);
				change({ registration, status: "on" });
				if (waiting !== undefined) {
					yield* Deferred.succeed(waiting, registration);
				}
			}
		},
		Effect.catchTag("PushFailed", (failed) =>
			Effect.andThen(Effect.logWarning(failed.message, failed.cause), waiting === undefined ? Effect.void : Deferred.fail(waiting, failed)),
		),
	);
	const check = Effect.gen(function* () {
		const permission = yield* phone.permission;
		const found = yield* phone.readKey;
		if (permission === "prompt") {
			kept = undefined;
			return change({ status: "off" });
		}
		if (permission !== "granted" || !found.allowed) {
			kept = undefined;
			return change({ status: "denied" });
		}
		// Older Androids allow every app to send, so only the key says that this app has asked.
		if (found.key === undefined) {
			return change({ status: "off" });
		}
		kept = found;
		return yield* phone.register;
	}).pipe(Effect.catchTag("PushFailed", ({ cause, message }) => Effect.logWarning(message, cause)));

	yield* Effect.acquireRelease(
		Effect.sync(() => onResume(resumed.give)),
		(stop) => Effect.sync(stop),
	);
	yield* Effect.all([Effect.forever(Effect.flatMap(Queue.take(news), hear)), Effect.forever(Effect.andThen(check, Queue.take(resumed.given)))], {
		concurrency: "unbounded",
	});
});

export const push: PhonePart<"push"> = { name: "push", start: (_app, shell) => watchPush(shell) };
