import { Context, Effect, Exit } from "effect";
import { callerContext } from "#adapters/callerContext.ts";
import { add, type Buffer, commitHook, keyed, makeBuffer, settled } from "#frame.ts";
import { type Observer, unobserved } from "#observe.ts";
import { type Publish, publisher } from "#publish.ts";

export type BeforeCommit<A, E = never, R = never> = (changes: readonly A[]) => Effect.Effect<void, E, R>;

export interface TransactionBoundary {
	readonly committed: Effect.Effect<void>;
	readonly restore: <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E, R>;
}

export interface ChannelOptions<A, R, E = never> {
	readonly beforeCommit?: BeforeCommit<A, E, R>;
	readonly key?: (change: A) => unknown;
	readonly name: string;
	readonly owner: Effect.Effect<unknown, never, R>;
	readonly publish: Publish<A, R>;
	readonly unowned?: Effect.Effect<void, never, R>;
}

export interface Channel<A, R, THookError = never> {
	readonly CommittedSink: Context.Reference<Publish<A, R> | undefined>;
	readonly Observer: Context.Reference<Observer<A>>;
	readonly record: (changes: Iterable<A>) => Effect.Effect<void, never, R>;
	readonly within: <TValue, E, TBodyRequirements, TNativeError, TNativeRequirements>(
		native: (
			body: Effect.Effect<TValue, E | THookError, TBodyRequirements>,
			boundary: TransactionBoundary,
		) => Effect.Effect<TValue, TNativeError, TNativeRequirements>,
	) => (body: Effect.Effect<TValue, E, TBodyRequirements>) => Effect.Effect<TValue, TNativeError, R | TNativeRequirements>;
}

let channels = 0;

export function makeChannel<A, R = never, THookError = never>(options: ChannelOptions<A, R, THookError>): Channel<A, R, THookError> {
	const { name } = options;
	const prefix = `@shivaedev/changes/${name}/${channels}`;
	channels += 1;
	const Frames = Context.Reference<ReadonlyMap<unknown, Buffer<A>>>(`${prefix}/Frames`, { defaultValue: () => new Map() });
	const CommittedSink = Context.Reference<Publish<A, R> | undefined>(`${prefix}/CommittedSink`, { defaultValue: () => undefined });
	const CurrentObserver = Context.Reference<Observer<A>>(`${prefix}/Observer`, { defaultValue: () => unobserved });
	const keyOf = options.key ?? ((change: A): unknown => change);
	const publish = publisher<A, R>(name);
	const guard = options.unowned ?? Effect.void;
	const beforeCommit = options.beforeCommit ?? (() => Effect.void);
	function observe(changes: readonly A[]) {
		return Effect.catchDefect(
			Effect.flatMap(Effect.service(CurrentObserver), (observer) => observer(changes)),
			(defect) => Effect.logError("Changes observer failed; delivery continues", defect).pipe(Effect.annotateLogs({ channel: name })),
		);
	}
	function deliver(changes: readonly A[], committed: boolean) {
		return Effect.andThen(
			observe(changes),
			Effect.gen(function* () {
				const override = committed ? yield* CommittedSink : undefined;
				yield* publish(override ?? options.publish, changes);
			}),
		);
	}

	const locate = Effect.gen(function* () {
		const owner = yield* options.owner;
		const frames = yield* Frames;
		return { frame: frames.get(owner), frames, owner };
	});

	const record = Effect.fn("Changes.record")(function* (changes: Iterable<A>) {
		const { frame } = yield* locate;
		if (frame === undefined) {
			yield* guard;
		}
		const entries = keyed(changes, keyOf);
		if (frame !== undefined) {
			yield* add(name, frame, entries);
		} else if (entries.size > 0) {
			yield* deliver([...entries.values()], false);
		}
	});

	const open = Effect.gen(function* () {
		const { owner, frame: parent } = yield* locate;
		if (parent !== undefined && !parent.open) {
			return yield* settled(name);
		}
		if (parent === undefined) {
			yield* guard;
		}
		return { buffer: makeBuffer(parent), caller: yield* callerContext<R>(), owner };
	});

	const settle = Effect.fn("Changes.settle")(function* (buffer: Buffer<A>, committed: boolean) {
		if (!buffer.open) {
			return;
		}
		buffer.open = false;
		if (committed && buffer.parent !== undefined) {
			return yield* add(name, buffer.parent, buffer.changes);
		}
		const changes = [...buffer.changes.values()];
		if (committed && changes.length > 0) {
			yield* deliver(changes, true);
		}
	}, Effect.uninterruptible);

	type Caller = <TValue, E>(effect: Effect.Effect<TValue, E, R>) => Effect.Effect<TValue, E>;

	function framed<TValue, E, TRequirements>(body: Effect.Effect<TValue, E, TRequirements>, owner: unknown, buffer: Buffer<A>, caller: Caller) {
		return Effect.updateService(
			Effect.tap(body, () => caller(commitHook(name, buffer, beforeCommit))),
			Frames,
			(frames) => new Map(frames).set(owner, buffer),
		);
	}

	const within: Channel<A, R, THookError>["within"] = (native) => (body) =>
		Effect.uninterruptibleMask((restore) =>
			Effect.flatMap(open, ({ buffer, caller, owner }) =>
				Effect.onExit(native(restore(framed(body, owner, buffer, caller)), { committed: caller(settle(buffer, true)), restore }), (exit) =>
					caller(settle(buffer, Exit.isSuccess(exit))),
				),
			),
		);

	return { CommittedSink, Observer: CurrentObserver, record, within };
}
