import { Deferred, Effect, Fiber } from "effect";

export type HoldPoint = "the allowed list" | "the app's sign-in hook" | "the app's reset hook" | "the app's mail service";

// The app waits at one named point until its caller gives up, so a story sees whether the wait ends with the caller.
export function holdPoints() {
	let held: { readonly interrupted: Deferred.Deferred<void>; readonly point: HoldPoint; readonly reached: Deferred.Deferred<void> } | undefined;
	return {
		callerLeavesAt: Effect.fnUntraced(function* <A, E, R>(point: HoldPoint, call: Effect.Effect<A, E, R>) {
			const hold = { interrupted: yield* Deferred.make<void>(), point, reached: yield* Deferred.make<void>() };
			held = hold;
			const caller = yield* Effect.forkChild(call);
			yield* Effect.raceFirst(
				Deferred.await(hold.reached),
				Fiber.join(caller).pipe(Effect.andThen(Effect.die(`The call was answered before it reached ${point}`))),
			);
			yield* Fiber.interrupt(caller);
			yield* Deferred.await(hold.interrupted);
			held = undefined;
			return "interrupted";
		}),
		passes: (point: HoldPoint) =>
			Effect.suspend(() => {
				const hold = held;
				return hold?.point === point
					? Deferred.succeed(hold.reached, undefined).pipe(
							Effect.andThen(Effect.never),
							Effect.onInterrupt(() => Deferred.succeed(hold.interrupted, undefined)),
						)
					: Effect.void;
			}),
	};
}

export type HoldPoints = ReturnType<typeof holdPoints>;
