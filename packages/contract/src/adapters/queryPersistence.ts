import { Effect, Exit, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { runtimeTimer } from "#adapters/runtimeTimer.ts";
import { storageOperation, storageQueue } from "#adapters/storedQueryAccess.ts";
import type { StoredQuery } from "#QueryStorage.ts";
import { RETAINED_CAPACITY } from "#retainedQueries.ts";
import { type StoredForm, storedQueries } from "#storedQueries.ts";

const STORED_WRITE_WINDOW = "1 second";
const STORED_BYTES = 5_000_000;
const utf8 = new TextEncoder();

function storedBytes(key: string, value: string) {
	return utf8.encode(key).byteLength + utf8.encode(value).byteLength;
}

export const queryPersistence = Atom.keepAlive(
	Atom.make((get) => {
		const opened = get(storedQueries);
		if (opened === undefined) {
			return undefined;
		}
		const { storage, user } = opened;
		const registry = get.registry;
		const seeds = new Map(opened.entries.map((entry) => [entry.key, entry.value]));
		const kept = new Map<string, number>();
		let used = 0;
		for (const entry of [...opened.entries].sort((left, right) => left.used - right.used)) {
			kept.set(entry.key, storedBytes(entry.key, entry.value));
			used = Math.max(used, entry.used);
		}
		// What the next flush does with each key: undefined removes it.
		const pending = new Map<string, StoredQuery | undefined>();
		let active = true;
		let stop: (() => void) | undefined;
		get.addFinalizer(() => {
			active = false;
			stop?.();
		});
		function flush() {
			stop?.();
			stop = undefined;
			const entries = [...pending.values()].filter((entry) => entry !== undefined);
			const keys = [...pending].flatMap(([key, entry]) => (entry === undefined ? [key] : []));
			pending.clear();
			if (!active || (entries.length === 0 && keys.length === 0)) {
				return;
			}
			Effect.runFork(
				storageQueue(storage)(
					Effect.all([
						// First, because a full device refuses the save, and what a person may no longer see must go all the same.
						keys.length === 0 ? Effect.void : storageOperation(() => storage.removeItems(user, keys)),
						entries.length === 0 ? Effect.void : storageOperation(() => storage.setItems(user, entries)),
					]),
				).pipe(Effect.catchTag("QueryStorageUnavailable", () => Effect.void)),
			);
		}
		function forget(key: string) {
			kept.delete(key);
			pending.set(key, undefined);
		}
		function schedule(runtime: Atom.AtomRuntime<unknown, unknown>) {
			stop ??= registry.mount(runtimeTimer(runtime, STORED_WRITE_WINDOW, flush));
		}
		function evict() {
			let bytes = [...kept.values()].reduce((total, size) => total + size, 0);
			for (const [key, size] of kept) {
				if (kept.size <= RETAINED_CAPACITY && bytes <= STORED_BYTES) {
					break;
				}
				bytes -= size;
				forget(key);
			}
		}
		function run<A>(runtime: Atom.AtomRuntime<unknown, unknown>, effect: Effect.Effect<A, unknown, unknown>): Option.Option<A> {
			const services = registry.get(runtime);
			if (!AsyncResult.isSuccess(services)) {
				return Option.none();
			}
			const exit = Effect.runSyncExitWith(services.value)(effect);
			return Exit.isSuccess(exit) ? Option.some(exit.value) : Option.none();
		}
		function drop(key: string, runtime: Atom.AtomRuntime<unknown, unknown>) {
			seeds.delete(key);
			if (kept.has(key)) {
				forget(key);
				schedule(runtime);
			}
		}
		return {
			drop: <A>(form: StoredForm<A>, runtime: Atom.AtomRuntime<unknown, unknown>) => {
				Option.map(run(runtime, form.key), (key) => drop(key, runtime));
			},
			flush,
			restore: <A>(form: StoredForm<A>, runtime: Atom.AtomRuntime<unknown, unknown>): Option.Option<A> =>
				Option.flatMap(run(runtime, form.key), (key) => {
					const raw = seeds.get(key);
					seeds.delete(key);
					if (raw === undefined) {
						return Option.none();
					}
					const decoded = run(runtime, form.decode(raw));
					if (Option.isNone(decoded)) {
						drop(key, runtime);
					}
					return decoded;
				}),
			save: <A>(form: StoredForm<A>, value: A, runtime: Atom.AtomRuntime<unknown, unknown>) => {
				const stored = Option.all({ encoded: run(runtime, form.encode(value)), key: run(runtime, form.key) });
				Option.map(stored, ({ encoded, key }) => {
					used += 1;
					kept.delete(key);
					kept.set(key, storedBytes(key, encoded));
					pending.set(key, { key, used, value: encoded });
					evict();
					schedule(runtime);
				});
			},
		};
	}),
);
