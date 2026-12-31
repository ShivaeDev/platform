import { Effect, Option, type Schema } from "effect";
import { type DraftSession, draftOperation } from "@shivaedev/client/adapters/draftSession.ts";
import { draftCodec } from "#adapters/draftCodec.ts";
import type { Persistence } from "#persistence.ts";

export function persistence<TSchema extends Schema.Constraint>(
	schema: TSchema,
	name: string,
	session: DraftSession,
	initialValues: TSchema["Encoded"],
): Persistence<TSchema["Encoded"]> {
	const codec = draftCodec(schema, session.now, initialValues);
	const key = session.keyOf(name);
	const open = Effect.runSync(Effect.cached(draftOperation(session.storage)));
	let revision: { value: string | undefined } = { value: undefined };
	function clear(expected = revision.value) {
		if (expected !== undefined) {
			session.run(Effect.flatMap(open, (storage) => draftOperation(() => storage.removeItem(key, expected))));
		}
	}
	function read(raw: string | null) {
		if (raw === null) {
			return { values: undefined };
		}
		const stored = codec.read(raw);
		if (Option.isNone(stored)) {
			clear(raw);
			return undefined;
		}
		return { values: stored.value };
	}
	return {
		clear,
		observe: (receive) => {
			let stopped = false;
			function changed(raw: string | null, loaded = false) {
				if (stopped) {
					return;
				}
				const parsed = read(raw);
				if (parsed && receive(parsed.values, loaded)) {
					revision = { value: raw ?? undefined };
				}
			}
			let unsubscribe: (() => void) | undefined;
			// What this page still writes comes first. A form that opens right after a save would otherwise read the draft that was just sent.
			const stop = session.run(
				Effect.gen(function* () {
					const storage = yield* open;
					unsubscribe = yield* draftOperation(() => storage.subscribe?.(key, (incoming) => changed(incoming)));
					changed(yield* draftOperation(() => storage.getItem(key)), true);
				}),
			);
			return () => {
				stopped = true;
				unsubscribe?.();
				stop();
			};
		},
		revision: () => {
			const captured = revision;
			return () => captured.value;
		},
		write: (baseline, values, edited, sameInput) => {
			const expected = sameInput ? revision.value : undefined;
			const encoded = codec.write(baseline, values, edited);
			if (Option.isNone(encoded)) {
				clear();
				return;
			}
			const raw = encoded.value;
			if (sameInput) {
				revision.value = raw;
			} else {
				revision = { value: raw };
			}
			session.run(Effect.flatMap(open, (storage) => draftOperation(() => (session.active ? storage.setItem(key, raw, expected) : undefined))));
		},
	};
}
