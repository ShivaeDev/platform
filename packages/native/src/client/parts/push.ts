import { Deferred, Effect, Equal, Queue } from "effect";
import type { PushRegistration } from "@shivaedev/push/wire.ts";
import { NativeFailed } from "#client/NativeFailed.ts";
import type { PhonePart, PhoneShell } from "#client/PhonePart.ts";
import { phonePush, type TokenNews } from "#client/parts/adapters/phonePush.ts";
import { failureReports } from "#client/parts/failureReports.ts";
import type { KeptPush } from "#client/parts/PushPlugins.ts";
import { resumes } from "#client/parts/resumes.ts";
import { offerPhoneSettings } from "#client/phoneSettings.ts";
import { offerPush, type PushPermission } from "#client/pushPermission.ts";

const TOKEN_LIMIT = "20 seconds";

const watchPush = Effect.fn("Native.watchPush")(function* (shell: PhoneShell) {
	const phone = yield* phonePush;
	const report = yield* failureReports;
	const news = yield* phone.news;
	// The key stands here only while the person allows notifications, so a token that comes without it changes nothing.
	let kept: KeptPush | undefined;
	let shown: PushPermission = { status: "unavailable" };
	let waiting: Deferred.Deferred<PushRegistration, NativeFailed> | undefined;

	const ask = Effect.gen(function* () {
		if (!(yield* phone.ask)) {
			kept = undefined;
			change({ status: "denied" });
			return "denied" as const;
		}
		kept = yield* phone.makeKey;
		const told = yield* Deferred.make<PushRegistration, NativeFailed>();
		waiting = told;
		yield* phone.register;
		return yield* Deferred.await(told).pipe(
			Effect.timeoutOrElse({
				duration: TOKEN_LIMIT,
				orElse: () => Effect.fail(new NativeFailed({ message: "The phone got no address for notifications, which needs a connection" })),
			}),
		);
	}).pipe(Effect.tapError(report));
	const show = yield* offerPush(ask);
	if (phone.settings !== undefined) {
		yield* offerPhoneSettings(phone.settings);
	}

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
				kept = yield* phone.readKey;
				const registration = yield* phone.registration(kept, heard.token);
				change({ registration, status: "on" });
				if (waiting !== undefined) {
					yield* Deferred.succeed(waiting, registration);
				}
			}
		},
		Effect.catchTag("NativeFailed", (failed) => Effect.andThen(waiting === undefined ? Effect.void : Deferred.fail(waiting, failed), report(failed))),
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
	}).pipe(Effect.catchTag("NativeFailed", report));

	const resumed = yield* resumes(shell);
	yield* Effect.all([Effect.forever(Effect.flatMap(Queue.take(news), hear)), Effect.forever(Effect.andThen(check, Queue.take(resumed)))], {
		concurrency: "unbounded",
	});
});

export const push: PhonePart<"push"> = { name: "push", start: (_app, shell) => watchPush(shell) };
