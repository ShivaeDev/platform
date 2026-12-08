import { Context, Effect, Exit } from "effect";
import { add, type Buffer, keyed, makeBuffer, settled } from "#frame.ts";
import { type Observation, type Observer, unobserved } from "#observe.ts";
import { type Publish, publisher } from "#publish.ts";

export type BeforeCommit<A, E = never, R = never> = (changes: readonly A[]) => Effect.Effect<void, E, R>;

export interface TransactionBoundary<R = never> {
	readonly committed: Effect.Effect<void, never, R>;
	readonly restore: <A, E, TRequirements>(effect: Effect.Effect<A, E, TRequirements>) => Effect.Effect<A, E, TRequirements>;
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
			body: Effect.Effect<TValue, E | THookError, R | TBodyRequirements>,
			boundary: TransactionBoundary<R>,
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
	function observe(observation: Observation<A>) {
		return Effect.catchDefect(
			Effect.flatMap(Effect.service(CurrentObserver), (observer) => observer(observation)),
			(defect) => Effect.logError("Changes observer failed; delivery continues", defect).pipe(Effect.annotateLogs({ channel: name })),
		);
	}
	function deliver(changes: readonly A[], committed: boolean) {
		return Effect.andThen(
			observe({ _tag: "Published", changes }),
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
		}
		if (entries.size === 0) {
			return;
		}
		const distinct = [...entries.values()];
		yield* observe({ _tag: "Recorded", changes: distinct });
		if (frame === undefined) {
			yield* deliver(distinct, false);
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
		return { buffer: makeBuffer(parent), owner };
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
		if (changes.length === 0) {
			return;
		}
		yield* committed ? deliver(changes, true) : observe({ _tag: "Discarded", changes });
	}, Effect.uninterruptible);

	function commitHook(buffer: Buffer<A>) {
		return Effect.suspend(() => {
			if (!buffer.open) {
				return settled(name);
			}
			if (buffer.parent !== undefined || buffer.changes.size === 0) {
				return Effect.void;
			}
			return beforeCommit([...buffer.changes.values()]);
		});
	}

	function framed<TValue, E, TRequirements>(body: Effect.Effect<TValue, E, TRequirements>, owner: unknown, buffer: Buffer<A>) {
		return Effect.updateService(
			Effect.tap(body, () => commitHook(buffer)),
			Frames,
			(frames) => new Map(frames).set(owner, buffer),
		);
	}

	const within: Channel<A, R, THookError>["within"] = (native) => (body) =>
		Effect.uninterruptibleMask((restore) =>
			Effect.flatMap(open, ({ buffer, owner }) =>
				Effect.onExit(native(restore(framed(body, owner, buffer)), { committed: settle(buffer, true), restore }), (exit) =>
					settle(buffer, Exit.isSuccess(exit)),
				),
			),
		);

	return { CommittedSink, Observer: CurrentObserver, record, within };
}
