import { Effect, Layer, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { resumeSignal } from "@shivaedev/contract/resume.ts";
import { backoff } from "@shivaedev/errors/backoff.ts";
import {
	type RememberedSession,
	recallSession,
	rememberSession,
	SessionMemory,
	type VerifiedSession,
} from "@shivaedev/identity/client/SessionMemory.ts";
import { deviceStorage } from "#deviceStorage.ts";

export interface AuthSession<A, E> {
	readonly atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>;
	readonly end: Effect.Effect<A, E, AtomRegistry.AtomRegistry>;
	readonly refresh: Effect.Effect<A, E, AtomRegistry.AtomRegistry>;
}

export type SessionRuntime = Atom.AtomRuntime<never, unknown>;

export interface AuthSessionOptions {
	readonly runtime?: SessionRuntime | undefined;
}

const defaultRuntime = Atom.runtime(Layer.empty);
const retrySchedule = backoff("1 second", "30 seconds");

function answered<A, E>(check: Atom.Atom<AsyncResult.AsyncResult<A, E>>, runtime: SessionRuntime) {
	return runtime
		.atom((get) => {
			const attempt = Effect.suspend(() => {
				if (!get.once(check).waiting) {
					get.refresh(check);
				}
				return get.resultOnce(check, { suspendOnWaiting: true });
			});
			return Effect.retry(Effect.sandbox(attempt), retrySchedule);
		})
		.pipe(Atom.setIdleTTL(0));
}

// The app coming back asks again: an answered session can have ended elsewhere, such as through a sign-out on another
// device, and a check still on the wire, which may hang on a connection the app lost, starts over with a fresh schedule.
// The recheck a resume started answers for the burst of events one return fires. Subscribing re-delivers the current count.
function resuming<A, E>(check: Atom.Atom<AsyncResult.AsyncResult<A, E>>, answer: Atom.Atom<unknown>, runtime: SessionRuntime) {
	const resumed = resumeSignal(runtime);
	return Atom.readable((get) => {
		const seen = get.once(resumed);
		let started: AsyncResult.AsyncResult<A, E> | undefined;
		get.subscribe(resumed, (resumes) => {
			const result = get.once(check);
			if (resumes === seen || result === started) {
				return;
			}
			get.refresh(check);
			if (!AsyncResult.isSuccess(result)) {
				get.refresh(answer);
			}
			started = get.once(check);
		});
	});
}

// While the check has not answered, it keeps retrying, and a failure reads as waiting so a screen can say it is trying again.
function retrying<A, E>(check: Atom.Atom<AsyncResult.AsyncResult<A, E>>, runtime: SessionRuntime) {
	const answer = answered(check, runtime);
	const resume = resuming(check, answer, runtime);
	return Atom.readable(
		(get): AsyncResult.AsyncResult<A, E> => {
			get(resume);
			const result = get(check);
			if (!result.waiting && AsyncResult.isSuccess(result)) {
				return result;
			}
			get(answer);
			return AsyncResult.isFailure(result) ? AsyncResult.waiting(result) : result;
		},
		(refresh) => refresh(check),
	);
}

function remembering<E>(verified: Atom.Atom<AsyncResult.AsyncResult<RememberedSession | null, E>>) {
	const recalled = Atom.make((get) => Effect.provide(recallSession, get(deviceStorage)));
	return Atom.readable(
		(get): AsyncResult.AsyncResult<RememberedSession | null, E> => {
			const remembered = Option.flatten(AsyncResult.value(get(recalled)));
			const current = get(verified);
			if (Option.isSome(AsyncResult.value(current)) || Option.isNone(remembered)) {
				return current;
			}
			if (AsyncResult.isFailure(current)) {
				return AsyncResult.failure(current.cause, {
					previousSuccess: Option.some(AsyncResult.success(remembered.value)),
					waiting: current.waiting,
				});
			}
			return AsyncResult.success(remembered.value, { waiting: true });
		},
		(refresh) => refresh(verified),
	);
}

function sharing<A>(answer: Atom.Atom<A>, check: Atom.Atom<unknown>) {
	const memory = Atom.make((get) => Effect.provide(SessionMemory, get(deviceStorage)));
	const elsewhere = Atom.make((get) => {
		const { changedElsewhere } = Option.getOrElse(AsyncResult.value(get(memory)), (): Partial<SessionMemory> => ({}));
		const stop = changedElsewhere?.(() => get.refresh(check));
		if (stop !== undefined) {
			get.addFinalizer(stop);
		}
	});
	return Atom.readable(
		(get) => {
			get(elsewhere);
			return get(answer);
		},
		(refresh) => refresh(answer),
	);
}

export function authSession<E>(
	read: Effect.Effect<VerifiedSession | null, E>,
	{ runtime = defaultRuntime }: AuthSessionOptions = {},
): AuthSession<RememberedSession | null, E> {
	const ended = Atom.make(false);
	const check = Atom.make((get) => {
		const answer = get.once(ended) ? Effect.succeed(null) : read;
		return answer.pipe(Effect.flatMap(rememberSession), Effect.provide(get(deviceStorage)));
	});
	const refresh = Effect.gen(function* () {
		const registry = yield* AtomRegistry.AtomRegistry;
		registry.refresh(check);
		return yield* AtomRegistry.getResult(registry, check, { suspendOnWaiting: true });
	});
	const end = Effect.gen(function* () {
		const registry = yield* AtomRegistry.AtomRegistry;
		return yield* Effect.acquireUseRelease(
			Effect.sync(() => registry.set(ended, true)),
			() => refresh,
			() => Effect.sync(() => registry.set(ended, false)),
		);
	});
	return { atom: sharing(remembering(retrying(check, runtime)), check), end, refresh };
}
