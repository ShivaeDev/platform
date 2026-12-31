import { Deferred, Effect, Schema, Stream, SubscriptionRef } from "effect";

class Refused extends Schema.TaggedError<Refused>()("Refused", { field: Schema.String, message: Schema.String }) {}
class Offline extends Schema.TaggedError<Offline>()("Offline", { message: Schema.String }) {}

export type FormServer = Effect.Success<typeof formServer>;

// The server that a form saves to. A story decides when it answers and what it refuses.
export const formServer = Effect.gen(function* () {
	const got: unknown[] = [];
	const held: Deferred.Deferred<void>[] = [];
	const saves = yield* SubscriptionRef.make({ held: 0, running: 0 });
	let holds = false;
	let failure: Effect.Effect<never, Refused | Offline> | undefined;

	function counts(change: { readonly held?: number; readonly running?: number }) {
		return SubscriptionRef.update(saves, (now) => ({ held: now.held + (change.held ?? 0), running: now.running + (change.running ?? 0) }));
	}
	const waits = Effect.gen(function* () {
		const release = yield* Deferred.make<void>();
		held.push(release);
		yield* counts({ held: 1 });
		yield* Deferred.await(release);
	});
	function answered(input: unknown) {
		return Effect.gen(function* () {
			got.push(input);
			yield* counts({ running: 1 });
			if (holds) {
				yield* waits;
			}
			if (failure !== undefined) {
				yield* failure;
			}
		}).pipe(Effect.ensuring(counts({ running: -1 })));
	}
	// A save that the server holds never ends by itself, so the page has settled around it.
	function isBusy({ held: waiting, running }: { readonly held: number; readonly running: number }) {
		return { pending: running > waiting };
	}
	return {
		activity: Object.assign(Stream.map(SubscriptionRef.changes(saves), isBusy), { current: Effect.map(SubscriptionRef.get(saves), isBusy) }),
		answers: Effect.gen(function* () {
			const oldest = held.shift();
			if (oldest === undefined) {
				return yield* Effect.die(new Error("The server holds no save"));
			}
			yield* counts({ held: -1 });
			yield* Deferred.succeed(oldest, undefined);
		}),
		command: <P extends Schema.Top, A>(payload: P, answer: (input: P["Type"]) => A) => ({
			name: "records.save",
			payload,
			run: (input: P["Type"]) => Effect.map(answered(input), () => answer(input)),
		}),
		fails: (as: typeof failure) => {
			failure = as;
		},
		got,
		holding: () => SubscriptionRef.getUnsafe(saves).held > 0,
		holds: () => {
			holds = true;
		},
		offline: Effect.fail(new Offline({ message: "" })),
		refusal: (field: string, message: string) => Effect.fail(new Refused({ field, message })),
		saves: <P extends Schema.Top>(payload: P, name = "records.save") => ({
			name,
			payload,
			run: (input: P["Type"]): Effect.Effect<P["Type"], Refused | Offline> => Effect.as(answered(input), input),
		}),
	};
});
